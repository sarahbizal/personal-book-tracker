import { useState } from "react";
import { toBookBody, toNewRating } from "../../bookForm";
import { todayLocal } from "../../dates";
import type {
  Book,
  BookChanges,
  BookFormValues,
  RatingFormValues,
} from "../../types/book";
import BookFields from "./BookFields";
import RatingFields from "./RatingFields";

interface EditBookFormProps {
  book: Book;
  genres: string[];
  onSubmit: (changes: BookChanges) => Promise<void>;
  onCancel: () => void;
}

function EditBookForm({ book, genres, onSubmit, onCancel }: EditBookFormProps) {
  const [values, setValues] = useState<BookFormValues>({
    title: book.title,
    author: book.author,
    genre: book.genre,
    readStatus: book.readStatus,
    coverImageUrl: book.coverImageUrl ?? "",
  });
  //null while the rating section is closed, so fixing a typo doesn't add a rating dated today
  const [rating, setRating] = useState<RatingFormValues | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isRead = values.readStatus === "read";

  const handleToggleRating = () => {
    setRating(
      rating ? null : { stars: "", dateFinished: todayLocal(), review: "" },
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const newRating = isRead && rating ? toNewRating(rating) : undefined;

    try {
      await onSubmit({
        ...toBookBody(values),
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
      <BookFields values={values} genres={genres} onChange={setValues} />
      {isRead && (
        <>
          <button type="button" onClick={handleToggleRating}>
            {rating ? "Remove rating" : "Add a rating"}
          </button>
          {rating && <RatingFields values={rating} onChange={setRating} />}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {/* Disabled while saving so a double click can't add the rating twice */}
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save changes"}
      </button>
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
    </form>
  );
}

export default EditBookForm;
