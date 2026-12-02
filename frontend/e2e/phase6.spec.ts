import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ARTIFACT_DIR =
  'C:/Users/sonu gupta/.gemini/antigravity/brain/a8715cfa-f495-49e8-be20-2ba075e448b9';

test.describe('Phase 6: Settings, System pages, Empty states, and Accessibility', () => {
  test('ADMIN edits reminder days -> audit log entry appears, system pages & axe checks pass', async ({
    page,
  }) => {
    const docTypes = [
      {
        id: 'dt-1',
        name: 'Insurance',
        ownerCategory: 'VEHICLE',
        noExpiry: false,
        isMandatory: true,
        reminderDays: [30, 15, 7, 1],
        isActive: true,
        isSystem: true,
        usageCount: 2,
      },
    ];

    const auditLogs: {
      id: string;
      actorUserId: string;
      actorName: string;
      action: string;
      entityType: string;
      entityId: string;
      beforeJson: string | null;
      afterJson: string | null;
      createdAt: string;
    }[] = [];

    const schedule = {
      defaultReminderDays: [30, 15, 7, 1],
      dailySummaryTime: '08:00',
      quietHoursEnabled: true,
      quietHoursStart: '08:00',
      quietHoursEnd: '20:00',
      updatedAt: '2026-12-01T08:00:00Z',
    };

    const users = [
      {
        id: 'admin-1',
        fullName: 'FleetDocs Admin',
        email: 'admin@fleetdocs.in',
        role: 'ADMIN',
        isActive: true,
        lastLoginAt: '2026-12-01T08:00:00Z',
        createdAt: '2026-11-01T08:00:00Z',
      },
      {
        id: 'user-1',
        fullName: 'FleetDocs Owner',
        email: 'user@fleetdocs.in',
        role: 'USER',
        isActive: true,
        lastLoginAt: '2026-12-01T07:00:00Z',
        createdAt: '2026-11-01T08:00:00Z',
      },
    ];

    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'admin-1',
          name: 'FleetDocs Admin',
          email: 'admin@fleetdocs.in',
          role: 'ADMIN',
          isActive: true,
        }),
      });
    });

    await page.route('**/api/v1/notifications**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [],
          unreadCount: 0,
          page: 0,
          size: 20,
          totalElements: 0,
          totalPages: 0,
        }),
      });
    });

    await page.route('**/api/v1/dashboard**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          expiredCount: 0,
          expiringCount: 0,
          missingCount: 0,
          validCount: 0,
          totalCount: 0,
          needsAttention: [],
        }),
      });
    });

    await page.route('**/api/v1/activity', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });

    await page.route('**/api/v1/vehicles**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], page: 0, size: 10, totalElements: 0, totalPages: 0 }),
      });
    });

    await page.route('**/api/v1/drivers**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], page: 0, size: 10, totalElements: 0, totalPages: 0 }),
      });
    });

    await page.route('**/api/v1/companies**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], page: 0, size: 10, totalElements: 0, totalPages: 0 }),
      });
    });

    await page.route('**/api/v1/alerts**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], page: 0, size: 10, totalElements: 0, totalPages: 0 }),
      });
    });

    await page.route('**/api/v1/scheduler/last-run', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    });

    await page.route('**/api/v1/settings/document-types**', async (route) => {
      const req = route.request();
      if (req.method() === 'PUT') {
        const body = JSON.parse(req.postData() ?? '{}');
        const before = { ...docTypes[0] };
        docTypes[0] = { ...docTypes[0], ...body };
        auditLogs.unshift({
          id: 'aud-1',
          actorUserId: 'admin-1',
          actorName: 'FleetDocs Admin',
          action: 'UPDATE',
          entityType: 'DOCUMENT_TYPE',
          entityId: 'dt-1',
          beforeJson: JSON.stringify(before),
          afterJson: JSON.stringify(docTypes[0]),
          createdAt: '2026-12-01T09:00:00Z',
        });
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(docTypes[0]),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(docTypes),
      });
    });

    await page.route('**/api/v1/settings/alert-schedule', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(schedule),
      });
    });

    await page.route('**/api/v1/settings/users', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(users),
      });
    });

    await page.route('**/api/v1/settings/audit-logs**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: auditLogs,
          page: 0,
          size: 10,
          totalElements: auditLogs.length,
          totalPages: 1,
        }),
      });
    });

    await page.setViewportSize({ width: 1280, height: 900 });

    // 1. Settings -> Document Types: edit reminder days
    await page.goto('/settings/document-types');
    await expect(page.getByText('Admin only')).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase6-settings-document-types.png`, fullPage: true });

    await page.getByRole('button', { name: 'Edit Insurance' }).click();
    await page.getByLabel(/reminder days/i).fill('45, 30, 15, 7, 1');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('45d')).toBeVisible();

    // 2. Settings -> Alert Schedule
    await page.getByRole('link', { name: 'Alert schedule' }).click();
    await expect(page.getByRole('heading', { name: /Alert Schedule/i })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase6-settings-alert-schedule.png`, fullPage: true });

    // 3. Settings -> Users
    await page.getByRole('link', { name: 'Users' }).click();
    await expect(page.getByRole('heading', { name: /Team Members/i })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase6-settings-users.png`, fullPage: true });

    // 4. Settings -> Audit Log (verify UPDATE DOCUMENT_TYPE entry + diff panel)
    await page.getByRole('link', { name: 'Audit log' }).click();
    await expect(page.getByRole('cell', { name: 'DOCUMENT_TYPE' })).toBeVisible();
    await page.getByRole('button', { name: 'View changes' }).click();
    await expect(page.getByText(/Audit Diff/i)).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase6-settings-audit-log.png`, fullPage: true });

    // 5. System pages: 404, 500, Empty State
    await page.goto('/non-existent-route');
    await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase6-system-404.png`, fullPage: true });

    await page.goto('/error');
    await expect(page.getByRole('heading', { name: /Internal Server Error/i })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase6-system-500.png`, fullPage: true });

    await page.goto('/vehicles');
    await expect(page.getByText('No vehicles added yet')).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase6-empty-vehicles.png`, fullPage: true });

    // 6. Axe accessibility audit on main pages
    for (const path of ['/dashboard', '/vehicles', '/drivers', '/companies', '/alerts', '/settings/document-types']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      const critical = results.violations.filter((v) => v.impact === 'critical');
      expect(critical, `Critical axe violations on ${path}`).toEqual([]);
    }
  });

  test('USER cannot see Settings in navigation', async ({ page }) => {
    await page.route('**/api/v1/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'user-1',
          name: 'FleetDocs Owner',
          email: 'user@fleetdocs.in',
          role: 'USER',
          isActive: true,
        }),
      });
    });
    await page.route('**/api/v1/notifications**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], unreadCount: 0, page: 0, size: 20, totalElements: 0, totalPages: 0 }),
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

    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('link', { name: /settings/i })).toHaveCount(0);
  });
});
