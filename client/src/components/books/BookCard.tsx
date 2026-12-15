import { Link } from "react-router";
import placeholderCover from "../../assets/placeholder-cover.jpg";

interface BookCardProps {
  id: number;
  title: string;
  author: string;
  genre: string;
  readStatus: string;
  coverImageUrl: string | null;
}

function BookCard({
  id,
  title,
  author,
  genre,
  readStatus,
  coverImageUrl,
}: BookCardProps) {
  return (
    <Link to={`/books/${id}`}>
      {/* Empty alt because the title is right below, and the link would read it twice */}
      <img
        src={coverImageUrl ?? placeholderCover}
        alt=""
        style={{ width: "150px", height: "auto" }}
      />
      <h3>{title}</h3>
      <p>{author}</p>
      <p>{genre}</p>
      <p>{readStatus}</p>
    </Link>
  );
}

export default BookCard;
