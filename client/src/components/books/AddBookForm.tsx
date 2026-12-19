import { useState } from "react";
import { toBookBody, toNewRating, toSeries, toTags } from "../../bookForm";
import { todayLocal } from "../../dates";
import type {
  BookFormValues,
  NewBook,
  RatingFormValues,
  Tag,
  TagFormValues,
} from "../../types/book";
import Button from "../layout/Button";
import ErrorMessage from "../layout/ErrorMessage";
import BookFields from "./BookFields";
import RatingFields from "./RatingFields";
import TagFields from "./TagFields";

interface AddBookFormProps {
  genres: string[];
  seriesNames: string[];
  tagSuggestions: Tag[];
  onSubmit: (book: NewBook) => Promise<void>;
  onCancel: () => void;
}

function AddBookForm({
  genres,
  seriesNames,
  tagSuggestions,
  onSubmit,
  onCancel,
}: AddBookFormProps) {
  const [book, setBook] = useState<BookFormValues>({
    title: "",
    author: "",
    genre: "",
    readStatus: "want to read",
    emblem: null,
    synopsis: "",
    seriesName: "",
    seriesPosition: "",
  });
  const [tagValues, setTagValues] = useState<TagFormValues>({
    tags: [],
    trope: "",
    mood: "",
  });
  const [rating, setRating] = useState<RatingFormValues>(() => ({
    stars: "",
    dateFinished: todayLocal(),
    review: "",
    liked: "",
    disliked: "",
    moreLess: "",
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
    const tags = toTags(tagValues);
    const series = toSeries(book);

    try {
      await onSubmit({
        ...toBookBody(book),
        ...(tags.length > 0 && { tags }),
        ...(series && { series }),
        ...(newRating && { rating: newRating }),
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-7">
      <BookFields
        values={book}
        genres={genres}
        seriesNames={seriesNames}
        onChange={setBook}
      />
      <TagFields
        values={tagValues}
        suggestions={tagSuggestions}
        onChange={setTagValues}
      />
      {book.readStatus === "read" && (
        <RatingFields values={rating} onChange={setRating} />
      )}
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {/* Disabled while saving so a double click can't add the book twice */}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" isDisabled={isSubmitting}>
          {isSubmitting ? "Adding..." : "Add book"}
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

export default AddBookForm;
