import { Activity, RefreshCw, ShieldCheck, Users, UserRoundCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Link } from 'react-router-dom';
import { InlineAlert } from '../components/ui/InlineAlert';
import { adminApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import type { AdminOverview } from '../types/auth';

interface StatCardProps {
  label: string;
  description: string;
  value: number | null;
  isLoading: boolean;
  icon: typeof Users;
  tone: string;
}

function StatCard({ label, description, value, isLoading, icon: Icon, tone }: StatCardProps) {
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold tracking-[-0.045em] text-slate-900" aria-live="polite">
            {value === null
              ? isLoading
                ? <span className="inline-block h-9 w-14 animate-pulse rounded-lg bg-slate-100" aria-label="Loading" />
                : <span className="text-slate-400" aria-label="Unavailable">—</span>
              : value.toLocaleString('en-IN')}
          </p>
        </div>
        <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tone}`}>
          <Icon size={20} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-4 text-xs leading-5 text-slate-400">{description}</p>
    </article>
  );
}

export function AdminPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setOverview(await adminApi.overview());
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load the platform overview.'));
      setOverview(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600">
            <ShieldCheck size={14} aria-hidden="true" /> Restricted area
          </p>
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900 sm:text-[2.15rem]">Admin console</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            Review live account totals and jump into the semester subject catalog. This page is restricted to administrators.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadOverview()} isLoading={isLoading} leadingIcon={<RefreshCw size={15} aria-hidden="true" />}>
          Refresh data
        </Button>
      </header>

      {error && <InlineAlert message={error} />}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Platform account statistics">
        <StatCard
          label="Active student accounts"
          description="Student accounts currently enabled in the database."
          value={overview?.studentCount ?? null}
          isLoading={isLoading}
          icon={Users}
          tone="bg-indigo-50 text-indigo-700"
        />
        <StatCard
          label="Active admin accounts"
          description="Administrator accounts currently enabled in the database."
          value={overview?.adminCount ?? null}
          isLoading={isLoading}
          icon={ShieldCheck}
          tone="bg-emerald-50 text-emerald-700"
        />
        <StatCard
          label="Total active accounts"
          description="The live sum of active student and admin accounts."
          value={overview?.totalActiveAccounts ?? null}
          isLoading={isLoading}
          icon={UserRoundCheck}
          tone="bg-amber-50 text-amber-700"
        />
      </section>

      <section className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
        <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-100 text-slate-600">
              <Activity size={19} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">Platform status</h2>
              <p className="mt-1 text-sm text-slate-500">Academic services available in this phase.</p>
            </div>
          </div>
          <div className="mt-5 divide-y divide-slate-100 rounded-2xl border border-slate-100 px-4">
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-slate-600">Student sign-in and registration</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Enabled</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-slate-600">Admin route protection</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Enabled</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-slate-600">Subject, unit and topic management</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Enabled</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-slate-600">Private student syllabus tracking</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Enabled</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-slate-600">Notes &amp; PYQ PDF library</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Enabled</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-slate-600">Question bank and timed MCQ tests</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Enabled</span>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-slate-600">Gemini assistant and exam timetable</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">Later phase</span>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/admin/subjects" className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700">
              Manage subjects <span aria-hidden="true">→</span>
            </Link>
            <Link to="/materials" className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Manage PDFs <span aria-hidden="true">→</span>
            </Link>
            <Link to="/admin/practice" className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Manage practice <span aria-hidden="true">→</span>
            </Link>
          </div>
        </article>

        <aside className="rounded-3xl border border-indigo-100 bg-indigo-50/70 p-5 sm:p-6">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white text-indigo-700 shadow-sm">
            <ShieldCheck size={19} aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-base font-bold text-slate-900">Admin provisioning is locked down</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Public registration always creates student accounts. Create administrator accounts only with the server-side bootstrap command and private environment variables.
          </p>
        </aside>
      </section>
    </div>
  );
}
