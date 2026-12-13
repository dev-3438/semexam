import type { Request as ExpressRequest, Response as ExpressResponse } from 'express';
import { Subject } from '../models/Subject.js';
import { ExamSchedule } from '../models/ExamSchedule.js';
import { MockTest } from '../models/MockTest.js';
import { Question } from '../models/Question.js';
import { TestAttempt } from '../models/TestAttempt.js';
import { StudentProgress } from '../models/StudentProgress.js';
import { StudyMaterial } from '../models/StudyMaterial.js';
import { deletePdf } from '../config/cloudinary.js';
import { Topic } from '../models/Topic.js';
import { Unit } from '../models/Unit.js';
import {
  objectIdSchema,
  subjectCreateSchema,
  subjectListQuerySchema,
  subjectUpdateSchema
} from '../schemas/academic.schemas.js';
import { getSubjectTreeById, toSubjectDto } from '../services/academic.service.js';
import { HttpError } from '../utils/http.js';

export async function listSubjects(req: ExpressRequest, res: ExpressResponse): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const query = subjectListQuerySchema.parse(req.query);
  const filter: {
    semester?: number;
    $or?: Array<{
      name?: { $regex: string; $options: 'i' };
      code?: { $regex: string; $options: 'i' };
    }>;
  } = {};

  if (user.role === 'student') {
    filter.semester = user.semester ?? -1;
  } else if (query.semester) {
    filter.semester = query.semester;
  }

  if (query.search) {
    const escapedSearch = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: escapedSearch, $options: 'i' } },
      { code: { $regex: escapedSearch, $options: 'i' } }
    ];
  }

  const [subjects, total] = await Promise.all([
    Subject.find(filter as never)
      .sort({ semester: 1, name: 1, code: 1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    Subject.countDocuments(filter as never)
  ]);

  res.status(200).json({
    items: subjects.map(toSubjectDto),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  });
}

export async function getSubject(req: ExpressRequest, res: ExpressResponse): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const subjectId = objectIdSchema.parse(req.params.subjectId);
  const details = await getSubjectTreeById(subjectId, user);
  res.status(200).json(details);
}

export async function createSubject(req: ExpressRequest, res: ExpressResponse): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const input = subjectCreateSchema.parse(req.body);
  const subject = await Subject.create({ ...input, createdBy: user._id });
  res.status(201).json({ subject: toSubjectDto(subject) });
}

export async function updateSubject(req: ExpressRequest, res: ExpressResponse): Promise<void> {
  const subjectId = objectIdSchema.parse(req.params.subjectId);
  const input = subjectUpdateSchema.parse(req.body);
  const subject = await Subject.findByIdAndUpdate(subjectId, input, {
    returnDocument: 'after',
    runValidators: true
  });
  if (!subject) throw new HttpError(404, 'Subject not found.');
  res.status(200).json({ subject: toSubjectDto(subject) });
}

export async function deleteSubject(req: ExpressRequest, res: ExpressResponse): Promise<void> {
  const subjectId = objectIdSchema.parse(req.params.subjectId);
  const subject = await Subject.findById(subjectId);
  if (!subject) throw new HttpError(404, 'Subject not found.');
  if (await TestAttempt.exists({ subject: subject._id })) {
    throw new HttpError(409, 'This subject has saved mock-test attempts and cannot be deleted.');
  }
  if (await ExamSchedule.exists({ subject: subject._id })) {
    throw new HttpError(409, 'Delete or reassign this subject’s exam schedules before deleting the subject.');
  }

  // Clean up external files before deleting their metadata and syllabus parents.
  const materials = await StudyMaterial.find({ subject: subject._id });
  for (const material of materials) {
    await deletePdf(material.cloudinaryPublicId);
  }
  await StudyMaterial.deleteMany({ subject: subject._id });
  await MockTest.deleteMany({ subject: subject._id });
  await Question.deleteMany({ subject: subject._id });
  await StudentProgress.deleteMany({ subject: subject._id });
  await Topic.deleteMany({ subject: subject._id });
  await Unit.deleteMany({ subject: subject._id });
  await subject.deleteOne();
  res.status(204).send();
}
