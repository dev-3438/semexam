import { BookOpenText, ChevronLeft, ChevronRight, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SubjectForm } from '../components/academic/SubjectForm';
import { EmptyState } from '../components/academic/EmptyState';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { subjectsApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import type { Subject, SubjectInput, SubjectListResponse } from '../types/academic';

export function AdminSubjectsPage() {
  const [result, setResult] = useState<SubjectListResponse | null>(null);
  const [search, setSearch] = useState('');
  const [semester, setSemester] = useState('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | undefined>();

  const loadSubjects = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setResult(await subjectsApi.list({
        page,
        limit: 20,
        search: search.trim() || undefined,
        semester: semester ? Number(semester) : undefined
      }));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load subjects.'));
    } finally {
      setIsLoading(false);
    }
  }, [page, search, semester]);

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);

  async function saveSubject(input: SubjectInput) {
    setIsSaving(true);
    setError('');
    try {
      if (editingSubject) await subjectsApi.update(editingSubject.id, input);
      else await subjectsApi.create(input);
      setShowForm(false);
      setEditingSubject(undefined);
      await loadSubjects();
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to save the subject.'));
    } finally {
      setIsSaving(false);
    }
  }

  async function removeSubject(subject: Subject) {
    const confirmed = window.confirm(`Delete ${subject.name} and all of its units, topics, and saved student progress? This cannot be undone.`);
    if (!confirmed) return;
    setError('');
    try {
      await subjectsApi.remove(subject.id);
      if (result?.items.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadSubjects();
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError, 'Unable to delete the subject.'));
    }
  }

  function startCreate() {
    setEditingSubject(undefined);
    setShowForm(true);
  }

  function startEdit(subject: Subject) {
    setEditingSubject(subject);
    setShowForm(true);
  }

  const pagination = result?.pagination;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600">
            <BookOpenText size={14} aria-hidden="true" /> Academic management
          </p>
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900 sm:text-[2.15rem]">Subjects and syllabus</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">Create semester subjects, then organize their units and topics.</p>
        </div>
        <Button onClick={startCreate} leadingIcon={<Plus size={16} aria-hidden="true" />}>Add subject</Button>
      </header>

      {error && <InlineAlert message={error} />}

      {showForm && (
        <SubjectForm
          key={editingSubject?.id ?? 'create'}
          initial={editingSubject}
          isSaving={isSaving}
          onSave={saveSubject}
          onCancel={() => { setShowForm(false); setEditingSubject(undefined); }}
        />
      )}

      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input className="focus-ring min-h-10 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-indigo-400" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search by subject or code" aria-label="Search subjects" />
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          Semester
          <select className="focus-ring min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-indigo-400" value={semester} onChange={(event) => { setSemester(event.target.value); setPage(1); }}>
            <option value="">All semesters</option>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </section>

      {isLoading ? (
        <div className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-28 animate-pulse rounded-3xl bg-white" />)}</div>
      ) : (result?.items.length ?? 0) === 0 ? (
        <EmptyState title="No subjects found" description={search || semester ? 'Adjust your filters or add a new subject.' : 'Add a subject to start building the semester syllabus.'} />
      ) : (
        <section className="space-y-3" aria-label="Manage subjects">
          {result?.items.map((subject) => (
            <article key={subject.id} className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:p-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-700"><BookOpenText size={19} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate font-bold text-slate-900">{subject.name}</h2>
                  <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">{subject.code}</span>
                  <span className="rounded-md border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-500">Semester {subject.semester}</span>
                </div>
                <p className="mt-1 line-clamp-1 text-sm text-slate-500">{subject.description || 'No description added.'}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Link to={`/admin/subjects/${subject.id}`} className="focus-ring inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-indigo-100 bg-indigo-50 px-3.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100">
                  Manage syllabus <ChevronRight size={15} aria-hidden="true" />
                </Link>
                <Button variant="secondary" className="h-10 min-h-10 px-3" onClick={() => startEdit(subject)} aria-label={`Edit ${subject.name}`} leadingIcon={<Edit3 size={15} aria-hidden="true" />} />
                <Button variant="ghost" className="h-10 min-h-10 w-10 px-0 text-red-600 hover:bg-red-50" onClick={() => void removeSubject(subject)} aria-label={`Delete ${subject.name}`}>
                  <Trash2 size={16} aria-hidden="true" />
                </Button>
              </div>
            </article>
          ))}
        </section>
      )}

      {!isLoading && pagination && pagination.total > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
          <span className="text-slate-500">{pagination.total} subject{pagination.total === 1 ? '' : 's'} · Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button variant="secondary" className="h-9 min-h-9 px-3" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="Previous page">
              <ChevronLeft size={16} aria-hidden="true" /> Previous
            </Button>
            <Button variant="secondary" className="h-9 min-h-9 px-3" disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} aria-label="Next page">
              Next <ChevronRight size={16} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
