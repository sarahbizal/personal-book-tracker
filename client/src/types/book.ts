export const READ_STATUSES = ["want to read", "reading", "read"] as const;

export type ReadStatus = (typeof READ_STATUSES)[number];

export interface Book {
  id: number;
  title: string;
  author: string;
  genre: string;
  readStatus: ReadStatus;
  coverImageUrl: string | null;
}

//The optional rating POST /books saves with the book. Leave out what I didn't fill in
export interface NewRating {
  rating?: number;
  dateFinished?: string;
  bookReviewText?: string;
}

//What POST /books takes. The server assigns the id
export type NewBook = Omit<Book, "id"> & { rating?: NewRating };

//null means that filter isn't set, so it doesn't narrow the list
export interface BookFilters {
  readStatus: ReadStatus | null;
  rating: number | null;
  //"3m", "6m", "12m", or a year like "2025"
  finished: string | null;
}
