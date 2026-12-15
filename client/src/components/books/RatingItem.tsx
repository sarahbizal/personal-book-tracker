import { formatDate } from "../../dates";
import Button from "../layout/Button";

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

  return (
    <li>
      {rating !== null && <p>{rating} out of 5</p>}
      {dateFinished && <p>Finished {formatDate(dateFinished)}</p>}
      {bookReviewText && <p>{bookReviewText}</p>}
      {isEmpty && <p>No stars or finish date</p>}
      {onEdit && (
        <Button
          opensDialog
          //The date tells the buttons apart when a book has more than one rating
          ariaLabel={
            dateFinished
              ? `Edit rating finished ${formatDate(dateFinished)}`
              : undefined
          }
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
