import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { App } from '../app/App.jsx';
import { AuthContext } from '../app/auth.js';
import { AppRouter } from '../app/router.jsx';
import { AppShell } from '../components/AppShell.jsx';
import { ErrorBoundary } from '../components/ErrorBoundary.jsx';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { DashboardPage } from '../routes/DashboardPage.jsx';
import { LoginPage } from '../routes/LoginPage.jsx';
import { NotFoundPage } from '../routes/NotFoundPage.jsx';

function setPath(path) {
  window.history.pushState({}, '', path);
}

describe('frontend foundation', () => {
  it('application renders', () => {
    setPath('/');
    render(<App />);
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('login placeholder renders', () => {
    render(<LoginPage />);
    expect(screen.getByLabelText(/email or phone/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in placeholder/i })).toBeInTheDocument();
  });

  it('protected route redirects unauthenticated users', () => {
    render(
      <ProtectedRoute>
        <DashboardPage />
      </ProtectedRoute>,
    );

    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('dashboard placeholder renders for mocked authenticated state', () => {
    render(
      <AuthContext.Provider value={{ isAuthenticated: true }}>
        <ProtectedRoute>
          <AppShell>
            <DashboardPage />
          </AppShell>
        </ProtectedRoute>
      </AuthContext.Provider>,
    );

    expect(screen.getByRole('heading', { name: /dashboard placeholder/i })).toBeInTheDocument();
  });

  it('app router renders not found for unknown paths', () => {
    setPath('/missing');
    render(<AppRouter />);
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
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
