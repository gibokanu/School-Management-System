import { navigateTo } from '../app/navigation.js';

export function Sidebar() {
  const handleDashboardClick = (event) => {
    event.preventDefault();
    navigateTo('/');
  };

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar__brand">SSMS</div>
      <nav>
        <a href="/" onClick={handleDashboardClick}>
          Dashboard
        </a>
      </nav>
    </aside>
  );
}
