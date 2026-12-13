import type { RequestHandler } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, type UserRole } from '../models/User.js';
import { AUTH_COOKIE_NAME } from '../controllers/auth.controller.js';
import { asyncHandler, HttpError } from '../utils/http.js';

export const requireAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    throw new HttpError(401, 'Authentication is required.');
  }

  let decoded: string | JwtPayload;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again.');
  }

  if (typeof decoded === 'string' || typeof decoded.sub !== 'string') {
    throw new HttpError(401, 'Your session is invalid. Please sign in again.');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw new HttpError(401, 'Your session is no longer valid. Please sign in again.');
  }

  req.currentUser = user;
  next();
});

export function requireRole(...allowedRoles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.currentUser) {
      return next(new HttpError(401, 'Authentication is required.'));
    }
    if (!allowedRoles.includes(req.currentUser.role)) {
      return next(new HttpError(403, 'You do not have permission to access this resource.'));
    }
    return next();
  };
}
