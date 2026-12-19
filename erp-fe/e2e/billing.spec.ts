import { test, expect } from '@playwright/test';
import * as fs from 'node:fs';
import { DEMO, loginAs } from './helpers';

test('PM downloads a milestone invoice as a PDF', async ({ page }) => {
  await loginAs(page, DEMO.pm);
  await page.goto('/billing');
  await page.getByRole('tab', { name: 'Hợp đồng' }).click();

  const button = page.getByRole('button', { name: /Tải hóa đơn PDF/ }).first();
  await expect(button).toBeVisible({ timeout: 20_000 });

  const [download] = await Promise.all([page.waitForEvent('download'), button.click()]);
  expect(download.suggestedFilename()).toMatch(/^invoice-.*\.pdf$/);
  const path = await download.path();
  expect(fs.readFileSync(path).subarray(0, 4).toString()).toBe('%PDF');
});
