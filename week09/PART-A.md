# Week 9, Part A: prove it first

Every attack was sent against the **starter** (`before`), then again after the fix (`after`).
The requests are the ones in the handout, sent with `curl` against `http://localhost:3000`.
The test database was freshly seeded (3 users, 6 events).

| # | Attack | Before (starter) | After (fixed) | OWASP |
|---|--------|------------------|---------------|-------|
| 1 | `GET /events?search=' OR '1'='1` | **200, 6 events** (every event, the filter is gone) | 200, `[]` (0 events) | A03 |
| 1b | `search=x'); DROP TABLE "Event"; --` | **500**, body shows Prisma's raw SQL error, the Postgres message (`cannot drop table "Event" because other objects depend on it`) and a stack trace with the server's file paths (`D:\...\node_modules\@prisma\client\...`). The DROP only failed because other tables depend on `Event`. | 200, `[]`, tables intact | A03 + A05 |
| 2 | `POST /auth/register` with `"role":"ORGANISER"`, log in, `POST /events` | **201**, the new account has `"role":"ORGANISER"` and created an event (`organiserId: 4`) | **400** `property role should not exist` | A01 |
| 3 | Dara books 2 seats (booking id 1), then `club@example.edu` sends `GET /bookings/1` | **200**, returns Dara's booking (`userId: 3`) | **403** `This is not your booking` | A01 |
| 4 | `GET /auth/me` with a valid token | **200**, body contains `"passwordHash":"$argon2id$v=19$m=65536,p=4,t=3$..."` | 200, only `id, email, name, role, createdAt` | A02 |
| 5 | Organiser sets a description to `Hello <img src=x onerror="alert(document.cookie)">`, open the event page | The page used `v-html`, so the `<img>` was inserted as real HTML and `onerror` ran (stored XSS). Shown by the failing test `web/tests/xss.test.ts`. | The page uses `{{ event.description }}`: the tag is shown as text and nothing runs. Test passes. | A03 |
| 6 | Look at the headers of `GET /events` | `X-Powered-By: Express` (tells the attacker the framework). **Missing:** `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, `Referrer-Policy`... | `X-Powered-By` is gone. Helmet adds CSP (`default-src 'self'`), `nosniff`, `X-Frame-Options: SAMEORIGIN`, HSTS, and more. | A05 |
| 7 | `GET /events` with `Origin: https://evil.example` | `Access-Control-Allow-Origin: https://evil.example` **and** `Access-Control-Allow-Credentials: true` (any site could read the responses) | `Access-Control-Allow-Origin: http://localhost:5173` (our front end only). The evil origin gets no permission. | A05 |
| 8 | 20 wrong logins for Dara in a row | `401` x 20. **Nothing stops the guessing.** | `401 401 429 429 429 ...` (the limit is 5 a minute per IP; the first 3 requests of the run were used up by the earlier steps of the script) | A07 |
| 9 | Read `src/auth/jwt-options.ts` | `secret: env.JWT_SECRET ?? 'secret'`: if `.env` is missing the app starts with the secret `secret`. Anyone can then sign a token for any user, with any role. | The app refuses to start without `JWT_SECRET`, and refuses one shorter than 32 characters. | A02 |
| 10 | Read `src/setup.ts` and `all-exceptions.filter.ts` | A custom filter sends `err.message` and `err.stack` to the client on every unexpected error (see 1b). | The filter is deleted. NestJS answers `500 {"statusCode":500,"message":"Internal server error"}`. | A05 |

## Test results

| Suite | Before | After |
|-------|--------|-------|
| `npm test` in `api/` | 2 failed, 1 passed | 3 passed |
| `npm run test:e2e` in `api/` | 11 failed, 20 passed | 31 passed |
| `npm test` in `web/` | 1 failed | 42 passed |

## Note on the setup

The handout starts PostgreSQL on port 5432. On my machine another PostgreSQL already used that port, and `localhost` resolved to IPv6 while Docker listens on IPv4. I changed the port to **5433** and the host to `127.0.0.1` in `docker-compose.yml`, `.env.example` and `.env.test`. Nothing else about the database changed.
