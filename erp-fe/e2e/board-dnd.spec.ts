import { test, expect, type Page } from '@playwright/test';
import { DEMO, loginAs } from './helpers';

async function openBoard(page: Page) {
  await page.goto('/projects/HDW/board');
  await expect(page.getByRole('heading', { name: 'Bảng Kanban Sprint' })).toBeVisible({ timeout: 15_000 });
}

const cardIn = (page: Page, status: string, title: string) =>
  page.getByTestId(`kanban-column-${status}`).getByTestId('kanban-card').filter({ hasText: title });

test('PM drags a card between Kanban columns and the status persists after reload', async ({ page }) => {
  const title = `E2E dnd ${Date.now()}`;
  await loginAs(page, DEMO.pm);
  await openBoard(page);

  // own data: create the issue through the UI
  await page.getByRole('button', { name: /Tạo Issue|Issue mới|Thêm/ }).first().click();
  const create = page.getByRole('dialog');
  await expect(create.getByText('Khởi tạo Issue mới')).toBeVisible();
  await create.getByPlaceholder('Ví dụ: Thiết kế giao diện Dashboard').fill(title);
  await create.locator('button[type="submit"]').click();
  await expect(create).toBeHidden({ timeout: 15_000 });

  try {
    await expect(cardIn(page, 'TODO', title)).toBeVisible({ timeout: 15_000 });

    // The board uses native HTML5 drag and drop; dragTo dispatches the real dragstart/dragover/drop sequence.
    await cardIn(page, 'TODO', title).dragTo(page.getByTestId('kanban-column-IN_PROGRESS'));
    await expect(cardIn(page, 'IN_PROGRESS', title)).toBeVisible({ timeout: 15_000 });
    await expect(cardIn(page, 'TODO', title)).toHaveCount(0);

    // second hop: IN_PROGRESS -> IN_REVIEW
    await cardIn(page, 'IN_PROGRESS', title).dragTo(page.getByTestId('kanban-column-IN_REVIEW'));
    await expect(cardIn(page, 'IN_REVIEW', title)).toBeVisible({ timeout: 15_000 });

    // persisted server-side
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Bảng Kanban Sprint' })).toBeVisible({ timeout: 15_000 });
    await expect(cardIn(page, 'IN_REVIEW', title)).toBeVisible({ timeout: 15_000 });
    await expect(cardIn(page, 'TODO', title)).toHaveCount(0);
  } finally {
    // cleanup through the backlog page so the demo data is left untouched
    await page.goto('/projects/HDW/backlog');
    const row = page.locator('div, li, tr').filter({ hasText: title }).last();
    if (await row.count()) {
      page.once('dialog', (d) => d.accept());
      await row.getByRole('button', { name: /^Xóa HDW-/ }).click();
      await expect(page.getByText(title)).toHaveCount(0, { timeout: 15_000 });
    }
  }
});
