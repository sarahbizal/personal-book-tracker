**Request Caching Plan**

*Date:* 2026-12-29
*Status:* Not started. It should come before the reading goals page so that page is built on it
*Planned against:* commit `e73a634`

## Goal

I want the client to stop asking the server for the same things over and over. I hit the "Too many requests" error while adding synopses to a bunch of books. The global limit was 300 requests per 15 minutes and I raised it to 1,000, so I'm not blocked anymore. The real problem is that one book edit takes about 15 requests and every page loads its lists from scratch. I'll be using the tracker a lot more once the reading goals page is in, so I want to fix this before it grows. Claude reviewed the plan with me.

## Where the requests come from

| What I do | Requests |
|---|---|
| Open the main page: `/books`, `/series`, `/genres`, `/finished-years`, `/tags` | 5 |
| Open a book and click Edit: `/books/:id`, `/genres`, `/tags`, `/series` | 4 |
| Save | 1 |
| Go back to the main page | 5 |

That's around 15 for one edit. In dev it's closer to 30 because `StrictMode` runs each effect twice. That's StrictMode checking that my effects clean up after themselves, so I'm keeping it.

The lists barely change, but they live in `useState` inside `BooksMainPage` and `BookDetailPage`. Leaving a page throws that state away, and coming back loads it all again.

## Decisions

- **I'm using TanStack Query.** It keeps server data in a cache that outlives any one page. It's also what I'd most likely see at a job for this. The other option was writing my own provider like `AuthProvider`, but then I'd be building caching and cache clearing by hand, and the books list has a different copy for every filter.
- **Every list gets a key.** `["tags"]`, `["genres"]`, `["series"]`, `["finished-years"]`, and `["books", query]` for the main list. A book is `["books", id]` and a series is `["series", id]`.
- **Saves say what's out of date.** This is the tricky part of caching. Right now every page load is fresh, so nothing can be stale. Once lists are cached, saving a book with a new genre would leave the old genre list in the dropdown. Each save calls `queryClient.invalidateQueries` for what it changed. That takes over the job `reloadCount` does today.
- **Logging in or out clears the cache.** Some answers change depending on who's asking. Viewers get `bookReviewText` as `null`, and the goal notes will work the same way. Without clearing it, I could log in and still see the viewer copy.
- **`fetchJson` stays the one place requests go through.** TanStack Query only calls it. It doesn't replace it.
- **I'm not combining endpoints.** One `/filters` call for genres, tags, and years would save a couple of requests, but it ties unrelated things together. The cache does more for less.

## What each save invalidates

| Save | Invalidates |
|---|---|
| Add, edit, or delete a book | `["books"]`, `["genres"]`, `["tags"]`, `["series"]`, `["finished-years"]` |
| Edit or delete a rating | `["books"]`, `["finished-years"]` |
| Edit a series | `["series"]`, `["books"]` |
| Log in or log out | everything |

`["books"]` covers the main list and each single book because keys match by their start.

## How it works

### Client

- A `QueryClientProvider` goes in `main.tsx` around the app.
- Each list gets its own hook like `useTags`, so the pages don't each write their own `useQuery`.
- `staleTime` is how long a cached copy counts as fresh. It can be long for the lists (about 5 minutes) since only I change them and my saves clear them. The books list should be shorter.
- Going back to the main page shows the cached list right away and refreshes it in the background. That's the default.
- What the `ignore` flags do now is built into TanStack Query. A slow, out-of-date answer won't replace a newer one.
- Errors still only block what they should. A failed `/series` still shows the books as single cards, and failed tags still leave the rest of the page working.

### Stories and tests

- `.storybook/preview.tsx` gets a decorator that wraps every story in a fresh `QueryClient` with `retry: false`. That way stories don't share a cache and a failing request doesn't retry slowly.
- That goes in with the first PR so the later ones don't each have to fix it.

## Build order

Each one is its own PR.

1. [ ] Add TanStack Query, the provider, the Storybook decorator, and clearing the cache on login and logout. Move `useTags` over to try it out (#104)
2. [ ] Move genres, series, finished years, and the books list on the main page over (#105)
3. [ ] Move the book page and series page over, and replace `reloadCount` with invalidating after each save (#106)
4. [ ] Build the reading goals page on it from the start. `GET /goals/:year` gets invalidated when a book's finish date changes, since that's where progress comes from

Steps 1 to 3 are #104, #105, and #106. Step 4 is part of the reading goals plan.

## Questions to answer before I build it

- How fresh should the books list be? The lists can sit for 5 minutes, but I haven't decided on the books.
- Is a list that changes a second after it shows up going to bother me? If it does, I can turn off the background refresh for the main page.

## Later

- If friends get accounts, the cache has to be cleared when they switch accounts too. Clearing on login and logout should already cover that.
