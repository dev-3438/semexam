import { AlarmClock, ArrowRight, BookOpen, CalendarDays, Clock3, MapPin, Timer } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/academic/EmptyState';
import { InlineAlert } from '../components/ui/InlineAlert';
import { examSchedulesApi } from '../lib/api';
import { formatExamCountdown, formatExamDate, formatExamTime, getExamStatus, getExamTypeLabel, type ExamStatus } from '../lib/exam-time';
import { getApiErrorMessage } from '../lib/errors';
import type { ExamPeriod, ExamSchedule } from '../types/exams';

const periodOptions: Array<{ value: ExamPeriod; label: string }> = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Started & past' },
  { value: 'all', label: 'All' }
];

function statusLabel(status: ExamStatus): string {
  if (status === 'in_progress') return 'In progress';
  if (status === 'completed') return 'Completed';
  return 'Upcoming';
}

function statusClasses(status: ExamStatus): string {
  if (status === 'in_progress') return 'bg-amber-50 text-amber-800';
  if (status === 'completed') return 'bg-slate-100 text-slate-500';
  return 'bg-indigo-50 text-indigo-700';
}

function orderSchedules(left: ExamSchedule, right: ExamSchedule, now: number): number {
  const leftStatus = getExamStatus(left, now);
  const rightStatus = getExamStatus(right, now);
  const rank: Record<ExamStatus, number> = { in_progress: 0, upcoming: 1, completed: 2 };
  const rankDifference = rank[leftStatus] - rank[rightStatus];
  if (rankDifference !== 0) return rankDifference;
  const dateDifference = new Date(left.startAt).getTime() - new Date(right.startAt).getTime();
  return leftStatus === 'completed' ? -dateDifference : dateDifference;
}

export function ExamSchedulePage() {
  const [schedules, setSchedules] = useState<ExamSchedule[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState<ExamPeriod>('upcoming');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [clock, setClock] = useState(Date.now());

  useEffect(() => {
    let active = true;
    async function loadSchedules() {
      setLoading(true);
      setError('');
      try {
        const [upcoming, past] = await Promise.all([
          examSchedulesApi.list({ limit: 100, period: 'upcoming' }),
          examSchedulesApi.list({ limit: 100, period: 'past' })
        ]);
        if (active) setSchedules([...new Map([...upcoming.items, ...past.items].map((schedule) => [schedule.id, schedule])).values()]);
      } catch (loadError) {
        if (active) setError(getApiErrorMessage(loadError, 'Unable to load your exam schedules.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadSchedules();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const subjectOptions = useMemo(() => {
    const subjects = new Map<string, NonNullable<ExamSchedule['subject']>>();
    schedules.forEach((schedule) => {
      if (schedule.subject) subjects.set(schedule.subjectId, schedule.subject);
    });
    return [...subjects.values()].sort((left, right) => left.semester - right.semester || left.name.localeCompare(right.name));
  }, [schedules]);

  const subjectSchedules = useMemo(() => schedules
    .filter((schedule) => !selectedSubject || schedule.subjectId === selectedSubject),
  [schedules, selectedSubject]);

  const orderedSchedules = useMemo(() => [...subjectSchedules]
    .filter((schedule) => {
      const status = getExamStatus(schedule, clock);
      return selectedPeriod === 'upcoming' ? status === 'upcoming'
        : selectedPeriod === 'past' ? status !== 'upcoming'
          : true;
    })
    .sort((left, right) => orderSchedules(left, right, clock)),
  [subjectSchedules, selectedPeriod, clock]);

  const futureExams = subjectSchedules
    .filter((schedule) => getExamStatus(schedule, clock) === 'upcoming')
    .sort((left, right) => new Date(left.startAt).getTime() - new Date(right.startAt).getTime());
  const activeExam = subjectSchedules.find((schedule) => getExamStatus(schedule, clock) === 'in_progress') ?? null;
  const featuredExam = activeExam ?? futureExams[0] ?? null;
  const completedCount = subjectSchedules.filter((schedule) => getExamStatus(schedule, clock) === 'completed').length;

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600"><CalendarDays size={14} aria-hidden="true" /> Semester calendar</p>
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900 sm:text-[2.15rem]">Exam schedule</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">See what’s coming up, keep venue details handy, and plan your revision around the next paper.</p>
        </div>
        <Link to="/practice" className="focus-ring inline-flex min-h-10 w-fit items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-3.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100">Open practice <ArrowRight size={15} aria-hidden="true" /></Link>
      </header>

      {error && <InlineAlert message={error} />}

      {featuredExam && !loading && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-5 text-white shadow-card sm:p-7" aria-label="Next exam countdown">
          <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full border-[32px] border-white/5" aria-hidden="true" />
          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-indigo-100"><Timer size={15} aria-hidden="true" />{activeExam ? 'Happening now' : 'Your next exam'}</p>
              <h2 className="mt-2 truncate text-2xl font-bold tracking-tight sm:text-3xl">{featuredExam.title}</h2>
              <p className="mt-1 text-sm text-indigo-100">{featuredExam.subject?.code} · {featuredExam.subject?.name}</p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-indigo-50">
                <span>{formatExamDate(featuredExam.startAt)} · {formatExamTime(featuredExam.startAt)} IST</span>
                {featuredExam.venue && <span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden="true" />{featuredExam.venue}</span>}
              </div>
            </div>
            <div className="shrink-0 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur-sm sm:min-w-44 sm:text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-100">{activeExam ? 'Status' : 'Starts'}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{activeExam ? 'In progress' : formatExamCountdown(featuredExam.startAt, clock)}</p>
              <p className="mt-1 text-xs text-indigo-100">{featuredExam.durationMinutes} minute{featuredExam.durationMinutes === 1 ? '' : 's'}</p>
            </div>
          </div>
        </section>
      )}

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Exam schedule summary">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card"><div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><AlarmClock size={15} className="text-indigo-600" aria-hidden="true" /> Upcoming exams</div><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{loading ? '—' : futureExams.length}</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card"><div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><BookOpen size={15} className="text-indigo-600" aria-hidden="true" /> Subjects scheduled</div><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{loading ? '—' : selectedSubject ? (subjectSchedules.length > 0 ? 1 : 0) : subjectOptions.length}</p></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card"><div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Clock3 size={15} className="text-slate-500" aria-hidden="true" /> Completed / started</div><p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{loading ? '—' : completedCount + subjectSchedules.filter((schedule) => getExamStatus(schedule, clock) === 'in_progress').length}</p></article>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:flex-row sm:items-end">
        <label className="flex-1 text-xs font-semibold text-slate-600">Subject
          <select value={selectedSubject} onChange={(event) => setSelectedSubject(event.target.value)} disabled={loading} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400 disabled:bg-slate-50">
            <option value="">All my subjects</option>
            {subjectOptions.map((subject) => <option key={subject.id} value={subject.id}>Sem {subject.semester} · {subject.code} · {subject.name}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter exam schedules by period">
          {periodOptions.map((option) => <button key={option.value} type="button" onClick={() => setSelectedPeriod(option.value)} aria-pressed={selectedPeriod === option.value} className={`focus-ring min-h-10 rounded-xl px-3.5 text-xs font-semibold transition-colors ${selectedPeriod === option.value ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>{option.label}</button>)}
        </div>
      </section>

      {loading ? (
        <div className="space-y-3"><div className="h-32 animate-pulse rounded-3xl bg-white" /><div className="h-32 animate-pulse rounded-3xl bg-white" /></div>
      ) : orderedSchedules.length === 0 ? (
        <EmptyState title={selectedPeriod === 'upcoming' ? 'No upcoming exams' : 'No exam schedules found'} description={selectedPeriod === 'upcoming' ? 'There are no future exams in this schedule yet. Check back after your administrator publishes the timetable.' : 'Try another subject or period filter.'} />
      ) : (
        <section className="space-y-3" aria-label="Your exam schedule">
          {orderedSchedules.map((schedule) => {
            const status = getExamStatus(schedule, clock);
            return (
              <article key={schedule.id} className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-card sm:flex-row sm:items-center sm:p-5">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-center text-indigo-700">
                  <span className="text-[10px] font-bold uppercase leading-none">{new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', month: 'short' }).format(new Date(schedule.startAt))}</span>
                  <span className="-mt-1 text-xl font-bold leading-none">{new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric' }).format(new Date(schedule.startAt))}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-slate-900">{schedule.title}</h2>
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">{getExamTypeLabel(schedule.examType)}</span>
                    <span className={`rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${statusClasses(status)}`}>{statusLabel(status)}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-600">{schedule.subject?.code} · {schedule.subject?.name}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>{formatExamDate(schedule.startAt)} · {formatExamTime(schedule.startAt)} IST</span>
                    <span className="inline-flex items-center gap-1"><Clock3 size={12} aria-hidden="true" />{schedule.durationMinutes} min</span>
                    {schedule.venue && <span className="inline-flex items-center gap-1"><MapPin size={12} aria-hidden="true" />{schedule.venue}</span>}
                  </div>
                  {schedule.description && <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-500">{schedule.description}</p>}
                </div>
                <div className="shrink-0 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm font-semibold tabular-nums text-slate-600 sm:text-right">
                  {status === 'upcoming' ? formatExamCountdown(schedule.startAt, clock) : status === 'in_progress' ? 'In progress' : 'Completed'}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
