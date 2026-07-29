import { useAuth } from '../app/auth-context.jsx';
import { Button } from './Button.jsx';

export function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="header">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div>
        <p className="eyebrow">MVP 1 Foundation</p>
        <h1>Secondary School Management System</h1>
      </div>
      <div className="header__meta" aria-label="Current academic context">
        {user?.fullName ?? 'Session'}
        <Button type="button" variant="secondary" onClick={logout}>
          Logout
        </Button>
      </div>
    </header>
  );
}
