import { useState } from "react";
import { toBookBody, toNewRating } from "../../bookForm";
import { todayLocal } from "../../dates";
import type {
  BookFormValues,
  NewBook,
  RatingFormValues,
} from "../../types/book";
import Button from "../layout/Button";
import BookFields from "./BookFields";
import RatingFields from "./RatingFields";

interface AddBookFormProps {
  genres: string[];
  onSubmit: (book: NewBook) => Promise<void>;
  onCancel: () => void;
}

function AddBookForm({ genres, onSubmit, onCancel }: AddBookFormProps) {
  const [book, setBook] = useState<BookFormValues>({
    title: "",
    author: "",
    genre: "",
    readStatus: "want to read",
  });
  const [rating, setRating] = useState<RatingFormValues>(() => ({
    stars: "",
    dateFinished: todayLocal(),
    review: "",
  }));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    //Rating details are hidden unless the book is read
    const newRating =
      book.readStatus === "read" ? toNewRating(rating) : undefined;

    try {
      await onSubmit({
        ...toBookBody(book),
        ...(newRating && { rating: newRating }),
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <BookFields values={book} genres={genres} onChange={setBook} />
      {book.readStatus === "read" && (
        <RatingFields values={rating} onChange={setRating} />
      )}
      {error && <p role="alert">{error}</p>}
      {/* Disabled while saving so a double click can't add the book twice */}
      <Button type="submit" variant="primary" isDisabled={isSubmitting}>
        {isSubmitting ? "Adding..." : "Add book"}
      </Button>
      <Button onClick={onCancel}>Cancel</Button>
    </form>
  );
}

export default AddBookForm;
