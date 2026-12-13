import { ArrowRight, BookOpenCheck, Layers3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProgressBar } from './ProgressBar';
import type { SubjectProgressSummary } from '../../types/academic';

export function SubjectProgressCard({ subject }: { subject: SubjectProgressSummary }) {
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card transition-shadow hover:shadow-panel sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-700">
          <BookOpenCheck size={19} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-bold text-slate-900">{subject.name}</h2>
            <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">{subject.code}</span>
          </div>
          <p className="mt-1 line-clamp-2 text-sm leading-5 text-slate-500">{subject.description || `Semester ${subject.semester} subject`}</p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between text-xs">
        <span className="font-medium text-slate-500">Syllabus completion</span>
        <span className="font-bold text-slate-800">{subject.completionPercentage}%</span>
      </div>
      <div className="mt-2"><ProgressBar value={subject.completionPercentage} /></div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5"><Layers3 size={14} aria-hidden="true" /> {subject.units.length} units</span>
          <span>{subject.completedTopics}/{subject.totalTopics} topics</span>
        </div>
        <Link to={`/subjects/${subject.id}`} className="focus-ring inline-flex items-center gap-1 rounded-lg text-sm font-semibold text-indigo-700 hover:text-indigo-800">
          Open syllabus <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
