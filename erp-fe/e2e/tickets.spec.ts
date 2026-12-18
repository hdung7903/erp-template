import { test, expect } from '@playwright/test';
import { DEMO, loginAs } from './helpers';

test('dev creates a ticket, opens its detail and posts a comment', async ({ page }) => {
  const title = `E2E ticket ${Date.now()}`;
  await loginAs(page, DEMO.dev);
  await page.goto('/tickets');

  await page.getByRole('button', { name: /Tạo yêu cầu/ }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByPlaceholder(/Ví dụ: Yêu cầu cấp tài khoản/).fill(title);
  await dialog.getByPlaceholder(/Mô tả cụ thể nội dung/).fill('Tạo bởi bài kiểm thử E2E.');
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog).toBeHidden({ timeout: 15_000 });

  // open the new ticket's detail
  await page.getByRole('row').filter({ hasText: title }).getByText('Xem chi tiết').click();
  const detail = page.getByRole('dialog');
  await expect(detail.getByText(title)).toBeVisible({ timeout: 15_000 });

  const comment = `phản hồi ${Date.now()}`;
  await detail.getByPlaceholder(/Nhập nội dung phản hồi/).fill(comment);
  await detail.locator('button[type="submit"]').click();
  await expect(detail.getByText(comment)).toBeVisible({ timeout: 15_000 });
});
