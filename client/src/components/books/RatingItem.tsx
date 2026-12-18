import { formatDate } from "../../dates";
import Button from "../layout/Button";
import Stars from "./Stars";

interface RatingItemProps {
  rating: number | null;
  dateFinished: string | null;
  bookReviewText: string | null;
  liked: string | null;
  disliked: string | null;
  moreLess: string | null;
  //Left out for viewers, which hides the button
  onEdit?: () => void;
  isEditDisabled: boolean;
}

function RatingItem({
  rating,
  dateFinished,
  bookReviewText,
  liked,
  disliked,
  moreLess,
  onEdit,
  isEditDisabled,
}: RatingItemProps) {
  const reviewSections = [
    { heading: "Overall Review", text: bookReviewText },
    { heading: "Liked", text: liked },
    { heading: "Disliked", text: disliked },
    { heading: "More/Less", text: moreLess },
  ].filter((section) => section.text);

  //Viewers get null review text, so a review-only rating would be an empty bullet
  const isEmpty =
    rating === null && !dateFinished && reviewSections.length === 0;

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
        {reviewSections.map(({ heading, text }) => (
          <div key={heading} className="flex flex-col gap-1">
            <h3 className="text-muted">{heading}</h3>
            {/* pre-line keeps the line breaks I typed in the review */}
            <p className="max-w-[60ch] wrap-break-word whitespace-pre-line">
              {text}
            </p>
          </div>
        ))}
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
