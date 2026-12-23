import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks';
import { selectAuthStatus, selectCurrentUser, selectIsAuthenticated } from '../../features/auth/authSlice';
import Spinner from '../common/Spinner';

export default function ProtectedRoute({ allowedRoles, children }) {
  const status = useAppSelector(selectAuthStatus);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const user = useAppSelector(selectCurrentUser);
  const location = useLocation();

  if (status === 'idle' || status === 'bootstrapping') {
    return <Spinner fullScreen size="lg" label="Checking session..." />;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }

  return children || <Outlet />;
}
