import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  afterEach,
  vi,
} from "vitest";
import request from "supertest";
import {
  loginAsAdmin,
  logoutAdmin,
  deleteBooks,
  server,
  type AdminAgent,
} from "./helpers.js";
import { db } from "../prisma/db.js";

let admin: AdminAgent;
const createdIds: number[] = [];

beforeAll(async () => {
  admin = await loginAsAdmin();
});

afterEach(async () => {
  vi.restoreAllMocks();
  try {
    await deleteBooks(admin, createdIds.splice(0));
  } finally {
    //Deleting a book keeps its series, so clear the ones these tests made up
    await db.orm.public.Series.where((series) =>
      series.name.ilike("zz%"),
    ).deleteAndCount();
  }
});

afterAll(async () => {
  await logoutAdmin(admin);
});

const genre = "Zseries Genre";
const book = { title: "Series Book", author: "Series Author", genre };

async function createBook(fields: object = {}): Promise<number> {
  const res = await admin.post("/api/v1/books").send({ ...book, ...fields });
  expect(res.status).toBe(201);
  createdIds.push(res.body.id);
  return res.body.id;
}

const patchBook = (id: number, body: object) =>
  admin.patch(`/api/v1/books/${id}`).send(body);

//As a viewer, because a book's series isn't private
async function savedBook(id: number) {
  const res = await request(server).get(`/api/v1/books/${id}`);
  expect(res.status).toBe(200);
  return res.body;
}

async function suggestedSeries() {
  const res = await request(server).get("/api/v1/series");
  expect(res.status).toBe(200);
  return res.body.filter((series: any) => /^zz/i.test(series.name));
}

const findSeries = (name: string) =>
  db.orm.public.Series.where({ name }).first();

describe("saving a book's series", () => {
  it("saves the series and a decimal number", async () => {
    const id = await createBook({
      series: { name: "Zz Locked Tomb", position: 2.5 },
    });
    const saved = await savedBook(id);
    expect(saved.series).toMatchObject({ name: "Zz Locked Tomb" });
    expect(saved.seriesId).toBe(saved.series.id);
    expect(saved.seriesPosition).toBe(2.5);

    const list = await request(server).get("/api/v1/books").query({ genre });
    expect(list.body[0]).toMatchObject({
      seriesId: saved.series.id,
      seriesPosition: 2.5,
    });
  });

  it("saves a book without a number", async () => {
    const id = await createBook({ series: { name: "Zz Locked Tomb" } });
    const saved = await savedBook(id);
    expect(saved.series).toMatchObject({ name: "Zz Locked Tomb" });
    expect(saved.seriesPosition).toBeNull();
  });

  it("saves the series with a rating and tags in the same request", async () => {
    const id = await createBook({
      series: { name: "Zz Locked Tomb", position: 1 },
      rating: { rating: 5 },
      tags: [{ type: "season", name: "fall" }],
    });
    const saved = await savedBook(id);
    expect(saved).toMatchObject({
      series: { name: "Zz Locked Tomb" },
      seriesPosition: 1,
      ratings: [{ rating: 5 }],
      tags: [{ type: "season", name: "fall" }],
    });
  });

  it("sends null for a book that isn't in a series", async () => {
    const saved = await savedBook(await createBook());
    expect(saved.series).toBeNull();
    expect(saved.seriesId).toBeNull();
    expect(saved.seriesPosition).toBeNull();
  });

  it("changes the series, keeps it through other edits, and replaces the number", async () => {
    const id = await createBook({ series: { name: "Zz First", position: 1 } });

    const moved = await patchBook(id, {
      series: { name: "Zz Second", position: 3 },
    });
    expect(moved.status).toBe(200);
    expect((await savedBook(id)).series).toMatchObject({ name: "Zz Second" });

    await patchBook(id, { title: "Renamed" });
    expect(await savedBook(id)).toMatchObject({
      series: { name: "Zz Second" },
      seriesPosition: 3,
    });

    await patchBook(id, { series: { name: "Zz Second" } });
    expect((await savedBook(id)).seriesPosition).toBeNull();

    await patchBook(id, { series: { name: "Zz Second", position: 4 } });
    await patchBook(id, { series: { name: "Zz Second", position: null } });
    expect((await savedBook(id)).seriesPosition).toBeNull();
  });

  it("takes a book out of its series with null and keeps the series", async () => {
    const id = await createBook({ series: { name: "Zz Left", position: 1 } });
    const res = await patchBook(id, { series: null });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ seriesId: null, seriesPosition: null });
    expect(await findSeries("Zz Left")).not.toBeNull();
  });

  it("returns 404 for a book that doesn't exist and doesn't make the series", async () => {
    const res = await patchBook(2147483647, { series: { name: "Zz Nobody" } });
    expect(res.status).toBe(404);
    expect(await findSeries("Zz Nobody")).toBeNull();
  });

  it("rolls back the book and series when the transaction fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const id = await createBook({ series: { name: "Zz Kept", position: 1 } });
    const realTransaction = db.transaction.bind(db);
    vi.spyOn(db, "transaction").mockImplementationOnce((fn) =>
      realTransaction(async (tx) => {
        await fn(tx);
        throw new Error("Forced failure after saving the series");
      }),
    );

    const res = await patchBook(id, {
      title: "Rolled Back",
      series: { name: "Zz Lost", position: 2 },
    });
    expect(res.status).toBe(500);
    expect(db.transaction).toHaveBeenCalledTimes(1);

    expect(await savedBook(id)).toMatchObject({
      title: book.title,
      series: { name: "Zz Kept" },
      seriesPosition: 1,
    });
    expect(await findSeries("Zz Lost")).toBeNull();
  });
});

describe("series spelling", () => {
  it("joins an existing series and keeps its spelling", async () => {
    const first = await createBook({ series: { name: "Zz Locked Tomb" } });
    const second = await createBook({ series: { name: "zz locked tomb" } });
    const firstSeries = (await savedBook(first)).series;
    expect((await savedBook(second)).series).toEqual(firstSeries);
    expect(firstSeries.name).toBe("Zz Locked Tomb");
  });

  it("keeps the spelling even when no other book is in the series", async () => {
    const id = await createBook({ series: { name: "Zz Locked Tomb" } });
    await patchBook(id, { series: { name: "zz LOCKED tomb" } });
    expect((await savedBook(id)).series.name).toBe("Zz Locked Tomb");
  });

  it("treats % and _ as plain text", async () => {
    await createBook({ series: { name: "Zz Series 100" } });
    const id = await createBook({ series: { name: "Zz_Series 100%" } });
    expect((await savedBook(id)).series.name).toBe("Zz_Series 100%");
  });
});

describe("GET /series", () => {
  it("lists each series once with its book count, in alphabetical order", async () => {
    await createBook({ series: { name: "Zz Beta", position: 1 } });
    await createBook({ series: { name: "Zz Alpha", position: 1 } });
    await createBook({ series: { name: "zz beta", position: 2 } });

    const series = await suggestedSeries();
    expect(series.map(({ name, bookCount }: any) => [name, bookCount])).toEqual([
      ["Zz Alpha", 1],
      ["Zz Beta", 2],
    ]);
    expect(Object.keys(series[0]).sort()).toEqual(["bookCount", "id", "name"]);
  });

  it("leaves out a series once it has no books", async () => {
    const id = await createBook({ series: { name: "Zz Empty" } });
    await patchBook(id, { series: null });
    expect(await suggestedSeries()).toEqual([]);
  });
});

describe("invalid series", () => {
  it.each([
    ["a number of 0", { name: "Zz Bad", position: 0 }],
    ["a negative number", { name: "Zz Bad", position: -1 }],
    ["a number over 10000", { name: "Zz Bad", position: 10001 }],
    ["a number sent as text", { name: "Zz Bad", position: "2" }],
    ["a blank name", { name: "   " }],
    ["a name over 200 characters", { name: "z".repeat(201) }],
    ["a NUL character", { name: "zz\0" }],
    ["a number without a name", { position: 1 }],
  ])("rejects %s and keeps the old series", async (_case, badSeries) => {
    const id = await createBook({ series: { name: "Zz Kept", position: 1 } });
    const res = await patchBook(id, { series: badSeries });
    expect(res.status).toBe(400);
    expect(res.body.details.fieldErrors.series).toBeDefined();
    expect(await savedBook(id)).toMatchObject({
      series: { name: "Zz Kept" },
      seriesPosition: 1,
    });
  });

  it("rejects null when creating a book", async () => {
    const res = await admin
      .post("/api/v1/books")
      .send({ ...book, series: null });
    expect(res.status).toBe(400);
    expect(res.body.details.fieldErrors.series).toBeDefined();
  });
});

describe("database checks", () => {
  it("won't save a number for a book with no series", async () => {
    const id = await createBook();
    await expect(
      db.orm.public.Books.where({ id }).update({ seriesPosition: 1 }),
    ).rejects.toThrow();
  });

  it("won't save a number of 0 or below", async () => {
    const id = await createBook({ series: { name: "Zz Checked" } });
    await expect(
      db.orm.public.Books.where({ id }).update({ seriesPosition: 0 }),
    ).rejects.toThrow();
  });
});

const seriesIdOf = async (bookId: number) =>
  (await savedBook(bookId)).series.id as number;

async function addRating(bookId: number, fields: object) {
  const res = await admin
    .post("/api/v1/ratings")
    .send({ bookId, ...fields });
  expect(res.status).toBe(201);
}

//As a viewer, because the series page is public
async function seriesPage(id: number) {
  const res = await request(server).get(`/api/v1/series/${id}`);
  expect(res.status).toBe(200);
  return res.body;
}

describe("GET /series/:id", () => {
  it("lists the books by number, then title, with unnumbered books last", async () => {
    const inSeries = (title: string, position?: number) =>
      createBook({ title, series: { name: "Zz Order", position } });
    const id = await inSeries("Zz C", 2);
    await inSeries("Zz B");
    await inSeries("Zz A");
    await inSeries("Zz D", 1);
    await inSeries("Zz E", 0.5);

    const page = await seriesPage(await seriesIdOf(id));
    expect(page).toMatchObject({ name: "Zz Order", rating: null });
    expect(page.books.map((book: any) => book.title)).toEqual([
      "Zz E",
      "Zz D",
      "Zz C",
      "Zz A",
      "Zz B",
    ]);
    expect(Object.keys(page.books[0]).sort()).toEqual([
      "author",
      "emblem",
      "id",
      "latestRating",
      "readStatus",
      "seriesPosition",
      "title",
    ]);
  });

  it("averages each book's latest rating that has stars", async () => {
    const reread = await createBook({
      series: { name: "Zz Average", position: 1 },
    });
    await addRating(reread, { rating: 2, dateFinished: "2020-01-01" });
    await addRating(reread, { rating: 5, dateFinished: "2024-01-01" });
    //Undated ratings come after dated ones, like on the book page
    await addRating(reread, { rating: 1 });

    const unstarred = await createBook({
      series: { name: "Zz Average", position: 2 },
    });
    await addRating(unstarred, { rating: 3, dateFinished: "2023-01-01" });
    await addRating(unstarred, {
      dateFinished: "2025-01-01",
      bookReviewText: "Zz secret review",
    });

    await createBook({ series: { name: "Zz Average", position: 3 } });

    const page = await seriesPage(await seriesIdOf(reread));
    expect(page.books.map((book: any) => book.latestRating)).toEqual([
      5,
      3,
      null,
    ]);
    expect(page.averageRating).toBe(4);
    expect(JSON.stringify(page)).not.toContain("Zz secret review");
  });

  it("sends a null average when no book has stars", async () => {
    const id = await createBook({ series: { name: "Zz No Stars" } });
    await addRating(id, { dateFinished: "2024-01-01" });
    const page = await seriesPage(await seriesIdOf(id));
    expect(page.averageRating).toBeNull();
  });

  it("still loads a series with no books", async () => {
    const id = await createBook({ series: { name: "Zz Empty Page" } });
    const seriesId = await seriesIdOf(id);
    await patchBook(id, { series: null });
    const page = await seriesPage(seriesId);
    expect(page).toMatchObject({ books: [], averageRating: null });
  });

  it("returns 404 for a series that doesn't exist and 400 for a bad id", async () => {
    const missing = await request(server).get("/api/v1/series/2147483647");
    expect(missing.status).toBe(404);
    const bad = await request(server).get("/api/v1/series/abc");
    expect(bad.status).toBe(400);
  });
});

const patchSeries = (id: number, body: object) =>
  admin.patch(`/api/v1/series/${id}`).send(body);

describe("PATCH /series/:id", () => {
  it("sets and clears my rating", async () => {
    const seriesId = await seriesIdOf(
      await createBook({ series: { name: "Zz Rated" } }),
    );
    const rated = await patchSeries(seriesId, { rating: 5 });
    expect(rated.status).toBe(200);
    expect(rated.body).toMatchObject({ name: "Zz Rated", rating: 5 });
    expect((await seriesPage(seriesId)).rating).toBe(5);

    await patchSeries(seriesId, { rating: null });
    expect((await seriesPage(seriesId)).rating).toBeNull();
  });

  it("renames the series for every book in it", async () => {
    const id = await createBook({ series: { name: "Zz Old Name" } });
    const res = await patchSeries(await seriesIdOf(id), { name: " Zz New Name " });
    expect(res.status).toBe(200);
    expect((await savedBook(id)).series.name).toBe("Zz New Name");
  });

  it("renames and rates in one request and keeps each book's number", async () => {
    const id = await createBook({ series: { name: "Zz Both", position: 3 } });
    const res = await patchSeries(await seriesIdOf(id), {
      name: "Zz Both Renamed",
      rating: 4,
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: "Zz Both Renamed", rating: 4 });
    expect(await savedBook(id)).toMatchObject({
      series: { name: "Zz Both Renamed" },
      seriesPosition: 3,
    });
  });

  it("lets a series fix its own capitalization", async () => {
    const id = await createBook({ series: { name: "Zz caps" } });
    const res = await patchSeries(await seriesIdOf(id), { name: "Zz Caps" });
    expect(res.status).toBe(200);
    expect((await savedBook(id)).series.name).toBe("Zz Caps");
  });

  it("returns 409 for a name another series has, ignoring capitalization", async () => {
    await createBook({ series: { name: "Zz Taken" } });
    const id = await createBook({ series: { name: "Zz Other" } });
    const res = await patchSeries(await seriesIdOf(id), { name: "zz taken" });
    expect(res.status).toBe(409);
    expect((await savedBook(id)).series.name).toBe("Zz Other");
  });

  it("returns 404 for a series that doesn't exist and 400 for a bad id", async () => {
    const missing = await patchSeries(2147483647, { rating: 3 });
    expect(missing.status).toBe(404);
    const bad = await admin.patch("/api/v1/series/abc").send({ rating: 3 });
    expect(bad.status).toBe(400);
  });

  it.each([
    ["an empty body", {}],
    ["only a field it doesn't know", { unknownField: 1 }],
    ["a rating of 0", { rating: 0 }],
    ["a rating of 6", { rating: 6 }],
    ["a half star", { rating: 2.5 }],
    ["a rating sent as text", { rating: "5" }],
    ["a blank name", { name: "   " }],
    ["a name over 200 characters", { name: "z".repeat(201) }],
    ["a NUL character", { name: "zz\0" }],
  ])("rejects %s", async (_case, body) => {
    const seriesId = await seriesIdOf(
      await createBook({ series: { name: "Zz Unchanged" } }),
    );
    const res = await patchSeries(seriesId, body);
    expect(res.status).toBe(400);
    expect(await seriesPage(seriesId)).toMatchObject({
      name: "Zz Unchanged",
      rating: null,
    });
  });

  it("returns 401 for viewers and changes nothing", async () => {
    const seriesId = await seriesIdOf(
      await createBook({ series: { name: "Zz Viewer Patch" } }),
    );
    const res = await request(server)
      .patch(`/api/v1/series/${seriesId}`)
      .send({ rating: 1 });
    expect(res.status).toBe(401);
    expect((await seriesPage(seriesId)).rating).toBeNull();
  });
});

describe("DELETE /series/:id", () => {
  it("keeps its books and clears their series and number", async () => {
    const first = await createBook({ series: { name: "Zz Gone", position: 1 } });
    const second = await createBook({
      series: { name: "Zz Gone", position: 2 },
    });
    const res = await admin.delete(`/api/v1/series/${await seriesIdOf(first)}`);
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Zz Gone");

    for (const id of [first, second]) {
      expect(await savedBook(id)).toMatchObject({
        series: null,
        seriesId: null,
        seriesPosition: null,
      });
    }
    expect(await findSeries("Zz Gone")).toBeNull();
  });

  it("returns 404 for a series that doesn't exist and 400 for a bad id", async () => {
    const missing = await admin.delete("/api/v1/series/2147483647");
    expect(missing.status).toBe(404);
    const bad = await admin.delete("/api/v1/series/abc");
    expect(bad.status).toBe(400);
  });

  it("returns 401 for viewers and keeps the series", async () => {
    const id = await createBook({ series: { name: "Zz Viewer Delete" } });
    const res = await request(server).delete(
      `/api/v1/series/${await seriesIdOf(id)}`,
    );
    expect(res.status).toBe(401);
    expect((await savedBook(id)).series.name).toBe("Zz Viewer Delete");
  });
});

describe("series review", () => {
  it("saves, changes, and clears a review on its own", async () => {
    const seriesId = await seriesIdOf(
      await createBook({ series: { name: "Zz Reviewed" } }),
    );
    const saved = await patchSeries(seriesId, { review: "Loved it.\n\nAll of it." });
    expect(saved.status).toBe(200);
    expect(saved.body.review).toBe("Loved it.\n\nAll of it.");

    const changed = await patchSeries(seriesId, { review: "Changed my mind" });
    expect(changed.status).toBe(200);
    const page = await admin.get(`/api/v1/series/${seriesId}`);
    expect(page.body.review).toBe("Changed my mind");

    await patchSeries(seriesId, { review: null });
    expect((await admin.get(`/api/v1/series/${seriesId}`)).body.review).toBeNull();
  });

  it("sends the review to me and null to viewers, and isn't cached", async () => {
    const seriesId = await seriesIdOf(
      await createBook({ series: { name: "Zz Private" } }),
    );
    await patchSeries(seriesId, { review: "Zz private thoughts" });

    const mine = await admin.get(`/api/v1/series/${seriesId}`);
    expect(mine.body.review).toBe("Zz private thoughts");
    expect(mine.headers["cache-control"]).toBe("private, no-store");

    const viewers = await request(server).get(`/api/v1/series/${seriesId}`);
    expect(viewers.body.review).toBeNull();
    expect(JSON.stringify(viewers.body)).not.toContain("Zz private thoughts");
    expect(viewers.headers["cache-control"]).toBe("private, no-store");
  });

  it("never shows on a book's page, even for me", async () => {
    const id = await createBook({ series: { name: "Zz Book Page" } });
    await patchSeries(await seriesIdOf(id), { review: "Zz series only" });

    for (const client of [admin, request(server)]) {
      const book = await client.get(`/api/v1/books/${id}`);
      expect(Object.keys(book.body.series).sort()).toEqual([
        "id",
        "name",
        "rating",
      ]);
      expect(JSON.stringify(book.body)).not.toContain("Zz series only");
    }
  });

  it("saves the review together with the name and score", async () => {
    const seriesId = await seriesIdOf(
      await createBook({ series: { name: "Zz All Three" } }),
    );
    const res = await patchSeries(seriesId, {
      name: "Zz All Three Renamed",
      rating: 3,
      review: "Zz all at once",
    });
    expect(res.status).toBe(200);
    expect((await admin.get(`/api/v1/series/${seriesId}`)).body).toMatchObject({
      name: "Zz All Three Renamed",
      rating: 3,
      review: "Zz all at once",
    });
  });

  it.each([
    ["a NUL character", "zz\0"],
    ["a review that isn't text", 5],
  ])("rejects %s and keeps the old review", async (_case, review) => {
    const seriesId = await seriesIdOf(
      await createBook({ series: { name: "Zz Nul Review" } }),
    );
    await patchSeries(seriesId, { review: "Kept" });
    const res = await patchSeries(seriesId, { review });
    expect(res.status).toBe(400);
    expect(res.body.details.fieldErrors.review).toBeDefined();
    expect((await admin.get(`/api/v1/series/${seriesId}`)).body.review).toBe(
      "Kept",
    );
  });

  it("returns 401 for viewers and saves nothing", async () => {
    const seriesId = await seriesIdOf(
      await createBook({ series: { name: "Zz Viewer Review" } }),
    );
    const res = await request(server)
      .patch(`/api/v1/series/${seriesId}`)
      .send({ review: "Not mine" });
    expect(res.status).toBe(401);
    expect((await admin.get(`/api/v1/series/${seriesId}`)).body.review).toBeNull();
  });
});
