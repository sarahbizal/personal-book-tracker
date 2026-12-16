import { Link } from "react-router";
import forest from "../../assets/forest.svg";
import SearchBar from "../search/SearchBar";
import Button from "./Button";

interface HeaderProps {
  currentSearch: string;
  onSearch: (title: string) => void;
  //null while the login check is still running, so neither button shows yet
  isAdmin: boolean | null;
  onLogout: () => void;
}

function Header({ currentSearch, onSearch, isAdmin, onLogout }: HeaderProps) {
  return (
    <header>
      <div className="relative isolate flex flex-col justify-center gap-5 overflow-hidden px-[5%] py-8 md:min-h-80 md:gap-7">
        {/* On a phone only part of the scene fits, so it shows the side with the light and feathers */}
        <img
          src={forest}
          alt=""
          className="absolute inset-0 -z-20 size-full object-cover object-[75%_100%] md:object-bottom"
        />
        {/* Darkens the trees behind the title and search so they stay readable. On a wide screen it clears up just past the title */}
        <div className="from-page/90 via-page/75 to-page/65 absolute inset-0 -z-10 bg-linear-to-r lg:via-page/70 lg:via-[calc(5%+34rem)] lg:to-transparent lg:to-[calc(5%+50rem)]" />
        <h1 className="text-5xl md:text-7xl">Sarah's Reading Nook</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <SearchBar currentQuery={currentSearch} onSearch={onSearch} />
          {isAdmin === false && (
            <Link to="/login" className="underline underline-offset-4">
              Log in
            </Link>
          )}
          {isAdmin === true && <Button onClick={onLogout}>Log out</Button>}
        </div>
      </div>
      <div className="bg-braid h-5.5 bg-repeat-x" />
    </header>
  );
}

export default Header;
