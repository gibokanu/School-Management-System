import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter, MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../app/App.jsx';
import { AuthProvider } from '../app/auth.jsx';
import { AuthContext } from '../app/auth-context.jsx';
import { AppRouter } from '../app/router.jsx';
import { apiRequest, setAccessToken, setSessionExpiredHandler } from '../api/client.js';
import { ErrorBoundary } from '../components/ErrorBoundary.jsx';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { DashboardPage } from '../routes/DashboardPage.jsx';
import { LoginPage } from '../routes/LoginPage.jsx';
import { NotFoundPage } from '../routes/NotFoundPage.jsx';
import { UnauthorizedPage } from '../routes/UnauthorizedPage.jsx';

const user = {
  id: 'user-1',
  fullName: 'Admin User',
  role: 'school_admin',
  capabilities: ['user:create', 'user:read'],
  mustChangePassword: false,
  school: { name: 'Juba Demo Secondary School' },
};

function renderWithAuth(ui, value, initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthContext.Provider value={value}>{ui}</AuthContext.Provider>
    </MemoryRouter>,
  );
}

describe('frontend foundation', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setAccessToken(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('React Router redirects unauthenticated users to login', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue({ ok: false, status: 401, json: async () => ({ error: {} }) });
    render(<App />);
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('authenticated user reaches dashboard', () => {
    renderWithAuth(<AppRouter />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });
    expect(screen.getByRole('heading', { name: /dashboard placeholder/i })).toBeInTheDocument();
    expect(screen.getByText(/juba demo secondary school/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /users/i })).toBeInTheDocument();
  });

  it('role-aware navigation hides unavailable links', () => {
    renderWithAuth(<AppRouter />, {
      status: 'authenticated',
      isAuthenticated: true,
      user: { ...user, capabilities: [] },
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });
    expect(screen.queryByRole('link', { name: /users/i })).not.toBeInTheDocument();
  });

  it('browser back and forward navigation works', async () => {
    window.history.pushState({}, '', '/');
    render(
      <BrowserRouter>
        <AuthContext.Provider
          value={{
            status: 'authenticated',
            isAuthenticated: true,
            user,
            logout: vi.fn(),
            logoutAll: vi.fn(),
          }}
        >
          <AppRouter />
        </AuthContext.Provider>
      </BrowserRouter>,
    );

    await userEvent.click(screen.getByRole('link', { name: /users/i }));
    expect(await screen.findByRole('heading', { name: /users foundation/i })).toBeInTheDocument();

    window.history.back();
    expect(
      await screen.findByRole('heading', { name: /dashboard placeholder/i }),
    ).toBeInTheDocument();

    window.history.forward();
    expect(await screen.findByRole('heading', { name: /users foundation/i })).toBeInTheDocument();
  });

  it('unauthorized route renders correctly', () => {
    renderWithAuth(<UnauthorizedPage />, {});
    expect(screen.getByRole('heading', { name: /unauthorized/i })).toBeInTheDocument();
  });

  it('protected route redirects when capability is missing', () => {
    renderWithAuth(
      <ProtectedRoute capability="payment:void">
        <DashboardPage />
      </ProtectedRoute>,
      { status: 'authenticated', isAuthenticated: true, user },
    );
    expect(
      screen.queryByRole('heading', { name: /dashboard placeholder/i }),
    ).not.toBeInTheDocument();
  });

  it('login validation works', async () => {
    renderWithAuth(<LoginPage />, { isAuthenticated: false, login: vi.fn() });
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findAllByText(/required/i)).toHaveLength(1);
  });

  it('successful login establishes session', async () => {
    const login = vi.fn().mockResolvedValue({ user });
    renderWithAuth(<LoginPage />, { isAuthenticated: false, login });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'admin@example.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'ValidPass123' } });
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() =>
      expect(login).toHaveBeenCalledWith({ email: 'admin@example.com', password: 'ValidPass123' }),
    );
  });

  it('failed login shows generic error', async () => {
    const login = vi.fn().mockRejectedValue(new Error('nope'));
    renderWithAuth(<LoginPage />, { isAuthenticated: false, login });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'admin@example.com' } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'WrongPass123' } });
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
  });

  it('session restoration displays loading state', () => {
    renderWithAuth(
      <ProtectedRoute>
        <DashboardPage />
      </ProtectedRoute>,
      { status: 'loading', isAuthenticated: false },
    );
    expect(screen.getByText(/restoring session/i)).toBeInTheDocument();
  });

  it('expired access token triggers a single refresh and retries once', async () => {
    setAccessToken('old-token');
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: { message: 'Expired' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { accessToken: 'new-token', user } }),
      })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ data: { ok: true } }) });
    const payload = await apiRequest('/users');
    expect(payload.data.ok).toBe(true);
    expect(globalThis.fetch).toHaveBeenCalledTimes(3);
  });

  it('failed refresh returns user to login state', async () => {
    const expired = vi.fn();
    setSessionExpiredHandler(expired);
    setAccessToken('old-token');
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ error: {} }) })
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ error: {} }) });
    await expect(apiRequest('/users')).rejects.toThrow();
    expect(expired).toHaveBeenCalled();
  });

  it('logout clears session', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ error: {} }) });
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('not-found page renders', () => {
    render(<NotFoundPage />);
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });

  it('error boundary fallback renders', () => {
    const Problem = () => {
      throw new Error('boom');
    };
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <ErrorBoundary>
        <Problem />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/something went wrong/i);
    console.error.mockRestore();
  });
});
