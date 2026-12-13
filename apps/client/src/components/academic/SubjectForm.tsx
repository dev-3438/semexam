import { Save, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button } from '../ui/Button';
import type { Subject, SubjectInput } from '../../types/academic';

const inputClass = 'focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-400';

export function SubjectForm({
  initial,
  isSaving,
  onSave,
  onCancel
}: {
  initial?: Subject;
  isSaving: boolean;
  onSave: (input: SubjectInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [code, setCode] = useState(initial?.code ?? '');
  const [semester, setSemester] = useState(String(initial?.semester ?? ''));
  const [description, setDescription] = useState(initial?.description ?? '');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSave({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      semester: Number(semester),
      description: description.trim()
    });
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="rounded-3xl border border-indigo-100 bg-indigo-50/50 p-5 sm:p-6" aria-label={initial ? 'Edit subject' : 'Create subject'}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">{initial ? 'Edit subject' : 'Add a subject'}</h2>
          <p className="mt-1 text-sm text-slate-500">Set the subject identity and semester.</p>
        </div>
        <button type="button" onClick={onCancel} className="focus-ring grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-slate-700" aria-label="Close subject form">
          <X size={17} />
        </button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-semibold text-slate-600">Subject name
          <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={120} placeholder="Engineering Mathematics" />
        </label>
        <label className="text-xs font-semibold text-slate-600">Subject code
          <input className={inputClass} value={code} onChange={(event) => setCode(event.target.value)} required minLength={2} maxLength={20} pattern="[A-Za-z0-9][A-Za-z0-9_-]{1,19}" placeholder="MA-101" />
        </label>
        <label className="text-xs font-semibold text-slate-600">Semester
          <select className={inputClass} value={semester} onChange={(event) => setSemester(event.target.value)} required>
            <option value="" disabled>Select semester</option>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((item) => <option key={item} value={item}>Semester {item}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Description <span className="font-normal text-slate-400">(optional)</span>
          <textarea className="focus-ring mt-1.5 block min-h-24 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-indigo-400" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} placeholder="A short outline of the subject." />
        </label>
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" isLoading={isSaving} leadingIcon={<Save size={15} aria-hidden="true" />}>
          {initial ? 'Save changes' : 'Create subject'}
        </Button>
      </div>
    </form>
  );
}
