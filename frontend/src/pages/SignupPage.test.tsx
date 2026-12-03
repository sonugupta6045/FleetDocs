import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/lib/auth';
import { SignupPage } from './SignupPage';

function renderSignupPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/signup']}>
        <AuthProvider>
          <Routes>
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/dashboard" element={<div>Dashboard</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('SignupPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('validates phone number and password match, and shows inline error when email already exists', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/v1/auth/me')) {
          return Promise.resolve(new Response(null, { status: 401 }));
        }
        if (url.includes('/api/v1/auth/signup')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                code: 'EMAIL_EXISTS',
                message: 'An account with this email already exists',
                fieldErrors: [{ field: 'email', message: 'An account with this email already exists' }],
              }),
              { status: 409, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        return Promise.resolve(new Response(null, { status: 404 }));
      }),
    );

    renderSignupPage();

    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Rajesh Sharma' } });
    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'rajesh@transport.in' },
    });
    fireEvent.change(screen.getByLabelText('Mobile Number'), { target: { value: '12345' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password@123' } });
    fireEvent.change(screen.getByLabelText('Confirm Password'), {
      target: { value: 'Mismatch@123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Enter a valid 10-digit mobile number')).toBeInTheDocument();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Mobile Number'), { target: { value: '9820011223' } });
    fireEvent.change(screen.getByLabelText('Confirm Password'), {
      target: { value: 'Password@123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByText('An account with this email already exists'),
    ).toBeInTheDocument();
  });
});
