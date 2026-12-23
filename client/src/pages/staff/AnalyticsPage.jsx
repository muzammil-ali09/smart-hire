import { useEffect, useState } from 'react';
import { Briefcase, FileText, Calendar, TrendingUp } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi';
import { extractApiError } from '../../api/axiosInstance';
import { APPLICATION_STAGES } from '../../utils/constants';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import ErrorBanner from '../../components/common/ErrorBanner';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    analyticsApi
      .overview()
      .then((res) => setData(res.data))
      .catch((err) => setError(extractApiError(err, 'Failed to load analytics.').message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading analytics..." />
      </div>
    );
  }

  const maxCount = Math.max(
    1,
    ...APPLICATION_STAGES.map((s) => data?.applicationsByStage?.[s] ?? 0)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Recruitment Analytics</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          MVP snapshot of active jobs, application pipeline distribution, and upcoming interviews.
        </p>
      </div>

      <ErrorBanner message={error} />

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Jobs', value: data.totalJobs ?? 0, icon: Briefcase },
              { label: 'Published Jobs', value: data.publishedJobs ?? data.activeJobs ?? 0, icon: Briefcase },
              { label: 'Active Applications', value: data.activeApplications ?? data.totalApplications ?? 0, icon: FileText },
              { label: 'Recent (7 Days)', value: data.recentApplications7d ?? 0, icon: TrendingUp },
              { label: 'Upcoming Interviews', value: data.upcomingInterviews ?? 0, icon: Calendar },
            ].map(({ label, value, icon: Icon }) => (
              <Card key={label} padding="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{label}</p>
                    <p className="text-3xl font-bold text-slate-900 mt-1">{value}</p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <h2 className="text-base font-semibold text-slate-900 mb-5">Pipeline Funnel</h2>
            <div className="space-y-4">
              {APPLICATION_STAGES.map((stage) => {
                const count = data.applicationsByStage?.[stage] ?? 0;
                const pct = Math.round((count / maxCount) * 100);
                return (
                  <div key={stage} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">{stage}</span>
                      <span className="font-semibold text-slate-900">{count}</span>
                    </div>
                    <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
