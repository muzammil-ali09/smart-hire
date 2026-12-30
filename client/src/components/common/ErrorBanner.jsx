import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button';
import { humanizeFieldLabel } from '../../utils/errorMessages';

export default function ErrorBanner({ title, message, details = [], onRetry, className = '' }) {
  const detailItems = Array.isArray(details)
    ? details.filter((item) => item && typeof item === 'object' && item.message)
    : [];

  if (!message && detailItems.length === 0) return null;

  return (
    <div
      role="alert"
      className={`rounded-lg border border-rose-200 bg-rose-50 p-4 flex items-start justify-between gap-3 ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
        <div>
          {title && <p className="text-sm font-semibold text-rose-800">{title}</p>}
          {message && <p className="text-sm text-rose-700">{message}</p>}
          {detailItems.length > 0 && (
            <ul className="mt-1.5 list-disc list-inside space-y-0.5 text-sm text-rose-700">
              {detailItems.map((item, idx) => {
                const label = item.label || humanizeFieldLabel(item.field);
                return (
                  <li key={`${item.field || 'field'}-${idx}`}>
                    <span className="font-semibold">{label}:</span> {item.message}
                  </li>
                );
              })}
            </ul>
          )}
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
