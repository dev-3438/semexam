import { LoaderCircle } from 'lucide-react';

export function LoadingScreen({ label = 'Loading your workspace…' }: { label?: string }) {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-6">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-600" role="status" aria-live="polite">
        <LoaderCircle className="animate-spin text-indigo-600" size={20} aria-hidden="true" />
        {label}
      </div>
    </div>
  );
}
