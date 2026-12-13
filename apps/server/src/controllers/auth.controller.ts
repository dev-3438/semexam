import bcrypt from 'bcrypt';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getSessionCookieOptions } from '../config/session-cookie.js';
import { User, type UserDocument } from '../models/User.js';
import { loginSchema, registerSchema } from '../schemas/auth.schemas.js';
import { HttpError } from '../utils/http.js';

export const AUTH_COOKIE_NAME = 'semester_ai_session';

const BCRYPT_HASH_PATTERN = /^\$2[ab]\$(?:0[4-9]|[12]\d|3[01])\$[./A-Za-z0-9]{53}$/;

function isValidLoginPassword(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && Buffer.byteLength(value, 'utf8') <= 72;
}

function isBcryptHash(value: unknown): value is string {
  return typeof value === 'string' && BCRYPT_HASH_PATTERN.test(value);
}

function serializeUser(user: UserDocument) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    branch: user.branch ?? null,
    semester: user.semester ?? null,
    college: user.college ?? null,
    createdAt: user.createdAt?.toISOString() ?? null
  };
}

function establishSession(res: Response, user: UserDocument): void {
  const token = jwt.sign(
    { sub: user._id.toString() },
    env.JWT_SECRET,
    { expiresIn: env.JWT_TTL_DAYS * 24 * 60 * 60 }
  );
  res.cookie(AUTH_COOKIE_NAME, token, getSessionCookieOptions(env.NODE_ENV, env.JWT_TTL_DAYS));
}

export async function register(req: Request, res: Response): Promise<void> {
  const input = registerSchema.parse(req.body);
  const existingUser = await User.exists({ email: input.email });

  if (existingUser) {
    throw new HttpError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);
  const user = await User.create({
    fullName: input.fullName,
    email: input.email,
    passwordHash,
    branch: input.branch,
    semester: input.semester,
    college: input.college,
    role: 'student'
  });

  establishSession(res, user);
  res.status(201).json({ user: serializeUser(user) });
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = loginSchema.parse(req.body);
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  const submittedPassword = input.password;
  const storedPasswordHash: unknown = user?.passwordHash;
  const passwordMatches = user && isValidLoginPassword(submittedPassword) && isBcryptHash(storedPasswordHash)
    ? await bcrypt.compare(submittedPassword, storedPasswordHash)
    : false;

  if (!user || !passwordMatches) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }

  if (!user.isActive) {
    throw new HttpError(403, 'This account is currently disabled. Contact your administrator.');
  }

  establishSession(res, user);
  res.status(200).json({ user: serializeUser(user) });
}

export function getCurrentUser(req: Request, res: Response): void {
  if (!req.currentUser) {
    throw new HttpError(401, 'Authentication is required.');
  }

  res.status(200).json({ user: serializeUser(req.currentUser) });
}

export function logout(_req: Request, res: Response): void {
  const cookieOptions = getSessionCookieOptions(env.NODE_ENV, env.JWT_TTL_DAYS);
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: cookieOptions.httpOnly,
    secure: cookieOptions.secure,
    sameSite: cookieOptions.sameSite,
    path: cookieOptions.path
  });
  res.status(200).json({ message: 'You have been signed out.' });
}
