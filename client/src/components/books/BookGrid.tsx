import BookCard from "./BookCard";
import SeriesCard from "./SeriesCard";
import { firstInSeries, groupBooks } from "../../bookGroups";
import type { Book, SeriesSummary } from "../../types/book";

interface BookGridProps {
  books: Book[];
  series: SeriesSummary[];
  isGroupingSeries: boolean;
}

function BookGrid({ books, series, isGroupingSeries }: BookGridProps) {
  const items = groupBooks(books, isGroupingSeries ? series : []);

  return (
    //As many columns as fit. The 42% keeps two across on a phone
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(11rem,42%),1fr))] gap-x-6 gap-y-10">
      {items.map((item) => {
        if (item.kind === "book") {
          const { book } = item;
          return (
            <BookCard
              key={book.id}
              id={book.id}
              title={book.title}
              author={book.author}
              genre={book.genre}
              readStatus={book.readStatus}
              emblem={book.emblem}
            />
          );
        }
        const cover = firstInSeries(item.books);
        return (
          <SeriesCard
            //Book and series ids can match, so the prefix keeps keys apart
            key={`series-${item.series.id}`}
            id={item.series.id}
            name={item.series.name}
            author={cover.author}
            coverBookId={cover.id}
            emblem={cover.emblem}
            matchingCount={item.books.length}
            bookCount={item.series.bookCount}
          />
        );
      })}
    </div>
  );
}

export default BookGrid;
