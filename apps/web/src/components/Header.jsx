import { SCHOOL_PROFILE } from '@ssms/shared';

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
        <p className="eyebrow">{SCHOOL_PROFILE.addressLine}</p>
        <h1>{SCHOOL_PROFILE.name}</h1>
      </div>
      <div className="header__meta" aria-label="Current academic context">
        <span className="header__user">
          <span className="header__avatar" aria-hidden="true">
            {(user?.fullName ?? 'S').trim().slice(0, 1).toUpperCase()}
          </span>
          <span>{user?.fullName ?? 'Session'}</span>
        </span>
        <Button type="button" variant="secondary" onClick={logout}>
          Logout
        </Button>
      </div>
    </header>
  );
}
