import { test, expect } from '@playwright/test';
import * as fs from 'node:fs';
import { DEMO, loginAs } from './helpers';

// The three steps share one week of data (log -> submit -> approve), so they run in order.
// A submitted/approved week is locked on purpose, so re-running needs a freshly seeded database.
test.describe.serial('timesheet: log hours, submit, approve, export', () => {
  test('dev logs hours on a board card and submits the week', async ({ page }) => {
    await loginAs(page, DEMO.dev);
    await page.goto('/projects/HDW/board');
    await expect(page.getByRole('heading', { name: 'Bảng Kanban Sprint' })).toBeVisible({ timeout: 15_000 });

    await page.locator('div.cursor-pointer').first().click();
    const detail = page.getByRole('dialog');
    await detail.locator('input[type="number"]').fill('1.5');
    await detail.getByRole('button', { name: 'Ghi nhận giờ' }).click();
    await expect(detail.getByRole('button', { name: 'Ghi nhận giờ' })).toBeEnabled({ timeout: 15_000 });
    await page.keyboard.press('Escape');

    await page.goto('/timesheet');
    await page.getByRole('button', { name: 'Nộp timesheet tuần' }).click();
    await expect(page.getByText('Đã nộp, chờ duyệt')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Giờ làm của tuần này đã bị khoá.')).toBeVisible();
  });

  test('PM approves the pending timesheets', async ({ page }) => {
    await loginAs(page, DEMO.pm);
    await page.goto('/timesheet');
    await page.getByRole('tab', { name: 'Chờ duyệt' }).click();
    await expect(page.getByText('Timesheet chờ duyệt')).toBeVisible();

    const approve = page.getByRole('button', { name: 'Duyệt', exact: true });
    await expect(approve.first()).toBeVisible({ timeout: 15_000 });
    for (let i = 0; i < 10 && (await approve.count()) > 0; i++) {
      await approve.first().click();
      await expect(page.getByText('Đã duyệt').first()).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(500);
    }
    await expect(page.getByText('Không có timesheet nào đang chờ duyệt.')).toBeVisible({ timeout: 15_000 });
  });

  test('dev sees the approved week and exports it to Excel', async ({ page }) => {
    await loginAs(page, DEMO.dev);
    await page.goto('/timesheet');
    await expect(page.getByText('Đã được duyệt')).toBeVisible({ timeout: 15_000 });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Xuất Excel' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^timesheet-\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}\.xlsx$/);
    const bytes = fs.readFileSync((await download.path())!);
    expect(bytes.subarray(0, 2).toString()).toBe('PK'); // xlsx is a zip container
  });
});
