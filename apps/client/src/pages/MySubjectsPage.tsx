import { BookOpenCheck, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '../components/academic/EmptyState';
import { SubjectProgressCard } from '../components/academic/SubjectProgressCard';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { progressApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import type { StudentProgressOverview } from '../types/academic';

export function MySubjectsPage() {
  const [overview, setOverview] = useState<StudentProgressOverview | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadSubjects = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setOverview(await progressApi.overview());
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load your subjects.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);

  const subjects = overview?.subjects.filter((subject) => {
    const normalizedQuery = query.trim().toLowerCase();
    return !normalizedQuery || subject.name.toLowerCase().includes(normalizedQuery) || subject.code.toLowerCase().includes(normalizedQuery);
  }) ?? [];

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600">
            <BookOpenCheck size={14} aria-hidden="true" /> Semester {overview?.subjects[0]?.semester ?? 'workspace'}
          </p>
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900 sm:text-[2.15rem]">My subjects</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">Your semester subjects and current syllabus progress, all in one place.</p>
        </div>
        <label className="relative block w-full sm:max-w-xs">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="focus-ring min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400"
            placeholder="Search subjects"
            aria-label="Search subjects by name or code"
          />
        </label>
      </header>

      {error && (
        <div className="space-y-3">
          <InlineAlert message={error} />
          <Button variant="secondary" onClick={() => void loadSubjects()}>Try again</Button>
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((item) => <div key={item} className="h-56 animate-pulse rounded-3xl border border-slate-200 bg-white" />)}
        </div>
      ) : !error && subjects.length === 0 ? (
        <EmptyState
          title={query ? 'No subjects match that search' : 'No subjects are set up yet'}
          description={query ? 'Try another subject name or code.' : 'Your semester subject list will appear here once an administrator adds the curriculum.'}
        />
      ) : !error ? (
        <section className="grid gap-4 md:grid-cols-2" aria-label="Semester subjects">
          {subjects.map((subject) => <SubjectProgressCard key={subject.id} subject={subject} />)}
        </section>
      ) : null}
    </div>
  );
}
