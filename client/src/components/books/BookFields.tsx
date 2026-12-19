import { useEffect, useId, useRef } from "react";
import type { BookFormValues, ReadStatus } from "../../types/book";
import EmblemPicker from "./EmblemPicker";

interface BookFieldsProps {
  values: BookFormValues;
  genres: string[];
  seriesNames: string[];
  onChange: (values: BookFormValues) => void;
}

function BookFields({
  values,
  genres,
  seriesNames,
  onChange,
}: BookFieldsProps) {
  const genresListId = useId();
  const seriesListId = useId();
  const seriesNameRef = useRef<HTMLInputElement>(null);
  const needsSeriesName =
    values.seriesPosition !== "" && !values.seriesName.trim();

  //A plain required would say "fill out this field" on a box labeled optional
  useEffect(() => {
    seriesNameRef.current?.setCustomValidity(
      needsSeriesName ? "Add the series name for this number" : "",
    );
  }, [needsSeriesName]);

  return (
    <fieldset className="flex min-w-0 flex-col gap-4">
      <legend className="mb-3 text-xl font-medium">Book details</legend>
      <label className="field-label">
        Title
        <input
          type="text"
          required
          pattern=".*\S.*"
          value={values.title}
          onChange={(e) => onChange({ ...values, title: e.target.value })}
        />
      </label>
      <label className="field-label">
        Author
        <input
          type="text"
          required
          pattern=".*\S.*"
          value={values.author}
          onChange={(e) => onChange({ ...values, author: e.target.value })}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field-label">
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
        <label className="field-label">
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
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
        <label className="field-label">
          Series name (optional)
          <input
            ref={seriesNameRef}
            type="text"
            maxLength={200}
            list={seriesListId}
            value={values.seriesName}
            onChange={(e) =>
              onChange({ ...values, seriesName: e.target.value })
            }
          />
        </label>
        <datalist id={seriesListId}>
          {seriesNames.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
        <label className="field-label">
          Number in series (optional)
          <input
            type="number"
            min="0.01"
            max="10000"
            step="any"
            value={values.seriesPosition}
            onChange={(e) =>
              onChange({ ...values, seriesPosition: e.target.value })
            }
          />
        </label>
      </div>
      <label className="field-label">
        Synopsis (optional)
        <textarea
          rows={5}
          value={values.synopsis}
          onChange={(e) => onChange({ ...values, synopsis: e.target.value })}
        />
      </label>
      <EmblemPicker
        value={values.emblem}
        onChange={(emblem) => onChange({ ...values, emblem })}
      />
    </fieldset>
  );
}

export default BookFields;
