**Series**

*Date:* 2026-12-16
*Status:* In progress. Started PR 1 on 2026-12-18

## Goal

I want a series to show up as one card on the main page, with a cloth cover that makes it obvious it's a series. Clicking it takes me to a page with all the books and a rating for the whole series. From there I can click into each book for its details.

## Plan so far

Claude helped me work out the tables and the build order. I answered the open questions on 2026-12-18 and ran the plan by the architect review before starting.

### Database

A series needs its own table instead of being a tag. A tag is only a label, but a series has its own page and rating and its books have an order.

`series` has one row per series:
- `id`
- `name`, which is unique
- `rating`, which is optional and goes from 1 to 5

`books` gets two new optional columns:
- `series_id`
- `series_position`, which allows decimals for novellas like 2.5

Deleting a series keeps its books. `onDelete: SetNull` only empties `series_id`, so the delete route has to clear `series_position` in the same transaction. A check on `books` makes sure a book can't have a number without a series, so if the route forgets, the delete fails instead of leaving a stray number behind.

The book form sends `series: { name, position }` on `POST /books` and `PATCH /books/:id`, the same way it sends tags. The server matches the name to an existing series without caring about capitalization and keeps that series' spelling. Renaming a series happens on its own page since it changes every book in it. On `PATCH`, the object replaces the series and number together, so leaving out `position` clears the number. `series: null` takes the book out of its series.

A series stays when its last book leaves so its rating isn't lost. `GET /series` only lists series that still have books. It sends `{ id, name, bookCount }` so the main page can tell a one book series apart from a longer one where a filter only matched one book.

### Main page

- The series card is a stacked cloth cover that uses the color and emblem of the lowest-numbered book on the page. A filter that hides book 1 shows the next one's cover. It's labeled "Series · 3 books", or "Series · 1 matching book" when a filter matches only some of them. The stack is always three layers, however many books the series has, so a long series doesn't get crowded.
- A series with only one book in my tracker shows as a normal book card. The book's own page links to the series.
- `GET /books` sorts by author, then title, then id (#89), so the cards don't move around.
- A title search shows single books. Genres and the other filters show the series card if any of its books match, with a label like "1 matching book".
- The client does the grouping. That works while `GET /books` sends every book, but pagination (#24) could split a series across two pages.

## Build order

Each one is its own PR.

1. [x] `series` table, the new `books` columns, series on the book routes, and `GET /series`
2. [x] Series name and number on the book form, with suggestions like genre has
3. [x] Series page routes on the server: `GET /series/:id`, setting the rating, renaming, and deleting
4. [x] Series page at `/series/:id` with the books in order, my overall score, and the average of the books. The series line on a book's page links to it
5. [x] Editing on the series page: my score, renaming, and deleting
6. [x] Overall review for the series on the server: a private `review` column, sent only to me
7. [x] Overall review in the Edit series form and on the series page. It doesn't show on the book pages
8. [x] Stacked cover and grouping on the main page
9. [ ] Series option in the Type filter

I moved the series page routes out of the first PR so they ship with the page that uses them. I also split the series page in two so showing it and editing it are separate PRs.

## Decisions

- The series rating is my own score, since a series can be better or worse than its parts. The series page shows it with the average of the books next to it. It's fun to see what I thought overall next to how the books did one by one.
- A title search shows single books. If I search "Harrow" and get a card called "The Locked Tomb", it looks like the wrong result. Genres and the other filters show the series card with a label like "1 matching book".
- I want to write my thoughts on the whole series too, separate from each book's review. It only shows on the series page and stays private like book reviews.
- The average uses each book's latest rating that has stars. That way an unstarred reread, like one where I only wrote a review, doesn't erase the score I gave it before.
