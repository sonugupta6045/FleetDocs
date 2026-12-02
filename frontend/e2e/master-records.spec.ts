import { expect, test } from '@playwright/test';

const ARTIFACT_DIR =
  'C:/Users/sonu gupta/.gemini/antigravity/brain/a8715cfa-f495-49e8-be20-2ba075e448b9';

test.describe('Phase 2: Master records (Vehicles, Drivers, Companies)', () => {
  test('Vehicles add/normalize/display, Drivers, and Companies lists & details at desktop and 375px', async ({
    page,
  }) => {
    const vehicles = [
      {
        id: 'v-1',
        vehicleNumber: 'MH14CD5678',
        displayNumber: 'MH 14 CD 5678',
        vehicleType: 'Tanker',
        capacityTons: 16.0,
        makeModel: 'BharatBenz 2823C',
        year: 2023,
        isActive: true,
        deletedAt: null,
        createdAt: '2026-11-01T10:00:00Z',
        updatedAt: '2026-11-01T10:00:00Z',
      },
    ];

    const drivers = [
      {
        id: 'd-1',
        fullName: 'Ramesh Patil',
        phone: '+919823011223',
        displayPhone: '+91 98230 11223',
        licenseNumber: 'MH12 20180045123',
        address: 'Plot 42, Transport Nagar, Nigdi, Pune 411044',
        isActive: true,
        deletedAt: null,
        createdAt: '2026-11-01T10:00:00Z',
        updatedAt: '2026-11-01T10:00:00Z',
      },
      {
        id: 'd-2',
        fullName: 'Ramesh Patil',
        phone: '+919845033445',
        displayPhone: '+91 98450 33445',
        licenseNumber: 'KA01 20190088210',
        address: 'Bengaluru East',
        isActive: true,
        deletedAt: null,
        createdAt: '2026-11-01T10:00:00Z',
        updatedAt: '2026-11-01T10:00:00Z',
      },
    ];

    const companies = [
      {
        id: 'c-1',
        name: 'Sai Logistics Pvt Ltd',
        gstNumber: '27AABCS1234A1Z5',
        contactName: 'Rajesh Sharma',
        phone: '+919822144552',
        displayPhone: '+91 98221 44552',
        email: 'rajesh@sailogistics.in',
        address: 'Plot B-14, MIDC Bhosari, Industrial Estate, Pune, Maharashtra 411026',
        isActive: true,
        deletedAt: null,
        createdAt: '2026-11-01T10:00:00Z',
        updatedAt: '2026-11-01T10:00:00Z',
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

    await page.route('**/api/v1/vehicles**', async (route) => {
      const req = route.request();
      const url = req.url();
      if (req.method() === 'POST' && !url.endsWith('/restore')) {
        const body = JSON.parse(req.postData() ?? '{}');
        const normalized = String(body.vehicleNumber).replace(/[\s-]+/g, '').toUpperCase();
        const match = normalized.match(/^([A-Z]{2})(\d{2})([A-Z]{1,3})(\d{4})$/);
        const display = match
          ? `${match[1]} ${match[2]} ${match[3]} ${match[4]}`
          : normalized;
        const created = {
          id: 'v-new',
          vehicleNumber: normalized,
          displayNumber: display,
          vehicleType: body.vehicleType,
          capacityTons: body.capacityUnit === 'KG' ? Number(body.capacity) / 1000 : Number(body.capacity),
          makeModel: body.makeModel ?? null,
          year: body.year ?? null,
          isActive: body.isActive ?? true,
          deletedAt: null,
          createdAt: '2026-12-01T08:00:00Z',
          updatedAt: '2026-12-01T08:00:00Z',
        };
        vehicles.unshift(created);
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(created),
        });
        return;
      }

      if (req.method() === 'GET' && /\/api\/v1\/vehicles\/[^/?]+$/.test(url)) {
        const id = url.split('/').pop();
        const found = vehicles.find((v) => v.id === id);
        await route.fulfill({
          status: found ? 200 : 404,
          contentType: 'application/json',
          body: JSON.stringify(found ?? { code: 'VEHICLE_NOT_FOUND', message: 'Not found', fieldErrors: [] }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: vehicles,
          page: 0,
          size: 10,
          totalElements: vehicles.length,
          totalPages: 1,
        }),
      });
    });

    await page.route('**/api/v1/drivers**', async (route) => {
      const url = route.request().url();
      if (/\/api\/v1\/drivers\/[^/?]+$/.test(url)) {
        const id = url.split('/').pop();
        const found = drivers.find((d) => d.id === id);
        await route.fulfill({
          status: found ? 200 : 404,
          contentType: 'application/json',
          body: JSON.stringify(found ?? {}),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: drivers,
          page: 0,
          size: 10,
          totalElements: drivers.length,
          totalPages: 1,
        }),
      });
    });

    await page.route('**/api/v1/companies**', async (route) => {
      const url = route.request().url();
      if (/\/api\/v1\/companies\/[^/?]+$/.test(url)) {
        const id = url.split('/').pop();
        const found = companies.find((c) => c.id === id);
        await route.fulfill({
          status: found ? 200 : 404,
          contentType: 'application/json',
          body: JSON.stringify(found ?? {}),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: companies,
          page: 0,
          size: 10,
          totalElements: companies.length,
          totalPages: 1,
        }),
      });
    });

    // 1. Vehicles list & add with lowercase, spaces, and hyphen
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/vehicles');
    await expect(page.getByRole('heading', { name: 'Vehicles' })).toBeVisible();

    await page.getByRole('button', { name: /\+ Add vehicle/i }).click();
    await page.getByLabel(/vehicle number/i).fill('mh 12-ab 1234');
    await page.getByLabel(/make & model/i).fill('Tata LPT 1613');
    await page.getByLabel(/payload capacity/i).fill('9.5');
    await page.getByRole('button', { name: /save vehicle/i }).click();

    await expect(page.getByRole('link', { name: 'MH 12 AB 1234' }).first()).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase2-vehicles-list.png`, fullPage: true });

    // Vehicle detail
    await page.getByRole('link', { name: 'MH 12 AB 1234' }).first().click();
    await expect(page.getByText('MH 12 AB 1234').first()).toBeVisible();
    await page.getByRole('tab', { name: 'Overview' }).click();
    await expect(page.getByText('Normalized: MH12AB1234')).toBeVisible();
    await page.getByRole('tab', { name: /documents/i }).click();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase2-vehicle-detail.png`, fullPage: true });

    // 2. Drivers list & detail
    await page.goto('/drivers');
    await expect(page.getByRole('heading', { name: 'Drivers' })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase2-drivers-list.png`, fullPage: true });

    await page.getByRole('link', { name: 'Ramesh Patil' }).first().click();
    await expect(page.locator('a[href="tel:+919823011223"]').first()).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase2-driver-detail.png`, fullPage: true });

    // 3. Companies list & detail (Sai Logistics Pvt Ltd)
    await page.goto('/companies');
    await expect(page.getByRole('heading', { name: 'Companies' })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase2-companies-list.png`, fullPage: true });

    await page.getByRole('link', { name: 'Sai Logistics Pvt Ltd' }).first().click();
    await expect(page.getByRole('heading', { name: 'Sai Logistics Pvt Ltd' })).toBeVisible();
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase2-company-detail.png`, fullPage: true });

    // 4. Mobile 375px check (no horizontal scroll)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/vehicles');
    await expect(page.getByRole('heading', { name: 'Vehicles' })).toBeVisible();
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
    await page.screenshot({ path: `${ARTIFACT_DIR}/phase2-vehicles-mobile.png`, fullPage: true });
  });
});
