import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Eye } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchStaffApplications } from '../../features/applications/applicationsSlice';
import { APPLICATION_STAGES } from '../../utils/constants';
import { formatDate } from '../../utils/dateUtils';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import StageBadge from '../../components/applications/StageBadge';

export default function ApplicationsListPage() {
  const dispatch = useAppDispatch();
  const { list, meta, loading, error } = useAppSelector((state) => state.applications);
  const [q, setQ] = useState('');
  const [stage, setStage] = useState('');
  const [includeWithdrawn, setIncludeWithdrawn] = useState(false);
  const [page, setPage] = useState(1);

  const load = useCallback(
    (p = page, search = q, st = stage, incW = includeWithdrawn) => {
      const params = { page: p, limit: 15 };
      if (search) params.q = search;
      if (st) params.stage = st;
      if (incW) params.includeWithdrawn = true;
      dispatch(fetchStaffApplications(params));
    },
    [dispatch, page, q, stage, includeWithdrawn]
  );

  useEffect(() => {
    load(page, q, stage, includeWithdrawn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, stage, includeWithdrawn]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Applications</h1>
        <p className="text-sm text-slate-500 mt-0.5">Review candidates, transition stages, and schedule interviews.</p>
      </div>

      <Card padding="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            load(1, q, stage, includeWithdrawn);
          }}
          className="flex flex-col sm:flex-row sm:items-center gap-3"
        >
          <Input
            placeholder="Search candidate or job..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            wrapperClassName="flex-1"
          />
          <Select
            placeholder="All stages"
            value={stage}
            onChange={(e) => {
              setStage(e.target.value);
              setPage(1);
            }}
            options={APPLICATION_STAGES}
            wrapperClassName="sm:w-44"
          />
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={includeWithdrawn}
              onChange={(e) => {
                setIncludeWithdrawn(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Include withdrawn
          </label>
          <Button type="submit" variant="secondary">Search</Button>
        </form>
      </Card>

      <ErrorBanner message={error} onRetry={() => load(page, q, stage, includeWithdrawn)} />

      {loading ? (
        <div className="py-16">
          <Spinner size="lg" label="Loading applications..." />
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No applications found"
          description="Applications matching your criteria will appear here."
        />
      ) : (
        <>
          <Card padding="p-0" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Candidate</th>
                    <th className="px-5 py-3">Job</th>
                    <th className="px-5 py-3">Stage</th>
                    <th className="px-5 py-3">Applied</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {list.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900">
                          {app.candidate?.firstName
                            ? `${app.candidate.firstName} ${app.candidate.lastName || ''}`
                            : app.candidate?.email || 'Candidate'}
                        </div>
                        <div className="text-xs text-slate-500">{app.candidate?.email || ''}</div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{app.job?.title || '—'}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <StageBadge stage={app.stage} />
                          {app.isActive === false && <Badge variant="slate">Withdrawn</Badge>}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">{formatDate(app.appliedAt || app.createdAt)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <Link to={`/staff/applications/${app.id}`}>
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
