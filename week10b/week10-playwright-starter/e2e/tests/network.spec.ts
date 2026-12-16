import { test, expect } from '../fixtures';
import { API_URL, STATE, WEB_URL } from '../test-env';

test('E1: a slow API shows "Loading..." first', async ({ page }) => {
  // Hold back GET /events for 1.5 s, then let the real request through
  await page.route(`${API_URL}/events`, async route => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    await route.continue();
  });

  await page.goto('/');

  const status = page.getByRole('status');
  await expect(status).toHaveText('Loading...');
  await expect(page.getByRole('link', { name: 'Git Workshop' })).toBeVisible();
  await expect(status).toHaveCount(0);
});

test.describe('as a student', () => {
  test.use({ storageState: STATE.student });

  test('E2: the API error of a booking is shown on the page', async ({ page, createEvent }) => {
    const event = await createEvent({ capacity: 5 });

    // Answer the booking request ourselves, like NestJS would
    await page.route(new RegExp(`/events/${event.id}/bookings$`), async route => {
      if (route.request().method() !== 'POST') return route.continue();
      await route.fulfill({
        status: 409,
        json: { statusCode: 409, message: 'Only 1 seat(s) left', error: 'Conflict' },
      });
    });

    await page.goto(`/events/${event.id}`);
    await page.getByLabel('Seats').fill('2');
    await page.getByRole('button', { name: 'Book' }).click();

    await expect(page.getByRole('alert')).toHaveText('Only 1 seat(s) left');
    await expect(page.getByRole('button', { name: 'Book' })).toBeEnabled();
  });
});

test.describe('with an expired token', () => {
  // A saved state written by hand: only a bad token in localStorage
  test.use({
    storageState: {
      cookies: [],
      origins: [
        {
          origin: WEB_URL,
          localStorage: [{ name: 'campus-events-token', value: 'expired.token.value' }],
        },
      ],
    },
  });

  test('E3: the app logs you out instead of breaking', async ({ page }) => {
    // Start waiting BEFORE goto, or the response could be missed
    const me = page.waitForResponse(`${API_URL}/auth/me`);
    await page.goto('/');
    expect((await me).status()).toBe(401);

    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Git Workshop' })).toBeVisible();

    const token = await page.evaluate(() => localStorage.getItem('campus-events-token'));
    expect(token).toBeNull();
  });
});
