import { test, expect } from '@playwright/test';
import { DEMO, loginAs } from './helpers';

test('PM creates a board card, moves it, opens its detail and comments', async ({ page }) => {
  const title = `E2E card ${Date.now()}`;
  await loginAs(page, DEMO.pm);
  await page.goto('/projects/HDW/board');
  await expect(page.getByRole('heading', { name: 'Bảng Kanban Sprint' })).toBeVisible({ timeout: 15_000 });

  await page.getByRole('button', { name: /Tạo Issue|Issue mới|Thêm/ }).first().click();
  const create = page.getByRole('dialog');
  await expect(create.getByText('Khởi tạo Issue mới')).toBeVisible();
  await create.getByPlaceholder('Ví dụ: Thiết kế giao diện Dashboard').fill(title);
  await create.locator('button[type="submit"]').click();
  await expect(create).toBeHidden({ timeout: 15_000 });

  const card = page.getByText(title);
  await expect(card).toBeVisible({ timeout: 15_000 });

  // move TODO -> IN_PROGRESS with the arrow button on the card
  await page.locator('div.cursor-pointer').filter({ hasText: title }).getByTitle('Chuyển sang Đang triển khai').click();
  await expect(page.getByText(/Đã di chuyển .* sang cột Đang triển khai/)).toBeVisible({ timeout: 15_000 });

  // open detail + comment
  await page.getByText(title).first().click();
  const detail = page.getByRole('dialog');
  const comment = `bình luận ${Date.now()}`;
  const commentBox = detail.getByPlaceholder('Viết bình luận thảo luận...');
  await commentBox.fill(comment);
  // the detail dialog also holds other forms (issue links), so scope the submit to the comment form
  await commentBox.locator('xpath=ancestor::form').locator('button[type="submit"]').click();
  await expect(detail.getByText(comment)).toBeVisible({ timeout: 15_000 });
});
