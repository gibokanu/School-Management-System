import { Outlet } from 'react-router';

import { Header } from './Header.jsx';
import { Sidebar } from './Sidebar.jsx';

export function AppShell() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-shell__content">
        <Header />
        <main className="page" id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
