import { formatDate } from "../../dates";
import Button from "../layout/Button";
import Stars from "./Stars";

interface RatingItemProps {
  rating: number | null;
  dateFinished: string | null;
  bookReviewText: string | null;
  //Left out for viewers, which hides the button
  onEdit?: () => void;
  isEditDisabled: boolean;
}

function RatingItem({
  rating,
  dateFinished,
  bookReviewText,
  onEdit,
  isEditDisabled,
}: RatingItemProps) {
  //Viewers get null review text, so a review-only rating would be an empty bullet
  const isEmpty = rating === null && !dateFinished && !bookReviewText;

  //The date or stars tell the edit buttons apart when a book has more than one rating
  const undatedLabel =
    rating === null
      ? "with no stars or finish date"
      : `with ${rating} out of 5 stars and no finish date`;

  return (
    <li className="border-line flex flex-wrap items-start justify-between gap-x-6 gap-y-4 border-t py-6">
      <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {rating !== null && (
            <>
              <Stars rating={rating} />
              <p>{rating} out of 5</p>
            </>
          )}
          {dateFinished && (
            <p className="text-muted">Finished {formatDate(dateFinished)}</p>
          )}
        </div>
        {/* pre-line keeps the line breaks I typed in the review */}
        {bookReviewText && (
          <p className="max-w-[60ch] wrap-break-word whitespace-pre-line">
            {bookReviewText}
          </p>
        )}
        {isEmpty && <p>No stars or finish date</p>}
      </div>
      {onEdit && (
        <Button
          opensDialog
          ariaLabel={`Edit rating ${dateFinished ? `finished ${formatDate(dateFinished)}` : undatedLabel}`}
          isDisabled={isEditDisabled}
          onClick={onEdit}
        >
          Edit rating
        </Button>
      )}
    </li>
  );
}

export default RatingItem;
