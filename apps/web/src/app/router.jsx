import { useEffect, useState } from 'react';

import { AppShell } from '../components/AppShell.jsx';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { DashboardPage } from '../routes/DashboardPage.jsx';
import { LoginPage } from '../routes/LoginPage.jsx';
import { NotFoundPage } from '../routes/NotFoundPage.jsx';
import { routeMap } from './navigation.js';

function useCurrentPath() {
  const [path, setPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const handleNavigation = () => setPath(window.location.pathname);
    window.addEventListener('popstate', handleNavigation);
    window.addEventListener('ssms:navigate', handleNavigation);
    return () => {
      window.removeEventListener('popstate', handleNavigation);
      window.removeEventListener('ssms:navigate', handleNavigation);
    };
  }, []);

  return path;
}

export function AppRouter() {
  const path = useCurrentPath();

  if (path === routeMap.login) {
    return <LoginPage />;
  }

  if (path === routeMap.dashboard) {
    return (
      <ProtectedRoute>
        <AppShell>
          <DashboardPage />
        </AppShell>
      </ProtectedRoute>
    );
  }

  return <NotFoundPage />;
}
