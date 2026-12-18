import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { Temporal } from "temporal-polyfill";
import { loginAsAdmin, logoutAdmin, deleteBooks, server, type AdminAgent } from "./helpers.js";

let admin: AdminAgent;

beforeAll(async () => {
  admin = await loginAsAdmin();
});

afterAll(async () => {
  await logoutAdmin(admin);
});

describe("GET /books order", () => {
  const genre = "Zorder Genre";
  const createdIds: number[] = [];

  const listedIds = async () =>
    (await request(server).get("/api/v1/books").query({ genre })).body.map(
      (book: any) => book.id,
    );

  //Saved out of order, so leaving the title or id out of the sort fails the test.
  //"A Psalm" has a later id than the first "Record", and Postgres usually writes an edited row at the end of the table
  beforeAll(async () => {
    for (const [author, title] of [
      ["Tamsyn Muir", "Gideon the Ninth"],
      ["Becky Chambers", "Record"],
      ["Becky Chambers", "A Psalm"],
      ["ann leckie", "Provenance"],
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
    await deleteBooks(admin, createdIds);
  });

  it("sorts by author, then title, then id, and an edit doesn't move a book", async () => {
    const expected = [3, 2, 1, 4, 0].map((index) => createdIds[index]);
    expect(await listedIds()).toEqual(expected);

    const edited = await admin
      .patch(`/api/v1/books/${createdIds[1]}`)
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
    await deleteBooks(admin, Object.values(ids));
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
    await deleteBooks(admin, Object.values(ids));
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
    await deleteBooks(admin, Object.values(ids));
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
    await deleteBooks(admin, Object.values(ids));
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
