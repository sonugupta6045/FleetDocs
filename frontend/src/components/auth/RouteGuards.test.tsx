import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '@/App';
import { AuthProvider } from '@/lib/auth';

function renderWithRoute(initialRoute: string, fetchImpl: typeof fetch) {
  vi.stubGlobal('fetch', fetchImpl);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Route guards', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('redirects unauthenticated users to /login', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ code: 'UNAUTHORIZED', message: 'Auth required', fieldErrors: [] }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    renderWithRoute('/dashboard', fetchMock);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
    });
  });

  it('shows Access restricted and hides Settings link for USER role', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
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

    renderWithRoute('/settings', fetchMock);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Access restricted' })).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: 'Go to Dashboard' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /settings/i })).not.toBeInTheDocument();
  });

  it('allows ADMIN role to view Settings and shows Settings link', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: '2',
          name: 'FleetDocs Admin',
          email: 'admin@fleetdocs.in',
          role: 'ADMIN',
          isActive: true,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderWithRoute('/settings', fetchMock);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /settings/i })).toBeInTheDocument();
  });

  it('shows Account inactive page when session returns ACCOUNT_INACTIVE', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'ACCOUNT_INACTIVE',
          message: 'Account inactive',
          fieldErrors: [],
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderWithRoute('/dashboard', fetchMock);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Account inactive' })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Back to login' })).toBeInTheDocument();
  });
});
