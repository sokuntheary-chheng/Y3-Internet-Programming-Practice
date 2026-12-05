# Security audit

Table format from the handout: problem, where, attack, fix, test.

## 1. The Campus Events starter (the lab)

| Problem | Where | Attack | Fix | Test |
|---------|-------|--------|-----|------|
| SQL injection (A03) | `events.service.ts` `findAll`, `$queryRawUnsafe` with the search in a template string | `?search=' OR '1'='1` returns all 6 events; `x'); DROP TABLE "Event"; --` reaches the database | Prisma `findMany` with `contains` + `mode: 'insensitive'` (bound parameters) | `A03 Injection` (4 e2e tests) |
| Stored XSS (A03) | `web/src/pages/EventDetailPage.vue`, `v-html="event.description"` | Description `<img src=x onerror=...>` runs for every visitor | `{{ event.description }}` and CSS `white-space: pre-line` | `web/tests/xss.test.ts` |
| Mass assignment of `role` (A01) | `register.dto.ts` declared an optional `role` | Register with `"role":"ORGANISER"`, then create events | Removed `role` from the DTO and the service; `forbidNonWhitelisted` now answers 400 | `mass assignment` e2e |
| IDOR on bookings (A01) | `bookings.service.ts` `findOne` ignored the user | `GET /bookings/1` as another user returned Dara's booking | `findOne` uses the same `findOwned` check as `remove` (404 / 403) | `IDOR` e2e |
| Password hash returned (A02) | `auth.service.ts` `me()` returned the whole `User` | `GET /auth/me` contained `passwordHash` | `me()` returns `toPublicUser(user)` | `no response contains a password hash` e2e |
| Guessable JWT secret (A02) | `jwt-options.ts`, `?? 'secret'` | Without `.env` anyone can forge a token | Throw at start-up if `JWT_SECRET` is missing or shorter than 32 characters | `jwt-options.spec.ts` (3 unit tests) |
| Stack traces to the client (A05) | `all-exceptions.filter.ts` | `?search=%27` returned the SQL error, the stack and local file paths | Deleted the filter and its use in `setup.ts` | `unexpected error returns a plain 500` e2e |
| Missing security headers (A05) | `setup.ts` | `X-Powered-By: Express`, no CSP, no nosniff, no frame protection | `app.use(helmet())` | `sends security headers` e2e |
| CORS open to every origin (A05) | `setup.ts`, `origin: true, credentials: true` | `Origin: https://evil.example` was echoed back with credentials allowed | `origin: process.env.WEB_ORIGIN` (default `http://localhost:5173`), no credentials | `CORS` e2e |
| No rate limit on login (A07) | `auth.controller.ts` | 20 wrong passwords in a row, all answered 401 | `@nestjs/throttler`: 5 requests a minute on `login` and `register` only | `6th login attempt gets 429` e2e, `reading events is not rate limited` |

## 2. My own project: Puong family-tree API (`week06/api`)

Checked with the handout's list.

| Check | Result | Where | Attack tried / how I checked | Fix | Test |
|-------|--------|-------|------------------------------|-----|------|
| `$queryRawUnsafe` / `$executeRawUnsafe` with user input | **OK** | whole `src/` (only the generated Prisma client mentions them) | `grep -rn "Unsafe\|queryRaw\|executeRaw" src` | none needed, all queries use the Prisma client | grep |
| Can a client choose its own role, owner id or other private field? | **OK** | `CreateTreeDto`, `RegisterDto`, person/memory/relationship DTOs | None has `role`, `ownerId`, `id` or `treeId`; `ValidationPipe` uses `whitelist` + `forbidNonWhitelisted`. `role` exists only on `AddMemberDto` / `MemberRoleDto`, and those routes need the OWNER role of the tree. | none needed | read the DTOs |
| Can user A read or change user B's data by changing an id? | **OK** | `auth/access.ts` (`requireMembership`, `requireRole`) | Every service method that takes an id (tree, person, membership, memory, relationship) calls a `require*` helper first: 404 if missing, 403 if not a member or the role is too low | none needed | read all 5 services |
| Does a response contain a password hash? | **OK** | `auth.service.ts` | `register` and `me` use `select: publicUser`; every `include: { user: ... }` selects only `id, name, email` | none needed | grep `include:` |
| `v-html` with data users wrote | **Not checkable here** | the Puong web app is not in this repository | `week06/api` has no front end | when the Puong Vue app is in the repo: `grep -rn "v-html" src` and replace it with `{{ }}` | |
| Secrets in code or Git history | **OK** | `.env` is in `.gitignore`; `.env.example` only has a dev placeholder | `git log -p --all | grep -i secret` found only `JWT_SECRET=change-me...` and the test secret in the Campus Events project | none needed | git log |
| **Helmet** | **Problem found** | `src/main.ts` | No security headers, `X-Powered-By: Express` | `npm i helmet`, `app.use(helmet())` | `tsc` compiles; headers verified in Campus Events |
| **Rate limit on login** | **Problem found** | `auth.controller.ts` | Unlimited password guesses | `@nestjs/throttler`, 5 a minute on `auth/login` and `auth/register` | same pattern as Campus Events (e2e test there) |
| CORS for the front end only | **OK** | `main.ts` | `origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173'` | none needed | read |
| No stack traces in responses | **OK** | `main.ts` | No custom exception filter, so NestJS sends a plain 500 | none needed | read |
| Token never expires | **Problem found, not fixed** | `auth.service.ts` keeps tokens in a `Map` | A stolen token works until the server restarts. They are random opaque strings, not JWTs. | To do for M3: sign JWTs with `expiresIn: '1h'` as in Campus Events (needs the secret check from above) | |
| `npm audit` | see section 3 | | | | |

The Puong API has no test files (`vitest` finds none), so after the changes I could only check that it compiles (`npx tsc --noEmit`). **Before the M3 demo:** start it, send 6 wrong logins and check for a 429, and check the headers once.

## 3. `npm audit`

| Folder | Total | Critical | High | Moderate | Low | Production only |
|--------|-------|----------|------|----------|-----|-----------------|
| `week09/api` | 21 | 1 | 10 | 8 | 2 | 11 (1 critical, 8 high) |
| `week09/web` | 8 | 0 | 1 | 7 | 0 | **0** |
| `week06/api` (Puong) | 11 | 1 | 7 | 1 | 2 | 4 (1 critical, 3 high) |

How I read it:

- In `web/` nothing affects the shipped app: all 8 are in dev tools (vitest, vite). The one high one is `undici`, used by the test tooling.
- The critical one in both APIs is `cross-spawn`, pulled in by the Nest/Prisma command-line tools. It matters when someone runs those tools on untrusted input, not when the server answers requests. The high ones in `@nestjs/platform-express` (`body-parser`, `multer`) are the ones to update first, because they are in the request path.
- I did **not** run `npm audit fix --force`: it makes breaking major upgrades and could break the tests that now pass. Plan: run `npm audit fix` (no `--force`) and rerun all tests, and update `@nestjs/platform-express` and `prisma` one at a time.
