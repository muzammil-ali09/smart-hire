import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, FileText, Calendar, TrendingUp, Plus, ArrowRight } from 'lucide-react';
import { useAppSelector } from '../../app/hooks';
import { selectCurrentUser } from '../../features/auth/authSlice';
import { analyticsApi } from '../../api/analyticsApi';
import { applicationsApi } from '../../api/applicationsApi';
import { interviewsApi } from '../../api/interviewsApi';
import { canViewAnalytics, canCreateOrEditJobs } from '../../utils/permissions';
import { APPLICATION_STAGES, STAGE_COLORS } from '../../utils/constants';
import { formatDateTimeInTz } from '../../utils/dateUtils';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import StageBadge from '../../components/applications/StageBadge';

export default function StaffDashboardPage() {
  const user = useAppSelector(selectCurrentUser);
  const role = user?.role;

  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [recentApps, setRecentApps] = useState([]);
  const [upcomingInterviews, setUpcomingInterviews] = useState([]);

  useEffect(() => {
    const tasks = [
      applicationsApi.listStaff({ limit: 5 }),
      interviewsApi.listStaff({ limit: 5 }),
    ];
    if (canViewAnalytics(role)) {
      tasks.push(analyticsApi.overview());
    }

    Promise.allSettled(tasks).then(([appRes, intRes, ovRes]) => {
      if (appRes.status === 'fulfilled') setRecentApps(appRes.value.data || []);
      if (intRes.status === 'fulfilled') setUpcomingInterviews(intRes.value.data || []);
      if (ovRes?.status === 'fulfilled') setOverview(ovRes.value.data);
      setLoading(false);
    });
  }, [role]);

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading staff dashboard..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.firstName}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Overview of your active hiring pipeline and upcoming interviews.
          </p>
        </div>
        {canCreateOrEditJobs(role) && (
          <Link to="/staff/jobs/new">
            <Button icon={Plus}>Create Job</Button>
          </Link>
        )}
      </div>

      {overview && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Published Jobs', value: overview.publishedJobs ?? overview.activeJobs ?? 0, icon: Briefcase, color: 'bg-indigo-50 text-indigo-600' },
            { label: 'Total Applications', value: overview.totalApplications ?? 0, icon: FileText, color: 'bg-blue-50 text-blue-600' },
            { label: 'Last 7 Days', value: overview.recentApplications7d ?? 0, icon: TrendingUp, color: 'bg-emerald-50 text-emerald-600' },
            { label: 'Upcoming Interviews', value: overview.upcomingInterviews ?? 0, icon: Calendar, color: 'bg-purple-50 text-purple-600' },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label} padding="p-5">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">{label}</p>
                  <p className="text-2xl font-bold text-slate-900">{value}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {overview?.applicationsByStage && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Applications by Stage</h2>
            <Link to="/staff/analytics" className="text-xs font-medium text-indigo-600 hover:underline inline-flex items-center gap-1">
              Full analytics <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {APPLICATION_STAGES.map((stage) => (
              <div key={stage} className={`rounded-lg border p-3 text-center ${STAGE_COLORS[stage]}`}>
                <p className="text-2xl font-bold">{overview.applicationsByStage[stage] ?? 0}</p>
                <p className="text-xs font-medium mt-0.5">{stage}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Applications</h2>
            <Link to="/staff/applications" className="text-xs font-medium text-indigo-600 hover:underline inline-flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentApps.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No applications yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentApps.map((app) => (
                <Link
                  key={app.id}
                  to={`/staff/applications/${app.id}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {app.candidate?.firstName
                        ? `${app.candidate.firstName} ${app.candidate.lastName || ''}`
                        : app.candidate?.email || 'Candidate'}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{app.job?.title || 'Job'}</p>
                  </div>
                  <StageBadge stage={app.stage} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Upcoming Interviews</h2>
            <Link to="/staff/interviews" className="text-xs font-medium text-indigo-600 hover:underline inline-flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {upcomingInterviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No interviews scheduled.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingInterviews.map((iv) => (
                <Link
                  key={iv.id}
                  to={`/staff/interviews/${iv.id}`}
                  className="py-3 block hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <p className="text-sm font-medium text-slate-900">{iv.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDateTimeInTz(iv.scheduledStartUtc, iv.timezone || 'UTC')} ({iv.timezone || 'UTC'})
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
