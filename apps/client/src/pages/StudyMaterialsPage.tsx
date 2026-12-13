import { BookOpenText, ChevronLeft, ChevronRight, Download, FileText, Eye, FileUp, Search, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { InlineAlert } from '../components/ui/InlineAlert';
import { EmptyState } from '../components/academic/EmptyState';
import { useAuth } from '../features/auth/AuthContext';
import { materialsApi, subjectsApi } from '../lib/api';
import { getApiErrorMessage } from '../lib/errors';
import type { Subject, SubjectDetails } from '../types/academic';
import type { MaterialCategory, MaterialsListResponse, StudyMaterial } from '../types/materials';

const MAX_PDF_BYTES = 15 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatUploadedDate(value: string | null): string {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function categoryLabel(category: MaterialCategory): string {
  return category === 'notes' ? 'Notes' : 'Previous-year paper';
}

function PdfPreview({ material, onClose }: { material: StudyMaterial; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/70 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="pdf-preview-title">
        <header className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600"><FileText size={18} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <h2 id="pdf-preview-title" className="truncate text-sm font-bold text-slate-900">{material.title}</h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">{material.originalFileName}</p>
          </div>
          <a href={material.secureUrl} target="_blank" rel="noreferrer" className="focus-ring hidden min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex">
            <Download size={14} aria-hidden="true" /> Download / open
          </a>
          <button type="button" onClick={onClose} className="focus-ring grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Close PDF preview"><X size={18} /></button>
        </header>
        <div className="min-h-[55vh] flex-1 bg-slate-100">
          <iframe src={material.secureUrl} title={`PDF preview: ${material.title}`} className="h-[72vh] min-h-[55vh] w-full border-0" />
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 sm:hidden">
          <span>{formatFileSize(material.sizeBytes)}</span>
          <a href={material.secureUrl} target="_blank" rel="noreferrer" className="focus-ring inline-flex items-center gap-1.5 rounded font-semibold text-indigo-700">
            <Download size={14} aria-hidden="true" /> Download / open
          </a>
        </div>
      </section>
    </div>
  );
}

export function StudyMaterialsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [result, setResult] = useState<MaterialsListResponse | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [filterSubjectId, setFilterSubjectId] = useState('');
  const [filterUnitId, setFilterUnitId] = useState('');
  const [filterUnits, setFilterUnits] = useState<SubjectDetails['units']>([]);
  const [categoryFilter, setCategoryFilter] = useState<MaterialCategory | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState<StudyMaterial | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploadCategory, setUploadCategory] = useState<MaterialCategory>('notes');
  const [uploadSubjectId, setUploadSubjectId] = useState('');
  const [uploadUnitId, setUploadUnitId] = useState('');
  const [uploadUnits, setUploadUnits] = useState<SubjectDetails['units']>([]);
  const [file, setFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let isActive = true;
    subjectsApi.list({ page: 1, limit: 100 }).then((response) => {
      if (isActive) {
        setSubjects(response.items);
        if (isAdmin && response.items.length > 0) setUploadSubjectId((current) => current || response.items[0].id);
      }
    }).catch((loadError) => {
      if (isActive) setError(getApiErrorMessage(loadError, 'Unable to load the subject list.'));
    });
    return () => { isActive = false; };
  }, [isAdmin]);

  const loadMaterials = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setResult(await materialsApi.list({
        page,
        limit: 12,
        search: search.trim() || undefined,
        subjectId: filterSubjectId || undefined,
        unitId: filterUnitId || undefined,
        category: categoryFilter || undefined
      }));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'Unable to load study materials.'));
    } finally {
      setIsLoading(false);
    }
  }, [page, search, filterSubjectId, filterUnitId, categoryFilter]);

  useEffect(() => {
    void loadMaterials();
  }, [loadMaterials]);

  useEffect(() => {
    let isActive = true;
    setFilterUnitId('');
    if (!filterSubjectId) {
      setFilterUnits([]);
      return () => { isActive = false; };
    }
    subjectsApi.get(filterSubjectId).then((details) => {
      if (isActive) setFilterUnits(details.units);
    }).catch(() => {
      if (isActive) setFilterUnits([]);
    });
    return () => { isActive = false; };
  }, [filterSubjectId]);

  useEffect(() => {
    let isActive = true;
    setUploadUnitId('');
    if (!uploadSubjectId) {
      setUploadUnits([]);
      return () => { isActive = false; };
    }
    subjectsApi.get(uploadSubjectId).then((details) => {
      if (isActive) setUploadUnits(details.units);
    }).catch(() => {
      if (isActive) setUploadUnits([]);
    });
    return () => { isActive = false; };
  }, [uploadSubjectId]);

  function chooseFile(nextFile: File | null) {
    setUploadError('');
    if (!nextFile) {
      setFile(null);
      return;
    }
    if (!nextFile.name.toLowerCase().endsWith('.pdf') || (nextFile.type && nextFile.type !== 'application/pdf')) {
      setFile(null);
      setUploadError('Choose a PDF file.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (nextFile.size > MAX_PDF_BYTES) {
      setFile(null);
      setUploadError('The PDF must be 15 MB or smaller.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setFile(nextFile);
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError('');
    if (!file) {
      setUploadError('Choose a PDF file to upload.');
      return;
    }
    if (!uploadSubjectId) {
      setUploadError('Select a subject for this PDF.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('subjectId', uploadSubjectId);
    if (uploadUnitId) formData.append('unitId', uploadUnitId);
    formData.append('category', uploadCategory);
    formData.append('file', file);

    setUploading(true);
    setUploadPercent(0);
    try {
      await materialsApi.upload(formData, setUploadPercent);
      setTitle('');
      setDescription('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadPercent(100);
      if (page === 1) await loadMaterials();
      else setPage(1);
    } catch (uploadFailure) {
      setUploadError(getApiErrorMessage(uploadFailure, 'PDF upload failed. Check your Cloudinary configuration and try again.'));
    } finally {
      setUploading(false);
    }
  }

  async function removeMaterial(material: StudyMaterial) {
    const confirmed = window.confirm(`Delete “${material.title}” and its Cloudinary PDF? This cannot be undone.`);
    if (!confirmed) return;
    setError('');
    try {
      await materialsApi.remove(material.id);
      if (selectedMaterial?.id === material.id) setSelectedMaterial(null);
      if (result?.items.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadMaterials();
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError, 'Unable to delete this PDF.'));
    }
  }

  const totalPages = Math.max(1, result?.pagination.totalPages ?? 1);

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-indigo-600"><BookOpenText size={14} aria-hidden="true" /> Academic library</p>
          <h1 className="text-3xl font-bold tracking-[-0.045em] text-slate-900 sm:text-[2.15rem]">Notes &amp; PYQs</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">Browse semester PDFs by subject and unit, then preview or download them.</p>
        </div>
      </header>

      {error && <InlineAlert message={error} />}

      {isAdmin && (
        <section className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-card sm:p-6" aria-labelledby="upload-heading">
          <div className="flex items-start gap-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-700"><FileUp size={19} aria-hidden="true" /></span>
            <div>
              <h2 id="upload-heading" className="text-base font-bold text-slate-900">Upload academic PDF</h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">PDF only · maximum size 15 MB. Files are stored in Cloudinary, not MongoDB.</p>
            </div>
          </div>
          <form onSubmit={(event) => void handleUpload(event)} className="mt-5 grid gap-4 lg:grid-cols-2" noValidate>
            {uploadError && <div className="lg:col-span-2"><InlineAlert message={uploadError} /></div>}
            <label className="text-xs font-semibold text-slate-600">Document title
              <input className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-normal outline-none focus:border-indigo-400" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={2} maxLength={160} placeholder="e.g. Unit 1 lecture notes" />
            </label>
            <label className="text-xs font-semibold text-slate-600">Category
              <select className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400" value={uploadCategory} onChange={(event) => setUploadCategory(event.target.value as MaterialCategory)}>
                <option value="notes">Notes</option>
                <option value="pyq">Previous-year question paper</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">Subject
              <select className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400" value={uploadSubjectId} onChange={(event) => setUploadSubjectId(event.target.value)} required>
                <option value="">Select a subject</option>
                {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name} (Sem {subject.semester})</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">Unit <span className="font-normal text-slate-400">(optional)</span>
              <select className="focus-ring mt-1.5 block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal outline-none focus:border-indigo-400 disabled:bg-slate-50" value={uploadUnitId} onChange={(event) => setUploadUnitId(event.target.value)} disabled={!uploadSubjectId}>
                <option value="">Entire subject / not unit-specific</option>
                {uploadUnits.map((unit) => <option key={unit.id} value={unit.id}>Unit {unit.unitNumber} · {unit.name}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600 lg:col-span-2">Description <span className="font-normal text-slate-400">(optional)</span>
              <textarea className="focus-ring mt-1.5 block min-h-20 w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-normal outline-none focus:border-indigo-400" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} placeholder="Add a short description for students." />
            </label>
            <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between lg:col-span-2">
              <label className="min-w-0 flex-1 text-xs font-semibold text-slate-600">PDF file
                <input ref={fileInputRef} className="focus-ring mt-1.5 block w-full text-sm font-normal text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-700" type="file" accept=".pdf,application/pdf" onChange={(event) => chooseFile(event.target.files?.[0] ?? null)} required />
              </label>
              {file && <span className="shrink-0 text-xs text-slate-500">{formatFileSize(file.size)}</span>}
              <Button type="submit" isLoading={uploading} leadingIcon={<FileUp size={15} aria-hidden="true" />}>{uploading ? `Uploading ${uploadPercent}%` : 'Upload PDF'}</Button>
            </div>
          </form>
        </section>
      )}

      <section className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card md:grid-cols-[minmax(220px,1fr)_190px_190px_190px]">
        <label className="relative">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input className="focus-ring min-h-10 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-indigo-400" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search titles and descriptions" aria-label="Search materials" />
        </label>
        <label className="sr-only" htmlFor="material-subject-filter">Filter by subject</label>
        <select id="material-subject-filter" className="focus-ring min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-indigo-400" value={filterSubjectId} onChange={(event) => { setFilterSubjectId(event.target.value); setFilterUnitId(''); setPage(1); }}>
          <option value="">All subjects</option>
          {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}
        </select>
        <label className="sr-only" htmlFor="material-unit-filter">Filter by unit</label>
        <select id="material-unit-filter" className="focus-ring min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-indigo-400 disabled:bg-slate-50" value={filterUnitId} disabled={!filterSubjectId} onChange={(event) => { setFilterUnitId(event.target.value); setPage(1); }}>
          <option value="">All units</option>
          {filterUnits.map((unit) => <option key={unit.id} value={unit.id}>Unit {unit.unitNumber}</option>)}
        </select>
        <label className="sr-only" htmlFor="material-category-filter">Filter by category</label>
        <select id="material-category-filter" className="focus-ring min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-indigo-400" value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value as MaterialCategory | ''); setPage(1); }}>
          <option value="">All categories</option>
          <option value="notes">Notes</option>
          <option value="pyq">Previous-year papers</option>
        </select>
      </section>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="h-56 animate-pulse rounded-3xl bg-white" />)}</div>
      ) : (result?.items.length ?? 0) === 0 ? (
        <EmptyState
          title="No PDFs found"
          description={search || filterSubjectId || filterUnitId || categoryFilter ? 'Try changing the search or filters.' : 'Study notes and previous-year papers will appear here once an administrator uploads them.'}
        />
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Study materials">
          {result?.items.map((material) => (
            <article key={material.id} className="flex min-h-[230px] flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${material.category === 'notes' ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'}`}>
                  <FileText size={20} aria-hidden="true" />
                </span>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${material.category === 'notes' ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'}`}>
                  {categoryLabel(material.category)}
                </span>
              </div>
              <h2 className="mt-4 line-clamp-2 text-base font-bold leading-6 text-slate-900">{material.title}</h2>
              <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">{material.description || material.originalFileName}</p>
              <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-500">
                {material.subject && <span className="rounded-md bg-slate-100 px-2 py-1">{material.subject.code} · {material.subject.name}</span>}
                {material.unit && <span className="rounded-md bg-slate-100 px-2 py-1">Unit {material.unit.unitNumber}</span>}
              </div>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
                <span>{formatFileSize(material.sizeBytes)} · {formatUploadedDate(material.uploadedAt)}</span>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" className="h-9 min-h-9 w-9 px-0 text-indigo-700 hover:bg-indigo-50" onClick={() => setSelectedMaterial(material)} aria-label={`Preview ${material.title}`}><Eye size={16} aria-hidden="true" /></Button>
                  <a href={material.secureUrl} target="_blank" rel="noreferrer" className="focus-ring grid h-9 w-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label={`Download or open ${material.title}`}>
                    <Download size={16} aria-hidden="true" />
                  </a>
                  {isAdmin && <Button variant="ghost" className="h-9 min-h-9 w-9 px-0 text-red-600 hover:bg-red-50" onClick={() => void removeMaterial(material)} aria-label={`Delete ${material.title}`}><Trash2 size={15} aria-hidden="true" /></Button>}
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {!isLoading && result && result.pagination.total > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
          <span className="text-slate-500">{result.pagination.total} document{result.pagination.total === 1 ? '' : 's'} · Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <Button variant="secondary" className="h-9 min-h-9 px-3" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} aria-label="Previous materials page"><ChevronLeft size={16} aria-hidden="true" /> Previous</Button>
            <Button variant="secondary" className="h-9 min-h-9 px-3" disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} aria-label="Next materials page">Next <ChevronRight size={16} aria-hidden="true" /></Button>
          </div>
        </div>
      )}

      {isAdmin && subjects.length === 0 && !isLoading && (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Add a subject before uploading materials. <Link to="/admin/subjects" className="focus-ring rounded font-semibold underline">Open subject management</Link>.
        </p>
      )}

      {selectedMaterial && <PdfPreview material={selectedMaterial} onClose={() => setSelectedMaterial(null)} />}
    </div>
  );
}
