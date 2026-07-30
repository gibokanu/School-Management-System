import { Link } from 'react-router';

import { useAuth } from '../app/auth-context.jsx';
import { adminSections } from '../routes/admin-config.js';

export function Sidebar() {
  const { user } = useAuth();
  const canReadUsers = user?.capabilities?.includes('user:read');
  const canReadStudents = user?.capabilities?.includes('student:read');
  const canAdmitStudents = user?.capabilities?.includes('student:create');

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar__brand">SSMS</div>
      <nav>
        <Link to="/">Dashboard</Link>
        {canReadUsers ? <Link to="/users">Users</Link> : null}
        {canAdmitStudents ? <Link to="/admissions">Admissions</Link> : null}
        {canReadStudents ? <Link to="/students">Students</Link> : null}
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
