import type {
  BookFormValues,
  BookSeries,
  NewBook,
  NewRating,
  Rating,
  RatingFormValues,
  Tag,
  TagFormValues,
} from "./types/book";

export function toBookBody(
  values: BookFormValues,
): Omit<NewBook, "rating" | "tags" | "series"> {
  return {
    title: values.title.trim(),
    author: values.author.trim(),
    genre: values.genre.trim(),
    readStatus: values.readStatus,
    emblem: values.emblem,
    synopsis: values.synopsis.trim() || null,
  };
}

//null when the name is blank. A number without a name can't happen, since the form requires the name then
export function toSeries(values: BookFormValues): BookSeries | null {
  const name = values.seriesName.trim();
  if (!name) return null;
  return values.seriesPosition
    ? { name, position: Number(values.seriesPosition) }
    : { name };
}

//The server ignores capitalization too, so "cozy" and "Cozy" are the same tag
export function addTag(tags: Tag[], { type, name }: Tag): Tag[] {
  const trimmed = name.trim();
  const isAdded = tags.some(
    (tag) =>
      tag.type === type && tag.name.toLowerCase() === trimmed.toLowerCase(),
  );
  return !trimmed || isAdded ? tags : [...tags, { type, name: trimmed }];
}

//Includes what's still typed in the boxes, so forgetting to click Add doesn't lose it
export function toTags({ tags, trope, mood }: TagFormValues): Tag[] {
  const withTrope = addTag(tags, { type: "trope", name: trope });
  return addTag(withTrope, { type: "mood", name: mood });
}

//undefined when nothing is filled in, because the server rejects an empty rating
export function toNewRating(values: RatingFormValues): NewRating | undefined {
  const review = values.review.trim();
  const liked = values.liked.trim();
  const disliked = values.disliked.trim();
  const moreLess = values.moreLess.trim();
  const hasText = review || liked || disliked || moreLess;
  if (!values.stars && !values.dateFinished && !hasText) return undefined;
  return {
    ...(values.stars && { rating: Number(values.stars) }),
    ...(values.dateFinished && { dateFinished: values.dateFinished }),
    ...(review && { bookReviewText: review }),
    ...(liked && { liked }),
    ...(disliked && { disliked }),
    ...(moreLess && { moreLess }),
  };
}

//For editing a saved rating, where an erased field has to be null to clear it
export function toRatingValues(values: RatingFormValues): Omit<Rating, "id"> {
  return {
    rating: values.stars ? Number(values.stars) : null,
    dateFinished: values.dateFinished || null,
    bookReviewText: values.review.trim() || null,
    liked: values.liked.trim() || null,
    disliked: values.disliked.trim() || null,
    moreLess: values.moreLess.trim() || null,
  };
}
