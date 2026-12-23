import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../api/axiosInstance';
import Card from '../../components/common/Card';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState(token ? 'verifying' : 'missing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    authApi
      .verifyEmail(token)
      .then(() => {
        setStatus('success');
        setMessage('Your email address has been verified successfully.');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(extractApiError(err, 'Verification link is invalid or expired.').message);
      });
  }, [token]);

  return (
    <Card padding="p-8" className="text-center">
      {status === 'verifying' && <Spinner size="lg" label="Verifying your email..." />}
      {status === 'success' && (
        <div className="space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-2xl font-bold text-slate-900">Email Verified</h2>
          <p className="text-sm text-slate-600">{message}</p>
          <Link to="/login">
            <Button className="w-full">Continue to Sign In</Button>
          </Link>
        </div>
      )}
      {(status === 'error' || status === 'missing') && (
        <div className="space-y-4">
          <XCircle className="w-12 h-12 text-rose-600 mx-auto" />
          <h2 className="text-2xl font-bold text-slate-900">Verification Failed</h2>
          <p className="text-sm text-slate-600">
            {message || 'No verification token found in the URL.'}
          </p>
          <Link to="/login">
            <Button variant="secondary" className="w-full">Back to Sign In</Button>
          </Link>
        </div>
      )}
    </Card>
  );
}
