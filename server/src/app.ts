import "temporal-polyfill/global";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import "dotenv/config";
import { db } from "../prisma/db.js";
import { Temporal } from "temporal-polyfill";
import cors from "cors";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { and } from "@prisma/orm-postgres/orm-client";
import { createAuth, requireAdmin } from "./auth.js";
import { isValidPasswordHash } from "./password.js";
import { rateLimitKey } from "./clientIp.js";

const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;
if (!adminPasswordHash || !isValidPasswordHash(adminPasswordHash)) {
  throw new Error(
    "ADMIN_PASSWORD_HASH is missing or malformed. Run npm run hash-password and put the result in server/.env (or server/.env.test for tests)",
  );
}
export const app: Express = express();

//How many proxies sit in front of the server, so req.ip is the browser's address and not the proxy's.
//A count instead of true, since true would trust an X-Forwarded-For the browser made up
const trustProxy = process.env.TRUST_PROXY;
if (trustProxy) {
  if (!/^[1-9]\d*$/.test(trustProxy)) {
    throw new Error(
      `TRUST_PROXY must be the number of proxies in front of the server, got: ${trustProxy}`,
    );
  }
  app.set("trust proxy", Number(trustProxy));
}

//Comma-separated list of sites allowed to call the API. Defaults to the Vite dev server
//URL.origin matches what browsers send (lowercase host, no default port or trailing slash) and throws on a typo
export const corsOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)
  .map((origin) => new URL(origin).origin);

const { checkOrigin, loadSession, authRouter } = createAuth({
  adminPasswordHash,
  //Fails safe: anything but an explicit "true" keeps Secure cookies on
  secureCookies: process.env.INSECURE_COOKIES !== "true",
  allowedOrigins: corsOrigins,
});

app.use(
  cors({
    origin: corsOrigins,
  }),
);
app.use(express.json());
app.use(cookieParser());

//Must come after the body parser, cookie parser, and CORS so /api/v1 requests get all three
const api = express.Router();
app.use("/api/v1", api);
//Requests per IP per 15 minutes. Editing a book takes about 15, so this leaves room for a long session of edits
export const API_RATE_LIMIT = 1000;
//First, so a flood is cut off before any session lookups. /health stays unlimited for the host's health checks
api.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: API_RATE_LIMIT,
    keyGenerator: rateLimitKey,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many requests. Try again later" },
  }),
);
api.use(checkOrigin);
api.use(loadSession);
api.use("/auth", authRouter);
//Every write route below this line needs admin, including ones added later
api.use(requireAdmin);

await db.connect({ url: process.env.DATABASE_URL! });

//Postgres INTEGER columns top out at 2147483647
const dbId = z.number().int().positive().max(2_147_483_647);
const idParam = z.coerce.number().pipe(dbId);

const requiredText = z.string().trim().min(1);
const readStatus = z.enum(["want to read", "reading", "read"]);

//The drawings are in the client's clothCovers.ts, and the names have to match.
//null means the client picks one
const emblem = z
  .enum([
    "leaf",
    "flame",
    "moon",
    "tower",
    "sun",
    "slipper",
    "coil",
    "skull",
    "sword",
    "rose",
    "spaceship",
    "teacup",
  ])
  .nullable();

//Postgres has no year 0, so "0000-01-01" would otherwise be a 500
const dateFinished = z.iso
  .date()
  .refine((date) => !date.startsWith("0000"), "Year must be 0001 or later");

const ratingFields = z.object({
  rating: z.number().int().min(1).max(5).nullable().exactOptional(),
  bookReviewText: z.string().nullable().exactOptional(),
  liked: z.string().nullable().exactOptional(),
  disliked: z.string().nullable().exactOptional(),
  moreLess: z.string().nullable().exactOptional(),
  dateFinished: dateFinished.nullable().exactOptional(),
});

const nonEmptyRatingFields = ratingFields.refine(
  (body) => Object.keys(body).length > 0,
  { message: "At least one field is required" },
);

//For creating, where null or blank text is the same as not sent. An edit can send null to clear a field
function hasRatingValue(body: z.infer<typeof ratingFields>) {
  return Boolean(
    body.rating ||
      body.dateFinished ||
      body.bookReviewText?.trim() ||
      body.liked?.trim() ||
      body.disliked?.trim() ||
      body.moreLess?.trim(),
  );
}

const newRatingFields = ratingFields.refine(hasRatingValue, {
  message: "At least one field is required",
});

//Postgres rejects NUL bytes in text, which would otherwise be a 500
const tagName = requiredText
  .max(50)
  .regex(/^[^\0]*$/, "Invalid character");

//The types also have to match the check on the tags table
const tag = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("season"),
    name: z.enum(["spring", "summer", "fall", "winter"]),
  }),
  z.object({
    type: z.literal("author identity"),
    name: z.enum(["female", "male", "nonbinary", "LGBTQ+", "BIPOC"]),
  }),
  z.object({ type: z.literal("trope"), name: tagName }),
  z.object({ type: z.literal("mood"), name: tagName }),
]);
const tags = z.array(tag).max(50);

const seriesName = requiredText
  .max(200)
  .regex(/^[^\0]*$/, "Invalid character");

//Replaces the book's series and number together, so leaving out position clears the number
const bookSeries = z.object({
  name: seriesName,
  position: z.number().positive().max(10000).nullable().exactOptional(),
});

const seriesUpdateSchema = z
  .object({
    name: seriesName.exactOptional(),
    //My score for the whole series. null clears it
    rating: z.number().int().min(1).max(5).nullable().exactOptional(),
    //Postgres rejects NUL bytes in text, which would otherwise be a 500
    review: z
      .string()
      .regex(/^[^\0]*$/, "Invalid character")
      .nullable()
      .exactOptional(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field is required",
  });

const quoteFields = z.object({
  //Postgres rejects NUL bytes in text, which would otherwise be a 500
  text: requiredText.regex(/^[^\0]*$/, "Invalid character"),
  page: z
    .number()
    .int()
    .positive()
    .max(2_147_483_647)
    .nullable()
    .exactOptional(),
});

const quoteUpdateSchema = quoteFields
  .extend({ text: quoteFields.shape.text.exactOptional() })
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field is required",
  });

const bookCreateSchema = z.object({
  title: requiredText,
  author: requiredText,
  genre: requiredText,
  readStatus: readStatus.exactOptional(),
  emblem: emblem.exactOptional(),
  synopsis: z.string().nullable().exactOptional(),
  tags: tags.exactOptional(),
  series: bookSeries.exactOptional(),
  rating: newRatingFields.exactOptional(),
});

const bookUpdateSchema = z
  .object({
    title: requiredText.exactOptional(),
    author: requiredText.exactOptional(),
    genre: requiredText.exactOptional(),
    readStatus: readStatus.exactOptional(),
    emblem: emblem.exactOptional(),
    synopsis: z.string().nullable().exactOptional(),
    //Replaces all of the book's tags, so [] clears them
    tags: tags.exactOptional(),
    //null takes the book out of its series
    series: bookSeries.nullable().exactOptional(),
    //Always adds a new rating. PATCH /ratings/:id edits an existing one
    rating: newRatingFields.exactOptional(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field is required",
  });

//A repeated param arrives as an array, so it fails here instead of searching for "a,b".
//Postgres rejects NUL bytes in text, which would otherwise be a 500.
const queryText = z
  .string()
  .trim()
  .max(200)
  .regex(/^[^\0]*$/, "Invalid character")
  .exactOptional();

const booksQuerySchema = z.object({
  title: queryText,
  genre: queryText,
  readStatus: readStatus.exactOptional(),
  //Exactly one digit, so "3.0", " 3" and "" get a 400 instead of being coerced
  rating: z
    .string()
    .regex(/^[1-5]$/, "Rating must be a whole number from 1 to 5")
    .transform(Number)
    .exactOptional(),
  finished: z
    .string()
    .regex(/^(3m|6m|12m|[1-9]\d{3})$/, "Use 3m, 6m, 12m, or a year like 2025")
    .exactOptional(),
  //The type comes first because a trope and a mood can have the same name.
  //Only the first colon splits them, so a name can have one too
  tag: z
    .string()
    .regex(
      /^(season|trope|mood|author identity):/,
      "Use a type and a name, like season:fall",
    )
    .transform((text) => {
      const colon = text.indexOf(":");
      return { type: text.slice(0, colon), name: text.slice(colon + 1) };
    })
    .pipe(z.object({ type: z.string(), name: tagName }))
    .exactOptional(),
});

//"Today" is in the server's time zone, so near midnight the cutoff can be a day off from mine
function finishedRange(finished: string) {
  if (finished.endsWith("m")) {
    const to = Temporal.Now.plainDateISO();
    return { from: to.subtract({ months: parseInt(finished) }), to };
  }
  const year = Number(finished);
  return {
    from: Temporal.PlainDate.from({ year, month: 1, day: 1 }),
    to: Temporal.PlainDate.from({ year, month: 12, day: 31 }),
  };
}

const ratingCreateSchema = ratingFields
  .extend({ bookId: dbId })
  .refine(hasRatingValue, { message: "At least one rating field is required" });

function toPlainDate(date: string | null | undefined) {
  return date ? Temporal.PlainDate.from(date) : null;
}

function sendValidationError(res: Response, error: z.ZodError) {
  res.status(400).json({
    error: z.prettifyError(error),
    details: z.flattenError(error),
  });
}

//ILIKE treats % and _ as wildcards, so escape them to match them literally
function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

//Reuse an existing genre's spelling so "fantasy" and "Fantasy" stay one genre.
//The first spelling saved wins. When editing, skip the book itself so its
//own genre's capitalization can still be fixed.
async function matchExistingGenre(genre: string, excludeBookId?: number) {
  let query = db.orm.public.Books.where((book) =>
    book.genre.ilike(escapeLike(genre)),
  );
  if (excludeBookId !== undefined) {
    query = query.where((book) => book.id.neq(excludeBookId));
  }
  const existing = await query.first();
  return existing?.genre ?? genre;
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

//Reuses an existing tag's spelling, like matchExistingGenre. If no other book
//uses the tag, the new spelling wins so a typo in the capitalization can be fixed
async function findOrCreateTag(
  tx: Transaction,
  bookId: number,
  { type, name }: z.infer<typeof tag>,
) {
  const existing = await tx.orm.public.Tags.where({ type })
    .where((row) => row.name.ilike(escapeLike(name)))
    .first();
  if (!existing) {
    return tx.orm.public.Tags.create({ type, name });
  }
  if (existing.name !== name) {
    const otherUse = await tx.orm.public.BookTags.where({ tagId: existing.id })
      .where((link) => link.bookId.neq(bookId))
      .first();
    if (!otherUse) {
      await tx.orm.public.Tags.where({ id: existing.id }).update({ name });
    }
  }
  return existing;
}

async function replaceTags(
  tx: Transaction,
  bookId: number,
  newTags: z.infer<typeof tags>,
) {
  //A Set because "Cozy" and "cozy" in one request are the same tag
  const tagIds = new Set<number>();
  for (const newTag of newTags) {
    tagIds.add((await findOrCreateTag(tx, bookId, newTag)).id);
  }
  await tx.orm.public.BookTags.where({ bookId }).deleteAndCount();
  for (const tagId of tagIds) {
    await tx.orm.public.BookTags.create({ bookId, tagId });
  }
}

//Keeps an existing series' spelling. Renaming belongs on the series page, since it changes every book in it
async function seriesColumns(
  tx: Transaction,
  newSeries: z.infer<typeof bookSeries> | null,
) {
  if (!newSeries) {
    return { seriesId: null, seriesPosition: null };
  }
  //Oldest first, in case a rename ever leaves two names that only differ in capitalization
  const existing = await tx.orm.public.Series.where((row) =>
    row.name.ilike(escapeLike(newSeries.name)),
  )
    .orderBy((row) => row.id.asc())
    .first();
  const { id } =
    existing ?? (await tx.orm.public.Series.create({ name: newSeries.name }));
  return { seriesId: id, seriesPosition: newSeries.position ?? null };
}

interface ReviewText {
  bookReviewText: string | null;
  liked: string | null;
  disliked: string | null;
  moreLess: string | null;
}

function hideReviewText<T extends ReviewText>(rating: T): T {
  return {
    ...rating,
    bookReviewText: null,
    liked: null,
    disliked: null,
    moreLess: null,
  };
}

function sendInvalidId(res: Response) {
  res.status(400).json({ error: "id must be a positive whole number" });
}

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});

api.get("/ratings", async (req: Request, res: Response) => {
  const ratings = await db.orm.public.Ratings.select(
    "id",
    "bookId",
    "rating",
    "bookReviewText",
    "liked",
    "disliked",
    "moreLess",
    "dateFinished",
  ).all();
  //The body depends on who's asking, so a shared cache must never reuse it
  res.set("Cache-Control", "private, no-store");
  res.json(req.isAdmin ? ratings : ratings.map(hideReviewText));
});

api.get("/books", async (req: Request, res: Response) => {
  const query = booksQuerySchema.safeParse(req.query);
  if (!query.success) {
    sendValidationError(res, query.error);
    return;
  }
  const {
    title,
    genre,
    readStatus: status,
    rating: stars,
    finished,
    tag: tagFilter,
  } = query.data;

  let books = db.orm.public.Books;
  if (title) {
    books = books.where((book) => book.title.ilike(`%${escapeLike(title)}%`));
  }
  //No wildcards, so it's an exact match that ignores capitalization
  if (genre) {
    books = books.where((book) => book.genre.ilike(escapeLike(genre)));
  }
  if (status) {
    books = books.where((book) => book.readStatus.eq(status));
  }
  if (tagFilter) {
    books = books.where((book) =>
      book.bookTags.some((link) =>
        link.tag.some((tag) =>
          and(
            tag.type.eq(tagFilter.type),
            tag.name.ilike(escapeLike(tagFilter.name)),
          ),
        ),
      ),
    );
  }
  //A reread book matches if any of its ratings does, and still shows once.
  //Stars and date finished share one .some() so they have to match the same rating
  if (stars || finished) {
    const range = finished ? finishedRange(finished) : null;
    books = books.where((book) =>
      book.ratings.some((rating) => {
        const conditions: Parameters<typeof and>[number][] = [];
        if (stars) {
          conditions.push(rating.rating.eq(stars));
        }
        if (range) {
          conditions.push(
            rating.dateFinished.gte(range.from),
            rating.dateFinished.lte(range.to),
          );
        }
        return and(...conditions);
      }),
    );
  }
  //Without a sort, Postgres can move a book to the end of the list when I edit it
  const sortedBooks = await books
    .orderBy([
      (book) => book.author.asc(),
      (book) => book.title.asc(),
      (book) => book.id.asc(),
    ])
    .all();
  res.json(sortedBooks);
});

api.get("/books/:id", async (req: Request, res: Response) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    sendInvalidId(res);
    return;
  }

  //id breaks ties so ratings with the same date, or no date, keep a stable order
  const book = await db.orm.public.Books.where({ id: id.data })
    //Leaves out the series review, which is private and only shows on the series page
    .include("series", (series) => series.select("id", "name", "rating"))
    .include("ratings", (ratings) =>
      ratings.orderBy([
        (rating) => rating.dateFinished.desc({ nulls: "last" }),
        (rating) => rating.id.desc(),
      ]),
    )
    .include("quotes", (quotes) =>
      quotes
        .select("id", "text", "page")
        .orderBy((quote) => quote.id.asc()),
    )
    .first();
  if (!book) {
    res.status(404).json({ error: `Book ${id.data} not found` });
    return;
  }
  const bookTags = await db.orm.public.Tags.where((tag) =>
    tag.bookTags.some((link) => link.bookId.eq(id.data)),
  )
    .orderBy([(tag) => tag.type.asc(), (tag) => tag.name.asc()])
    .all();
  res.set("Cache-Control", "private, no-store");
  res.json({
    ...book,
    ratings: req.isAdmin ? book.ratings : book.ratings.map(hideReviewText),
    tags: bookTags,
  });
});

api.get("/genres", async (_req: Request, res: Response) => {
  const rows = await db.orm.public.Books.select("genre")
    .distinct("genre")
    .orderBy((book) => book.genre.asc())
    .all();
  res.json(rows.map((row) => row.genre));
});

//Only tags a book is using, so a typo is gone from the suggestions once it's fixed
api.get("/tags", async (_req: Request, res: Response) => {
  const rows = await db.orm.public.Tags.where((tag) => tag.bookTags.some())
    .orderBy([(tag) => tag.type.asc(), (tag) => tag.name.asc()])
    .all();
  res.json(rows);
});

//Only series with books, like /tags. bookCount lets the main page tell a one-book series
//from a longer one when a filter only matched one of its books
api.get("/series", async (_req: Request, res: Response) => {
  const rows = await db.orm.public.Series.where((series) => series.books.some())
    .include("books", (books) => books.count())
    .orderBy((series) => series.name.asc())
    .all();
  res.json(rows.map(({ id, name, books }) => ({ id, name, bookCount: books })));
});

api.get("/series/:id", async (req: Request, res: Response) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    sendInvalidId(res);
    return;
  }

  //Each book's latest rating with stars, in the book page's order, so an unstarred reread doesn't erase its score
  const series = await db.orm.public.Series.where({ id: id.data })
    .include("books", (books) =>
      books
        .orderBy([
          (book) => book.seriesPosition.asc({ nulls: "last" }),
          (book) => book.title.asc(),
          (book) => book.id.asc(),
        ])
        .include("ratings", (ratings) =>
          ratings
            .where((rating) => rating.rating.isNotNull())
            .orderBy([
              (rating) => rating.dateFinished.desc({ nulls: "last" }),
              (rating) => rating.id.desc(),
            ])
            .limit(1),
        ),
    )
    .first();
  if (!series) {
    res.status(404).json({ error: `Series ${id.data} not found` });
    return;
  }

  //Only these fields, so no book review text goes out
  const books = series.books.map((book) => ({
    id: book.id,
    title: book.title,
    author: book.author,
    readStatus: book.readStatus,
    emblem: book.emblem,
    seriesPosition: book.seriesPosition,
    latestRating: book.ratings[0]?.rating ?? null,
  }));
  const stars = books.flatMap((book) => book.latestRating ?? []);
  //The review is only in my copy, so a browser or proxy must not save one to hand out
  res.set("Cache-Control", "private, no-store");
  res.json({
    id: series.id,
    name: series.name,
    rating: series.rating,
    review: req.isAdmin ? series.review : null,
    averageRating:
      stars.length > 0
        ? stars.reduce((sum, star) => sum + star, 0) / stars.length
        : null,
    books,
  });
});

api.get("/finished-years", async (_req: Request, res: Response) => {
  const rows = await db.orm.public.Ratings.select("dateFinished")
    .where((rating) => rating.dateFinished.isNotNull())
    .distinct("dateFinished")
    .all();
  const years = new Set(rows.map((row) => row.dateFinished!.year));
  res.json([...years].sort((a, b) => b - a));
});

api.post("/books", async (req: Request, res: Response) => {
  const body = bookCreateSchema.safeParse(req.body);
  if (!body.success) {
    sendValidationError(res, body.error);
    return;
  }

  const { rating, tags: newTags, series: newSeries, ...book } = body.data;
  const genre = await matchExistingGenre(book.genre);
  //Every query in here goes through tx. A db.orm query would run outside the transaction and not roll back
  const newBook = await db.transaction(async (tx) => {
    const seriesFields = newSeries ? await seriesColumns(tx, newSeries) : {};
    const created = await tx.orm.public.Books.create({
      ...book,
      genre,
      ...seriesFields,
    });
    if (rating) {
      const { dateFinished, ...fields } = rating;
      await tx.orm.public.Ratings.create({
        ...fields,
        bookId: created.id,
        dateFinished: toPlainDate(dateFinished),
      });
    }
    if (newTags) {
      await replaceTags(tx, created.id, newTags);
    }
    return created;
  });
  res.status(201).json(newBook);
});

api.post("/ratings", async (req: Request, res: Response) => {
  const body = ratingCreateSchema.safeParse(req.body);
  if (!body.success) {
    sendValidationError(res, body.error);
    return;
  }

  const { dateFinished, ...fields } = body.data;
  const book = await db.orm.public.Books.where({ id: fields.bookId }).first();
  if (!book) {
    res.status(400).json({ error: `Book ${fields.bookId} does not exist` });
    return;
  }

  const newRating = await db.orm.public.Ratings.create({
    ...fields,
    dateFinished: toPlainDate(dateFinished),
  });
  res.status(201).json(newRating);
});

api.post("/books/:id/quotes", async (req: Request, res: Response) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    sendInvalidId(res);
    return;
  }
  const body = quoteFields.safeParse(req.body);
  if (!body.success) {
    sendValidationError(res, body.error);
    return;
  }

  const book = await db.orm.public.Books.where({ id: id.data }).first();
  if (!book) {
    res.status(404).json({ error: `Book ${id.data} not found` });
    return;
  }

  const newQuote = await db.orm.public.Quotes.create({
    ...body.data,
    bookId: id.data,
  });
  res.status(201).json(newQuote);
});

api.patch("/books/:id", async (req: Request, res: Response) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    sendInvalidId(res);
    return;
  }
  const body = bookUpdateSchema.safeParse(req.body);
  if (!body.success) {
    sendValidationError(res, body.error);
    return;
  }

  const { rating, tags: newTags, series: newSeries, ...fields } = body.data;
  const changes = fields.genre
    ? { ...fields, genre: await matchExistingGenre(fields.genre, id.data) }
    : fields;
  const editBook = await db.transaction(async (tx) => {
    const bookQuery = tx.orm.public.Books.where({ id: id.data });
    //A body with only a rating, tags, or series has nothing to update here
    let book =
      Object.keys(changes).length > 0
        ? await bookQuery.update(changes)
        : await bookQuery.first();
    //After the book is found, so a missing book doesn't leave a new series behind
    if (book && newSeries !== undefined) {
      book = await bookQuery.update(await seriesColumns(tx, newSeries));
    }
    if (book && rating) {
      const { dateFinished, ...ratingValues } = rating;
      await tx.orm.public.Ratings.create({
        ...ratingValues,
        bookId: book.id,
        dateFinished: toPlainDate(dateFinished),
      });
    }
    if (book && newTags) {
      await replaceTags(tx, book.id, newTags);
    }
    return book;
  });
  if (!editBook) {
    res.status(404).json({ error: `Book ${id.data} not found` });
    return;
  }
  res.json(editBook);
});

api.patch("/ratings/:id", async (req: Request, res: Response) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    sendInvalidId(res);
    return;
  }
  const body = nonEmptyRatingFields.safeParse(req.body);
  if (!body.success) {
    sendValidationError(res, body.error);
    return;
  }

  //Not sent leaves a field alone, null clears it
  const { dateFinished, ...fields } = body.data;
  const changes =
    dateFinished === undefined
      ? fields
      : {
          ...fields,
          dateFinished: toPlainDate(dateFinished),
        };

  const editRating = await db.orm.public.Ratings.where({
    id: id.data,
  }).update(changes);
  if (!editRating) {
    res.status(404).json({ error: `Rating ${id.data} not found` });
    return;
  }
  res.json(editRating);
});

api.patch("/quotes/:id", async (req: Request, res: Response) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    sendInvalidId(res);
    return;
  }
  const body = quoteUpdateSchema.safeParse(req.body);
  if (!body.success) {
    sendValidationError(res, body.error);
    return;
  }

  const editQuote = await db.orm.public.Quotes.where({ id: id.data }).update(
    body.data,
  );
  if (!editQuote) {
    res.status(404).json({ error: `Quote ${id.data} not found` });
    return;
  }
  res.json(editQuote);
});

api.delete("/books/:id", async (req: Request, res: Response) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    sendInvalidId(res);
    return;
  }

  const deletedBook = await db.orm.public.Books.where({
    id: id.data,
  }).delete();
  if (!deletedBook) {
    res.status(404).json({ error: `Book ${id.data} not found` });
    return;
  }
  res.json(deletedBook);
});

api.delete("/ratings/:id", async (req: Request, res: Response) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    sendInvalidId(res);
    return;
  }

  const deletedRating = await db.orm.public.Ratings.where({
    id: id.data,
  }).delete();
  if (!deletedRating) {
    res.status(404).json({ error: `Rating ${id.data} not found` });
    return;
  }
  res.json(deletedRating);
});

api.delete("/quotes/:id", async (req: Request, res: Response) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    sendInvalidId(res);
    return;
  }

  const deletedQuote = await db.orm.public.Quotes.where({
    id: id.data,
  }).delete();
  if (!deletedQuote) {
    res.status(404).json({ error: `Quote ${id.data} not found` });
    return;
  }
  res.json(deletedQuote);
});

api.patch("/series/:id", async (req: Request, res: Response) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    sendInvalidId(res);
    return;
  }
  const body = seriesUpdateSchema.safeParse(req.body);
  if (!body.success) {
    sendValidationError(res, body.error);
    return;
  }

  const seriesQuery = db.orm.public.Series.where({ id: id.data });
  if (!(await seriesQuery.first())) {
    res.status(404).json({ error: `Series ${id.data} not found` });
    return;
  }
  //Books join a series by name ignoring capitalization, so two names that only differ there would clash
  const { name } = body.data;
  if (name !== undefined) {
    const taken = await db.orm.public.Series.where((row) =>
      row.name.ilike(escapeLike(name)),
    )
      .where((row) => row.id.neq(id.data))
      .first();
    if (taken) {
      res.status(409).json({ error: "A series with that name already exists" });
      return;
    }
  }
  //Checked again in case the series was deleted since the check above
  const updated = await seriesQuery.update(body.data);
  if (!updated) {
    res.status(404).json({ error: `Series ${id.data} not found` });
    return;
  }
  res.json(updated);
});

api.delete("/series/:id", async (req: Request, res: Response) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) {
    sendInvalidId(res);
    return;
  }

  //Keeps the books. Their numbers have to go first, since the books check won't allow a number without a series
  const deletedSeries = await db.transaction(async (tx) => {
    await tx.orm.public.Books.where({ seriesId: id.data }).updateAndCount({
      seriesId: null,
      seriesPosition: null,
    });
    return tx.orm.public.Series.where({ id: id.data }).delete();
  });
  if (!deletedSeries) {
    res.status(404).json({ error: `Series ${id.data} not found` });
    return;
  }
  res.json(deletedSeries);
});

//Must stay below every api route so it only catches paths nothing else matched
api.use((req: Request, res: Response) => {
  res
    .status(404)
    .json({ error: `No route for ${req.method} ${req.originalUrl}` });
});

//Must stay below every route
//Express spots an error handler by its four arguments, so _req stays
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  //If a response already started, let Express close the connection
  if (res.headersSent) {
    next(err);
    return;
  }

  //Errors Express raises itself (like malformed JSON) carry a 4xx status
  const status =
    err instanceof Error && "status" in err && typeof err.status === "number"
      ? err.status
      : 500;

  if (status >= 400 && status < 500) {
    res.status(status).json({ error: (err as Error).message });
    return;
  }

  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});
