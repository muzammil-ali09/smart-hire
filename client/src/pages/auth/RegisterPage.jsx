import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '../../app/hooks';
import { registerUser } from '../../features/auth/authThunks';
import { showToast } from '../../features/ui/uiSlice';
import { getBrowserTimezone } from '../../utils/dateUtils';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';

export default function RegisterPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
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
    if (form.password !== form.confirmPassword) {
      setError('Please check the highlighted fields and try again.');
      setFieldErrors({ confirmPassword: 'Passwords do not match.' });
      setErrorDetails([{ field: 'confirmPassword', label: 'Confirm password', message: 'Passwords do not match.' }]);
      return;
    }

    setLoading(true);
    const result = await dispatch(
      registerUser({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
        timezone: getBrowserTimezone(),
      })
    );
    setLoading(false);

    if (registerUser.fulfilled.match(result)) {
      dispatch(
        showToast({
          type: 'success',
          title: 'Account created',
          message: 'Welcome to SmartHire! Please upload your CV to start applying.',
        })
      );
      navigate('/candidate/dashboard', { replace: true });
    } else {
      setError(result.payload?.message || 'Unable to save your changes.');
      setErrorDetails(result.payload?.details || []);
      setFieldErrors(result.payload?.fieldErrors || {});
    }
  };

  return (
    <Card padding="p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Create Candidate Account</h2>
        <p className="text-sm text-slate-500 mt-1">
          Staff accounts are created via administrator invitation only.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} details={errorDetails} />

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
          label="Email address"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={form.email}
          onChange={(e) => set('email', e.target.value)}
          error={fieldErrors.email}
        />

        <Input
          label="Password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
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
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={(e) => set('confirmPassword', e.target.value)}
          error={fieldErrors.confirmPassword}
        />

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
          Sign in
        </Link>
      </p>
    </Card>
  );
}
