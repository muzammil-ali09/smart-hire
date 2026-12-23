import { NavLink, Link } from 'react-router-dom';
import {
  Briefcase,
  LayoutDashboard,
  FileText,
  Calendar,
  BarChart3,
  Users,
  MailPlus,
  ShieldAlert,
  UserCircle,
  Bell,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { selectCurrentUser } from '../../features/auth/authSlice';
import { setSidebarOpen } from '../../features/ui/uiSlice';
import { ROLES } from '../../utils/constants';
import {
  canViewAnalytics,
  canViewUsers,
  canManageInvitations,
  canViewAuditLogs,
  isCandidate,
} from '../../utils/permissions';

export default function Sidebar() {
  const user = useAppSelector(selectCurrentUser);
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);
  const dispatch = useAppDispatch();
  const role = user?.role;

  const closeMobile = () => dispatch(setSidebarOpen(false));

  const links = isCandidate(role)
    ? [
        { to: '/candidate/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/jobs', label: 'Browse Jobs', icon: ExternalLink },
        { to: '/candidate/applications', label: 'My Applications', icon: FileText },
        { to: '/candidate/interviews', label: 'My Interviews', icon: Calendar },
        { to: '/candidate/profile', label: 'Profile & CV', icon: UserCircle },
        { to: '/notifications', label: 'Notifications', icon: Bell },
      ]
    : [
        { to: '/staff/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/staff/jobs', label: 'Jobs', icon: Briefcase },
        { to: '/staff/applications', label: 'Applications', icon: FileText },
        { to: '/staff/interviews', label: 'Interviews', icon: Calendar },
        ...(canViewAnalytics(role)
          ? [{ to: '/staff/analytics', label: 'Analytics', icon: BarChart3 }]
          : []),
        ...(canViewUsers(role)
          ? [{ to: '/admin/users', label: 'Users', icon: Users }]
          : []),
        ...(canManageInvitations(role)
          ? [{ to: '/admin/invitations', label: 'Invitations', icon: MailPlus }]
          : []),
        ...(canViewAuditLogs(role)
          ? [{ to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldAlert }]
          : []),
        { to: '/notifications', label: 'Notifications', icon: Bell },
        { to: '/staff/profile', label: 'My Profile', icon: UserCircle },
      ];

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800 shrink-0">
        <Link to="/" onClick={closeMobile} className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <Briefcase className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">
            Smart<span className="text-indigo-400">Hire</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={closeMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-thin">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} onClick={closeMobile} className={navClass}>
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 shrink-0">
        <div className="text-xs text-slate-400 truncate">{user?.email}</div>
        <div className="text-[11px] uppercase tracking-wider font-semibold text-indigo-400 mt-0.5">
          {role === ROLES.HR_MANAGER
            ? 'HR Manager'
            : role === ROLES.HIRING_MANAGER
            ? 'Hiring Manager'
            : role || ''}
        </div>
      </div>
    </aside>
  );
}
