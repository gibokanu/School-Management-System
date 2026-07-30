import { Navigate, Route, Routes } from 'react-router';

import { AppShell } from '../components/AppShell.jsx';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { AdminSetupPage } from '../routes/AdminSetupPage.jsx';
import { AttendanceCorrectionsPage } from '../routes/AttendanceCorrectionsPage.jsx';
import { AttendanceRegisterPage } from '../routes/AttendanceRegisterPage.jsx';
import { AttendanceSummaryPage } from '../routes/AttendanceSummaryPage.jsx';
import { DashboardPage } from '../routes/DashboardPage.jsx';
import { LoginPage } from '../routes/LoginPage.jsx';
import { NotFoundPage } from '../routes/NotFoundPage.jsx';
import { StudentAdmissionsPage } from '../routes/StudentAdmissionsPage.jsx';
import { StudentRecordsPage } from '../routes/StudentRecordsPage.jsx';
import { ChangePasswordPage } from '../routes/ChangePasswordPage.jsx';
import { UnauthorizedPage } from '../routes/UnauthorizedPage.jsx';
import { UsersPlaceholderPage } from '../routes/UsersPlaceholderPage.jsx';
import { adminSections } from '../routes/admin-config.js';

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
        <Route
          path="students"
          element={
            <ProtectedRoute capability="student:read">
              <StudentRecordsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admissions"
          element={
            <ProtectedRoute capability="student:create">
              <StudentAdmissionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="attendance/register"
          element={
            <ProtectedRoute capability="attendance:record">
              <AttendanceRegisterPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="attendance/summary"
          element={
            <ProtectedRoute capability="attendance:read">
              <AttendanceSummaryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="attendance/corrections"
          element={
            <ProtectedRoute capability="attendance:correct">
              <AttendanceCorrectionsPage />
            </ProtectedRoute>
          }
        />
        {adminSections.map((section) => (
          <Route
            key={section.path}
            path={section.path.slice(1)}
            element={
              <ProtectedRoute capability={section.capability}>
                <AdminSetupPage />
              </ProtectedRoute>
            }
          />
        ))}
      </Route>
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="/not-found" element={<NotFoundPage />} />
      <Route path="*" element={<Navigate replace to="/not-found" />} />
    </Routes>
  );
}
