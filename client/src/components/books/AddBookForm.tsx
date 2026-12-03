import { useId, useState } from "react";
import type { NewBook, ReadStatus } from "../../types/book";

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const genresListId = useId();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        author: author.trim(),
        genre: genre.trim(),
        readStatus,
        coverImageUrl: coverImageUrl.trim() || null,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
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
