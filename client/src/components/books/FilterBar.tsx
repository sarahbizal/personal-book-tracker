import type { BookFilters, Tag } from "../../types/book";
import ReadStatusFilter from "./ReadStatusFilter";
import RatingFilter from "./RatingFilter";
import FinishedFilter from "./FinishedFilter";
import TypeFilter from "./TypeFilter";

interface FilterBarProps {
  filters: BookFilters;
  finishedYears: number[];
  tags: Tag[];
  onChangeFilters: (filters: BookFilters) => void;
}

function FilterBar({
  filters,
  finishedYears,
  tags,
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
      <TypeFilter
        tags={tags}
        selectedTag={filters.tag}
        onSelectTag={(tag) => onChangeFilters({ ...filters, tag })}
      />
    </section>
  );
}

export default FilterBar;
