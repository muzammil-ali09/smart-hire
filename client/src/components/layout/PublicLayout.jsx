import { Link, Outlet } from 'react-router-dom';
import { Briefcase, LogIn, UserPlus, LayoutDashboard } from 'lucide-react';
import { useAppSelector } from '../../app/hooks';
import { selectCurrentUser, selectIsAuthenticated } from '../../features/auth/authSlice';
import { getDashboardHome } from '../../utils/permissions';
import Button from '../common/Button';

export default function PublicLayout() {
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const user = useAppSelector(selectCurrentUser);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-sm group-hover:bg-indigo-700 transition-colors">
              <Briefcase className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Smart<span className="text-indigo-600">Hire</span>
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-6">
            <Link to="/" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">
              Home
            </Link>
            <Link to="/jobs" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">
              Open Roles
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated && user ? (
              <Link to={getDashboardHome(user.role)}>
                <Button size="sm" icon={LayoutDashboard}>
                  Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm" icon={LogIn}>
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" icon={UserPlus}>
                    Create account
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-indigo-600" />
            <span className="font-semibold text-slate-700">SmartHire</span>
            <span>— AI-Assisted Recruitment Management</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/jobs" className="hover:text-indigo-600 transition-colors">Browse Jobs</Link>
            <Link to="/login" className="hover:text-indigo-600 transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-indigo-600 transition-colors">Candidate Sign Up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
