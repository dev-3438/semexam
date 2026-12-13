import { AlertCircle } from 'lucide-react';

export function InlineAlert({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm leading-5 text-red-800" role="alert">
      <AlertCircle className="mt-0.5 shrink-0" size={17} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
