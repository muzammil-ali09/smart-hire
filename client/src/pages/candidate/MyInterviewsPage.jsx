import { useEffect, useState } from 'react';
import { Calendar, MapPin, Video } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchMyInterviews } from '../../features/interviews/interviewsSlice';
import { selectCurrentUser } from '../../features/auth/authSlice';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import { formatDateTimeInTz } from '../../utils/dateUtils';
import { formatLabel } from '../../utils/constants';

const STATUS_BADGE = {
  scheduled: 'indigo',
  rescheduled: 'amber',
  completed: 'green',
  cancelled: 'rose',
  no_show: 'slate',
};

export default function MyInterviewsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const { list, meta, loading, error } = useAppSelector((state) => state.interviews);
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(fetchMyInterviews({ page, limit: 10 }));
  }, [dispatch, page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Interviews</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          View your scheduled interviews and meeting details.
        </p>
      </div>

      <ErrorBanner message={error} onRetry={() => dispatch(fetchMyInterviews({ page, limit: 10 }))} />

      {loading ? (
        <div className="py-16">
          <Spinner size="lg" label="Loading interviews..." />
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No interviews scheduled"
          description="When a hiring team invites you to an interview, details will appear here."
        />
      ) : (
        <>
          <div className="space-y-3">
            {list.map((iv) => (
              <Card key={iv.id} padding="p-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">{iv.title}</h3>
                      <Badge variant={STATUS_BADGE[iv.status] || 'slate'}>{formatLabel(iv.status)}</Badge>
                      <Badge variant="blue">Round {iv.round}</Badge>
                    </div>
                    <p className="text-sm text-slate-600">
                      {iv.job?.title || ''}
                    </p>
                    <p className="text-sm text-slate-700 font-medium">
                      {formatDateTimeInTz(iv.scheduledStartUtc, iv.timezone || user?.timezone || 'UTC')}
                      <span className="text-xs font-normal text-slate-500 ml-2">({iv.timezone || 'UTC'})</span>
                    </p>
                    {iv.meetingLinkOrLocation && (
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        {iv.interviewType === 'video' ? <Video className="w-3.5 h-3.5 text-indigo-500" /> : <MapPin className="w-3.5 h-3.5 text-indigo-500" />}
                        {iv.meetingLinkOrLocation.startsWith('http') ? (
                          <a href={iv.meetingLinkOrLocation} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
                            {iv.meetingLinkOrLocation}
                          </a>
                        ) : (
                          <span>{iv.meetingLinkOrLocation}</span>
                        )}
                      </p>
                    )}
                    {iv.notes && <p className="text-xs text-slate-500 pt-1">{iv.notes}</p>}
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <Pagination meta={meta} onPageChange={(p) => setPage(p)} />
        </>
      )}
    </div>
  );
}
