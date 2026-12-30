import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Building2, Briefcase, Clock, CheckCircle2, Users } from 'lucide-react';
import { jobsApi } from '../../api/jobsApi';
import { applicationsApi } from '../../api/applicationsApi';
import { extractApiError } from '../../api/axiosInstance';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { selectCurrentUser, selectIsAuthenticated } from '../../features/auth/authSlice';
import { showToast } from '../../features/ui/uiSlice';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Textarea from '../../components/common/Textarea';
import Spinner from '../../components/common/Spinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import Modal from '../../components/common/Modal';
import { formatCurrency, formatLabel } from '../../utils/constants';
import { formatDate } from '../../utils/dateUtils';
import { isCandidate } from '../../utils/permissions';

export default function JobDetailPage() {
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const user = useAppSelector(selectCurrentUser);
  const inDashboard = isAuthenticated && user;

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [applyOpen, setApplyOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [applyErrorDetails, setApplyErrorDetails] = useState([]);
  const [applyFieldErrors, setApplyFieldErrors] = useState({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    jobsApi
      .getPublicByIdOrSlug(idOrSlug)
      .then((res) => {
        if (active) setJob(res.data?.job);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Job not found or no longer published.').message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [idOrSlug]);

  const handleApply = async (e) => {
    e.preventDefault();
    setApplyError('');
    setApplyErrorDetails([]);
    setApplyFieldErrors({});
    setApplying(true);
    try {
      await applicationsApi.apply({
        jobId: job.id,
        coverLetter: coverLetter.trim() || undefined,
      });
      dispatch(showToast({ type: 'success', title: 'Application submitted', message: `You applied for ${job.title}.` }));
      setApplyOpen(false);
      setCoverLetter('');
      navigate('/candidate/applications');
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setApplyError(apiErr.message);
      setApplyErrorDetails(apiErr.details || []);
      setApplyFieldErrors(apiErr.fieldErrors || {});
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24">
        <Spinner size="lg" label="Loading job details..." />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className={inDashboard ? 'max-w-3xl mx-auto py-8 space-y-4' : 'max-w-3xl mx-auto px-4 py-16 space-y-4'}>
        <ErrorBanner message={error || 'Job not found.'} />
        <Link to="/jobs">
          <Button variant="secondary" icon={ArrowLeft}>
            Back to Jobs
          </Button>
        </Link>
      </div>
    );
  }

  const salary = job.salaryRange?.isPublic
    ? formatCurrency(job.salaryRange.min, job.salaryRange.max, job.salaryRange.currency)
    : null;

  return (
    <div className={inDashboard ? 'max-w-5xl mx-auto space-y-6' : 'max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6'}>
      <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600">
        <ArrowLeft className="w-4 h-4" />
        Back to Open Roles
      </Link>

      <Card>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={job.workMode === 'remote' ? 'green' : job.workMode === 'hybrid' ? 'indigo' : 'slate'}>
                {formatLabel(job.workMode || 'onsite')}
              </Badge>
              <Badge variant="blue">{formatLabel(job.employmentType)}</Badge>
              {job.experienceLevel && <Badge variant="slate">{formatLabel(job.experienceLevel)}</Badge>}
            </div>
            <h1 className="text-3xl font-bold text-slate-900">{job.title}</h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5"><Building2 className="w-4 h-4 text-slate-400" />{job.department}</span>
              <span className="inline-flex items-center gap-1.5"><MapPin className="w-4 h-4 text-slate-400" />{job.location}</span>
              <span className="inline-flex items-center gap-1.5"><Users className="w-4 h-4 text-slate-400" />{job.openings || 1} opening(s)</span>
              {job.applicationDeadline && (
                <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4 text-slate-400" />Apply by {formatDate(job.applicationDeadline)}</span>
              )}
            </div>
            {salary && <p className="text-lg font-semibold text-indigo-700">{salary}</p>}
          </div>

          <div className="shrink-0">
            {isAuthenticated && isCandidate(user?.role) ? (
              <Button size="lg" onClick={() => setApplyOpen(true)} icon={Briefcase}>
                Apply Now
              </Button>
            ) : !isAuthenticated ? (
              <Link to="/login" state={{ from: { pathname: `/jobs/${job.slug || job.id}` } }}>
                <Button size="lg" icon={Briefcase}>
                  Sign in to Apply
                </Button>
              </Link>
            ) : (
              <Badge variant="slate">Viewing as {formatLabel(user?.role)}</Badge>
            )}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <h2 className="text-lg font-semibold text-slate-900 mb-3">About the Role</h2>
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{job.description}</p>
          </Card>

          {job.requirements?.length > 0 && (
            <Card>
              <h2 className="text-lg font-semibold text-slate-900 mb-3">Requirements</h2>
              <ul className="space-y-2.5">
                {job.requirements.map((req, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {job.skills?.length > 0 && (
            <Card>
              <h2 className="text-base font-semibold text-slate-900 mb-3">Skills</h2>
              <div className="flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <span key={skill} className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium">
                    {skill}
                  </span>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>

      <Modal
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply for ${job.title}`}
        subtitle="Your currently uploaded CV will be snapshotted and attached to this application."
        footer={
          <>
            <Button variant="secondary" onClick={() => setApplyOpen(false)} disabled={applying}>
              Cancel
            </Button>
            <Button type="submit" form="apply-form" loading={applying}>
              Submit Application
            </Button>
          </>
        }
      >
        <form id="apply-form" onSubmit={handleApply} className="space-y-4">
          <ErrorBanner message={applyError} details={applyErrorDetails} />
          <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
            Make sure your latest resume is uploaded in{' '}
            <Link to="/candidate/profile" className="text-indigo-600 font-medium hover:underline">
              Profile &amp; CV
            </Link>{' '}
            before submitting.
          </p>
          <Textarea
            label="Cover Letter (Optional)"
            name="coverLetter"
            rows={5}
            value={coverLetter}
            onChange={(e) => {
              setCoverLetter(e.target.value);
              if (applyFieldErrors.coverLetter) setApplyFieldErrors((p) => ({ ...p, coverLetter: undefined }));
            }}
            placeholder="Share why you're excited about this role..."
            error={applyFieldErrors.coverLetter}
          />
        </form>
      </Modal>
    </div>
  );
}
