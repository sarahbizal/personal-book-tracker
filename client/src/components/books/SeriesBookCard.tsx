import { Link, useLocation } from "react-router";
import type { Emblem } from "../../types/book";
import ClothCover from "./ClothCover";
import Stars from "./Stars";

interface SeriesBookCardProps {
  id: number;
  title: string;
  author: string;
  readStatus: string;
  emblem: Emblem | null;
  seriesPosition: number | null;
  latestRating: number | null;
}

function SeriesBookCard({
  id,
  title,
  author,
  readStatus,
  emblem,
  seriesPosition,
  latestRating,
}: SeriesBookCardProps) {
  const { state } = useLocation();

  return (
    <Link
      to={`/books/${id}`}
      //Keeps the list search I came from, so "Back to all books" still returns to it
      state={state}
      className="group flex flex-col gap-3"
    >
      <ClothCover id={id} title={title} author={author} emblem={emblem} />
      <div className="flex flex-col gap-1 wrap-break-word">
        {seriesPosition !== null && (
          <p className="text-muted text-base">Book {seriesPosition}</p>
        )}
        <h3 className="text-xl leading-tight font-medium group-hover:underline">
          {title}
        </h3>
        <p>{author}</p>
        <p className="text-muted text-base">{readStatus}</p>
        {latestRating !== null && (
          <div className="flex flex-wrap items-center gap-x-3">
            <Stars rating={latestRating} />
            <p className="text-base">{latestRating} out of 5</p>
          </div>
        )}
      </div>
    </Link>
  );
}

export default SeriesBookCard;
