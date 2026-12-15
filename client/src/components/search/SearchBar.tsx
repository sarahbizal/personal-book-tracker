import { useState } from "react";
import Button from "../layout/Button";

interface SearchBarProps {
  onSearch: (title: string) => void;
}

function SearchBar({ onSearch }: SearchBarProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    //Trimmed so a search of only spaces acts like an empty search
    onSearch(searchQuery.trim());
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  return (
    <form role="search" onSubmit={handleSubmit} className="flex min-w-0 gap-2">
      <input
        type="text"
        aria-label="Search books by title"
        placeholder="Search by title"
        value={searchQuery}
        onChange={handleSearchChange}
        className="min-w-0 flex-1 md:w-72"
      />
      <Button type="submit" variant="primary">
        Search
      </Button>
    </form>
  );
}

export default SearchBar;
