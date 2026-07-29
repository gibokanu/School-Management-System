import { useAuth } from '../app/auth-context.jsx';

export function DashboardPage() {
  const { user, status } = useAuth();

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
    </section>
  );
}
