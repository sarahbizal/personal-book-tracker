import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { ApiError, fetchJson } from "../api";
import { useAuth } from "../components/auth/AuthContext";
import { useAdminAction } from "../components/auth/useAdminAction";
import EditSeriesForm from "../components/books/EditSeriesForm";
import SeriesDetail from "../components/books/SeriesDetail";
import ErrorMessage from "../components/layout/ErrorMessage";
import Modal from "../components/layout/Modal";
import type { SeriesChanges, SeriesWithBooks } from "../types/book";

//What PATCH /series/:id sends back: the series row, without the books or average
type SavedSeries = Omit<SeriesWithBooks, "books" | "averageRating">;

interface SeriesLoaderProps {
  id: string;
  listSearch: string;
}

function SeriesLoader({ id, listSearch }: SeriesLoaderProps) {
  const { isAdmin } = useAuth();
  const adminAction = useAdminAction();
  const navigate = useNavigate();
  const [series, setSeries] = useState<SeriesWithBooks | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let ignore = false;

    const loadSeries = async () => {
      try {
        const data = await fetchJson<SeriesWithBooks>(
          `/series/${encodeURIComponent(id)}`,
        );
        if (!ignore) {
          setSeries(data);
        }
      } catch (err) {
        if (ignore) return;
        //400 is an id that can't exist, like /series/abc
        const isNotFound =
          err instanceof ApiError && (err.status === 400 || err.status === 404);
        setError(isNotFound ? "Series not found" : (err as Error).message);
      }
    };
    loadSeries();

    return () => {
      ignore = true;
    };
  }, [id]);

  const handleOpenEdit = () => {
    setIsEditing(true);
  };

  const handleCloseEdit = () => {
    setIsEditing(false);
  };

  //Errors other than 401 reach the form, which shows them, like the 409 for a name that's taken
  const handleSave = adminAction(async (changes: SeriesChanges) => {
    setIsSaving(true);
    try {
      const saved = await fetchJson<SavedSeries>(
        `/series/${encodeURIComponent(id)}`,
        { method: "PATCH", body: changes },
      );
      //The response is only the series row. The books and average don't change, so there's nothing to reload
      setSeries((prev) => prev && { ...prev, ...saved });
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  });

  const handleDelete = adminAction(async () => {
    setIsSaving(true);
    try {
      try {
        await fetchJson<SavedSeries>(`/series/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
      } catch (err) {
        //Already deleted, like in another tab
        if (!(err instanceof ApiError && err.status === 404)) throw err;
      }
      //This page is gone now, so go back to the list I came from. Replacing it means Back skips the deleted series
      navigate({ pathname: "/", search: listSearch }, { replace: true });
    } finally {
      setIsSaving(false);
    }
  });

  if (!series) {
    return error ? (
      <ErrorMessage>{error}</ErrorMessage>
    ) : (
      <p role="status">Loading series...</p>
    );
  }
  return (
    <>
      {/* Editing is disabled while saving, so an earlier save can't close a newly opened form */}
      <SeriesDetail
        series={series}
        onEditSeries={isAdmin ? handleOpenEdit : undefined}
        isEditDisabled={isSaving}
      />
      {/* Checking isAdmin closes the modal if a 401 logs me out */}
      <Modal
        isOpen={isAdmin === true && isEditing}
        title="Edit series"
        onClose={handleCloseEdit}
      >
        <EditSeriesForm
          name={series.name}
          rating={series.rating}
          review={series.review}
          onSubmit={handleSave}
          onDelete={handleDelete}
          onCancel={handleCloseEdit}
        />
      </Modal>
    </>
  );
}

function SeriesPage() {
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
      {/* The key resets the state for each series, so one series' data never shows under another */}
      <SeriesLoader key={id} id={id} listSearch={listSearch} />
    </main>
  );
}

export default SeriesPage;
