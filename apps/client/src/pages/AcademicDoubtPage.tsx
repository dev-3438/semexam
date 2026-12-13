import { Bot, BookOpen, FileText, LoaderCircle, MessageSquareText, RotateCcw, Send, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { EmptyState } from '../components/academic/EmptyState';
import { useAuth } from '../features/auth/AuthContext';
import { aiApi, subjectsApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import type { Subject, SubjectDetails } from '../types/academic';
import type { TutorHistoryMessage, TutorSource } from '../types/ai';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: TutorSource[];
  context?: 'notes' | 'general';
  contextNotice?: string | null;
  failed?: boolean;
}

function createMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isAssistant = message.role === 'assistant';
  return (
    <article className={`flex gap-3 ${isAssistant ? '' : 'flex-row-reverse'}`}>
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${isAssistant ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-700'}`} aria-hidden="true">
        {isAssistant ? <Bot size={18} /> : <UserRound size={17} />}
      </span>
      <div className={`min-w-0 max-w-[min(100%,760px)] flex-1 ${isAssistant ? '' : 'text-right'}`}>
        <p className={`mb-1 text-[11px] font-bold uppercase tracking-wide ${isAssistant ? 'text-indigo-700' : 'text-slate-500'}`}>{isAssistant ? 'Semester.ai tutor' : 'You'}</p>
        <div className={`inline-block max-w-full rounded-2xl px-4 py-3 text-left text-sm leading-6 ${isAssistant ? 'rounded-tl-md border border-slate-200 bg-white text-slate-700 shadow-sm' : 'rounded-tr-md bg-indigo-600 text-white'}`}>
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
          {message.failed && <p className="mt-2 border-t border-red-200/70 pt-2 text-xs font-medium text-red-700">This question did not reach the AI service. Retry it or send another question.</p>}
        </div>
        {isAssistant && message.contextNotice && <p className="mt-2 text-xs leading-5 text-amber-800">{message.contextNotice}</p>}
        {isAssistant && message.sources && message.sources.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2" aria-label="Course note sources">
            {message.sources.map((source, index) => (
              <span key={source.id} className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-indigo-100 bg-indigo-50/70 px-2.5 py-1.5 text-left text-[11px] font-medium text-indigo-800" title={`${source.subjectCode} · ${source.subjectName}${source.unitName ? ` · ${source.unitName}` : ''}`}>
                <FileText size={13} className="shrink-0" aria-hidden="true" />
                <span className="truncate">[{index + 1}] {source.title}</span>
              </span>
            ))}
          </div>
        )}
        {isAssistant && message.context === 'notes' && <p className="mt-1 text-[10px] text-slate-400">Grounded with the course PDF(s) above.</p>}
      </div>
    </article>
  );
}

export function AcademicDoubtPage() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [subjectDetails, setSubjectDetails] = useState<SubjectDetails | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [failedMessageId, setFailedMessageId] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const currentSubject = useMemo(() => subjects.find((subject) => subject.id === subjectId) ?? null, [subjects, subjectId]);
  const availableUnits = subjectDetails?.units ?? [];
  const failedMessage = messages.find((message) => message.id === failedMessageId && message.failed);

  useEffect(() => {
    let active = true;
    async function loadSubjects() {
      setLoadingSubjects(true);
      try {
        const response = await subjectsApi.list({ limit: 100 });
        if (active) {
          setSubjects(response.items);
          setSubjectId((current) => current || response.items[0]?.id || '');
        }
      } catch (loadError) {
        if (active) setError(getApiErrorMessage(loadError, 'Unable to load your semester subjects.'));
      } finally {
        if (active) setLoadingSubjects(false);
      }
    }
    void loadSubjects();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setSubjectDetails(null);
    if (!subjectId) {
      setLoadingDetails(false);
      return () => { active = false; };
    }
    setLoadingDetails(true);
    subjectsApi.get(subjectId)
      .then((details) => { if (active) setSubjectDetails(details); })
      .catch(() => { if (active) setSubjectDetails(null); })
      .finally(() => { if (active) setLoadingDetails(false); });
    return () => { active = false; };
  }, [subjectId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  function clearConversation() {
    setMessages([]);
    setError('');
    setFailedMessageId('');
    setDraft('');
  }

  function changeSubject(nextSubjectId: string) {
    if (nextSubjectId === subjectId) return;
    if (messages.length > 0 && !window.confirm('Changing the subject starts a new conversation. Clear this chat?')) return;
    clearConversation();
    setSubjectId(nextSubjectId);
    setUnitId('');
  }

  function changeUnit(nextUnitId: string) {
    if (nextUnitId === unitId) return;
    if (messages.length > 0 && !window.confirm('Changing the unit starts a new conversation. Clear this chat?')) return;
    clearConversation();
    setUnitId(nextUnitId);
  }

  async function sendQuestion(questionText: string, retryId?: string) {
    const trimmedQuestion = questionText.trim();
    if (!trimmedQuestion || !subjectId || sending) return;

    const currentMessageId = retryId ?? createMessageId();
    const history: TutorHistoryMessage[] = messages
      .filter((message) => !message.failed)
      .slice(-8)
      .map((message) => ({ role: message.role, content: message.content }));

    setError('');
    setFailedMessageId('');
    if (retryId) {
      setMessages((current) => current.map((message) => message.id === retryId ? { ...message, failed: false } : message));
    } else {
      setMessages((current) => [...current, { id: currentMessageId, role: 'user', content: trimmedQuestion }]);
      setDraft('');
    }
    setSending(true);

    try {
      const result = await aiApi.ask({
        subjectId,
        ...(unitId ? { unitId } : {}),
        question: trimmedQuestion,
        history
      });
      setMessages((current) => [...current, {
        id: createMessageId(),
        role: 'assistant',
        content: result.answer,
        sources: result.sources,
        context: result.context,
        contextNotice: result.contextNotice
      }]);
    } catch (sendError) {
      const message = getApiErrorMessage(sendError, 'The AI tutor could not answer this question right now.');
      setMessages((current) => current.map((entry) => entry.id === currentMessageId ? { ...entry, failed: true } : entry));
      setFailedMessageId(currentMessageId);
      setError(message);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendQuestion(draft);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void sendQuestion(draft);
    }
  }

  const canAsk = Boolean(subjectId) && draft.trim().length >= 4 && !sending;

  return (
    <div className="mx-auto max-w-[1100px] space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600"><Sparkles size={14} aria-hidden="true" /> AI study assistant</p>
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900 sm:text-[2.15rem]">Ask an academic doubt</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">Gemini can explain a concept using the course PDFs for your selected subject and unit when relevant notes are available.</p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50 px-3.5 py-2.5 text-xs font-medium text-indigo-800"><ShieldCheck size={16} aria-hidden="true" /> Your semester and notes are access-scoped</div>
      </header>
      <aside className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-600">
        Your question, recent chat context, and selected course PDFs are sent to Google Gemini under the configured account’s data-use terms. Semester.ai does not save this conversation. Check your institution’s approved plan before sharing course material, and never include personal or confidential information.
      </aside>

      <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-[minmax(0,1fr)_minmax(220px,0.7fr)_auto] sm:items-end">
        <label className="text-xs font-semibold text-slate-600">Subject
          <select value={subjectId} onChange={(event) => changeSubject(event.target.value)} disabled={loadingSubjects || sending || subjects.length === 0} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400 disabled:bg-slate-50">
            {loadingSubjects && <option value="">Loading subjects…</option>}
            {!loadingSubjects && subjects.length === 0 && <option value="">No semester subjects</option>}
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600">Unit <span className="font-normal text-slate-400">(optional)</span>
          <select value={unitId} onChange={(event) => changeUnit(event.target.value)} disabled={!subjectId || loadingDetails || sending} className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400 disabled:bg-slate-50">
            <option value="">All units / general subject help</option>
            {availableUnits.map((unit) => <option key={unit.id} value={unit.id}>Unit {unit.unitNumber} · {unit.name}</option>)}
          </select>
        </label>
        <Button type="button" variant="secondary" onClick={clearConversation} disabled={messages.length === 0 || sending} leadingIcon={<RotateCcw size={15} aria-hidden="true" />} className="w-full sm:w-auto">New chat</Button>
      </section>

      {error && (
        <div className="space-y-2">
          <InlineAlert message={error} />
          {failedMessage && <Button variant="secondary" onClick={() => void sendQuestion(failedMessage.content, failedMessage.id)} isLoading={sending} leadingIcon={<RotateCcw size={14} aria-hidden="true" />}>Retry last question</Button>}
        </div>
      )}

      {subjects.length === 0 && !loadingSubjects ? (
        <div>
          <EmptyState title="No semester subjects yet" description="An administrator needs to set up your subjects before the AI assistant can retrieve relevant course materials." />
          <div className="mt-3 text-center"><Link to="/subjects" className="focus-ring inline-flex min-h-10 items-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700">Open my subjects</Link></div>
        </div>
      ) : (
        <section className="flex min-h-[430px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-card" aria-label="Academic tutor conversation">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700"><MessageSquareText size={17} aria-hidden="true" /></span>
              <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-900">{currentSubject ? `${currentSubject.code} · ${currentSubject.name}` : 'Course conversation'}</p><p className="mt-0.5 truncate text-xs text-slate-500">{unitId ? availableUnits.find((unit) => unit.id === unitId)?.name : 'Conversation stays in this browser session'}</p></div>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 sm:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Student-only</span>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6" aria-live="polite" aria-relevant="additions text">
            {messages.length === 0 ? (
              <div className="mx-auto flex max-w-xl flex-col items-center py-10 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-100 text-indigo-700"><Bot size={27} aria-hidden="true" /></span>
                <h2 className="mt-4 text-base font-bold text-slate-900">What are you working on?</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">Choose a subject, optionally narrow to a unit, then ask for an explanation, worked example, or help understanding a previous-year question.</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-slate-500"><span className="rounded-full border border-slate-200 bg-white px-3 py-1.5">Explain a derivation</span><span className="rounded-full border border-slate-200 bg-white px-3 py-1.5">Compare two concepts</span><span className="rounded-full border border-slate-200 bg-white px-3 py-1.5">Walk through an example</span></div>
              </div>
            ) : (
              messages.map((message) => <MessageBubble key={message.id} message={message} />)
            )}
            {sending && <div className="flex items-center gap-3 text-sm text-slate-500"><span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-100 text-indigo-700"><Bot size={18} aria-hidden="true" /></span><span className="inline-flex items-center gap-2 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3"><LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> Checking your course context and preparing an explanation…</span></div>}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-slate-200 bg-white p-3 sm:p-4">
            <label className="sr-only" htmlFor="academic-doubt-input">Ask an academic question</label>
            <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-50">
              <textarea
                id="academic-doubt-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={2000}
                rows={2}
                disabled={!subjectId || sending}
                placeholder="Ask your question… (Enter to send · Shift+Enter for a new line)"
                className="max-h-40 min-h-[56px] flex-1 resize-y bg-transparent px-2 py-2 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
              />
              <Button type="submit" className="mb-0.5 min-h-10 shrink-0 px-3 sm:px-4" disabled={!canAsk} isLoading={sending} leadingIcon={<Send size={15} aria-hidden="true" />}>
                <span className="hidden sm:inline">Ask Gemini</span><span className="sm:hidden">Send</span>
              </Button>
            </div>
            <div className="mt-2 flex flex-col justify-between gap-1 px-1 text-[10px] text-slate-400 sm:flex-row sm:items-center">
              <span><BookOpen size={11} className="mr-1 inline" aria-hidden="true" />If notes are attached, they are selected only from this subject and unit.</span>
              <span>{draft.length}/2000 · AI answers can be wrong; verify important work.</span>
            </div>
          </form>
        </section>
      )}
      <p className="sr-only" aria-live="polite">{sending ? 'Gemini is preparing an answer' : `Signed in as ${user?.fullName ?? 'student'}`}</p>
    </div>
  );
}
