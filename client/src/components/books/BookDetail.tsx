import { Link, useLocation } from "react-router";
import feather from "../../assets/feather.svg";
import type { BookWithRatings, Quote, Rating } from "../../types/book";
import Button from "../layout/Button";
import ClothCover from "./ClothCover";
import QuoteItem from "./QuoteItem";
import RatingItem from "./RatingItem";
import TagList from "./TagList";

interface BookDetailProps {
  book: BookWithRatings;
  //These are all left out for viewers, who can't edit
  onEditBook?: () => void;
  onAddRating?: () => void;
  onEditRating?: (rating: Rating) => void;
  onAddQuote?: () => void;
  onEditQuote?: (quote: Quote) => void;
  isEditDisabled?: boolean;
}

function BookDetail({
  book,
  onEditBook,
  onAddRating,
  onEditRating,
  onAddQuote,
  onEditQuote,
  isEditDisabled = false,
}: BookDetailProps) {
  const { state } = useLocation();
  //The firebird leaves a feather on my favorites. One 5 star read is enough, even if a reread got less
  const hasFeather = book.ratings.some((rating) => rating.rating === 5);

  return (
    <article className="flex flex-col gap-x-16 gap-y-10 md:flex-row">
      <div className="w-60 max-w-full shrink-0 md:w-72">
        <ClothCover
          id={book.id}
          title={book.title}
          author={book.author}
          emblem={book.emblem}
        />
      </div>
      {/* min-w-0 lets this shrink next to the cover instead of running off the page */}
      <div className="flex min-w-0 flex-1 flex-col gap-10">
        <div className="flex flex-col items-start gap-3">
          <h1 className="max-w-full wrap-break-word">{book.title}</h1>
          {book.tags.length > 0 && <TagList tags={book.tags} />}
          <p className="max-w-full text-xl wrap-break-word">{book.author}</p>
          <p className="text-muted max-w-full wrap-break-word">
            {book.genre} · {book.readStatus}
          </p>
          {book.series && (
            <Link
              to={`/series/${book.series.id}`}
              //Keeps the list search I came from, so "Back to all books" still returns to it
              state={state}
              className="max-w-full underline underline-offset-4 wrap-break-word"
            >
              {book.series.name}
              {book.seriesPosition !== null && ` #${book.seriesPosition}`}
            </Link>
          )}
          {(onEditBook || onAddRating) && (
            <div className="flex flex-wrap gap-3">
              {onEditBook && (
                <Button
                  variant="primary"
                  opensDialog
                  isDisabled={isEditDisabled}
                  onClick={onEditBook}
                >
                  Edit book
                </Button>
              )}
              {onAddRating && (
                <Button
                  opensDialog
                  isDisabled={isEditDisabled}
                  onClick={onAddRating}
                >
                  {book.ratings.length > 0 ? "Add reread" : "Add rating"}
                </Button>
              )}
            </div>
          )}
        </div>
        {book.synopsis && (
          <section className="flex flex-col gap-4">
            <h2>Synopsis</h2>
            {/* pre-line keeps the line breaks I typed */}
            <p className="max-w-[60ch] wrap-break-word whitespace-pre-line">
              {book.synopsis}
            </p>
          </section>
        )}
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-x-14">
            <h2>Ratings</h2>
            {hasFeather && (
              <img src={feather} alt="" className="translate-y-2" />
            )}
          </div>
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
                  liked={rating.liked}
                  disliked={rating.disliked}
                  moreLess={rating.moreLess}
                  onEdit={onEditRating && (() => onEditRating(rating))}
                  isEditDisabled={isEditDisabled}
                />
              ))}
            </ul>
          )}
        </section>
        {(book.quotes.length > 0 || onAddQuote) && (
          <section className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <h2>Favorite Quotes</h2>
              {onAddQuote && (
                <Button
                  opensDialog
                  isDisabled={isEditDisabled}
                  onClick={onAddQuote}
                >
                  Add quote
                </Button>
              )}
            </div>
            {book.quotes.length === 0 ? (
              <p>No quotes yet</p>
            ) : (
              <ul className="flex flex-col gap-6">
                {book.quotes.map((quote) => (
                  <QuoteItem
                    key={quote.id}
                    text={quote.text}
                    page={quote.page}
                    onEdit={onEditQuote && (() => onEditQuote(quote))}
                    isEditDisabled={isEditDisabled}
                  />
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </article>
  );
}

export default BookDetail;
