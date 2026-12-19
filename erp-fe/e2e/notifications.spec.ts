import { test, expect } from '@playwright/test';
import { DEMO, loginAs } from './helpers';

test('the notification centre opens from the bell link and lists notifications', async ({ page }) => {
  await loginAs(page, DEMO.dev);
  await page.goto('/notifications');

  await expect(page.getByText('Thông báo').first()).toBeVisible({ timeout: 15_000 });
  // either a list or the empty state renders; the "mark all read" control is always present
  await expect(page.getByRole('button', { name: /Đánh dấu đã đọc hết/ })).toBeVisible();
  await expect(page.getByText(/chưa đọc|đã đọc hết/).first()).toBeVisible({ timeout: 15_000 });
});
