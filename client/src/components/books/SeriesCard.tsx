import { Link, useLocation } from "react-router";
import type { Emblem } from "../../types/book";
import ClothCover from "./ClothCover";
import { getClothCover } from "./clothCovers";

interface SeriesCardProps {
  id: number;
  name: string;
  author: string;
  coverBookId: number;
  emblem: Emblem | null;
  matchingCount: number;
  bookCount: number;
}

function SeriesCard({
  id,
  name,
  author,
  coverBookId,
  emblem,
  matchingCount,
  bookCount,
}: SeriesCardProps) {
  const { search } = useLocation();
  const { color } = getClothCover(coverBookId);
  const books = matchingCount === 1 ? "book" : "books";
  //>= because right after adding a book, the books can reload before the series total does
  const countLabel =
    matchingCount >= bookCount
      ? `${matchingCount} ${books}`
      : `${matchingCount} matching ${books}`;

  return (
    <Link
      to={`/series/${id}`}
      //So "Back to all books" can return to the same search and filters
      state={{ listSearch: search }}
      className="group flex flex-col gap-3"
    >
      {/* 92% wide with a 12% top margin comes out the same height as a book's cover, so the row lines up. Always three layers, however many books */}
      <div aria-hidden="true" className="relative mt-[12%] w-[92%]">
        <div
          className="absolute inset-0 translate-x-[8%] -translate-y-[5.33%] shadow-md shadow-black/40 brightness-60"
          style={{ backgroundColor: color }}
        />
        <div
          className="absolute inset-0 translate-x-[4%] -translate-y-[2.67%] shadow-md shadow-black/40 brightness-80"
          style={{ backgroundColor: color }}
        />
        <div className="relative">
          <ClothCover
            id={coverBookId}
            title={name}
            author={author}
            emblem={emblem}
          />
        </div>
      </div>
      <div className="wrap-break-word">
        <h3 className="text-xl leading-tight font-medium group-hover:underline">
          {name}
        </h3>
        <p>{author}</p>
        <p className="text-muted text-base">Series · {countLabel}</p>
      </div>
    </Link>
  );
}

export default SeriesCard;
