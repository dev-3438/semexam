import type { Request, Response } from 'express';
import { Question, type QuestionDocument } from '../models/Question.js';
import { MockTest } from '../models/MockTest.js';
import { TestAttempt } from '../models/TestAttempt.js';
import { Subject } from '../models/Subject.js';
import { Topic } from '../models/Topic.js';
import { Unit } from '../models/Unit.js';
import { objectIdSchema } from '../schemas/academic.schemas.js';
import { questionCreateSchema, questionListQuerySchema, questionUpdateSchema } from '../schemas/practice.schemas.js';
import { HttpError } from '../utils/http.js';

function toQuestionDto(question: QuestionDocument, includeAnswer: boolean) {
  return {
    id: question._id.toString(),
    subjectId: question.subject.toString(),
    unitId: question.unit.toString(),
    topicId: question.topic.toString(),
    statement: question.statement,
    type: question.type,
    options: question.type === 'mcq' ? question.options : [],
    ...(includeAnswer ? {
      correctOptionIndex: question.correctOptionIndex ?? null,
      correctAnswer: question.correctAnswer ?? null
    } : {}),
    explanation: includeAnswer ? question.explanation : undefined,
    marks: question.marks,
    difficulty: question.difficulty,
    createdAt: question.createdAt?.toISOString() ?? null
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function assertQuestionPlacement(subjectId: string, unitId: string, topicId: string): Promise<void> {
  const [subject, unit, topic] = await Promise.all([
    Subject.findById(subjectId),
    Unit.findById(unitId),
    Topic.findById(topicId)
  ]);
  if (!subject || !unit || !topic) throw new HttpError(404, 'Subject, unit, or topic not found.');
  if (unit.subject.toString() !== subject._id.toString() || topic.unit.toString() !== unit._id.toString() || topic.subject.toString() !== subject._id.toString()) {
    throw new HttpError(400, 'The selected topic must belong to the selected unit and subject.');
  }
}

export async function listQuestions(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const query = questionListQuerySchema.parse(req.query);
  const filter: Record<string, unknown> = {};

  if (user.role === 'student') {
    const allowedSubjects = await Subject.find({ semester: user.semester ?? -1 }).select('_id');
    const allowedIds = allowedSubjects.map((subject) => subject._id);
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

  if (query.unitId) filter.unit = query.unitId;
  if (query.topicId) filter.topic = query.topicId;
  if (query.type) filter.type = query.type;
  if (query.difficulty) filter.difficulty = query.difficulty;
  if (query.search) filter.statement = { $regex: escapeRegex(query.search), $options: 'i' };

  const [questions, total] = await Promise.all([
    Question.find(filter as never)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    Question.countDocuments(filter as never)
  ]);

  res.status(200).json({
    items: questions.map((question) => toQuestionDto(question, user.role === 'admin')),
    pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) }
  });
}

export async function createQuestion(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const input = questionCreateSchema.parse(req.body);
  await assertQuestionPlacement(input.subjectId, input.unitId, input.topicId);

  const question = await Question.create({
    subject: input.subjectId,
    unit: input.unitId,
    topic: input.topicId,
    statement: input.statement,
    type: input.type,
    options: input.type === 'mcq' ? input.options : [],
    correctOptionIndex: input.type === 'mcq' ? input.correctOptionIndex : undefined,
    correctAnswer: input.type === 'mcq' ? undefined : input.correctAnswer,
    explanation: input.explanation ?? '',
    marks: input.marks,
    difficulty: input.difficulty,
    createdBy: user._id
  });

  res.status(201).json({ question: toQuestionDto(question, true) });
}

export async function updateQuestion(req: Request, res: Response): Promise<void> {
  const questionId = objectIdSchema.parse(req.params.questionId);
  const existing = await Question.findById(questionId);
  if (!existing) throw new HttpError(404, 'Question not found.');
  if (await MockTest.exists({ questionIds: existing._id })) {
    throw new HttpError(409, 'Remove this question from its mock tests before editing it.');
  }
  if (await TestAttempt.exists({ 'questionSnapshot.questionId': existing._id })) {
    throw new HttpError(409, 'This question belongs to a saved attempt and cannot be edited.');
  }

  const patch = questionUpdateSchema.parse(req.body);
  const nextType = patch.type ?? existing.type;
  const merged = questionCreateSchema.parse({
    subjectId: patch.subjectId ?? existing.subject.toString(),
    unitId: patch.unitId ?? existing.unit.toString(),
    topicId: patch.topicId ?? existing.topic.toString(),
    statement: patch.statement ?? existing.statement,
    type: nextType,
    options: patch.options ?? (nextType === 'mcq' && existing.type === 'mcq' ? existing.options : undefined),
    correctOptionIndex: patch.correctOptionIndex ?? (nextType === 'mcq' && existing.type === 'mcq' ? existing.correctOptionIndex : undefined),
    correctAnswer: patch.correctAnswer ?? (nextType !== 'mcq' && existing.type !== 'mcq' ? existing.correctAnswer : undefined),
    explanation: patch.explanation ?? existing.explanation,
    marks: patch.marks ?? existing.marks,
    difficulty: patch.difficulty ?? existing.difficulty
  });
  await assertQuestionPlacement(merged.subjectId, merged.unitId, merged.topicId);

  const question = await Question.findByIdAndUpdate(questionId, {
    subject: merged.subjectId,
    unit: merged.unitId,
    topic: merged.topicId,
    statement: merged.statement,
    type: merged.type,
    options: merged.type === 'mcq' ? merged.options : [],
    correctOptionIndex: merged.type === 'mcq' ? merged.correctOptionIndex : undefined,
    correctAnswer: merged.type === 'mcq' ? undefined : merged.correctAnswer,
    explanation: merged.explanation ?? '',
    marks: merged.marks,
    difficulty: merged.difficulty
  }, { returnDocument: 'after', runValidators: true });

  if (!question) throw new HttpError(404, 'Question not found.');
  res.status(200).json({ question: toQuestionDto(question, true) });
}

export async function deleteQuestion(req: Request, res: Response): Promise<void> {
  const questionId = objectIdSchema.parse(req.params.questionId);
  const question = await Question.findById(questionId);
  if (!question) throw new HttpError(404, 'Question not found.');
  if (await MockTest.exists({ questionIds: question._id })) {
    throw new HttpError(409, 'Remove this question from its mock tests before deleting it.');
  }
  if (await TestAttempt.exists({ 'questionSnapshot.questionId': question._id })) {
    throw new HttpError(409, 'This question belongs to a saved attempt and cannot be deleted.');
  }
  await question.deleteOne();
  res.status(204).send();
}

export async function revealQuestionAnswer(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const questionId = objectIdSchema.parse(req.params.questionId);
  const question = await Question.findById(questionId);
  if (!question) throw new HttpError(404, 'Question not found.');

  const subject = await Subject.findById(question.subject);
  if (!subject || (user.role === 'student' && subject.semester !== user.semester)) {
    throw new HttpError(404, 'Question not found.');
  }

  if (user.role === 'student') {
    const [inProgressAttempt, publishedMockQuestion] = await Promise.all([
      TestAttempt.exists({
        student: user._id,
        status: 'in_progress',
        'questionSnapshot.questionId': question._id
      }),
      MockTest.exists({ questionIds: question._id, isPublished: true })
    ]);
    if (inProgressAttempt || publishedMockQuestion) {
      throw new HttpError(409, 'Answers for published mock-test questions are revealed in your submitted results, not in the question bank.');
    }
  }

  res.status(200).json({
    answer: {
      questionId: question._id.toString(),
      correctOptionIndex: question.correctOptionIndex ?? null,
      correctAnswer: question.correctAnswer ?? null,
      explanation: question.explanation
    }
  });
}
