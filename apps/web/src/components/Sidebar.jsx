import { Link } from 'react-router';

import { useAuth } from '../app/auth-context.jsx';
import { adminSections } from '../routes/admin-config.js';

export function Sidebar() {
  const { user } = useAuth();
  const canReadUsers = user?.capabilities?.includes('user:read');
  const canReadStudents = user?.capabilities?.includes('student:read');
  const canAdmitStudents = user?.capabilities?.includes('student:create');
  const canRecordAttendance = user?.capabilities?.includes('attendance:record');
  const canReadAttendance = user?.capabilities?.includes('attendance:read');
  const canCorrectAttendance = user?.capabilities?.includes('attendance:correct');
  const canManageFees = user?.capabilities?.includes('fee:create');
  const canPostPayments = user?.capabilities?.includes('payment:create');
  const canReadFinance = user?.capabilities?.includes('finance:reports');
  const canDefineAssessments = user?.capabilities?.includes('assessment:define');
  const canEnterMarks = user?.capabilities?.includes('marks:enter');
  const canReadAssessments = user?.capabilities?.includes('assessment:read');
  const canCorrectMarks = user?.capabilities?.includes('marks:correct');
  const canSubmitResults = user?.capabilities?.includes('result:submit');
  const canViewReportCards = user?.capabilities?.includes('reportcard:view');
  const canExecutePromotion = user?.capabilities?.includes('promotion:execute');
  const canViewDashboard = user?.capabilities?.includes('dashboard:view');
  const canReadReports = user?.capabilities?.includes('report:read');
  const canAdminPlatform = user?.capabilities?.includes('platform:admin');

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar__brand">SSMS</div>
      <nav>
        <Link to="/">Dashboard</Link>
        {canReadUsers ? <Link to="/users">Users</Link> : null}
        {canAdmitStudents ? <Link to="/admissions">Admissions</Link> : null}
        {canReadStudents ? <Link to="/students">Students</Link> : null}
        {canRecordAttendance ? <Link to="/attendance/register">Attendance Register</Link> : null}
        {canReadAttendance ? <Link to="/attendance/summary">Attendance Summary</Link> : null}
        {canCorrectAttendance ? (
          <Link to="/attendance/corrections">Attendance Corrections</Link>
        ) : null}
        {canReadFinance ? <Link to="/finance/dashboard">Finance Dashboard</Link> : null}
        {canManageFees ? <Link to="/finance/fee-structures">Fee Structures</Link> : null}
        {canReadFinance ? <Link to="/finance/accounts">Fee Accounts</Link> : null}
        {canPostPayments ? <Link to="/finance/payments">Payments</Link> : null}
        {canDefineAssessments ? (
          <Link to="/academics/assessment-definitions">Assessment Definitions</Link>
        ) : null}
        {canEnterMarks ? <Link to="/academics/marks-entry">Marks Entry</Link> : null}
        {canReadAssessments ? <Link to="/academics/marks-review">Marks Review</Link> : null}
        {canCorrectMarks ? <Link to="/academics/marks-corrections">Marks Corrections</Link> : null}
        {canSubmitResults ? <Link to="/academics/results">Results Workflow</Link> : null}
        {canViewReportCards ? <Link to="/academics/report-cards">Report Cards</Link> : null}
        {canExecutePromotion ? <Link to="/academics/progression">Academic Progression</Link> : null}
        {canViewReportCards ? <Link to="/academics/analytics">Academic Analytics</Link> : null}
        {canViewDashboard ? <Link to="/operations/dashboard">Executive Dashboard</Link> : null}
        {canReadReports ? <Link to="/operations/reports">Reporting Center</Link> : null}
        {canAdminPlatform ? <Link to="/operations/platform">Platform Operations</Link> : null}
        {adminSections
          .filter((section) => user?.capabilities?.includes(section.capability))
          .map((section) => (
            <Link key={section.path} to={section.path}>
              {section.label}
            </Link>
          ))}
      </nav>
    </aside>
  );
}
