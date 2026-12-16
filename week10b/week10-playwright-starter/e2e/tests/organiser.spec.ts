import { test, expect } from '../fixtures';
import { STATE } from '../test-env';

test('D5: an organiser creates an event and a student books it', async ({ browser, organiserApi }) => {
  // Two users in one test: one browser context each, like two laptops
  const organiserContext = await browser.newContext({ storageState: STATE.organiser });
  const studentContext = await browser.newContext({ storageState: STATE.student });
  const organiser = await organiserContext.newPage();
  const student = await studentContext.newPage();

  const title = `D5 event ${Date.now()}`;
  let eventId: number | undefined;

  try {
    // 1. The organiser creates an event with 2 seats using the form
    await organiser.goto('/events/new');
    await organiser.getByLabel('Title').fill(title);
    await organiser.getByLabel('Starts at').fill(`${new Date().getFullYear() + 1}-03-15T18:00`);
    await organiser.getByLabel('Location').fill('Lab 4');
    await organiser.getByLabel('Capacity').fill('2');
    await organiser.getByLabel('Description').fill('Created by the D5 test.');
    await organiser.getByRole('button', { name: 'Create event' }).click();

    // The app opens the new event's page
    await expect(organiser).toHaveURL(/\/events\/\d+$/);
    eventId = Number(organiser.url().split('/').pop());
    await expect(organiser.getByRole('heading', { name: title })).toBeVisible();

    // 2. The student finds it on the home page and books both seats
    await student.goto('/');
    await student.getByRole('link', { name: title }).click();
    await student.getByLabel('Seats').fill('2');
    await student.getByRole('button', { name: 'Book' }).click();
    await expect(student).toHaveURL('/my-bookings');
    await expect(student.getByRole('listitem').filter({ hasText: title })).toContainText('2 seats');

    // 3. The organiser reloads the event page: it is full
    await organiser.reload();
    await expect(organiser.getByText('This event is full.')).toBeVisible();
  } finally {
    // Clean up: this event was made through the form, not the createEvent fixture
    if (eventId) await organiserApi.delete(`/events/${eventId}`);
    await organiserContext.close();
    await studentContext.close();
  }
});
