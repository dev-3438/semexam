import type { Request, Response } from 'express';
import { StudentProgress } from '../models/StudentProgress.js';
import { Subject } from '../models/Subject.js';
import { Topic } from '../models/Topic.js';
import { objectIdSchema, topicProgressSchema } from '../schemas/academic.schemas.js';
import { getStudentProgressOverview } from '../services/academic.service.js';
import { HttpError } from '../utils/http.js';

export async function getMyProgress(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const overview = await getStudentProgressOverview(user);
  res.status(200).json(overview);
}

export async function updateTopicProgress(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const topicId = objectIdSchema.parse(req.params.topicId);
  const { status } = topicProgressSchema.parse(req.body);

  const topic = await Topic.findById(topicId);
  if (!topic) throw new HttpError(404, 'Topic not found.');
  const subject = await Subject.findById(topic.subject);
  if (!subject || subject.semester !== user.semester) {
    throw new HttpError(404, 'Topic not found.');
  }

  const progress = await StudentProgress.findOneAndUpdate(
    { student: user._id, topic: topic._id },
    {
      $set: {
        subject: subject._id,
        unit: topic.unit,
        status
      },
      $setOnInsert: {
        student: user._id,
        topic: topic._id
      }
    },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({
    progress: {
      topicId: topic._id.toString(),
      status: progress.status,
      updatedAt: progress.updatedAt?.toISOString() ?? null
    }
  });
}
