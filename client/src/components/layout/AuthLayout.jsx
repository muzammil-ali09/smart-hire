import { Link, Outlet } from 'react-router-dom';
import { Briefcase, ShieldCheck, Sparkles, CalendarCheck } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      <div className="hidden lg:flex flex-col justify-between bg-indigo-950 text-white p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(99,102,241,0.35),_transparent_55%)]" />
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center shadow-lg">
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">SmartHire</span>
          </Link>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <h1 className="text-3xl font-bold leading-tight">
            Structured hiring with human decisions at the center.
          </h1>
          <p className="text-indigo-200 text-sm leading-relaxed">
            Manage open roles, candidate pipelines, timezone-aware interviews, and advisory AI resume insights in one secure platform.
          </p>
          <div className="space-y-3 pt-2">
            {[
              { icon: ShieldCheck, text: 'Role-based access & private CV storage' },
              { icon: Sparkles, text: 'Advisory-only AI resume parsing & matching' },
              { icon: CalendarCheck, text: 'Conflict-free interview scheduling in any timezone' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-sm text-indigo-100">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-indigo-300" />
                </div>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-indigo-300">
          &copy; {new Date().getFullYear()} SmartHire Recruitment Platform
        </div>
      </div>

      <div className="flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="lg:hidden mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Briefcase className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-slate-900">
              Smart<span className="text-indigo-600">Hire</span>
            </span>
          </Link>
        </div>
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
