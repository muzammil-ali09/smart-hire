import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Briefcase, Edit, Globe, Lock, Archive, Trash2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { selectCurrentUser } from '../../features/auth/authSlice';
import { fetchStaffJobs } from '../../features/jobs/jobsSlice';
import { jobsApi } from '../../api/jobsApi';
import { extractApiError } from '../../api/axiosInstance';
import { showToast } from '../../features/ui/uiSlice';
import { canCreateOrEditJobs, canArchiveOrDeleteJobs } from '../../utils/permissions';
import { JOB_STATUSES, formatLabel } from '../../utils/constants';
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
import ConfirmDialog from '../../components/common/ConfirmDialog';

const STATUS_BADGE = {
  draft: 'slate',
  published: 'green',
  closed: 'amber',
  archived: 'rose',
};

export default function ManageJobsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const role = user?.role;
  const { staffList, meta, loading, error } = useAppSelector((state) => state.jobs);

  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(
    (p = page, search = q, st = status) => {
      const params = { page: p, limit: 15 };
      if (search) params.q = search;
      if (st) params.status = st;
      dispatch(fetchStaffJobs(params));
    },
    [dispatch, page, q, status]
  );

  useEffect(() => {
    load(page, q, status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status]);

  const runAction = async (id, fn, successTitle, actionType = 'save') => {
    setBusyId(id);
    try {
      await fn(id);
      dispatch(showToast({ type: 'success', title: successTitle }));
      load(page, q, status);
    } catch (err) {
      dispatch(
        showToast({
          type: 'error',
          title: 'Action failed',
          message: extractApiError(err, { action: actionType }).message,
        })
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Jobs</h1>
          <p className="text-sm text-slate-500 mt-0.5">Create, edit, publish, close, and archive job requisitions.</p>
        </div>
        {canCreateOrEditJobs(role) && (
          <Link to="/staff/jobs/new">
            <Button icon={Plus}>New Job</Button>
          </Link>
        )}
      </div>

      <Card padding="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            load(1, q, status);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <Input
            placeholder="Search jobs by title or department..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            wrapperClassName="flex-1"
          />
          <Select
            placeholder="All statuses"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={JOB_STATUSES.map((s) => ({ value: s, label: formatLabel(s) }))}
            wrapperClassName="sm:w-44"
          />
          <Button type="submit" variant="secondary">Search</Button>
        </form>
      </Card>

      <ErrorBanner message={error} onRetry={() => load(page, q, status)} />

      {loading ? (
        <div className="py-16">
          <Spinner size="lg" label="Loading jobs..." />
        </div>
      ) : staffList.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs found"
          description="Create your first job posting or adjust your filters."
        />
      ) : (
        <>
          <Card padding="p-0" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Title</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Created</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {staffList.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        <div>{job.title}</div>
                        <div className="text-xs text-slate-500 font-normal">{job.location} &middot; {formatLabel(job.employmentType)}</div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{job.department}</td>
                      <td className="px-5 py-3.5">
                        <Badge variant={STATUS_BADGE[job.status] || 'slate'}>{formatLabel(job.status)}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">{formatDate(job.createdAt)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {canCreateOrEditJobs(role) && (
                            <Link to={`/staff/jobs/${job.id}/edit`}>
                              <Button variant="ghost" size="sm" icon={Edit} title="Edit">Edit</Button>
                            </Link>
                          )}
                          {canCreateOrEditJobs(role) && ['draft', 'closed'].includes(job.status) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Globe}
                              loading={busyId === job.id}
                              onClick={() => runAction(job.id, jobsApi.publish, 'Job published')}
                            >
                              Publish
                            </Button>
                          )}
                          {canCreateOrEditJobs(role) && job.status === 'published' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Lock}
                              loading={busyId === job.id}
                              onClick={() => runAction(job.id, jobsApi.close, 'Job closed')}
                            >
                              Close
                            </Button>
                          )}
                          {canArchiveOrDeleteJobs(role) && job.status !== 'archived' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Archive}
                              loading={busyId === job.id}
                              onClick={() => runAction(job.id, jobsApi.archive, 'Job archived')}
                            >
                              Archive
                            </Button>
                          )}
                          {canArchiveOrDeleteJobs(role) && job.status === 'draft' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-rose-600 hover:bg-rose-50"
                              icon={Trash2}
                              onClick={() => setDeleteTarget(job)}
                            />
                          )}
                        </div>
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

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        loading={busyId === deleteTarget?.id}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await runAction(deleteTarget.id, jobsApi.remove, 'Draft job deleted', 'delete');
          setDeleteTarget(null);
        }}
        title="Delete draft job?"
        message={`Permanently delete "${deleteTarget?.title}"? This is only allowed for draft jobs with zero applications.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
