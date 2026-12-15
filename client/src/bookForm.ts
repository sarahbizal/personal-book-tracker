import type {
  BookFormValues,
  NewBook,
  NewRating,
  RatingFormValues,
} from "./types/book";

export function toBookBody(values: BookFormValues): Omit<NewBook, "rating"> {
  return {
    title: values.title.trim(),
    author: values.author.trim(),
    genre: values.genre.trim(),
    readStatus: values.readStatus,
    coverImageUrl: values.coverImageUrl.trim() || null,
  };
}

//undefined when nothing is filled in, because the server rejects an empty rating
export function toNewRating(values: RatingFormValues): NewRating | undefined {
  const review = values.review.trim();
  if (!values.stars && !values.dateFinished && !review) return undefined;
  return {
    ...(values.stars && { rating: Number(values.stars) }),
    ...(values.dateFinished && { dateFinished: values.dateFinished }),
    ...(review && { bookReviewText: review }),
  };
}
