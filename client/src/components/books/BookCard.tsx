import { Link, useLocation } from "react-router";
import type { Emblem } from "../../types/book";
import ClothCover from "./ClothCover";

interface BookCardProps {
  id: number;
  title: string;
  author: string;
  genre: string;
  readStatus: string;
  emblem: Emblem | null;
}

function BookCard({
  id,
  title,
  author,
  genre,
  readStatus,
  emblem,
}: BookCardProps) {
  const { search } = useLocation();

  return (
    <Link
      to={`/books/${id}`}
      //So "Back to all books" can return to the same search and filters
      state={{ listSearch: search }}
      className="group flex flex-col gap-3"
    >
      <ClothCover id={id} title={title} author={author} emblem={emblem} />
      <div className="wrap-break-word">
        <h3 className="text-xl leading-tight font-medium group-hover:underline">
          {title}
        </h3>
        <p>{author}</p>
        <p className="text-muted text-base">
          {genre} · {readStatus}
        </p>
      </div>
    </Link>
  );
}

export default BookCard;
