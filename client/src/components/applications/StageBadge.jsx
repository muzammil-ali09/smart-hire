import { STAGE_COLORS } from '../../utils/constants';

export default function StageBadge({ stage, className = '' }) {
  const style = STAGE_COLORS[stage] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style} ${className}`}
    >
      {stage || 'Unknown'}
    </span>
  );
}
