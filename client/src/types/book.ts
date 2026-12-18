export const READ_STATUSES = ["want to read", "reading", "read"] as const;

export type ReadStatus = (typeof READ_STATUSES)[number];

//The same names as the server's emblem list in app.ts
export const EMBLEMS = [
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
] as const;

export type Emblem = (typeof EMBLEMS)[number];

//The same names as the server's season and author identity lists in app.ts
export const SEASONS = ["spring", "summer", "fall", "winter"];
export const AUTHOR_IDENTITIES = [
  "female",
  "male",
  "nonbinary",
  "LGBTQ+",
  "BIPOC",
];

export const TAG_TYPES = [
  "season",
  "trope",
  "mood",
  "author identity",
] as const;

export type TagType = (typeof TAG_TYPES)[number];

export interface Tag {
  type: TagType;
  name: string;
}

export interface Book {
  id: number;
  title: string;
  author: string;
  genre: string;
  readStatus: ReadStatus;
  //null means the cover picks one
  emblem: Emblem | null;
  synopsis: string | null;
}

//The review text fields are always null for viewers. Only the admin gets the real text
export interface Rating {
  id: number;
  rating: number | null;
  //YYYY-MM-DD
  dateFinished: string | null;
  bookReviewText: string | null;
  liked: string | null;
  disliked: string | null;
  moreLess: string | null;
}

//What GET /books/:id sends. GET /books leaves the ratings and tags out
export interface BookWithRatings extends Book {
  ratings: Rating[];
  tags: Tag[];
}

//The optional rating POST /books saves with the book. Leave out what I didn't fill in
export interface NewRating {
  rating?: number;
  dateFinished?: string;
  bookReviewText?: string;
  liked?: string;
  disliked?: string;
  moreLess?: string;
}

//What POST /books takes. The server assigns the id
export type NewBook = Omit<Book, "id"> & { rating?: NewRating; tags?: Tag[] };

//What PATCH /books/:id takes. A rating here is always saved as a new one, and tags replace all the old ones
export type BookChanges = Partial<NewBook>;

//What PATCH /ratings/:id takes. null clears a field, and leaving it out keeps it
export type RatingChanges = Partial<Omit<Rating, "id">>;

//What the form inputs hold. Inputs work with strings, so "" means not filled in
export interface BookFormValues {
  title: string;
  author: string;
  genre: string;
  readStatus: ReadStatus;
  emblem: Emblem | null;
  synopsis: string;
}

export interface TagFormValues {
  tags: Tag[];
  //What's typed in the boxes but not added yet
  trope: string;
  mood: string;
}

export interface RatingFormValues {
  stars: string;
  dateFinished: string;
  review: string;
  liked: string;
  disliked: string;
  moreLess: string;
}

//null means that filter isn't set, so it doesn't narrow the list
export interface BookFilters {
  readStatus: ReadStatus | null;
  rating: number | null;
  //"3m", "6m", "12m", or a year like "2025"
  finished: string | null;
  //A type and a name, like "season:fall"
  tag: string | null;
}
