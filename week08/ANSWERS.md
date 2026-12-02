# Week 8: Explain it

## 1. One request that returns 401 and one that returns 403

`POST /events` with no `Authorization` header returns **401**. A student token (Dara) sending the same `POST /events` returns **403**. 401 means "I do not know who you are" (no token, or a bad or expired one), so logging in can fix it. 403 means "I know who you are, but you are not allowed to do this" (wrong role, or someone else's event or booking), and logging in again will not help.

## 2. Why a leaked passwordHash does not let the attacker log in as Dara

`passwordHash` is the output of argon2, a one-way function, so the attacker cannot get `student-pass` back from it. The login route needs the plain password, and the attacker can only guess it, and argon2 is deliberately slow and memory-hungry, which makes each guess expensive. It also adds a random salt, so two users with the same password get different hashes. With unsalted SHA-256, hashing is very fast and the same password always gives the same hash. The attacker could then try billions of guesses per second, use precomputed rainbow tables, and see at once which users share a password.

## 3. A student edits the JWT payload to `"role": "ORGANISER"`

The `await this.jwt.verifyAsync<JwtPayload>(token)` line in `JwtAuthGuard` refuses it with a 401. The token's signature was computed from the header and payload with `JWT_SECRET`. After the edit the signature no longer matches, and the student cannot make a new one without the secret, so `verifyAsync` throws. The `RolesGuard` only ever sees a role from a token that passed this check.

## 4. Why the API must check the role again when the Vue router already hides `/events/new`

The router guard only runs in the browser, which the user controls. A student can skip the UI and send `POST /events` with curl, Postman or the browser console, or edit the front-end code. The API is the only place the user cannot change, so it must check the token and the role on every request. The router guard is just a convenience so users do not see pages they cannot use.

## 5. The token in localStorage: XSS and httpOnly cookies

Any JavaScript that runs on our page through XSS can read `localStorage.getItem("campus-events-token")` and send it to the attacker. The attacker can then use the token from their own machine until it expires (1 hour), without knowing the password. An httpOnly cookie cannot be read by JavaScript at all, so XSS could not steal the token itself. But the browser attaches cookies automatically, so XSS could still make requests as the user while the page is open, and we would need CSRF protection (SameSite, CSRF tokens) as well.
