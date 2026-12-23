import { Link } from 'react-router-dom';
import { MapPin, Briefcase, Clock, Building2, ArrowRight } from 'lucide-react';
import Badge from '../common/Badge';
import { formatCurrency, formatLabel } from '../../utils/constants';
import { formatRelativeTime } from '../../utils/dateUtils';

export default function JobCard({ job }) {
  const salary =
    job.salaryRange?.isPublic
      ? formatCurrency(job.salaryRange.min, job.salaryRange.max, job.salaryRange.currency)
      : null;

  return (
    <Link
      to={`/jobs/${job.slug || job.id}`}
      className="group block bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
            {job.title}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-slate-400" />
              {job.department}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-slate-400" />
              {job.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-slate-400" />
              {formatLabel(job.employmentType)}
            </span>
          </div>
        </div>
        <Badge variant={job.workMode === 'remote' ? 'green' : job.workMode === 'hybrid' ? 'indigo' : 'slate'}>
          {formatLabel(job.workMode || 'onsite')}
        </Badge>
      </div>

      {job.skills?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {job.skills.slice(0, 5).map((skill) => (
            <span
              key={skill}
              className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium"
            >
              {skill}
            </span>
          ))}
          {job.skills.length > 5 && (
            <span className="px-2 py-0.5 text-xs text-slate-500">+{job.skills.length - 5} more</span>
          )}
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-3">
          {salary && <span className="font-semibold text-slate-700">{salary}</span>}
          {job.publishedAt && (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formatRelativeTime(job.publishedAt)}
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 font-medium text-indigo-600 group-hover:translate-x-0.5 transition-transform">
          View role <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}
