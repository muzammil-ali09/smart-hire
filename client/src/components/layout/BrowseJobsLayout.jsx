import { useAppSelector } from '../../app/hooks';
import { selectCurrentUser, selectIsAuthenticated } from '../../features/auth/authSlice';
import DashboardLayout from './DashboardLayout';
import PublicLayout from './PublicLayout';

export default function BrowseJobsLayout() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const user = useAppSelector(selectCurrentUser);

  if (isAuthenticated && user) {
    return <DashboardLayout />;
  }

  return <PublicLayout />;
}
