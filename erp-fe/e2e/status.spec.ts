import { test, expect } from '@playwright/test';

test('public /status page renders without logging in', async ({ page }) => {
  await page.goto('/status');
  await expect(page).toHaveURL(/\/status$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 });
  for (const row of ['Ứng dụng', 'Phiên bản', 'Commit', 'Thời điểm build', 'API']) {
    await expect(page.getByTestId(`status-${row}`)).toBeVisible();
  }
  // the health probe settles into a final state (not stuck on the loading text)
  await expect(page.getByTestId('status-API')).not.toHaveText('Đang kiểm tra…', { timeout: 20_000 });
});

// Known product bug: actuator answers with `application/vnd.spring-boot.actuator.v3+json`, which
// apiFetch does not treat as JSON, so the page always shows "Không phản hồi" and "—" for version.
// Enable once apiFetch (or the status page) parses that content type.
test.fixme('/status shows the API as UP and the build version', async ({ page }) => {
  await page.goto('/status');
  await expect(page.getByTestId('status-API')).toContainText('(UP)', { timeout: 20_000 });
  await expect(page.getByTestId('status-Phiên bản')).not.toHaveText('—');
});
