import type { Request, Response } from 'express';
import { MockTest, type MockTestDocument } from '../models/MockTest.js';
import { Question } from '../models/Question.js';
import { Subject } from '../models/Subject.js';
import { TestAttempt } from '../models/TestAttempt.js';
import { objectIdSchema } from '../schemas/academic.schemas.js';
import { mockTestCreateSchema, mockTestListQuerySchema, mockTestUpdateSchema } from '../schemas/practice.schemas.js';
import { HttpError } from '../utils/http.js';

function toMockTestDto(
  test: MockTestDocument,
  subject?: { id: string; name: string; code: string } | null,
  includeQuestionIds = false
) {
  return {
    id: test._id.toString(),
    subjectId: test.subject.toString(),
    subject: subject ?? null,
    title: test.title,
    description: test.description ?? '',
    instructions: test.instructions,
    durationMinutes: test.durationMinutes,
    questionCount: test.questionIds.length,
    ...(includeQuestionIds ? { questionIds: test.questionIds.map((id) => id.toString()) } : {}),
    totalMarks: test.totalMarks,
    isPublished: test.isPublished,
    createdAt: test.createdAt?.toISOString() ?? null
  };
}

async function validateTestQuestions(subjectId: string, questionIds: string[]) {
  const subject = await Subject.findById(subjectId);
  if (!subject) throw new HttpError(404, 'Subject not found.');

  const questions = await Question.find({ _id: { $in: questionIds } });
  if (questions.length !== questionIds.length) {
    throw new HttpError(400, 'One or more selected questions no longer exist.');
  }

  const questionById = new Map(questions.map((question) => [question._id.toString(), question]));
  const orderedQuestions = questionIds.map((id) => questionById.get(id)).filter((item) => item !== undefined);
  if (orderedQuestions.some((question) => question.subject.toString() !== subject._id.toString() || question.type !== 'mcq')) {
    throw new HttpError(400, 'Mock tests can contain only MCQs belonging to the selected subject.');
  }

  return {
    subject,
    questions: orderedQuestions,
    totalMarks: orderedQuestions.reduce((sum, question) => sum + question.marks, 0)
  };
}

export async function listMockTests(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const query = mockTestListQuerySchema.parse(req.query);
  const filter: Record<string, unknown> = {};

  if (user.role === 'student') {
    const allowedSubjects = await Subject.find({ semester: user.semester ?? -1 }).select('_id');
    const allowedIds = allowedSubjects.map((subject) => subject._id);
    filter.isPublished = true;
    if (query.subjectId) {
      filter.subject = allowedIds.some((id) => id.toString() === query.subjectId)
        ? query.subjectId
        : { $in: [] };
    } else {
      filter.subject = { $in: allowedIds };
    }
  } else if (query.subjectId) {
    filter.subject = query.subjectId;
  }

  const [tests, total] = await Promise.all([
    MockTest.find(filter as never)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    MockTest.countDocuments(filter as never)
  ]);
  const subjectIds = [...new Set(tests.map((test) => test.subject.toString()))];
  const subjects = subjectIds.length ? await Subject.find({ _id: { $in: subjectIds } }) : [];
  const subjectById = new Map(subjects.map((subject) => [subject._id.toString(), subject]));

  res.status(200).json({
    items: tests.map((test) => {
      const subject = subjectById.get(test.subject.toString());
      return toMockTestDto(test, subject ? { id: subject._id.toString(), name: subject.name, code: subject.code } : null, user.role === 'admin');
    }),
    pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) }
  });
}

export async function createMockTest(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const input = mockTestCreateSchema.parse(req.body);
  const { subject, totalMarks } = await validateTestQuestions(input.subjectId, input.questionIds);
  const test = await MockTest.create({
    subject: subject._id,
    title: input.title,
    description: input.description,
    instructions: input.instructions,
    durationMinutes: input.durationMinutes,
    questionIds: input.questionIds,
    totalMarks,
    isPublished: input.isPublished,
    createdBy: user._id
  });
  res.status(201).json({ test: toMockTestDto(test, { id: subject._id.toString(), name: subject.name, code: subject.code }, true) });
}

export async function updateMockTest(req: Request, res: Response): Promise<void> {
  const testId = objectIdSchema.parse(req.params.testId);
  const existing = await MockTest.findById(testId);
  if (!existing) throw new HttpError(404, 'Mock test not found.');
  const patch = mockTestUpdateSchema.parse(req.body);
  const input = mockTestCreateSchema.parse({
    subjectId: patch.subjectId ?? existing.subject.toString(),
    title: patch.title ?? existing.title,
    description: patch.description ?? existing.description ?? '',
    instructions: patch.instructions ?? existing.instructions,
    durationMinutes: patch.durationMinutes ?? existing.durationMinutes,
    questionIds: patch.questionIds ?? existing.questionIds.map((id) => id.toString()),
    isPublished: patch.isPublished ?? existing.isPublished
  });
  const { subject, totalMarks } = await validateTestQuestions(input.subjectId, input.questionIds);

  const test = await MockTest.findByIdAndUpdate(testId, {
    subject: subject._id,
    title: input.title,
    description: input.description,
    instructions: input.instructions,
    durationMinutes: input.durationMinutes,
    questionIds: input.questionIds,
    totalMarks,
    isPublished: input.isPublished
  }, { returnDocument: 'after', runValidators: true });
  if (!test) throw new HttpError(404, 'Mock test not found.');
  res.status(200).json({ test: toMockTestDto(test, { id: subject._id.toString(), name: subject.name, code: subject.code }, true) });
}

export async function deleteMockTest(req: Request, res: Response): Promise<void> {
  const testId = objectIdSchema.parse(req.params.testId);
  const test = await MockTest.findById(testId);
  if (!test) throw new HttpError(404, 'Mock test not found.');
  if (await TestAttempt.exists({ mockTest: test._id })) {
    throw new HttpError(409, 'This mock test has attempts and cannot be deleted. Unpublish it instead.');
  }
  await test.deleteOne();
  res.status(204).send();
}
