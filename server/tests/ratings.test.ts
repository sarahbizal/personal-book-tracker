import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { loginAsAdmin, logoutAdmin, type AdminAgent } from "./helpers.js";

let admin: AdminAgent;
let existingBookId: number | undefined;

beforeAll(async () => {
  admin = await loginAsAdmin();

  const createData = {
    title: "Moby Dick",
    author: "Ernest Hemmingway",
    genre: "Adventure",
    readStatus: "want to read",
  };

  const books = await admin.get("/api/v1/books");
  expect(Array.isArray(books.body)).toBe(true);

  const createdBook = await admin.post("/api/v1/books").send(createData);
  expect(createdBook.status).toBe(201);
  existingBookId = createdBook.body.id;
});

//Deleting the book also deletes any ratings left on it
afterAll(async () => {
  if (existingBookId) {
    const res = await admin.delete(`/api/v1/books/${existingBookId}`);
    expect(res.status).toBe(200);
  }
  await logoutAdmin(admin);
});

describe("GET /ratings", () => {
  it("returns an array", async () => {
    const ratings = await admin.get("/api/v1/ratings");
    expect(Array.isArray(ratings.body)).toBe(true);
  });
});

describe("POST /ratings", () => {
  let createdRatingId: number | undefined;

  beforeAll(async () => {
    const ratings = await admin.get("/api/v1/ratings");
    expect(Array.isArray(ratings.body)).toBe(true);
  });

  afterAll(async () => {
    if (createdRatingId) {
      await admin.delete(`/api/v1/ratings/${createdRatingId}`);
    }
  });

  it("returns a book with ratings", async () => {
    const data = {
      bookId: existingBookId,
      rating: 4,
      bookReviewText: "Wow what a classic",
      dateFinished: "2002-01-01",
    };
    const rating = await admin.post("/api/v1/ratings").send(data);
    expect(rating.status).toBe(201);
    createdRatingId = rating.body.id;
    expect(rating.body.rating).toBe(data.rating);
    expect(rating.body.bookReviewText).toBe(data.bookReviewText);
    expect(rating.body.dateFinished).toBe(data.dateFinished);
  });
});

describe("PATCH /ratings/:id", () => {
  let createdRatingId: number | undefined;
  let createData: any;

  beforeAll(async () => {
    const ratings = await admin.get("/api/v1/ratings");
    expect(Array.isArray(ratings.body)).toBe(true);

    createData = {
      bookId: existingBookId,
      rating: 4,
      bookReviewText: "Wow what a classic",
      dateFinished: "2002-01-01",
    };

    const createdRating = await admin.post("/api/v1/ratings").send(createData);
    expect(createdRating.status).toBe(201);
    createdRatingId = createdRating.body.id;
  });

  afterAll(async () => {
    if (createdRatingId) {
      await admin.delete(`/api/v1/ratings/${createdRatingId}`);
    }
  });

  it("modifies specific rating fields", async () => {
    const updateData = {
      bookReviewText: "Actually decided I don't like it",
    };

    const modifiedRating = await admin
      .patch(`/api/v1/ratings/${createdRatingId}`)
      .send(updateData);
    expect(modifiedRating).toBeTruthy();
    expect(modifiedRating.body.bookReviewText).toBe(updateData.bookReviewText);
    expect(modifiedRating.body.dateFinished).toBe(createData.dateFinished);
  });

  it("modifies all rating fields", async () => {
    let updateData = {
      rating: 2,
      bookReviewText: "Changed my mind again",
      dateFinished: "2002-04-03",
    };

    const modifiedRating = await admin
      .patch(`/api/v1/ratings/${createdRatingId}`)
      .send(updateData);
    expect(modifiedRating).toBeTruthy();
    expect(modifiedRating.body.rating).toBe(updateData.rating);
    expect(modifiedRating.body.bookReviewText).toBe(updateData.bookReviewText);
    expect(modifiedRating.body.dateFinished).toBe(updateData.dateFinished);
  });
});

describe("DELETE /ratings/:id", () => {
  let createdRatingId: number | undefined;

  beforeAll(async () => {
    const ratings = await admin.get("/api/v1/ratings");
    expect(Array.isArray(ratings.body)).toBe(true);

    //Built here, not in the describe body, which runs before the book exists
    const createData = {
      bookId: existingBookId,
      rating: 2,
      bookReviewText: "Actually decided I don't like it",
      dateFinished: "2002-04-03",
    };
    const createdRatings = await admin.post("/api/v1/ratings").send(createData);
    expect(createdRatings.status).toBe(201);
    createdRatingId = createdRatings.body.id;
  });

  it("deletes full rating for individual book", async () => {
    const deleteRating = await admin.delete(
      `/api/v1/ratings/${createdRatingId}`,
    );
    expect(deleteRating.status).toBe(200);
    expect(deleteRating.body.id).toBe(createdRatingId);

    const checkRatings = await admin.get("/api/v1/ratings");
    const stillExists = checkRatings.body.some(
      (rating: any) => rating.id === createdRatingId,
    );
    expect(stillExists).toBe(false);
  });
});

describe("rating failure cases", () => {
  const missingId = 999999;

  it("returns 201 when a rating is created", async () => {
    const response = await admin
      .post("/api/v1/ratings")
      .send({ bookId: existingBookId, rating: 5 });
    expect(response.status).toBe(201);
    await admin.delete(`/api/v1/ratings/${response.body.id}`);
  });

  it("returns 400 when the rating is out of range", async () => {
    const response = await admin
      .post("/api/v1/ratings")
      .send({ bookId: existingBookId, rating: 47 });
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.rating).toBeDefined();
  });

  it.each([
    ["no rating fields", {}],
    [
      "only null rating fields",
      {
        rating: null,
        dateFinished: null,
        bookReviewText: null,
        liked: null,
        disliked: null,
        moreLess: null,
      },
    ],
    ["only blank review sections", { liked: " ", disliked: "", moreLess: "\n" }],
  ])("returns 400 when sent %s", async (_case, fields) => {
    const response = await admin
      .post("/api/v1/ratings")
      .send({ bookId: existingBookId, ...fields });
    expect(response.status).toBe(400);
    expect(response.body.details.formErrors).toContain(
      "At least one rating field is required",
    );
  });

  it("returns 400 when the book does not exist", async () => {
    const response = await admin
      .post("/api/v1/ratings")
      .send({ bookId: missingId, rating: 5 });
    expect(response.status).toBe(400);
    expect(response.body.error).toContain(`${missingId}`);
  });

  it("returns 400 when the date is not a real date", async () => {
    const response = await admin
      .post("/api/v1/ratings")
      .send({ bookId: existingBookId, rating: 5, dateFinished: "2026-02-30" });
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.dateFinished).toBeDefined();
  });

  //Postgres has no year 0, so this used to be a 500
  it("returns 400 when the year is 0000", async () => {
    const response = await admin
      .post("/api/v1/ratings")
      .send({ bookId: existingBookId, dateFinished: "0000-01-01" });
    expect(response.status).toBe(400);
    expect(response.body.details.fieldErrors.dateFinished).toContain(
      "Year must be 0001 or later",
    );
  });

  it("returns 400 when the id is not a number", async () => {
    const response = await admin.delete("/api/v1/ratings/abc");
    expect(response.status).toBe(400);
  });

  it("clears the date when dateFinished is sent as null", async () => {
    const created = await admin
      .post("/api/v1/ratings")
      .send({ bookId: existingBookId, rating: 3, dateFinished: "2026-01-15" });
    const response = await admin
      .patch(`/api/v1/ratings/${created.body.id}`)
      .send({ dateFinished: null });
    expect(response.status).toBe(200);
    expect(response.body.dateFinished).toBeNull();
    expect(response.body.rating).toBe(3);
    await admin.delete(`/api/v1/ratings/${created.body.id}`);
  });

  it("clears the rating and review when sent as null", async () => {
    const created = await admin.post("/api/v1/ratings").send({
      bookId: existingBookId,
      rating: 4,
      bookReviewText: "Loved it",
      dateFinished: "2026-01-15",
    });
    const response = await admin
      .patch(`/api/v1/ratings/${created.body.id}`)
      .send({ rating: null, bookReviewText: null });
    expect(response.status).toBe(200);
    expect(response.body.rating).toBeNull();
    expect(response.body.bookReviewText).toBeNull();
    expect(response.body.dateFinished).toBe("2026-01-15");
    await admin.delete(`/api/v1/ratings/${created.body.id}`);
  });

  it.each(["liked", "disliked", "moreLess"])(
    "returns 201 when only %s is filled in",
    async (field) => {
      const response = await admin
        .post("/api/v1/ratings")
        .send({ bookId: existingBookId, [field]: "Something" });
      expect(response.status).toBe(201);
      expect(response.body[field]).toBe("Something");
      await admin.delete(`/api/v1/ratings/${response.body.id}`);
    },
  );

  it("edits and clears the review sections", async () => {
    const created = await admin.post("/api/v1/ratings").send({
      bookId: existingBookId,
      rating: 4,
      liked: "The worms",
      disliked: "The ending",
    });
    expect(created.status).toBe(201);
    const response = await admin
      .patch(`/api/v1/ratings/${created.body.id}`)
      .send({ liked: null, moreLess: "More worms" });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      liked: null,
      disliked: "The ending",
      moreLess: "More worms",
    });
    await admin.delete(`/api/v1/ratings/${created.body.id}`);
  });

  it("no longer accepts PUT for updates", async () => {
    const created = await admin
      .post("/api/v1/ratings")
      .send({ bookId: existingBookId, rating: 3 });
    const response = await admin
      .put(`/api/v1/ratings/${created.body.id}`)
      .send({ rating: 1 });
    expect(response.status).toBe(404);

    const ratings = await admin.get("/api/v1/ratings");
    const unchanged = ratings.body.find(
      (rating: any) => rating.id === created.body.id,
    );
    expect(unchanged.rating).toBe(3);
    await admin.delete(`/api/v1/ratings/${created.body.id}`);
  });

  it("returns 400 when the book id is too large for the database", async () => {
    const response = await admin
      .post("/api/v1/ratings")
      .send({ bookId: 3000000000, rating: 5 });
    expect(response.status).toBe(400);
  });

  it("returns 404 when updating a rating that does not exist", async () => {
    const response = await admin
      .patch(`/api/v1/ratings/${missingId}`)
      .send({ rating: 3 });
    expect(response.status).toBe(404);
  });

  it("returns 404 when deleting a rating that does not exist", async () => {
    const response = await admin.delete(`/api/v1/ratings/${missingId}`);
    expect(response.status).toBe(404);
  });
});
