import { Link } from 'react-router-dom';
import { ShieldOff, ArrowLeft } from 'lucide-react';
import Button from '../../components/common/Button';

export default function ForbiddenPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
      <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
        <ShieldOff className="w-8 h-8" />
      </div>
      <h1 className="text-4xl font-bold text-slate-900">403 — Access Denied</h1>
      <p className="text-slate-600 text-sm">
        You don&apos;t have permission to perform this action. Contact an administrator if you believe this is a mistake.
      </p>
      <div className="pt-2">
        <Link to="/">
          <Button icon={ArrowLeft}>Return Home</Button>
        </Link>
      </div>
    </div>
  );
}
