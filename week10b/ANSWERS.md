# Week 10b answers (Playwright)

## 1. In Part D you created the events through the API but booked through the page. Why not do everything through the page? Why not everything through the API?

Creating the event is only setup, so doing it through the form in every test would be slow and would test the form again and again; if the form broke, every booking test would fail for a reason that has nothing to do with booking. Using the API for setup is fast and each test gets its own event, so tests can run in any order and in parallel. But if I did everything through the API, I would never check that the page, the router, the store and the API work together, which is the point of an e2e test. So: arrange through the API, act and assert through the page. The form has its own test (D5).

## 2. The 47 Vue component tests pass with a fake API. Name one bug that only a Playwright test can find, and say why the component tests miss it.

For example, the web app and the API disagree on a detail the fake never checks: the app sends `seats` but the API expects another name, or the API's CORS setting does not allow the web origin, so the real browser blocks every request. The component tests miss it because their fake API answers whatever the test tells it to, with no real network, no CORS, and no real validation. Only a real browser talking to the real API and database shows the mismatch.

## 3. Why is `await expect(page).toHaveURL('/my-bookings')` reliable when `expect(page.url()).toContain('/my-bookings')` is not?

`page.url()` reads the URL once, right now, and the click has only just happened: the app has not navigated yet, so the check can run too early and fail. `toHaveURL` is a web-first assertion: Playwright keeps checking until the URL matches or the timeout (5 s) runs out, so it waits for the navigation. It is also the one that was broken in F1.

## 4. Your test passes alone and fails when the whole suite runs. Give two possible causes and how you would find which one it is.

First, shared data: another test changes the same database rows, for example it books or deletes the event this test uses, or I count "all events" while another test creates one. Second, timing or load: with many workers the machine is slower, so a fixed wait or a check that does not retry fails. To find which one, I run the test with `--workers=1` (if it passes, it is load or ordering), run it again with `--repeat-each=10`, and open the trace of the failing run to see what the page and the network looked like. For shared data, I check whether the failing assertion touches data another test could change.

## 5. E2 mocks the booking request. What does that test prove, and what does it not prove?

It proves that when the API answers 409 with the NestJS error shape, the page shows the message in the alert and the Book button works again: the error handling in the browser. It does not prove that the real API ever sends that answer, that a booking really fails when the seats are gone, or that the two sides agree on the error format. For that I need the real-API tests of Part D (D3 and D4).
