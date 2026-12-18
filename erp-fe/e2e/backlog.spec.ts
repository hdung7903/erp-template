import { test, expect } from '@playwright/test';
import { DEMO, loginAs } from './helpers';

test('PM creates a backlog issue, it appears with a key, then deletes it', async ({ page }) => {
  const title = `E2E issue ${Date.now()}`;
  await loginAs(page, DEMO.pm);
  await page.goto('/projects/HDW/backlog');

  await page.getByPlaceholder('Tiêu đề issue mới vào Backlog…').fill(title);
  await page.getByRole('button', { name: /thêm|tạo/i }).last().click();

  const row = page.getByText(title);
  await expect(row).toBeVisible({ timeout: 15_000 });

  // cleanup so repeated runs do not pile up data
  page.once('dialog', (d) => d.accept());
  await page.locator('div, li, tr').filter({ hasText: title }).last().getByRole('button', { name: /^Xóa HDW-/ }).click();
  const confirm = page.getByRole('button', { name: /^(xóa|xác nhận)/i });
  if (await confirm.count()) await confirm.last().click();
  await expect(page.getByText(title)).toHaveCount(0, { timeout: 15_000 });
});
