import { Link } from "react-router";
import SearchBar from "../search/SearchBar";
import Button from "./Button";

interface HeaderProps {
  onSearch: (title: string) => void;
  //null while the login check is still running, so neither button shows yet
  isAdmin: boolean | null;
  onLogout: () => void;
}

function Header({ onSearch, isAdmin, onLogout }: HeaderProps) {
  return (
    <header className="flex flex-col gap-6 px-[5%] pt-10">
      <h1>Sarah's Reading Nook</h1>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <SearchBar onSearch={onSearch} />
        {isAdmin === false && (
          <Link to="/login" className="underline underline-offset-4">
            Log in
          </Link>
        )}
        {isAdmin === true && <Button onClick={onLogout}>Log out</Button>}
      </div>
    </header>
  );
}

export default Header;
