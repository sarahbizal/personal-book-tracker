import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import {
  deleteBooks,
  loginAsAdmin,
  logoutAdmin,
  server,
  type AdminAgent,
} from "./helpers.js";

const MISSING_ID = 2_147_483_647;
const QUOTE = { text: "Not all those who wander are lost", page: 170 };

let admin: AdminAgent;
let bookId: number;
const bookIds: number[] = [];

beforeAll(async () => {
  admin = await loginAsAdmin();
});

//A new book each time, so every test starts with no quotes
beforeEach(async () => {
  bookId = await addBook();
});

afterAll(async () => {
  await deleteBooks(admin, bookIds);
  await logoutAdmin(admin);
});

async function addBook(): Promise<number> {
  const res = await admin
    .post("/api/v1/books")
    .send({ title: "Quotes Test", author: "Tester", genre: "Zzquotes" });
  expect(res.status).toBe(201);
  bookIds.push(res.body.id);
  return res.body.id;
}

async function addQuote(quote: object = QUOTE) {
  const res = await admin.post(`/api/v1/books/${bookId}/quotes`).send(quote);
  expect(res.status).toBe(201);
  return res.body;
}

//Loaded as a viewer, since quotes are public
async function savedQuotes() {
  const res = await request(server).get(`/api/v1/books/${bookId}`);
  expect(res.status).toBe(200);
  return res.body.quotes;
}

describe("GET /books/:id quotes", () => {
  it("is an empty list for a book with no quotes", async () => {
    expect(await savedQuotes()).toEqual([]);
  });

  it("shows viewers the quotes in the order they were added", async () => {
    const first = await addQuote({ text: "First", page: 200 });
    const second = await addQuote({ text: "Second", page: 10 });
    //Postgres can move an edited row, so this checks the sort
    await admin.patch(`/api/v1/quotes/${first.id}`).send({ text: "Edited" });

    expect(await savedQuotes()).toEqual([
      { id: first.id, text: "Edited", page: 200 },
      { id: second.id, text: "Second", page: 10 },
    ]);
  });
});

describe("POST /books/:id/quotes", () => {
  it("saves a quote with a page", async () => {
    expect(await addQuote()).toMatchObject({ ...QUOTE, bookId });
  });

  it("saves a quote without a page", async () => {
    expect((await addQuote({ text: "No page" })).page).toBeNull();
  });

  it("trims the ends but keeps line breaks", async () => {
    const quote = await addQuote({ text: "  Line one\nLine two \n" });
    expect(quote.text).toBe("Line one\nLine two");
  });

  it.each([
    ["no text", { page: 1 }],
    ["blank text", { text: "   " }],
    ["a NUL character", { text: "bad\0text" }],
    ["page 0", { ...QUOTE, page: 0 }],
    ["a decimal page", { ...QUOTE, page: 1.5 }],
    ["a page too big for the column", { ...QUOTE, page: 2_147_483_648 }],
  ])("returns 400 for %s", async (_name, body) => {
    const res = await admin.post(`/api/v1/books/${bookId}/quotes`).send(body);
    expect(res.status).toBe(400);
    expect(await savedQuotes()).toEqual([]);
  });

  it("returns 404 for a missing book", async () => {
    const res = await admin
      .post(`/api/v1/books/${MISSING_ID}/quotes`)
      .send(QUOTE);
    expect(res.status).toBe(404);
  });

  it("returns 400 for an invalid book id", async () => {
    const res = await admin.post("/api/v1/books/abc/quotes").send(QUOTE);
    expect(res.status).toBe(400);
  });
});

describe("PATCH /quotes/:id", () => {
  it("changes the text and keeps the page", async () => {
    const { id } = await addQuote();
    const res = await admin.patch(`/api/v1/quotes/${id}`).send({ text: "New" });
    expect(res.status).toBe(200);
    expect(await savedQuotes()).toEqual([{ id, text: "New", page: 170 }]);
  });

  it("clears the page with null and keeps the text", async () => {
    const { id } = await addQuote();
    const res = await admin.patch(`/api/v1/quotes/${id}`).send({ page: null });
    expect(res.status).toBe(200);
    expect(await savedQuotes()).toEqual([{ id, text: QUOTE.text, page: null }]);
  });

  it("can't move a quote to another book", async () => {
    const { id } = await addQuote();
    const otherBookId = await addBook();
    const res = await admin
      .patch(`/api/v1/quotes/${id}`)
      .send({ text: "Still here", bookId: otherBookId });
    expect(res.status).toBe(200);
    expect(res.body.bookId).toBe(bookId);
  });

  it.each([
    ["an empty body", {}],
    ["blank text", { text: " " }],
    ["null text", { text: null }],
  ])("returns 400 for %s", async (_name, body) => {
    const { id } = await addQuote();
    const res = await admin.patch(`/api/v1/quotes/${id}`).send(body);
    expect(res.status).toBe(400);
  });

  it("returns 404 for a missing quote", async () => {
    const res = await admin.patch(`/api/v1/quotes/${MISSING_ID}`).send(QUOTE);
    expect(res.status).toBe(404);
  });
});

describe("DELETE /quotes/:id", () => {
  it("deletes only that quote", async () => {
    const first = await addQuote({ text: "First" });
    const second = await addQuote({ text: "Second" });
    const res = await admin.delete(`/api/v1/quotes/${first.id}`);
    expect(res.status).toBe(200);
    expect(await savedQuotes()).toEqual([
      { id: second.id, text: "Second", page: null },
    ]);
  });

  it("returns 404 for a missing quote", async () => {
    const res = await admin.delete(`/api/v1/quotes/${MISSING_ID}`);
    expect(res.status).toBe(404);
  });
});

it("PATCH and DELETE return 400 for an invalid quote id", async () => {
  const patch = await admin.patch("/api/v1/quotes/abc").send(QUOTE);
  const del = await admin.delete("/api/v1/quotes/abc");
  expect([patch.status, del.status]).toEqual([400, 400]);
});

it("deleting a book deletes its quotes", async () => {
  const { id } = await addQuote();
  const deleted = await admin.delete(`/api/v1/books/${bookId}`);
  expect(deleted.status).toBe(200);
  bookIds.splice(bookIds.indexOf(bookId), 1);

  const res = await admin.patch(`/api/v1/quotes/${id}`).send({ text: "Gone" });
  expect(res.status).toBe(404);
});

describe("viewers can't change quotes", () => {
  it("returns 401 for every write and changes nothing", async () => {
    const { id } = await addQuote();
    const viewer = request(server);
    const responses = [
      await viewer.post(`/api/v1/books/${bookId}/quotes`).send(QUOTE),
      await viewer.patch(`/api/v1/quotes/${id}`).send({ text: "Hacked" }),
      await viewer.delete(`/api/v1/quotes/${id}`),
    ];
    expect(responses.map((res) => res.status)).toEqual([401, 401, 401]);
    expect(await savedQuotes()).toEqual([{ id, ...QUOTE }]);
  });
});
