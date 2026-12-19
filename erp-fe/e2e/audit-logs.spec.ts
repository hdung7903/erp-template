import { test, expect } from '@playwright/test';
import { DEMO, loginAs } from './helpers';

test('admin reads the audit trail and can filter it', async ({ page }) => {
  await loginAs(page, DEMO.admin);
  await page.goto('/audit-logs');

  await expect(page.getByText('Nhật ký thay đổi').first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/\d+ bản ghi/)).toBeVisible({ timeout: 15_000 });

  // filter to an action nobody has taken on a made-up user: the table reports an empty result
  await page.getByLabel('Người thực hiện').fill('khong-ton-tai@example.com');
  await expect(page.getByText('Chưa có bản ghi nào khớp bộ lọc.')).toBeVisible({ timeout: 15_000 });
});

test('non-admin cannot open the audit trail', async ({ page }) => {
  await loginAs(page, DEMO.dev);
  await page.goto('/audit-logs');
  await expect(page.getByText(/Bạn không có quyền xem/)).toBeVisible({ timeout: 15_000 });
});
