import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { jobsApi } from '../../api/jobsApi';
import { usersApi } from '../../api/usersApi';
import { extractApiError } from '../../api/axiosInstance';
import { useAppDispatch } from '../../app/hooks';
import { showToast } from '../../features/ui/uiSlice';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import ErrorBanner from '../../components/common/ErrorBanner';
import JobForm from '../../components/jobs/JobForm';

export default function JobCreateEditPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [job, setJob] = useState(null);
  const [staffOptions, setStaffOptions] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    usersApi
      .staffOptions()
      .then((res) => setStaffOptions(res.data?.users || res.data || []))
      .catch(() => {});

    if (isEdit) {
      setLoadFailed(false);
      jobsApi
        .getById(id)
        .then((res) => {
          const loaded = res.data?.job;
          if (!loaded) {
            setLoadFailed(true);
            setError('Record not found.');
            return;
          }
          setJob(loaded);
        })
        .catch((err) => {
          setLoadFailed(true);
          setError(extractApiError(err, 'Failed to load job.').message);
        })
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  const handleSubmit = async (payload) => {
    setSaving(true);
    setError('');
    setErrorDetails([]);
    setFieldErrors({});
    try {
      if (isEdit) {
        await jobsApi.update(id, payload);
        dispatch(showToast({ type: 'success', title: 'Job updated' }));
      } else {
        await jobsApi.create(payload);
        dispatch(showToast({ type: 'success', title: 'Draft job created', message: 'You can publish it from Manage Jobs.' }));
      }
      navigate('/staff/jobs');
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setError(apiErr.message);
      setErrorDetails(apiErr.details || []);
      setFieldErrors(apiErr.fieldErrors || {});
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading job..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <Link to="/staff/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600">
        <ArrowLeft className="w-4 h-4" />
        Back to Manage Jobs
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-slate-900">{isEdit ? 'Edit Job Posting' : 'Create New Job'}</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isEdit ? 'Update role details and requirements.' : 'New jobs start in draft status until published.'}
        </p>
      </div>

      <ErrorBanner message={error} details={errorDetails} />

      {isEdit && loadFailed && !job ? (
        <Card>
          <p className="text-sm text-slate-600 mb-4">
            This job posting could not be loaded. Please return to Manage Jobs and try again.
          </p>
          <Link to="/staff/jobs" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
            Back to Manage Jobs
          </Link>
        </Card>
      ) : (
        <Card>
          <JobForm
            initialData={job}
            staffOptions={staffOptions}
            onSubmit={handleSubmit}
            loading={saving}
            submitLabel={isEdit ? 'Save Changes' : 'Create Draft Job'}
            fieldErrors={fieldErrors}
          />
        </Card>
      )}
    </div>
  );
}
