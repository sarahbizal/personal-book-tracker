interface FinishedFilterProps {
  years: number[];
  selectedFinished: string | null;
  onSelectFinished: (finished: string | null) => void;
}

const RECENT_RANGES = [
  { value: "3m", label: "Last 3 months" },
  { value: "6m", label: "Last 6 months" },
  { value: "12m", label: "Last 12 months" },
];

function FinishedFilter({
  years,
  selectedFinished,
  onSelectFinished,
}: FinishedFilterProps) {
  //A link can have a year I didn't finish anything in, and it still has to show as selected
  const selectedYear = Number(selectedFinished);
  const shownYears =
    selectedYear && !years.includes(selectedYear)
      ? [...years, selectedYear].sort((a, b) => b - a)
      : years;

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    //"" is the Any option
    onSelectFinished(e.target.value === "" ? null : e.target.value);
  };

  return (
    <label className="field-label">
      Finished
      <select value={selectedFinished ?? ""} onChange={handleChange}>
        <option value="">Any</option>
        {RECENT_RANGES.map((range) => (
          <option key={range.value} value={range.value}>
            {range.label}
          </option>
        ))}
        {shownYears.length > 0 && (
          <optgroup label="Year">
            {shownYears.map((year) => (
              <option key={year} value={String(year)}>
                {year}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </label>
  );
}

export default FinishedFilter;
