export type ExamType = 'end_semester' | 'internal' | 'practical' | 'viva' | 'other';
export type ExamPeriod = 'all' | 'upcoming' | 'past';

export interface ExamScheduleSubject {
  id: string;
  name: string;
  code: string;
  semester: number;
}

export interface ExamSchedule {
  id: string;
  subjectId: string;
  subject: ExamScheduleSubject | null;
  title: string;
  examType: ExamType;
  startAt: string;
  durationMinutes: number;
  venue: string;
  description: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ExamScheduleInput {
  subjectId: string;
  title: string;
  examType: ExamType;
  startAt: string;
  durationMinutes: number;
  venue?: string;
  description?: string;
}

export interface ExamScheduleListResponse {
  items: ExamSchedule[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
