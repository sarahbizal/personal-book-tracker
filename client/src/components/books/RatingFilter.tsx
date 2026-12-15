interface RatingFilterProps {
  selectedRating: number | null;
  onSelectRating: (rating: number | null) => void;
}

const STARS = [1, 2, 3, 4, 5];

function RatingFilter({ selectedRating, onSelectRating }: RatingFilterProps) {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    //"" is the Any option
    onSelectRating(e.target.value === "" ? null : Number(e.target.value));
  };

  return (
    <label className="text-muted flex flex-col gap-1 text-base">
      Stars
      <select value={selectedRating ?? ""} onChange={handleChange}>
        <option value="">Any</option>
        {STARS.map((stars) => (
          <option key={stars} value={stars}>
            {stars === 1 ? "1 star" : `${stars} stars`}
          </option>
        ))}
      </select>
    </label>
  );
}

export default RatingFilter;
