import type { BookWithRatings, Rating } from "../../types/book";
import ClothCover from "./ClothCover";
import RatingItem from "./RatingItem";

interface BookDetailProps {
  book: BookWithRatings;
  //Left out for viewers, who can't edit
  onEditRating?: (rating: Rating) => void;
  isEditDisabled?: boolean;
}

function BookDetail({
  book,
  onEditRating,
  isEditDisabled = false,
}: BookDetailProps) {
  return (
    <article>
      <div className="w-60 max-w-full">
        <ClothCover id={book.id} title={book.title} author={book.author} />
      </div>
      <h1>{book.title}</h1>
      <p>{book.author}</p>
      <p>{book.genre}</p>
      <p>{book.readStatus}</p>
      <h2>Ratings</h2>
      {book.ratings.length === 0 ? (
        <p>No ratings yet</p>
      ) : (
        <ul>
          {book.ratings.map((rating) => (
            <RatingItem
              key={rating.id}
              rating={rating.rating}
              dateFinished={rating.dateFinished}
              bookReviewText={rating.bookReviewText}
              onEdit={onEditRating && (() => onEditRating(rating))}
              isEditDisabled={isEditDisabled}
            />
          ))}
        </ul>
      )}
    </article>
  );
}

export default BookDetail;
