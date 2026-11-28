import { expect, test } from '@playwright/test';

// Fails on the starter: the draft API has no GET /reports/:id and keeps only the description.
// It passes once a nurse's report is stored with its impact and screenshot and shows up in My reports.
test('nurse reports a problem from the ward board and follows it in My reports', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('sari@tamanhospital.test');
  await page.getByLabel('Password').fill('demo1234');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: 'Ward board' }).click();
  await expect(page.getByRole('heading', { name: 'Ward board' })).toBeVisible();

  await page.getByRole('button', { name: 'Report to IT' }).click();
  const dialog = page.getByRole('dialog', { name: 'Report to IT' });
  const description = `Bed 2B shows the wrong patient after transfer ${Date.now()}`;
  await dialog.getByLabel('What went wrong?').fill(description, { timeout: 15_000 });
  await dialog.getByText('Blocks patient care').click();
  await dialog.getByRole('button', { name: 'Send' }).click();
  await expect(dialog.getByText(/^Sent\./)).toBeVisible();

  await dialog.getByRole('link', { name: 'Follow it in My reports' }).click();
  await expect(page.getByText(description)).toBeVisible();
  await expect(page.getByText('New', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Blocks patient care', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('img', { name: 'Screenshot from the report' })).toBeVisible();

  await page.getByRole('link', { name: 'My reports' }).click();
  await expect(page.locator('a.report-row', { hasText: description })).toBeVisible();
});
