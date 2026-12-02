import { expect, test } from '@playwright/test';

const ARTIFACT_DIR =
  'C:/Users/sonu gupta/.gemini/antigravity/brain/fa26cf6c-3ad9-4d7e-b286-41645e7b4190';

test.describe('Role-based access control', () => {
  test('USER logging in and opening /settings by URL sees Access restricted', async ({ page }) => {
    let loggedIn = false;

    await page.route('**/api/v1/auth/me', async (route) => {
      if (!loggedIn) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
            fieldErrors: [],
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: '11111111-1111-1111-1111-111111111111',
          name: 'FleetDocs Owner',
          email: 'user@fleetdocs.in',
          role: 'USER',
          isActive: true,
        }),
      });
    });

    await page.route('**/api/v1/auth/login', async (route) => {
      loggedIn = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: '11111111-1111-1111-1111-111111111111',
          name: 'FleetDocs Owner',
          email: 'user@fleetdocs.in',
          role: 'USER',
          isActive: true,
        }),
      });
    });

    await page.route('**/api/v1/dashboard**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ expiredCount: 0, expiringCount: 0, missingCount: 0, validCount: 0, totalCount: 0, needsAttention: [] }),
      });
    });

    await page.route('**/api/v1/activity', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.route('**/api/v1/notifications**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], unreadCount: 0, page: 0, size: 20, totalElements: 0, totalPages: 0 }),
      });
    });

    await page.goto('/login');
    await expect(page.getByRole('button', { name: /log in/i })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase1-login.png`, fullPage: true });

    await page.getByLabel('Email').fill('user@fleetdocs.in');
    await page.getByLabel('Password', { exact: true }).fill('UserPass@123');
    await page.getByRole('button', { name: /log in/i }).click();

    await expect(page.getByRole('heading', { name: 'Needs attention' })).toBeVisible();
    await expect(page.getByRole('link', { name: /settings/i })).toHaveCount(0);

    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: 'Access restricted' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to Dashboard' })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase1-access-restricted.png`, fullPage: true });
  });

  test('Inactive account sees Account inactive page', async ({ page }) => {
    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 'ACCOUNT_INACTIVE',
          message: 'Your account is inactive. Please contact your administrator.',
          fieldErrors: [],
        }),
      });
    });

    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Account inactive' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back to login' })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase1-account-inactive.png`, fullPage: true });
  });
});
