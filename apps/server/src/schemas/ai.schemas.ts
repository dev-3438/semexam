import { z } from 'zod';
import { objectIdSchema } from './academic.schemas.js';

export const tutorHistoryMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(3000)
}).strict();

export const doubtQuestionSchema = z.object({
  subjectId: objectIdSchema,
  unitId: objectIdSchema.optional(),
  question: z.string().trim().min(4).max(2000),
  history: z.array(tutorHistoryMessageSchema).max(8).default([])
}).strict();

export type DoubtQuestionInput = z.infer<typeof doubtQuestionSchema>;
