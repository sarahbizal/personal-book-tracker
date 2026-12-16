import {
  READ_STATUSES,
  TAG_TYPES,
  type BookFilters,
  type Tag,
} from "./types/book";

//What the main page's address holds. "" and null mean that part isn't set
export interface BookListQuery {
  title: string;
  genre: string | null;
  filters: BookFilters;
}

//How a tag is written in the address, like "season:fall"
export function toTagValue({ type, name }: Tag) {
  return `${type}:${name}`;
}

//Only the first colon splits it, so a name can have one too. null if it's not a tag the server would accept
export function toTag(value: string): Tag | null {
  const type = TAG_TYPES.find((tagType) => value.startsWith(`${tagType}:`));
  const name = value.slice(value.indexOf(":") + 1).trim();
  return type && name && name.length <= 50 ? { type, name } : null;
}

//A filter value the server wouldn't accept is ignored, so a bad link still shows books
export function readBookListQuery(params: URLSearchParams): BookListQuery {
  const rating = params.get("rating") ?? "";
  const finished = params.get("finished") ?? "";
  const tag = toTag(params.get("tag") ?? "");

  return {
    title: params.get("title")?.trim() ?? "",
    genre: params.get("genre")?.trim() || null,
    filters: {
      readStatus:
        READ_STATUSES.find((status) => status === params.get("readStatus")) ??
        null,
      rating: /^[1-5]$/.test(rating) ? Number(rating) : null,
      finished: /^(3m|6m|12m|[1-9]\d{3})$/.test(finished) ? finished : null,
      tag: tag && toTagValue(tag),
    },
  };
}

//GET /books uses the same names, so this works for the address and the request
export function toSearchParams({ title, genre, filters }: BookListQuery) {
  const params = new URLSearchParams();
  if (title) params.set("title", title);
  if (genre) params.set("genre", genre);
  if (filters.readStatus) params.set("readStatus", filters.readStatus);
  if (filters.rating) params.set("rating", String(filters.rating));
  if (filters.finished) params.set("finished", filters.finished);
  if (filters.tag) params.set("tag", filters.tag);
  return params;
}
