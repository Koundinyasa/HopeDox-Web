import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Loader } from '../ui';

/**
 * Route Guard for patient routes (e.g. /dashboard, /appointments, /reports).
 * Redirects unauthenticated requests to /login with redirect parameter.
 * If a logged-in user is a doctor, redirects to /doctor/dashboard.
 */
export function RequireAuth({ children }) {
  const { user, isAuthenticated, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <Loader block label="Loading your account…" />;
  }

  if (!isAuthenticated) {
    const target = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${target}`} replace />;
  }

  // Role-based protection: Doctors cannot access patient routes
  if (user?.role === 'doctor') {
    return <Navigate to="/doctor/dashboard" replace />;
  }

  return children;
}

/**
 * Route Guard for doctor routes (/doctor/*).
 * Redirects unauthenticated requests to /login with redirect parameter.
 * If a logged-in user is a patient, redirects to /dashboard.
 */
export function RequireDoctor({ children }) {
  const { user, isAuthenticated, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <Loader block label="Loading doctor portal…" />;
  }

  if (!isAuthenticated) {
    const target = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${target}`} replace />;
  }

  // Role-based protection: Patients cannot access doctor routes
  if (user?.role !== 'doctor') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

/**
 * Route Guard for guests (e.g. login, register, reset-password).
 * Redirects already authenticated users to their respective dashboard.
 */
export function GuestOnly({ children }) {
  const { user, isAuthenticated, ready } = useAuth();

  if (!ready) return null;
  if (isAuthenticated) {
    const destination = user?.role === 'doctor' ? '/doctor/dashboard' : '/dashboard';
    return <Navigate to={destination} replace />;
  }
  return children;
}

// Aliases matching standard naming conventions
export const RequirePatient = RequireAuth;
export const ProtectedRoute = RequireAuth;
export const AuthGuard = RequireAuth;

export default RequireAuth;
