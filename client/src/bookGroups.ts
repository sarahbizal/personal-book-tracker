import type { Book, SeriesSummary } from "./types/book";

//One card on the main page: a single book, or the books of one series that are on the page
export type BookGridItem =
  | { kind: "book"; book: Book }
  | { kind: "series"; series: SeriesSummary; books: Book[] };

//A series gets one card once 2+ of my books are in it, even if a filter matched only one. The card sits where its first book would be
export function groupBooks(
  books: Book[],
  seriesList: SeriesSummary[],
): BookGridItem[] {
  const seriesById = new Map(
    seriesList
      .filter((series) => series.bookCount >= 2)
      .map((series) => [series.id, series]),
  );
  const groups = new Map<number, Book[]>();
  const items: BookGridItem[] = [];

  for (const book of books) {
    const series =
      book.seriesId === null ? undefined : seriesById.get(book.seriesId);
    if (!series) {
      items.push({ kind: "book", book });
      continue;
    }
    const group = groups.get(series.id);
    if (group) {
      group.push(book);
    } else {
      const newGroup = [book];
      groups.set(series.id, newGroup);
      items.push({ kind: "series", series, books: newGroup });
    }
  }
  return items;
}

//The lowest-numbered book on the page. Books without a number come last, and ties keep the page order
export function firstInSeries(books: Book[]) {
  return books.reduce((first, book) =>
    (book.seriesPosition ?? Infinity) < (first.seriesPosition ?? Infinity)
      ? book
      : first,
  );
}
