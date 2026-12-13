import type { Request, Response } from 'express';
import { ExamSchedule, type ExamScheduleDocument } from '../models/ExamSchedule.js';
import { Subject, type SubjectDocument } from '../models/Subject.js';
import { examScheduleCreateSchema, examScheduleListQuerySchema, examScheduleUpdateSchema } from '../schemas/exam-schedule.schemas.js';
import { objectIdSchema } from '../schemas/academic.schemas.js';
import { HttpError } from '../utils/http.js';

function toExamScheduleDto(schedule: ExamScheduleDocument, subject?: SubjectDocument | null) {
  return {
    id: schedule._id.toString(),
    subjectId: schedule.subject.toString(),
    subject: subject ? {
      id: subject._id.toString(),
      name: subject.name,
      code: subject.code,
      semester: subject.semester
    } : null,
    title: schedule.title,
    examType: schedule.examType,
    startAt: schedule.startAt.toISOString(),
    durationMinutes: schedule.durationMinutes,
    venue: schedule.venue ?? '',
    description: schedule.description ?? '',
    createdAt: schedule.createdAt?.toISOString() ?? null,
    updatedAt: schedule.updatedAt?.toISOString() ?? null
  };
}

async function findScheduleSubject(subjectId: string): Promise<SubjectDocument> {
  const subject = await Subject.findById(subjectId);
  if (!subject) throw new HttpError(404, 'Subject not found.');
  return subject;
}

export async function listExamSchedules(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const query = examScheduleListQuerySchema.parse(req.query);
  const filter: Record<string, unknown> = {};

  if (user.role === 'student') {
    const allowedSubjects = await Subject.find({ semester: user.semester ?? -1 }).select('_id');
    const allowedIds = allowedSubjects.map((subject) => subject._id);
    filter.subject = query.subjectId
      ? allowedIds.some((id) => id.toString() === query.subjectId) ? query.subjectId : { $in: [] }
      : { $in: allowedIds };
  } else if (query.subjectId) {
    filter.subject = query.subjectId;
  }

  if (query.period === 'upcoming') filter.startAt = { $gte: new Date() };
  if (query.period === 'past') filter.startAt = { $lt: new Date() };

  const sort = query.period === 'past' ? { startAt: -1 as const, _id: -1 as const } : { startAt: 1 as const, _id: 1 as const };
  const [schedules, total] = await Promise.all([
    ExamSchedule.find(filter as never)
      .sort(sort)
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    ExamSchedule.countDocuments(filter as never)
  ]);
  const subjectIds = [...new Set(schedules.map((schedule) => schedule.subject.toString()))];
  const subjects = subjectIds.length ? await Subject.find({ _id: { $in: subjectIds } }) : [];
  const subjectById = new Map(subjects.map((subject) => [subject._id.toString(), subject]));

  res.status(200).json({
    items: schedules.map((schedule) => toExamScheduleDto(schedule, subjectById.get(schedule.subject.toString()) ?? null)),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  });
}

export async function createExamSchedule(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const input = examScheduleCreateSchema.parse(req.body);
  const subject = await findScheduleSubject(input.subjectId);
  const schedule = await ExamSchedule.create({
    subject: subject._id,
    title: input.title,
    examType: input.examType,
    startAt: input.startAt,
    durationMinutes: input.durationMinutes,
    venue: input.venue,
    description: input.description,
    createdBy: user._id
  });
  res.status(201).json({ schedule: toExamScheduleDto(schedule, subject) });
}

export async function updateExamSchedule(req: Request, res: Response): Promise<void> {
  const scheduleId = objectIdSchema.parse(req.params.scheduleId);
  const existing = await ExamSchedule.findById(scheduleId);
  if (!existing) throw new HttpError(404, 'Exam schedule not found.');
  const patch = examScheduleUpdateSchema.parse(req.body);
  const subject = await findScheduleSubject(patch.subjectId ?? existing.subject.toString());

  const schedule = await ExamSchedule.findByIdAndUpdate(scheduleId, {
    subject: subject._id,
    title: patch.title ?? existing.title,
    examType: patch.examType ?? existing.examType,
    startAt: patch.startAt ?? existing.startAt,
    durationMinutes: patch.durationMinutes ?? existing.durationMinutes,
    venue: patch.venue ?? existing.venue,
    description: patch.description ?? existing.description
  }, { returnDocument: 'after', runValidators: true });
  if (!schedule) throw new HttpError(404, 'Exam schedule not found.');
  res.status(200).json({ schedule: toExamScheduleDto(schedule, subject) });
}

export async function deleteExamSchedule(req: Request, res: Response): Promise<void> {
  const scheduleId = objectIdSchema.parse(req.params.scheduleId);
  const schedule = await ExamSchedule.findById(scheduleId);
  if (!schedule) throw new HttpError(404, 'Exam schedule not found.');
  await schedule.deleteOne();
  res.status(204).send();
}
