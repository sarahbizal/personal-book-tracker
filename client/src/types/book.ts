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
  seriesId: number | null;
  //Can be a decimal, like 2.5 for a novella
  seriesPosition: number | null;
}

export interface Series {
  id: number;
  name: string;
  //My score for the whole series, not an average of the books
  rating: number | null;
}

//What PATCH /series/:id takes. null clears my score or review
export interface SeriesChanges {
  name: string;
  rating: number | null;
  //Left out when unchanged, since a lapsed login loads it as null and sending that back would erase it
  review?: string | null;
}

//What GET /series sends. It only lists series that have books
export interface SeriesSummary {
  id: number;
  name: string;
  bookCount: number;
}

//One book on the series page. latestRating is the stars from its newest rating that has stars
export interface SeriesBook {
  id: number;
  title: string;
  author: string;
  readStatus: ReadStatus;
  emblem: Emblem | null;
  seriesPosition: number | null;
  latestRating: number | null;
}

//What GET /series/:id sends. The books come in series order, and averageRating isn't rounded
export interface SeriesWithBooks extends Series {
  //Always null for viewers. Only here and not on Series, because book pages never get it
  review: string | null;
  averageRating: number | null;
  books: SeriesBook[];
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

export interface Quote {
  id: number;
  text: string;
  page: number | null;
}

//What the quote form sends, for both adding and editing. A null page means it has none
export type QuoteValues = Omit<Quote, "id">;

//What GET /books/:id sends. GET /books leaves out everything added here
export interface BookWithRatings extends Book {
  ratings: Rating[];
  //In the order I added them
  quotes: Quote[];
  tags: Tag[];
  series: Series | null;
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

//The server finds the series by name, ignoring capitalization, or makes a new one
export interface BookSeries {
  name: string;
  position?: number;
}

//What POST /books takes. The server assigns the id and sets the series columns from series
export type NewBook = Omit<Book, "id" | "seriesId" | "seriesPosition"> & {
  rating?: NewRating;
  tags?: Tag[];
  series?: BookSeries;
};

//What PATCH /books/:id takes. A rating here is always saved as a new one, and tags replace all the old ones.
//series replaces the series and number together, and null takes the book out of its series
export type BookChanges = Partial<Omit<NewBook, "series">> & {
  series?: BookSeries | null;
};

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
  seriesName: string;
  seriesPosition: string;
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
