import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Loader } from '../ui';

/**
 * Route Guard for authenticated users.
 * Redirects unauthenticated requests to /login with redirect parameter.
 */
export function RequireAuth({ children }) {
  const { isAuthenticated, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <Loader block label="Loading your account…" />;
  }

  if (!isAuthenticated) {
    const target = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${target}`} replace />;
  }

  return children;
}

/**
 * Route Guard for guests (e.g. login, register, reset-password).
 * Redirects already authenticated users to /dashboard.
 */
export function GuestOnly({ children }) {
  const { isAuthenticated, ready } = useAuth();

  if (!ready) return null;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
}

// Aliases matching standard naming conventions
export const ProtectedRoute = RequireAuth;
export const AuthGuard = RequireAuth;

export default RequireAuth;
