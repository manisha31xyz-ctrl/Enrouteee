import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Loader } from '../components/common/Loader';

/**
 * Wraps any route that requires authentication.
 * Redirects to /login with the intended path saved in location state.
 */
export function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loader fullPage label="Authenticating..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

/**
 * Wraps routes that require a specific role (DRIVER, PASSENGER, or BOTH).
 * Falls back to home with a toast-friendly redirect.
 */
export function RoleGuard({ children, allowedRoles }) {
  const { hasRole, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loader fullPage label="Checking permissions..." />;
  }

  if (!hasRole(allowedRoles)) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  return children;
}

/**
 * Wraps login/register so an already-authenticated user is redirected
 * back to the page they came from (or home).
 */
export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  if (loading) {
    return <Loader fullPage label="Loading..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  return children;
}
