import BookCard from "./BookCard";
import type { Book } from "../../types/book";

interface BookGridProps {
  books: Book[];
}

function BookGrid({ books }: BookGridProps) {
  return (
    //As many columns as fit. The 42% keeps two across on a phone
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(11rem,42%),1fr))] gap-x-6 gap-y-10">
      {books.map((book) => (
        <BookCard
          key={book.id}
          id={book.id}
          title={book.title}
          author={book.author}
          genre={book.genre}
          readStatus={book.readStatus}
          emblem={book.emblem}
        />
      ))}
    </div>
  );
}

export default BookGrid;
