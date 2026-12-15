import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ApiError, fetchJson } from "../api";
import BookDetail from "../components/books/BookDetail";
import type { BookWithRatings } from "../types/book";

interface BookLoaderProps {
  id: string;
}

function BookLoader({ id }: BookLoaderProps) {
  const [book, setBook] = useState<BookWithRatings | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    const loadBook = async () => {
      try {
        const data = await fetchJson<BookWithRatings>(
          `/books/${encodeURIComponent(id)}`,
        );
        if (!ignore) {
          setBook(data);
        }
      } catch (err) {
        if (ignore) return;
        //400 is an id that can't exist, like /books/abc
        const isNotFound =
          err instanceof ApiError && (err.status === 400 || err.status === 404);
        setError(isNotFound ? "Book not found" : (err as Error).message);
      }
    };
    loadBook();

    return () => {
      ignore = true;
    };
  }, [id]);

  if (error) return <p role="alert">{error}</p>;
  if (!book) return <p role="status">Loading book...</p>;
  return <BookDetail book={book} />;
}

function BookDetailPage() {
  const { id = "" } = useParams();

  return (
    <main>
      <Link to="/">Back to all books</Link>
      {/* The key resets the state for each book, so one book's data or error never shows under another */}
      <BookLoader key={id} id={id} />
    </main>
  );
}

export default BookDetailPage;
