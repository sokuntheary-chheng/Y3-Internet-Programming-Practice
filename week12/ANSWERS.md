# Week 12 answers

## Why do we let anonymous clients connect at all?
Seat counts are public data: anyone looking at the event list should see them update, logged in or not. A token only adds a private room (`user:<id>`) for personal notifications. Refusing bad tokens would also break the page for someone whose token just expired.

## What could a browser show if `seats` was sent inside the transaction and it was rolled back?
A seat count that never became true. For example, the page would show 7/10 after a booking that failed (event full, duplicate booking), and it would stay wrong until the next reload. So messages go out only after the commit, when the data is really saved.

## Why does `sendReminders` take `now` as a parameter?
So a test can decide what time it is. With `new Date()` inside, the result would depend on the real clock and the test could not be repeated. With `now` passed in, the spec fixes the time and checks the exact 23-to-24-hour window.

## 1. Polling, Server-Sent Events and WebSockets for the live seat count
Polling asks every N seconds: simple, but it wastes requests when nothing changed and the count is up to N seconds late. SSE keeps one HTTP connection open and the server pushes events; it is one-way, reconnects by itself and is enough for seat counts. WebSockets are two-way and fastest, but need more setup. Without socket.io I would pick SSE: only the server talks here, it works with plain HTTP and the browser's `EventSource` handles reconnection.

## 2. Why data changes only with HTTP requests and the socket only announces
First, HTTP gives us what we already built: validation, authentication with the JWT guard, status codes, and the transaction that protects the last seat. Doing writes over the socket would mean building all of that again. Second, the socket can drop or miss a message; if it only announces, the app still works (a reload or refetch gets the truth from the API), so the real data never depends on the socket.

## 3. A forged token connects as anonymous
It gets only the `seats` messages, which are sent to everyone. It can never get `notification` messages, because those go to the room `user:<id>`, and a client only joins a room after `verifyAsync` accepts its token. A forged token fails that check, so it never joins any room.

## 4. Two servers behind a load balancer
Server 1 handles Dara's booking and emits `seats`/`notification` only to the sockets connected to server 1. The organiser's socket is on server 2, so it never hears anything and its page stays stale. The usual fix is a shared message bus between the servers, such as the socket.io Redis adapter, so an emit on one server is forwarded to the sockets on all servers (plus sticky sessions or websocket-only transport so the handshake works).

## 5. The server restarts at 10:59 and the 11:00 reminder never runs
Those reminders are lost: the next run only looks at events 23 to 24 hours ahead from its own time, so the events in the missed window are never found. A job queue (with a database or Redis behind it) stores jobs, retries them, and runs missed ones after a restart. Another fix is a `reminderSentAt` column: each run reminds every event that is due and not yet marked, so a missed run is caught up later.
