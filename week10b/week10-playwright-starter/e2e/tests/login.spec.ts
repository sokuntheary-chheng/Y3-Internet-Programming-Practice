import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { STATE, users } from '../test-env';

test.describe('logged out', () => {
  test('C1: an empty form shows errors and sends nothing', async ({ page }) => {
    const authRequests: string[] = [];
    page.on('request', req => {
      if (req.url().includes('/auth/')) authRequests.push(req.url());
    });

    const login = new LoginPage(page);
    await login.goto();
    await login.submit.click();

    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await expect(page.getByText('Enter your password.')).toBeVisible();
    expect(authRequests).toHaveLength(0);
  });

  test('C2: a wrong password shows the API error', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.logIn(users.student.email, 'wrong-password');

    await expect(login.error).toHaveText('Invalid email or password');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('C3: a new student creates an account and is logged in', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await page.getByRole('button', { name: 'No account yet? Create one' }).click();
    await expect(page.getByRole('heading', { name: 'Create an account' })).toBeVisible();

    await page.getByLabel('Name').fill('Lina');
    await page.getByLabel('Email').fill(`lina.${Date.now()}@example.edu`);
    await page.getByLabel('Password').fill('lina-pass-123');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL('/');
    await expect(page.getByText('Lina', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  });
});

test.describe('logged in as a student', () => {
  // Needs C5 (the student's saved state)
  test.use({ storageState: STATE.student });

  test('C4: a student who opens /events/new is sent back with a notice', async ({ page }) => {
    await page.goto('/events/new');

    await expect(page).toHaveURL('/?denied=1');
    await expect(page.getByRole('alert')).toHaveText('Only organisers can create events.');
    await expect(page.getByRole('link', { name: 'New event' })).toHaveCount(0);
  });

  test('C6: logging out hides the private pages', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'My bookings' })).toBeVisible();

    await page.getByRole('button', { name: 'Log out' }).click();

    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'My bookings' })).toHaveCount(0);

    await page.goto('/my-bookings');
    await expect(page).toHaveURL(/\/login\?redirect=(%2F|\/)my-bookings$/);
  });
});
