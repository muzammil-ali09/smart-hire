import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CalendarClock, CheckCircle2, XCircle, MessageSquarePlus, Video } from 'lucide-react';
import { interviewsApi } from '../../api/interviewsApi';
import { extractApiError } from '../../api/axiosInstance';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { selectCurrentUser } from '../../features/auth/authSlice';
import { showToast } from '../../features/ui/uiSlice';
import { canScheduleInterviews } from '../../utils/permissions';
import { formatDateTimeInTz } from '../../utils/dateUtils';
import { formatLabel } from '../../utils/constants';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import Modal from '../../components/common/Modal';
import Textarea from '../../components/common/Textarea';
import InterviewFormModal from '../../components/interviews/InterviewFormModal';
import FeedbackFormModal from '../../components/interviews/FeedbackFormModal';

export default function InterviewDetailPage() {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const role = user?.role;

  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');
  const [rescheduleErrorDetails, setRescheduleErrorDetails] = useState([]);
  const [rescheduleFieldErrors, setRescheduleFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackErrorDetails, setFeedbackErrorDetails] = useState([]);
  const [feedbackFieldErrors, setFeedbackFieldErrors] = useState({});

  const load = () => {
    setLoading(true);
    setError('');
    interviewsApi
      .getById(id)
      .then((res) => setInterview(res.data?.interview))
      .catch((err) => setError(extractApiError(err, 'Failed to load interview.').message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const isAssignedInterviewer = (interview?.interviewers || []).some(
    (i) => (i.id || i._id || i) === user?.id
  );

  const handleReschedule = async (payload) => {
    setSaving(true);
    setRescheduleError('');
    setRescheduleErrorDetails([]);
    setRescheduleFieldErrors({});
    try {
      const res = await interviewsApi.reschedule(id, payload);
      setInterview(res.data?.interview);
      setRescheduleOpen(false);
      dispatch(showToast({ type: 'success', title: 'Interview rescheduled' }));
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setRescheduleError(apiErr.message);
      setRescheduleErrorDetails(apiErr.details || []);
      setRescheduleFieldErrors(apiErr.fieldErrors || {});
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    setSaving(true);
    try {
      const res = await interviewsApi.cancel(id, cancelReason.trim() || undefined);
      setInterview(res.data?.interview);
      setCancelOpen(false);
      dispatch(showToast({ type: 'info', title: 'Interview cancelled' }));
    } catch (err) {
      dispatch(showToast({ type: 'error', title: 'Cancel failed', message: extractApiError(err, { action: 'delete' }).message }));
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    setSaving(true);
    try {
      const res = await interviewsApi.complete(id);
      setInterview(res.data?.interview);
      dispatch(showToast({ type: 'success', title: 'Marked as completed' }));
    } catch (err) {
      dispatch(showToast({ type: 'error', title: 'Action failed', message: extractApiError(err, { action: 'save' }).message }));
    } finally {
      setSaving(false);
    }
  };

  const handleFeedback = async (payload) => {
    setSaving(true);
    setFeedbackError('');
    setFeedbackErrorDetails([]);
    setFeedbackFieldErrors({});
    try {
      const res = await interviewsApi.submitFeedback(id, payload);
      setInterview(res.data?.interview);
      setFeedbackOpen(false);
      dispatch(showToast({ type: 'success', title: 'Feedback submitted' }));
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setFeedbackError(apiErr.message);
      setFeedbackErrorDetails(apiErr.details || []);
      setFeedbackFieldErrors(apiErr.fieldErrors || {});
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading interview..." />
      </div>
    );
  }

  if (error || !interview) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={error || 'Interview not found.'} />
        <Link to="/staff/interviews">
          <Button variant="secondary" icon={ArrowLeft}>Back to Interviews</Button>
        </Link>
      </div>
    );
  }

  const myFeedback = (interview.feedback || []).find(
    (f) => (f.interviewerId?.id || f.interviewerId?._id || f.interviewerId) === user?.id
  );

  return (
    <div className="space-y-6 max-w-5xl">
      <Link to="/staff/interviews" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600">
        <ArrowLeft className="w-4 h-4" />
        Back to Interviews
      </Link>

      <Card>
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">{interview.title}</h1>
              <Badge variant="indigo">{formatLabel(interview.status)}</Badge>
              <Badge variant="blue">Round {interview.round}</Badge>
            </div>
            <p className="text-sm text-slate-700 font-medium">
              {formatDateTimeInTz(interview.scheduledStartUtc, interview.timezone || 'UTC')} –{' '}
              {formatDateTimeInTz(interview.scheduledEndUtc, interview.timezone || 'UTC', { timeStyle: 'short', dateStyle: undefined })}{' '}
              <span className="text-slate-500 font-normal">({interview.timezone || 'UTC'})</span>
            </p>
            {interview.meetingLinkOrLocation && (
              <p className="text-sm text-indigo-600 flex items-center gap-1.5">
                <Video className="w-4 h-4" />
                {interview.meetingLinkOrLocation}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {isAssignedInterviewer && (
              <Button
                size="sm"
                icon={MessageSquarePlus}
                onClick={() => {
                  setFeedbackError('');
                  setFeedbackErrorDetails([]);
                  setFeedbackFieldErrors({});
                  setFeedbackOpen(true);
                }}
              >
                {myFeedback ? 'Edit My Feedback' : 'Submit Feedback'}
              </Button>
            )}
            {canScheduleInterviews(role) && interview.status !== 'cancelled' && interview.status !== 'completed' && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={CalendarClock}
                  onClick={() => {
                    setRescheduleError('');
                    setRescheduleErrorDetails([]);
                    setRescheduleFieldErrors({});
                    setRescheduleOpen(true);
                  }}
                >
                  Reschedule
                </Button>
                <Button variant="secondary" size="sm" icon={CheckCircle2} onClick={handleComplete} loading={saving}>
                  Complete
                </Button>
                <Button variant="danger" size="sm" icon={XCircle} onClick={() => setCancelOpen(true)}>
                  Cancel
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="text-base font-semibold text-slate-900 mb-3">Interview Feedback ({interview.feedback?.length || 0})</h2>
        {!interview.feedback?.length ? (
          <p className="text-sm text-slate-500">No feedback submitted yet.</p>
        ) : (
          <div className="space-y-4">
            {interview.feedback.map((fb, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900">
                    {fb.interviewer?.firstName
                      ? `${fb.interviewer.firstName} ${fb.interviewer.lastName || ''}`
                      : 'Interviewer'}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant="indigo">Rating: {fb.rating}/5</Badge>
                    <Badge variant="slate">{formatLabel(fb.recommendation)}</Badge>
                  </div>
                </div>
                {fb.strengths && <p className="text-sm text-slate-700"><strong>Strengths:</strong> {fb.strengths}</p>}
                {fb.concerns && <p className="text-sm text-slate-700"><strong>Concerns:</strong> {fb.concerns}</p>}
              </div>
            ))}
          </div>
        )}
      </Card>

      <InterviewFormModal
        isOpen={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        mode="reschedule"
        initialInterview={interview}
        onSubmit={handleReschedule}
        loading={saving}
        error={rescheduleError}
        errorDetails={rescheduleErrorDetails}
        fieldErrors={rescheduleFieldErrors}
      />

      <FeedbackFormModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        initialFeedback={myFeedback}
        onSubmit={handleFeedback}
        loading={saving}
        error={feedbackError}
        errorDetails={feedbackErrorDetails}
        fieldErrors={feedbackFieldErrors}
      />

      <Modal
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel Interview"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>Back</Button>
            <Button variant="danger" onClick={handleCancel} loading={saving}>Confirm Cancel</Button>
          </>
        }
      >
        <Textarea
          label="Cancellation Reason (Optional)"
          rows={3}
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
        />
      </Modal>
    </div>
  );
}
