import { ClipboardList, GraduationCap } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/academic/EmptyState';
import { ProgressBar } from '../components/academic/ProgressBar';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { progressApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import type { StudentProgressOverview } from '../types/academic';

export function SyllabusTrackerPage() {
  const [overview, setOverview] = useState<StudentProgressOverview | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadProgress = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setOverview(await progressApi.overview());
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load syllabus progress.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProgress();
  }, [loadProgress]);

  if (isLoading && !overview) {
    return <div className="space-y-5"><div className="h-44 animate-pulse rounded-3xl bg-white" /><div className="h-56 animate-pulse rounded-3xl bg-white" /></div>;
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600">
          <ClipboardList size={14} aria-hidden="true" /> Preparation progress
        </p>
        <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900 sm:text-[2.15rem]">Syllabus tracker</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">Mark topics as you study. Your progress is private to your account.</p>
      </header>

      {error && (
        <div className="space-y-3">
          <InlineAlert message={error} />
          <Button variant="secondary" onClick={() => void loadProgress()}>Try again</Button>
        </div>
      )}

      {overview && (
        <>
          <section className="grid gap-5 rounded-3xl border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/70 p-5 shadow-card sm:grid-cols-[1fr_auto] sm:items-center sm:p-7">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-indigo-700"><GraduationCap size={17} aria-hidden="true" /> Overall syllabus completion</div>
              <p className="mt-2 text-sm text-slate-500">Calculated from completed topics across your current-semester subjects.</p>
              <div className="mt-5 max-w-2xl"><ProgressBar value={overview.overall.completionPercentage} /></div>
            </div>
            <div className="sm:text-right">
              <p className="text-4xl font-bold tracking-[-0.05em] text-slate-900">{overview.overall.completionPercentage}%</p>
              <p className="mt-1 text-xs text-slate-500">{overview.overall.completedTopics} of {overview.overall.totalTopics} topics completed</p>
            </div>
          </section>

          {overview.subjects.length === 0 ? (
            <EmptyState title="No syllabus to track yet" description="Once subjects and topics are added for your semester, their completion progress will appear here." />
          ) : (
            <section className="space-y-4" aria-label="Subject and unit progress">
              {overview.subjects.map((subject) => (
                <article key={subject.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-base font-bold text-slate-900">{subject.name}</h2>
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">{subject.code}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{subject.completedTopics}/{subject.totalTopics} topics completed · {subject.inProgressTopics} in progress</p>
                    </div>
                    <Link to={`/subjects/${subject.id}`} className="focus-ring inline-flex min-h-9 items-center gap-1 rounded-lg text-sm font-semibold text-indigo-700 hover:text-indigo-800">
                      Open subject <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                  <div className="mt-4 flex items-center gap-3">
                    <ProgressBar value={subject.completionPercentage} compact />
                    <span className="w-10 shrink-0 text-right text-xs font-bold text-slate-700">{subject.completionPercentage}%</span>
                  </div>
                  {subject.units.length > 0 && (
                    <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 xl:grid-cols-3">
                      {subject.units.map((unit) => (
                        <div key={unit.id} className="rounded-2xl bg-slate-50 p-3.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-semibold text-slate-700">Unit {unit.unitNumber}: {unit.name}</span>
                            <span className="shrink-0 font-bold text-slate-500">{unit.completionPercentage}%</span>
                          </div>
                          <div className="mt-2.5"><ProgressBar value={unit.completionPercentage} compact /></div>
                          <p className="mt-2 text-[11px] text-slate-400">{unit.completedTopics}/{unit.totalTopics} topics completed</p>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
