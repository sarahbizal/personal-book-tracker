import type { Book, BookFilters, NewBook, SeriesSummary } from "../types/book";
import BookGrid from "../components/books/BookGrid";
import AddBookButton from "../components/books/AddBookButton";
import AddBookForm from "../components/books/AddBookForm";
import FilterBar from "../components/books/FilterBar";
import { useTags } from "../components/books/useTags";
import Modal from "../components/layout/Modal";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import ErrorMessage from "../components/layout/ErrorMessage";
import Header from "../components/layout/Header";
import SideBar from "../components/layout/SideBar";
import { fetchJson } from "../api";
import {
  readBookListQuery,
  toSearchParams,
  type BookListQuery,
} from "../bookFilters";
import { useAuth } from "../components/auth/AuthContext";
import { useAdminAction } from "../components/auth/useAdminAction";

//Directly renders components for now. Eventually will be swapped out for wrapper component and the props will pass through them.
function BooksMainPage() {
  const { isAdmin, logout } = useAuth();
  const adminAction = useAdminAction();
  const [books, setBooks] = useState<Book[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [finishedYears, setFinishedYears] = useState<number[]>([]);
  //The address is the only place the search, genre and filters are kept
  const [searchParams, setSearchParams] = useSearchParams();
  const listQuery = readBookListQuery(searchParams);
  const query = toSearchParams(listQuery).toString();
  //The query that books or booksError belongs to
  const [loadedQuery, setLoadedQuery] = useState<string | null>(null);
  //null until GET /series first answers, so series cards don't start out as single books and then jump
  const [seriesList, setSeriesList] = useState<SeriesSummary[] | null>(null);
  const isLoading = loadedQuery !== query || seriesList === null;
  //Goes up to load the same list again
  const [reloadCount, setReloadCount] = useState(0);
  const tags = useTags(true, reloadCount);
  const [booksError, setBooksError] = useState<string | null>(null);
  //These two don't hide the books
  const [genresError, setGenresError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isAddingBook, setIsAddingBook] = useState(false);
  //Closes the modal right away if a 401 logs me out. The dialog's close event then resets isAddingBook through onClose
  const showAddBookModal = isAdmin === true && isAddingBook;

  useEffect(() => {
    //A newer search, genre or filter (or closing the page) sets ignore, so a slower older response is dropped
    let ignore = false;

    const loadBooks = async () => {
      try {
        const data = await fetchJson<Book[]>(`/books?${query}`);
        if (!ignore) {
          setBooks(data);
          setBooksError(null);
        }
      } catch (err) {
        if (!ignore) {
          setBooksError((err as Error).message);
        }
      } finally {
        if (!ignore) {
          setLoadedQuery(query);
        }
      }
    };
    loadBooks();

    return () => {
      ignore = true;
    };
  }, [query, reloadCount]);

  useEffect(() => {
    let ignore = false;

    const loadSeriesList = async () => {
      try {
        const data = await fetchJson<SeriesSummary[]>("/series");
        if (!ignore) {
          setSeriesList(data);
        }
      } catch {
        //Not worth hiding the books over. They show as single cards instead
        if (!ignore) {
          setSeriesList((prev) => prev ?? []);
        }
      }
    };
    loadSeriesList();

    return () => {
      ignore = true;
    };
  }, [reloadCount]);

  useEffect(() => {
    let ignore = false;

    const loadGenres = async () => {
      try {
        const data = await fetchJson<string[]>("/genres");
        if (!ignore) {
          setGenres(data);
          setGenresError(null);
        }
      } catch (err) {
        if (!ignore) {
          setGenresError((err as Error).message);
        }
      }
    };
    loadGenres();

    return () => {
      ignore = true;
    };
  }, [reloadCount]);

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

  //Replaces the address instead of adding one, so Back leaves the list in one step
  const changeListQuery = (changes: Partial<BookListQuery>) => {
    setSearchParams(toSearchParams({ ...listQuery, ...changes }), {
      replace: true,
    });
    //Only the reload count loads the genres again
    if (genresError) setReloadCount((prev) => prev + 1);
  };

  const handleSelectGenre = (genre: string | null) => {
    changeListQuery({ genre });
  };

  const handleChangeFilters = (filters: BookFilters) => {
    changeListQuery({ filters });
  };

  const handleSearch = (title: string) => {
    if (title === listQuery.title) {
      //The address won't change, but searching again should still reload, like to retry after an error
      setLoadedQuery(null);
      setReloadCount((prev) => prev + 1);
    } else {
      changeListQuery({ title });
    }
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
    //The new book shows if it matches the search, genre and filters
    setReloadCount((prev) => prev + 1);
  });

  const error = isLoading ? genresError : (booksError ?? genresError);

  let content;
  if (isLoading) {
    content = <p role="status">Loading books...</p>;
  } else if (booksError) {
    //The error message above already explains the empty grid
    content = null;
  } else if (books.length === 0) {
    content = <p>No books found</p>;
  } else {
    content = (
      <BookGrid
        books={books}
        series={seriesList ?? []}
        //A title search is looking for one book, so it shows the books themselves
        isGroupingSeries={!listQuery.title}
      />
    );
  }

  return (
    <div>
      <Header
        currentSearch={listQuery.title}
        onSearch={handleSearch}
        isAdmin={isAdmin}
        onLogout={handleLogout}
      />
      <div className="flex flex-col gap-x-14 gap-y-10 px-[5%] py-10 md:flex-row">
        <SideBar
          genres={genres}
          selectedGenre={listQuery.genre}
          onSelectGenre={handleSelectGenre}
        />
        {/* min-w-0 lets this shrink next to the sidebar instead of running off the page */}
        <main className="flex min-w-0 flex-1 flex-col gap-9">
          {logoutError && <ErrorMessage>{logoutError}</ErrorMessage>}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <FilterBar
              filters={listQuery.filters}
              finishedYears={finishedYears}
              tags={tags}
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
          //Already reloads after each new book, so the form doesn't need to ask again
          seriesNames={(seriesList ?? []).map((series) => series.name)}
          tagSuggestions={tags}
          onSubmit={handleAddBook}
          onCancel={handleCloseAddBook}
        />
      </Modal>
    </div>
  );
}

export default BooksMainPage;
