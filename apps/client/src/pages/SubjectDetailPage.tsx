import { ArrowLeft, BookOpenText, CheckCircle2, ChevronDown, ChevronUp, Layers3 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProgressBar } from '../components/academic/ProgressBar';
import { TopicStatusSelect } from '../components/academic/TopicStatusSelect';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { subjectsApi, progressApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import type { SubjectDetails, TopicProgressStatus } from '../types/academic';

export function SubjectDetailPage() {
  const { subjectId = '' } = useParams();
  const [details, setDetails] = useState<SubjectDetails | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [savingTopicId, setSavingTopicId] = useState<string | null>(null);
  const [collapsedUnits, setCollapsedUnits] = useState<Set<string>>(new Set());

  const loadDetails = useCallback(async (showLoading = true) => {
    if (!subjectId) return;
    if (showLoading) setIsLoading(true);
    setError('');
    try {
      setDetails(await subjectsApi.get(subjectId));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load this subject.'));
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, [subjectId]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  async function updateProgress(topicId: string, status: TopicProgressStatus) {
    setSavingTopicId(topicId);
    setError('');
    try {
      await progressApi.updateTopic(topicId, status);
      await loadDetails(false);
    } catch (updateError) {
      setError(getApiErrorMessage(updateError, 'Could not save this topic status.'));
    } finally {
      setSavingTopicId(null);
    }
  }

  function toggleUnit(unitId: string) {
    setCollapsedUnits((current) => {
      const next = new Set(current);
      if (next.has(unitId)) next.delete(unitId);
      else next.add(unitId);
      return next;
    });
  }

  if (isLoading) {
    return <div className="space-y-5"><div className="h-40 animate-pulse rounded-3xl bg-white" /><div className="h-72 animate-pulse rounded-3xl bg-white" /></div>;
  }

  if (error && !details) {
    return <div className="mx-auto max-w-3xl space-y-4"><InlineAlert message={error} /><Button variant="secondary" onClick={() => void loadDetails()}>Try again</Button></div>;
  }
  if (!details) return null;

  const { subject, units, summary } = details;
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link to="/subjects" className="focus-ring inline-flex items-center gap-1.5 rounded text-sm font-medium text-slate-500 hover:text-indigo-700">
          <ArrowLeft size={15} aria-hidden="true" /> My subjects
        </Link>
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-7">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-indigo-50 p-2.5 text-indigo-700"><BookOpenText size={20} aria-hidden="true" /></span>
              <span className="rounded-md bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">{subject.code}</span>
              <span className="rounded-md border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-500">Semester {subject.semester}</span>
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-[-0.04em] text-slate-900 sm:text-3xl">{subject.name}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{subject.description || 'Use the syllabus below to track each topic as you prepare.'}</p>
          </div>
          {summary && (
            <div className="min-w-[210px] rounded-2xl bg-indigo-50/70 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Subject completion</span><span className="text-indigo-700">{summary.completionPercentage}%</span>
              </div>
              <div className="mt-3"><ProgressBar value={summary.completionPercentage} /></div>
              <p className="mt-2.5 text-xs text-slate-500">{summary.completedTopics}/{summary.totalTopics} topics completed</p>
            </div>
          )}
        </div>
      </section>

      {error && <InlineAlert message={error} />}

      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Units and topics</h2>
          <p className="mt-1 text-sm text-slate-500">Update a topic’s status as you study.</p>
        </div>
        <span className="hidden items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-medium text-slate-500 sm:inline-flex">
          <Layers3 size={14} aria-hidden="true" /> {units.length} units
        </span>
      </div>

      {units.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No units have been added to this subject yet.</p>
          <p className="mt-1 text-sm text-slate-500">Check back after your administrator adds the syllabus.</p>
        </div>
      ) : (
        <section className="space-y-4" aria-label="Syllabus units">
          {units.map((unit) => {
            const collapsed = collapsedUnits.has(unit.id);
            return (
              <article key={unit.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
                <button type="button" className="focus-ring flex w-full items-center gap-4 p-5 text-left sm:p-6" onClick={() => toggleUnit(unit.id)} aria-expanded={!collapsed}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-100 text-sm font-bold text-slate-700">{unit.unitNumber.toString().padStart(2, '0')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-slate-900">{unit.name}</span>
                    <span className="mt-1 block text-xs text-slate-500">{unit.completedTopics}/{unit.totalTopics} completed · {unit.inProgressTopics} in progress</span>
                  </span>
                  <span className="hidden w-28 shrink-0 sm:block"><ProgressBar value={unit.completionPercentage} compact /></span>
                  <span className="w-10 shrink-0 text-right text-xs font-bold text-slate-600">{unit.completionPercentage}%</span>
                  {collapsed ? <ChevronDown size={18} className="shrink-0 text-slate-400" aria-hidden="true" /> : <ChevronUp size={18} className="shrink-0 text-slate-400" aria-hidden="true" />}
                </button>

                {!collapsed && (
                  <div className="border-t border-slate-100 px-5 py-2 sm:px-6">
                    {unit.description && <p className="py-3 text-sm leading-6 text-slate-500">{unit.description}</p>}
                    {unit.topics.length === 0 ? (
                      <p className="py-4 text-sm text-slate-400">No topics have been added to this unit yet.</p>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {unit.topics.map((topic) => (
                          <li key={topic.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 items-start gap-2.5">
                              {topic.status === 'completed' ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" /> : <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" aria-hidden="true" />}
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-800">{topic.title}</p>
                                {topic.description && <p className="mt-1 text-xs leading-5 text-slate-500">{topic.description}</p>}
                              </div>
                            </div>
                            <TopicStatusSelect
                              value={topic.status ?? 'not_started'}
                              onChange={(status) => void updateProgress(topic.id, status)}
                              disabled={savingTopicId === topic.id}
                              topicTitle={topic.title}
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
