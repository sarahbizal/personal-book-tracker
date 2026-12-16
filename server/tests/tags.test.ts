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
import { loginAsAdmin, logoutAdmin, type AdminAgent } from "./helpers.js";
import { app } from "../src/app.js";
import { db } from "../prisma/db.js";

let admin: AdminAgent;
const createdIds: number[] = [];

beforeAll(async () => {
  admin = await loginAsAdmin();
});

afterEach(async () => {
  vi.restoreAllMocks();
  for (const id of createdIds.splice(0)) {
    await admin.delete(`/api/v1/books/${id}`);
  }
  //Deleting a book keeps its tags, so clear the ones these tests made up
  await db.orm.public.Tags.where((tag) =>
    tag.name.ilike("zz%"),
  ).deleteAndCount();
});

afterAll(async () => {
  await logoutAdmin(admin);
});

const book = { title: "Tagged Book", author: "Tag Author", genre: "Ztag Genre" };

async function createBook(fields: object = {}): Promise<number> {
  const res = await admin.post("/api/v1/books").send({ ...book, ...fields });
  expect(res.status).toBe(201);
  createdIds.push(res.body.id);
  return res.body.id;
}

const patchBook = (id: number, body: object) =>
  admin.patch(`/api/v1/books/${id}`).send(body);

//As a viewer, because tags aren't private
async function savedTags(id: number) {
  const res = await request(app).get(`/api/v1/books/${id}`);
  return res.body.tags.map((tag: any) => [tag.type, tag.name]);
}

async function suggestedTropes() {
  const res = await request(app).get("/api/v1/tags");
  expect(res.status).toBe(200);
  return res.body
    .filter((tag: any) => tag.type === "trope" && /^zz/i.test(tag.name))
    .map((tag: any) => tag.name);
}

const trope = (name: string) => ({ type: "trope", name });

describe("saving tags with a book", () => {
  it("saves every type, with more than one season", async () => {
    const id = await createBook({
      tags: [
        { type: "season", name: "fall" },
        { type: "season", name: "winter" },
        { type: "trope", name: "Zz Found Family" },
        { type: "mood", name: "Zz Cozy" },
        { type: "author identity", name: "BIPOC" },
        { type: "author identity", name: "nonbinary" },
      ],
    });
    expect(await savedTags(id)).toEqual(
      expect.arrayContaining([
        ["season", "fall"],
        ["season", "winter"],
        ["trope", "Zz Found Family"],
        ["mood", "Zz Cozy"],
        ["author identity", "BIPOC"],
        ["author identity", "nonbinary"],
      ]),
    );
    expect(await savedTags(id)).toHaveLength(6);
  });

  it("sends an empty list for a book without tags", async () => {
    expect(await savedTags(await createBook())).toEqual([]);
  });

  it("replaces them, keeps them through other edits, and clears them", async () => {
    const id = await createBook({ tags: [trope("Zz First")] });

    expect((await patchBook(id, { tags: [trope("Zz Second")] })).status).toBe(
      200,
    );
    expect((await patchBook(id, { readStatus: "read" })).status).toBe(200);
    expect(await savedTags(id)).toEqual([["trope", "Zz Second"]]);

    expect((await patchBook(id, { tags: [] })).status).toBe(200);
    expect(await savedTags(id)).toEqual([]);
  });

  it("returns 404 when tagging a book that doesn't exist", async () => {
    const res = await patchBook(2147483647, { tags: [trope("Zz Nobody")] });
    expect(res.status).toBe(404);
  });

  it("rolls back the book and tags when the transaction fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const id = await createBook({ tags: [trope("Zz Kept")] });
    const realTransaction = db.transaction.bind(db);
    vi.spyOn(db, "transaction").mockImplementationOnce((fn) =>
      realTransaction(async (tx) => {
        await fn(tx);
        throw new Error("Forced failure after saving tags");
      }),
    );

    const res = await patchBook(id, {
      title: "Rolled Back",
      tags: [trope("Zz Lost")],
    });
    expect(res.status).toBe(500);
    expect(db.transaction).toHaveBeenCalledTimes(1);

    const saved = await request(app).get(`/api/v1/books/${id}`);
    expect(saved.body.title).toBe(book.title);
    expect(await savedTags(id)).toEqual([["trope", "Zz Kept"]]);
    //GET /tags hides unused tags, so check the table for a leftover
    expect(
      await db.orm.public.Tags.where({ name: "Zz Lost" }).first(),
    ).toBeNull();
  });
});

describe("tag spelling", () => {
  it("reuses another book's spelling", async () => {
    await createBook({ tags: [trope("Zz Found Family")] });
    const id = await createBook({ tags: [trope("zz found family")] });
    expect(await savedTags(id)).toEqual([["trope", "Zz Found Family"]]);
  });

  it("lets a book fix the capitalization of its own tag", async () => {
    const id = await createBook({ tags: [trope("zz slow burn")] });
    await patchBook(id, { tags: [trope("Zz Slow Burn")] });
    expect(await savedTags(id)).toEqual([["trope", "Zz Slow Burn"]]);
  });

  it("saves a tag sent twice once", async () => {
    const id = await createBook({ tags: [trope("Zz Twice"), trope("zz twice")] });
    expect(await savedTags(id)).toHaveLength(1);
  });

  it("treats % and _ as plain text", async () => {
    await createBook({ tags: [trope("Zz Abc")] });
    const id = await createBook({ tags: [trope("Zz A_c"), trope("Zz A%")] });
    expect(await savedTags(id)).toHaveLength(2);
  });

  it("keeps the same name separate between types", async () => {
    const id = await createBook({
      tags: [trope("Zz Cozy"), { type: "mood", name: "Zz Cozy" }],
    });
    expect(await savedTags(id)).toEqual([
      ["mood", "Zz Cozy"],
      ["trope", "Zz Cozy"],
    ]);
  });
});

describe("GET /tags", () => {
  it("lists a shared tag once, in alphabetical order", async () => {
    await createBook({ tags: [trope("Zz B"), trope("Zz A")] });
    await createBook({ tags: [trope("Zz A")] });
    expect(await suggestedTropes()).toEqual(["Zz A", "Zz B"]);
  });

  it("leaves out a tag once no book uses it", async () => {
    const id = await createBook({ tags: [trope("Zz Tpyo"), trope("Zz Gone")] });
    await patchBook(id, { tags: [trope("Zz Gone")] });
    expect(await suggestedTropes()).toEqual(["Zz Gone"]);

    await admin.delete(`/api/v1/books/${id}`);
    expect(await suggestedTropes()).toEqual([]);
  });
});

describe("invalid tags", () => {
  it.each([
    ["a season that doesn't exist", { type: "season", name: "autumn" }],
    ["an author identity off the list", { type: "author identity", name: "tall" }],
    ["an unknown type", { type: "color", name: "red" }],
    ["a blank name", trope("   ")],
    ["a name over 50 characters", trope("z".repeat(51))],
    ["a NUL character", trope("zz\0")],
    ["a tag without a type", { name: "Zz Cozy" }],
  ])("rejects %s and keeps the old tags", async (_case, badTag) => {
    const id = await createBook({ tags: [trope("Zz Kept")] });
    const res = await patchBook(id, { tags: [badTag] });
    expect(res.status).toBe(400);
    expect(res.body.details.fieldErrors.tags).toBeDefined();
    expect(await savedTags(id)).toEqual([["trope", "Zz Kept"]]);
  });
});
