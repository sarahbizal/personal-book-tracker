import { useState } from "react";
import { toRatingValues } from "../../bookForm";
import type { Rating, RatingChanges, RatingFormValues } from "../../types/book";
import Button from "../layout/Button";
import ConfirmDelete from "../layout/ConfirmDelete";
import ErrorMessage from "../layout/ErrorMessage";
import RatingFields from "./RatingFields";

interface EditRatingFormProps {
  rating: Rating;
  onSubmit: (changes: RatingChanges) => Promise<void>;
  onDelete: () => Promise<void>;
  onCancel: () => void;
}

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
    setIsConfirmingDelete(false);
    setHasKept(true);
  };

  if (isConfirmingDelete) {
    return (
      <ConfirmDelete onDelete={onDelete} onKeep={handleKeep}>
        Delete this rating? Your stars, finish date, and review can't be
        brought back.
      </ConfirmDelete>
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
