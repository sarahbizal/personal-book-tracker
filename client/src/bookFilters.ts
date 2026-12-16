import { READ_STATUSES, type BookFilters } from "./types/book";

//What the main page's address holds. "" and null mean that part isn't set
export interface BookListQuery {
  title: string;
  genre: string | null;
  filters: BookFilters;
}

//A filter value the server wouldn't accept is ignored, so a bad link still shows books
export function readBookListQuery(params: URLSearchParams): BookListQuery {
  const rating = params.get("rating") ?? "";
  const finished = params.get("finished") ?? "";

  return {
    title: params.get("title")?.trim() ?? "",
    genre: params.get("genre")?.trim() || null,
    filters: {
      readStatus:
        READ_STATUSES.find((status) => status === params.get("readStatus")) ??
        null,
      rating: /^[1-5]$/.test(rating) ? Number(rating) : null,
      finished: /^(3m|6m|12m|[1-9]\d{3})$/.test(finished) ? finished : null,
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
  return params;
}
