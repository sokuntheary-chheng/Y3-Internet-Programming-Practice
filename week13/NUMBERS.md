# Week 13: before and after

Measured on 28 December 2026: production build (`vite preview`), Lighthouse desktop preset (headless Chrome), 50,006 events.

## Lighthouse

| Page | | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | before | 100 | 84 | 96 | 75 | 0.6 s | 0.024 |
| `/` | after | 100 | 100 | 100 | 100 | 0.7 s | 0 |
| `/events/2` | before | 100 | 95 | 96 | 83 | 0.6 s | 0 |
| `/events/2` | after | 100 | 100 | 100 | 100 | 0.7 s | 0 |

LCP differs by 0.1 s between single runs; this is not evidence of a real change.
The Git Workshop is not on the first page of 50,006 events, so a picture was also uploaded to the first listed event.

## Bundle and responses

| | Before | After |
| --- | --- | --- |
| Main `index-*.js` (gzip) | 162.22 kB (58.14 kB) | 89.00 kB (31.48 kB) |
| All JavaScript transferred to open `/` | 57.9 kB | 58.9 kB |
| `GET /events?pageSize=10`, client accepts gzip | 2,696 bytes, no `Content-Encoding` | 477 bytes, gzip |
| Queries for `GET /bookings` (4 bookings) | 5 (1 + N) | 2 (constant) |
| `Cache-Control` on public events | none | `no-cache` (ETag gives 304) |

The main file is much smaller, but Vite moved shared code into other files that the first page also needs, so the first download did not shrink. The other pages' code now loads only when visited.

## Queries (`EXPLAIN ANALYZE`)

| Query | Before | After |
| --- | --- | --- |
| count where `category = 'sport'` | Seq Scan, 49,005 rows removed, 5.1 ms | Index Only Scan, 0.27 ms |
| order by `title, id` limit 10 | Seq Scan + sort, 12.0 ms | Index Scan, 0.21 ms |
| count where `organiserId = 2` | Seq Scan, 49,506 rows removed, 9.6 ms | Index Only Scan, 0.67 ms |
| `title ILIKE '%lab%'` | Seq Scan, 50,006 rows removed, 26.6 ms | Seq Scan, 50,006 rows removed, 21.1 ms |

The `ILIKE` query does not improve: a B-tree index is sorted by the start of the text, and `%lab%` has no fixed start. It would need a trigram (`pg_trgm`) GIN index.

## Problems found in the Vue app

| | Problem | Found by | Fix |
| --- | --- | --- | --- |
| W1 | Card pictures had no `alt`, size or lazy loading | Lighthouse, axe test | `alt=""` (decorative), `width`/`height`, `loading="lazy"` |
| W2 | Heading level jumped from `h1` to `h4` | Lighthouse, axe test | Card titles are `h2` |
| W3 | Notification close button had no name | axe test | `aria-label="Dismiss notification"` |
| W4 | No language, description, favicon or `robots.txt`; 404 in console | Lighthouse, test | Added all four |
| W5 | Low contrast grey and coloured text; full cards faded with `opacity` | Lighthouse, code reading | Darker colours; border instead of opacity |
| W6 | Every page was in the first bundle | build output, test | Lazy routes |
| W7 | No skip link; focus and tab title did not follow navigation | test | Skip link; focus the `h1` and set the title per page |
| W8 | Form errors not linked to their fields | test | `aria-invalid`, `aria-describedby`, focus the first wrong field |
