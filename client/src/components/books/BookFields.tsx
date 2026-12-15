import { useId } from "react";
import type { BookFormValues, ReadStatus } from "../../types/book";

interface BookFieldsProps {
  values: BookFormValues;
  genres: string[];
  onChange: (values: BookFormValues) => void;
}

function BookFields({ values, genres, onChange }: BookFieldsProps) {
  const genresListId = useId();

  return (
    <fieldset>
      <legend>Book details</legend>
      <label>
        Title
        <input
          type="text"
          required
          pattern=".*\S.*"
          value={values.title}
          onChange={(e) => onChange({ ...values, title: e.target.value })}
        />
      </label>
      <label>
        Author
        <input
          type="text"
          required
          pattern=".*\S.*"
          value={values.author}
          onChange={(e) => onChange({ ...values, author: e.target.value })}
        />
      </label>
      <label>
        Genre
        <input
          type="text"
          required
          pattern=".*\S.*"
          list={genresListId}
          value={values.genre}
          onChange={(e) => onChange({ ...values, genre: e.target.value })}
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
          value={values.readStatus}
          onChange={(e) =>
            onChange({ ...values, readStatus: e.target.value as ReadStatus })
          }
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
          value={values.coverImageUrl}
          onChange={(e) =>
            onChange({ ...values, coverImageUrl: e.target.value })
          }
        />
      </label>
    </fieldset>
  );
}

export default BookFields;
