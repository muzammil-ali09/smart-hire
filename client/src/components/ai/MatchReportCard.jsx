import { Sparkles, CheckCircle2, AlertTriangle, ShieldAlert, Quote } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { AI_DISCLAIMER } from '../../utils/constants';

export default function MatchReportCard({ match, loading = false, onGenerate, error = '' }) {
  const score = match?.advisoryScore ?? match?.score;
  const scoreColor =
    score >= 75
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : score >= 50
      ? 'text-amber-700 bg-amber-50 border-amber-200'
      : 'text-rose-700 bg-rose-50 border-rose-200';

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              AI Match Report
              <Badge variant="amber">Advisory Only</Badge>
            </h3>
            <p className="text-xs text-slate-500">Decision-support insights — never automated hiring.</p>
          </div>
        </div>
        {onGenerate && (
          <Button size="sm" variant="outline" loading={loading} onClick={onGenerate} icon={Sparkles}>
            {match ? 'Regenerate' : 'Generate Match Report'}
          </Button>
        )}
      </div>

      <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <span>{match?.disclaimer || AI_DISCLAIMER}</span>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!match ? (
        <p className="text-sm text-slate-500 py-4 text-center">
          No AI match report generated yet. Click &ldquo;Generate Match Report&rdquo; to analyze skills and requirements.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className={`px-4 py-2 rounded-xl border ${scoreColor}`}>
              <div className="text-2xl font-bold leading-none">{score ?? '—'}/100</div>
              <div className="text-xs font-medium mt-1">{match.label || 'Advisory Fit'}</div>
            </div>
            {match.explanation && (
              <p className="text-sm text-slate-700 flex-1 min-w-[200px]">{match.explanation}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5 mb-2">
                <CheckCircle2 className="w-4 h-4" />
                Matched Criteria
              </h4>
              {match.matchedCriteria?.length ? (
                <ul className="space-y-1 text-sm text-emerald-900 list-disc list-inside">
                  {match.matchedCriteria.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">None highlighted.</p>
              )}
            </div>

            <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-3.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-800 flex items-center gap-1.5 mb-2">
                <AlertTriangle className="w-4 h-4" />
                Skill Gaps
              </h4>
              {match.skillGaps?.length ? (
                <ul className="space-y-1 text-sm text-rose-900 list-disc list-inside">
                  {match.skillGaps.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No major gaps identified.</p>
              )}
            </div>
          </div>

          {match.evidenceSnippets?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5 mb-2">
                <Quote className="w-3.5 h-3.5" />
                Evidence Snippets
              </h4>
              <div className="space-y-2">
                {match.evidenceSnippets.map((snip, i) => (
                  <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <p className="font-medium text-slate-800">{snip.requirement}</p>
                    <p className="text-xs text-slate-600 mt-1 italic">&ldquo;{snip.evidence}&rdquo;</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
