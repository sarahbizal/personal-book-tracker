import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ApiError, fetchJson } from "../api";
import { useAuth } from "../components/auth/AuthContext";
import { useAdminAction } from "../components/auth/useAdminAction";
import BookDetail from "../components/books/BookDetail";
import EditBookForm from "../components/books/EditBookForm";
import EditRatingForm from "../components/books/EditRatingForm";
import Button from "../components/layout/Button";
import Modal from "../components/layout/Modal";
import type {
  Book,
  BookChanges,
  BookWithRatings,
  Rating,
  RatingChanges,
} from "../types/book";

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
  //null means the edit rating form is closed
  const [editingRating, setEditingRating] = useState<Rating | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  //Goes up after a save, which reruns the effects that load the book and genres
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
      //The response has no ratings, so the old ones stay until then
      setBook((prev) => prev && { ...prev, ...saved });
      setIsEditing(false);
      setSaveCount((prev) => prev + 1);
    } finally {
      setIsSaving(false);
    }
  });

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

  if (!book) {
    return error ? (
      <p role="alert">{error}</p>
    ) : (
      <p role="status">Loading book...</p>
    );
  }
  return (
    <>
      {isAdmin && (
        //Disabled while saving, so an earlier save can't close a newly opened form
        <Button
          variant="primary"
          opensDialog
          isDisabled={isSaving}
          onClick={handleOpenEdit}
        >
          Edit book
        </Button>
      )}
      {/* With a book already showing, only the reload after a save can fail */}
      {error && (
        <p role="alert">
          Saved, but couldn't reload the book. Refresh to see the latest.
        </p>
      )}
      <BookDetail
        book={book}
        onEditRating={isAdmin ? setEditingRating : undefined}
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
          genres={genres}
          onSubmit={handleSave}
          onCancel={handleCloseEdit}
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
            onCancel={handleCloseEditRating}
          />
        )}
      </Modal>
    </>
  );
}

function BookDetailPage() {
  const { id = "" } = useParams();

  return (
    <main>
      <Link to="/">Back to all books</Link>
      {/* The key resets the state for each book, so one book's data or error never shows under another */}
      <BookLoader key={id} id={id} />
    </main>
  );
}

export default BookDetailPage;
