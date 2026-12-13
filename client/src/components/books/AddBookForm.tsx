import { useId, useState } from "react";
import type { NewBook, NewRating, ReadStatus } from "../../types/book";
import { todayLocal } from "../../dates";

interface AddBookFormProps {
  genres: string[];
  onSubmit: (book: NewBook) => Promise<void>;
  onCancel: () => void;
}

function AddBookForm({ genres, onSubmit, onCancel }: AddBookFormProps) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [genre, setGenre] = useState("");
  const [readStatus, setReadStatus] = useState<ReadStatus>("want to read");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [stars, setStars] = useState("");
  const [dateFinished, setDateFinished] = useState(todayLocal);
  const [review, setReview] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const genresListId = useId();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const rating: NewRating = {};
    if (stars) rating.rating = Number(stars);
    if (dateFinished) rating.dateFinished = dateFinished;
    if (review.trim()) rating.bookReviewText = review.trim();
    //Rating details are hidden unless the book is read, and the server rejects an empty rating
    const sendRating = readStatus === "read" && Object.keys(rating).length > 0;

    try {
      await onSubmit({
        title: title.trim(),
        author: author.trim(),
        genre: genre.trim(),
        readStatus,
        coverImageUrl: coverImageUrl.trim() || null,
        ...(sendRating && { rating }),
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <fieldset>
        <legend>Book details</legend>
        <label>
          Title
          <input
            type="text"
            required
            pattern=".*\S.*"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          Author
          <input
            type="text"
            required
            pattern=".*\S.*"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
        </label>
        <label>
          Genre
          <input
            type="text"
            required
            pattern=".*\S.*"
            list={genresListId}
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
          />
        </label>
        <datalist id={genresListId}>
          {genres.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
        <label>
          Read status
          <select
            value={readStatus}
            onChange={(e) => setReadStatus(e.target.value as ReadStatus)}
          >
            <option value="want to read">Want to read</option>
            <option value="reading">Reading</option>
            <option value="read">Read</option>
          </select>
        </label>
        <label>
          Cover image URL (optional)
          <input
            type="url"
            pattern="https?://.+"
            value={coverImageUrl}
            onChange={(e) => setCoverImageUrl(e.target.value)}
          />
        </label>
      </fieldset>
      {readStatus === "read" && (
        <fieldset>
          <legend>Rating details</legend>
          <label>
            Stars
            <select value={stars} onChange={(e) => setStars(e.target.value)}>
              <option value="">No stars</option>
              {[1, 2, 3, 4, 5].map((count) => (
                <option key={count} value={count}>
                  {count === 1 ? "1 star" : `${count} stars`}
                </option>
              ))}
            </select>
          </label>
          <label>
            Date finished (optional)
            <input
              type="date"
              //The browser blocks a future date or a 5-digit year typo before it reaches the server
              min="0001-01-01"
              max={todayLocal()}
              value={dateFinished}
              onChange={(e) => setDateFinished(e.target.value)}
            />
          </label>
          <label>
            Review (optional)
            <textarea
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
          </label>
        </fieldset>
      )}
      {error && <p role="alert">{error}</p>}
      {/* Disabled while saving so a double click can't add the book twice */}
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Adding..." : "Add book"}
      </button>
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
    </form>
  );
}

export default AddBookForm;
