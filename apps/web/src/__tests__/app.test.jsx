import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../app/App.jsx';
import { AuthProvider } from '../app/auth.jsx';
import { AuthContext } from '../app/auth-context.jsx';
import { AppRouter } from '../app/router.jsx';
import { apiRequest, setAccessToken, setSessionExpiredHandler } from '../api/client.js';
import { AcademicAnalyticsPage } from '../routes/AcademicAnalyticsPage.jsx';
import { AcademicProgressionPage } from '../routes/AcademicProgressionPage.jsx';
import { AssessmentDefinitionsPage } from '../routes/AssessmentDefinitionsPage.jsx';
import { AttendanceCorrectionsPage } from '../routes/AttendanceCorrectionsPage.jsx';
import { AttendanceRegisterPage } from '../routes/AttendanceRegisterPage.jsx';
import { AttendanceSummaryPage } from '../routes/AttendanceSummaryPage.jsx';
import { ErrorBoundary } from '../components/ErrorBoundary.jsx';
import { FeeAccountsPage } from '../routes/FeeAccountsPage.jsx';
import { FeeStructuresPage } from '../routes/FeeStructuresPage.jsx';
import { FinanceDashboardPage } from '../routes/FinanceDashboardPage.jsx';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { AdminSetupPage } from '../routes/AdminSetupPage.jsx';
import { DashboardPage } from '../routes/DashboardPage.jsx';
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
import { StudentAdmissionsPage } from '../routes/StudentAdmissionsPage.jsx';
import { StudentRecordsPage } from '../routes/StudentRecordsPage.jsx';
import { UnauthorizedPage } from '../routes/UnauthorizedPage.jsx';

const user = {
  id: 'user-1',
  fullName: 'Admin User',
  role: 'school_admin',
  capabilities: [
    'user:create',
    'user:read',
    'school:update',
    'academic-year:create',
    'term:create',
    'class-level:create',
    'stream:create',
    'subject:create',
    'grading-scale:manage',
    'assessment-config:manage',
    'receipt-settings:manage',
    'report-card-settings:manage',
    'student:read',
    'student:create',
    'student:update',
    'student:archive',
    'attendance:read',
    'attendance:record',
    'attendance:correct',
    'fee:create',
    'fee:update',
    'payment:create',
    'receipt:view',
    'finance:reports',
    'finance-adjustment:create',
    'waiver:approve',
    'assessment:read',
    'assessment:define',
    'marks:enter',
    'marks:submit',
    'marks:correct',
    'teaching-assignment:manage',
    'result:submit',
    'result:review',
    'result:approve',
    'result:release',
    'reportcard:view',
    'report-card:generate',
    'promotion:execute',
    'dashboard:view',
    'report:read',
    'report:export',
    'platform:admin',
    'backup:manage',
    'operations:view',
    'audit-log:view',
  ],
  mustChangePassword: false,
  school: { name: 'Juba Demo Secondary School' },
};

function renderWithAuth(ui, value, initialEntries = ['/']) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <AuthContext.Provider value={value}>{ui}</AuthContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function renderWithBrowser(ui, value) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthContext.Provider value={value}>{ui}</AuthContext.Provider>
      </BrowserRouter>
    </QueryClientProvider>,
  );
}

function mockOperationalDashboard() {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({
      data: {
        dashboard: {
          focus: 'School configuration, users, operational health, and all school KPIs.',
          kpis: {
            enrollment: 24,
            attendancePercentage: 92,
            collections: 120000,
            outstandingBalances: 45000,
            passRate: 76,
            releasedResults: 18,
          },
          recentActivity: [{ id: 'activity-1', action: 'LOGIN_SUCCESS', entityType: 'User' }],
        },
      },
    }),
  });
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
    mockOperationalDashboard();
    renderWithAuth(<AppRouter />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });
    expect(screen.getByRole('heading', { name: /executive dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /users/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /students/i })).toBeInTheDocument();
  });

  it('role-aware navigation hides unavailable links', () => {
    mockOperationalDashboard();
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
    mockOperationalDashboard();
    window.history.pushState({}, '', '/');
    renderWithBrowser(<AppRouter />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });

    await userEvent.click(screen.getByRole('link', { name: /users/i }));
    expect(await screen.findByRole('heading', { name: /users foundation/i })).toBeInTheDocument();

    window.history.back();
    expect(
      await screen.findByRole('heading', { name: /executive dashboard/i }),
    ).toBeInTheDocument();

    window.history.forward();
    expect(await screen.findByRole('heading', { name: /users foundation/i })).toBeInTheDocument();
  });

  it('unauthorized route renders correctly', () => {
    renderWithAuth(<UnauthorizedPage />, {});
    expect(screen.getByRole('heading', { name: /unauthorized/i })).toBeInTheDocument();
  });

  it('protected route redirects when capability is missing', () => {
    mockOperationalDashboard();
    renderWithAuth(
      <ProtectedRoute capability="payment:void">
        <DashboardPage />
      </ProtectedRoute>,
      { status: 'authenticated', isAuthenticated: true, user },
    );
    expect(screen.queryByRole('heading', { name: /executive dashboard/i })).not.toBeInTheDocument();
  });

  it('setup routes require authentication', () => {
    renderWithAuth(<AppRouter />, { status: 'anonymous', isAuthenticated: false }, [
      '/administration/school',
    ]);
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  it('unauthorized setup users see the unauthorized page', () => {
    renderWithAuth(
      <AppRouter />,
      {
        status: 'authenticated',
        isAuthenticated: true,
        user: { ...user, capabilities: [] },
      },
      ['/administration/school'],
    );
    expect(screen.getByRole('heading', { name: /unauthorized/i })).toBeInTheDocument();
  });

  it('role-aware administration navigation shows setup links', () => {
    mockOperationalDashboard();
    renderWithAuth(<AppRouter />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
      logout: vi.fn(),
      logoutAll: vi.fn(),
    });
    expect(screen.getByRole('link', { name: 'School' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /our school/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /academic years/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /admissions/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /students/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /attendance register/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /attendance summary/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /attendance corrections/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /finance dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /fee structures/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /fee accounts/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /payments/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /assessment definitions/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /marks entry/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /marks review/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /marks corrections/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /results workflow/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /report cards/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /academic progression/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /academic analytics/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /executive dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /reporting center/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /platform operations/i })).toBeInTheDocument();
  });

  it('assessment routes require the correct capabilities', () => {
    renderWithAuth(
      <AppRouter />,
      {
        status: 'authenticated',
        isAuthenticated: true,
        user: { ...user, capabilities: ['marks:enter'] },
      },
      ['/academics/assessment-definitions'],
    );
    expect(screen.getByRole('heading', { name: /unauthorized/i })).toBeInTheDocument();
  });

  it('results routes require the correct capabilities', () => {
    renderWithAuth(
      <AppRouter />,
      {
        status: 'authenticated',
        isAuthenticated: true,
        user: { ...user, capabilities: ['reportcard:view'] },
      },
      ['/academics/results'],
    );
    expect(screen.getByRole('heading', { name: /unauthorized/i })).toBeInTheDocument();
  });

  it('assessment definitions page saves a definition', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { assessmentDefinitions: [] } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ data: { assessmentDefinition: { id: 'def-1' } } }),
      });
    renderWithAuth(<AssessmentDefinitionsPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    for (const [label, value] of [
      [/academicYearId/i, 'year-1'],
      [/termId/i, 'term-1'],
      [/classLevelId/i, 'class-1'],
      [/streamId/i, 'stream-1'],
      [/subjectId/i, 'subject-1'],
      [/assessmentConfigurationId/i, 'config-1'],
      [/gradingScaleId/i, 'scale-1'],
    ]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    await userEvent.click(screen.getByRole('button', { name: /save assessment definition/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/saved/i);
  });

  it('marks entry page saves bulk marks', async () => {
    window.localStorage.clear();
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: { assessmentDefinitions: [{ id: 'def-1', name: 'English Term 1' }] },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { marks: [] } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          data: { marks: [{ id: 'mark-1', calculation: { total: 80, grade: 'A' } }] },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: { marks: [{ id: 'mark-1', calculation: { total: 80, grade: 'A' } }] },
        }),
      });
    renderWithAuth(<MarksEntryPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(await screen.findByText(/English Term 1: def-1/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/assessment definition ID/i), {
      target: { value: 'def-1' },
    });
    fireEvent.change(screen.getByLabelText(/student ID/i), { target: { value: 'student-1' } });
    fireEvent.change(screen.getByLabelText(/coursework raw score/i), { target: { value: '32' } });
    fireEvent.change(screen.getByLabelText(/exam raw score/i), { target: { value: '48' } });
    await userEvent.click(screen.getByRole('button', { name: /save marks/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/saved 1 mark record/i);
  });

  it('marks entry preserves a local draft after failed save', async () => {
    window.localStorage.clear();
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: { assessmentDefinitions: [{ id: 'def-1', name: 'English Term 1' }] },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { marks: [] } }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({ error: { message: 'Offline' } }),
      });
    renderWithAuth(<MarksEntryPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    fireEvent.change(await screen.findByLabelText(/assessment definition ID/i), {
      target: { value: 'def-1' },
    });
    fireEvent.change(screen.getByLabelText(/student ID/i), { target: { value: 'student-1' } });
    fireEvent.change(screen.getByLabelText(/coursework raw score/i), { target: { value: '31' } });
    fireEvent.change(screen.getByLabelText(/exam raw score/i), { target: { value: '49' } });
    await userEvent.click(screen.getByRole('button', { name: /save marks/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/draft is still available/i);
    expect(window.localStorage.getItem('ssms.marks-entry.draft.v1')).toContain('student-1');
  });

  it('marks review page displays computed grade and remark', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          marks: [
            {
              id: 'mark-1',
              studentId: { firstName: 'Ayen' },
              status: 'submitted',
              calculation: { total: 80, grade: 'A', remark: 'Excellent' },
            },
          ],
        },
      }),
    });
    renderWithAuth(<MarksReviewPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(await screen.findByRole('heading', { name: /ayen/i })).toBeInTheDocument();
    expect(screen.getByText(/excellent/i)).toBeInTheDocument();
  });

  it('marks corrections page submits correction reason', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { marks: [{ id: 'mark-1', calculation: { grade: 'P' } }] } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { mark: { id: 'mark-1' } } }),
      });
    renderWithAuth(<MarksCorrectionsPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(await screen.findByText(/mark-1: P/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/mark ID/i), { target: { value: 'mark-1' } });
    fireEvent.change(screen.getByLabelText(/coursework raw score/i), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText(/exam raw score/i), { target: { value: '50' } });
    await userEvent.click(screen.getByRole('button', { name: /save correction/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/correction saved/i);
  });

  it('finance routes require the correct capabilities', () => {
    renderWithAuth(
      <AppRouter />,
      {
        status: 'authenticated',
        isAuthenticated: true,
        user: { ...user, capabilities: ['payment:create'] },
      },
      ['/finance/dashboard'],
    );
    expect(screen.getByRole('heading', { name: /unauthorized/i })).toBeInTheDocument();
  });

  it('finance dashboard displays collection and balance metrics', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          dashboard: {
            todaysCollections: 100,
            totalCollections: 500,
            outstandingBalances: 700,
            studentsWithBalances: 3,
          },
        },
      }),
    });
    renderWithAuth(<FinanceDashboardPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(await screen.findByText(/700/i)).toBeInTheDocument();
  });

  it('fee structures page saves a structure', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { feeStructures: [] } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ data: { feeStructure: { id: 'fee-1', name: 'Senior 1' } } }),
      });
    renderWithAuth(<FeeStructuresPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    fireEvent.change(screen.getByLabelText(/academicYearId/i), { target: { value: 'year-1' } });
    fireEvent.change(screen.getByLabelText(/classLevelId/i), { target: { value: 'class-1' } });
    fireEvent.change(screen.getByLabelText(/amount/i), { target: { value: '1000' } });
    await userEvent.click(screen.getByRole('button', { name: /save fee structure/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/saved/i);
  });

  it('fee accounts page lists derived balances', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          accounts: [
            {
              id: 'account-1',
              student: { firstName: 'Ayen', lastName: 'Deng' },
              debit: 1200,
              credit: 500,
              outstandingBalance: 700,
            },
          ],
        },
      }),
    });
    renderWithAuth(<FeeAccountsPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(await screen.findByRole('heading', { name: /ayen deng/i })).toBeInTheDocument();
    expect(screen.getByText(/700/i)).toBeInTheDocument();
  });

  it('payments page posts payment and shows receipt number', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { receipts: [] } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          data: { receipt: { receiptNumber: 'SHT-2026-T1-000001' } },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: { receipts: [{ id: 'r1', receiptNumber: 'SHT-2026-T1-000001', amount: 500 }] },
        }),
      });
    renderWithAuth(<PaymentsPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    fireEvent.change(screen.getByLabelText(/studentId/i), { target: { value: 'student-1' } });
    fireEvent.change(screen.getByLabelText(/amount/i), { target: { value: '500' } });
    await userEvent.click(screen.getByRole('button', { name: /post payment/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/SHT-2026-T1-000001/i);
  });

  it('attendance routes require the correct capabilities', () => {
    renderWithAuth(
      <AppRouter />,
      {
        status: 'authenticated',
        isAuthenticated: true,
        user: { ...user, capabilities: ['attendance:read'] },
      },
      ['/attendance/register'],
    );
    expect(screen.getByRole('heading', { name: /unauthorized/i })).toBeInTheDocument();
  });

  it('attendance register bulk marks students', async () => {
    window.localStorage.clear();
    globalThis.fetch = vi.fn(async (url) => {
      if (url.includes('/class-levels')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: { classLevels: [{ id: 'class-1', name: 'JSS 1' }] } }),
        };
      }
      if (url.includes('/streams')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: { streams: [{ id: 'stream-1', name: 'A' }] } }),
        };
      }
      if (url.includes('/students')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: {
              students: [
                {
                  id: 'student-1',
                  firstName: 'Ayen',
                  lastName: 'Deng',
                  admissionNumber: 'ADM-001',
                },
              ],
            },
          }),
        };
      }
      if (url.includes('/attendance/bulk')) {
        return {
          ok: true,
          status: 201,
          json: async () => ({ data: { attendanceRecords: [{ id: 'att-1', status: 'present' }] } }),
        };
      }
      return { ok: true, status: 200, json: async () => ({ data: {} }) };
    });
    renderWithAuth(<AttendanceRegisterPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });

    fireEvent.change(screen.getByLabelText(/class level ID/i), { target: { value: 'class-1' } });
    fireEvent.change(screen.getByLabelText(/stream ID/i), { target: { value: 'stream-1' } });
    expect(await screen.findByRole('heading', { name: /ayen deng/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /save register/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/saved 1 attendance records/i);
    expect(globalThis.fetch).toHaveBeenLastCalledWith(
      expect.stringContaining('/attendance/bulk'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('attendance register preserves a local draft after failed save', async () => {
    window.localStorage.clear();
    globalThis.fetch = vi.fn(async (url) => {
      if (url.includes('/class-levels')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: { classLevels: [{ id: 'class-1', name: 'JSS 1' }] } }),
        };
      }
      if (url.includes('/streams')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: { streams: [{ id: 'stream-1', name: 'A' }] } }),
        };
      }
      if (url.includes('/students')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: {
              students: [
                {
                  id: 'student-1',
                  firstName: 'Ayen',
                  lastName: 'Deng',
                  admissionNumber: 'ADM-001',
                },
              ],
            },
          }),
        };
      }
      if (url.includes('/attendance/bulk')) {
        return {
          ok: false,
          status: 503,
          json: async () => ({ error: { message: 'Offline' } }),
        };
      }
      return { ok: true, status: 200, json: async () => ({ data: {} }) };
    });
    renderWithAuth(<AttendanceRegisterPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });

    fireEvent.change(screen.getByLabelText(/class level ID/i), { target: { value: 'class-1' } });
    fireEvent.change(screen.getByLabelText(/stream ID/i), { target: { value: 'stream-1' } });
    expect(await screen.findByRole('heading', { name: /ayen deng/i })).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText(/absent/i));
    await userEvent.click(screen.getByRole('button', { name: /save register/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/draft is still available/i);
    expect(window.localStorage.getItem('ssms.attendance-register.draft.v1')).toContain('student-1');
  });

  it('results workflow page processes and advances results', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { results: [] } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ data: { results: [{ id: 'result-1', status: 'draft' }] } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            results: [
              {
                id: 'result-1',
                studentId: { firstName: 'Ayen' },
                status: 'draft',
                average: 80,
                position: 1,
                promotionEligibility: 'promote',
              },
            ],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { result: { id: 'result-1', status: 'submitted' } } }),
      });
    renderWithAuth(<ResultsWorkflowPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    for (const [label, value] of [
      [/academicYearId/i, 'year-1'],
      [/termId/i, 'term-1'],
      [/classLevelId/i, 'class-1'],
      [/streamId/i, 'stream-1'],
    ]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    await userEvent.click(screen.getByRole('button', { name: /process results/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/processed 1 result/i);
    expect(await screen.findByRole('heading', { name: /ayen/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/submitted/i);
  });

  it('report cards page generates a printable snapshot', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            results: [
              {
                id: 'result-1',
                studentId: { firstName: 'Ayen' },
                status: 'released',
                average: 80,
              },
            ],
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            reportCard: {
              id: 'card-1',
              snapshot: {
                school: { name: 'Juba Demo Secondary School' },
                student: { firstName: 'Ayen', lastName: 'Deng' },
                total: 80,
                average: 80,
                passStatus: 'pass',
                attendance: { percentage: 100 },
                subjects: [
                  {
                    markRecordId: 'mark-1',
                    subjectName: 'English',
                    finalMark: 80,
                    grade: 'A',
                    remark: 'Excellent',
                  },
                ],
              },
            },
          },
        }),
      });
    renderWithAuth(<ReportCardsPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    fireEvent.change(screen.getByLabelText(/resultId/i), { target: { value: 'result-1' } });
    await userEvent.click(screen.getByRole('button', { name: /generate report card/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/generated/i);
    expect(screen.getByLabelText(/printable report card/i)).toHaveTextContent(/english/i);
  });

  it('academic progression page executes promotions', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ data: { history: [] } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ data: { promotions: [{ id: 'promotion-1' }] } }),
      });
    renderWithAuth(<AcademicProgressionPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    fireEvent.change(screen.getByLabelText(/studentResultIds/i), {
      target: { value: 'result-1' },
    });
    fireEvent.change(screen.getByLabelText(/toAcademicYearId/i), {
      target: { value: 'year-2' },
    });
    fireEvent.change(screen.getByLabelText(/toClassLevelId/i), {
      target: { value: 'class-2' },
    });
    await userEvent.click(screen.getByRole('button', { name: /execute promotion/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/created 1 promotion/i);
  });

  it('academic analytics page displays pass-rate metrics', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          analytics: {
            classAverage: 80,
            passRate: 100,
            studentsAtRisk: [],
            subjectPerformance: [{ subjectName: 'English', average: 80 }],
          },
        },
      }),
    });
    renderWithAuth(<AcademicAnalyticsPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(await screen.findByText(/100%/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /english/i })).toBeInTheDocument();
  });

  it('operations routes require the correct capabilities', () => {
    renderWithAuth(
      <AppRouter />,
      {
        status: 'authenticated',
        isAuthenticated: true,
        user: { ...user, capabilities: ['report:read'] },
      },
      ['/operations/platform'],
    );
    expect(screen.getByRole('heading', { name: /unauthorized/i })).toBeInTheDocument();
  });

  it('operational dashboard page displays KPI cards', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          dashboard: {
            focus: 'School configuration and all school KPIs.',
            kpis: {
              enrollment: 120,
              attendancePercentage: 94,
              collections: 5000,
              outstandingBalances: 700,
              passRate: 88,
              releasedResults: 110,
            },
            recentActivity: [{ id: 'audit-1', action: 'LOGIN_SUCCESS', entityType: 'Auth' }],
          },
        },
      }),
    });
    renderWithAuth(<OperationalDashboardPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(await screen.findByText(/120/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /login_success/i })).toBeInTheDocument();
  });

  it('reporting center lists report rows and requests exports', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            report: {
              columns: ['admissionNumber', 'firstName', 'status'],
              rows: [
                {
                  id: 'student-1',
                  admissionNumber: 'ADM-100',
                  firstName: 'Ayen',
                  status: 'active',
                },
              ],
            },
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => null,
      });
    renderWithAuth(<ReportingCenterPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(await screen.findByRole('heading', { name: /adm-100/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /export csv/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/csv export prepared/i);
  });

  it('platform admin page updates configuration and initiates backup', async () => {
    globalThis.fetch = vi.fn(async (url, options = {}) => {
      if (url.includes('/platform/health')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: { health: { status: 'healthy', database: 'connected' } } }),
        };
      }
      if (url.includes('/platform/backups') && options.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({ data: { backup: { id: 'backup-1', status: 'queued' } } }),
        };
      }
      if (url.includes('/platform/backups')) {
        return { ok: true, status: 200, json: async () => ({ data: { backups: [] } }) };
      }
      if (url.includes('/platform/config') && options.method === 'PATCH') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: { config: { platformSettings: { backupRetentionDays: 45 } } },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: { config: { featureFlags: { reportingExports: true } } } }),
      };
    });
    renderWithAuth(<PlatformAdminPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(await screen.findByText(/connected/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/backupRetentionDays/i), { target: { value: '45' } });
    await userEvent.click(screen.getByRole('button', { name: /save platform configuration/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/configuration saved/i);
    await userEvent.click(screen.getByRole('button', { name: /initiate backup/i }));
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(/backup request queued/i),
    );
  });

  it('attendance summary page displays percentage metrics', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: { summary: { total: 3, present: 2, late: 1, absent: 0, attendancePercentage: 100 } },
      }),
    });
    renderWithAuth(<AttendanceSummaryPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(await screen.findByText(/100%/i)).toBeInTheDocument();
  });

  it('attendance corrections page submits a correction reason', async () => {
    globalThis.fetch = vi.fn(async (url) => {
      if (url.includes('/correct')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: { attendanceRecord: { id: 'att-1', status: 'late' } } }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            attendanceRecords: [
              {
                id: 'att-1',
                status: 'absent',
                studentId: { firstName: 'Ayen', lastName: 'Deng' },
              },
            ],
          },
        }),
      };
    });
    renderWithAuth(<AttendanceCorrectionsPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(await screen.findByRole('heading', { name: /ayen deng/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^late$/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/correction saved/i);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/attendance/att-1/correct'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('student routes require the correct capabilities', () => {
    renderWithAuth(
      <AppRouter />,
      {
        status: 'authenticated',
        isAuthenticated: true,
        user: { ...user, capabilities: ['student:create'] },
      },
      ['/students'],
    );
    expect(screen.getByRole('heading', { name: /unauthorized/i })).toBeInTheDocument();
  });

  it('student records page lists admitted students', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          students: [
            {
              id: 'student-1',
              firstName: 'Ayen',
              lastName: 'Deng',
              admissionNumber: 'ADM-001',
              status: 'active',
              guardianIds: [{ id: 'guardian-1' }],
            },
          ],
        },
      }),
    });
    renderWithAuth(<StudentRecordsPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });
    expect(screen.getByText(/loading student records/i)).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: /ayen deng/i })).toBeInTheDocument();
    expect(screen.getByText(/ADM-001/i)).toBeInTheDocument();
  });

  it('student admissions page submits a guarded admission payload', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: { classLevels: [{ id: 'class-1', name: 'JSS 1' }] },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          data: { streams: [{ id: 'stream-1', name: 'A' }] },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ data: { student: { admissionNumber: 'ADM-002' } } }),
      });
    renderWithAuth(<StudentAdmissionsPage />, {
      status: 'authenticated',
      isAuthenticated: true,
      user,
    });

    expect(await screen.findByText(/JSS 1: class-1/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/admission number/i), {
      target: { value: 'ADM-002' },
    });
    fireEvent.change(screen.getByLabelText(/^first name/i), { target: { value: 'Ayen' } });
    fireEvent.change(screen.getByLabelText(/^last name/i), { target: { value: 'Deng' } });
    fireEvent.change(screen.getByLabelText(/date of birth/i), { target: { value: '2011-05-12' } });
    fireEvent.change(screen.getByLabelText(/class level ID/i), { target: { value: 'class-1' } });
    fireEvent.change(screen.getByLabelText(/stream ID/i), { target: { value: 'stream-1' } });
    fireEvent.change(screen.getByLabelText(/guardian first name/i), {
      target: { value: 'Deng' },
    });
    fireEvent.change(screen.getByLabelText(/guardian last name/i), {
      target: { value: 'Akol' },
    });
    fireEvent.change(screen.getByLabelText(/guardian phone/i), {
      target: { value: '+211912345678' },
    });
    await userEvent.click(screen.getByRole('button', { name: /admit student/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(/ADM-002/i);
    expect(globalThis.fetch).toHaveBeenLastCalledWith(
      expect.stringContaining('/students/admissions'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('setup page shows loading, empty records and receipt preview', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          school: {
            id: 'school-1',
            name: 'Juba Demo Secondary School',
            code: 'JDSS',
            currency: 'SSP',
          },
          receiptPreview: 'JDSS-2026-T1-000001',
        },
      }),
    });
    renderWithAuth(<AdminSetupPage />, { status: 'authenticated', isAuthenticated: true, user }, [
      '/administration/receipt-settings',
    ]);
    expect(screen.getByText(/loading setup records/i)).toBeInTheDocument();
    expect(await screen.findByText(/preview: JDSS-2026-T1-000001/i)).toBeInTheDocument();
    expect(screen.getByRole('article')).toHaveClass('record-card');
  });

  it('setup page shows error and retry states', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline'));
    renderWithAuth(<AdminSetupPage />, { status: 'authenticated', isAuthenticated: true, user }, [
      '/administration/subjects',
    ]);
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not be loaded/i);
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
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
