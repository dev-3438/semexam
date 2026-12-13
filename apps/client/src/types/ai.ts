export interface TutorHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface DoubtQuestionInput {
  subjectId: string;
  unitId?: string;
  question: string;
  history: TutorHistoryMessage[];
}

export interface TutorSource {
  id: string;
  title: string;
  category: 'notes' | 'pyq';
  subjectName: string;
  subjectCode: string;
  unitName: string | null;
}

export interface TutorAnswerResponse {
  answer: string;
  context: 'notes' | 'general';
  contextNotice: string | null;
  sources: TutorSource[];
}
