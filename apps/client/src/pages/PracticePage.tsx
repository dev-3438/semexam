import { BookOpen, BrainCircuit, CheckCircle2, ChevronLeft, ChevronRight, CircleHelp, ClipboardCheck, Clock3, FileQuestion, Search, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/academic/EmptyState';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { useAuth } from '../features/auth/AuthContext';
import { practiceApi, subjectsApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import type { Subject, SubjectDetails } from '../types/academic';
import type { AttemptListItem, PracticeMockTest, PracticeQuestion, QuestionAnswer, QuestionDifficulty, QuestionType } from '../types/practice';

type PracticeTab = 'questions' | 'tests' | 'history';

const questionTypeLabels: Record<QuestionType, string> = {
  mcq: 'Multiple choice',
  short_answer: 'Short answer',
  long_answer: 'Long answer',
  numerical: 'Numerical'
};

const difficultyLabels: Record<QuestionDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard'
};

const dateFormatter = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function formatDate(value: string | null): string {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : dateFormatter.format(date);
}

function TabButton({ active, onClick, icon: Icon, children }: { active: boolean; onClick: () => void; icon: typeof BookOpen; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`focus-ring inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-colors sm:px-4 ${active ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
      aria-pressed={active}
    >
      <Icon size={16} aria-hidden="true" />
      {children}
    </button>
  );
}

function QuestionCard({
  question,
  subjectName,
  answer,
  isRevealing,
  onReveal
}: {
  question: PracticeQuestion;
  subjectName: string;
  answer?: QuestionAnswer;
  isRevealing: boolean;
  onReveal: () => void;
}) {
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-indigo-700">{questionTypeLabels[question.type]}</span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{difficultyLabels[question.difficulty]}</span>
        <span className="text-xs text-slate-400">{question.marks} mark{question.marks === 1 ? '' : 's'}</span>
        <span className="ml-auto max-w-full truncate text-xs font-medium text-slate-500">{subjectName}</span>
      </div>
      <h2 className="mt-4 whitespace-pre-wrap text-sm font-semibold leading-6 text-slate-900 sm:text-base">{question.statement}</h2>
      {question.type === 'mcq' && (
        <ol className="mt-4 space-y-2" aria-label="Answer choices">
          {question.options.map((option, index) => (
            <li key={`${question.id}-${index}`} className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm ${answer?.correctOptionIndex === index ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-100 bg-slate-50 text-slate-700'}`}>
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white text-[11px] font-bold text-slate-500 shadow-sm">{String.fromCharCode(65 + index)}</span>
              <span className="pt-0.5">{option}</span>
              {answer?.correctOptionIndex === index && <CheckCircle2 size={16} className="ml-auto mt-0.5 shrink-0 text-emerald-600" aria-label="Correct answer" />}
            </li>
          ))}
        </ol>
      )}
      {answer ? (
        <div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
          {question.type !== 'mcq' && <p className="text-sm font-semibold text-slate-800">Model answer</p>}
          {answer.correctAnswer && <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{answer.correctAnswer}</p>}
          {answer.explanation && <p className={`${answer.correctAnswer ? 'mt-3 border-t border-emerald-100 pt-3' : ''} whitespace-pre-wrap text-sm leading-6 text-slate-600`}>{answer.explanation}</p>}
          {answer.correctOptionIndex !== null && <p className="text-xs font-semibold text-emerald-800">Correct choice: {String.fromCharCode(65 + answer.correctOptionIndex)}</p>}
        </div>
      ) : (
        <Button
          variant="secondary"
          className="mt-4 min-h-10 px-3.5 text-xs"
          isLoading={isRevealing}
          onClick={onReveal}
          leadingIcon={<CircleHelp size={15} aria-hidden="true" />}
        >
          Reveal answer &amp; explanation
        </Button>
      )}
    </article>
  );
}

function TestCard({ test, subjectName, isStarting, onStart }: { test: PracticeMockTest; subjectName: string; isStarting: boolean; onStart: () => void }) {
  return (
    <article className="flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-indigo-50 text-indigo-700"><ClipboardCheck size={20} aria-hidden="true" /></span>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">Published</span>
      </div>
      <h2 className="mt-4 text-base font-bold leading-6 text-slate-900">{test.title}</h2>
      <p className="mt-1 text-xs font-semibold text-indigo-700">{subjectName}</p>
      <p className="mt-3 line-clamp-3 min-h-[3.75rem] text-sm leading-5 text-slate-500">{test.description || 'A timed multiple-choice practice exam.'}</p>
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3 text-center">
        <div><p className="text-sm font-bold text-slate-800">{test.questionCount}</p><p className="mt-0.5 text-[10px] text-slate-500">Questions</p></div>
        <div><p className="inline-flex items-center gap-1 text-sm font-bold text-slate-800"><Clock3 size={13} aria-hidden="true" />{test.durationMinutes}m</p><p className="mt-0.5 text-[10px] text-slate-500">Duration</p></div>
        <div><p className="text-sm font-bold text-slate-800">{test.totalMarks}</p><p className="mt-0.5 text-[10px] text-slate-500">Marks</p></div>
      </div>
      <p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-500">{test.instructions}</p>
      <Button className="mt-5 w-full" onClick={onStart} isLoading={isStarting} leadingIcon={<BrainCircuit size={16} aria-hidden="true" />}>
        Start timed test
      </Button>
    </article>
  );
}

function HistoryCard({ attempt, subjectName }: { attempt: AttemptListItem; subjectName: string }) {
  const isActive = attempt.status === 'in_progress';
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 items-start gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${isActive ? 'bg-amber-50 text-amber-700' : 'bg-indigo-50 text-indigo-700'}`}>
          {isActive ? <Clock3 size={18} aria-hidden="true" /> : <CheckCircle2 size={18} aria-hidden="true" />}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold text-slate-900">{attempt.testTitle}</h2>
          <p className="mt-1 text-xs text-slate-500">{subjectName} · Started {formatDate(attempt.startedAt)}</p>
          <p className="mt-1 text-xs text-slate-500">{attempt.status === 'in_progress' ? 'In progress' : `${attempt.obtainedMarks}/${attempt.totalMarks} marks · ${attempt.correctCount} correct`}</p>
        </div>
      </div>
      <Link to={`/practice/attempts/${attempt.id}`} className="focus-ring inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-indigo-700 hover:bg-indigo-50">
        {isActive ? 'Resume test' : 'Review result'}
      </Link>
    </article>
  );
}

export function PracticePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<PracticeTab>('questions');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectDetails, setSubjectDetails] = useState<SubjectDetails | null>(null);
  const [subjectId, setSubjectId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [type, setType] = useState<QuestionType | ''>('');
  const [difficulty, setDifficulty] = useState<QuestionDifficulty | ''>('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [questionTotal, setQuestionTotal] = useState(0);
  const [tests, setTests] = useState<PracticeMockTest[]>([]);
  const [attempts, setAttempts] = useState<AttemptListItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
  const [loading, setLoading] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [error, setError] = useState('');
  const [revealingId, setRevealingId] = useState('');
  const [startingId, setStartingId] = useState('');

  const subjectNames = useMemo(() => new Map(subjects.map((subject) => [subject.id, `${subject.code} · ${subject.name}`])), [subjects]);
  const subjectName = (id: string, fallback: string | undefined = undefined) => subjectNames.get(id) ?? fallback ?? 'Subject';

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    async function loadWorkspace() {
      setLoading(true);
      setError('');
      try {
        const [subjectResult, testResult, attemptResult] = await Promise.all([
          subjectsApi.list({ limit: 100 }),
          practiceApi.listMockTests({ limit: 100 }),
          practiceApi.listAttempts({ limit: 20 })
        ]);
        if (!active) return;
        setSubjects(subjectResult.items);
        setTests(testResult.items);
        setAttempts(attemptResult.items);
      } catch (loadError) {
        if (active) setError(getApiErrorMessage(loadError, 'Unable to load your practice workspace.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadWorkspace();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!subjectId) {
      setSubjectDetails(null);
      setUnitId('');
      setTopicId('');
      return () => { active = false; };
    }
    subjectsApi.get(subjectId)
      .then((details) => { if (active) setSubjectDetails(details); })
      .catch(() => { if (active) setSubjectDetails(null); });
    return () => { active = false; };
  }, [subjectId]);

  const loadQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    setError('');
    try {
      const result = await practiceApi.listQuestions({
        page,
        limit: 12,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(subjectId ? { subjectId } : {}),
        ...(unitId ? { unitId } : {}),
        ...(topicId ? { topicId } : {}),
        ...(type ? { type } : {}),
        ...(difficulty ? { difficulty } : {})
      });
      setQuestions(result.items);
      setQuestionTotal(result.pagination.total);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load the question bank.'));
      setQuestions([]);
      setQuestionTotal(0);
    } finally {
      setLoadingQuestions(false);
    }
  }, [page, debouncedSearch, subjectId, unitId, topicId, type, difficulty]);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  async function revealAnswer(questionId: string) {
    setRevealingId(questionId);
    setError('');
    try {
      const answer = await practiceApi.answer(questionId);
      setAnswers((current) => ({ ...current, [questionId]: answer }));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to reveal this answer.'));
    } finally {
      setRevealingId('');
    }
  }

  async function startTest(testId: string) {
    setStartingId(testId);
    setError('');
    try {
      const attempt = await practiceApi.startAttempt(testId);
      navigate(`/practice/attempts/${attempt.attempt.id}`);
    } catch (startError) {
      setError(getApiErrorMessage(startError, 'Unable to start this mock test.'));
    } finally {
      setStartingId('');
    }
  }

  const questionPages = Math.max(1, Math.ceil(questionTotal / 12));
  const visibleTabs: Array<{ id: PracticeTab; label: string; icon: typeof BookOpen }> = [
    { id: 'questions', label: 'Question bank', icon: BookOpen },
    { id: 'tests', label: 'Mock tests', icon: ClipboardCheck },
    { id: 'history', label: 'My attempts', icon: CheckCircle2 }
  ];

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600"><Sparkles size={14} aria-hidden="true" /> Practice workspace</p>
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900 sm:text-[2.15rem]">Practice &amp; mock tests</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">Explore your semester question bank, check worked answers, and take server-timed MCQ mocks.</p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-xs font-medium leading-5 text-indigo-800">
          <ShieldCheckIcon /> Answers stay hidden during timed tests.
        </div>
      </header>

      {error && <InlineAlert message={error} />}

      <div className="flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-card" role="tablist" aria-label="Practice sections">
        {visibleTabs.map((item) => <TabButton key={item.id} active={tab === item.id} onClick={() => setTab(item.id)} icon={item.icon}>{item.label}</TabButton>)}
      </div>

      {tab === 'questions' && (
        <div className="space-y-5">
          <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-2 xl:grid-cols-[minmax(210px,1fr)_190px_170px_170px_170px]">
            <label className="relative sm:col-span-2 xl:col-span-1">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input className="focus-ring min-h-11 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-indigo-400" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search questions" aria-label="Search the question bank" />
            </label>
            <select aria-label="Filter questions by subject" className="focus-ring min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400" value={subjectId} onChange={(event) => { setSubjectId(event.target.value); setUnitId(''); setTopicId(''); setPage(1); }}>
              <option value="">All subjects</option>
              {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}
            </select>
            <select aria-label="Filter questions by unit" className="focus-ring min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 disabled:bg-slate-50" disabled={!subjectId} value={unitId} onChange={(event) => { setUnitId(event.target.value); setTopicId(''); setPage(1); }}>
              <option value="">All units</option>
              {subjectDetails?.units.map((unit) => <option key={unit.id} value={unit.id}>Unit {unit.unitNumber} · {unit.name}</option>)}
            </select>
            <select aria-label="Filter questions by topic" className="focus-ring min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 disabled:bg-slate-50" disabled={!unitId} value={topicId} onChange={(event) => { setTopicId(event.target.value); setPage(1); }}>
              <option value="">All topics</option>
              {subjectDetails?.units.find((unit) => unit.id === unitId)?.topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}</option>)}
            </select>
            <select aria-label="Filter questions by type" className="focus-ring min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400" value={type} onChange={(event) => { setType(event.target.value as QuestionType | ''); setPage(1); }}>
              <option value="">All types</option>
              {Object.entries(questionTypeLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <select aria-label="Filter questions by difficulty" className="focus-ring min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 sm:col-span-2 xl:col-span-1" value={difficulty} onChange={(event) => { setDifficulty(event.target.value as QuestionDifficulty | ''); setPage(1); }}>
              <option value="">All difficulty levels</option>
              {Object.entries(difficultyLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </section>

          {loadingQuestions ? (
            <div className="grid gap-4 lg:grid-cols-2">{[0, 1, 2, 3].map((item) => <div key={item} className="h-60 animate-pulse rounded-3xl bg-white" />)}</div>
          ) : questions.length === 0 ? (
            <EmptyState title="No questions found" description="Try another search or filter, or check back after an administrator adds questions." />
          ) : (
            <section className="grid gap-4 xl:grid-cols-2" aria-label="Question bank results">
              {questions.map((question) => (
                <QuestionCard
                  key={question.id}
                  question={question}
                  subjectName={subjectName(question.subjectId)}
                  answer={answers[question.id]}
                  isRevealing={revealingId === question.id}
                  onReveal={() => void revealAnswer(question.id)}
                />
              ))}
            </section>
          )}

          {questionTotal > 0 && (
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span className="text-slate-500">{questionTotal} question{questionTotal === 1 ? '' : 's'} · Page {page} of {questionPages}</span>
              <div className="flex gap-2">
                <Button variant="secondary" className="min-h-10 px-3" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="Previous question page"><ChevronLeft size={16} aria-hidden="true" /> Previous</Button>
                <Button variant="secondary" className="min-h-10 px-3" disabled={page >= questionPages} onClick={() => setPage((current) => Math.min(questionPages, current + 1))} aria-label="Next question page">Next <ChevronRight size={16} aria-hidden="true" /></Button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'tests' && (
        loading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-72 animate-pulse rounded-3xl bg-white" />)}</div> : tests.length === 0 ? (
          <EmptyState title="No published mock tests yet" description="Published tests for your semester will show here when they are ready." />
        ) : (
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Published mock tests">
            {tests.map((test) => <TestCard key={test.id} test={test} subjectName={subjectName(test.subjectId, test.subject?.name)} isStarting={startingId === test.id} onStart={() => void startTest(test.id)} />)}
          </section>
        )
      )}

      {tab === 'history' && (
        loading ? <div className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl bg-white" />)}</div> : attempts.length === 0 ? (
          <EmptyState title="Your attempts will appear here" description="Start a published mock test to build your personal practice history." />
        ) : (
          <section className="space-y-3" aria-label="Saved test attempts">
            {attempts.map((attempt) => <HistoryCard key={attempt.id} attempt={attempt} subjectName={subjectName(attempt.subjectId)} />)}
          </section>
        )
      )}

      {!loading && subjects.length === 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <FileQuestion size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>Your semester subjects are not set up yet. The practice list will populate after an administrator adds the academic content.</p>
        </div>
      )}
      <p className="sr-only" aria-live="polite">{loading ? 'Loading practice workspace' : `Signed in as ${user?.fullName ?? 'student'}`}</p>
    </div>
  );
}

function ShieldCheckIcon() {
  return <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-indigo-700"><CheckCircle2 size={16} aria-hidden="true" /></span>;
}
