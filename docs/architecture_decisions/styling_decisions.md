**Styling Decisions**

*Date:* 2026-12-15
*Covers:* PRs #69 to #80

## The look

I wanted whimsical fantasy mixed with a little bit of medieval, inspired by the movie *Ever After* and the cover of *In the Forests of Serre*. I tried three directions as mockups and picked "Forest at dusk", which is dark green with gold and ember red. The main rule is that it can't get too busy. Every decoration should be there for a reason.

- Headings use Pinyon Script and everything else uses Alegreya, so the fancy font never gets in the way of reading.
- The theme colors and base styles live in `client/src/index.css`. The fonts come from npm packages, so the app doesn't load them from another site.

## Covers

- **Every book gets a cloth cover drawn by the app.** I like them better than real cover images. They match the site, they're easier to maintain, and I don't have to worry about copyright. That's why I removed `coverImageUrl` from the client, the server, and the database.
- **The color comes from the book's id.** Almost all of my books are fantasy, so going by genre would have made them look the same.
- **I choose the emblem.** At first that came from the id too, but then Gideon the Ninth got a Cinderella slipper. Now I can pick one of 12 when I add or edit a book.
- **"Surprise me" is saved as `null`.** The cover then picks from the original seven emblems by id. Adding the five newer ones to that list would change the covers I already have.
- **The emblem names are checked in the Zod schema and not in the database.** A new drawing doesn't need a migration that way.

To add an emblem, put its name in the list in `server/src/app.ts` and in `EMBLEMS` in `client/src/types/book.ts`, then add the drawing to `clothCovers.ts`. The names have to match. Leave `AUTOMATIC_EMBLEMS` alone.

## The firebird

- The feathers in the header mean the firebird just took off into the sky and you just missed it.
- On a book's page, a feather shows up next to "Ratings" only if I've given that book 5 stars at least once. It's like a mystical reward! A lower rating on a reread doesn't take it away.

## Forms

- **Adding a rating has its own button.** It used to be hidden inside "Edit book", and I couldn't tell how to add a reread. The button says "Add reread", or "Add rating" if the book doesn't have one yet.
- **Saving a new rating marks the book as read.** I can finish a book and rate it in one step.
- **A rating can be just a date.** Sometimes I've finished a book and don't have an opinion yet. It's possible to save one by accident, and #67 will let me delete it.

## Later

- Phone adjustments. I mostly use the app on my laptop, so I've only made sure things fit. The header title still gets clipped a little on a very small phone with large text.
