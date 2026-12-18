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
