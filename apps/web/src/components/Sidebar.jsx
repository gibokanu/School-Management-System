import { Link } from 'react-router';

import { useAuth } from '../app/auth-context.jsx';

export function Sidebar() {
  const { user } = useAuth();
  const canReadUsers = user?.capabilities?.includes('user:read');

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar__brand">SSMS</div>
      <nav>
        <Link to="/">Dashboard</Link>
        {canReadUsers ? <Link to="/users">Users</Link> : null}
      </nav>
    </aside>
  );
}
