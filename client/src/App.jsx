import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useAppDispatch } from './app/hooks';
import { bootstrapAuth } from './features/auth/authThunks';
import { ROLES, STAFF_ROLES } from './utils/constants';
import ProtectedRoute from './components/auth/ProtectedRoute';
import PublicLayout from './components/layout/PublicLayout';
import BrowseJobsLayout from './components/layout/BrowseJobsLayout';
import AuthLayout from './components/layout/AuthLayout';
import DashboardLayout from './components/layout/DashboardLayout';
import ToastContainer from './components/common/ToastContainer';

import {
  HomePage,
  JobsBoardPage,
  JobDetailPage,
  LoginPage,
  RegisterPage,
  AcceptInvitePage,
  VerifyEmailPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  CandidateDashboardPage,
  CandidateProfilePage,
  MyApplicationsPage,
  MyInterviewsPage,
  StaffDashboardPage,
  ManageJobsPage,
  JobCreateEditPage,
  ApplicationsListPage,
  ApplicationDetailPage,
  InterviewsListPage,
  InterviewDetailPage,
  AnalyticsPage,
  StaffProfilePage,
  UsersManagementPage,
  InvitationsPage,
  AuditLogsPage,
  NotificationsPage,
  ForbiddenPage,
  NotFoundPage,
} from './pages';

export default function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(bootstrapAuth());
  }, [dispatch]);

  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Browse Jobs (DashboardLayout for authenticated users, PublicLayout for guests) */}
        <Route element={<BrowseJobsLayout />}>
          <Route path="/jobs" element={<JobsBoardPage />} />
          <Route path="/jobs/:idOrSlug" element={<JobDetailPage />} />
        </Route>

        {/* Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/accept-invite" element={<AcceptInvitePage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        {/* Candidate Dashboard Routes */}
        <Route element={<ProtectedRoute allowedRoles={[ROLES.CANDIDATE]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/candidate/dashboard" element={<CandidateDashboardPage />} />
            <Route path="/candidate/profile" element={<CandidateProfilePage />} />
            <Route path="/candidate/applications" element={<MyApplicationsPage />} />
            <Route path="/candidate/interviews" element={<MyInterviewsPage />} />
          </Route>
        </Route>

        {/* Staff Dashboard Routes */}
        <Route element={<ProtectedRoute allowedRoles={STAFF_ROLES} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/staff/dashboard" element={<StaffDashboardPage />} />
            <Route path="/staff/jobs" element={<ManageJobsPage />} />
            <Route
              path="/staff/jobs/new"
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER]}>
                  <JobCreateEditPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/staff/jobs/:id/edit"
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER]}>
                  <JobCreateEditPage />
                </ProtectedRoute>
              }
            />
            <Route path="/staff/applications" element={<ApplicationsListPage />} />
            <Route path="/staff/applications/:id" element={<ApplicationDetailPage />} />
            <Route path="/staff/interviews" element={<InterviewsListPage />} />
            <Route path="/staff/interviews/:id" element={<InterviewDetailPage />} />
            <Route
              path="/staff/analytics"
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.HR_MANAGER, ROLES.RECRUITER]}>
                  <AnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/staff/profile" element={<StaffProfilePage />} />
          </Route>
        </Route>

        {/* Admin / HR Routes */}
        <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN, ROLES.HR_MANAGER]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin/users" element={<UsersManagementPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin/invitations" element={<InvitationsPage />} />
            <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
          </Route>
        </Route>

        {/* Shared Authenticated Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
