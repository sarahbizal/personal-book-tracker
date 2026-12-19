import type { SeriesWithBooks } from "../../types/book";
import SeriesBookCard from "./SeriesBookCard";
import Stars from "./Stars";

interface SeriesDetailProps {
  series: SeriesWithBooks;
}

function SeriesDetail({ series }: SeriesDetailProps) {
  return (
    <article className="flex flex-col gap-10">
      <div className="flex flex-col items-start gap-4">
        <h1 className="max-w-full wrap-break-word">{series.name}</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <p className="text-muted">My score</p>
          {series.rating === null ? (
            <p>Not rated yet</p>
          ) : (
            <>
              <Stars rating={series.rating} />
              <p>{series.rating} out of 5</p>
            </>
          )}
        </div>
        {/* Text only, since stars for 4.3 would look like my own score */}
        <p>
          {series.averageRating === null
            ? "No book in this series has stars yet"
            : `Average of the books: ${series.averageRating.toFixed(1)} out of 5`}
        </p>
      </div>
      <section className="flex flex-col gap-6">
        <h2>Books</h2>
        {series.books.length === 0 ? (
          <p>No books in this series yet</p>
        ) : (
          //The same columns as BookGrid on the main page. The 42% keeps two across on a phone
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(11rem,42%),1fr))] gap-x-6 gap-y-10">
            {series.books.map((book) => (
              <SeriesBookCard
                key={book.id}
                id={book.id}
                title={book.title}
                author={book.author}
                readStatus={book.readStatus}
                emblem={book.emblem}
                seriesPosition={book.seriesPosition}
                latestRating={book.latestRating}
              />
            ))}
          </div>
        )}
      </section>
    </article>
  );
}

export default SeriesDetail;
