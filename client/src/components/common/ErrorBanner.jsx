import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button';

export default function ErrorBanner({ title, message, onRetry, className = '' }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={`rounded-lg border border-rose-200 bg-rose-50 p-4 flex items-start justify-between gap-3 ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <div>
          {title && <p className="text-sm font-semibold text-rose-800">{title}</p>}
          <p className="text-sm text-rose-700">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} icon={RefreshCw}>
          Retry
        </Button>
      )}
    </div>
  );
}
