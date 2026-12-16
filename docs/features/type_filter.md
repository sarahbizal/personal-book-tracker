**Type Filter**

*Date:* 2026-12-16
*Status:* Built. Goal year and series get added later

## Goal

I want another filter next to read status, stars, and finished. It's called Type and it lets me narrow my books down by things like season, trope, mood, or author identity.

## Plan so far

- **It's one dropdown with grouped options.** It starts with Season, Trope, Mood, and Author identity, which all come from tags.
- **I can only pick one option at a time.** That means no "summer books in a series" for now.
- **The server gets a separate param for each kind of option**, like `?tag=` and later `?series=` and `?goalYear=`. A book can be in a series and be a summer read, so these are really different questions. Keeping them apart means I can split up the dropdown later without changing the server.

## Build order

Each one is its own PR.

1. [x] Keep my filters in the URL (#66), so I don't build this filter and then have to redo it
2. [x] `GET /books?tag=` on the server
3. [x] Type dropdown with the Season, Trope, Mood, and Author identity groups

## Later

- **Goal year.** This needs the `planned_books` table from my [reading goals plan](../architecture_decisions/reading_goals_plan.md).
- **Series.** This gets added at the end of the [series feature](series.md).
