import { Navigate, Route, Routes } from 'react-router';

import { AppShell } from '../components/AppShell.jsx';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { AdminSetupPage } from '../routes/AdminSetupPage.jsx';
import { AcademicAnalyticsPage } from '../routes/AcademicAnalyticsPage.jsx';
import { AcademicProgressionPage } from '../routes/AcademicProgressionPage.jsx';
import { AssessmentDefinitionsPage } from '../routes/AssessmentDefinitionsPage.jsx';
import { AttendanceCorrectionsPage } from '../routes/AttendanceCorrectionsPage.jsx';
import { AttendanceRegisterPage } from '../routes/AttendanceRegisterPage.jsx';
import { AttendanceSummaryPage } from '../routes/AttendanceSummaryPage.jsx';
import { DashboardPage } from '../routes/DashboardPage.jsx';
import { FeeAccountsPage } from '../routes/FeeAccountsPage.jsx';
import { FeeStructuresPage } from '../routes/FeeStructuresPage.jsx';
import { FinanceDashboardPage } from '../routes/FinanceDashboardPage.jsx';
import { LoginPage } from '../routes/LoginPage.jsx';
import { MarksCorrectionsPage } from '../routes/MarksCorrectionsPage.jsx';
import { MarksEntryPage } from '../routes/MarksEntryPage.jsx';
import { MarksReviewPage } from '../routes/MarksReviewPage.jsx';
import { NotFoundPage } from '../routes/NotFoundPage.jsx';
import { OperationalDashboardPage } from '../routes/OperationalDashboardPage.jsx';
import { PaymentsPage } from '../routes/PaymentsPage.jsx';
import { PlatformAdminPage } from '../routes/PlatformAdminPage.jsx';
import { ReportCardsPage } from '../routes/ReportCardsPage.jsx';
import { ReportingCenterPage } from '../routes/ReportingCenterPage.jsx';
import { ResultsWorkflowPage } from '../routes/ResultsWorkflowPage.jsx';
import { SchoolProfilePage } from '../routes/SchoolProfilePage.jsx';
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
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
        <Route path="our-school" element={<SchoolProfilePage />} />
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
        <Route
          path="finance/dashboard"
          element={
            <ProtectedRoute capability="finance:reports">
              <FinanceDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/fee-structures"
          element={
            <ProtectedRoute capability="fee:create">
              <FeeStructuresPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/accounts"
          element={
            <ProtectedRoute capability="finance:reports">
              <FeeAccountsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="finance/payments"
          element={
            <ProtectedRoute capability="payment:create">
              <PaymentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="academics/assessment-definitions"
          element={
            <ProtectedRoute capability="assessment:define">
              <AssessmentDefinitionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="academics/marks-entry"
          element={
            <ProtectedRoute capability="marks:enter">
              <MarksEntryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="academics/marks-review"
          element={
            <ProtectedRoute capability="assessment:read">
              <MarksReviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="academics/marks-corrections"
          element={
            <ProtectedRoute capability="marks:correct">
              <MarksCorrectionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="academics/results"
          element={
            <ProtectedRoute capability="result:submit">
              <ResultsWorkflowPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="academics/report-cards"
          element={
            <ProtectedRoute capability="reportcard:view">
              <ReportCardsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="academics/progression"
          element={
            <ProtectedRoute capability="promotion:execute">
              <AcademicProgressionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="academics/analytics"
          element={
            <ProtectedRoute capability="reportcard:view">
              <AcademicAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="operations/dashboard"
          element={
            <ProtectedRoute capability="dashboard:view">
              <OperationalDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="operations/reports"
          element={
            <ProtectedRoute capability="report:read">
              <ReportingCenterPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="operations/platform"
          element={
            <ProtectedRoute capability="platform:admin">
              <PlatformAdminPage />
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
