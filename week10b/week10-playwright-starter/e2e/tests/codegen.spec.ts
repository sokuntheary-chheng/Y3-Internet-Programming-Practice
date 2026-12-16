import { test, expect } from '@playwright/test';

// A1: recorded with codegen, then cleaned up and given assertions.
test('A1: searching for "party" shows only the Welcome Party', async ({ page }) => {
  await page.goto('/');

  // fill() focuses the field itself, so no click is needed before it
  await page.getByRole('searchbox', { name: 'Search' }).fill('party');

  // Exactly one card is left after filtering
  await expect(page.getByRole('article')).toHaveCount(1);

  await page.getByRole('link', { name: 'Welcome Party' }).click();

  // The event page shows the title and the location
  await expect(page.getByRole('heading', { name: 'Welcome Party' })).toBeVisible();
  await expect(page.getByText('Student Hall')).toBeVisible();
});
