export function ProgressBar({ value, compact = false }: { value: number; compact?: boolean }) {
  const safeValue = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-slate-100 ${compact ? 'h-1.5' : 'h-2'}`}
      role="progressbar"
      aria-label="Syllabus completion"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safeValue}
    >
      <div
        className="h-full rounded-full bg-indigo-600 transition-[width] duration-300"
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}
