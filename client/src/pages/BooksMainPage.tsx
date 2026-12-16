import type { Book, BookFilters, NewBook } from "../types/book";
import BookGrid from "../components/books/BookGrid";
import AddBookButton from "../components/books/AddBookButton";
import AddBookForm from "../components/books/AddBookForm";
import FilterBar from "../components/books/FilterBar";
import { useTagSuggestions } from "../components/books/useTagSuggestions";
import Modal from "../components/layout/Modal";
import { useEffect, useState } from "react";
import ErrorMessage from "../components/layout/ErrorMessage";
import Header from "../components/layout/Header";
import SideBar from "../components/layout/SideBar";
import { fetchJson } from "../api";
import { useAuth } from "../components/auth/AuthContext";
import { useAdminAction } from "../components/auth/useAdminAction";

//Directly renders components for now. Eventually will be swapped out for wrapper component and the props will pass through them.
function BooksMainPage() {
  const { isAdmin, logout } = useAuth();
  const adminAction = useAdminAction();
  const [books, setBooks] = useState<Book[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [finishedYears, setFinishedYears] = useState<number[]>([]);
  //null means no genre is selected, so all books show
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  //A new object on every search, so searching the same title again still refetches
  const [search, setSearch] = useState({ title: "" });
  const [filters, setFilters] = useState<BookFilters>({
    readStatus: null,
    rating: null,
    finished: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  //Separate from error, which means the books failed and hides the grid
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isAddingBook, setIsAddingBook] = useState(false);
  //Closes the modal right away if a 401 logs me out. The dialog's close event then resets isAddingBook through onClose
  const showAddBookModal = isAdmin === true && isAddingBook;
  const tagSuggestions = useTagSuggestions(showAddBookModal);

  useEffect(() => {
    //A newer search, genre or filter (or closing the page) sets ignore, so a slower older response is dropped
    let ignore = false;

    const params = new URLSearchParams();
    if (search.title) params.set("title", search.title);
    if (selectedGenre) params.set("genre", selectedGenre);
    if (filters.readStatus) params.set("readStatus", filters.readStatus);
    if (filters.rating) params.set("rating", String(filters.rating));
    if (filters.finished) params.set("finished", filters.finished);

    const loadBooks = async () => {
      try {
        const data = await fetchJson<Book[]>(`/books?${params}`);
        if (!ignore) {
          setBooks(data);
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message);
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    };
    loadBooks();

    return () => {
      ignore = true;
    };
  }, [search, selectedGenre, filters]);

  useEffect(() => {
    let ignore = false;

    const loadGenres = async () => {
      try {
        const data = await fetchJson<string[]>("/genres");
        if (!ignore) {
          setGenres(data);
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message);
        }
      }
    };
    loadGenres();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    const loadFinishedYears = async () => {
      try {
        const data = await fetchJson<number[]>("/finished-years");
        if (!ignore) {
          setFinishedYears(data);
        }
      } catch {
        //Not worth hiding the books over. The dropdown still has the month options
      }
    };
    loadFinishedYears();

    return () => {
      ignore = true;
    };
  }, []);

  const handleSelectGenre = (genre: string | null) => {
    //The same genre wouldn't rerun the effect, so Loading would never turn off
    if (genre === selectedGenre) return;
    setIsLoading(true);
    setError(null);
    setSelectedGenre(genre);
  };

  const handleChangeFilters = (newFilters: BookFilters) => {
    setIsLoading(true);
    setError(null);
    setFilters(newFilters);
  };

  const handleSearch = (title: string) => {
    setIsLoading(true);
    setError(null);
    setSearch({ title });
  };

  const handleLogout = async () => {
    setLogoutError(null);
    try {
      await logout();
    } catch (err) {
      setLogoutError((err as Error).message);
    }
  };

  const handleOpenAddBook = adminAction(() => {
    setIsAddingBook(true);
  });

  const handleCloseAddBook = () => {
    setIsAddingBook(false);
  };

  const handleAddBook = adminAction(async (book: NewBook) => {
    const newBook = await fetchJson<Book>("/books", {
      method: "POST",
      body: book,
    });
    setIsAddingBook(false);
    //The server may have matched the genre to an existing one, so use its answer
    setGenres((prev) =>
      prev.includes(newBook.genre)
        ? prev
        : [...prev, newBook.genre].sort((a, b) => a.localeCompare(b)),
    );
    const finishedYear = Number(book.rating?.dateFinished?.slice(0, 4));
    if (finishedYear) {
      setFinishedYears((prev) =>
        prev.includes(finishedYear)
          ? prev
          : [...prev, finishedYear].sort((a, b) => b - a),
      );
    }
    //A new object reruns the books effect, so the new book shows if it matches the search, genre and filters
    setError(null);
    setSearch((prev) => ({ ...prev }));
  });

  let content;
  if (isLoading) {
    content = <p role="status">Loading books...</p>;
  } else if (error) {
    //The error message above already explains the empty grid
    content = null;
  } else if (books.length === 0) {
    content = <p>No books found</p>;
  } else {
    content = <BookGrid books={books} />;
  }

  return (
    <div>
      <Header
        onSearch={handleSearch}
        isAdmin={isAdmin}
        onLogout={handleLogout}
      />
      <div className="flex flex-col gap-x-14 gap-y-10 px-[5%] py-10 md:flex-row">
        <SideBar
          genres={genres}
          selectedGenre={selectedGenre}
          onSelectGenre={handleSelectGenre}
        />
        {/* min-w-0 lets this shrink next to the sidebar instead of running off the page */}
        <main className="flex min-w-0 flex-1 flex-col gap-9">
          {logoutError && <ErrorMessage>{logoutError}</ErrorMessage>}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <FilterBar
              filters={filters}
              finishedYears={finishedYears}
              onChangeFilters={handleChangeFilters}
            />
            <AddBookButton onClick={handleOpenAddBook} />
          </div>
          {error && <ErrorMessage>{error}</ErrorMessage>}
          {content}
        </main>
      </div>
      <Modal
        isOpen={showAddBookModal}
        title="Add a book"
        onClose={handleCloseAddBook}
      >
        <AddBookForm
          genres={genres}
          tagSuggestions={tagSuggestions}
          onSubmit={handleAddBook}
          onCancel={handleCloseAddBook}
        />
      </Modal>
    </div>
  );
}

export default BooksMainPage;
