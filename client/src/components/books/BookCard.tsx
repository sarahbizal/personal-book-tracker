import { Link } from "react-router";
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
  return (
    <Link to={`/books/${id}`} className="group flex flex-col gap-3">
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
