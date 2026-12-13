export type QuestionType = 'mcq' | 'short_answer' | 'long_answer' | 'numerical';
export type QuestionDifficulty = 'easy' | 'medium' | 'hard';
export type AttemptStatus = 'in_progress' | 'submitted' | 'expired';

export interface PracticeQuestion {
  id: string;
  subjectId: string;
  unitId: string;
  topicId: string;
  statement: string;
  type: QuestionType;
  options: string[];
  correctOptionIndex?: number | null;
  correctAnswer?: string | null;
  explanation?: string;
  marks: number;
  difficulty: QuestionDifficulty;
  createdAt: string | null;
}

export interface QuestionAnswer {
  questionId: string;
  correctOptionIndex: number | null;
  correctAnswer: string | null;
  explanation: string;
}

export interface QuestionListResponse {
  items: PracticeQuestion[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface QuestionInput {
  subjectId: string;
  unitId: string;
  topicId: string;
  statement: string;
  type: QuestionType;
  options?: string[];
  correctOptionIndex?: number;
  correctAnswer?: string;
  explanation?: string;
  marks: number;
  difficulty: QuestionDifficulty;
}

export interface MockTestSubject {
  id: string;
  name: string;
  code: string;
}

export interface PracticeMockTest {
  id: string;
  subjectId: string;
  subject: MockTestSubject | null;
  title: string;
  description: string;
  instructions: string;
  durationMinutes: number;
  questionCount: number;
  questionIds?: string[];
  totalMarks: number;
  isPublished: boolean;
  createdAt: string | null;
}

export interface MockTestInput {
  subjectId: string;
  title: string;
  description?: string;
  instructions: string;
  durationMinutes: number;
  questionIds: string[];
  isPublished: boolean;
}

export interface MockTestListResponse {
  items: PracticeMockTest[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AttemptBase {
  id: string;
  mockTestId: string;
  subjectId: string;
  testTitle: string;
  status: AttemptStatus;
  durationMinutes: number;
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
}

export interface AttemptSummary {
  totalMarks: number;
  obtainedMarks: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  percentage: number;
}

export interface AttemptQuestionProgress {
  questionId: string;
  topicId: string;
  statement: string;
  options: string[];
  marks: number;
  selectedOptionIndex: number | null;
  markedForReview: boolean;
}

export interface AttemptQuestionResult extends AttemptQuestionProgress {
  correctOptionIndex: number;
  outcome: 'correct' | 'incorrect' | 'unattempted';
  awardedMarks: number;
  explanation: string;
}

export type TestAttemptDetail =
  | {
      attempt: AttemptBase & { status: 'in_progress' };
      summary: null;
      questions: AttemptQuestionProgress[];
    }
  | {
      attempt: AttemptBase & { status: 'submitted' | 'expired' };
      summary: AttemptSummary;
      questions: AttemptQuestionResult[];
    };

export interface AttemptListItem {
  id: string;
  mockTestId: string;
  subjectId: string;
  testTitle: string;
  status: AttemptStatus;
  startedAt: string;
  submittedAt: string | null;
  totalMarks: number;
  obtainedMarks: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
}

export interface AttemptListResponse {
  items: AttemptListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
