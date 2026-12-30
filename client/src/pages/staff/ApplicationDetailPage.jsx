import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, CalendarPlus, ArrowRightLeft, Sparkles } from 'lucide-react';
import { applicationsApi } from '../../api/applicationsApi';
import { candidatesApi } from '../../api/candidatesApi';
import { interviewsApi } from '../../api/interviewsApi';
import { usersApi } from '../../api/usersApi';
import { aiApi } from '../../api/aiApi';
import { extractApiError } from '../../api/axiosInstance';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { selectCurrentUser } from '../../features/auth/authSlice';
import { showToast } from '../../features/ui/uiSlice';
import {
  canScheduleInterviews,
  canAssignRecruiter,
  canRunAiMatch,
  canRunAiParse,
} from '../../utils/permissions';
import { formatDate } from '../../utils/dateUtils';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import Spinner from '../../components/common/Spinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import StageBadge from '../../components/applications/StageBadge';
import StageTimeline from '../../components/applications/StageTimeline';
import StageTransitionModal from '../../components/applications/StageTransitionModal';
import InterviewFormModal from '../../components/interviews/InterviewFormModal';
import ParsedResumeReviewModal from '../../components/candidates/ParsedResumeReviewModal';
import MatchReportCard from '../../components/ai/MatchReportCard';

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectCurrentUser);
  const role = user?.role;

  const [application, setApplication] = useState(null);
  const [staffOptions, setStaffOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [stageOpen, setStageOpen] = useState(false);
  const [stageLoading, setStageLoading] = useState(false);
  const [stageError, setStageError] = useState('');
  const [stageErrorDetails, setStageErrorDetails] = useState([]);
  const [stageFieldErrors, setStageFieldErrors] = useState({});

  const [interviewOpen, setInterviewOpen] = useState(false);
  const [interviewLoading, setInterviewLoading] = useState(false);
  const [interviewError, setInterviewError] = useState('');
  const [interviewErrorDetails, setInterviewErrorDetails] = useState([]);
  const [interviewFieldErrors, setInterviewFieldErrors] = useState({});

  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState('');
  const [matchReport, setMatchReport] = useState(null);

  const [parsing, setParsing] = useState(false);
  const [parsedDraft, setParsedDraft] = useState(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [parseError, setParseError] = useState('');
  const [parseErrorDetails, setParseErrorDetails] = useState([]);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await applicationsApi.getById(id);
      const app = res.data?.application;
      setApplication(app);
      setMatchReport(app?.aiMatchSummary || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load application.').message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    usersApi
      .staffOptions()
      .then((res) => setStaffOptions(res.data?.users || res.data || []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleDownloadCv = async () => {
    const fileKey = application?.cvSnapshot?.fileKey;
    if (!fileKey) return;
    try {
      const res = await candidatesApi.getCvDownloadUrl(fileKey);
      if (res.data?.url) window.open(res.data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      dispatch(showToast({ type: 'error', title: 'Download failed', message: extractApiError(err).message }));
    }
  };

  const handleStageTransition = async (payload) => {
    setStageLoading(true);
    setStageError('');
    setStageErrorDetails([]);
    setStageFieldErrors({});
    try {
      const res = await applicationsApi.transitionStage(id, payload);
      setApplication(res.data?.application);
      setStageOpen(false);
      dispatch(showToast({ type: 'success', title: `Stage updated to ${payload.newStage}` }));
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setStageError(apiErr.message);
      setStageErrorDetails(apiErr.details || []);
      setStageFieldErrors(apiErr.fieldErrors || {});
    } finally {
      setStageLoading(false);
    }
  };

  const handleAssignRecruiter = async (recruiterId) => {
    if (!recruiterId) return;
    try {
      const res = await applicationsApi.assignRecruiter(id, recruiterId);
      setApplication(res.data?.application);
      dispatch(showToast({ type: 'success', title: 'Recruiter assigned' }));
    } catch (err) {
      dispatch(showToast({ type: 'error', title: 'Assignment failed', message: extractApiError(err, { action: 'save' }).message }));
    }
  };

  const handleScheduleInterview = async (payload) => {
    setInterviewLoading(true);
    setInterviewError('');
    setInterviewErrorDetails([]);
    setInterviewFieldErrors({});
    try {
      await interviewsApi.create(payload);
      setInterviewOpen(false);
      dispatch(showToast({ type: 'success', title: 'Interview scheduled' }));
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setInterviewError(apiErr.message);
      setInterviewErrorDetails(apiErr.details || []);
      setInterviewFieldErrors(apiErr.fieldErrors || {});
    } finally {
      setInterviewLoading(false);
    }
  };

  const handleGenerateMatch = async () => {
    setMatchLoading(true);
    setMatchError('');
    try {
      const res = await aiApi.matchApplication({ applicationId: id });
      setMatchReport(res.data);
      dispatch(showToast({ type: 'success', title: 'Advisory match report generated' }));
    } catch (err) {
      setMatchError(extractApiError(err, 'AI matching is currently unavailable.').message);
    } finally {
      setMatchLoading(false);
    }
  };

  const handleParseCv = async () => {
    const cvFileKey = application?.cvSnapshot?.fileKey;
    if (!cvFileKey) return;
    setParsing(true);
    setParseError('');
    try {
      const res = await aiApi.parseResume({ cvFileKey, applicationId: id });
      setParsedDraft(res.data?.parsedResume);
      setReviewOpen(true);
    } catch (err) {
      dispatch(showToast({ type: 'error', title: 'AI Parse Failed', message: extractApiError(err).message }));
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmParsed = async (cleaned) => {
    setConfirming(true);
    setParseError('');
    setParseErrorDetails([]);
    try {
      await aiApi.confirmResume({ applicationId: id, parsedResume: cleaned });
      setReviewOpen(false);
      dispatch(showToast({ type: 'success', title: 'Parsed resume saved to application' }));
      load();
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setParseError(apiErr.message);
      setParseErrorDetails(apiErr.details || []);
    } finally {
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading application..." />
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={error || 'Application not found.'} />
        <Link to="/staff/applications">
          <Button variant="secondary" icon={ArrowLeft}>Back to Applications</Button>
        </Link>
      </div>
    );
  }

  const candidate = application.candidate || {};
  const job = application.job || {};
  const recruiters = staffOptions.filter((u) => ['recruiter', 'hr_manager'].includes(u.role));

  return (
    <div className="space-y-6">
      <Link to="/staff/applications" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600">
        <ArrowLeft className="w-4 h-4" />
        Back to Applications
      </Link>

      <Card>
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">
                {candidate.firstName ? `${candidate.firstName} ${candidate.lastName || ''}` : candidate.email || 'Candidate'}
              </h1>
              <StageBadge stage={application.stage} />
            </div>
            <p className="text-sm text-slate-600">
              Applied for <strong className="text-slate-900">{job.title || 'Job'}</strong> on{' '}
              {formatDate(application.appliedAt || application.createdAt)}
            </p>
            <p className="text-xs text-slate-500">{candidate.email}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={ArrowRightLeft}
              onClick={() => {
                setStageError('');
                setStageErrorDetails([]);
                setStageFieldErrors({});
                setStageOpen(true);
              }}
            >
              Change Stage
            </Button>
            {canScheduleInterviews(role) && (
              <Button
                size="sm"
                icon={CalendarPlus}
                onClick={() => {
                  setInterviewError('');
                  setInterviewErrorDetails([]);
                  setInterviewFieldErrors({});
                  setInterviewOpen(true);
                }}
              >
                Schedule Interview
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {application.coverLetter && (
            <Card>
              <h2 className="text-base font-semibold text-slate-900 mb-2">Cover Letter</h2>
              <p className="text-sm text-slate-700 whitespace-pre-line">{application.coverLetter}</p>
            </Card>
          )}

          {canRunAiMatch(role) && (
            <MatchReportCard
              match={matchReport}
              loading={matchLoading}
              error={matchError}
              onGenerate={handleGenerateMatch}
            />
          )}

          <Card>
            <h2 className="text-base font-semibold text-slate-900 mb-4">Immutable Stage History</h2>
            <StageTimeline history={application.statusHistory || []} timeZone={user?.timezone || 'UTC'} />
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="text-base font-semibold text-slate-900 mb-3">CV Snapshot</h2>
            {application.cvSnapshot?.fileKey ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-700 break-all">{application.cvSnapshot.originalName}</p>
                <div className="flex flex-col gap-2">
                  <Button variant="secondary" size="sm" icon={Download} onClick={handleDownloadCv}>
                    Download CV (5-min link)
                  </Button>
                  {canRunAiParse(role) && (
                    <Button variant="outline" size="sm" icon={Sparkles} loading={parsing} onClick={handleParseCv}>
                      AI Parse Resume Draft
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No CV attached.</p>
            )}
          </Card>

          {canAssignRecruiter(role) && (
            <Card>
              <h2 className="text-base font-semibold text-slate-900 mb-3">Assigned Recruiter</h2>
              <Select
                placeholder="Assign recruiter..."
                value={application.assignedRecruiterId || ''}
                onChange={(e) => handleAssignRecruiter(e.target.value)}
                options={recruiters.map((r) => ({
                  value: r.id,
                  label: `${r.firstName} ${r.lastName}`,
                }))}
              />
            </Card>
          )}
        </div>
      </div>

      <StageTransitionModal
        isOpen={stageOpen}
        onClose={() => setStageOpen(false)}
        application={application}
        userRole={role}
        onSubmit={handleStageTransition}
        loading={stageLoading}
        error={stageError}
        errorDetails={stageErrorDetails}
        fieldErrors={stageFieldErrors}
      />

      <InterviewFormModal
        isOpen={interviewOpen}
        onClose={() => setInterviewOpen(false)}
        mode="create"
        applicationId={application.id}
        staffOptions={staffOptions}
        onSubmit={handleScheduleInterview}
        loading={interviewLoading}
        error={interviewError}
        errorDetails={interviewErrorDetails}
        fieldErrors={interviewFieldErrors}
      />

      <ParsedResumeReviewModal
        isOpen={reviewOpen}
        onClose={() => setReviewOpen(false)}
        draft={parsedDraft}
        onConfirm={handleConfirmParsed}
        loading={confirming}
        error={parseError}
        errorDetails={parseErrorDetails}
      />
    </div>
  );
}
