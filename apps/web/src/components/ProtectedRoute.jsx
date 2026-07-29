import { Navigate, useLocation } from 'react-router';

import { useAuth } from '../app/auth-context.jsx';
import { LoadingPage } from './LoadingPage.jsx';

export function ProtectedRoute({ children, capability }) {
  const location = useLocation();
  const { isAuthenticated, status, user } = useAuth();

  if (status === 'loading') {
    return <LoadingPage message="Restoring session" />;
  }

  if (!isAuthenticated) return <Navigate replace to="/login" state={{ from: location }} />;
  if (user?.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate replace to="/change-password" />;
  }
  if (capability && !user?.capabilities?.includes(capability))
    return <Navigate replace to="/unauthorized" />;

  return children;
}
