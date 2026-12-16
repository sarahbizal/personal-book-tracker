import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  afterEach,
  vi,
} from "vitest";
import request from "supertest";
import { Temporal } from "temporal-polyfill";
import { loginAsAdmin, logoutAdmin, server, type AdminAgent } from "./helpers.js";
import { db } from "../prisma/db.js";

let admin: AdminAgent;

beforeAll(async () => {
  admin = await loginAsAdmin();
});

afterAll(async () => {
  await logoutAdmin(admin);
});

describe("GET /books", () => {
  let existingBookId: number | undefined;
  const createData = {
    title: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    genre: "Classic",
  };

  beforeAll(async () => {
    const createdBook = await admin.post("/api/v1/books").send(createData);
    expect(createdBook.status).toBe(201);
    existingBookId = createdBook.body.id;
  });

  afterAll(async () => {
    if (existingBookId) {
      await admin.delete(`/api/v1/books/${existingBookId}`);
    }
  });

  it("returns an array", async () => {
    const books = await admin.get("/api/v1/books");
    expect(Array.isArray(books.body)).toBe(true);
  });

  it("returns matching books when searching by title", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ title: "Gatsby" });
    const found = response.body.some((book: any) => book.id === existingBookId);
    expect(found).toBe(true);
  });

  it("is case-insensitive", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ title: "gatsby" });
    const found = response.body.some((book: any) => book.id === existingBookId);
    expect(found).toBe(true);
  });

  it("returns an empty array when nothing matches", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ title: "zzzznonsensexyz" });
    expect(response.body).toEqual([]);
  });

  it("returns all books when no search term is provided", async () => {
    const response = await admin.get("/api/v1/books");
    const found = response.body.some((book: any) => book.id === existingBookId);
    expect(found).toBe(true);
  });

  it("returns all books when the search term is empty or only spaces", async () => {
    for (const title of ["", "   "]) {
      const response = await admin.get("/api/v1/books").query({ title });
      expect(response.status).toBe(200);
      const found = response.body.some(
        (book: any) => book.id === existingBookId,
      );
      expect(found).toBe(true);
    }
  });

  it("trims the search term", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ title: "  Gatsby  " });
    expect(response.status).toBe(200);
    const found = response.body.some((book: any) => book.id === existingBookId);
    expect(found).toBe(true);
  });

  it("rejects a repeated title param", async () => {
    const response = await admin.get("/api/v1/books?title=a&title=b");
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.title).toBeDefined();
  });

  it("rejects a title over 200 characters", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ title: "a".repeat(201) });
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.title).toBeDefined();
  });

  it("allows a 200 character title, counted after trimming", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ title: `  ${"a".repeat(200)}  ` });
    expect(response.status).toBe(200);
  });

  it("rejects a NUL character in the title", async () => {
    const response = await admin.get("/api/v1/books?title=a%00b");
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.title).toBeDefined();
  });

  it("ignores unknown query params", async () => {
    const response = await admin.get("/api/v1/books").query({ foo: "1" });
    expect(response.status).toBe(200);
    const found = response.body.some((book: any) => book.id === existingBookId);
    expect(found).toBe(true);
  });
});

describe("GET /books order", () => {
  const genre = "Zorder Genre";
  const createdIds: number[] = [];

  const listedIds = async () =>
    (await request(server).get("/api/v1/books").query({ genre })).body.map(
      (book: any) => book.id,
    );

  //Saved out of order. The ids in the expected order are 3, 1, 2, 4, 0
  beforeAll(async () => {
    for (const [author, title] of [
      ["Tamsyn Muir", "Gideon the Ninth"],
      ["becky chambers", "A Psalm"],
      ["Becky Chambers", "Record"],
      ["Ann Leckie", "Provenance"],
      ["Becky Chambers", "Record"],
    ]) {
      const response = await admin
        .post("/api/v1/books")
        .send({ author, title, genre });
      expect(response.status).toBe(201);
      createdIds.push(response.body.id);
    }
  });

  afterAll(async () => {
    for (const id of createdIds) {
      await admin.delete(`/api/v1/books/${id}`);
    }
  });

  it("sorts by author, then title, then id, and an edit doesn't move a book", async () => {
    const expected = [3, 1, 2, 4, 0].map((index) => createdIds[index]);
    expect(await listedIds()).toEqual(expected);

    const edited = await admin
      .patch(`/api/v1/books/${createdIds[3]}`)
      .send({ readStatus: "read" });
    expect(edited.status).toBe(200);
    expect(await listedIds()).toEqual(expected);
  });
});

describe("GET /books genre filter", () => {
  const books = {
    fantasyAlpha: { title: "Filter Alpha", genre: "Zfilter Fantasy" },
    fantasyBeta: { title: "Filter Beta", genre: "Zfilter Fantasy" },
    mysteryAlpha: { title: "Filter Alpha Two", genre: "Zfilter Mystery" },
    literalWildcards: { title: "Filter Gamma", genre: "Zfilter_100%" },
    wildcardLookalike: { title: "Filter Delta", genre: "ZfilterX100 more" },
  };
  const ids = {} as Record<keyof typeof books, number>;

  const idsFor = (body: any[]) =>
    body.map((book) => book.id).sort((a, b) => a - b);

  beforeAll(async () => {
    for (const [key, book] of Object.entries(books)) {
      const created = await admin
        .post("/api/v1/books")
        .send({ ...book, author: "Filter Author" });
      expect(created.status).toBe(201);
      ids[key as keyof typeof books] = created.body.id;
    }
  });

  afterAll(async () => {
    for (const id of Object.values(ids)) {
      await admin.delete(`/api/v1/books/${id}`);
    }
  });

  it("returns only books in that genre", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre: "Zfilter Fantasy" });
    expect(response.status).toBe(200);
    expect(idsFor(response.body)).toEqual(
      [ids.fantasyAlpha, ids.fantasyBeta].sort((a, b) => a - b),
    );
  });

  it("ignores capitalization", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre: "zFILTER fantasy" });
    expect(idsFor(response.body)).toEqual(
      [ids.fantasyAlpha, ids.fantasyBeta].sort((a, b) => a - b),
    );
  });

  it("matches the whole genre, not part of it", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre: "Zfilter" });
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it("returns an empty array for a genre that doesn't exist", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre: "zzzznonsensexyz" });
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it("combines with a title search", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ title: "Alpha", genre: "Zfilter Fantasy" });
    expect(idsFor(response.body)).toEqual([ids.fantasyAlpha]);
  });

  it("matches % and _ literally", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre: "Zfilter_100%" });
    expect(idsFor(response.body)).toEqual([ids.literalWildcards]);
  });

  it("returns all books when the genre is empty", async () => {
    const response = await admin.get("/api/v1/books").query({ genre: "" });
    expect(response.status).toBe(200);
    expect(response.body.length).toBeGreaterThanOrEqual(
      Object.keys(books).length,
    );
  });

  it("rejects a NUL character in the genre", async () => {
    const response = await admin.get("/api/v1/books?genre=a%00b");
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.genre).toBeDefined();
  });

  it("rejects a repeated genre param", async () => {
    const response = await admin.get("/api/v1/books?genre=a&genre=b");
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.genre).toBeDefined();
  });
});

describe("GET /books read status filter", () => {
  const genre = "Zstatus Genre";
  const books = {
    wantAlpha: { title: "Status Alpha", readStatus: "want to read" },
    readingBeta: { title: "Status Beta", readStatus: "reading" },
    readGamma: { title: "Status Gamma", readStatus: "read" },
    readAlpha: { title: "Status Alpha Two", readStatus: "read" },
  };
  const ids = {} as Record<keyof typeof books, number>;

  const idsFor = (body: any[]) =>
    body.map((book) => book.id).sort((a, b) => a - b);

  beforeAll(async () => {
    for (const [key, book] of Object.entries(books)) {
      const created = await admin
        .post("/api/v1/books")
        .send({ ...book, genre, author: "Status Author" });
      expect(created.status).toBe(201);
      ids[key as keyof typeof books] = created.body.id;
    }
  });

  afterAll(async () => {
    for (const id of Object.values(ids)) {
      await admin.delete(`/api/v1/books/${id}`);
    }
  });

  it("returns only books with that read status", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre, readStatus: "read" });
    expect(response.status).toBe(200);
    expect(idsFor(response.body)).toEqual(
      [ids.readGamma, ids.readAlpha].sort((a, b) => a - b),
    );
  });

  it("combines with a title search", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ title: "Alpha", genre, readStatus: "read" });
    expect(response.status).toBe(200);
    expect(idsFor(response.body)).toEqual([ids.readAlpha]);
  });

  it("matches a read status with spaces", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre, readStatus: "want to read" });
    expect(response.status).toBe(200);
    expect(idsFor(response.body)).toEqual([ids.wantAlpha]);
  });

  it("rejects an empty readStatus", async () => {
    const response = await admin.get("/api/v1/books?readStatus=");
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.readStatus).toBeDefined();
  });

  it("rejects a read status that isn't one of the options", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ readStatus: "finished" });
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.readStatus).toBeDefined();
  });

  it("rejects a repeated readStatus param", async () => {
    const response = await admin.get(
      "/api/v1/books?readStatus=read&readStatus=reading",
    );
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.readStatus).toBeDefined();
  });
});

describe("GET /books rating filter", () => {
  const genre = "Zrating Genre";
  //Each book's ratings, in the order they're added
  const books = {
    fiveStars: { title: "Rating Five", readStatus: "read", ratings: [5] },
    threeStars: { title: "Rating Three", readStatus: "read", ratings: [3] },
    unrated: { title: "Rating None", readStatus: "want to read", ratings: [] },
    reread: { title: "Rating Reread", readStatus: "reading", ratings: [2, 5] },
  };
  const ids = {} as Record<keyof typeof books, number>;

  const idsFor = (body: any[]) =>
    body.map((book) => book.id).sort((a, b) => a - b);

  beforeAll(async () => {
    for (const [key, { ratings, ...book }] of Object.entries(books)) {
      const created = await admin
        .post("/api/v1/books")
        .send({ ...book, genre, author: "Rating Author" });
      expect(created.status).toBe(201);
      ids[key as keyof typeof books] = created.body.id;
      for (const rating of ratings) {
        const rated = await admin
          .post("/api/v1/ratings")
          .send({ bookId: created.body.id, rating });
        expect(rated.status).toBe(201);
      }
    }
  });

  afterAll(async () => {
    for (const id of Object.values(ids)) {
      await admin.delete(`/api/v1/books/${id}`);
    }
  });

  it("returns books with a rating of exactly that many stars", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre, rating: "3" });
    expect(response.status).toBe(200);
    expect(idsFor(response.body)).toEqual([ids.threeStars]);
  });

  it("matches a reread book on any of its ratings, and lists it once", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre, rating: "5" });
    expect(response.status).toBe(200);
    expect(idsFor(response.body)).toEqual(
      [ids.fiveStars, ids.reread].sort((a, b) => a - b),
    );
  });

  it("combines with the read status filter", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre, rating: "5", readStatus: "reading" });
    expect(response.status).toBe(200);
    expect(idsFor(response.body)).toEqual([ids.reread]);
  });

  it("returns an empty array when no book has that rating", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre, rating: "1" });
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it.each(["0", "6", "3.0", "3.5", "03", " 3", "abc", ""])(
    "rejects %j as a rating",
    async (rating) => {
      const response = await admin.get("/api/v1/books").query({ rating });
      expect(response.status).toBe(400);
      expect(response.body.details.fieldErrors.rating).toBeDefined();
    },
  );

  it("rejects a repeated rating param", async () => {
    const response = await admin.get("/api/v1/books?rating=3&rating=5");
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.rating).toBeDefined();
  });
});

describe("GET /books finished filter", () => {
  const genre = "Zfinished Genre";
  const today = Temporal.Now.plainDateISO();
  const monthsAgo = (months: number) => today.subtract({ months }).toString();
  //Far enough back that no other test's ratings land in it
  const oldYear = "1987";

  //Each book's ratings, in the order they're added
  const books = {
    recent: [{ rating: 4, dateFinished: monthsAgo(1) }],
    fiveMonths: [{ rating: 4, dateFinished: monthsAgo(5) }],
    tenMonths: [{ rating: 2, dateFinished: monthsAgo(10) }],
    oldYear: [{ rating: 5, dateFinished: `${oldYear}-06-15` }],
    //A future date is most likely a typo, so it shouldn't count as recent
    future: [{ rating: 4, dateFinished: monthsAgo(-1) }],
    noDate: [{ rating: 4 }],
    reread: [
      { rating: 5, dateFinished: `${oldYear}-02-01` },
      { rating: 3, dateFinished: monthsAgo(1) },
    ],
  };
  const ids = {} as Record<keyof typeof books, number>;

  const idsFor = (body: any[]) =>
    body.map((book) => book.id).sort((a, b) => a - b);
  const sorted = (...bookIds: number[]) => bookIds.sort((a, b) => a - b);

  beforeAll(async () => {
    for (const [key, ratings] of Object.entries(books)) {
      const created = await admin
        .post("/api/v1/books")
        .send({ title: `Finished ${key}`, genre, author: "Finished Author" });
      expect(created.status).toBe(201);
      ids[key as keyof typeof books] = created.body.id;
      for (const rating of ratings) {
        const rated = await admin
          .post("/api/v1/ratings")
          .send({ bookId: created.body.id, ...rating });
        expect(rated.status).toBe(201);
      }
    }
  });

  afterAll(async () => {
    for (const id of Object.values(ids)) {
      await admin.delete(`/api/v1/books/${id}`);
    }
  });

  it.each([
    ["3m", ["recent", "reread"]],
    ["6m", ["recent", "fiveMonths", "reread"]],
    ["12m", ["recent", "fiveMonths", "tenMonths", "reread"]],
    [oldYear, ["oldYear", "reread"]],
  ] as const)(
    "finished=%s returns books finished in that range",
    async (finished, expected) => {
      const response = await admin
        .get("/api/v1/books")
        .query({ genre, finished });
      expect(response.status).toBe(200);
      expect(idsFor(response.body)).toEqual(
        sorted(...expected.map((key) => ids[key])),
      );
    },
  );

  it("needs the stars and date to match the same rating", async () => {
    //The reread book's 5 stars are from 1987, not the last 3 months
    const response = await admin
      .get("/api/v1/books")
      .query({ genre, rating: "5", finished: "3m" });
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it("matches when the stars and date are on the same rating", async () => {
    const recent = await admin
      .get("/api/v1/books")
      .query({ genre, rating: "3", finished: "3m" });
    expect(idsFor(recent.body)).toEqual([ids.reread]);

    const old = await admin
      .get("/api/v1/books")
      .query({ genre, rating: "5", finished: oldYear });
    expect(idsFor(old.body)).toEqual(sorted(ids.oldYear, ids.reread));
  });

  it("still filters by stars alone", async () => {
    const response = await admin
      .get("/api/v1/books")
      .query({ genre, rating: "4" });
    expect(idsFor(response.body)).toEqual(
      sorted(ids.recent, ids.fiveMonths, ids.future, ids.noDate),
    );
  });

  it.each(["2m", "3M", "25", "20255", "0000", "last3", ""])(
    "rejects %j as finished",
    async (finished) => {
      const response = await admin.get("/api/v1/books").query({ finished });
      expect(response.status).toBe(400);
      expect(response.body.details.fieldErrors.finished).toBeDefined();
    },
  );

  it("rejects a repeated finished param", async () => {
    const response = await admin.get("/api/v1/books?finished=3m&finished=6m");
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.finished).toBeDefined();
  });

  describe("GET /finished-years", () => {
    it("lists each year once, newest first", async () => {
      const response = await admin.get("/api/v1/finished-years");
      expect(response.status).toBe(200);
      const years: number[] = response.body;
      //Two ratings were finished in 1987
      expect(years.filter((year) => year === Number(oldYear))).toHaveLength(1);
      expect(years).toContain(today.subtract({ months: 1 }).year);
      expect(years).toEqual([...years].sort((a, b) => b - a));
    });
  });
});

describe("GET /books/:id", () => {
  let bookId: number | undefined;
  let unratedBookId: number | undefined;
  //Rating ids by label, in the order they're added
  const ratingIds: Record<string, number> = {};

  beforeAll(async () => {
    const created = await admin.post("/api/v1/books").send({
      title: "Detail Book",
      author: "Detail Author",
      genre: "Zdetail Genre",
      readStatus: "read",
    });
    expect(created.status).toBe(201);
    bookId = created.body.id;
    //Added out of order, so the response order can't just be insert order
    const ratings = {
      march: "2024-03-01",
      undated: null,
      june: "2025-06-15",
      marchReread: "2024-03-01",
    };
    for (const [label, dateFinished] of Object.entries(ratings)) {
      const rated = await admin
        .post("/api/v1/ratings")
        .send({ bookId, rating: 4, dateFinished });
      expect(rated.status).toBe(201);
      ratingIds[label] = rated.body.id;
    }

    const unrated = await admin.post("/api/v1/books").send({
      title: "Detail Unrated Book",
      author: "Detail Author",
      genre: "Zdetail Genre",
    });
    expect(unrated.status).toBe(201);
    unratedBookId = unrated.body.id;
  });

  afterAll(async () => {
    for (const id of [bookId, unratedBookId]) {
      if (id) {
        await admin.delete(`/api/v1/books/${id}`);
      }
    }
  });

  it("returns the book with its ratings, newest finish first and undated last", async () => {
    const response = await admin.get(`/api/v1/books/${bookId}`);
    expect(response.status).toBe(200);
    expect(response.body.id).toBe(bookId);
    expect(response.body.title).toBe("Detail Book");
    expect(response.body.ratings.map((rating: any) => rating.id)).toEqual([
      ratingIds.june,
      ratingIds.marchReread,
      ratingIds.march,
      ratingIds.undated,
    ]);
  });

  it("returns an empty ratings list for a book with no ratings", async () => {
    const response = await admin.get(`/api/v1/books/${unratedBookId}`);
    expect(response.status).toBe(200);
    expect(response.body.ratings).toEqual([]);
  });

  it("returns 400 for an id that isn't a number", async () => {
    const response = await admin.get("/api/v1/books/abc");
    expect(response.status).toBe(400);
  });

  it("returns 404 for a book that doesn't exist", async () => {
    const response = await admin.get("/api/v1/books/2147483647");
    expect(response.status).toBe(404);
  });
});

describe("POST /books with a rating", () => {
  const book = { author: "Nested Author", genre: "Znested Genre" };
  const createdIds: number[] = [];

  //Finds what a test saved by its unique title and review, so other tests' data can't interfere
  const savedBooks = async (title: string) =>
    (await admin.get("/api/v1/books").query({ title })).body;
  const savedRatings = async (bookReviewText: string) =>
    (await admin.get("/api/v1/ratings")).body.filter(
      (rating: any) => rating.bookReviewText === bookReviewText,
    );

  afterAll(async () => {
    vi.restoreAllMocks();
    for (const id of createdIds) {
      await admin.delete(`/api/v1/books/${id}`);
    }
  });

  it("saves the book and its rating", async () => {
    const response = await admin.post("/api/v1/books").send({
      ...book,
      title: "Nested With Rating",
      readStatus: "read",
      rating: {
        rating: 5,
        dateFinished: "2026-11-30",
        bookReviewText: "Nested review one",
      },
    });
    expect(response.status).toBe(201);
    createdIds.push(response.body.id);
    //The response is still just the book
    expect(response.body.title).toBe("Nested With Rating");
    expect(response.body.rating).toBeUndefined();

    const ratings = await savedRatings("Nested review one");
    expect(ratings).toHaveLength(1);
    expect(ratings[0]).toMatchObject({
      bookId: response.body.id,
      rating: 5,
      dateFinished: "2026-11-30",
    });
  });

  it("saves a rating with only some fields", async () => {
    const response = await admin.post("/api/v1/books").send({
      ...book,
      title: "Nested Only Review",
      rating: { bookReviewText: "Nested review two" },
    });
    expect(response.status).toBe(201);
    createdIds.push(response.body.id);

    const ratings = await savedRatings("Nested review two");
    expect(ratings).toHaveLength(1);
    expect(ratings[0]).toMatchObject({
      bookId: response.body.id,
      rating: null,
      dateFinished: null,
    });
  });

  it("saves a book without a rating like before", async () => {
    const response = await admin
      .post("/api/v1/books")
      .send({ ...book, title: "Nested No Rating" });
    expect(response.status).toBe(201);
    createdIds.push(response.body.id);

    const ratings = (await admin.get("/api/v1/ratings")).body.filter(
      (rating: any) => rating.bookId === response.body.id,
    );
    expect(ratings).toEqual([]);
  });

  it.each([
    ["stars out of range", { rating: 6 }, "Too big: expected number to be <=5"],
    ["an empty rating", {}, "At least one field is required"],
    [
      "an all-null rating",
      { rating: null, dateFinished: null, bookReviewText: null },
      "At least one field is required",
    ],
    ["year 0000", { dateFinished: "0000-01-01" }, "Year must be 0001 or later"],
    [
      "a date that isn't real",
      { dateFinished: "2026-02-30" },
      "Invalid ISO date",
    ],
  ])("rejects %s and saves no book", async (_case, rating, message) => {
    const title = "Nested Rejected";
    const response = await admin
      .post("/api/v1/books")
      .send({ ...book, title, rating });
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.rating).toContain(message);
    expect(await savedBooks(title)).toEqual([]);
  });

  //Runs the real transaction, then throws after both inserts, so Postgres has to undo them
  it("rolls back the book and rating when the transaction fails", async () => {
    //The forced error is expected, so keep its stack trace out of the test output
    vi.spyOn(console, "error").mockImplementation(() => {});
    const realTransaction = db.transaction.bind(db);
    vi.spyOn(db, "transaction").mockImplementationOnce((fn) =>
      realTransaction(async (tx) => {
        await fn(tx);
        throw new Error("Forced failure after both inserts");
      }),
    );

    const title = "Nested Rolled Back";
    const response = await admin.post("/api/v1/books").send({
      ...book,
      title,
      rating: { rating: 4, bookReviewText: "Nested review rolled back" },
    });
    expect(response.status).toBe(500);
    expect(db.transaction).toHaveBeenCalledTimes(1);

    expect(await savedBooks(title)).toEqual([]);
    expect(await savedRatings("Nested review rolled back")).toEqual([]);
  });
});

describe("POST /books", () => {
  let createdBookId: number | undefined;

  beforeAll(async () => {
    const books = await admin.get("/api/v1/books");
    expect(Array.isArray(books.body)).toBe(true);
  });

  afterAll(async () => {
    if (createdBookId) {
      await admin.delete(`/api/v1/books/${createdBookId}`);
    }
  });

  it("returns a new book with completed fields", async () => {
    const data = {
      title: "Moby Dick",
      author: "Ernest Hemmingway",
      genre: "Adventure",
      readStatus: "read",
    };
    const book = await admin.post("/api/v1/books").send(data);
    expect(book.status).toBe(201);
    createdBookId = book.body.id;
    expect(book.body.title).toBe(data.title);
    expect(book.body.author).toBe(data.author);
    expect(book.body.genre).toBe(data.genre);
    expect(book.body.readStatus).toBe(data.readStatus);
  });
});

describe("PATCH /books/:id", () => {
  let existingBookId: number | undefined;
  const createData = {
    title: "Moby Dick",
    author: "Ernest Hemmingway",
    genre: "Adventure",
    readStatus: "want to read",
  };

  beforeAll(async () => {
    const books = await admin.get("/api/v1/books");
    expect(Array.isArray(books.body)).toBe(true);

    const createdBook = await admin.post("/api/v1/books").send(createData);
    expect(createdBook.status).toBe(201);
    existingBookId = createdBook.body.id;
  });

  afterAll(async () => {
    if (existingBookId) {
      await admin.delete(`/api/v1/books/${existingBookId}`);
    }
  });

  it("modifies specific book fields", async () => {
    const updateData = {
      readStatus: "read",
    };

    const modifiedBook = await admin
      .patch(`/api/v1/books/${existingBookId}`)
      .send(updateData);
    expect(modifiedBook).toBeTruthy();
    expect(modifiedBook.body.readStatus).toBe(updateData.readStatus);
    expect(modifiedBook.body.title).toBe(createData.title);
  });

  it("modifies all book fields", async () => {
    const updateData = {
      title: "Dracula",
      author: "Bram Stoker",
      genre: "Gothic Horror",
      readStatus: "read",
    };

    const modifiedBook = await admin
      .patch(`/api/v1/books/${existingBookId}`)
      .send(updateData);
    expect(modifiedBook).toBeTruthy();
    expect(modifiedBook.body.title).toBe(updateData.title);
    expect(modifiedBook.body.author).toBe(updateData.author);
    expect(modifiedBook.body.genre).toBe(updateData.genre);
    expect(modifiedBook.body.readStatus).toBe(updateData.readStatus);
  });
});

describe("book emblems", () => {
  const book = {
    title: "Emblem Book",
    author: "Emblem Author",
    genre: "Zemblem Genre",
  };
  const createdIds: number[] = [];

  const createBook = async (fields: object) => {
    const response = await admin
      .post("/api/v1/books")
      .send({ ...book, ...fields });
    expect(response.status).toBe(201);
    createdIds.push(response.body.id);
    return response.body;
  };
  const savedBook = async (id: number) =>
    (await admin.get(`/api/v1/books/${id}`)).body;

  afterEach(async () => {
    for (const id of createdIds.splice(0)) {
      await admin.delete(`/api/v1/books/${id}`);
    }
  });

  it("saves the chosen emblem and sends it in the list", async () => {
    const { id } = await createBook({ emblem: "skull" });
    const list = await admin.get("/api/v1/books").query({ title: book.title });
    expect(list.body).toEqual([
      expect.objectContaining({ id, emblem: "skull" }),
    ]);
  });

  it("leaves it empty when none is chosen", async () => {
    const { id } = await createBook({});
    expect((await savedBook(id)).emblem).toBeNull();
  });

  it("changes it, keeps it through other edits, and clears it", async () => {
    const { id } = await createBook({ emblem: "slipper" });
    const url = `/api/v1/books/${id}`;

    expect((await admin.patch(url).send({ emblem: "sword" })).status).toBe(200);
    expect((await admin.patch(url).send({ readStatus: "read" })).status).toBe(
      200,
    );
    expect((await savedBook(id)).emblem).toBe("sword");

    expect((await admin.patch(url).send({ emblem: null })).status).toBe(200);
    expect((await savedBook(id)).emblem).toBeNull();
  });

  it("rejects an emblem that doesn't exist", async () => {
    const created = await admin
      .post("/api/v1/books")
      .send({ ...book, emblem: "dragon" });
    //If this ever gets saved by mistake, it still needs to be cleaned up
    if (created.body.id) createdIds.push(created.body.id);
    expect(created.status).toBe(400);
    expect(created.body.details.fieldErrors.emblem).toBeDefined();

    const { id } = await createBook({ emblem: "rose" });
    const edited = await admin
      .patch(`/api/v1/books/${id}`)
      .send({ emblem: "dragon" });
    expect(edited.status).toBe(400);
    expect((await savedBook(id)).emblem).toBe("rose");
  });
});

describe("book synopses", () => {
  const book = {
    title: "Synopsis Book",
    author: "Synopsis Author",
    genre: "Zsynopsis Genre",
  };
  const synopsis = "A hobbit leaves home.\n\nThere's a dragon.";
  const createdIds: number[] = [];

  const createBook = async (fields: object) => {
    const response = await admin
      .post("/api/v1/books")
      .send({ ...book, ...fields });
    expect(response.status).toBe(201);
    createdIds.push(response.body.id);
    return response.body;
  };
  const savedBook = async (id: number) =>
    (await admin.get(`/api/v1/books/${id}`)).body;

  afterEach(async () => {
    for (const id of createdIds.splice(0)) {
      await admin.delete(`/api/v1/books/${id}`);
    }
  });

  it("saves it with the book and shows it to viewers", async () => {
    const { id } = await createBook({ synopsis });
    const viewed = await request(server).get(`/api/v1/books/${id}`);
    expect(viewed.body.synopsis).toBe(synopsis);
  });

  it("leaves it empty when none is sent", async () => {
    const { id } = await createBook({});
    expect((await savedBook(id)).synopsis).toBeNull();
  });

  it("changes it, keeps it through other edits, and clears it", async () => {
    const { id } = await createBook({ synopsis: "First draft" });
    const url = `/api/v1/books/${id}`;

    expect((await admin.patch(url).send({ synopsis })).status).toBe(200);
    expect((await admin.patch(url).send({ readStatus: "read" })).status).toBe(
      200,
    );
    expect((await savedBook(id)).synopsis).toBe(synopsis);

    expect((await admin.patch(url).send({ synopsis: null })).status).toBe(200);
    expect((await savedBook(id)).synopsis).toBeNull();
  });

  it("rejects a synopsis that isn't text", async () => {
    const { id } = await createBook({ synopsis });
    const edited = await admin
      .patch(`/api/v1/books/${id}`)
      .send({ synopsis: 5 });
    expect(edited.status).toBe(400);
    expect(edited.body.details.fieldErrors.synopsis).toBeDefined();
    expect((await savedBook(id)).synopsis).toBe(synopsis);
  });
});

describe("PATCH /books/:id with a rating", () => {
  const original = {
    title: "Patch Rating Book",
    author: "Patch Rating Author",
    genre: "Zpatch Rating Genre",
    readStatus: "reading",
  };
  const missingBookId = 999999;
  let bookId: number | undefined;

  const savedBook = async () =>
    (await admin.get(`/api/v1/books/${bookId}`)).body;

  beforeEach(async () => {
    const created = await admin.post("/api/v1/books").send(original);
    expect(created.status).toBe(201);
    bookId = created.body.id;
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    if (bookId) await admin.delete(`/api/v1/books/${bookId}`);
    bookId = undefined;
  });

  it("saves the book changes and a new rating", async () => {
    const rating = {
      rating: 5,
      dateFinished: "2026-11-30",
      bookReviewText: "Patched review",
    };
    const response = await admin
      .patch(`/api/v1/books/${bookId}`)
      .send({ readStatus: "read", rating });
    expect(response.status).toBe(200);
    expect(response.body.readStatus).toBe("read");
    //The response is still just the book
    expect(response.body.rating).toBeUndefined();

    const saved = await savedBook();
    expect(saved).toMatchObject({ ...original, readStatus: "read" });
    expect(saved.ratings).toEqual([expect.objectContaining(rating)]);
  });

  it("adds a rating without changing the book", async () => {
    const response = await admin
      .patch(`/api/v1/books/${bookId}`)
      .send({ rating: { rating: 3 } });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject(original);

    const saved = await savedBook();
    expect(saved).toMatchObject(original);
    expect(saved.ratings).toHaveLength(1);
  });

  it("keeps the old rating when a reread is added", async () => {
    for (const stars of [2, 5]) {
      const response = await admin
        .patch(`/api/v1/books/${bookId}`)
        .send({ rating: { rating: stars } });
      expect(response.status).toBe(200);
    }
    const saved = await savedBook();
    expect(saved.ratings.map((rating: any) => rating.rating)).toEqual([5, 2]);
  });

  it("adds no rating when none is sent", async () => {
    const response = await admin
      .patch(`/api/v1/books/${bookId}`)
      .send({ title: "Patch Rating Retitled" });
    expect(response.status).toBe(200);
    expect((await savedBook()).ratings).toEqual([]);
  });

  it.each([
    ["a rating only", {}],
    ["book fields and a rating", { readStatus: "read" }],
  ])("returns 404 for a missing book sent %s", async (_case, fields) => {
    const response = await admin
      .patch(`/api/v1/books/${missingBookId}`)
      .send({ ...fields, rating: { rating: 4 } });
    expect(response.status).toBe(404);
  });

  it.each([
    ["an all-null", { rating: null, dateFinished: null, bookReviewText: null }],
    ["a blank review", { bookReviewText: "   " }],
  ])("rejects %s rating and leaves the book alone", async (_case, rating) => {
    const response = await admin
      .patch(`/api/v1/books/${bookId}`)
      .send({ readStatus: "read", rating });
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.rating).toContain(
      "At least one field is required",
    );
    expect(await savedBook()).toMatchObject({ ...original, ratings: [] });
  });

  //Runs the real transaction, then throws after both writes, so Postgres has to undo them
  it("rolls back the book changes and rating when the transaction fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const realTransaction = db.transaction.bind(db);
    vi.spyOn(db, "transaction").mockImplementationOnce((fn) =>
      realTransaction(async (tx) => {
        await fn(tx);
        throw new Error("Forced failure after both writes");
      }),
    );

    const response = await admin
      .patch(`/api/v1/books/${bookId}`)
      .send({ readStatus: "read", rating: { rating: 4 } });
    expect(response.status).toBe(500);
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(await savedBook()).toMatchObject({ ...original, ratings: [] });
  });
});

describe("DELETE /books/:id", () => {
  let existingBookId: number | undefined;
  const createData = {
    title: "Moby Dick",
    author: "Ernest Hemmingway",
    genre: "Adventure",
    readStatus: "want to read",
  };

  beforeAll(async () => {
    const books = await admin.get("/api/v1/books");
    expect(Array.isArray(books.body)).toBe(true);

    const createdBook = await admin.post("/api/v1/books").send(createData);
    expect(createdBook.status).toBe(201);
    existingBookId = createdBook.body.id;
  });

  it("deletes individual books", async () => {
    const deleteBook = await admin.delete(`/api/v1/books/${existingBookId}`);
    expect(deleteBook.status).toBe(200);
    expect(deleteBook.body.id).toBe(existingBookId);

    const checkBooks = await admin.get("/api/v1/books");
    const stillExists = checkBooks.body.some(
      (book: any) => book.id === existingBookId,
    );
    expect(stillExists).toBe(false);
  });
});

describe("book failure cases", () => {
  let existingBookId: number | undefined;
  const missingBookId = 999999;

  beforeAll(async () => {
    const createdBook = await admin.post("/api/v1/books").send({
      title: "Frankenstein",
      author: "Mary Shelley",
      genre: "Gothic Horror",
    });
    expect(createdBook.status).toBe(201);
    existingBookId = createdBook.body.id;
  });

  afterAll(async () => {
    if (existingBookId) {
      await admin.delete(`/api/v1/books/${existingBookId}`);
    }
  });

  it("returns 201 when a book is created", async () => {
    const response = await admin.post("/api/v1/books").send({
      title: "Emma",
      author: "Jane Austen",
      genre: "Classic",
    });
    expect(response.status).toBe(201);
    await admin.delete(`/api/v1/books/${response.body.id}`);
  });

  it("returns 400 when required fields are missing", async () => {
    const response = await admin
      .post("/api/v1/books")
      .send({ title: "No Author" });
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.author).toBeDefined();
    expect(response.body.details.fieldErrors.genre).toBeDefined();
  });

  it("returns 400 when a required field is blank", async () => {
    const response = await admin
      .post("/api/v1/books")
      .send({ title: "   ", author: "Someone", genre: "Fiction" });
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.title).toBeDefined();
  });

  it("returns 400 when the body is not valid JSON", async () => {
    const response = await admin
      .post("/api/v1/books")
      .set("Content-Type", "application/json")
      .send('{"title": "broken"');
    expect(response.status).toBe(400);
    expect(response.body.error).toBeDefined();
  });

  it("returns 400 when the id is not a number", async () => {
    const response = await admin
      .patch("/api/v1/books/abc")
      .send({ readStatus: "read" });
    expect(response.status).toBe(400);
  });

  it("returns 400 when an update has no fields", async () => {
    const response = await admin
      .patch(`/api/v1/books/${existingBookId}`)
      .send({});
    expect(response.status).toBe(400);
  });

  it("returns 400 when an update only has unknown fields", async () => {
    const response = await admin
      .patch(`/api/v1/books/${existingBookId}`)
      .send({ notAField: "x" });
    expect(response.status).toBe(400);
  });

  it("explains an empty update in formErrors", async () => {
    const response = await admin
      .patch(`/api/v1/books/${existingBookId}`)
      .send({});
    expect(response.body.details.formErrors).toContain(
      "At least one field is required",
    );
  });

  it("returns 400 when the id is too large for the database", async () => {
    const response = await admin.delete("/api/v1/books/3000000000");
    expect(response.status).toBe(400);
  });

  it("returns 400 when a required field is sent as null", async () => {
    const response = await admin
      .patch(`/api/v1/books/${existingBookId}`)
      .send({ title: null });
    expect(response.status).toBe(400);
  });

  it("returns 404 when updating a book that does not exist", async () => {
    const response = await admin
      .patch(`/api/v1/books/${missingBookId}`)
      .send({ readStatus: "read" });
    expect(response.status).toBe(404);
  });

  it("returns 404 when deleting a book that does not exist", async () => {
    const response = await admin.delete(`/api/v1/books/${missingBookId}`);
    expect(response.status).toBe(404);
  });
});

describe("read status and genre", () => {
  const createdBookIds: number[] = [];

  async function createBook(data: object) {
    const response = await admin
      .post("/api/v1/books")
      .send({ title: "Dune", author: "Frank Herbert", ...data });
    if (response.body.id) {
      createdBookIds.push(response.body.id);
    }
    return response;
  }

  afterAll(async () => {
    for (const id of createdBookIds) {
      await admin.delete(`/api/v1/books/${id}`);
    }
  });

  it("accepts each allowed read status", async () => {
    for (const readStatus of ["want to read", "reading", "read"]) {
      const response = await createBook({ genre: "Sci-Fi", readStatus });
      expect(response.status).toBe(201);
      expect(response.body.readStatus).toBe(readStatus);
    }
  });

  it("returns 400 for a read status outside the allowed list", async () => {
    const response = await createBook({
      genre: "Sci-Fi",
      readStatus: "Want To Read",
    });
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.readStatus).toBeDefined();
  });

  it("reuses an existing genre's spelling when the case differs", async () => {
    await createBook({ genre: "Zzmatch Genre" });
    const response = await createBook({ genre: "  zzmatch genre " });
    expect(response.body.genre).toBe("Zzmatch Genre");
  });

  it("reuses an existing genre's spelling when editing", async () => {
    await createBook({ genre: "Zzedit Genre" });
    const created = await createBook({ genre: "Placeholder" });
    const response = await admin
      .patch(`/api/v1/books/${created.body.id}`)
      .send({ genre: "ZZEDIT GENRE" });
    expect(response.body.genre).toBe("Zzedit Genre");
  });

  it("lets a book fix the capitalization of its own genre", async () => {
    const created = await createBook({ genre: "zzfix genre" });
    const response = await admin
      .patch(`/api/v1/books/${created.body.id}`)
      .send({ genre: "Zzfix Genre" });
    expect(response.body.genre).toBe("Zzfix Genre");
  });

  it("treats % and _ in a genre as plain text", async () => {
    await createBook({ genre: "Zzwild Card" });
    const percent = await createBook({ genre: "Zzwild%" });
    expect(percent.body.genre).toBe("Zzwild%");
    const underscore = await createBook({ genre: "Zzwild_Card" });
    expect(underscore.body.genre).toBe("Zzwild_Card");
  });

  it("lists each genre once in alphabetical order", async () => {
    await createBook({ genre: "Zzmatch Genre" });
    await createBook({ genre: "Zzlist Genre" });
    await createBook({ genre: "zzlist genre" });
    const response = await admin.get("/api/v1/genres");
    expect(response.status).toBe(200);
    const matches = response.body.filter((genre: string) =>
      genre.toLowerCase().startsWith("zzlist"),
    );
    expect(matches).toEqual(["Zzlist Genre"]);
    expect(response.body.indexOf("Zzlist Genre")).toBeLessThan(
      response.body.indexOf("Zzmatch Genre"),
    );
  });
});
