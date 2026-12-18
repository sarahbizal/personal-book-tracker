import { todayLocal } from "../../dates";
import type { RatingFormValues } from "../../types/book";

interface RatingFieldsProps {
  values: RatingFormValues;
  onChange: (values: RatingFormValues) => void;
}

function RatingFields({ values, onChange }: RatingFieldsProps) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-4">
      <legend className="mb-3 text-xl font-medium">Rating details</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field-label">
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
        <label className="field-label">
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
      </div>
      <label className="field-label">
        Overall Review (optional)
        <textarea
          rows={5}
          value={values.review}
          onChange={(e) => onChange({ ...values, review: e.target.value })}
        />
      </label>
      <label className="field-label">
        Liked (optional)
        <textarea
          rows={3}
          value={values.liked}
          onChange={(e) => onChange({ ...values, liked: e.target.value })}
        />
      </label>
      <label className="field-label">
        Disliked (optional)
        <textarea
          rows={3}
          value={values.disliked}
          onChange={(e) => onChange({ ...values, disliked: e.target.value })}
        />
      </label>
      <label className="field-label">
        More/Less (optional)
        <textarea
          rows={3}
          value={values.moreLess}
          onChange={(e) => onChange({ ...values, moreLess: e.target.value })}
        />
      </label>
    </fieldset>
  );
}

export default RatingFields;
