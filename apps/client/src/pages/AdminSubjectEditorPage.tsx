import { ArrowLeft, BookOpenText, Edit3, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../components/academic/EmptyState';
import { TopicForm } from '../components/academic/TopicForm';
import { UnitForm } from '../components/academic/UnitForm';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { subjectsApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import type { SubjectDetails, Topic, TopicInput, Unit, UnitInput } from '../types/academic';

function UnitSyllabusEditor({
  unit,
  onChanged
}: {
  unit: Unit;
  onChanged: () => Promise<void>;
}) {
  const [isEditingUnit, setIsEditingUnit] = useState(false);
  const [isAddingTopic, setIsAddingTopic] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  async function saveUnit(input: UnitInput) {
    setIsSaving(true);
    setError('');
    try {
      await subjectsApi.updateUnit(unit.id, input);
      setIsEditingUnit(false);
      await onChanged();
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to update this unit.'));
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteUnit() {
    const confirmed = window.confirm(`Delete Unit ${unit.unitNumber} and all its topics and saved progress? This cannot be undone.`);
    if (!confirmed) return;
    setError('');
    try {
      await subjectsApi.removeUnit(unit.id);
      await onChanged();
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError, 'Unable to delete this unit.'));
    }
  }

  async function saveTopic(input: TopicInput, topic?: Topic) {
    setIsSaving(true);
    setError('');
    try {
      if (topic) await subjectsApi.updateTopic(topic.id, input);
      else await subjectsApi.createTopic(unit.id, input);
      setIsAddingTopic(false);
      setEditingTopicId(null);
      await onChanged();
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to save this topic.'));
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteTopic(topic: Topic) {
    const confirmed = window.confirm(`Delete “${topic.title}” and its saved student progress?`);
    if (!confirmed) return;
    setError('');
    try {
      await subjectsApi.removeTopic(topic.id);
      await onChanged();
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError, 'Unable to delete this topic.'));
    }
  }

  return (
    <article className="rounded-3xl border border-slate-200 bg-white shadow-card">
      <header className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-sm font-bold text-indigo-700">{unit.unitNumber.toString().padStart(2, '0')}</span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-bold text-slate-900">{unit.name}</h2>
          <p className="mt-1 text-xs text-slate-500">{unit.topics.length} topic{unit.topics.length === 1 ? '' : 's'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" className="h-9 min-h-9 px-3" onClick={() => { setIsEditingUnit((value) => !value); setIsAddingTopic(false); }} leadingIcon={<Edit3 size={14} aria-hidden="true" />}>Edit unit</Button>
          <Button variant="ghost" className="h-9 min-h-9 w-9 px-0 text-red-600 hover:bg-red-50" onClick={() => void deleteUnit()} aria-label={`Delete ${unit.name}`}><Trash2 size={15} aria-hidden="true" /></Button>
        </div>
      </header>

      <div className="space-y-4 p-5 sm:p-6">
        {error && <InlineAlert message={error} />}
        {isEditingUnit && (
          <UnitForm
            key={`edit-${unit.id}`}
            initial={unit}
            isSaving={isSaving}
            onSave={saveUnit}
            onCancel={() => setIsEditingUnit(false)}
          />
        )}
        {unit.description && <p className="text-sm leading-6 text-slate-500">{unit.description}</p>}

        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-800">Topics</h3>
          <Button variant="secondary" className="h-9 min-h-9 px-3" onClick={() => { setIsAddingTopic((value) => !value); setIsEditingUnit(false); setEditingTopicId(null); }} leadingIcon={<Plus size={14} aria-hidden="true" />}>
            Add topic
          </Button>
        </div>

        {isAddingTopic && <TopicForm isSaving={isSaving} onSave={(input) => saveTopic(input)} onCancel={() => setIsAddingTopic(false)} />}

        {unit.topics.length === 0 && !isAddingTopic ? (
          <p className="rounded-2xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">No topics yet. Add the first topic for this unit.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-100">
            {unit.topics.map((topic) => (
              <li key={topic.id} className="p-4">
                {editingTopicId === topic.id ? (
                  <TopicForm
                    key={`edit-${topic.id}`}
                    initial={topic}
                    isSaving={isSaving}
                    onSave={(input) => saveTopic(input, topic)}
                    onCancel={() => setEditingTopicId(null)}
                  />
                ) : (
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800">{topic.title}</p>
                      {topic.description && <p className="mt-1 text-xs leading-5 text-slate-500">{topic.description}</p>}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button variant="secondary" className="h-8 min-h-8 px-2.5 text-xs" onClick={() => { setEditingTopicId(topic.id); setIsAddingTopic(false); }} leadingIcon={<Edit3 size={13} aria-hidden="true" />}>Edit</Button>
                      <Button variant="ghost" className="h-8 min-h-8 w-8 px-0 text-red-600 hover:bg-red-50" onClick={() => void deleteTopic(topic)} aria-label={`Delete ${topic.title}`}><Trash2 size={14} aria-hidden="true" /></Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export function AdminSubjectEditorPage() {
  const { subjectId = '' } = useParams();
  const [details, setDetails] = useState<SubjectDetails | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingUnit, setIsSavingUnit] = useState(false);
  const [showUnitForm, setShowUnitForm] = useState(false);

  const loadSubject = useCallback(async (showLoading = true) => {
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
    void loadSubject();
  }, [loadSubject]);

  async function createUnit(input: UnitInput) {
    setIsSavingUnit(true);
    setError('');
    try {
      await subjectsApi.createUnit(subjectId, input);
      setShowUnitForm(false);
      await loadSubject(false);
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to create this unit.'));
    } finally {
      setIsSavingUnit(false);
    }
  }

  if (isLoading) {
    return <div className="space-y-5"><div className="h-40 animate-pulse rounded-3xl bg-white" /><div className="h-60 animate-pulse rounded-3xl bg-white" /></div>;
  }

  if (error && !details) {
    return <div className="mx-auto max-w-3xl space-y-4"><InlineAlert message={error} /><Button variant="secondary" onClick={() => void loadSubject()}>Try again</Button></div>;
  }
  if (!details) return null;

  return (
    <div className="space-y-7">
      <div>
        <Link to="/admin/subjects" className="focus-ring inline-flex items-center gap-1.5 rounded text-sm font-medium text-slate-500 hover:text-indigo-700"><ArrowLeft size={15} aria-hidden="true" /> Subjects</Link>
        <header className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600"><BookOpenText size={14} aria-hidden="true" /> Semester {details.subject.semester} · {details.subject.code}</p>
            <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900">{details.subject.name}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{details.subject.description || 'Organize the subject into units and topics for students.'}</p>
          </div>
          <Button onClick={() => setShowUnitForm((value) => !value)} leadingIcon={<Plus size={16} aria-hidden="true" />}>{showUnitForm ? 'Close unit form' : 'Add unit'}</Button>
        </header>
      </div>

      {error && <InlineAlert message={error} />}
      {showUnitForm && <UnitForm isSaving={isSavingUnit} onSave={createUnit} onCancel={() => setShowUnitForm(false)} />}

      {details.units.length === 0 ? (
        <EmptyState title="No units in this subject yet" description="Add a unit, then add its topics. Students will see those topics in their syllabus tracker." />
      ) : (
        <section className="space-y-4" aria-label="Manage subject units and topics">
          {details.units.map((unit) => (
            <UnitSyllabusEditor key={unit.id} unit={unit} onChanged={() => loadSubject(false)} />
          ))}
        </section>
      )}
    </div>
  );
}
