import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../api/axiosInstance';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrorDetails([]);
    setFieldErrors({});
    if (newPassword !== confirmPassword) {
      setError('Please check the highlighted fields and try again.');
      setFieldErrors({ confirmPassword: 'Passwords do not match.' });
      setErrorDetails([{ field: 'confirmPassword', label: 'Confirm new password', message: 'Passwords do not match.' }]);
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword({ token: token.trim(), newPassword });
      setDone(true);
    } catch (err) {
      const apiErr = extractApiError(err, { action: 'save' });
      setError(apiErr.message);
      setErrorDetails(apiErr.details || []);
      setFieldErrors(apiErr.fieldErrors || {});
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <Card padding="p-8" className="text-center space-y-4">
        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
        <h2 className="text-2xl font-bold text-slate-900">Password Updated</h2>
        <p className="text-sm text-slate-600">
          Your password has been reset and all previous sessions have been revoked.
        </p>
        <Link to="/login">
          <Button className="w-full">Sign in with new password</Button>
        </Link>
      </Card>
    );
  }

  return (
    <Card padding="p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Reset Password</h2>
        <p className="text-sm text-slate-500 mt-1">Choose a strong new password for your account.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} details={errorDetails} />
        <Input
          label="Reset Token"
          name="token"
          required
          value={token}
          onChange={(e) => {
            setToken(e.target.value);
            if (fieldErrors.token) setFieldErrors((p) => ({ ...p, token: undefined }));
          }}
          error={fieldErrors.token}
        />
        <Input
          label="New Password"
          name="newPassword"
          type="password"
          required
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            if (fieldErrors.newPassword) setFieldErrors((p) => ({ ...p, newPassword: undefined }));
          }}
          hint="Min 8 chars, uppercase, lowercase, number, and special character."
          error={fieldErrors.newPassword}
        />
        <Input
          label="Confirm New Password"
          name="confirmPassword"
          type="password"
          required
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
          }}
          error={fieldErrors.confirmPassword}
        />
        <Button type="submit" loading={loading} className="w-full" size="lg">
          Reset Password
        </Button>
      </form>
    </Card>
  );
}
