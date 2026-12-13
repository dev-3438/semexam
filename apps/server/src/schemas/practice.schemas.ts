import { z } from 'zod';
import { objectIdSchema } from './academic.schemas.js';
import { QUESTION_DIFFICULTIES, QUESTION_TYPES } from '../models/Question.js';

const questionShape = {
  subjectId: objectIdSchema,
  unitId: objectIdSchema,
  topicId: objectIdSchema,
  statement: z.string().trim().min(5).max(5000),
  type: z.enum(QUESTION_TYPES),
  options: z.array(z.string().trim().min(1).max(500)).max(6).optional(),
  correctOptionIndex: z.coerce.number().int().min(0).max(5).optional(),
  correctAnswer: z.string().trim().max(3000).optional(),
  explanation: z.string().trim().max(4000).optional(),
  marks: z.coerce.number().min(0.5).max(100),
  difficulty: z.enum(QUESTION_DIFFICULTIES)
};

export const questionCreateSchema = z.object(questionShape).strict().superRefine((value, context) => {
  if (value.type === 'mcq') {
    if (!value.options || value.options.length < 2) {
      context.addIssue({ code: 'custom', path: ['options'], message: 'MCQs need between 2 and 6 options.' });
    } else {
      const normalizedOptions = value.options.map((option) => option.toLowerCase());
      if (new Set(normalizedOptions).size !== normalizedOptions.length) {
        context.addIssue({ code: 'custom', path: ['options'], message: 'MCQ options must be unique.' });
      }
      if (value.correctOptionIndex === undefined || value.correctOptionIndex >= value.options.length) {
        context.addIssue({ code: 'custom', path: ['correctOptionIndex'], message: 'Select a correct option from the provided choices.' });
      }
    }
  } else {
    if (!value.correctAnswer?.trim()) {
      context.addIssue({ code: 'custom', path: ['correctAnswer'], message: 'Provide a model answer for this question.' });
    }
    if (value.options?.length) {
      context.addIssue({ code: 'custom', path: ['options'], message: 'Options are only used for multiple-choice questions.' });
    }
    if (value.correctOptionIndex !== undefined) {
      context.addIssue({ code: 'custom', path: ['correctOptionIndex'], message: 'Correct option is only used for multiple-choice questions.' });
    }
  }
});

export const questionUpdateSchema = z.object(questionShape).partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one field to update.' }
);

export const questionListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  subjectId: objectIdSchema.optional(),
  unitId: objectIdSchema.optional(),
  topicId: objectIdSchema.optional(),
  type: z.enum(QUESTION_TYPES).optional(),
  difficulty: z.enum(QUESTION_DIFFICULTIES).optional()
}).strict();

const mockTestShape = {
  subjectId: objectIdSchema,
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional(),
  instructions: z.string().trim().min(2).max(4000),
  durationMinutes: z.coerce.number().int().min(1).max(240),
  questionIds: z.array(objectIdSchema).min(1).max(100),
  isPublished: z.boolean()
};

export const mockTestCreateSchema = z.object({
  ...mockTestShape,
  isPublished: z.boolean().default(false)
}).strict().refine((value) => new Set(value.questionIds).size === value.questionIds.length, {
  path: ['questionIds'],
  message: 'A question can only appear once in a mock test.'
});

export const mockTestUpdateSchema = z.object(mockTestShape).partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one field to update.' }
).refine((value) => !value.questionIds || new Set(value.questionIds).size === value.questionIds.length, {
  path: ['questionIds'],
  message: 'A question can only appear once in a mock test.'
});

export const mockTestListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  subjectId: objectIdSchema.optional()
}).strict();

export const startTestSchema = z.object({ mockTestId: objectIdSchema }).strict();

export const attemptListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
}).strict();

export const attemptAnswerSchema = z.object({
  questionId: objectIdSchema,
  selectedOptionIndex: z.union([z.number().int().min(0).max(5), z.null()]).optional(),
  markedForReview: z.boolean().optional()
}).strict().refine(
  (value) => value.selectedOptionIndex !== undefined || value.markedForReview !== undefined,
  { message: 'Provide an answer or review flag to update.' }
);

export type QuestionCreateInput = z.infer<typeof questionCreateSchema>;
export type QuestionUpdateInput = z.infer<typeof questionUpdateSchema>;
export type MockTestCreateInput = z.infer<typeof mockTestCreateSchema>;
export type MockTestUpdateInput = z.infer<typeof mockTestUpdateSchema>;
