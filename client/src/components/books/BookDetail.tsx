import placeholderCover from "../../assets/placeholder-cover.jpg";
import type { BookWithRatings } from "../../types/book";
import RatingItem from "./RatingItem";

interface BookDetailProps {
  book: BookWithRatings;
}

function BookDetail({ book }: BookDetailProps) {
  return (
    <article>
      <img
        src={book.coverImageUrl ?? placeholderCover}
        alt=""
        style={{ width: "150px", height: "auto" }}
      />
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
            />
          ))}
        </ul>
      )}
    </article>
  );
}

export default BookDetail;
