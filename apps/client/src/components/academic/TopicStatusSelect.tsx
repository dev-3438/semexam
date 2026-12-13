import { Check, ChevronDown, Circle, Clock3 } from 'lucide-react';
import type { TopicProgressStatus } from '../../types/academic';

const labels: Record<TopicProgressStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed'
};

const tones: Record<TopicProgressStatus, string> = {
  not_started: 'bg-slate-100 text-slate-600',
  in_progress: 'bg-amber-50 text-amber-700',
  completed: 'bg-emerald-50 text-emerald-700'
};

const StatusIcon = ({ status }: { status: TopicProgressStatus }) => {
  if (status === 'completed') return <Check size={13} aria-hidden="true" />;
  if (status === 'in_progress') return <Clock3 size={13} aria-hidden="true" />;
  return <Circle size={12} aria-hidden="true" />;
};

export function TopicStatusSelect({
  value,
  onChange,
  disabled = false,
  topicTitle
}: {
  value: TopicProgressStatus;
  onChange: (status: TopicProgressStatus) => void;
  disabled?: boolean;
  topicTitle: string;
}) {
  return (
    <label className={`relative inline-flex min-w-[145px] items-center rounded-full px-3 py-2 text-xs font-semibold ${tones[value]} ${disabled ? 'opacity-60' : ''}`}>
      <StatusIcon status={value} />
      <span className="ml-1.5 mr-5">{labels[value]}</span>
      <select
        className="focus-ring absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-full opacity-0 disabled:cursor-wait"
        aria-label={`Set progress for ${topicTitle}`}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as TopicProgressStatus)}
      >
        {(Object.keys(labels) as TopicProgressStatus[]).map((status) => (
          <option key={status} value={status}>{labels[status]}</option>
        ))}
      </select>
      <ChevronDown size={13} className="absolute right-2.5 pointer-events-none" aria-hidden="true" />
    </label>
  );
}
