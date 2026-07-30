import { useQuery } from '@tanstack/react-query';

import { apiRequest } from '../api/client.js';

export function OperationalDashboardPage() {
  const query = useQuery({
    queryKey: ['platform-dashboard'],
    queryFn: () => apiRequest('/platform/dashboard'),
  });
  const dashboard = query.data?.data?.dashboard;
  const kpis = dashboard?.kpis ?? {};

  return (
    <section className="panel">
      <p className="eyebrow">Operations</p>
      <h2>Executive dashboard</h2>
      {query.isLoading ? <p aria-live="polite">Loading executive dashboard...</p> : null}
      {query.isError ? <p role="alert">Executive dashboard could not be loaded.</p> : null}
      {dashboard ? (
        <>
          <p>{dashboard.focus}</p>
          <dl className="summary-list">
            {[
              ['Enrollment', kpis.enrollment],
              ['Attendance', `${kpis.attendancePercentage}%`],
              ['Collections', kpis.collections],
              ['Outstanding balances', kpis.outstandingBalances],
              ['Pass rate', `${kpis.passRate}%`],
              ['Released results', kpis.releasedResults],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="responsive-records" aria-label="Recent operational activity">
            {(dashboard.recentActivity ?? []).map((activity) => (
              <article className="record-card" key={activity.id}>
                <h3>{activity.action}</h3>
                <p>{activity.entityType}</p>
              </article>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
