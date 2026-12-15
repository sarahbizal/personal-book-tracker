import { formatDate } from "../../dates";

interface RatingItemProps {
  rating: number | null;
  dateFinished: string | null;
  bookReviewText: string | null;
}

function RatingItem({ rating, dateFinished, bookReviewText }: RatingItemProps) {
  //Viewers get null review text, so a review-only rating would be an empty bullet
  const isEmpty = rating === null && !dateFinished && !bookReviewText;

  return (
    <li>
      {rating !== null && <p>{rating} out of 5</p>}
      {dateFinished && <p>Finished {formatDate(dateFinished)}</p>}
      {bookReviewText && <p>{bookReviewText}</p>}
      {isEmpty && <p>No stars or finish date</p>}
    </li>
  );
}

export default RatingItem;
