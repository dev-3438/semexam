import { BookOpenCheck } from 'lucide-react';

interface BrandMarkProps {
  compact?: boolean;
  light?: boolean;
}

export function BrandMark({ compact = false, light = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-2.5" aria-label="Semester.ai">
      <span className={`grid h-10 w-10 place-items-center rounded-2xl ${light ? 'bg-white/10 text-white' : 'bg-indigo-600 text-white'}`}>
        <BookOpenCheck size={21} strokeWidth={2.1} aria-hidden="true" />
      </span>
      {!compact && (
        <span className={`text-[17px] font-extrabold tracking-[-0.045em] ${light ? 'text-white' : 'text-slate-900'}`}>
          semester<span className={light ? 'text-indigo-200' : 'text-indigo-600'}>.ai</span>
        </span>
      )}
    </div>
  );
}
