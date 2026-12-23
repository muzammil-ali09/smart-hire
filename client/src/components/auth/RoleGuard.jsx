import { useAppSelector } from '../../app/hooks';
import { selectCurrentUser } from '../../features/auth/authSlice';

export default function RoleGuard({ allowedRoles = [], fallback = null, children }) {
  const user = useAppSelector(selectCurrentUser);
  if (!user || (allowedRoles.length > 0 && !allowedRoles.includes(user.role))) {
    return fallback;
  }
  return children;
}
