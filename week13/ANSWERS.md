# Week 13 answers

## 1. What is the N+1 problem?
One query loads a list, then one more query runs for each row, so the number of queries grows with the data. I saw it with `LOG_QUERIES=true` by counting `prisma:query` lines: `GET /bookings` with 4 bookings sent 5 queries before the fix and 2 after. Prisma's `include` loads all the events in one second query with `IN (...)`, so it stays at 2 for any number of bookings.

## 2. `no-cache`, `no-store` and `max-age=31536000, immutable`
`no-cache` lets the browser keep a copy but makes it check with the server first (`GET /events/:id`, which answers 304 if nothing changed). `no-store` means never keep a copy, for personal data (`GET /bookings`, sent as `private, no-store`). `max-age=31536000, immutable` means reuse the copy for a year without asking (`/uploads/<name>`, because a new picture gets a new name).

## 3. Why not index every column?
Each index takes disk space and memory, and every insert, update and delete must also update it, so writes get slower. The planner also ignores indexes that do not help, such as on a column with few distinct values when most rows match. Add indexes for the queries the app really runs, and check them with `EXPLAIN ANALYZE`.

## 4. Two accessibility problems no automated tool can find
A tool can see that a picture has `alt` text but not whether the text is right or useful. It also cannot judge whether the keyboard order and focus movement make sense, for example whether focus goes somewhere helpful after an action. Unclear link text or error messages are other examples: they exist, but a person may not understand them.

## 5. Why must a single-page app move the focus itself?
On a normal website each link loads a new document, so the browser resets the focus and a screen reader announces the new title. A single-page app only replaces part of the DOM, so the focus stays on an element that may be gone and nothing is announced. The code must focus the new heading and update `document.title`.
