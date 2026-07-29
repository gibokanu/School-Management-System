import { Navigate, Route, Routes } from 'react-router';

import { AppShell } from '../components/AppShell.jsx';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { DashboardPage } from '../routes/DashboardPage.jsx';
import { LoginPage } from '../routes/LoginPage.jsx';
import { NotFoundPage } from '../routes/NotFoundPage.jsx';
import { ChangePasswordPage } from '../routes/ChangePasswordPage.jsx';
import { UnauthorizedPage } from '../routes/UnauthorizedPage.jsx';
import { UsersPlaceholderPage } from '../routes/UsersPlaceholderPage.jsx';

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
        <Route
          path="users"
          element={
            <ProtectedRoute capability="user:read">
              <UsersPlaceholderPage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="/not-found" element={<NotFoundPage />} />
      <Route path="*" element={<Navigate replace to="/not-found" />} />
    </Routes>
  );
}
