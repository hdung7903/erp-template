import { test, expect } from '@playwright/test';
import { DEMO, loginAs } from './helpers';

test('quick-login buttons are shown on the login page', async ({ page }) => {
  await page.goto('/auth/login');
  await expect(page.getByRole('button', { name: /project manager/i })).toBeVisible();
});

test('rejects a wrong password', async ({ page }) => {
  await page.goto('/auth/login');
  await page.locator('input[type="email"], input[name="email"], input#email').first().fill(DEMO.dev);
  await page.locator('input[type="password"]').first().fill('wrong-password');
  await page.locator('form button[type="submit"]').first().click();
  await expect(page).toHaveURL(/auth\/login/);
});

test('PM signs in and sees the demo banner and projects', async ({ page }) => {
  await loginAs(page, DEMO.pm);
  await expect(page.getByText(/Demo · Project Manager/)).toBeVisible();
  await page.goto('/projects');
  await expect(page.getByText('HDW').first()).toBeVisible({ timeout: 20_000 });
});

test('dev is blocked from HR employee list', async ({ page }) => {
  await loginAs(page, DEMO.dev);
  await page.goto('/hrm/employees');
  await expect(page).toHaveURL(/dashboard/, { timeout: 20_000 });
});
