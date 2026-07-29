import { useAuth } from '../app/auth.js';
import { LoginPage } from '../routes/LoginPage.jsx';

export function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    window.history.replaceState({}, '', '/login');
    return <LoginPage />;
  }

  return children;
}
