import { test, expect } from '@playwright/test';

// The stack in CI runs with lockdown OFF; here /actuator/info is mocked to report lockdown ON.
test.describe('demo lockdown (mocked)', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/actuator/info', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/vnd.spring-boot.actuator.v3+json',
        body: JSON.stringify({ app: { name: 'HDWorkspace', commit: 'abcdef1234567', demoLockdown: true } }),
      }),
    );
  });

  test('login page hides the form and keeps quick-login', async ({ page }) => {
    await page.goto('/auth/login');
    await expect(page.getByTestId('demo-lockdown-notice')).toBeVisible();
    await expect(page.getByRole('button', { name: /project manager/i })).toBeVisible();
    await expect(page.locator('input[type="email"]')).toHaveCount(0);
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /quên mật khẩu|forgot/i })).toHaveCount(0);
  });

  test('forgot-password redirects to login', async ({ page }) => {
    await page.goto('/auth/forgot-password');
    await expect(page).toHaveURL(/auth\/login/);
  });

  test('quick-login works and chat is hidden', async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByRole('button', { name: /^admin$/i }).click();
    await expect(page).not.toHaveURL(/auth\/login/, { timeout: 20_000 });
    await expect(page.locator('a[href="/chat"]')).toHaveCount(0);
    await expect(page.getByTestId('demo-lockdown-badge').first()).toBeVisible();
    await page.goto('/chat');
    await expect(page).toHaveURL(/dashboard/, { timeout: 20_000 });
  });
});
