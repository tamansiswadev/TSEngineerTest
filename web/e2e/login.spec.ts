import { expect, test } from '@playwright/test';

test('nurse logs in and sees the ward board', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('sari@tamanhospital.test');
  await page.getByLabel('Password').fill('demo1234');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: /Good day/ })).toBeVisible();
  await page.getByRole('link', { name: 'Ward board' }).click();
  await expect(page.getByRole('heading', { name: 'Ward board' })).toBeVisible();
});
