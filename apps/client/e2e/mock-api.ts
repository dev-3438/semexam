import type { Page, Route } from '@playwright/test';

export const STUDENT = {
  id: 'student-1',
  fullName: 'Aarav Mehta',
  email: 'aarav@example.edu',
  role: 'student' as const,
  branch: 'Computer Science',
  semester: 4,
  college: 'North Campus College',
  createdAt: '2026-01-01T00:00:00.000Z'
};

export const ADMIN = {
  id: 'admin-1',
  fullName: 'Aditi Rao',
  email: 'admin@example.edu',
  role: 'admin' as const,
  branch: null,
  semester: null,
  college: null,
  createdAt: '2026-01-01T00:00:00.000Z'
};

export const SUBJECT = {
  id: 'subject-1',
  name: 'Engineering Mathematics',
  code: 'MA-401',
  semester: 4,
  description: 'Core mathematics for semester four.',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z'
};

const subjectList = {
  items: [SUBJECT],
  pagination: { page: 1, limit: 100, total: 1, totalPages: 1 }
};

const subjectDetails = {
  subject: SUBJECT,
  units: [{
    id: 'unit-1',
    unitNumber: 1,
    name: 'Differential Calculus',
    description: '',
    topics: [{ id: 'topic-1', title: 'Continuity', description: '' }],
    totalTopics: 1,
    completedTopics: 0,
    inProgressTopics: 0,
    completionPercentage: 0
  }],
  summary: { totalTopics: 1, completedTopics: 0, inProgressTopics: 0, completionPercentage: 0 }
};

const progressOverview = {
  overall: { totalSubjects: 1, totalTopics: 1, completedTopics: 0, inProgressTopics: 0, completionPercentage: 0 },
  subjects: [{
    ...SUBJECT,
    totalTopics: 1,
    completedTopics: 0,
    inProgressTopics: 0,
    completionPercentage: 0,
    units: [{ id: 'unit-1', unitNumber: 1, name: 'Differential Calculus', totalTopics: 1, completedTopics: 0, inProgressTopics: 0, completionPercentage: 0 }]
  }]
};

const material = {
  id: 'material-1',
  title: 'Differential Calculus Notes',
  description: 'Lecture notes for Unit 1.',
  category: 'notes',
  originalFileName: 'calculus-notes.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 48_000,
  secureUrl: 'https://cdn.example.edu/calculus-notes.pdf',
  subjectId: SUBJECT.id,
  subject: { id: SUBJECT.id, name: SUBJECT.name, code: SUBJECT.code },
  unitId: 'unit-1',
  unit: { id: 'unit-1', unitNumber: 1, name: 'Differential Calculus' },
  uploadedAt: '2026-11-25T10:00:00.000Z'
};

const question = {
  id: 'question-1',
  subjectId: SUBJECT.id,
  unitId: 'unit-1',
  topicId: 'topic-1',
  statement: 'Which condition is sufficient for continuity at x = a?',
  type: 'mcq',
  options: ['The limit exists and equals f(a)', 'The derivative is zero', 'The function is unbounded', 'The domain is empty'],
  marks: 1,
  difficulty: 'easy',
  createdAt: '2026-11-25T10:00:00.000Z'
};

const mockTest = {
  id: 'test-1',
  subjectId: SUBJECT.id,
  subject: { id: SUBJECT.id, name: SUBJECT.name, code: SUBJECT.code },
  title: 'Unit 1 practice test',
  description: 'A short continuity check.',
  instructions: 'Choose the best answer. Your answer is saved as you go.',
  durationMinutes: 1,
  questionCount: 1,
  questionIds: ['question-1'],
  totalMarks: 1,
  isPublished: true,
  createdAt: '2026-11-25T10:00:00.000Z'
};

export const EXAM_SCHEDULE = {
  id: 'schedule-1',
  subjectId: SUBJECT.id,
  subject: { id: SUBJECT.id, name: SUBJECT.name, code: SUBJECT.code, semester: 4 },
  title: 'End-semester mathematics examination',
  examType: 'end_semester',
  startAt: '2027-01-15T03:30:00.000Z',
  durationMinutes: 180,
  venue: 'North Campus, Hall 2',
  description: 'Bring your college identity card.',
  createdAt: '2026-11-25T10:00:00.000Z',
  updatedAt: '2026-11-25T10:00:00.000Z'
};

function pagination(total: number, limit = 100) {
  return { page: 1, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

function activeAttempt(expiresAt: string) {
  return {
    attempt: {
      id: 'attempt-1',
      mockTestId: mockTest.id,
      subjectId: SUBJECT.id,
      testTitle: mockTest.title,
      status: 'in_progress',
      durationMinutes: 1,
      startedAt: '2026-12-13T12:00:00.000Z',
      expiresAt,
      submittedAt: null
    },
    summary: null,
    questions: [{
      questionId: question.id,
      topicId: question.topicId,
      statement: question.statement,
      options: question.options,
      marks: 1,
      selectedOptionIndex: null,
      markedForReview: false
    }]
  };
}

function submittedAttempt() {
  return {
    attempt: {
      id: 'attempt-1',
      mockTestId: mockTest.id,
      subjectId: SUBJECT.id,
      testTitle: mockTest.title,
      status: 'submitted',
      durationMinutes: 1,
      startedAt: '2026-12-13T12:00:00.000Z',
      expiresAt: '2026-12-13T12:00:05.000Z',
      submittedAt: '2026-12-13T12:00:05.000Z'
    },
    summary: { totalMarks: 1, obtainedMarks: 1, correctCount: 1, incorrectCount: 0, unattemptedCount: 0, percentage: 100 },
    questions: [{
      questionId: question.id,
      topicId: question.topicId,
      statement: question.statement,
      options: question.options,
      marks: 1,
      selectedOptionIndex: 0,
      markedForReview: false,
      correctOptionIndex: 0,
      outcome: 'correct',
      awardedMarks: 1,
      explanation: 'A function is continuous at a when its limit exists and equals its value there.'
    }]
  };
}

export interface MockApiOptions {
  initialUser?: typeof STUDENT | typeof ADMIN | null;
  examSchedules?: object[];
  failFirstProgressRequest?: boolean;
  attemptExpiresAt?: string;
}

export async function installApiMocks(page: Page, options: MockApiOptions = {}) {
  let currentUser: typeof STUDENT | typeof ADMIN | null = options.initialUser ?? null;
  let schedules = [...(options.examSchedules ?? [EXAM_SCHEDULE])];
  let failFirstProgressRequest = options.failFirstProgressRequest ?? false;
  let progressWasFailed = false;
  let attemptHasBeenSubmitted = false;
  let lastRegistrationBody: Record<string, unknown> | null = null;
  let lastScheduleBody: Record<string, unknown> | null = null;
  let answerSaveCalls = 0;
  let submitCalls = 0;

  const expiresAt = options.attemptExpiresAt ?? '2026-12-13T12:00:05.000Z';

  await page.route('**/api/**', async (route: Route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const method = request.method();
    let status = 200;
    let body: unknown = {};

    if (path === '/api/auth/me' && method === 'GET') {
      if (currentUser) body = { user: currentUser };
      else { status = 401; body = { message: 'Authentication is required.' }; }
    } else if (path === '/api/auth/login' && method === 'POST') {
      currentUser = STUDENT;
      body = { user: currentUser };
    } else if (path === '/api/auth/register' && method === 'POST') {
      lastRegistrationBody = request.postDataJSON() as Record<string, unknown>;
      currentUser = STUDENT;
      status = 201;
      body = { user: currentUser };
    } else if (path === '/api/auth/logout' && method === 'POST') {
      currentUser = null;
      body = { message: 'You have been signed out.' };
    } else if (path === '/api/progress' && method === 'GET') {
      if (failFirstProgressRequest && !progressWasFailed) {
        progressWasFailed = true;
        status = 503;
        body = { message: 'The progress service is temporarily unavailable.' };
      } else body = progressOverview;
    } else if (path === '/api/subjects' && method === 'GET') {
      body = subjectList;
    } else if (path.match(/^\/api\/subjects\/[^/]+$/) && method === 'GET') {
      body = subjectDetails;
    } else if (path === '/api/materials' && method === 'GET') {
      body = { items: [material], pagination: pagination(1, 12) };
    } else if (path === '/api/exam-schedules' && method === 'GET') {
      body = { items: schedules, pagination: pagination(schedules.length, 100) };
    } else if (path === '/api/exam-schedules' && method === 'POST') {
      lastScheduleBody = request.postDataJSON() as Record<string, unknown>;
      const created = {
        id: 'schedule-created',
        ...lastScheduleBody,
        subject: { id: SUBJECT.id, name: SUBJECT.name, code: SUBJECT.code, semester: 4 },
        createdAt: '2026-12-13T12:00:00.000Z',
        updatedAt: '2026-12-13T12:00:00.000Z'
      };
      schedules = [created, ...schedules];
      status = 201;
      body = { schedule: created };
    } else if (path === '/api/questions' && method === 'GET') {
      body = { items: [question], pagination: pagination(1, 12) };
    } else if (path === '/api/questions/question-1/answer' && method === 'GET') {
      body = { answer: { questionId: question.id, correctOptionIndex: 0, correctAnswer: null, explanation: 'Continuity requires the limit to equal the function value.' } };
    } else if (path === '/api/mock-tests' && method === 'GET') {
      body = { items: [mockTest], pagination: pagination(1, 100) };
    } else if (path === '/api/test-attempts' && method === 'GET') {
      body = { items: [], pagination: pagination(0, 20) };
    } else if (path === '/api/test-attempts' && method === 'POST') {
      attemptHasBeenSubmitted = false;
      body = activeAttempt(expiresAt);
    } else if (path.match(/^\/api\/test-attempts\/[^/]+$/) && method === 'GET') {
      body = attemptHasBeenSubmitted ? submittedAttempt() : activeAttempt(expiresAt);
    } else if (path.match(/^\/api\/test-attempts\/[^/]+\/answers$/) && method === 'PATCH') {
      answerSaveCalls += 1;
      body = { message: 'Answer saved.' };
    } else if (path.match(/^\/api\/test-attempts\/[^/]+\/submit$/) && method === 'POST') {
      submitCalls += 1;
      attemptHasBeenSubmitted = true;
      body = submittedAttempt();
    } else if (path === '/api/ai/doubts' && method === 'POST') {
      body = {
        answer: 'A function is continuous at a point when its limit equals the function value at that point.',
        context: 'notes',
        contextNotice: null,
        sources: [{ id: material.id, title: material.title, category: 'notes', subjectName: SUBJECT.name, subjectCode: SUBJECT.code, unitName: 'Differential Calculus' }]
      };
    } else {
      status = 404;
      body = { message: `Unexpected mocked API request: ${method} ${path}` };
    }

    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });

  return {
    get currentUser() { return currentUser; },
    get lastRegistrationBody() { return lastRegistrationBody; },
    get lastScheduleBody() { return lastScheduleBody; },
    get answerSaveCalls() { return answerSaveCalls; },
    get submitCalls() { return submitCalls; }
  };
}
