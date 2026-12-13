import { z } from 'zod';
import { MATERIAL_CATEGORIES } from '../models/StudyMaterial.js';
import { objectIdSchema } from './academic.schemas.js';

export const materialCreateSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).optional(),
  subjectId: objectIdSchema,
  unitId: objectIdSchema.optional(),
  category: z.enum(MATERIAL_CATEGORIES)
}).strict();

export const materialListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  subjectId: objectIdSchema.optional(),
  unitId: objectIdSchema.optional(),
  category: z.enum(MATERIAL_CATEGORIES).optional()
}).strict();
