import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { loginUser } from '../../features/auth/authThunks';
import { clearAuthError } from '../../features/auth/authSlice';
import { showToast } from '../../features/ui/uiSlice';
import { getSafePostLoginPath } from '../../utils/permissions';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import ErrorBanner from '../../components/common/ErrorBanner';

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const authError = useAppSelector((state) => state.auth.error);
  const authErrorDetails = useAppSelector((state) => state.auth.errorDetails);
  const authFieldErrors = useAppSelector((state) => state.auth.fieldErrors) || {};

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(clearAuthError());
    setLoading(true);
    const result = await dispatch(loginUser({ email: email.trim(), password }));
    setLoading(false);

    if (loginUser.fulfilled.match(result)) {
      const user = result.payload.user;
      dispatch(showToast({ type: 'success', title: 'Welcome back', message: `Signed in as ${user.firstName}.` }));
      const fromLocation = location.state?.from;
      const safePath = getSafePostLoginPath(user.role, fromLocation?.pathname);
      const target =
        fromLocation?.pathname && safePath === fromLocation.pathname && fromLocation?.search
          ? `${safePath}${fromLocation.search}`
          : safePath;
      navigate(target, { replace: true });
    }
  };

  return (
    <Card padding="p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Sign in to SmartHire</h2>
        <p className="text-sm text-slate-500 mt-1">Enter your credentials to access your dashboard.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={authError} details={authErrorDetails} />

        <Input
          label="Email address"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          error={authFieldErrors.email}
        />

        <div>
          <Input
            label="Password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            error={authFieldErrors.password}
          />
          <div className="flex justify-end mt-1.5">
            <Link to="/forgot-password" className="text-xs font-medium text-indigo-600 hover:text-indigo-700">
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" loading={loading} className="w-full" size="lg">
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        New candidate?{' '}
        <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
          Create an account
        </Link>
      </p>
    </Card>
  );
}
