import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { ApiError, fetchJson } from "../api";
import SeriesDetail from "../components/books/SeriesDetail";
import ErrorMessage from "../components/layout/ErrorMessage";
import type { SeriesWithBooks } from "../types/book";

interface SeriesLoaderProps {
  id: string;
}

function SeriesLoader({ id }: SeriesLoaderProps) {
  const [series, setSeries] = useState<SeriesWithBooks | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  if (!series) {
    return error ? (
      <ErrorMessage>{error}</ErrorMessage>
    ) : (
      <p role="status">Loading series...</p>
    );
  }
  return <SeriesDetail series={series} />;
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
      <SeriesLoader key={id} id={id} />
    </main>
  );
}

export default SeriesPage;
