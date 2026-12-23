import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, ShieldCheck, Sparkles, CalendarCheck, CheckCircle2 } from 'lucide-react';
import Button from '../../components/common/Button';

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Assisted Recruitment Management
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
              Hire faster with structured pipelines and human-in-the-loop AI.
            </h1>
            <p className="mt-5 text-lg text-indigo-100 leading-relaxed max-w-2xl">
              SmartHire connects candidates, recruiters, and hiring managers in one clean workspace—with private CV storage, conflict-free scheduling, and advisory-only AI insights.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/jobs">
                <Button size="lg" className="bg-indigo-500 hover:bg-indigo-400 text-white">
                  Browse Open Roles
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/register">
                <Button size="lg" variant="secondary" className="bg-white/10 text-white border-white/25 hover:bg-white/20">
                  Create Candidate Account
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold text-slate-900">Built for modern hiring teams</h2>
          <p className="mt-3 text-slate-600">
            Every workflow enforces security, auditability, and fair human decision-making from application to offer.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: ShieldCheck,
              title: 'Private & Secure by Default',
              desc: 'CVs are stored privately with short-lived presigned links, role-based access control, and full audit logging.',
            },
            {
              icon: CalendarCheck,
              title: 'Conflict-Free Interviews',
              desc: 'Schedule interviews in UTC with IANA timezone display and automatic overlap detection across interviewers.',
            },
            {
              icon: Sparkles,
              title: 'Advisory AI Insights',
              desc: 'Parse resumes into editable drafts and review skill-gap match reports—AI never makes automated hiring decisions.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="w-11 h-11 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-2xl bg-indigo-600 text-white p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold">Ready to find your next opportunity?</h2>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-indigo-100">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> One-click apply with saved CV</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Real-time stage tracking</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Timezone-aware interviews</span>
            </div>
          </div>
          <Link to="/jobs" className="shrink-0">
            <Button size="lg" variant="secondary" icon={Briefcase}>
              Explore Jobs
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
