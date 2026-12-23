import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Calendar, UserCircle, Briefcase, ArrowRight } from 'lucide-react';
import { useAppSelector } from '../../app/hooks';
import { selectCurrentUser } from '../../features/auth/authSlice';
import { applicationsApi } from '../../api/applicationsApi';
import { interviewsApi } from '../../api/interviewsApi';
import { candidatesApi } from '../../api/candidatesApi';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import StageBadge from '../../components/applications/StageBadge';
import { formatDateTimeInTz } from '../../utils/dateUtils';

export default function CandidateDashboardPage() {
  const user = useAppSelector(selectCurrentUser);
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [hasCv, setHasCv] = useState(false);

  useEffect(() => {
    Promise.allSettled([
      applicationsApi.listMine({ limit: 5 }),
      interviewsApi.listMine({ limit: 5 }),
      candidatesApi.getMyProfile(),
    ]).then(([appRes, intRes, profRes]) => {
      if (appRes.status === 'fulfilled') setApplications(appRes.value.data || []);
      if (intRes.status === 'fulfilled') setInterviews(intRes.value.data || []);
      if (profRes.status === 'fulfilled') setHasCv(Boolean(profRes.value.data?.profile?.cv?.fileKey));
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading dashboard..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track your applications, upcoming interviews, and CV status.
          </p>
        </div>
        <Link to="/jobs">
          <Button icon={Briefcase}>Browse Open Roles</Button>
        </Link>
      </div>

      {!hasCv && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-amber-900">Upload your CV to start applying</p>
            <p className="text-xs text-amber-700 mt-0.5">
              A resume (PDF, DOC, or DOCX) is required before submitting applications.
            </p>
          </div>
          <Link to="/candidate/profile">
            <Button size="sm" variant="secondary">Upload CV</Button>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Active Applications</p>
              <p className="text-2xl font-bold text-slate-900">
                {applications.filter((a) => a.isActive !== false).length}
              </p>
            </div>
          </div>
        </Card>
        <Card padding="p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Interviews</p>
              <p className="text-2xl font-bold text-slate-900">{interviews.length}</p>
            </div>
          </div>
        </Card>
        <Card padding="p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <UserCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">CV Status</p>
              <p className="text-lg font-bold text-slate-900">{hasCv ? 'Uploaded' : 'Missing'}</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Applications</h2>
            <Link to="/candidate/applications" className="text-xs font-medium text-indigo-600 hover:underline inline-flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {applications.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">You haven&apos;t applied to any roles yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {applications.map((app) => (
                <div key={app.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {app.job?.title || 'Job Position'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {app.job?.department || ''}
                    </p>
                  </div>
                  <StageBadge stage={app.stage} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Upcoming Interviews</h2>
            <Link to="/candidate/interviews" className="text-xs font-medium text-indigo-600 hover:underline inline-flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {interviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No interviews scheduled yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {interviews.map((iv) => (
                <div key={iv.id} className="py-3">
                  <p className="text-sm font-medium text-slate-900">{iv.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {formatDateTimeInTz(iv.scheduledStartUtc, iv.timezone || user?.timezone || 'UTC')} ({iv.timezone || 'UTC'})
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
