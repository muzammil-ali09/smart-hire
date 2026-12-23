import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchMyApplications } from '../../features/applications/applicationsSlice';
import { applicationsApi } from '../../api/applicationsApi';
import { extractApiError } from '../../api/axiosInstance';
import { showToast } from '../../features/ui/uiSlice';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Select from '../../components/common/Select';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import Modal from '../../components/common/Modal';
import Textarea from '../../components/common/Textarea';
import StageBadge from '../../components/applications/StageBadge';
import { APPLICATION_STAGES } from '../../utils/constants';
import { formatDate } from '../../utils/dateUtils';

export default function MyApplicationsPage() {
  const dispatch = useAppDispatch();
  const { list, meta, loading, error } = useAppSelector((state) => state.applications);
  const [stage, setStage] = useState('');
  const [page, setPage] = useState(1);

  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawReason, setWithdrawReason] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  const load = (p = page, s = stage) => {
    const params = { page: p, limit: 10 };
    if (s) params.stage = s;
    dispatch(fetchMyApplications(params));
  };

  useEffect(() => {
    load(page, stage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, stage]);

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await applicationsApi.withdraw(withdrawTarget.id, withdrawReason.trim() || undefined);
      dispatch(showToast({ type: 'info', title: 'Application withdrawn' }));
      setWithdrawTarget(null);
      setWithdrawReason('');
      load(page, stage);
    } catch (err) {
      dispatch(showToast({ type: 'error', title: 'Withdraw failed', message: extractApiError(err).message }));
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
          <p className="text-sm text-slate-500 mt-0.5">Track your progress across all submitted applications.</p>
        </div>
        <div className="w-full sm:w-48">
          <Select
            aria-label="Filter by stage"
            placeholder="All stages"
            value={stage}
            onChange={(e) => {
              setStage(e.target.value);
              setPage(1);
            }}
            options={APPLICATION_STAGES}
          />
        </div>
      </div>

      <ErrorBanner message={error} onRetry={() => load(page, stage)} />

      {loading ? (
        <div className="py-16">
          <Spinner size="lg" label="Loading applications..." />
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No applications yet"
          description="Explore open roles and submit your first application."
          action={
            <Link to="/jobs">
              <Button>Browse Jobs</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {list.map((app) => (
              <Card key={app.id} padding="p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {app.job?.title || 'Job Position'}
                      </h3>
                      <StageBadge stage={app.stage} />
                      {app.isActive === false && <Badge variant="slate">Withdrawn</Badge>}
                    </div>
                    <p className="text-sm text-slate-600">
                      {[app.job?.department, app.job?.location].filter(Boolean).join(' · ')}
                    </p>
                    <p className="text-xs text-slate-500">
                      Applied on {formatDate(app.appliedAt || app.createdAt)}
                    </p>
                  </div>

                  {app.isActive !== false && !['Hired', 'Rejected'].includes(app.stage) && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setWithdrawTarget(app);
                        setWithdrawReason('');
                      }}
                    >
                      Withdraw
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}

      <Modal
        isOpen={Boolean(withdrawTarget)}
        onClose={() => setWithdrawTarget(null)}
        title="Withdraw Application"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setWithdrawTarget(null)} disabled={withdrawing}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleWithdraw} loading={withdrawing}>
              Confirm Withdraw
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            Are you sure you want to withdraw your application? You can re-apply later if the job is still published.
          </p>
          <Textarea
            label="Reason (Optional)"
            rows={3}
            value={withdrawReason}
            onChange={(e) => setWithdrawReason(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
