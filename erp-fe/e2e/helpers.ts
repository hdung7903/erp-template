import { expect, type Page } from '@playwright/test';

export const DEMO = {
  admin: 'admin@hdung7903.id.vn',
  pm: 'pm@hdung7903.id.vn',
  dev: 'dev@hdung7903.id.vn',
  hr: 'hr@hdung7903.id.vn',
} as const;

export async function loginAs(page: Page, email: string) {
  await page.goto('/auth/login');
  await page.getByRole('button', { name: /developer|project manager|admin|hr/i }).first().waitFor();
  await page.locator('input[type="email"], input[name="email"], input#email').first().fill(email);
  await page.locator('input[type="password"]').first().fill('123456789');
  await page.locator('form button[type="submit"]').first().click();
  await expect(page).not.toHaveURL(/auth\/login/, { timeout: 20_000 });
}
