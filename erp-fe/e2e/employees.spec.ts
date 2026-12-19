import { test, expect } from '@playwright/test';
import { DEMO, loginAs } from './helpers';

test('HR browses employees, validates the onboarding form and opens a profile', async ({ page }) => {
  await loginAs(page, DEMO.hr);
  await page.goto('/hrm/employees');
  await expect(page.getByRole('heading', { name: 'Hồ sơ Nhân viên' })).toBeVisible({ timeout: 15_000 });

  // onboarding dialog rejects an empty form (nothing is created)
  await page.getByRole('button', { name: /Tiếp nhận nhân sự mới/ }).click();
  const onboard = page.getByRole('dialog');
  await expect(onboard.getByText('Tiếp nhận Nhân viên Mới')).toBeVisible();
  await onboard.getByRole('button', { name: /Tiếp nhận chính thức/ }).click();
  await expect(onboard.getByText('Tiếp nhận Nhân viên Mới')).toBeVisible(); // still open
  await page.keyboard.press('Escape');
  await expect(onboard).toBeHidden();

  // open the first employee's profile
  await page.getByRole('button', { name: /Chi tiết hồ sơ điện tử/ }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
});
