import { test, expect } from '@playwright/test';
import { DEMO, loginAs } from './helpers';

test('admin switches between system, roles and personal settings', async ({ page }) => {
  await loginAs(page, DEMO.admin);
  await page.goto('/settings');

  await expect(page.getByText('Cấu hình Vận hành & Doanh nghiệp')).toBeVisible({ timeout: 15_000 });

  await page.getByRole('button', { name: /Vai trò & Phân quyền/ }).click();
  await expect(page.getByRole('button', { name: /Lưu cấu hình Phân quyền/ })).toBeVisible({ timeout: 15_000 });
  // the matrix lists the built-in roles once loaded
  await expect(page.getByText('Xem hồ sơ nhân sự').first()).toBeVisible({ timeout: 15_000 });

  await page.getByRole('button', { name: /Tùy chọn cá nhân/ }).click();
  await expect(page.getByText('Giao diện (Theme)')).toBeVisible();
});

test('non-admin only gets personal settings', async ({ page }) => {
  await loginAs(page, DEMO.dev);
  await page.goto('/settings');
  await expect(page.getByText('Giao diện (Theme)')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: /Vai trò & Phân quyền/ })).toHaveCount(0);
});

test('admin reviews the audit log and filters it', async ({ page }) => {
  await loginAs(page, DEMO.admin);
  await page.goto('/settings?tab=audit');

  await expect(page.getByRole('heading', { name: 'Nhật ký hoạt động' }).or(page.getByText('Nhật ký hoạt động').first())).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/bản ghi · trang 1\//)).toBeVisible({ timeout: 15_000 });

  // the filter narrows the list to a single action
  await page.getByLabel('Hành động').selectOption('DELETE');
  await expect(page.getByText(/bản ghi · trang 1\//)).toBeVisible({ timeout: 15_000 });
  const rows = page.locator('tbody tr');
  const n = await rows.count();
  for (let i = 0; i < Math.min(n, 5); i++) {
    const text = await rows.nth(i).innerText();
    if (!/Không có bản ghi/.test(text)) expect(text).toContain('Xoá');
  }
});

test('non-admin cannot see the audit tab', async ({ page }) => {
  await loginAs(page, DEMO.pm);
  await page.goto('/settings?tab=audit');
  await expect(page.getByRole('button', { name: /Nhật ký hoạt động/ })).toHaveCount(0);
});
