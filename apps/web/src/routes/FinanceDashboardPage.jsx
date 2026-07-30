import { useQuery } from '@tanstack/react-query';

import { apiRequest } from '../api/client.js';

export function FinanceDashboardPage() {
  const query = useQuery({
    queryKey: ['finance-dashboard'],
    queryFn: () => apiRequest('/finance/dashboard'),
  });
  const dashboard = query.data?.data?.dashboard;

  return (
    <section className="panel">
      <p className="eyebrow">Finance</p>
      <h2>Financial dashboard</h2>
      {query.isLoading ? <p aria-live="polite">Loading finance dashboard...</p> : null}
      {query.isError ? <p role="alert">Finance dashboard could not be loaded.</p> : null}
      {dashboard ? (
        <dl className="summary-list">
          <div>
            <dt>Today's collections</dt>
            <dd>{dashboard.todaysCollections}</dd>
          </div>
          <div>
            <dt>Total collections</dt>
            <dd>{dashboard.totalCollections}</dd>
          </div>
          <div>
            <dt>Outstanding balances</dt>
            <dd>{dashboard.outstandingBalances}</dd>
          </div>
          <div>
            <dt>Students with balances</dt>
            <dd>{dashboard.studentsWithBalances}</dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}
