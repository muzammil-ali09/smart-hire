import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';
import Button from '../../components/common/Button';

export default function NotFoundPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
      <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
        <Compass className="w-8 h-8" />
      </div>
      <h1 className="text-4xl font-bold text-slate-900">404 — Record Not Found</h1>
      <p className="text-slate-600 text-sm">
        Record not found. The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="pt-2">
        <Link to="/">
          <Button icon={ArrowLeft}>Go Home</Button>
        </Link>
      </div>
    </div>
  );
}
