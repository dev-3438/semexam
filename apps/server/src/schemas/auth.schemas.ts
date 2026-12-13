import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(10, 'Password must contain at least 10 characters.')
  .max(72, 'Password must contain no more than 72 characters.')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
    message: 'Password must be no more than 72 bytes when encoded.'
  });

const emailSchema = z
  .string()
  .trim()
  .email('Enter a valid email address.')
  .max(254)
  .transform((value) => value.toLowerCase());

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    email: emailSchema,
    password: passwordSchema,
    branch: z.string().trim().min(2).max(100),
    semester: z.coerce.number().int().min(1).max(12),
    college: z.string().trim().min(2).max(160)
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string()
      .min(1, 'Password is required.')
      .max(72, 'Password must contain no more than 72 characters.')
      .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
        message: 'Password must be no more than 72 bytes when encoded.'
      })
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
