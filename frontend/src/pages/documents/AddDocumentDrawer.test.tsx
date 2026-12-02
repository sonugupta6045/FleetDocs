import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AddDocumentDrawer } from './AddDocumentDrawer';

const DOC_TYPES = [
  {
    id: 'dt-1',
    name: 'Insurance',
    ownerCategory: 'VEHICLE' as const,
    noExpiry: false,
    reminderDays: [30, 15, 7, 1],
    isActive: true,
    isSystem: true,
  },
];

describe('AddDocumentDrawer', () => {
  it('disables expiry date when No expiry is checked and validates date range', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AddDocumentDrawer
          open={true}
          section="VEHICLE"
          ownerId="v-1"
          ownerLabel="MH 12 AB 1234"
          documentTypes={DOC_TYPES}
          onClose={vi.fn()}
          onSaved={vi.fn()}
        />
      </MemoryRouter>,
    );

    const issueInput = screen.getByLabelText(/issue date/i);
    const expiryInput = screen.getByLabelText(/expiry date/i);

    await user.type(issueInput, '2026-12-10');
    await user.type(expiryInput, '2026-12-01');
    await user.click(screen.getByRole('button', { name: /save document/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/expiry date cannot be earlier than issue date/i),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByLabelText(/no expiry/i));
    expect(expiryInput).toBeDisabled();
  });

  it('shows Save anyway confirmation when expiry date is in the past', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AddDocumentDrawer
          open={true}
          section="VEHICLE"
          ownerId="v-1"
          ownerLabel="MH 12 AB 1234"
          documentTypes={DOC_TYPES}
          onClose={vi.fn()}
          onSaved={vi.fn()}
        />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText(/expiry date/i), '2020-01-15');
    await user.click(screen.getByRole('button', { name: /save document/i }));

    await waitFor(() => {
      expect(screen.getByText(/expiry date is in the past\. save anyway\?/i)).toBeInTheDocument();
    });
  });
});
