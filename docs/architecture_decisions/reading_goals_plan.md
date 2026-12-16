**Reading Goals Plan**

*Date:* 2026-12-15
*Status:* Not started. I want to deploy first (#23)
*Planned against:* commit `2411b2b`

## Goal

I want a page for each year's reading goal. It shows how many books I want to read, which ones I'm planning on, and roughly which month I'll read them in. I wrote a rough draft for 2027 and planned around that. Claude helped me work out the tables and the build order.

## Decisions

- **Each year has one number to hit.** For 2027 it's at least 10 books.
- **Progress is counted from `dateFinished` and never saved.** If I fix a date or delete a rating, the count fixes itself.
- **Rereads count once.** If I finish the same book twice in a year, it's still one book.
- **No finish date means it doesn't count.** The app can't tell which year it belongs to.
- **Any book I finish that year counts.** It doesn't have to be on my list.
- **There's one page with the year in the address**, like `/goals/2027`. `/goals` opens the current year, so I don't have to build a new page every January.
- **The header gets a hamburger menu with one "Reading goals" link.** The year picker goes on the goals page so the menu doesn't grow every year.
- **I can see the month schedule and change it.** I think it'll be fun to look at, and my plans will definitely move around.
- **Planned books are real books in my tracker.** They can link to their own page and check themselves off when I finish them. I'll be pulling from my want to read list anyway, so a missing book just has to be added there first.
- **Deleting a book from the tracker doesn't take it off my plan.** The plan keeps the title and author.
- **Viewers can see my plan but not my notes.**
- **Nothing happens to books I don't get to.** They stay on that year's plan. I'll probably try again another year, which is what the Finish group is for.
- **A planned book I finish that year gets a little badge with the year.** It's worked out from the finish date like the progress is.
- **A year without a goal says it's not set yet** and has an edit button for when I'm ready.

## My 2027 draft

Read at least 10 books.

| Book | Author | Group | Month |
|---|---|---|---|
| Crystal Singer | Anne McCaffrey | Finish | January |
| The Origin of Capitalism | Ellen Wood | Finish | January |
| Socialism Past and Present | Michael Harrington | Finish | February |
| The Everlasting | Alix E. Harrow | New | February |
| The Forgotten Beasts of Eld | Patricia McKillip | New | March |
| Utopia | Thomas More | New | April |
| Harrow | Tamsyn Muir | Finish | May and June |
| Alphabet of Thorn | Patricia McKillip | New | July |
| The Tower at Stony Wood | Patricia McKillip | New | August |
| A Beast Slinks Towards Beijing | Alice Evelyn Yang | New | October |
| The White People | Arthur Machen | If I can | None (winter read) |
| The Long Way to a Small, Angry Planet | Becky Chambers | If I can | None |
| Kallocain | Karin Boye | If I can | None |

September, November, and December are open. Finish and New add up to exactly 10, so the "If I can" books are extra.

## How it works

### Database

`reading_goals` has one row per year:
- `id`
- `year`, which is unique
- `target`, which has to be at least 1

`planned_books` has one row for each book on a year's list:
- `id`
- `goal_id` and `book_id`. Together they're unique, so a book can't be on the same year twice. `book_id` goes empty if I delete the book
- `deleted_title` and `deleted_author`, which are empty unless the book was deleted
- `section`, which is "finish", "new", or "if i can"
- `start_month` and `end_month`, from 1 to 12. Both are filled in or both are empty, and the end can't come before the start
- `note`, which is optional

Harrow is why there are two month columns. I'm giving it May and June, and with a start and an end it's still one row and one book. A book for a single month has the same start and end.

Ratings get deleted along with their book, but planned books need `onDelete: SetNull` so the row stays. The delete route copies the title and author into the plan first, in the same transaction. Copying them at that point means I don't have two versions of a title to keep matched up while the book still exists. A check in the database makes sure every row has either a book or a saved title.

### Server

- `GET /goals/:year` sends the target, the progress, and the planned books with whether each one is done. A planned book is done when it has a finish date in that year.
- There are routes to set the target and to add, change, and remove a planned book.
- Only I can change anything. The write routes go after `requireAdmin` like the others, so that's already handled.
- `note` is set to `null` for viewers on the server, the same way `bookReviewText` is. The response needs `Cache-Control: private, no-store` too.

### Client

- The menu is its own component. `Header` needs `onSearch` right now, and that only makes sense on a page with a book list.
- The goals page shows the target and progress first, then the three groups, then the months.
- A month with nothing planned still shows up, and so does a book with no month.
- A deleted book shows its saved title without a link.
- The edit buttons use `useAdminAction`, so a viewer who clicks one gets the usual toast.
- The fetch needs `isAdmin` in its effect dependencies since the notes depend on who's asking.

## Build order

Each one is its own PR.

1. [ ] `reading_goals` table and its routes
2. [ ] Header menu
3. [ ] Goals page with the target, progress, and year picker
4. [ ] `planned_books` table and its routes, then the three groups on the page
5. [ ] Month schedule that I can edit
6. [ ] Badge for planned books I finished

The page is usable after step 3 and the rest adds to it.

## Questions to answer before I build it

- If I delete a book I already finished, its finish date goes with it. It would stay on the plan but lose its checkmark, and that year's count would drop by one. Am I okay with that, or should the plan save the finish date too?
- Where does the badge go? The goals page and the book's own page are the easy spots. Putting it on the covers in the main list means `GET /books` has to send more.

## Later

- Metrics on the goals page. Most of them can come from finish dates. Anything about how long a book took me needs a start date first (#29).
- If friends get accounts, the unique rule on `reading_goals` changes from the year to the user and the year.
