import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { ApiError, fetchJson } from "../api";
import { useAuth } from "../components/auth/AuthContext";
import { useAdminAction } from "../components/auth/useAdminAction";
import AddRatingForm from "../components/books/AddRatingForm";
import BookDetail from "../components/books/BookDetail";
import EditBookForm from "../components/books/EditBookForm";
import EditRatingForm from "../components/books/EditRatingForm";
import QuoteForm from "../components/books/QuoteForm";
import { useSeries } from "../components/books/useSeries";
import { useTags } from "../components/books/useTags";
import ErrorMessage from "../components/layout/ErrorMessage";
import Modal from "../components/layout/Modal";
import type {
  Book,
  BookChanges,
  BookSeries,
  BookWithRatings,
  NewRating,
  Quote,
  QuoteValues,
  Rating,
  RatingChanges,
  Series,
} from "../types/book";

//The PATCH response only has the series id. The same id keeps the old name, since the server keeps a series' spelling
function seriesAfterSave(
  prev: Series | null,
  seriesId: number | null,
  sent: BookSeries | null | undefined,
): Series | null {
  if (seriesId === null) return null;
  if (prev?.id === seriesId) return prev;
  return { id: seriesId, name: sent?.name ?? "", rating: null };
}

interface BookLoaderProps {
  id: string;
}

function BookLoader({ id }: BookLoaderProps) {
  const { isAdmin } = useAuth();
  const adminAction = useAdminAction();
  const [book, setBook] = useState<BookWithRatings | null>(null);
  const [genres, setGenres] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingRating, setIsAddingRating] = useState(false);
  const tagSuggestions = useTags(isAdmin === true && isEditing);
  const seriesSuggestions = useSeries(isAdmin === true && isEditing);
  //null means the edit rating form is closed
  const [editingRating, setEditingRating] = useState<Rating | null>(null);
  const [isAddingQuote, setIsAddingQuote] = useState(false);
  //null means the edit quote form is closed
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  //Goes up after a save or delete, which reruns the effects that load the book and genres
  const [saveCount, setSaveCount] = useState(0);

  useEffect(() => {
    let ignore = false;

    const loadBook = async () => {
      try {
        const data = await fetchJson<BookWithRatings>(
          `/books/${encodeURIComponent(id)}`,
        );
        if (!ignore) {
          setBook(data);
          setError(null);
        }
      } catch (err) {
        if (ignore) return;
        //400 is an id that can't exist, like /books/abc
        const isNotFound =
          err instanceof ApiError && (err.status === 400 || err.status === 404);
        if (isNotFound) setBook(null);
        setError(isNotFound ? "Book not found" : (err as Error).message);
      }
    };
    loadBook();

    return () => {
      ignore = true;
    };
  }, [id, saveCount]);

  useEffect(() => {
    //Only the edit form uses the genres
    if (!isAdmin) return;
    let ignore = false;

    const loadGenres = async () => {
      try {
        const data = await fetchJson<string[]>("/genres");
        if (!ignore) {
          setGenres(data);
        }
      } catch {
        //They're only suggestions, so the form still works without them
      }
    };
    loadGenres();

    return () => {
      ignore = true;
    };
  }, [isAdmin, saveCount]);

  const handleOpenEdit = () => {
    setIsEditing(true);
  };

  const handleCloseEdit = () => {
    setIsEditing(false);
  };

  const handleSave = adminAction(async (changes: BookChanges) => {
    setIsSaving(true);
    try {
      const saved = await fetchJson<Book>(`/books/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: changes,
      });
      //Reopening the form before the reload finishes would otherwise start from the old values and save them back.
      //The response has no ratings, quotes, tags, or series name, so until then the old ratings and quotes stay and the tags are the ones I sent
      setBook(
        (prev) =>
          prev && {
            ...prev,
            ...saved,
            tags: changes.tags ?? prev.tags,
            series: seriesAfterSave(prev.series, saved.seriesId, changes.series),
          },
      );
      setIsEditing(false);
      setIsAddingRating(false);
      setSaveCount((prev) => prev + 1);
    } finally {
      setIsSaving(false);
    }
  });

  const handleOpenAddRating = () => {
    setIsAddingRating(true);
  };

  const handleCloseAddRating = () => {
    setIsAddingRating(false);
  };

  //Saving a rating means I finished the book, so it also marks it as read
  const handleAddRating = (rating: NewRating) =>
    handleSave({ readStatus: "read", rating });

  const handleCloseEditRating = () => {
    setEditingRating(null);
  };

  const handleSaveRating = adminAction(
    async (ratingId: number, changes: RatingChanges) => {
      setIsSaving(true);
      try {
        const saved = await fetchJson<Rating>(`/ratings/${ratingId}`, {
          method: "PATCH",
          body: changes,
        });
        //Same as handleSave. The reload also puts the ratings back in order if the date changed
        setBook(
          (prev) =>
            prev && {
              ...prev,
              ratings: prev.ratings.map((rating) =>
                rating.id === ratingId ? { ...rating, ...saved } : rating,
              ),
            },
        );
        setEditingRating(null);
        setSaveCount((prev) => prev + 1);
      } finally {
        setIsSaving(false);
      }
    },
  );

  const handleDeleteRating = adminAction(async (ratingId: number) => {
    setIsSaving(true);
    try {
      try {
        await fetchJson<Rating>(`/ratings/${ratingId}`, { method: "DELETE" });
      } catch (err) {
        //Already deleted, like in another tab
        if (!(err instanceof ApiError && err.status === 404)) throw err;
      }
      setBook(
        (prev) =>
          prev && {
            ...prev,
            ratings: prev.ratings.filter((rating) => rating.id !== ratingId),
          },
      );
      setEditingRating(null);
      setSaveCount((prev) => prev + 1);
    } finally {
      setIsSaving(false);
    }
  });

  const handleOpenAddQuote = () => {
    setIsAddingQuote(true);
  };

  const handleCloseAddQuote = () => {
    setIsAddingQuote(false);
  };

  const handleCloseEditQuote = () => {
    setEditingQuote(null);
  };

  const handleAddQuote = adminAction(async (values: QuoteValues) => {
    setIsSaving(true);
    try {
      const saved = await fetchJson<Quote>(
        `/books/${encodeURIComponent(id)}/quotes`,
        { method: "POST", body: values },
      );
      setBook((prev) => prev && { ...prev, quotes: [...prev.quotes, saved] });
      setIsAddingQuote(false);
      //Also cancels a reload that started before this save, which would hide the new quote
      setSaveCount((prev) => prev + 1);
    } finally {
      setIsSaving(false);
    }
  });

  const handleSaveQuote = adminAction(
    async (quoteId: number, values: QuoteValues) => {
      setIsSaving(true);
      try {
        const saved = await fetchJson<Quote>(`/quotes/${quoteId}`, {
          method: "PATCH",
          body: values,
        });
        setBook(
          (prev) =>
            prev && {
              ...prev,
              quotes: prev.quotes.map((quote) =>
                quote.id === quoteId ? saved : quote,
              ),
            },
        );
        setEditingQuote(null);
        setSaveCount((prev) => prev + 1);
      } finally {
        setIsSaving(false);
      }
    },
  );

  const handleDeleteQuote = adminAction(async (quoteId: number) => {
    setIsSaving(true);
    try {
      try {
        await fetchJson<Quote>(`/quotes/${quoteId}`, { method: "DELETE" });
      } catch (err) {
        //Already deleted, like in another tab
        if (!(err instanceof ApiError && err.status === 404)) throw err;
      }
      setBook(
        (prev) =>
          prev && {
            ...prev,
            quotes: prev.quotes.filter((quote) => quote.id !== quoteId),
          },
      );
      setEditingQuote(null);
      setSaveCount((prev) => prev + 1);
    } finally {
      setIsSaving(false);
    }
  });

  if (!book) {
    return error ? (
      <ErrorMessage>{error}</ErrorMessage>
    ) : (
      <p role="status">Loading book...</p>
    );
  }
  return (
    <>
      {/* With a book already showing, only the reload after a change can fail */}
      {error && (
        <ErrorMessage>
          That worked, but couldn't reload the book. Refresh to see the latest.
        </ErrorMessage>
      )}
      {/* Editing is disabled while saving, so an earlier save can't close a newly opened form */}
      <BookDetail
        book={book}
        onEditBook={isAdmin ? handleOpenEdit : undefined}
        onAddRating={isAdmin ? handleOpenAddRating : undefined}
        onEditRating={isAdmin ? setEditingRating : undefined}
        onAddQuote={isAdmin ? handleOpenAddQuote : undefined}
        onEditQuote={isAdmin ? setEditingQuote : undefined}
        isEditDisabled={isSaving}
      />
      {/* Checking isAdmin closes the modal if a 401 logs me out */}
      <Modal
        isOpen={isAdmin === true && isEditing}
        title="Edit book"
        onClose={handleCloseEdit}
      >
        <EditBookForm
          book={book}
          tags={book.tags}
          seriesName={book.series?.name ?? null}
          genres={genres}
          seriesNames={seriesSuggestions.map((series) => series.name)}
          tagSuggestions={tagSuggestions}
          onSubmit={handleSave}
          onCancel={handleCloseEdit}
        />
      </Modal>
      <Modal
        isOpen={isAdmin === true && isAddingRating}
        title={book.ratings.length > 0 ? "Add reread" : "Add rating"}
        onClose={handleCloseAddRating}
      >
        <AddRatingForm
          onSubmit={handleAddRating}
          onCancel={handleCloseAddRating}
        />
      </Modal>
      <Modal
        isOpen={isAdmin === true && editingRating !== null}
        title="Edit rating"
        onClose={handleCloseEditRating}
      >
        {editingRating && (
          <EditRatingForm
            rating={editingRating}
            onSubmit={(changes) => handleSaveRating(editingRating.id, changes)}
            onDelete={() => handleDeleteRating(editingRating.id)}
            onCancel={handleCloseEditRating}
          />
        )}
      </Modal>
      <Modal
        isOpen={isAdmin === true && isAddingQuote}
        title="Add quote"
        onClose={handleCloseAddQuote}
      >
        <QuoteForm onSubmit={handleAddQuote} onCancel={handleCloseAddQuote} />
      </Modal>
      <Modal
        isOpen={isAdmin === true && editingQuote !== null}
        title="Edit quote"
        onClose={handleCloseEditQuote}
      >
        {editingQuote && (
          <QuoteForm
            quote={editingQuote}
            onSubmit={(values) => handleSaveQuote(editingQuote.id, values)}
            onDelete={() => handleDeleteQuote(editingQuote.id)}
            onCancel={handleCloseEditQuote}
          />
        )}
      </Modal>
    </>
  );
}

function BookDetailPage() {
  const { id = "" } = useParams();
  //Empty when I didn't come from the list, like from a bookmark
  const location = useLocation();
  const listSearch: string = location.state?.listSearch ?? "";

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-[5%] py-10">
      <Link
        to={{ pathname: "/", search: listSearch }}
        className="self-start underline underline-offset-4"
      >
        Back to all books
      </Link>
      {/* The key resets the state for each book, so one book's data or error never shows under another */}
      <BookLoader key={id} id={id} />
    </main>
  );
}

export default BookDetailPage;
