import { ArrowRight, BookOpenText, CheckCircle2, CircleHelp, GraduationCap, ShieldCheck, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProgressBar } from '../components/academic/ProgressBar';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { useAuth } from '../features/auth/AuthContext';
import { progressApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import { getFirstName, getLocalGreeting } from '../lib/format';
import type { StudentProgressOverview } from '../types/academic';

function ProfileValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-slate-800">{value}</p>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [progress, setProgress] = useState<StudentProgressOverview | null>(null);
  const [progressError, setProgressError] = useState('');
  const [isLoadingProgress, setIsLoadingProgress] = useState(false);
  const isAdmin = user?.role === 'admin';

  const loadProgress = useCallback(async () => {
    if (!user || user.role !== 'student') return;
    setIsLoadingProgress(true);
    setProgressError('');
    try {
      setProgress(await progressApi.overview());
    } catch (error) {
      setProgressError(getApiErrorMessage(error, 'Unable to load your syllabus overview.'));
    } finally {
      setIsLoadingProgress(false);
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'student') void loadProgress();
  }, [loadProgress, user?.role]);

  if (!user) return null;

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600">
            <Sparkles size={14} aria-hidden="true" /> Semester workspace
          </p>
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900 sm:text-[2.15rem]">
            {getLocalGreeting()}, {getFirstName(user.fullName)}.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
            {isAdmin
              ? 'Manage semester subjects and syllabi, and keep the academic content organized.'
              : 'A focused view of your semester subjects and the syllabus topics you have completed.'}
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
          <CheckCircle2 size={15} aria-hidden="true" /> Account active
        </div>
      </header>

      <section className="relative overflow-hidden rounded-[26px] border border-indigo-100 bg-gradient-to-br from-white via-white to-indigo-50 px-6 py-7 shadow-card sm:px-8 sm:py-9" aria-labelledby="ready-heading">
        <div className="pointer-events-none absolute -right-14 -top-20 h-64 w-64 rounded-full border-[34px] border-indigo-100/50" />
        <div className="pointer-events-none absolute -right-2 -top-8 h-36 w-36 rounded-full bg-indigo-100/40 blur-2xl" />
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3 py-1.5 text-xs font-semibold text-indigo-700">
            {isAdmin ? <ShieldCheck size={14} aria-hidden="true" /> : <GraduationCap size={15} aria-hidden="true" />}
            {isAdmin ? 'Administrator access' : `Semester ${user.semester ?? '—'} · ${user.branch ?? 'Student'}`}
          </span>
          <h2 id="ready-heading" className="mt-4 text-2xl font-bold tracking-[-0.035em] text-slate-900 sm:text-[1.75rem]">
            {isAdmin ? 'A clear view of your platform.' : 'Your syllabus, one topic at a time.'}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
            {isAdmin
              ? 'Create subjects, organize units and topics, and review active account totals. Student progress remains private to each student.'
              : progress?.overall.totalSubjects
                ? 'Track your topics as you study. Progress is saved to your account and calculated from completed syllabus topics.'
                : 'Your account is connected. Semester subjects will appear here once an administrator adds your curriculum.'}
          </p>
          <Link
            to={isAdmin ? '/admin/subjects' : '/subjects'}
            className="focus-ring mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            {isAdmin ? 'Manage subjects' : 'View my subjects'}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {!isAdmin && (
        <>
          {progressError && <InlineAlert message={progressError} />}
          <section className="grid gap-4 sm:grid-cols-3" aria-label="Syllabus overview">
            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">My subjects</p>
              <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{isLoadingProgress ? '—' : progress?.overall.totalSubjects ?? '—'}</p>
              <p className="mt-1 text-xs text-slate-500">Available for semester {user.semester ?? '—'}</p>
            </article>
            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Syllabus completion</p>
              <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{isLoadingProgress ? '—' : `${progress?.overall.completionPercentage ?? '—'}${progress ? '%' : ''}`}</p>
              <p className="mt-1 text-xs text-slate-500">Based on topics marked completed</p>
            </article>
            <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Topics completed</p>
              <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{isLoadingProgress ? '—' : progress?.overall.completedTopics ?? '—'}</p>
              <p className="mt-1 text-xs text-slate-500">{progress?.overall.inProgressTopics ?? '—'} currently in progress</p>
            </article>
          </section>

          {progress && progress.subjects.length > 0 && (
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6" aria-labelledby="continue-heading">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <div>
                  <h2 id="continue-heading" className="text-base font-bold text-slate-900">Your syllabus at a glance</h2>
                  <p className="mt-1 text-sm text-slate-500">Progress is updated as you change individual topic statuses.</p>
                </div>
                <Link to="/syllabus" className="focus-ring inline-flex items-center gap-1 rounded-lg text-sm font-semibold text-indigo-700 hover:text-indigo-800">
                  Open tracker <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {progress.subjects.slice(0, 4).map((subject) => (
                  <Link key={subject.id} to={`/subjects/${subject.id}`} className="focus-ring rounded-2xl border border-slate-100 bg-slate-50 p-4 transition-colors hover:border-indigo-100 hover:bg-indigo-50/40">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-slate-800">{subject.name}</span>
                      <span className="shrink-0 text-xs font-bold text-indigo-700">{subject.completionPercentage}%</span>
                    </div>
                    <div className="mt-3"><ProgressBar value={subject.completionPercentage} compact /></div>
                    <p className="mt-2 text-xs text-slate-500">{subject.completedTopics}/{subject.totalTopics} topics complete · {subject.units.length} units</p>
                  </Link>
                ))}
              </div>
            </section>
          )}
          {progress && progress.overall.totalSubjects === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-7 text-center">
              <p className="text-sm font-semibold text-slate-800">No semester subjects are available yet.</p>
              <p className="mt-1 text-sm text-slate-500">Your subject overview will populate once the curriculum is added.</p>
            </div>
          )}
          {progressError && <Button variant="secondary" onClick={() => void loadProgress()}>Retry syllabus overview</Button>}
        </>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.12fr_0.88fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6" aria-labelledby="account-card-heading">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="account-card-heading" className="text-base font-bold text-slate-900">Account overview</h2>
              <p className="mt-1 text-sm text-slate-500">Your profile details currently on file.</p>
            </div>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
              {isAdmin ? <ShieldCheck size={19} aria-hidden="true" /> : <GraduationCap size={20} aria-hidden="true" />}
            </span>
          </div>
          <div className="mt-6 grid gap-x-6 gap-y-5 border-t border-slate-100 pt-5 sm:grid-cols-2">
            <ProfileValue label="Full name" value={user.fullName} />
            <ProfileValue label="Email" value={user.email} />
            {isAdmin ? (
              <>
                <ProfileValue label="Account type" value="Administrator" />
                <ProfileValue label="Access" value="Academic management" />
              </>
            ) : (
              <>
                <ProfileValue label="Branch" value={user.branch ?? 'Not provided'} />
                <ProfileValue label="College" value={user.college ?? 'Not provided'} />
              </>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6" aria-labelledby="workspace-status-heading">
          <div className="flex items-start gap-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-50 text-amber-700">
              {isAdmin ? <BookOpenText size={19} aria-hidden="true" /> : <CircleHelp size={19} aria-hidden="true" />}
            </span>
            <div>
              <h2 id="workspace-status-heading" className="text-base font-bold text-slate-900">{isAdmin ? 'Syllabus management' : 'Preparation workspace'}</h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                {isAdmin
                  ? 'Subject, unit and topic management is available in the admin workspace.'
                  : 'Your topic statuses are saved privately. Browse Notes & PYQs, practice from the question bank, and take timed mock tests. Exam schedules and Gemini help are planned for later modules.'}
              </p>
            </div>
          </div>
          <div className="mt-5 rounded-2xl bg-slate-50 px-4 py-3.5">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-400">{isAdmin ? 'Admin action' : 'Student action'}</p>
            <p className="mt-1 text-sm font-medium text-slate-700">
              {isAdmin ? 'Add a subject, then create units and topics.' : 'Open a subject and mark topics as you make progress.'}
            </p>
            <Link to={isAdmin ? '/admin/subjects' : '/subjects'} className="focus-ring mt-2 inline-flex items-center gap-1 rounded text-sm font-semibold text-indigo-700 hover:text-indigo-800">
              {isAdmin ? 'Open subject management' : 'Browse my subjects'} <ArrowRight size={14} aria-hidden="true" />
            </Link>
            {!isAdmin && <Link to="/practice" className="focus-ring mt-2 flex w-fit items-center gap-1 rounded text-sm font-semibold text-indigo-700 hover:text-indigo-800">Open question bank &amp; mocks <ArrowRight size={14} aria-hidden="true" /></Link>}
            {isAdmin && <Link to="/admin/practice" className="focus-ring mt-2 flex w-fit items-center gap-1 rounded text-sm font-semibold text-indigo-700 hover:text-indigo-800">Manage questions &amp; tests <ArrowRight size={14} aria-hidden="true" /></Link>}
          </div>
        </section>
      </div>
    </div>
  );
}
