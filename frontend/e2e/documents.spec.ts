import { expect, test } from '@playwright/test';

const ARTIFACT_DIR =
  'C:/Users/sonu gupta/.gemini/antigravity/brain/a8715cfa-f495-49e8-be20-2ba075e448b9';

test.describe('Phase 3: Document upload, validation, and detail view', () => {
  test('Rejects 12 MB file and renamed non-PDF, accepts valid PDF and renders Document Detail', async ({
    page,
  }) => {
    const vehicle = {
      id: 'v-1',
      vehicleNumber: 'MH12AB1234',
      displayNumber: 'MH 12 AB 1234',
      vehicleType: 'Truck',
      capacityTons: 9.5,
      makeModel: 'Tata LPT 1613',
      year: 2022,
      isActive: true,
      deletedAt: null,
      createdAt: '2026-11-01T10:00:00Z',
      updatedAt: '2026-11-01T10:00:00Z',
    };

    const docTypes = [
      {
        id: 'dt-rc',
        name: 'Registration Certificate (RC)',
        ownerCategory: 'VEHICLE',
        noExpiry: false,
        reminderDays: [30, 15, 7, 1],
        isActive: true,
        isSystem: true,
      },
      {
        id: 'dt-ins',
        name: 'Insurance',
        ownerCategory: 'VEHICLE',
        noExpiry: false,
        reminderDays: [30, 15, 7, 1],
        isActive: true,
        isSystem: true,
      },
    ];

    const docs: unknown[] = [];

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

    await page.route('**/api/v1/vehicles/v-1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(vehicle),
      });
    });

    await page.route('**/api/v1/document-types**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(docTypes),
      });
    });

    await page.route('**/api/v1/documents**', async (route) => {
      const req = route.request();
      const url = req.url();

      if (req.method() === 'POST') {
        const bodyBuffer = req.postDataBuffer() ?? Buffer.from('');
        const bodyText = bodyBuffer.toString('latin1');
        // Detect if the uploaded file is NOT a real %PDF
        if (!bodyText.includes('%PDF')) {
          await route.fulfill({
            status: 400,
            contentType: 'application/json',
            body: JSON.stringify({
              code: 'FILE_TYPE_NOT_ALLOWED',
              message: 'Only PDF, JPG, and PNG files are allowed',
              fieldErrors: [
                { field: 'file', message: 'Only PDF, JPG, and PNG files are allowed' },
              ],
            }),
          });
          return;
        }

        const created = {
          id: 'doc-1',
          section: 'VEHICLE',
          ownerId: 'v-1',
          ownerLabel: 'MH 12 AB 1234',
          documentTypeId: 'dt-ins',
          documentTypeName: 'Insurance',
          label: null,
          noExpiry: false,
          status: 'VALID',
          daysLeft: 120,
          pastExpiryWarning: false,
          currentVersion: {
            id: 'ver-1',
            versionNumber: 1,
            docNumber: 'OG-24-1902-0001',
            issueDate: '2026-12-01',
            expiryDate: '2027-03-31',
            hasFile: true,
            fileName: 'valid-insurance.pdf',
            contentType: 'application/pdf',
            fileSizeBytes: 128,
            sha256Hash: 'abc123',
            isCurrent: true,
            notes: 'Comprehensive policy',
            createdBy: 'user-1',
            createdAt: '2026-12-01T08:30:00Z',
          },
          versions: [
            {
              id: 'ver-1',
              versionNumber: 1,
              docNumber: 'OG-24-1902-0001',
              issueDate: '2026-12-01',
              expiryDate: '2027-03-31',
              hasFile: true,
              fileName: 'valid-insurance.pdf',
              contentType: 'application/pdf',
              fileSizeBytes: 128,
              sha256Hash: 'abc123',
              isCurrent: true,
              notes: 'Comprehensive policy',
              createdBy: 'user-1',
              createdAt: '2026-12-01T08:30:00Z',
            },
          ],
          createdAt: '2026-12-01T08:30:00Z',
          updatedAt: '2026-12-01T08:30:00Z',
        };
        docs.push(created);
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(created),
        });
        return;
      }

      if (url.includes('/versions/ver-1/file')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/pdf',
          body: Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n'),
        });
        return;
      }

      if (/\/api\/v1\/documents\/doc-1$/.test(url)) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(docs[0]),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(docs),
      });
    });

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/vehicles/v-1');
    await expect(page.getByText('Insurance')).toBeVisible();

    await page.getByRole('button', { name: /\+ Upload Document/i }).click();
    await expect(page.getByRole('heading', { name: 'Add Document' })).toBeVisible();
    await page.getByLabel(/document type/i).selectOption('dt-ins');

    const fileInput = page.locator('input[aria-label="Upload document file"]');

    // 1. 12 MB file rejected inline
    const twelveMbBuffer = Buffer.alloc(12 * 1024 * 1024, 0x41);
    await fileInput.setInputFiles({
      name: 'huge.pdf',
      mimeType: 'application/pdf',
      buffer: twelveMbBuffer,
    });
    await expect(page.getByText(/exceeds maximum allowed size of 10 MB/i)).toBeVisible();

    // 2. Renamed non-PDF (MZ executable bytes named fake.pdf) rejected
    await fileInput.setInputFiles({
      name: 'fake.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]),
    });
    await page.getByLabel(/document number/i).fill('OG-24-1902-0001');
    await page.getByLabel(/issue date/i).fill('2026-12-01');
    await page.getByLabel(/expiry date/i).fill('2027-03-31');
    await page.getByRole('button', { name: /save document/i }).click();
    await expect(page.getByText(/Only PDF, JPG, and PNG files are allowed/i)).toBeVisible();

    // 3. Valid PDF accepted
    await fileInput.setInputFiles({
      name: 'valid-insurance.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n'),
    });
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase3-add-document.png`, fullPage: true });
    await page.getByRole('button', { name: /save document/i }).click();

    await expect(page.getByRole('link', { name: /view document/i })).toBeVisible();
    await page.getByRole('link', { name: /view document/i }).click();

    await expect(page.getByRole('heading', { name: 'Insurance' })).toBeVisible();
    await expect(page.getByText('Version 1')).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase3-document-detail.png`, fullPage: true });
  });
});
