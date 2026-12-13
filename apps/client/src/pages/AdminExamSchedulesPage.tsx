import { CalendarDays, CalendarPlus, Clock3, Edit3, MapPin, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { EmptyState } from '../components/academic/EmptyState';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { examSchedulesApi, subjectsApi } from '../lib/api';
import { formatExamDate, formatExamDateTimeInput, formatExamTime, getExamStatus, getExamTypeLabel, getDefaultExamDateTimeInput, indiaDateTimeInputToIso } from '../lib/exam-time';
import { getApiErrorMessage } from '../lib/errors';
import type { Subject } from '../types/academic';
import type { ExamPeriod, ExamSchedule, ExamScheduleInput, ExamType } from '../types/exams';

interface ExamFormState {
  subjectId: string;
  title: string;
  examType: ExamType;
  startAt: string;
  durationMinutes: string;
  venue: string;
  description: string;
}

function emptyForm(subjectId = ''): ExamFormState {
  return {
    subjectId,
    title: '',
    examType: 'end_semester',
    startAt: getDefaultExamDateTimeInput(),
    durationMinutes: '180',
    venue: '',
    description: ''
  };
}

function formForSchedule(schedule: ExamSchedule): ExamFormState {
  return {
    subjectId: schedule.subjectId,
    title: schedule.title,
    examType: schedule.examType,
    startAt: formatExamDateTimeInput(schedule.startAt),
    durationMinutes: String(schedule.durationMinutes),
    venue: schedule.venue,
    description: schedule.description
  };
}

const periodOptions: Array<{ value: ExamPeriod; label: string }> = [
  { value: 'all', label: 'All schedules' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Started / past' }
];

export function AdminExamSchedulesPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [schedules, setSchedules] = useState<ExamSchedule[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState<ExamPeriod>('all');
  const [form, setForm] = useState<ExamFormState>(emptyForm());
  const [editing, setEditing] = useState<ExamSchedule | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [clock, setClock] = useState(Date.now());

  const subjectLabels = useMemo(() => new Map(subjects.map((subject) => [subject.id, `${subject.code} · ${subject.name}`])), [subjects]);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [subjectResult, scheduleResult] = await Promise.all([
        subjectsApi.list({ limit: 100 }),
        examSchedulesApi.list({ limit: 100, period: 'all' })
      ]);
      setSubjects(subjectResult.items);
      setSchedules(scheduleResult.items);
      setForm((current) => ({ ...current, subjectId: current.subjectId || subjectResult.items[0]?.id || '' }));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load exam schedule data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadPage(); }, [loadPage]);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const visibleSchedules = useMemo(() => schedules
    .filter((schedule) => !selectedSubject || schedule.subjectId === selectedSubject)
    .filter((schedule) => {
      const status = getExamStatus(schedule, clock);
      if (selectedPeriod === 'upcoming') return status === 'upcoming';
      if (selectedPeriod === 'past') return status !== 'upcoming';
      return true;
    })
    .sort((left, right) => selectedPeriod === 'past'
      ? new Date(right.startAt).getTime() - new Date(left.startAt).getTime()
      : new Date(left.startAt).getTime() - new Date(right.startAt).getTime()),
  [schedules, selectedSubject, selectedPeriod, clock]);

  function startCreate() {
    setEditing(null);
    setForm(emptyForm(subjects[0]?.id ?? ''));
    setShowForm(true);
    setError('');
    setNotice('');
  }

  function startEdit(schedule: ExamSchedule) {
    setEditing(schedule);
    setForm(formForSchedule(schedule));
    setShowForm(true);
    setError('');
    setNotice('');
  }

  async function saveSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const isoStartAt = indiaDateTimeInputToIso(form.startAt);
    if (!isoStartAt) {
      setError('Enter a valid exam date and time.');
      return;
    }
    const input: ExamScheduleInput = {
      subjectId: form.subjectId,
      title: form.title.trim(),
      examType: form.examType,
      startAt: isoStartAt,
      durationMinutes: Number(form.durationMinutes),
      venue: form.venue.trim(),
      description: form.description.trim()
    };

    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (editing) await examSchedulesApi.update(editing.id, input);
      else await examSchedulesApi.create(input);
      setShowForm(false);
      setEditing(null);
      setNotice(editing ? 'Exam schedule updated.' : 'Exam schedule created.');
      await loadPage();
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to save the exam schedule.'));
    } finally {
      setSaving(false);
    }
  }

  async function removeSchedule(schedule: ExamSchedule) {
    if (!window.confirm(`Delete “${schedule.title}” for ${schedule.subject?.code ?? 'this subject'}? This cannot be undone.`)) return;
    setError('');
    setNotice('');
    try {
      await examSchedulesApi.remove(schedule.id);
      setNotice('Exam schedule deleted.');
      await loadPage();
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError, 'Unable to delete the exam schedule.'));
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600"><CalendarDays size={14} aria-hidden="true" /> Academic calendar</p>
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900 sm:text-[2.15rem]">Exam schedules</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">Publish exam dates and venue details for each semester subject. Student countdowns use India Standard Time.</p>
        </div>
        <Button onClick={startCreate} disabled={subjects.length === 0} leadingIcon={<CalendarPlus size={16} aria-hidden="true" />}>Add exam</Button>
      </header>

      {error && <InlineAlert message={error} />}
      {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800" role="status">{notice}</div>}

      {showForm && (
        <form onSubmit={(event) => void saveSchedule(event)} className="rounded-3xl border border-indigo-100 bg-white p-4 shadow-card sm:p-6">
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
            <div><h2 className="text-lg font-bold text-slate-900">{editing ? 'Edit exam schedule' : 'Schedule an exam'}</h2><p className="mt-1 text-sm text-slate-500">Dates are entered in India Standard Time (UTC+05:30).</p></div>
            <Button type="button" variant="ghost" className="min-h-9 self-start px-3" onClick={() => { setShowForm(false); setEditing(null); }}>Cancel</Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <label className="text-xs font-semibold text-slate-600">Subject
              <select required value={form.subjectId} onChange={(event) => setForm({ ...form, subjectId: event.target.value })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400">
                <option value="">Select subject</option>
                {subjects.map((subject) => <option key={subject.id} value={subject.id}>Sem {subject.semester} · {subject.code} · {subject.name}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">Exam title
              <input required minLength={2} maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. End-semester examination" className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-normal outline-none focus:border-indigo-400" />
            </label>
            <label className="text-xs font-semibold text-slate-600">Exam type
              <select value={form.examType} onChange={(event) => setForm({ ...form, examType: event.target.value as ExamType })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400">
                <option value="end_semester">End semester</option><option value="internal">Internal</option><option value="practical">Practical</option><option value="viva">Viva</option><option value="other">Other</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">Start date &amp; time <span className="font-normal text-slate-400">(IST)</span>
              <input required type="datetime-local" value={form.startAt} onChange={(event) => setForm({ ...form, startAt: event.target.value })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-normal outline-none focus:border-indigo-400" />
            </label>
            <label className="text-xs font-semibold text-slate-600">Duration <span className="font-normal text-slate-400">(minutes)</span>
              <input required type="number" min="1" max="600" step="1" value={form.durationMinutes} onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-normal outline-none focus:border-indigo-400" />
            </label>
            <label className="text-xs font-semibold text-slate-600">Venue <span className="font-normal text-slate-400">(optional)</span>
              <input maxLength={240} value={form.venue} onChange={(event) => setForm({ ...form, venue: event.target.value })} placeholder="Room, campus, or online" className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-normal outline-none focus:border-indigo-400" />
            </label>
            <label className="text-xs font-semibold text-slate-600 sm:col-span-2 xl:col-span-3">Additional details <span className="font-normal text-slate-400">(optional)</span>
              <textarea maxLength={2000} rows={2} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Instructions or notes for students." className="focus-ring mt-1.5 block w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-normal leading-6 outline-none focus:border-indigo-400" />
            </label>
          </div>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => { setShowForm(false); setEditing(null); }}>Cancel</Button>
            <Button type="submit" isLoading={saving} leadingIcon={<Plus size={15} aria-hidden="true" />}>{editing ? 'Save changes' : 'Publish exam schedule'}</Button>
          </div>
        </form>
      )}

      <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-[minmax(0,1fr)_minmax(190px,0.6fr)]">
        <label className="text-xs font-semibold text-slate-600">Filter by subject
          <select value={selectedSubject} onChange={(event) => setSelectedSubject(event.target.value)} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400">
            <option value="">All subjects</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">Time period
          <select value={selectedPeriod} onChange={(event) => setSelectedPeriod(event.target.value as ExamPeriod)} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400">
            {periodOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </section>

      {loading ? (
        <div className="space-y-3"><div className="h-28 animate-pulse rounded-3xl bg-white" /><div className="h-28 animate-pulse rounded-3xl bg-white" /></div>
      ) : visibleSchedules.length === 0 ? (
        <EmptyState title="No exam schedules found" description={selectedSubject || selectedPeriod !== 'all' ? 'Try a different filter or add an exam schedule.' : 'Add the first exam schedule so students can plan their revision.'} />
      ) : (
        <section className="space-y-3" aria-label="Manage exam schedules">
          {visibleSchedules.map((schedule) => {
            const status = getExamStatus(schedule, clock);
            const statusStyle = status === 'upcoming' ? 'bg-indigo-50 text-indigo-700' : status === 'in_progress' ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-500';
            const subjectLabel = subjectLabels.get(schedule.subjectId) ?? schedule.subject?.name ?? 'Subject';
            return (
              <article key={schedule.id} className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:p-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-700"><CalendarDays size={20} aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-slate-900">{schedule.title}</h2>
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">{getExamTypeLabel(schedule.examType)}</span>
                    <span className={`rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${statusStyle}`}>{status.replace('_', ' ')}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-600">{subjectLabel} · Semester {schedule.subject?.semester ?? '—'}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>{formatExamDate(schedule.startAt)} · {formatExamTime(schedule.startAt)}</span>
                    <span className="inline-flex items-center gap-1"><Clock3 size={12} aria-hidden="true" />{schedule.durationMinutes} min</span>
                    {schedule.venue && <span className="inline-flex items-center gap-1"><MapPin size={12} aria-hidden="true" />{schedule.venue}</span>}
                  </div>
                  {schedule.description && <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{schedule.description}</p>}
                </div>
                <div className="flex shrink-0 gap-2 sm:justify-end">
                  <Button variant="secondary" className="h-10 min-h-10 px-3" onClick={() => startEdit(schedule)} aria-label={`Edit ${schedule.title}`} leadingIcon={<Edit3 size={15} aria-hidden="true" />} />
                  <Button variant="ghost" className="h-10 min-h-10 w-10 px-0 text-red-600 hover:bg-red-50" onClick={() => void removeSchedule(schedule)} aria-label={`Delete ${schedule.title}`}><Trash2 size={16} aria-hidden="true" /></Button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
