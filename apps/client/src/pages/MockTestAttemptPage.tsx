import { AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, Clock3, Flag, LoaderCircle, RotateCcw, Send, ShieldCheck, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { LoadingScreen } from '../components/ui/LoadingScreen';
import { practiceApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import type { AttemptQuestionProgress, AttemptQuestionResult, TestAttemptDetail } from '../types/practice';

function formatRemaining(seconds: number): string {
  const safeSeconds = Math.max(0, seconds);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainder = safeSeconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function OutcomeBadge({ outcome }: { outcome: AttemptQuestionResult['outcome'] }) {
  if (outcome === 'correct') return <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"><CheckCircle2 size={14} aria-hidden="true" /> Correct</span>;
  if (outcome === 'incorrect') return <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700"><XCircle size={14} aria-hidden="true" /> Incorrect</span>;
  return <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600"><AlertTriangle size={14} aria-hidden="true" /> Unanswered</span>;
}

function ResultQuestion({ question, index }: { question: AttemptQuestionResult; index: number }) {
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Question {index + 1} <span className="mx-1 text-slate-300">·</span> {question.awardedMarks}/{question.marks} marks</p>
        <OutcomeBadge outcome={question.outcome} />
      </div>
      <h2 className="mt-4 whitespace-pre-wrap text-sm font-semibold leading-6 text-slate-900 sm:text-base">{question.statement}</h2>
      <ol className="mt-4 space-y-2" aria-label={`Answer options for question ${index + 1}`}>
        {question.options.map((option, optionIndex) => {
          const isCorrect = optionIndex === question.correctOptionIndex;
          const isSelected = optionIndex === question.selectedOptionIndex;
          return (
            <li key={`${question.questionId}-${optionIndex}`} className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm ${isCorrect ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : isSelected ? 'border-red-200 bg-red-50 text-red-900' : 'border-slate-100 bg-slate-50 text-slate-600'}`}>
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white text-[11px] font-bold text-slate-500 shadow-sm">{String.fromCharCode(65 + optionIndex)}</span>
              <span className="flex-1 pt-0.5">{option}</span>
              {isCorrect && <Check size={16} className="mt-0.5 shrink-0 text-emerald-700" aria-label="Correct answer" />}
              {isSelected && !isCorrect && <XCircle size={16} className="mt-0.5 shrink-0 text-red-600" aria-label="Your selected answer" />}
            </li>
          );
        })}
      </ol>
      {question.explanation && <div className="mt-4 rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Explanation</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{question.explanation}</p></div>}
    </article>
  );
}

export function MockTestAttemptPage() {
  const { attemptId = '' } = useParams();
  const [detail, setDetail] = useState<TestAttemptDetail | null>(null);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState('');
  const [actionError, setActionError] = useState('');
  const [savingQuestionId, setSavingQuestionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(Date.now());
  const submitLock = useRef(false);

  useEffect(() => {
    let active = true;
    async function loadAttempt() {
      setLoading(true);
      setLoadingError('');
      try {
        const response = await practiceApi.getAttempt(attemptId);
        if (active) {
          setDetail(response);
          setNow(Date.now());
        }
      } catch (loadError) {
        if (active) setLoadingError(getApiErrorMessage(loadError, 'Unable to load this test attempt.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    if (attemptId) void loadAttempt();
    return () => { active = false; };
  }, [attemptId]);

  const isInProgress = detail?.attempt.status === 'in_progress';
  const secondsRemaining = useMemo(() => {
    if (!detail || detail.attempt.status !== 'in_progress') return 0;
    return Math.ceil((new Date(detail.attempt.expiresAt).getTime() - now) / 1000);
  }, [detail, now]);

  useEffect(() => {
    if (!isInProgress) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isInProgress]);

  const finishAttempt = useCallback(async (automatic = false) => {
    if (!attemptId || submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true);
    setActionError('');
    try {
      const result = await practiceApi.submitAttempt(attemptId);
      setDetail(result);
      setNow(Date.now());
    } catch (submitError) {
      setActionError(getApiErrorMessage(submitError, automatic ? 'The timer ended, but the result could not be loaded. Please retry.' : 'Unable to submit the test. Your saved answers are still available.'));
      submitLock.current = false;
    } finally {
      setSubmitting(false);
    }
  }, [attemptId]);

  useEffect(() => {
    if (isInProgress && secondsRemaining <= 0 && !submitLock.current) {
      void finishAttempt(true);
    }
  }, [isInProgress, secondsRemaining, finishAttempt]);

  async function updateAnswer(question: AttemptQuestionProgress, patch: { selectedOptionIndex?: number | null; markedForReview?: boolean }) {
    if (!detail || detail.attempt.status !== 'in_progress' || savingQuestionId) return;
    setActionError('');
    setSavingQuestionId(question.questionId);
    setDetail((current) => {
      if (!current || current.summary !== null) return current;
      return {
        ...current,
        questions: current.questions.map((item) => item.questionId === question.questionId ? { ...item, ...patch } : item)
      };
    });
    try {
      await practiceApi.saveAnswer(attemptId, { questionId: question.questionId, ...patch });
    } catch (saveError) {
      setActionError(getApiErrorMessage(saveError, 'This answer could not be saved. Reloading the attempt state.'));
      try {
        setDetail(await practiceApi.getAttempt(attemptId));
      } catch (refreshError) {
        setActionError(getApiErrorMessage(refreshError, 'The attempt could not be refreshed. Check your connection and try again.'));
      }
    } finally {
      setSavingQuestionId('');
    }
  }

  if (loading) return <LoadingScreen label="Loading test attempt" />;

  if (loadingError || !detail) {
    return (
      <div className="mx-auto max-w-2xl space-y-5 py-12">
        <InlineAlert message={loadingError || 'This attempt could not be found.'} />
        <Link to="/practice" className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"><ArrowLeft size={16} aria-hidden="true" /> Back to practice</Link>
      </div>
    );
  }

  if (detail.summary !== null) {
    const summary = detail.summary;
    const questions = detail.questions as AttemptQuestionResult[];
    return (
      <div className="space-y-7">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Link to="/practice" className="focus-ring mb-3 inline-flex items-center gap-1 rounded-lg text-xs font-semibold text-indigo-700 hover:text-indigo-800"><ArrowLeft size={14} aria-hidden="true" /> Practice workspace</Link>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600">{detail.attempt.status === 'expired' ? 'Time expired' : 'Attempt submitted'}</p>
            <h1 className="text-2xl font-bold tracking-[-0.04em] text-slate-900 sm:text-3xl">{detail.attempt.testTitle}</h1>
            <p className="mt-2 text-sm text-slate-500">Completed {detail.attempt.submittedAt ? new Date(detail.attempt.submittedAt).toLocaleString('en-IN') : '—'}</p>
          </div>
          <Link to="/practice" className="focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"><RotateCcw size={16} aria-hidden="true" /> Back to practice</Link>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Attempt result summary">
          <article className="rounded-3xl border border-indigo-100 bg-indigo-50 p-5"><p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Score</p><p className="mt-2 text-3xl font-bold tracking-tight text-indigo-950">{summary.obtainedMarks}<span className="text-base font-semibold text-indigo-500"> / {summary.totalMarks}</span></p><p className="mt-1 text-xs text-indigo-700">{summary.percentage}% overall</p></article>
          <SummaryCard label="Correct" value={summary.correctCount} tone="text-emerald-700 bg-emerald-50" />
          <SummaryCard label="Incorrect" value={summary.incorrectCount} tone="text-red-700 bg-red-50" />
          <SummaryCard label="Unanswered" value={summary.unattemptedCount} tone="text-slate-700 bg-slate-100" />
        </section>

        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600"><ShieldCheck size={17} className="shrink-0 text-indigo-600" aria-hidden="true" /> Your saved answers and explanations are shown below. Correct answers were hidden while the test was active.</div>
        <section className="space-y-4" aria-label="Question-by-question results">
          {questions.map((question, index) => <ResultQuestion key={question.questionId} question={question} index={index} />)}
        </section>
      </div>
    );
  }

  const question = detail.questions[Math.min(activeQuestionIndex, detail.questions.length - 1)];
  const answeredCount = detail.questions.filter((item) => item.selectedOptionIndex !== null).length;
  const reviewCount = detail.questions.filter((item) => item.markedForReview).length;
  const progressPercentage = detail.questions.length ? Math.round((answeredCount / detail.questions.length) * 100) : 0;
  const isLowTime = secondsRemaining <= 60;

  return (
    <div className="space-y-5">
      <header className="sticky top-[72px] z-20 -mx-5 border-b border-slate-200 bg-slate-50/95 px-5 py-3 backdrop-blur-xl sm:-mx-7 sm:px-7 lg:-mx-10 lg:px-10">
        <div className="mx-auto flex max-w-[1500px] flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <Link to="/practice" className="focus-ring inline-flex items-center gap-1 rounded text-[11px] font-semibold text-indigo-700 hover:text-indigo-800"><ArrowLeft size={13} aria-hidden="true" /> Leave attempt view</Link>
            <h1 className="mt-1 truncate text-base font-bold text-slate-900 sm:text-lg">{detail.attempt.testTitle}</h1>
            <p className="mt-0.5 text-xs text-slate-500">{answeredCount} of {detail.questions.length} answered · {reviewCount} marked for review</p>
          </div>
          <div className="flex items-center gap-2 self-stretch sm:self-auto">
            <div className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-3 sm:flex-none ${isLowTime ? 'border-red-200 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-700'}`} aria-live="polite">
              <Clock3 size={16} aria-hidden="true" />
              <span className="font-mono text-lg font-bold tabular-nums">{formatRemaining(secondsRemaining)}</span>
              <span className="hidden text-xs font-medium sm:inline">remaining</span>
            </div>
            <Button variant="danger" className="min-h-11 px-3 sm:px-4" onClick={() => { if (window.confirm('Submit your test now? You will not be able to change answers afterward.')) void finishAttempt(); }} isLoading={submitting} leadingIcon={<Send size={15} aria-hidden="true" />}>
              <span className="hidden sm:inline">Submit test</span><span className="sm:hidden">Submit</span>
            </Button>
          </div>
        </div>
        <div className="mx-auto mt-3 h-1.5 max-w-[1500px] overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-indigo-600 transition-[width]" style={{ width: `${progressPercentage}%` }} /></div>
      </header>

      {actionError && <InlineAlert message={actionError} />}
      {secondsRemaining <= 60 && <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs font-medium text-amber-900"><AlertTriangle size={15} aria-hidden="true" /> Your answers save as you go. The server will lock and grade the test when the timer ends.</p>}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-7" aria-label={`Question ${activeQuestionIndex + 1}`}>
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Question {activeQuestionIndex + 1} of {detail.questions.length}</p>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">{question.marks} mark{question.marks === 1 ? '' : 's'}</span>
          </div>
          <h2 className="mt-5 whitespace-pre-wrap text-base font-semibold leading-7 text-slate-900 sm:text-lg">{question.statement}</h2>
          <fieldset className="mt-6 space-y-3" disabled={Boolean(savingQuestionId) || submitting}>
            <legend className="sr-only">Choose one answer</legend>
            {question.options.map((option, index) => {
              const selected = question.selectedOptionIndex === index;
              return (
                <label key={`${question.questionId}-${index}`} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors sm:p-4 ${selected ? 'border-indigo-300 bg-indigo-50/70' : 'border-slate-200 hover:border-indigo-200 hover:bg-slate-50'} ${savingQuestionId ? 'cursor-wait opacity-80' : ''}`}>
                  <input
                    type="radio"
                    name={`question-${question.questionId}`}
                    className="focus-ring mt-1 h-4 w-4 accent-indigo-600"
                    checked={selected}
                    onChange={() => void updateAnswer(question, { selectedOptionIndex: index })}
                    disabled={Boolean(savingQuestionId) || submitting}
                  />
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-xs font-bold text-slate-500 shadow-sm">{String.fromCharCode(65 + index)}</span>
                  <span className="pt-1 text-sm leading-6 text-slate-800">{option}</span>
                </label>
              );
            })}
          </fieldset>

          <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
            <input
              type="checkbox"
              className="focus-ring h-4 w-4 rounded border-slate-300 accent-indigo-600"
              checked={question.markedForReview}
              onChange={(event) => void updateAnswer(question, { markedForReview: event.target.checked })}
              disabled={Boolean(savingQuestionId) || submitting}
            />
            <Flag size={15} aria-hidden="true" /> Mark for review
            {savingQuestionId === question.questionId && <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-400"><LoaderCircle size={13} className="animate-spin" aria-hidden="true" /> Saving</span>}
          </label>

          <div className="mt-7 flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row">
            <Button variant="secondary" onClick={() => setActiveQuestionIndex((current) => Math.max(0, current - 1))} disabled={activeQuestionIndex === 0 || Boolean(savingQuestionId)} leadingIcon={<ArrowLeft size={15} aria-hidden="true" />}>Previous</Button>
            <Button onClick={() => setActiveQuestionIndex((current) => Math.min(detail.questions.length - 1, current + 1))} disabled={activeQuestionIndex >= detail.questions.length - 1 || Boolean(savingQuestionId)}>
              Next question <ArrowRight size={15} aria-hidden="true" />
            </Button>
          </div>
        </section>

        <aside className="rounded-3xl border border-slate-200 bg-white p-4 shadow-card lg:sticky lg:top-[190px]">
          <div className="flex items-center justify-between gap-2">
            <div><h2 className="text-sm font-bold text-slate-900">Question navigator</h2><p className="mt-1 text-xs text-slate-500">Choose a number to jump.</p></div>
            <span className="text-xs font-semibold text-slate-500">{detail.questions.length} total</span>
          </div>
          <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-5">
            {detail.questions.map((item, index) => (
              <button
                key={item.questionId}
                type="button"
                onClick={() => setActiveQuestionIndex(index)}
                className={`focus-ring relative grid h-10 place-items-center rounded-xl border text-xs font-bold transition-colors ${index === activeQuestionIndex ? 'border-indigo-600 bg-indigo-600 text-white' : item.selectedOptionIndex !== null ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                aria-label={`Go to question ${index + 1}${item.selectedOptionIndex !== null ? ', answered' : ', unanswered'}${item.markedForReview ? ', marked for review' : ''}`}
                aria-current={index === activeQuestionIndex ? 'step' : undefined}
              >
                {index + 1}
                {item.markedForReview && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-500" aria-hidden="true" />}
              </button>
            ))}
          </div>
          <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Answered</p>
            <p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-white ring-1 ring-slate-300" /> Not answered</p>
            <p className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Marked for review</p>
          </div>
          <div className="mt-4 rounded-2xl bg-slate-50 p-3.5 text-xs leading-5 text-slate-600">
            <p className="font-semibold text-slate-800">Your progress is saved</p>
            <p className="mt-1">You can leave and return before time runs out. Grading happens on the server when you submit or the timer expires.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, tone }: { label: string; value: number; tone: string }) {
  return <article className={`rounded-3xl border border-slate-200 p-5 ${tone}`}><p className="text-xs font-semibold uppercase tracking-wide opacity-75">{label}</p><p className="mt-2 text-3xl font-bold tracking-tight">{value}</p></article>;
}
