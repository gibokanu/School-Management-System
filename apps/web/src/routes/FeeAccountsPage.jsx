import { useQuery } from '@tanstack/react-query';

import { apiRequest } from '../api/client.js';

export function FeeAccountsPage() {
  const query = useQuery({
    queryKey: ['fee-accounts'],
    queryFn: () => apiRequest('/finance/accounts'),
  });
  const accounts = query.data?.data?.accounts ?? [];

  return (
    <section className="panel">
      <p className="eyebrow">Finance</p>
      <h2>Student fee accounts</h2>
      {query.isLoading ? <p aria-live="polite">Loading fee accounts...</p> : null}
      {query.isError ? <p role="alert">Fee accounts could not be loaded.</p> : null}
      <div className="responsive-records" aria-label="Fee accounts">
        {accounts.map((account) => (
          <article className="record-card" key={account.id}>
            <h3>
              {account.student?.firstName} {account.student?.lastName}
            </h3>
            <dl className="compact-list">
              <div>
                <dt>Debit</dt>
                <dd>{account.debit}</dd>
              </div>
              <div>
                <dt>Credit</dt>
                <dd>{account.credit}</dd>
              </div>
              <div>
                <dt>Outstanding</dt>
                <dd>{account.outstandingBalance}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </section>
  );
}
