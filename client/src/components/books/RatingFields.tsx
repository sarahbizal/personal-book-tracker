import { todayLocal } from "../../dates";
import type { RatingFormValues } from "../../types/book";

interface RatingFieldsProps {
  values: RatingFormValues;
  onChange: (values: RatingFormValues) => void;
}

function RatingFields({ values, onChange }: RatingFieldsProps) {
  return (
    <fieldset>
      <legend>Rating details</legend>
      <label>
        Stars
        <select
          value={values.stars}
          onChange={(e) => onChange({ ...values, stars: e.target.value })}
        >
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
          value={values.dateFinished}
          onChange={(e) =>
            onChange({ ...values, dateFinished: e.target.value })
          }
        />
      </label>
      <label>
        Review (optional)
        <textarea
          value={values.review}
          onChange={(e) => onChange({ ...values, review: e.target.value })}
        />
      </label>
    </fieldset>
  );
}

export default RatingFields;
