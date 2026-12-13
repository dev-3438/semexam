import axios from 'axios';
import type { AdminOverview, AuthUser, LoginInput, StudentRegistrationInput } from '../types/auth';
import type { StudentProgressOverview, SubjectDetails, SubjectInput, SubjectListResponse, TopicInput, TopicProgressStatus, UnitInput } from '../types/academic';
import type { MaterialCategory, MaterialsListResponse, StudyMaterial } from '../types/materials';
import type { DoubtQuestionInput, TutorAnswerResponse } from '../types/ai';
import type { ExamPeriod, ExamSchedule, ExamScheduleInput, ExamScheduleListResponse } from '../types/exams';
import type {
  AttemptListResponse,
  MockTestInput,
  MockTestListResponse,
  PracticeQuestion,
  QuestionAnswer,
  QuestionInput,
  QuestionListResponse,
  TestAttemptDetail
} from '../types/practice';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true
});

export const authApi = {
  async me(): Promise<AuthUser> {
    const response = await api.get<{ user: AuthUser }>('/auth/me');
    return response.data.user;
  },
  async login(input: LoginInput): Promise<AuthUser> {
    const response = await api.post<{ user: AuthUser }>('/auth/login', input);
    return response.data.user;
  },
  async register(input: StudentRegistrationInput): Promise<AuthUser> {
    const response = await api.post<{ user: AuthUser }>('/auth/register', input);
    return response.data.user;
  },
  async logout(): Promise<void> {
    await api.post('/auth/logout');
  }
};

export const adminApi = {
  async overview(): Promise<AdminOverview> {
    const response = await api.get<AdminOverview>('/admin/overview');
    return response.data;
  }
};


export const subjectsApi = {
  async list(params: { page?: number; limit?: number; search?: string; semester?: number } = {}): Promise<SubjectListResponse> {
    const response = await api.get<SubjectListResponse>('/subjects', { params });
    return response.data;
  },
  async get(subjectId: string): Promise<SubjectDetails> {
    const response = await api.get<SubjectDetails>(`/subjects/${subjectId}`);
    return response.data;
  },
  async create(input: SubjectInput): Promise<void> {
    await api.post('/subjects', input);
  },
  async update(subjectId: string, input: Partial<SubjectInput>): Promise<void> {
    await api.patch(`/subjects/${subjectId}`, input);
  },
  async remove(subjectId: string): Promise<void> {
    await api.delete(`/subjects/${subjectId}`);
  },
  async createUnit(subjectId: string, input: UnitInput): Promise<void> {
    await api.post(`/subjects/${subjectId}/units`, input);
  },
  async updateUnit(unitId: string, input: Partial<UnitInput>): Promise<void> {
    await api.patch(`/units/${unitId}`, input);
  },
  async removeUnit(unitId: string): Promise<void> {
    await api.delete(`/units/${unitId}`);
  },
  async createTopic(unitId: string, input: TopicInput): Promise<void> {
    await api.post(`/units/${unitId}/topics`, input);
  },
  async updateTopic(topicId: string, input: Partial<TopicInput>): Promise<void> {
    await api.patch(`/topics/${topicId}`, input);
  },
  async removeTopic(topicId: string): Promise<void> {
    await api.delete(`/topics/${topicId}`);
  }
};

export const progressApi = {
  async overview(): Promise<StudentProgressOverview> {
    const response = await api.get<StudentProgressOverview>('/progress');
    return response.data;
  },
  async updateTopic(topicId: string, status: TopicProgressStatus): Promise<void> {
    await api.patch(`/progress/topics/${topicId}`, { status });
  }
};


export const materialsApi = {
  async list(params: { page?: number; limit?: number; search?: string; subjectId?: string; unitId?: string; category?: MaterialCategory } = {}): Promise<MaterialsListResponse> {
    const response = await api.get<MaterialsListResponse>('/materials', { params });
    return response.data;
  },
  async upload(formData: FormData, onProgress?: (percent: number) => void): Promise<StudyMaterial> {
    const response = await api.post<{ material: StudyMaterial }>('/materials', formData, {
      onUploadProgress(event) {
        if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    });
    return response.data.material;
  },
  async remove(materialId: string): Promise<void> {
    await api.delete(`/materials/${materialId}`);
  }
};

export const practiceApi = {
  async listQuestions(params: {
    page?: number;
    limit?: number;
    search?: string;
    subjectId?: string;
    unitId?: string;
    topicId?: string;
    type?: string;
    difficulty?: string;
  } = {}): Promise<QuestionListResponse> {
    const response = await api.get<QuestionListResponse>('/questions', { params });
    return response.data;
  },
  async answer(questionId: string): Promise<QuestionAnswer> {
    const response = await api.get<{ answer: QuestionAnswer }>(`/questions/${questionId}/answer`);
    return response.data.answer;
  },
  async createQuestion(input: QuestionInput): Promise<PracticeQuestion> {
    const response = await api.post<{ question: PracticeQuestion }>('/questions', input);
    return response.data.question;
  },
  async updateQuestion(questionId: string, input: Partial<QuestionInput>): Promise<PracticeQuestion> {
    const response = await api.patch<{ question: PracticeQuestion }>(`/questions/${questionId}`, input);
    return response.data.question;
  },
  async removeQuestion(questionId: string): Promise<void> {
    await api.delete(`/questions/${questionId}`);
  },
  async listMockTests(params: { page?: number; limit?: number; subjectId?: string } = {}): Promise<MockTestListResponse> {
    const response = await api.get<MockTestListResponse>('/mock-tests', { params });
    return response.data;
  },
  async createMockTest(input: MockTestInput): Promise<void> {
    await api.post('/mock-tests', input);
  },
  async updateMockTest(testId: string, input: Partial<MockTestInput>): Promise<void> {
    await api.patch(`/mock-tests/${testId}`, input);
  },
  async removeMockTest(testId: string): Promise<void> {
    await api.delete(`/mock-tests/${testId}`);
  },
  async startAttempt(mockTestId: string): Promise<TestAttemptDetail> {
    const response = await api.post<TestAttemptDetail>('/test-attempts', { mockTestId });
    return response.data;
  },
  async getAttempt(attemptId: string): Promise<TestAttemptDetail> {
    const response = await api.get<TestAttemptDetail>(`/test-attempts/${attemptId}`);
    return response.data;
  },
  async saveAnswer(attemptId: string, input: {
    questionId: string;
    selectedOptionIndex?: number | null;
    markedForReview?: boolean;
  }): Promise<void> {
    await api.patch(`/test-attempts/${attemptId}/answers`, input);
  },
  async submitAttempt(attemptId: string): Promise<TestAttemptDetail> {
    const response = await api.post<TestAttemptDetail>(`/test-attempts/${attemptId}/submit`);
    return response.data;
  },
  async listAttempts(params: { page?: number; limit?: number } = {}): Promise<AttemptListResponse> {
    const response = await api.get<AttemptListResponse>('/test-attempts', { params });
    return response.data;
  }
};

export const aiApi = {
  async ask(input: DoubtQuestionInput): Promise<TutorAnswerResponse> {
    const response = await api.post<TutorAnswerResponse>('/ai/doubts', input);
    return response.data;
  }
};

export const examSchedulesApi = {
  async list(params: { page?: number; limit?: number; subjectId?: string; period?: ExamPeriod } = {}): Promise<ExamScheduleListResponse> {
    const response = await api.get<ExamScheduleListResponse>('/exam-schedules', { params });
    return response.data;
  },
  async create(input: ExamScheduleInput): Promise<ExamSchedule> {
    const response = await api.post<{ schedule: ExamSchedule }>('/exam-schedules', input);
    return response.data.schedule;
  },
  async update(scheduleId: string, input: Partial<ExamScheduleInput>): Promise<ExamSchedule> {
    const response = await api.patch<{ schedule: ExamSchedule }>(`/exam-schedules/${scheduleId}`, input);
    return response.data.schedule;
  },
  async remove(scheduleId: string): Promise<void> {
    await api.delete(`/exam-schedules/${scheduleId}`);
  }
};
