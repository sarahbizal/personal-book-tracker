import { useState } from "react";
import type { SeriesChanges } from "../../types/book";
import Button from "../layout/Button";
import ConfirmDelete from "../layout/ConfirmDelete";
import ErrorMessage from "../layout/ErrorMessage";

interface EditSeriesFormProps {
  name: string;
  rating: number | null;
  review: string | null;
  onSubmit: (changes: SeriesChanges) => Promise<void>;
  onDelete: () => Promise<void>;
  onCancel: () => void;
}

function EditSeriesForm({
  name,
  rating,
  review,
  onSubmit,
  onDelete,
  onCancel,
}: EditSeriesFormProps) {
  const [nameValue, setNameValue] = useState(name);
  const [stars, setStars] = useState(rating === null ? "" : String(rating));
  const [reviewValue, setReviewValue] = useState(review ?? "");
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  //Stays false until I click "Keep it", so opening the form doesn't focus the delete button
  const [hasKept, setHasKept] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const newReview = reviewValue.trim() || null;
    setIsSubmitting(true);
    try {
      await onSubmit({
        name: nameValue.trim(),
        rating: stars ? Number(stars) : null,
        ...(newReview !== review && { review: newReview }),
      });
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
        Delete this series? Its books stay in your tracker, they just won't
        be in a series anymore.
      </ConfirmDelete>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-7">
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <label className="field-label">
          Series name
          <input
            type="text"
            required
            pattern=".*\S.*"
            maxLength={200}
            value={nameValue}
            onChange={(e) => setNameValue(e.target.value)}
          />
        </label>
        <label className="field-label">
          My score
          <select value={stars} onChange={(e) => setStars(e.target.value)}>
            <option value="">No stars</option>
            {[1, 2, 3, 4, 5].map((count) => (
              <option key={count} value={count}>
                {count === 1 ? "1 star" : `${count} stars`}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field-label">
        Overall Review (optional)
        <textarea
          rows={5}
          value={reviewValue}
          onChange={(e) => setReviewValue(e.target.value)}
        />
      </label>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {/* Disabled while saving so a double click can't send it twice */}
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
            Delete series
          </Button>
        </div>
      </div>
    </form>
  );
}

export default EditSeriesForm;
