import { useState } from "react";
import { toRatingValues } from "../../bookForm";
import type { Rating, RatingChanges, RatingFormValues } from "../../types/book";
import Button from "../layout/Button";
import RatingFields from "./RatingFields";

interface EditRatingFormProps {
  rating: Rating;
  onSubmit: (changes: RatingChanges) => Promise<void>;
  onCancel: () => void;
}

function EditRatingForm({ rating, onSubmit, onCancel }: EditRatingFormProps) {
  const [values, setValues] = useState<RatingFormValues>({
    stars: rating.rating === null ? "" : String(rating.rating),
    dateFinished: rating.dateFinished ?? "",
    review: rating.bookReviewText ?? "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const edited = toRatingValues(values);
    //The server allows this, because there null only means "clear this field"
    if (Object.values(edited).every((value) => value === null)) {
      setError("A rating needs stars, a finish date, or a review");
      return;
    }

    //If my login lapsed when the page loaded, the review arrived hidden as null. Sending it back would erase the real one
    const changes: RatingChanges = {
      ...(edited.rating !== rating.rating && { rating: edited.rating }),
      ...(edited.dateFinished !== rating.dateFinished && {
        dateFinished: edited.dateFinished,
      }),
      ...(edited.bookReviewText !== rating.bookReviewText && {
        bookReviewText: edited.bookReviewText,
      }),
    };
    //The server rejects an empty update
    if (Object.keys(changes).length === 0) {
      onCancel();
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(changes);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <RatingFields values={values} onChange={setValues} />
      {error && <p role="alert">{error}</p>}
      <Button type="submit" variant="primary" isDisabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save changes"}
      </Button>
      <Button onClick={onCancel}>Cancel</Button>
    </form>
  );
}

export default EditRatingForm;
