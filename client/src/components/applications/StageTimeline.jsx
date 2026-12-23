import { ArrowRight, Clock } from 'lucide-react';
import StageBadge from './StageBadge';
import { formatDateTimeInTz } from '../../utils/dateUtils';
import { ROLE_LABELS } from '../../utils/constants';

export default function StageTimeline({ history = [], timeZone = 'UTC' }) {
  if (!history.length) {
    return <p className="text-sm text-slate-500">No stage history recorded yet.</p>;
  }

  return (
    <ol className="relative border-l-2 border-slate-200 ml-3 space-y-5">
      {[...history].reverse().map((entry, idx) => (
        <li key={idx} className="pl-6 relative">
          <span className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-indigo-600 ring-4 ring-white" />
          <div className="flex flex-wrap items-center gap-2">
            {entry.previousStage ? (
              <>
                <StageBadge stage={entry.previousStage} />
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </>
            ) : (
              <span className="text-xs font-medium text-slate-500">Initial:</span>
            )}
            <StageBadge stage={entry.newStage} />
          </div>
          {entry.notes && (
            <p className="mt-1.5 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              {entry.notes}
            </p>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDateTimeInTz(entry.timestamp, timeZone)}
            </span>
            {entry.actorRole && (
              <span>by {ROLE_LABELS[entry.actorRole] || entry.actorRole}</span>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
