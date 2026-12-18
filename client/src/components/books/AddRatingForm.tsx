import { useState } from "react";
import { toNewRating } from "../../bookForm";
import { todayLocal } from "../../dates";
import type { NewRating, RatingFormValues } from "../../types/book";
import Button from "../layout/Button";
import ErrorMessage from "../layout/ErrorMessage";
import RatingFields from "./RatingFields";

interface AddRatingFormProps {
  onSubmit: (rating: NewRating) => Promise<void>;
  onCancel: () => void;
}

function AddRatingForm({ onSubmit, onCancel }: AddRatingFormProps) {
  const [values, setValues] = useState<RatingFormValues>(() => ({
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

    const rating = toNewRating(values);
    if (!rating) {
      setError("A rating needs stars, a finish date, or a review");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(rating);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-7">
      <RatingFields values={values} onChange={setValues} />
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {/* Disabled while saving so a double click can't add the rating twice */}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" isDisabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save rating"}
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

export default AddRatingForm;
