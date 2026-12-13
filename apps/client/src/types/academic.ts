export type TopicProgressStatus = 'not_started' | 'in_progress' | 'completed';

export interface Subject {
  id: string;
  name: string;
  code: string;
  semester: number;
  description: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Topic {
  id: string;
  title: string;
  description: string;
  status?: TopicProgressStatus;
}

export interface Unit {
  id: string;
  unitNumber: number;
  name: string;
  description: string;
  topics: Topic[];
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  completionPercentage: number;
}

export interface ProgressStats {
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  completionPercentage: number;
}

export interface SubjectDetails {
  subject: Subject;
  units: Unit[];
  summary: ProgressStats | null;
}

export interface SubjectListResponse {
  items: Subject[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UnitProgressSummary {
  id: string;
  unitNumber: number;
  name: string;
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  completionPercentage: number;
}

export interface SubjectProgressSummary extends Subject, ProgressStats {
  units: UnitProgressSummary[];
}

export interface StudentProgressOverview {
  overall: {
    totalSubjects: number;
    totalTopics: number;
    completedTopics: number;
    inProgressTopics: number;
    completionPercentage: number;
  };
  subjects: SubjectProgressSummary[];
}

export interface SubjectInput {
  name: string;
  code: string;
  semester: number;
  description?: string;
}

export interface UnitInput {
  unitNumber: number;
  name: string;
  description?: string;
}

export interface TopicInput {
  title: string;
  description?: string;
}
