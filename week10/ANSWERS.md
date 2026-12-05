# Week 10 answers

## 1. The unit tests pass with a fake PrismaService. Name two bugs they can never find, and the kind of test that finds them.

First, a wrong query or schema: the mock returns whatever the test tells it to, so a misspelled column, a missing migration or a `where` that is valid in the test but fails in PostgreSQL passes every unit test. Second, a race condition such as the double click: the mock has no real transaction, locking or unique index, so two requests at the same moment cannot collide. Both are found by an **e2e (integration) test** that runs the real app against a real PostgreSQL database, for example the two "one booking per student" tests.

## 2. Why do the e2e tests use their own database, reset before every test, and run one file at a time?

They use their own database (`campus_events_test`) so that a test which deletes or books things can never touch the data I use in development. The reset before every test makes each test start from the same known data (6 events, 3 users), so a test does not depend on what the test before it did and can run alone. The files run one at a time because they all share that one database: two files running in parallel would reset and change each other's data in the middle of a test.

## 3. A double click sends two bookings at the same moment. Why does "find a booking first, then create one" not stop it, when the unique constraint does?

With "find, then create" both requests run the find before either one has created anything, so both see "no booking yet" and both create one: the check and the write are two separate steps with a gap between them. The unique index on `(userId, eventId)` is checked by PostgreSQL inside the write itself, as one step that cannot be interleaved. The first insert wins, the second fails with P2002, and the service turns that into 409. The transaction also rolls back the seats the second request had added, so `booked` stays correct.

## 4. Coverage is 100% for a service. Does that mean the service has no bugs? Give an example.

No. Coverage only says that every line **ran** during the tests, not that the tests checked the result. A test can call `create()` and assert nothing, and the lines still count as covered. For example, if `lte` in `BookingsService.create` were changed to `lt`, an event with exactly the right number of seats left would be refused, and the line would still be 100% covered. It was a test that checked the exact `where` (`booked: { lte: 28 }`) that failed when I made that change. A service can also have missing code (a rule nobody wrote) that coverage cannot show.

## 5. In Part B you checked what the app sent to the API and what the user sees, not the component's variables. Why is that better?

The request and the screen are the behaviour that matters: if the app sends the right body with the token and shows the right message, it works, however it is written inside. A test of variables (`pending`, `bookError`) breaks when I rename or refactor them even though nothing changed for the user, and it can still pass while the page is broken (the variable is right but the template never shows it). Testing from the outside means I can rewrite the component, for example move the logic into a store, and the tests still pass if the behaviour is the same.

---

## Questions inside the practice parts

**Part A, break the code on purpose.** I changed `lte` to `lt` in `BookingsService.create`. Exactly one test failed: "adds the seats only if they still fit, then saves the booking for the logged-in user", because it checks the `where` sent to the database (`booked: { lte: 28 }`). The other tests use a fake `updateMany` result (`count: 0` or `1`), so they do not look at the operator. I put the code back.

**C1. Why can `@@index([userId])` go?** The new unique index is on `(userId, eventId)`. PostgreSQL can use a composite index for a search on its first column, so "all bookings of one user" is already served by it. A second index on `userId` alone would only take extra space and slow down every insert. The generated migration drops `Booking_userId_idx` and creates `Booking_userId_eventId_key`. The index on `eventId` stays, because `eventId` is not the first column of the unique index.
