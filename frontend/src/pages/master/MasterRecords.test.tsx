import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api';
import { formatPhoneDisplay, formatVehicleNumber, normalizeVehicleNumber } from '@/lib/format';
import { CompanyFormDrawer } from '@/pages/companies/CompanyFormDrawer';
import { DriverFormDrawer } from '@/pages/drivers/DriverFormDrawer';
import { VehicleFormDrawer } from '@/pages/vehicles/VehicleFormDrawer';

const createVehicleMock = vi.fn();
vi.mock('@/lib/vehicles', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/vehicles')>();
  return {
    ...actual,
    createVehicle: (...args: unknown[]) => createVehicleMock(...args),
  };
});

describe('Format utilities', () => {
  it('normalizes and formats Indian vehicle numbers', () => {
    expect(normalizeVehicleNumber('mh 12-ab 1234')).toBe('MH12AB1234');
    expect(formatVehicleNumber('MH12AB1234')).toBe('MH 12 AB 1234');
  });

  it('formats Indian phone numbers', () => {
    expect(formatPhoneDisplay('+919823011223')).toBe('+91 98230 11223');
  });
});

describe('Master record form validation', () => {
  it('shows inline duplicate error when backend returns VEHICLE_EXISTS', async () => {
    createVehicleMock.mockRejectedValueOnce(
      new ApiError(409, {
        code: 'VEHICLE_EXISTS',
        message: 'This vehicle already exists in your fleet registry',
        fieldErrors: [
          {
            field: 'vehicleNumber',
            message: 'This vehicle already exists in your fleet registry',
          },
        ],
      }),
    );

    const user = userEvent.setup();
    render(
      <VehicleFormDrawer open={true} onClose={vi.fn()} onSaved={vi.fn()} />,
    );

    await user.type(screen.getByLabelText(/vehicle number/i), 'mh 12-ab 1234');
    await user.type(screen.getByLabelText(/payload capacity/i), '9.5');
    await user.click(screen.getByRole('button', { name: /save vehicle/i }));

    await waitFor(() => {
      expect(
        screen.getByText('This vehicle already exists in your fleet registry'),
      ).toBeInTheDocument();
    });
  });

  it('validates 10-digit phone number in DriverFormDrawer', async () => {
    const user = userEvent.setup();
    render(
      <DriverFormDrawer open={true} onClose={vi.fn()} onSaved={vi.fn()} />,
    );

    await user.type(screen.getByLabelText(/driver name/i), 'Ramesh Patil');
    await user.type(screen.getByLabelText(/phone number/i), '12345');
    await user.click(screen.getByRole('button', { name: /save driver/i }));

    await waitFor(() => {
      expect(screen.getByText(/exactly 10 digits/i)).toBeInTheDocument();
    });
  });

  it('validates 15-character GSTIN in CompanyFormDrawer', async () => {
    const user = userEvent.setup();
    render(
      <CompanyFormDrawer open={true} onClose={vi.fn()} onSaved={vi.fn()} />,
    );

    await user.type(screen.getByLabelText(/gstin/i), 'INVALID');
    await user.type(screen.getByLabelText(/company name/i), 'Sai Logistics Pvt Ltd');
    await user.click(screen.getByRole('button', { name: /save company/i }));

    await waitFor(() => {
      expect(screen.getByText(/valid 15-character gstin/i)).toBeInTheDocument();
    });
  });
});
