import type { BookFilters } from "../../types/book";
import ReadStatusFilter from "./ReadStatusFilter";
import RatingFilter from "./RatingFilter";
import FinishedFilter from "./FinishedFilter";

interface FilterBarProps {
  filters: BookFilters;
  finishedYears: number[];
  onChangeFilters: (filters: BookFilters) => void;
}

function FilterBar({
  filters,
  finishedYears,
  onChangeFilters,
}: FilterBarProps) {
  return (
    <section className="flex flex-wrap gap-4" aria-label="Filters">
      <ReadStatusFilter
        selectedStatus={filters.readStatus}
        onSelectStatus={(status) =>
          onChangeFilters({ ...filters, readStatus: status })
        }
      />
      <RatingFilter
        selectedRating={filters.rating}
        onSelectRating={(rating) => onChangeFilters({ ...filters, rating })}
      />
      <FinishedFilter
        years={finishedYears}
        selectedFinished={filters.finished}
        onSelectFinished={(finished) =>
          onChangeFilters({ ...filters, finished })
        }
      />
    </section>
  );
}

export default FilterBar;
