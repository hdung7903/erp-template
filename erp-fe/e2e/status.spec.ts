import { test, expect } from '@playwright/test';

test('public /status page renders without logging in', async ({ page }) => {
  await page.goto('/status');
  await expect(page).toHaveURL(/\/status$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });
  for (const row of ['app', 'version', 'commit', 'builtAt', 'api']) {
    await expect(page.getByTestId(`status-${row}`)).toBeVisible();
  }
  // the health probe settles into a final state (not stuck on the loading text)
  await expect(page.getByTestId('status-api')).not.toHaveText('Đang kiểm tra…', { timeout: 20_000 });
});

test('/status shows the API as UP and the build version', async ({ page }) => {
  await page.goto('/status');
  await expect(page.getByTestId('status-api')).toContainText('(UP)', { timeout: 20_000 });
  await expect(page.getByTestId('status-version')).not.toHaveText('—');
});
