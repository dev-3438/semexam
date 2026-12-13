import 'dotenv/config';
import { z } from 'zod';

const mongoUriSchema = z.string().trim().min(1, 'MONGO_URI is required.').superRefine((value, context) => {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    context.addIssue({ code: 'custom', message: 'MONGO_URI must be a valid MongoDB connection string.' });
    return;
  }

  if (parsed.protocol !== 'mongodb:' && parsed.protocol !== 'mongodb+srv:') {
    context.addIssue({ code: 'custom', message: 'MONGO_URI must use mongodb:// or mongodb+srv://.' });
    return;
  }

  const encodedDatabaseName = parsed.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
  let databaseName: string;
  try {
    databaseName = decodeURIComponent(encodedDatabaseName).trim();
  } catch {
    context.addIssue({ code: 'custom', message: 'MONGO_URI contains an invalid database name.' });
    return;
  }

  if (!databaseName) {
    context.addIssue({ code: 'custom', message: 'Include an explicit database name in MONGO_URI; without one, MongoDB defaults to the test database.' });
  }
});

export const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGO_URI: mongoUriSchema,
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must contain at least 32 characters.'),
  JWT_TTL_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  CLOUDINARY_CLOUD_NAME: z.string().trim().default(''),
  CLOUDINARY_API_KEY: z.string().trim().default(''),
  CLOUDINARY_API_SECRET: z.string().trim().default(''),
  GEMINI_API_KEY: z.string().trim().default(''),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-3.8-flash')
}).superRefine((values, context) => {
  if (values.NODE_ENV !== 'production') return;

  const origins = values.CLIENT_ORIGIN.split(',').map((origin) => origin.trim().replace(/\/$/, '')).filter(Boolean);
  if (origins.length === 0) {
    context.addIssue({ code: 'custom', path: ['CLIENT_ORIGIN'], message: 'Set the exact HTTPS frontend origin for production.' });
    return;
  }

  for (const origin of origins) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      context.addIssue({ code: 'custom', path: ['CLIENT_ORIGIN'], message: `Invalid frontend origin: ${origin}` });
      continue;
    }
    if (parsed.protocol !== 'https:' || parsed.origin !== origin || origin.includes('*')) {
      context.addIssue({ code: 'custom', path: ['CLIENT_ORIGIN'], message: 'Production origins must be exact HTTPS origins without a path or wildcard.' });
    }
  }
});

const parsedEnvironment = environmentSchema.safeParse(process.env);

if (!parsedEnvironment.success) {
  console.error('Invalid server environment configuration:');
  for (const issue of parsedEnvironment.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsedEnvironment.data;
