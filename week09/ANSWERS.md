# Week 9 answers

## 1. Why does Prisma's `contains` stop SQL injection, when the hand-written query did not? What does the database receive in each case?

The hand-written query built one string, so the database received the attacker's quote as part of the SQL text: `... ILIKE '%' OR '1'='1%' ...`. It parsed that text and ran the attacker's condition as code. With `contains`, Prisma sends the SQL with a placeholder (`ILIKE $1`) and the search text as a separate parameter (`%' OR '1'='1%`). The database has already parsed the query, so the parameter is only ever data, and it is looked for as a plain string. That is why the search now returns 0 events.

## 2. The API has a ValidationPipe with `whitelist: true`. Why did it not stop the role field, and what change made it stop it?

`whitelist` only removes properties that are **not declared** in the DTO. `RegisterDto` itself declared `role` (with `@IsIn(['STUDENT','ORGANISER'])`), so the field counted as allowed and went through to Prisma. The fix was to delete `role` from the DTO and from `AuthService.register`. Now `role` is an unknown property, and `forbidNonWhitelisted: true` answers 400 `property role should not exist`. The DTO is the list of what a client may set, so anything the server must decide (role, owner id) must not be in it.

## 3. Our API takes the token from the Authorization header, not from a cookie. Why does that protect us from CSRF? What would we need if we moved the token to a cookie?

CSRF works because the browser attaches cookies **automatically** to every request to our site, even when another site's page triggers it. The `Authorization` header is only added by our own JavaScript, and an evil page cannot read our token or add the header to a request to our API, so a forged request arrives without credentials and gets 401. With a cookie we would need a CSRF defence: `SameSite=Lax` or `Strict` on the cookie, plus a CSRF token (or a check of the `Origin` header) on every request that changes data. The cookie should also be `HttpOnly` and `Secure`, and CORS would need `credentials: true` with an exact origin.

## 4. The CORS test still gets a 200 from the evil origin. So what does CORS protect, and what does it not protect?

CORS is enforced by the **browser**: the request still reaches the server and runs, but without a matching `Access-Control-Allow-Origin` header the browser refuses to give the response to the script of the evil page. So it protects the user's data from being **read** by another website using the user's browser. It does not protect the server: curl, Postman or a script on another server ignore CORS completely. It also does not stop a "simple" cross-site request from being sent (which is why state changes still need authentication and, with cookies, CSRF protection).

## 5. Behind Nginx on the VPS every request comes from 127.0.0.1. What happens to the rate limit, and how do you fix it?

The throttler counts requests per client IP, and Nginx makes every client look like `127.0.0.1`. So all users share one bucket: five logins a minute for the whole site, and one attacker can lock everyone out. The fix is to have Nginx pass the real address (`proxy_set_header X-Forwarded-For $remote_addr;`) and tell Express to trust exactly one proxy (`app.set('trust proxy', 1)`), so `req.ip` is the real client IP. We must trust only the proxy we own: if Express trusted any `X-Forwarded-For` header, an attacker could send a new fake address with each request and avoid the limit.
