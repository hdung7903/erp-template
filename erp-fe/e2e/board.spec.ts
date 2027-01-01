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
  const commentBox = detail.getByPlaceholder(/Viết bình luận/);
  await commentBox.fill(comment);
  // the detail dialog also holds other forms (issue links), so scope the submit to the comment form
  await commentBox.locator('xpath=ancestor::form').locator('button[type="submit"]').click();
  await expect(detail.getByText(comment)).toBeVisible({ timeout: 15_000 });
});

test.describe('mobile viewport (390px)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('dashboard and board fit without horizontal overflow; sidebar opens as drawer', async ({ page }) => {
    const noOverflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

    await loginAs(page, DEMO.pm);
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });
    expect(await noOverflow()).toBe(true);

    // sidebar is hidden behind a hamburger and opens as a drawer
    await page.getByRole('button', { name: /toggle sidebar/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.goto('/projects/HDW/board');
    await expect(page.getByRole('heading', { name: 'Bảng Kanban Sprint' })).toBeVisible({ timeout: 15_000 });
    expect(await noOverflow()).toBe(true);
    const board = page.getByTestId('kanban-board');
    const scrollable = await board.evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(scrollable).toBe(true);
  });
});

test('board quick filters and swimlanes persist in the URL; WIP dialog opens', async ({ page }) => {
  await loginAs(page, DEMO.pm);
  await page.goto('/projects/HDW/board?q=zzz-no-such-card');
  await expect(page.getByTestId('board-filters')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('kanban-card')).toHaveCount(0);
  await expect(page.getByPlaceholder('Tìm theo mã hoặc tiêu đề…')).toHaveValue('zzz-no-such-card');

  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
  await expect(page).not.toHaveURL(/q=/);

  await page.getByLabel('Swimlane').selectOption('priority');
  await expect(page).toHaveURL(/lanes=priority/);
  await expect(page.getByTestId('kanban-lane-header')).toBeAttached();

  await page.getByRole('button', { name: 'Giới hạn WIP' }).click();
  await expect(page.getByRole('dialog').getByText('Giới hạn WIP')).toBeVisible();
});
