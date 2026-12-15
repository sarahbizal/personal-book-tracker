import { READ_STATUSES, type ReadStatus } from "../../types/book";

interface ReadStatusFilterProps {
  selectedStatus: ReadStatus | null;
  onSelectStatus: (status: ReadStatus | null) => void;
}

function ReadStatusFilter({
  selectedStatus,
  onSelectStatus,
}: ReadStatusFilterProps) {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    //"" is the Any option
    onSelectStatus(
      e.target.value === "" ? null : (e.target.value as ReadStatus),
    );
  };

  return (
    <label className="text-muted flex flex-col gap-1 text-base">
      Read status
      <select value={selectedStatus ?? ""} onChange={handleChange}>
        <option value="">Any</option>
        {READ_STATUSES.map((status) => (
          <option key={status} value={status}>
            {status[0].toUpperCase() + status.slice(1)}
          </option>
        ))}
      </select>
    </label>
  );
}

export default ReadStatusFilter;
