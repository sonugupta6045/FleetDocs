import { expect, test } from '@playwright/test';

const ARTIFACT_DIR =
  'C:/Users/sonu gupta/.gemini/antigravity/brain/a8715cfa-f495-49e8-be20-2ba075e448b9';

test.describe('Phase 4: Renewal, history timeline, and dashboard', () => {
  test('Renew expired insurance document -> status changes to Valid and old version shows in history', async ({
    page,
  }) => {
    let docState = {
      id: 'doc-ins-1',
      section: 'VEHICLE',
      ownerId: 'v-1',
      ownerLabel: 'MH 12 AB 1234',
      documentTypeId: 'dt-ins',
      documentTypeName: 'Insurance',
      label: null,
      noExpiry: false,
      status: 'EXPIRED',
      daysLeft: -3,
      pastExpiryWarning: true,
      currentVersion: {
        id: 'ver-1',
        versionNumber: 1,
        docNumber: 'OG-23-0001',
        issueDate: '2025-11-28',
        expiryDate: '2026-11-28',
        hasFile: false,
        fileName: null,
        contentType: null,
        fileSizeBytes: null,
        sha256Hash: null,
        isCurrent: true,
        notes: 'Initial policy',
        createdBy: 'user-1',
        uploadedByName: 'FleetDocs Owner',
        createdAt: '2025-11-28T10:00:00Z',
        supersededAt: null,
        renewalGapDays: null,
        statusAtTime: 'EXPIRED',
      },
      versions: [
        {
          id: 'ver-1',
          versionNumber: 1,
          docNumber: 'OG-23-0001',
          issueDate: '2025-11-28',
          expiryDate: '2026-11-28',
          hasFile: false,
          fileName: null,
          contentType: null,
          fileSizeBytes: null,
          sha256Hash: null,
          isCurrent: true,
          notes: 'Initial policy',
          createdBy: 'user-1',
          uploadedByName: 'FleetDocs Owner',
          createdAt: '2025-11-28T10:00:00Z',
          supersededAt: null,
          renewalGapDays: null,
          statusAtTime: 'EXPIRED',
        },
      ],
      createdAt: '2025-11-28T10:00:00Z',
      updatedAt: '2025-11-28T10:00:00Z',
    };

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

    await page.route('**/api/v1/dashboard**', async (route) => {
      const isExpired = docState.status === 'EXPIRED';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          expiredCount: isExpired ? 1 : 0,
          expiringCount: 1,
          missingCount: 1,
          validCount: isExpired ? 2 : 3,
          totalCount: 5,
          needsAttention: [
            ...(isExpired
              ? [
                  {
                    documentId: 'doc-ins-1',
                    section: 'VEHICLE',
                    ownerId: 'v-1',
                    ownerLabel: 'MH 12 AB 1234',
                    ownerSubLabel: 'Truck, 9.5 T',
                    documentTypeId: 'dt-ins',
                    documentTypeName: 'Insurance',
                    status: 'EXPIRED',
                    daysLeft: -3,
                    expiryDate: '2026-11-28',
                  },
                ]
              : []),
            {
              documentId: 'doc-fit-1',
              section: 'VEHICLE',
              ownerId: 'v-2',
              ownerLabel: 'MH 14 CD 5678',
              ownerSubLabel: 'Tanker, 16 T',
              documentTypeId: 'dt-fit',
              documentTypeName: 'Fitness Certificate',
              status: 'EXPIRING',
              daysLeft: 12,
              expiryDate: '2026-12-13',
            },
            {
              documentId: null,
              section: 'DRIVER',
              ownerId: 'd-1',
              ownerLabel: 'Ramesh Patil',
              ownerSubLabel: '+919823011223',
              documentTypeId: 'dt-dl',
              documentTypeName: 'Driving Licence',
              status: 'MISSING',
              daysLeft: null,
              expiryDate: null,
            },
          ],
        }),
      });
    });

    await page.route('**/api/v1/activity', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([
          {
            id: 'act-1',
            actorName: 'FleetDocs Owner',
            action: 'CREATE',
            entityType: 'VEHICLE',
            entityId: 'v-1',
            summary: 'FleetDocs Owner added a vehicle',
            createdAt: '2026-12-01T08:00:00Z',
          },
        ]),
      });
    });

    await page.route('**/api/v1/documents/doc-ins-1/renewals', async (route) => {
      const newVer = {
        id: 'ver-2',
        versionNumber: 2,
        docNumber: 'OG-26-9999',
        issueDate: '2026-12-01',
        expiryDate: '2027-12-01',
        hasFile: false,
        fileName: null,
        contentType: null,
        fileSizeBytes: null,
        sha256Hash: null,
        isCurrent: true,
        notes: 'Renewed policy',
        createdBy: 'user-1',
        uploadedByName: 'FleetDocs Owner',
        createdAt: '2026-12-01T09:00:00Z',
        supersededAt: null,
        renewalGapDays: 3,
        statusAtTime: 'VALID',
      };
      const oldVer = {
        ...docState.versions[0],
        isCurrent: false,
        supersededAt: '2026-12-01T09:00:00Z',
        statusAtTime: 'EXPIRED',
      };
      docState = {
        ...docState,
        status: 'VALID',
        daysLeft: 365,
        pastExpiryWarning: false,
        currentVersion: newVer,
        versions: [newVer, oldVer],
      };
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(docState),
      });
    });

    await page.route('**/api/v1/documents/doc-ins-1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(docState),
      });
    });

    // 1. Dashboard desktop & mobile screenshot
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Needs attention' })).toBeVisible();
    await expect(page.getByText('Expired 3d ago')).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase4-dashboard.png`, fullPage: true });

    // 2. Click Renew on the expired Insurance document
    await page.getByRole('link', { name: 'Renew' }).first().click();
    await expect(page.getByRole('heading', { name: /Renew Insurance/i })).toBeVisible();

    await page.getByLabel(/new document \/ policy number/i).fill('OG-26-9999');
    await page.getByLabel(/new issue date/i).fill('2026-12-01');
    await page.getByLabel(/new expiry date/i).fill('2027-12-01');
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase4-renew-form.png`, fullPage: true });

    await page.getByRole('button', { name: /renew document/i }).click();
    await expect(page.getByText('Renew this document?')).toBeVisible();
    await page.getByRole('button', { name: /confirm & renew/i }).click();

    // 3. Document detail now shows Valid and both Version 2 (Current) & Version 1 (Expired)
    await expect(page.getByText('Valid').first()).toBeVisible();
    await expect(page.getByText('Version 2')).toBeVisible();
    await expect(page.getByText('Version 1')).toBeVisible();
    await expect(page.getByText('Current', { exact: true })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase4-history-timeline.png`, fullPage: true });

    // 4. Mobile 375px dashboard check
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Needs attention' })).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase4-dashboard-mobile.png`, fullPage: true });
  });
});
