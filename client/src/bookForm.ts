import type {
  BookFormValues,
  NewBook,
  NewRating,
  Rating,
  RatingFormValues,
} from "./types/book";

export function toBookBody(values: BookFormValues): Omit<NewBook, "rating"> {
  return {
    title: values.title.trim(),
    author: values.author.trim(),
    genre: values.genre.trim(),
    readStatus: values.readStatus,
    emblem: values.emblem,
    synopsis: values.synopsis.trim() || null,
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

//For editing a saved rating, where an erased field has to be null to clear it
export function toRatingValues(values: RatingFormValues): Omit<Rating, "id"> {
  return {
    rating: values.stars ? Number(values.stars) : null,
    dateFinished: values.dateFinished || null,
    bookReviewText: values.review.trim() || null,
  };
}
