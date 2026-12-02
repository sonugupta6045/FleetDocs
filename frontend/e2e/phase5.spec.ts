import { expect, test } from '@playwright/test';

const ARTIFACT_DIR =
  'C:/Users/sonu gupta/.gemini/antigravity/brain/a8715cfa-f495-49e8-be20-2ba075e448b9';

test.describe('Phase 5: Alerts, Scheduler, and Notifications', () => {
  test('Running scheduler for document expiring tomorrow creates notification and lists alert', async ({
    page,
  }) => {
    let jobRan = false;
    let unreadCount = 0;
    const notifications: {
      id: string;
      title: string;
      message: string;
      link: string;
      isRead: boolean;
      createdAt: string;
    }[] = [];

    const alerts: {
      id: string;
      documentId: string;
      section: string;
      ownerId: string;
      recordLabel: string;
      documentName: string;
      triggerType: string;
      channel: string;
      status: string;
      recipientName: string;
      recipientEmail: string;
      scheduledFor: string;
      sentAt: string | null;
      retryCount: number;
      errorMessage: string | null;
      createdAt: string;
    }[] = [];

    let lastRun: {
      id: string;
      jobName: string;
      startedAt: string;
      finishedAt: string;
      status: string;
      alertsCreated: number;
      emailsSent: number;
      errorMessage: string | null;
    } | null = null;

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

    await page.route('**/api/v1/scheduler/last-run', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(lastRun),
      });
    });

    await page.route('**/api/v1/scheduler/run', async (route) => {
      jobRan = true;
      const nowIso = new Date().toISOString();
      lastRun = {
        id: 'run-1',
        jobName: 'HOURLY_ALERT_JOB',
        startedAt: nowIso,
        finishedAt: nowIso,
        status: 'SUCCESS',
        alertsCreated: 2,
        emailsSent: 1,
        errorMessage: null,
      };
      unreadCount = 1;
      notifications.unshift({
        id: 'notif-1',
        title: 'Insurance expires in 1 days',
        message: 'Insurance (D1) — Expiry: 02 Dec 2026',
        link: '/documents/doc-1',
        isRead: false,
        createdAt: nowIso,
      });
      alerts.push(
        {
          id: 'alert-inapp',
          documentId: 'doc-1',
          section: 'VEHICLE',
          ownerId: 'v-1',
          recordLabel: 'MH 12 AB 1234',
          documentName: 'Insurance',
          triggerType: 'D1',
          channel: 'IN_APP',
          status: 'SENT',
          recipientName: 'FleetDocs Admin',
          recipientEmail: 'admin@fleetdocs.in',
          scheduledFor: nowIso,
          sentAt: nowIso,
          retryCount: 0,
          errorMessage: null,
          createdAt: nowIso,
        },
        {
          id: 'alert-email',
          documentId: 'doc-1',
          section: 'VEHICLE',
          ownerId: 'v-1',
          recordLabel: 'MH 12 AB 1234',
          documentName: 'Insurance',
          triggerType: 'D1',
          channel: 'EMAIL',
          status: 'PENDING',
          recipientName: 'FleetDocs Admin',
          recipientEmail: 'admin@fleetdocs.in',
          scheduledFor: nowIso,
          sentAt: null,
          retryCount: 0,
          errorMessage: null,
          createdAt: nowIso,
        },
      );
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(lastRun),
      });
    });

    await page.route('**/api/v1/notifications/read-all', async (route) => {
      unreadCount = 0;
      for (const n of notifications) n.isRead = true;
      await route.fulfill({ status: 204 });
    });

    await page.route('**/api/v1/notifications**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: notifications,
          unreadCount,
          page: 0,
          size: 20,
          totalElements: notifications.length,
          totalPages: 1,
        }),
      });
    });

    await page.route('**/api/v1/alerts**', async (route) => {
      const url = new URL(route.request().url());
      const tab = url.searchParams.get('tab') ?? 'upcoming';
      const items = !jobRan
        ? []
        : alerts.filter((a) =>
            tab === 'upcoming' ? a.status === 'PENDING' : a.status !== 'PENDING',
          );
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items,
          page: 0,
          size: 10,
          totalElements: items.length,
          totalPages: 1,
        }),
      });
    });

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/alerts');
    await expect(page.getByRole('heading', { name: /Alerts & Reminders/i })).toBeVisible();

    // Run scheduler job
    await page.getByRole('button', { name: /Run Scheduler Now/i }).click();
    await expect(page.getByText('Automated Compliance Scheduler Healthy')).toBeVisible();
    await expect(page.getByText('MH 12 AB 1234').first()).toBeVisible();
    await expect(page.getByText('D1').first()).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase5-alerts-upcoming.png`, fullPage: true });

    // Switch to History tab
    await page.getByRole('tab', { name: 'History' }).click();
    await expect(page.getByRole('table').getByText('Sent', { exact: true })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase5-alerts-history.png`, fullPage: true });

    // Open Notifications panel
    await page.getByRole('button', { name: 'Notifications' }).click();
    await expect(page.getByText('Insurance expires in 1 days')).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase5-notifications-panel.png`, fullPage: true });
  });
});
