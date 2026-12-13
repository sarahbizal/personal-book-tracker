import type { BookFilters } from "../../types/book";
import ReadStatusFilter from "./ReadStatusFilter";
import RatingFilter from "./RatingFilter";

interface FilterBarProps {
  filters: BookFilters;
  onChangeFilters: (filters: BookFilters) => void;
}

function FilterBar({ filters, onChangeFilters }: FilterBarProps) {
  return (
    <section className="filter-bar" aria-label="Filters">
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
    </section>
  );
}

export default FilterBar;
