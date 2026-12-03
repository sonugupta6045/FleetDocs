import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('App shell', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders primary navigation and dashboard when authenticated', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/v1/dashboard')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                expiredCount: 0,
                expiringCount: 0,
                missingCount: 0,
                validCount: 0,
                totalCount: 0,
                needsAttention: [],
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        if (url.includes('/api/v1/activity')) {
          return Promise.resolve(
            new Response(JSON.stringify([]), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }
        if (url.includes('/api/v1/notifications')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                items: [],
                unreadCount: 0,
                page: 0,
                size: 20,
                totalElements: 0,
                totalPages: 0,
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: '1',
              name: 'FleetDocs Owner',
              email: 'user@fleetdocs.in',
              role: 'USER',
              isActive: true,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }),
    );

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Needs attention' })).toBeInTheDocument();
    expect(screen.getAllByText('FleetDocs').length).toBeGreaterThanOrEqual(1);
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Vehicles' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Drivers' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Companies' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Alerts' })).toBeInTheDocument();

    // Open notifications panel and verify outside click and Escape close it
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeInTheDocument();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).not.toBeInTheDocument();
  });
});
