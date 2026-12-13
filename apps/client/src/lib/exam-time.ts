import type { ExamSchedule, ExamType } from '../types/exams';

export const EXAM_TIME_ZONE = 'Asia/Kolkata';

export type ExamStatus = 'upcoming' | 'in_progress' | 'completed';

const examTypeLabels: Record<ExamType, string> = {
  end_semester: 'End semester',
  internal: 'Internal',
  practical: 'Practical',
  viva: 'Viva',
  other: 'Other'
};

export function getExamTypeLabel(examType: ExamType): string {
  return examTypeLabels[examType];
}

export function formatExamDate(startAt: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: EXAM_TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date(startAt));
}

export function formatExamTime(startAt: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: EXAM_TIME_ZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(new Date(startAt));
}

export function formatExamDateTimeInput(startAt: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: EXAM_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date(startAt));
  const values = new Map(parts.map((part) => [part.type, part.value]));
  return `${values.get('year')}-${values.get('month')}-${values.get('day')}T${values.get('hour')}:${values.get('minute')}`;
}

export function indiaDateTimeInputToIso(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;

  const [, yearText, monthText, dayText, hourText, minuteText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const indiaLocalAsUtc = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (
    indiaLocalAsUtc.getUTCFullYear() !== year ||
    indiaLocalAsUtc.getUTCMonth() !== month - 1 ||
    indiaLocalAsUtc.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59
  ) return null;

  const utcTimestamp = indiaLocalAsUtc.getTime() - (5 * 60 + 30) * 60_000;
  return new Date(utcTimestamp).toISOString();
}

export function getExamStatus(exam: Pick<ExamSchedule, 'startAt' | 'durationMinutes'>, now = Date.now()): ExamStatus {
  const startAt = new Date(exam.startAt).getTime();
  if (now < startAt) return 'upcoming';
  const endAt = startAt + exam.durationMinutes * 60_000;
  return now < endAt ? 'in_progress' : 'completed';
}

export function formatExamCountdown(startAt: string, now = Date.now()): string {
  const difference = new Date(startAt).getTime() - now;
  if (difference <= 0) return 'Started';

  const totalMinutes = Math.ceil(difference / 60_000);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `in ${days}d ${hours}h`;
  if (hours > 0) return `in ${hours}h ${minutes}m`;
  return `in ${minutes}m`;
}

export function getDefaultExamDateTimeInput(now = new Date()): string {
  return formatExamDateTimeInput(new Date(now.getTime() + 3 * 24 * 60 * 60_000).toISOString());
}
