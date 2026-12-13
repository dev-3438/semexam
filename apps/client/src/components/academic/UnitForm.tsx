import { Save, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '../ui/Button';
import type { Unit, UnitInput } from '../../types/academic';

export function UnitForm({
  initial,
  isSaving,
  onSave,
  onCancel
}: {
  initial?: Unit;
  isSaving: boolean;
  onSave: (input: UnitInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [unitNumber, setUnitNumber] = useState(String(initial?.unitNumber ?? ''));
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSave({ unitNumber: Number(unitNumber), name: name.trim(), description: description.trim() });
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4" aria-label={initial ? 'Edit unit' : 'Create unit'}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-slate-900">{initial ? 'Edit unit' : 'Add unit'}</h3>
        <button type="button" onClick={onCancel} className="focus-ring grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white" aria-label="Close unit form"><X size={16} /></button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[130px_1fr]">
        <label className="text-xs font-semibold text-slate-600">Unit number
          <input className="focus-ring mt-1.5 block min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400" type="number" min={1} max={50} step={1} required value={unitNumber} onChange={(event) => setUnitNumber(event.target.value)} placeholder="1" />
        </label>
        <label className="text-xs font-semibold text-slate-600">Unit name
          <input className="focus-ring mt-1.5 block min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400" required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Foundations" />
        </label>
      </div>
      <label className="mt-3 block text-xs font-semibold text-slate-600">Description <span className="font-normal text-slate-400">(optional)</span>
        <textarea className="focus-ring mt-1.5 block min-h-20 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-400" maxLength={1500} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Briefly describe this unit." />
      </label>
      <div className="mt-4 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" isLoading={isSaving} leadingIcon={<Save size={14} aria-hidden="true" />}>{initial ? 'Save unit' : 'Add unit'}</Button>
      </div>
    </form>
  );
}
