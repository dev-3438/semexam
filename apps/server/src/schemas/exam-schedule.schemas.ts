import { z } from 'zod';
import { EXAM_TYPES } from '../models/ExamSchedule.js';
import { objectIdSchema } from './academic.schemas.js';

const scheduleShape = {
  subjectId: objectIdSchema,
  title: z.string().trim().min(2).max(160),
  examType: z.enum(EXAM_TYPES),
  startAt: z.string().datetime({ offset: true }).transform((value) => new Date(value)),
  durationMinutes: z.coerce.number().int().min(1).max(600),
  venue: z.string().trim().max(240).optional(),
  description: z.string().trim().max(2000).optional()
};

export const examScheduleCreateSchema = z.object({
  ...scheduleShape,
  durationMinutes: scheduleShape.durationMinutes.default(180)
}).strict();

export const examScheduleUpdateSchema = z.object(scheduleShape).partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one field to update.' }
);

export const examScheduleListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  subjectId: objectIdSchema.optional(),
  period: z.enum(['all', 'upcoming', 'past']).default('all')
}).strict();

export type ExamScheduleCreateInput = z.infer<typeof examScheduleCreateSchema>;
export type ExamScheduleUpdateInput = z.infer<typeof examScheduleUpdateSchema>;
