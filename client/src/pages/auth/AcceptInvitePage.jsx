import { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { acceptInvitation } from '../../features/auth/authThunks';
import { showToast } from '../../features/ui/uiSlice';
import { getBrowserTimezone } from '../../utils/dateUtils';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';

export default function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [form, setForm] = useState({
    token: searchParams.get('token') || '',
    firstName: '',
    lastName: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (fieldErrors[k]) {
      setFieldErrors((prev) => ({ ...prev, [k]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrorDetails([]);
    setFieldErrors({});
    if (!form.token.trim()) {
      setError('Please enter all required fields.');
      setFieldErrors({ token: 'Invitation token is required.' });
      setErrorDetails([{ field: 'token', label: 'Invitation token', message: 'Invitation token is required.' }]);
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Please check the highlighted fields and try again.');
      setFieldErrors({ confirmPassword: 'Passwords do not match.' });
      setErrorDetails([{ field: 'confirmPassword', label: 'Confirm password', message: 'Passwords do not match.' }]);
      return;
    }

    setLoading(true);
    const result = await dispatch(
      acceptInvitation({
        token: form.token.trim(),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        password: form.password,
        timezone: getBrowserTimezone(),
      })
    );
    setLoading(false);

    if (acceptInvitation.fulfilled.match(result)) {
      dispatch(showToast({ type: 'success', title: 'Invitation accepted', message: 'Your staff account is ready.' }));
      navigate('/staff/dashboard', { replace: true });
    } else {
      setError(result.payload?.message || 'Unable to save your changes.');
      setErrorDetails(result.payload?.details || []);
      setFieldErrors(result.payload?.fieldErrors || {});
    }
  };

  return (
    <Card padding="p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Accept Staff Invitation</h2>
        <p className="text-sm text-slate-500 mt-1">Complete your profile to activate your SmartHire staff account.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} details={errorDetails} />

        <Input
          label="Invitation Token"
          name="token"
          required
          value={form.token}
          onChange={(e) => set('token', e.target.value)}
          placeholder="Paste invitation token"
          error={fieldErrors.token}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="First name"
            name="firstName"
            required
            value={form.firstName}
            onChange={(e) => set('firstName', e.target.value)}
            error={fieldErrors.firstName}
          />
          <Input
            label="Last name"
            name="lastName"
            required
            value={form.lastName}
            onChange={(e) => set('lastName', e.target.value)}
            error={fieldErrors.lastName}
          />
        </div>

        <Input
          label="Password"
          name="password"
          type="password"
          required
          value={form.password}
          onChange={(e) => set('password', e.target.value)}
          hint="Min 8 chars, uppercase, lowercase, number, and special character."
          error={fieldErrors.password}
        />

        <Input
          label="Confirm password"
          name="confirmPassword"
          type="password"
          required
          value={form.confirmPassword}
          onChange={(e) => set('confirmPassword', e.target.value)}
          error={fieldErrors.confirmPassword}
        />

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Activate Account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
          Back to sign in
        </Link>
      </p>
    </Card>
  );
}
