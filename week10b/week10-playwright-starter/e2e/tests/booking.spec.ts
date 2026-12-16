import { test, expect } from '../fixtures';
import { STATE } from '../test-env';

// Part D: every test starts logged in as Dara (needs C5)
// and gets its own event from the createEvent fixture (see fixtures.ts):
//   const event = await createEvent({ capacity: 5 });
test.use({ storageState: STATE.student });

test('D1: a student books seats and sees them in My bookings', async ({ page, createEvent }) => {
  const event = await createEvent({ capacity: 5 });

  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('2');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page).toHaveURL('/my-bookings');
  const row = page.getByRole('listitem').filter({ hasText: event.title });
  await expect(row).toBeVisible();
  await expect(row).toContainText('2 seats');
});

test('D2: cancelling a booking asks first, then gives the seats back', async ({ page, createEvent, organiserApi }) => {
  const event = await createEvent({ capacity: 5 });

  // Book 3 seats through the UI
  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('3');
  await page.getByRole('button', { name: 'Book' }).click();
  await expect(page).toHaveURL('/my-bookings');

  const row = page.getByRole('listitem').filter({ hasText: event.title });
  await expect(row).toBeVisible();

  // The app asks with confirm(). Register the handler BEFORE the click.
  page.once('dialog', async dialog => {
    expect(dialog.message()).toBe(`Cancel 3 seat(s) for ${event.title}?`);
    await dialog.accept();
  });
  await row.getByRole('button', { name: 'Cancel' }).click();

  await expect(row).toHaveCount(0);

  // Check the database changed, not only the page
  const res = await organiserApi.get(`/events/${event.id}`);
  expect((await res.json()).booked).toBe(0);
});

test('D3: asking for more seats than are left shows an error and books nothing', async ({ page, createEvent }) => {
  const event = await createEvent({ capacity: 3 });

  const posts: string[] = [];
  page.on('request', req => {
    if (req.method() === 'POST' && req.url().includes('/bookings')) posts.push(req.url());
  });

  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('4');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page.getByText('You can book at most 3 seats.')).toBeVisible();
  await expect(page).toHaveURL(`/events/${event.id}`);
  expect(posts).toHaveLength(0);
});

test('D4: booking the same event twice is refused', async ({ page, createEvent }) => {
  const event = await createEvent({ capacity: 5 });

  // First booking
  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('1');
  await page.getByRole('button', { name: 'Book' }).click();
  await expect(page).toHaveURL('/my-bookings');

  // Second booking of the same event: the API refuses it
  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('1');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page.getByRole('alert')).toContainText('You already booked this event');
});
