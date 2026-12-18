import { useState } from "react";
import { toRatingValues } from "../../bookForm";
import type { Rating, RatingChanges, RatingFormValues } from "../../types/book";
import Button from "../layout/Button";
import ErrorMessage from "../layout/ErrorMessage";
import RatingFields from "./RatingFields";

interface EditRatingFormProps {
  rating: Rating;
  onSubmit: (changes: RatingChanges) => Promise<void>;
  onDelete: () => Promise<void>;
  onCancel: () => void;
}

//Outside the component so it's the same function every render. Otherwise React would call it again each time
const focusOnMount = (element: HTMLElement | null) => element?.focus();

function EditRatingForm({
  rating,
  onSubmit,
  onDelete,
  onCancel,
}: EditRatingFormProps) {
  const [values, setValues] = useState<RatingFormValues>({
    stars: rating.rating === null ? "" : String(rating.rating),
    dateFinished: rating.dateFinished ?? "",
    review: rating.bookReviewText ?? "",
    liked: rating.liked ?? "",
    disliked: rating.disliked ?? "",
    moreLess: rating.moreLess ?? "",
  });
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  //Stays false until I click "Keep it", so opening the form doesn't focus the delete button
  const [hasKept, setHasKept] = useState(false);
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

    //If my login lapsed when the page loaded, the review text arrived hidden as null. Sending it back would erase the real text
    const changes: RatingChanges = {
      ...(edited.rating !== rating.rating && { rating: edited.rating }),
      ...(edited.dateFinished !== rating.dateFinished && {
        dateFinished: edited.dateFinished,
      }),
      ...(edited.bookReviewText !== rating.bookReviewText && {
        bookReviewText: edited.bookReviewText,
      }),
      ...(edited.liked !== rating.liked && { liked: edited.liked }),
      ...(edited.disliked !== rating.disliked && {
        disliked: edited.disliked,
      }),
      ...(edited.moreLess !== rating.moreLess && {
        moreLess: edited.moreLess,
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

  const handleAskDelete = () => {
    setError(null);
    setIsConfirmingDelete(true);
  };

  const handleKeep = () => {
    setError(null);
    setIsConfirmingDelete(false);
    setHasKept(true);
  };

  const handleDelete = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await onDelete();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  //Replaces the form, because pressing Enter in a field could still save it
  if (isConfirmingDelete) {
    return (
      <div className="flex flex-col gap-7">
        {/* The button that had focus is gone, so this keeps keyboard and screen reader users in place */}
        <p ref={focusOnMount} tabIndex={-1}>
          Delete this rating? Your stars, finish date, and review can't be
          brought back.
        </p>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="primary"
            isDisabled={isSubmitting}
            onClick={handleDelete}
          >
            {isSubmitting ? "Deleting..." : "Yes, delete it"}
          </Button>
          <Button isDisabled={isSubmitting} onClick={handleKeep}>
            Keep it
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-7">
      <RatingFields values={values} onChange={setValues} />
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" isDisabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save changes"}
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
        <div className="ml-auto">
          <Button
            isDisabled={isSubmitting}
            isFocusedOnMount={hasKept}
            onClick={handleAskDelete}
          >
            Delete rating
          </Button>
        </div>
      </div>
    </form>
  );
}

export default EditRatingForm;
