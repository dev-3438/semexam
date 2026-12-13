import { z } from 'zod';
import { TOPIC_PROGRESS_STATUSES } from '../models/StudentProgress.js';

const optionalDescription = z.string().trim().max(2000).optional();

export const subjectCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{1,19}$/),
  semester: z.coerce.number().int().min(1).max(12),
  description: optionalDescription
}).strict();

export const subjectUpdateSchema = subjectCreateSchema.partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one field to update.' }
);

export const unitCreateSchema = z.object({
  unitNumber: z.coerce.number().int().min(1).max(50),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1500).optional()
}).strict();

export const unitUpdateSchema = unitCreateSchema.partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one field to update.' }
);

export const topicCreateSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: optionalDescription
}).strict();

export const topicUpdateSchema = topicCreateSchema.partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one field to update.' }
);

export const topicProgressSchema = z.object({
  status: z.enum(TOPIC_PROGRESS_STATUSES)
}).strict();

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid resource id.');

export const subjectListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  semester: z.coerce.number().int().min(1).max(12).optional()
}).strict();

export type SubjectCreateInput = z.infer<typeof subjectCreateSchema>;
export type UnitCreateInput = z.infer<typeof unitCreateSchema>;
export type TopicCreateInput = z.infer<typeof topicCreateSchema>;
