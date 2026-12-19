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
