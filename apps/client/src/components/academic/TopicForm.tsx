import { Save, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '../ui/Button';
import type { Topic, TopicInput } from '../../types/academic';

export function TopicForm({
  initial,
  isSaving,
  onSave,
  onCancel
}: {
  initial?: Topic;
  isSaving: boolean;
  onSave: (input: TopicInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSave({ title: title.trim(), description: description.trim() });
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="rounded-2xl border border-slate-200 bg-slate-50 p-4" aria-label={initial ? 'Edit topic' : 'Add topic'}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-slate-900">{initial ? 'Edit topic' : 'Add topic'}</h3>
        <button type="button" onClick={onCancel} className="focus-ring grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white" aria-label="Close topic form"><X size={16} /></button>
      </div>
      <label className="mt-3 block text-xs font-semibold text-slate-600">Topic title
        <input className="focus-ring mt-1.5 block min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400" required minLength={2} maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Limits and continuity" />
      </label>
      <label className="mt-3 block text-xs font-semibold text-slate-600">Description <span className="font-normal text-slate-400">(optional)</span>
        <textarea className="focus-ring mt-1.5 block min-h-20 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-400" maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="A short explanation of this topic." />
      </label>
      <div className="mt-4 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" isLoading={isSaving} leadingIcon={<Save size={14} aria-hidden="true" />}>{initial ? 'Save topic' : 'Add topic'}</Button>
      </div>
    </form>
  );
}
