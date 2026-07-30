import { useAuth } from '../app/auth-context.jsx';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/client.js';

export function DashboardPage() {
  const { user, status } = useAuth();
  const school = useQuery({ queryKey: ['dashboard-school'], queryFn: () => apiRequest('/school') });
  const academicYears = useQuery({
    queryKey: ['dashboard-academic-years'],
    queryFn: () => apiRequest('/academic-years'),
  });
  const terms = useQuery({ queryKey: ['dashboard-terms'], queryFn: () => apiRequest('/terms') });
  const classes = useQuery({
    queryKey: ['dashboard-class-levels'],
    queryFn: () => apiRequest('/class-levels'),
  });
  const streams = useQuery({
    queryKey: ['dashboard-streams'],
    queryFn: () => apiRequest('/streams'),
  });
  const subjects = useQuery({
    queryKey: ['dashboard-subjects'],
    queryFn: () => apiRequest('/subjects'),
  });
  const grading = useQuery({
    queryKey: ['dashboard-grading-scales'],
    queryFn: () => apiRequest('/grading-scales'),
  });
  const assessments = useQuery({
    queryKey: ['dashboard-assessment-configurations'],
    queryFn: () => apiRequest('/assessment-configurations'),
  });

  const readiness = [
    ['School profile configured', school.data?.data?.school?.name ? 'Yes' : 'Pending'],
    [
      'Active academic year',
      academicYears.data?.data?.academicYears?.find((item) => item.status === 'active')?.name ??
        'Pending',
    ],
    [
      'Active term',
      terms.data?.data?.terms?.find((item) => item.status === 'active')?.name ?? 'Pending',
    ],
    ['Class levels', classes.data?.data?.classLevels?.length ?? 0],
    ['Streams', streams.data?.data?.streams?.length ?? 0],
    ['Subjects', subjects.data?.data?.subjects?.length ?? 0],
    [
      'Grading scale status',
      grading.data?.data?.gradingScales?.some((item) => item.isDefault) ? 'Default set' : 'Pending',
    ],
    [
      'Assessment configuration status',
      assessments.data?.data?.assessmentConfigurations?.some((item) => item.isDefault)
        ? 'Default set'
        : 'Pending',
    ],
  ];

  return (
    <section className="panel">
      <p className="eyebrow">Protected</p>
      <h2>Dashboard placeholder</h2>
      <p>Real dashboard widgets are intentionally excluded from the authentication milestone.</p>
      <dl className="summary-list">
        <div>
          <dt>User</dt>
          <dd>{user?.fullName}</dd>
        </div>
        <div>
          <dt>Role</dt>
          <dd>{user?.role}</dd>
        </div>
        <div>
          <dt>School</dt>
          <dd>{user?.school?.name ?? 'School context pending'}</dd>
        </div>
        <div>
          <dt>Session</dt>
          <dd>{status}</dd>
        </div>
      </dl>
      <h3>Setup readiness</h3>
      <dl className="summary-list">
        {readiness.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
