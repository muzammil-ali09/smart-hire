import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Eye } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchStaffInterviews } from '../../features/interviews/interviewsSlice';
import { INTERVIEW_STATUSES, formatLabel } from '../../utils/constants';
import { formatDateTimeInTz } from '../../utils/dateUtils';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';

const STATUS_BADGE = {
  scheduled: 'indigo',
  rescheduled: 'amber',
  completed: 'green',
  cancelled: 'rose',
  no_show: 'slate',
};

export default function InterviewsListPage() {
  const dispatch = useAppDispatch();
  const { list, meta, loading, error } = useAppSelector((state) => state.interviews);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const load = (p = page, st = status) => {
    const params = { page: p, limit: 15 };
    if (st) params.status = st;
    dispatch(fetchStaffInterviews(params));
  };

  useEffect(() => {
    load(page, status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Interviews</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage scheduled interviews, reschedules, and feedback.</p>
        </div>
        <Select
          placeholder="All statuses"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          options={INTERVIEW_STATUSES.map((s) => ({ value: s, label: formatLabel(s) }))}
          wrapperClassName="sm:w-44"
        />
      </div>

      <ErrorBanner message={error} onRetry={() => load(page, status)} />

      {loading ? (
        <div className="py-16">
          <Spinner size="lg" label="Loading interviews..." />
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No interviews found"
          description="Schedule interviews from any application detail page."
        />
      ) : (
        <>
          <Card padding="p-0" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Interview</th>
                    <th className="px-5 py-3">Date &amp; Time</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {list.map((iv) => (
                    <tr key={iv.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900">{iv.title}</div>
                        <div className="text-xs text-slate-500">Round {iv.round} &middot; {iv.job?.title || ''}</div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        <div>{formatDateTimeInTz(iv.scheduledStartUtc, iv.timezone || 'UTC')}</div>
                        <div className="text-xs text-slate-400">{iv.timezone || 'UTC'}</div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{formatLabel(iv.interviewType)}</td>
                      <td className="px-5 py-3.5">
                        <Badge variant={STATUS_BADGE[iv.status] || 'slate'}>{formatLabel(iv.status)}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link to={`/staff/interviews/${iv.id}`}>
                          <Button variant="secondary" size="sm" icon={Eye}>View</Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}
    </div>
  );
}
