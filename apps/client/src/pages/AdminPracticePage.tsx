import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, ClipboardCheck, FileQuestion, Pencil, Plus, RefreshCw, Search, Sparkles, Timer, Trash2, UploadCloud } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { EmptyState } from '../components/academic/EmptyState';
import { practiceApi, subjectsApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import type { Subject, SubjectDetails } from '../types/academic';
import type { MockTestInput, PracticeMockTest, PracticeQuestion, QuestionDifficulty, QuestionInput, QuestionType } from '../types/practice';

type AdminPracticeTab = 'questions' | 'tests';

interface QuestionFormState {
  subjectId: string;
  unitId: string;
  topicId: string;
  statement: string;
  type: QuestionType;
  correctOptionIndex: string;
  correctAnswer: string;
  explanation: string;
  marks: string;
  difficulty: QuestionDifficulty;
}

interface TestFormState {
  subjectId: string;
  title: string;
  description: string;
  instructions: string;
  durationMinutes: string;
  isPublished: boolean;
}

const emptyQuestionForm: QuestionFormState = {
  subjectId: '', unitId: '', topicId: '', statement: '', type: 'mcq', correctOptionIndex: '0',
  correctAnswer: '', explanation: '', marks: '1', difficulty: 'medium'
};

const emptyTestForm: TestFormState = {
  subjectId: '', title: '', description: '',
  instructions: 'Choose one answer for each question. You may review your answers before submission.',
  durationMinutes: '30', isPublished: false
};

const questionTypes: Array<{ value: QuestionType; label: string }> = [
  { value: 'mcq', label: 'Multiple choice' },
  { value: 'short_answer', label: 'Short answer' },
  { value: 'long_answer', label: 'Long answer' },
  { value: 'numerical', label: 'Numerical' }
];

function questionTypeName(type: QuestionType) {
  return questionTypes.find((item) => item.value === type)?.label ?? type;
}

function QuestionEditor({
  subjects,
  details,
  form,
  setForm,
  optionsText,
  setOptionsText,
  editing,
  saving,
  onCancel,
  onSubmit
}: {
  subjects: Subject[];
  details: SubjectDetails | null;
  form: QuestionFormState;
  setForm: (next: QuestionFormState) => void;
  optionsText: string;
  setOptionsText: (value: string) => void;
  editing: boolean;
  saving: boolean;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const units = details?.units ?? [];
  const topics = units.find((unit) => unit.id === form.unitId)?.topics ?? [];
  return (
    <form onSubmit={onSubmit} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-700"><FileQuestion size={19} aria-hidden="true" /></span>
        <div><h2 className="text-base font-bold text-slate-900">{editing ? 'Edit question' : 'Add to question bank'}</h2><p className="mt-1 text-sm text-slate-500">Questions are tied to a subject, unit and topic. Correct answers remain server-side for students.</p></div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <label className="text-xs font-semibold text-slate-600">Subject
          <select required value={form.subjectId} onChange={(event) => setForm({ ...form, subjectId: event.target.value, unitId: '', topicId: '' })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400">
            <option value="">Select subject</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">Unit
          <select required value={form.unitId} onChange={(event) => setForm({ ...form, unitId: event.target.value, topicId: '' })} disabled={!form.subjectId} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400 disabled:bg-slate-50">
            <option value="">Select unit</option>
            {units.map((unit) => <option key={unit.id} value={unit.id}>Unit {unit.unitNumber} · {unit.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">Topic
          <select required value={form.topicId} onChange={(event) => setForm({ ...form, topicId: event.target.value })} disabled={!form.unitId} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400 disabled:bg-slate-50">
            <option value="">Select topic</option>
            {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600 sm:col-span-2 xl:col-span-3">Question
          <textarea required minLength={5} maxLength={5000} rows={3} value={form.statement} onChange={(event) => setForm({ ...form, statement: event.target.value })} className="focus-ring mt-1.5 block w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-normal leading-6 outline-none focus:border-indigo-400" placeholder="Write a clear question statement." />
        </label>
        <label className="text-xs font-semibold text-slate-600">Question type
          <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as QuestionType })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400">
            {questionTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">Marks
          <input required type="number" min="0.5" max="100" step="0.5" value={form.marks} onChange={(event) => setForm({ ...form, marks: event.target.value })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-normal outline-none focus:border-indigo-400" />
        </label>
        <label className="text-xs font-semibold text-slate-600">Difficulty
          <select value={form.difficulty} onChange={(event) => setForm({ ...form, difficulty: event.target.value as QuestionDifficulty })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400">
            <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
          </select>
        </label>
        {form.type === 'mcq' ? (
          <>
            <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Answer choices <span className="font-normal text-slate-400">(one per line; 2–6 choices)</span>
              <textarea required rows={4} value={optionsText} onChange={(event) => setOptionsText(event.target.value)} className="focus-ring mt-1.5 block w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-normal outline-none focus:border-indigo-400" placeholder={'Choice A\nChoice B\nChoice C'} />
            </label>
            <label className="text-xs font-semibold text-slate-600">Correct choice
              <select value={form.correctOptionIndex} onChange={(event) => setForm({ ...form, correctOptionIndex: event.target.value })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400">
                {optionsText.split('\n').filter((line) => line.trim()).map((option, index) => <option key={`${index}-${option}`} value={index}>{String.fromCharCode(65 + index)} · {option.trim().slice(0, 50)}</option>)}
              </select>
            </label>
          </>
        ) : (
          <label className="text-xs font-semibold text-slate-600 sm:col-span-2 xl:col-span-3">Model answer
            <textarea required minLength={1} maxLength={3000} rows={3} value={form.correctAnswer} onChange={(event) => setForm({ ...form, correctAnswer: event.target.value })} className="focus-ring mt-1.5 block w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-normal outline-none focus:border-indigo-400" placeholder="Provide the model answer." />
          </label>
        )}
        <label className="text-xs font-semibold text-slate-600 sm:col-span-2 xl:col-span-3">Explanation <span className="font-normal text-slate-400">(optional)</span>
          <textarea maxLength={4000} rows={2} value={form.explanation} onChange={(event) => setForm({ ...form, explanation: event.target.value })} className="focus-ring mt-1.5 block w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-normal outline-none focus:border-indigo-400" placeholder="Explain the reasoning behind the answer." />
        </label>
      </div>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {editing && <Button type="button" variant="secondary" onClick={onCancel}>Cancel edit</Button>}
        <Button type="submit" isLoading={saving} leadingIcon={<Plus size={15} aria-hidden="true" />}>{editing ? 'Save question' : 'Add question'}</Button>
      </div>
    </form>
  );
}

export function AdminPracticePage() {
  const [tab, setTab] = useState<AdminPracticeTab>('questions');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [questionPage, setQuestionPage] = useState(1);
  const [questionSearch, setQuestionSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [questionTotal, setQuestionTotal] = useState(0);
  const [tests, setTests] = useState<PracticeMockTest[]>([]);
  const [questionDetails, setQuestionDetails] = useState<SubjectDetails | null>(null);
  const [candidateQuestions, setCandidateQuestions] = useState<PracticeQuestion[]>([]);
  const [questionForm, setQuestionForm] = useState<QuestionFormState>(emptyQuestionForm);
  const [testForm, setTestForm] = useState<TestFormState>(emptyTestForm);
  const [optionsText, setOptionsText] = useState('Choice A\nChoice B');
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [editingQuestion, setEditingQuestion] = useState<PracticeQuestion | null>(null);
  const [editingTest, setEditingTest] = useState<PracticeMockTest | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [savingTest, setSavingTest] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const subjectLabels = useMemo(() => new Map(subjects.map((subject) => [subject.id, `${subject.code} · ${subject.name}`])), [subjects]);
  const questionPageCount = Math.max(1, Math.ceil(questionTotal / 20));

  const loadMetadata = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [subjectResult, testResult] = await Promise.all([
        subjectsApi.list({ limit: 100 }),
        practiceApi.listMockTests({ limit: 100 })
      ]);
      setSubjects(subjectResult.items);
      setTests(testResult.items);
      setQuestionForm((current) => ({ ...current, subjectId: current.subjectId || subjectResult.items[0]?.id || '' }));
      setTestForm((current) => ({ ...current, subjectId: current.subjectId || subjectResult.items[0]?.id || '' }));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load practice management data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadMetadata(); }, [loadMetadata]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(questionSearch.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [questionSearch]);

  const loadQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    try {
      const result = await practiceApi.listQuestions({ page: questionPage, limit: 20, ...(debouncedSearch ? { search: debouncedSearch } : {}) });
      setQuestions(result.items);
      setQuestionTotal(result.pagination.total);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load the question bank.'));
      setQuestions([]);
      setQuestionTotal(0);
    } finally {
      setLoadingQuestions(false);
    }
  }, [questionPage, debouncedSearch]);

  useEffect(() => { void loadQuestions(); }, [loadQuestions]);

  useEffect(() => {
    let active = true;
    if (!questionForm.subjectId) {
      setQuestionDetails(null);
      return () => { active = false; };
    }
    subjectsApi.get(questionForm.subjectId)
      .then((details) => { if (active) setQuestionDetails(details); })
      .catch(() => { if (active) setQuestionDetails(null); });
    return () => { active = false; };
  }, [questionForm.subjectId]);

  useEffect(() => {
    let active = true;
    if (!testForm.subjectId) {
      setCandidateQuestions([]);
      return () => { active = false; };
    }
    practiceApi.listQuestions({ subjectId: testForm.subjectId, type: 'mcq', limit: 100 })
      .then((result) => { if (active) setCandidateQuestions(result.items); })
      .catch(() => { if (active) setCandidateQuestions([]); });
    return () => { active = false; };
  }, [testForm.subjectId]);

  function beginQuestionEdit(question: PracticeQuestion) {
    setEditingQuestion(question);
    setQuestionForm({
      subjectId: question.subjectId,
      unitId: question.unitId,
      topicId: question.topicId,
      statement: question.statement,
      type: question.type,
      correctOptionIndex: question.correctOptionIndex == null ? '0' : String(question.correctOptionIndex),
      correctAnswer: question.correctAnswer ?? '',
      explanation: question.explanation ?? '',
      marks: String(question.marks),
      difficulty: question.difficulty
    });
    setOptionsText(question.options.join('\n'));
    setNotice('');
    setTab('questions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelQuestionEdit() {
    setEditingQuestion(null);
    setQuestionForm({ ...emptyQuestionForm, subjectId: subjects[0]?.id ?? '' });
    setOptionsText('Choice A\nChoice B');
  }

  async function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSavingQuestion(true);
    try {
      const payload: QuestionInput = {
        subjectId: questionForm.subjectId,
        unitId: questionForm.unitId,
        topicId: questionForm.topicId,
        statement: questionForm.statement,
        type: questionForm.type,
        marks: Number(questionForm.marks),
        difficulty: questionForm.difficulty,
        explanation: questionForm.explanation
      };
      if (questionForm.type === 'mcq') {
        payload.options = optionsText.split('\n').map((option) => option.trim()).filter(Boolean);
        payload.correctOptionIndex = Number(questionForm.correctOptionIndex);
      } else {
        payload.correctAnswer = questionForm.correctAnswer;
      }
      if (editingQuestion) await practiceApi.updateQuestion(editingQuestion.id, payload);
      else await practiceApi.createQuestion(payload);
      setNotice(editingQuestion ? 'Question updated.' : 'Question added to the bank.');
      setEditingQuestion(null);
      setQuestionForm({ ...emptyQuestionForm, subjectId: subjects[0]?.id ?? '' });
      setOptionsText('Choice A\nChoice B');
      setQuestionPage(1);
      await loadQuestions();
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to save this question.'));
    } finally {
      setSavingQuestion(false);
    }
  }

  async function deleteQuestion(question: PracticeQuestion) {
    if (!window.confirm(`Delete “${question.statement.slice(0, 90)}${question.statement.length > 90 ? '…' : ''}”?`)) return;
    setError('');
    setNotice('');
    try {
      await practiceApi.removeQuestion(question.id);
      setNotice('Question deleted.');
      await loadQuestions();
    } catch (removeError) {
      setError(getApiErrorMessage(removeError, 'Unable to delete this question. Questions used by a mock test or saved attempt must be retained.'));
    }
  }

  function beginTestEdit(test: PracticeMockTest) {
    setEditingTest(test);
    setTestForm({
      subjectId: test.subjectId,
      title: test.title,
      description: test.description,
      instructions: test.instructions,
      durationMinutes: String(test.durationMinutes),
      isPublished: test.isPublished
    });
    setSelectedQuestionIds(test.questionIds ?? []);
    setNotice('');
    setTab('tests');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelTestEdit() {
    setEditingTest(null);
    setTestForm({ ...emptyTestForm, subjectId: subjects[0]?.id ?? '' });
    setSelectedQuestionIds([]);
  }

  async function submitTest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (selectedQuestionIds.length === 0) {
      setError('Select at least one MCQ for this mock test.');
      return;
    }
    setSavingTest(true);
    try {
      const metadata: MockTestInput = {
        subjectId: testForm.subjectId,
        title: testForm.title,
        description: testForm.description,
        instructions: testForm.instructions,
        durationMinutes: Number(testForm.durationMinutes),
        questionIds: selectedQuestionIds,
        isPublished: testForm.isPublished
      };
      if (editingTest) {
        await practiceApi.updateMockTest(editingTest.id, metadata);
      } else {
        await practiceApi.createMockTest(metadata);
      }
      setNotice(editingTest ? 'Mock test updated.' : 'Mock test created.');
      setEditingTest(null);
      setTestForm({ ...emptyTestForm, subjectId: subjects[0]?.id ?? '' });
      setSelectedQuestionIds([]);
      await loadMetadata();
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to save this mock test.'));
    } finally {
      setSavingTest(false);
    }
  }

  async function togglePublished(test: PracticeMockTest) {
    setError('');
    setNotice('');
    try {
      await practiceApi.updateMockTest(test.id, { isPublished: !test.isPublished });
      setNotice(test.isPublished ? 'Mock test unpublished.' : 'Mock test published for its semester.');
      await loadMetadata();
    } catch (updateError) {
      setError(getApiErrorMessage(updateError, 'Unable to update publication status.'));
    }
  }

  async function deleteTest(test: PracticeMockTest) {
    if (!window.confirm(`Delete mock test “${test.title}”?`)) return;
    setError('');
    setNotice('');
    try {
      await practiceApi.removeMockTest(test.id);
      setNotice('Mock test deleted.');
      await loadMetadata();
    } catch (removeError) {
      setError(getApiErrorMessage(removeError, 'Tests with saved attempts cannot be deleted. Unpublish them instead.'));
    }
  }

  function toggleQuestionSelection(questionId: string) {
    setSelectedQuestionIds((current) => current.includes(questionId)
      ? current.filter((id) => id !== questionId)
      : [...current, questionId]);
  }

  const selectedMarks = selectedQuestionIds.reduce((sum, questionId) => sum + (candidateQuestions.find((question) => question.id === questionId)?.marks ?? 0), 0);

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600"><Sparkles size={14} aria-hidden="true" /> Academic management</p>
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900 sm:text-[2.15rem]">Question bank &amp; mock tests</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">Create topic-linked questions and publish server-timed MCQ tests for the relevant semester.</p>
        </div>
        <Button variant="secondary" onClick={() => void loadMetadata()} isLoading={loading} leadingIcon={<RefreshCw size={15} aria-hidden="true" />}>Refresh</Button>
      </header>

      {error && <InlineAlert message={error} />}
      {notice && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm font-medium text-emerald-800" role="status">{notice}</p>}

      <div className="flex w-fit gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-card" role="tablist" aria-label="Practice administration sections">
        <button type="button" onClick={() => setTab('questions')} aria-pressed={tab === 'questions'} className={`focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold ${tab === 'questions' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}><BookOpen size={16} aria-hidden="true" /> Questions</button>
        <button type="button" onClick={() => setTab('tests')} aria-pressed={tab === 'tests'} className={`focus-ring inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold ${tab === 'tests' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}><ClipboardCheck size={16} aria-hidden="true" /> Mock tests</button>
      </div>

      {tab === 'questions' && (
        <div className="space-y-5">
          <QuestionEditor
            subjects={subjects}
            details={questionDetails}
            form={questionForm}
            setForm={setQuestionForm}
            optionsText={optionsText}
            setOptionsText={setOptionsText}
            editing={Boolean(editingQuestion)}
            saving={savingQuestion}
            onCancel={cancelQuestionEdit}
            onSubmit={(event) => void submitQuestion(event)}
          />
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:flex sm:items-center sm:justify-between sm:gap-4">
            <label className="relative block flex-1">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input className="focus-ring min-h-11 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-indigo-400" value={questionSearch} onChange={(event) => { setQuestionSearch(event.target.value); setQuestionPage(1); }} placeholder="Search question statements" aria-label="Search question bank for administrators" />
            </label>
            <p className="mt-3 text-xs text-slate-500 sm:mt-0">{questionTotal} question{questionTotal === 1 ? '' : 's'} · Page {questionPage} of {questionPageCount}</p>
          </section>

          {loadingQuestions ? (
            <div className="grid gap-4 xl:grid-cols-2">{[0, 1, 2, 3].map((item) => <div key={item} className="h-52 animate-pulse rounded-3xl bg-white" />)}</div>
          ) : questions.length === 0 ? (
            <EmptyState title="No questions yet" description="Create questions above. Each one needs a subject, unit and topic." />
          ) : (
            <section className="grid gap-4 xl:grid-cols-2" aria-label="Manage question bank">
              {questions.map((question) => {
                const correctOption = question.correctOptionIndex == null ? '' : question.options[question.correctOptionIndex];
                return (
                  <article key={question.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-indigo-700">{questionTypeName(question.type)}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold capitalize text-slate-600">{question.difficulty}</span><span className="text-xs text-slate-400">{question.marks} marks</span></div>
                        <h2 className="mt-3 whitespace-pre-wrap text-sm font-semibold leading-6 text-slate-900">{question.statement}</h2>
                      </div>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-50 text-slate-500"><FileQuestion size={18} aria-hidden="true" /></span>
                    </div>
                    <p className="mt-3 text-xs font-medium text-slate-500">{subjectLabels.get(question.subjectId) ?? 'Subject'} · Topic {question.topicId.slice(-6)}</p>
                    {question.type === 'mcq' ? (
                      <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs leading-5 text-emerald-900"><strong>Correct choice:</strong> {correctOption || '—'}</p>
                    ) : (
                      <p className="mt-3 line-clamp-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs leading-5 text-emerald-900"><strong>Model answer:</strong> {question.correctAnswer || '—'}</p>
                    )}
                    <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
                      <Button variant="secondary" className="min-h-9 px-3 text-xs" onClick={() => beginQuestionEdit(question)} leadingIcon={<Pencil size={14} aria-hidden="true" />}>Edit</Button>
                      <Button variant="ghost" className="min-h-9 px-3 text-xs text-red-600 hover:bg-red-50" onClick={() => void deleteQuestion(question)} leadingIcon={<Trash2 size={14} aria-hidden="true" />}>Delete</Button>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
          {questionTotal > 20 && <div className="flex justify-end gap-2"><Button variant="secondary" className="min-h-9 px-3" disabled={questionPage <= 1} onClick={() => setQuestionPage((current) => Math.max(1, current - 1))}><ChevronLeft size={15} aria-hidden="true" /> Previous</Button><Button variant="secondary" className="min-h-9 px-3" disabled={questionPage >= questionPageCount} onClick={() => setQuestionPage((current) => Math.min(questionPageCount, current + 1))}>Next <ChevronRight size={15} aria-hidden="true" /></Button></div>}
        </div>
      )}

      {tab === 'tests' && (
        <div className="space-y-5">
          <form onSubmit={(event) => void submitTest(event)} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-violet-50 text-violet-700"><ClipboardCheck size={19} aria-hidden="true" /></span>
              <div><h2 className="text-base font-bold text-slate-900">{editingTest ? 'Edit mock test' : 'Create timed MCQ test'}</h2><p className="mt-1 text-sm text-slate-500">Question answers are graded on the server and are never sent during an active attempt.</p></div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <label className="text-xs font-semibold text-slate-600">Subject
                <select required value={testForm.subjectId} disabled={Boolean(editingTest)} onChange={(event) => { setTestForm({ ...testForm, subjectId: event.target.value }); setSelectedQuestionIds([]); }} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400 disabled:bg-slate-50">
                  <option value="">Select subject</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Test title
                <input required minLength={2} maxLength={160} value={testForm.title} onChange={(event) => setTestForm({ ...testForm, title: event.target.value })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-normal outline-none focus:border-indigo-400" placeholder="For example: Unit 1 practice test" />
              </label>
              <label className="text-xs font-semibold text-slate-600">Duration in minutes
                <input required type="number" min="1" max="240" step="1" value={testForm.durationMinutes} onChange={(event) => setTestForm({ ...testForm, durationMinutes: event.target.value })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-normal outline-none focus:border-indigo-400" />
              </label>
              <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Description <span className="font-normal text-slate-400">(optional)</span>
                <input maxLength={2000} value={testForm.description} onChange={(event) => setTestForm({ ...testForm, description: event.target.value })} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-normal outline-none focus:border-indigo-400" placeholder="A short overview for students." />
              </label>
              <label className="text-xs font-semibold text-slate-600 sm:col-span-2 xl:col-span-3">Instructions
                <textarea required minLength={2} maxLength={4000} rows={2} value={testForm.instructions} onChange={(event) => setTestForm({ ...testForm, instructions: event.target.value })} className="focus-ring mt-1.5 block w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-normal outline-none focus:border-indigo-400" />
              </label>
              <label className="flex min-h-11 items-center gap-2 rounded-xl bg-slate-50 px-3.5 text-sm font-semibold text-slate-700 sm:col-span-2 xl:col-span-3">
                <input type="checkbox" checked={testForm.isPublished} onChange={(event) => setTestForm({ ...testForm, isPublished: event.target.checked })} className="focus-ring h-4 w-4 rounded border-slate-300 accent-indigo-600" />
                Publish this test for students in the selected semester
              </label>
            </div>

            <section className="mt-5 rounded-2xl border border-slate-200 p-4" aria-labelledby="select-mcq-heading">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <div><h3 id="select-mcq-heading" className="text-sm font-bold text-slate-900">Choose MCQs</h3><p className="mt-1 text-xs text-slate-500">Only questions for the selected subject are selectable. The selected question set is saved with this test.</p></div>
                <span className="text-xs font-semibold text-indigo-700">{selectedQuestionIds.length} selected · {selectedMarks} marks</span>
              </div>
              {!testForm.subjectId ? (
                <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-500">Choose a subject to load its question bank.</p>
              ) : candidateQuestions.length === 0 ? (
                <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-500">No MCQs are available for this subject yet. Add questions in the Questions tab first.</p>
              ) : (
                <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
                  {candidateQuestions.map((question) => (
                    <label key={question.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${selectedQuestionIds.includes(question.id) ? 'border-indigo-200 bg-indigo-50/60' : 'border-slate-100 hover:bg-slate-50'}`}>
                      <input type="checkbox" checked={selectedQuestionIds.includes(question.id)} onChange={() => toggleQuestionSelection(question.id)} className="focus-ring mt-1 h-4 w-4 rounded border-slate-300 accent-indigo-600" />
                      <span className="min-w-0 flex-1"><span className="line-clamp-2 block text-xs font-medium leading-5 text-slate-800">{question.statement}</span><span className="mt-1 block text-[10px] text-slate-500">{question.marks} marks · {question.difficulty}</span></span>
                    </label>
                  ))}
                </div>
              )}
            </section>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {editingTest && <Button type="button" variant="secondary" onClick={cancelTestEdit}>Cancel edit</Button>}
              <Button type="submit" isLoading={savingTest} leadingIcon={<UploadCloud size={15} aria-hidden="true" />}>{editingTest ? 'Save test details' : 'Create mock test'}</Button>
            </div>
          </form>

          {loading ? <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((item) => <div key={item} className="h-48 animate-pulse rounded-3xl bg-white" />)}</div> : tests.length === 0 ? (
            <EmptyState title="No mock tests created" description="Build a timed test using MCQs from the question bank above." />
          ) : (
            <section className="grid gap-4 md:grid-cols-2" aria-label="Manage mock tests">
              {tests.map((test) => (
                <article key={test.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><h2 className="truncate text-base font-bold text-slate-900">{test.title}</h2><p className="mt-1 truncate text-xs text-slate-500">{subjectLabels.get(test.subjectId) ?? test.subject?.name ?? 'Subject'}</p></div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${test.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{test.isPublished ? 'Published' : 'Draft'}</span>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm leading-5 text-slate-500">{test.description || 'Timed multiple-choice mock test.'}</p>
                  <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500"><span className="inline-flex items-center gap-1"><FileQuestion size={14} aria-hidden="true" />{test.questionCount} questions</span><span className="inline-flex items-center gap-1"><Timer size={14} aria-hidden="true" />{test.durationMinutes} min</span><span>{test.totalMarks} marks</span></div>
                  <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                    <Button type="button" variant="secondary" className="min-h-9 px-3 text-xs" onClick={() => beginTestEdit(test)} leadingIcon={<Pencil size={14} aria-hidden="true" />}>Edit details</Button>
                    <Button type="button" variant="ghost" className="min-h-9 px-3 text-xs" onClick={() => void togglePublished(test)} leadingIcon={<CheckCircle2 size={14} aria-hidden="true" />}>{test.isPublished ? 'Unpublish' : 'Publish'}</Button>
                    <Button type="button" variant="ghost" className="min-h-9 px-3 text-xs text-red-600 hover:bg-red-50" onClick={() => void deleteTest(test)} leadingIcon={<Trash2 size={14} aria-hidden="true" />}>Delete</Button>
                  </div>
                </article>
              ))}
            </section>
          )}
        </div>
      )}

      {!loading && subjects.length === 0 && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Create a subject, unit and topic before adding practice questions or tests. <Link to="/admin/subjects" className="font-semibold underline">Manage subjects</Link></div>}
    </div>
  );
}
