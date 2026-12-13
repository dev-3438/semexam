import type { Request, Response } from 'express';
import { StudentProgress } from '../models/StudentProgress.js';
import { Question } from '../models/Question.js';
import { Topic, type TopicDocument } from '../models/Topic.js';
import { Unit } from '../models/Unit.js';
import { objectIdSchema, topicCreateSchema, topicUpdateSchema } from '../schemas/academic.schemas.js';
import { HttpError } from '../utils/http.js';

function toTopicDto(topic: TopicDocument | null) {
  if (!topic) return null;
  return {
    id: topic._id.toString(),
    subjectId: topic.subject.toString(),
    unitId: topic.unit.toString(),
    title: topic.title,
    description: topic.description ?? ''
  };
}

export async function createTopic(req: Request, res: Response): Promise<void> {
  const unitId = objectIdSchema.parse(req.params.unitId);
  const input = topicCreateSchema.parse(req.body);
  const unit = await Unit.findById(unitId);
  if (!unit) throw new HttpError(404, 'Unit not found.');

  const topic = await Topic.create({
    subject: unit.subject,
    unit: unit._id,
    ...input
  });
  res.status(201).json({ topic: toTopicDto(topic) });
}

export async function updateTopic(req: Request, res: Response): Promise<void> {
  const topicId = objectIdSchema.parse(req.params.topicId);
  const input = topicUpdateSchema.parse(req.body);
  const topic = await Topic.findByIdAndUpdate(topicId, input, {
    returnDocument: 'after',
    runValidators: true
  });
  if (!topic) throw new HttpError(404, 'Topic not found.');
  res.status(200).json({ topic: toTopicDto(topic) });
}

export async function deleteTopic(req: Request, res: Response): Promise<void> {
  const topicId = objectIdSchema.parse(req.params.topicId);
  const topic = await Topic.findById(topicId);
  if (!topic) throw new HttpError(404, 'Topic not found.');
  if (await Question.exists({ topic: topic._id })) {
    throw new HttpError(409, 'Remove or relocate this topic’s questions before deleting the topic.');
  }

  await StudentProgress.deleteMany({ topic: topic._id });
  await topic.deleteOne();
  res.status(204).send();
}
