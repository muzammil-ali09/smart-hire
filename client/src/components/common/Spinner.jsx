import { Loader2 } from 'lucide-react';

export default function Spinner({ size = 'md', label, fullScreen = false, className = '' }) {
  const sizeClass =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-10 h-10' : 'w-6 h-6';

  const content = (
    <div className={`flex flex-col items-center justify-center gap-2 text-indigo-600 ${className}`}>
      <Loader2 className={`${sizeClass} animate-spin`} />
      {label && <p className="text-sm text-slate-600 font-medium">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        {content}
      </div>
    );
  }

  return content;
}
