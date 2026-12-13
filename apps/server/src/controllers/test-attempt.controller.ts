import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { MockTest } from '../models/MockTest.js';
import { Question } from '../models/Question.js';
import { Subject } from '../models/Subject.js';
import { TestAttempt } from '../models/TestAttempt.js';
import { objectIdSchema } from '../schemas/academic.schemas.js';
import { attemptAnswerSchema, attemptListQuerySchema, startTestSchema } from '../schemas/practice.schemas.js';
import { assertAttemptOwner, finalizeAttempt, serializeAttempt } from '../services/test-attempt.service.js';
import { HttpError } from '../utils/http.js';

function requireStudent(req: Request) {
  const user = req.currentUser;
  if (!user || user.role !== 'student') throw new HttpError(403, 'Student access is required.');
  return user;
}

export async function startAttempt(req: Request, res: Response): Promise<void> {
  const student = requireStudent(req);
  const { mockTestId } = startTestSchema.parse(req.body);
  const test = await MockTest.findById(mockTestId);
  if (!test) throw new HttpError(404, 'Mock test not found.');

  const subject = await Subject.findById(test.subject);
  if (!subject || subject.semester !== student.semester) throw new HttpError(404, 'Mock test not found.');

  const existing = await TestAttempt.findOne({ student: student._id, mockTest: test._id, status: 'in_progress' });
  if (existing) {
    if (Date.now() >= existing.expiresAt.getTime()) await finalizeAttempt(existing, 'expired');
    else {
      res.status(200).json(serializeAttempt(existing));
      return;
    }
  }
  if (!test.isPublished) throw new HttpError(404, 'Mock test not found.');

  const questions = await Question.find({ _id: { $in: test.questionIds } });
  const questionsById = new Map(questions.map((question) => [question._id.toString(), question]));
  const ordered = test.questionIds.map((id) => questionsById.get(id.toString()));
  if (ordered.some((question) => !question || question.type !== 'mcq' || question.correctOptionIndex === undefined)) {
    throw new HttpError(409, 'This mock test contains a question that is no longer available. Contact the administrator.');
  }

  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + test.durationMinutes * 60_000);
  const questionSnapshot = ordered.map((question) => ({
    questionId: question!._id,
    topic: question!.topic,
    statement: question!.statement,
    options: question!.options,
    correctOptionIndex: question!.correctOptionIndex!,
    explanation: question!.explanation,
    marks: question!.marks
  }));
  const answers = questionSnapshot.map((question) => ({
    questionId: question.questionId,
    selectedOptionIndex: null,
    markedForReview: false
  }));

  try {
    const attempt = await TestAttempt.create({
      student: student._id,
      mockTest: test._id,
      subject: subject._id,
      testTitle: test.title,
      durationMinutes: test.durationMinutes,
      startedAt,
      expiresAt,
      status: 'in_progress',
      questionSnapshot,
      answers
    });
    res.status(201).json(serializeAttempt(attempt));
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      const activeAttempt = await TestAttempt.findOne({ student: student._id, mockTest: test._id, status: 'in_progress' });
      if (activeAttempt) {
        res.status(200).json(serializeAttempt(activeAttempt));
        return;
      }
    }
    throw error;
  }
}

export async function getAttempt(req: Request, res: Response): Promise<void> {
  const student = requireStudent(req);
  const attemptId = objectIdSchema.parse(req.params.attemptId);
  const attempt = assertAttemptOwner(await TestAttempt.findById(attemptId), student._id.toString());
  if (attempt.status === 'in_progress' && Date.now() >= attempt.expiresAt.getTime()) {
    await finalizeAttempt(attempt, 'expired');
  }
  res.status(200).json(serializeAttempt(attempt));
}

export async function updateAttemptAnswer(req: Request, res: Response): Promise<void> {
  const student = requireStudent(req);
  const attemptId = objectIdSchema.parse(req.params.attemptId);
  const input = attemptAnswerSchema.parse(req.body);
  const attempt = assertAttemptOwner(await TestAttempt.findById(attemptId), student._id.toString());

  if (attempt.status !== 'in_progress') {
    throw new HttpError(409, 'This test has been submitted. Answers are locked.');
  }
  if (Date.now() >= attempt.expiresAt.getTime()) {
    await finalizeAttempt(attempt, 'expired');
    throw new HttpError(409, 'The test timer has expired. Answers are locked.');
  }

  const snapshot = attempt.questionSnapshot.find((question) => question.questionId.toString() === input.questionId);
  if (!snapshot) throw new HttpError(400, 'This question is not part of the test.');
  if (input.selectedOptionIndex !== undefined && input.selectedOptionIndex !== null && input.selectedOptionIndex >= snapshot.options.length) {
    throw new HttpError(400, 'The selected option is not valid for this question.');
  }

  const update: Record<string, unknown> = {};
  if (input.selectedOptionIndex !== undefined) update['answers.$.selectedOptionIndex'] = input.selectedOptionIndex;
  if (input.markedForReview !== undefined) update['answers.$.markedForReview'] = input.markedForReview;
  const updated = await TestAttempt.findOneAndUpdate(
    {
      _id: attempt._id,
      student: student._id,
      status: 'in_progress',
      expiresAt: { $gt: new Date() },
      'answers.questionId': new Types.ObjectId(input.questionId)
    },
    { $set: update },
    { returnDocument: 'after', runValidators: true }
  );

  if (!updated) {
    const latest = await TestAttempt.findOne({ _id: attempt._id, student: student._id });
    if (latest?.status === 'in_progress' && Date.now() >= latest.expiresAt.getTime()) {
      await finalizeAttempt(latest, 'expired');
    }
    throw new HttpError(409, 'The test is no longer accepting answer changes.');
  }

  const saved = updated.answers.find((answer) => answer.questionId.toString() === input.questionId);
  res.status(200).json({
    answer: {
      questionId: input.questionId,
      selectedOptionIndex: saved?.selectedOptionIndex ?? null,
      markedForReview: saved?.markedForReview ?? false
    }
  });
}

export async function submitAttempt(req: Request, res: Response): Promise<void> {
  const student = requireStudent(req);
  const attemptId = objectIdSchema.parse(req.params.attemptId);
  const attempt = assertAttemptOwner(await TestAttempt.findById(attemptId), student._id.toString());
  if (attempt.status === 'in_progress') {
    const status = Date.now() >= attempt.expiresAt.getTime() ? 'expired' : 'submitted';
    await finalizeAttempt(attempt, status);
  }
  res.status(200).json(serializeAttempt(attempt));
}

export async function listMyAttempts(req: Request, res: Response): Promise<void> {
  const student = requireStudent(req);
  const { page, limit } = attemptListQuerySchema.parse(req.query);
  const now = new Date();
  const overdueAttempts = await TestAttempt.find({
    student: student._id,
    status: 'in_progress',
    expiresAt: { $lte: now }
  });
  await Promise.all(overdueAttempts.map((attempt) => finalizeAttempt(attempt, 'expired')));

  const filter = { student: student._id };
  const [attempts, total] = await Promise.all([
    TestAttempt.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    TestAttempt.countDocuments(filter)
  ]);
  res.status(200).json({
    items: attempts.map((attempt) => ({
      id: attempt._id.toString(),
      mockTestId: attempt.mockTest.toString(),
      subjectId: attempt.subject.toString(),
      testTitle: attempt.testTitle,
      status: attempt.status,
      startedAt: attempt.startedAt.toISOString(),
      submittedAt: attempt.submittedAt?.toISOString() ?? null,
      totalMarks: attempt.totalMarks,
      obtainedMarks: attempt.obtainedMarks,
      correctCount: attempt.correctCount,
      incorrectCount: attempt.incorrectCount,
      unattemptedCount: attempt.unattemptedCount
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  });
}
