import 'dotenv/config';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { connectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

const adminEnvironmentSchema = z.object({
  ADMIN_FULL_NAME: z.string().trim().min(2).max(100),
  ADMIN_EMAIL: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  ADMIN_PASSWORD: z
    .string()
    .min(12, 'Admin password must be at least 12 characters.')
    .max(72)
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72)
});

async function main(): Promise<void> {
  const parsed = adminEnvironmentSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error('Set ADMIN_FULL_NAME, ADMIN_EMAIL, and a strong ADMIN_PASSWORD in apps/server/.env.');
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exitCode = 1;
    return;
  }

  await connectDatabase();
  try {
    const existing = await User.findOne({ email: parsed.data.ADMIN_EMAIL });
    if (existing) {
      console.info('An account with this email already exists. No account was modified.');
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.ADMIN_PASSWORD, env.BCRYPT_ROUNDS);
    await User.create({
      fullName: parsed.data.ADMIN_FULL_NAME,
      email: parsed.data.ADMIN_EMAIL,
      passwordHash,
      role: 'admin',
      isActive: true
    });
    console.info(`Admin account created for ${parsed.data.ADMIN_EMAIL}.`);
  } finally {
    const mongoose = await import('mongoose');
    await mongoose.default.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('Admin bootstrap failed:', error);
  process.exitCode = 1;
});
