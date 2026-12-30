# Week 13 extra: my numbers

Fill in "Before" in Part A, and "After" in Part E.

| What | How | Before | After |
| --- | --- | --- | --- |
| SQL queries for one `GET /books` | `X-Query-Count` header (DevTools, Network, Headers) | 14 |2 |
| Q1 time, plan | `npm run explain` in `api/` | 5.08 ms, SCAN books |0.21 ms, SEARCH books USING COVERING INDEX books_genre_title |
| Q2 time, plan | `npm run explain` | 3.94 ms, SCAN books + USE TEMP B-TREE FOR ORDER BY |0.04 ms, SCAN books USING COVERING INDEX books_title |
| Q3 time, plan | `npm run explain` | 4.57 ms, SCAN books + USE TEMP B-TREE FOR ORDER BY |0.02 ms, SEARCH books USING COVERING INDEX books_genre_title |
| Q4 time, plan | `npm run explain` | 5.59 ms, SCAN books|3.24 ms, SCAN books USING COVERING INDEX books_title |
| Bytes of `GET /books?pageSize=50` | `curl` with `Accept-Encoding: gzip` (handout, Part A) | 7861 | 1352 |
| First download: `index-….js` | `npm run build` in `web/` (size and gzip size) | 349.30 kB, gzip 60.14 kB| |
| List page: Performance / Accessibility / Best practices / SEO | Lighthouse, Desktop | 100 / 80 / 100 / 83 | |
| List page: LCP / CLS | Lighthouse, Desktop | 0.7 s / 0.001 | |
| Book page (`/books/1`): the 4 scores | Lighthouse, Desktop | 100 / 90 / 100 / 92 | |

Problems Lighthouse showed on the list page (Part A):

1.Images have no alt attribute (fixed in D2)
2. The genre select has no label (D4)
3. Text contrast is too low (D7a)
4. `<html>` has no lang attribute (D1)
5. Heading levels skip from h1 to h4 (D5)
6. No meta description (D1)

Problems that only the keyboard test showed (Part E):

1.
2.
