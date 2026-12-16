**Series**

*Date:* 2026-12-16
*Status:* Not started. Tags and the [Type filter](type_filter.md) come first

## Goal

I want a series to show up as one card on the main page, with a cloth cover that makes it obvious it's a series. Clicking it takes me to a page with all the books and a rating for the whole series. From there I can click into each book for its details.

## Plan so far

Claude helped me work out the tables and the build order. I still have to answer the questions further down.

### Database

A series needs its own table instead of being a tag. A tag is only a label, but a series has its own page and rating and its books have an order.

`series` has one row per series:
- `id`
- `name`, which is unique
- `rating`, which is optional and goes from 1 to 5

`books` gets two new optional columns:
- `series_id`
- `series_position`, which allows decimals for novellas like 2.5

Deleting a series keeps its books. `onDelete: SetNull` only empties `series_id`, so the delete route has to clear `series_position` in the same transaction.

### Main page

- The series card is a stacked cloth cover that uses the first book's color and emblem.
- A series with only one book in my tracker shows as a normal book card. The book's own page links to the series.
- `GET /books` needs a fixed sort order so the cards don't move around.
- The client does the grouping. That works while `GET /books` sends every book, but pagination (#24) could split a series across two pages.

## Build order

Each one is its own PR.

1. [ ] `series` table, the new `books` columns, and the routes
2. [ ] Series name and number on the book form, with suggestions like genre has
3. [ ] Series page at `/series/:id` with the books in order and the overall rating
4. [ ] Stacked cover and grouping on the main page
5. [ ] Series option in the Type filter

## Questions to answer before I build it

- Is the series rating my own score or an average of the books? Claude suggested my own, since a series can be better or worse than its parts. The page could show the average next to it.
- What shows up when I search or filter? If I search "Harrow" and get a card called "The Locked Tomb", it looks like the wrong result. One idea is that a title search shows single books. Genres and filters would show the series card if any of its books match, with a label like "1 matching book".
