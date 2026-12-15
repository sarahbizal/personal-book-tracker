import { useState } from "react";
import { toBookBody } from "../../bookForm";
import type { Book, BookChanges, BookFormValues } from "../../types/book";
import Button from "../layout/Button";
import BookFields from "./BookFields";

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
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await onSubmit(toBookBody(values));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <BookFields values={values} genres={genres} onChange={setValues} />
      {error && <p role="alert">{error}</p>}
      <Button type="submit" variant="primary" isDisabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save changes"}
      </Button>
      <Button onClick={onCancel}>Cancel</Button>
    </form>
  );
}

export default EditBookForm;
