import assert from 'node:assert/strict';
import test from 'node:test';
import { getSessionCookieOptions } from '../config/session-cookie.js';
import { loginSchema, registerSchema } from './auth.schemas.js';

const validRegistration = {
  fullName: 'Aarav Mehta',
  email: 'aarav@example.edu',
  password: 'semester-ready-2026',
  branch: 'Computer Science',
  semester: 4,
  college: 'North Campus College'
};

test('student registration accepts the required student fields and normalizes email', () => {
  const result = registerSchema.parse(validRegistration);
  assert.equal(result.email, 'aarav@example.edu');
  assert.equal(result.semester, 4);
});

test('public registration rejects role injection and unknown fields', () => {
  const result = registerSchema.safeParse({ ...validRegistration, role: 'admin' });
  assert.equal(result.success, false);
});

test('registration rejects out-of-range semesters and weak passwords', () => {
  assert.equal(registerSchema.safeParse({ ...validRegistration, semester: 13 }).success, false);
  assert.equal(registerSchema.safeParse({ ...validRegistration, password: 'short' }).success, false);
});

test('login normalizes email and accepts a valid credential shape', () => {
  const result = loginSchema.parse({ email: 'STUDENT@example.edu ', password: 'semester-ready-2026' });
  assert.equal(result.email, 'student@example.edu');
});

test('session cookies use local development flags and secure cross-origin production flags', () => {
  const development = getSessionCookieOptions('development', 7);
  assert.equal(development.httpOnly, true);
  assert.equal(development.secure, false);
  assert.equal(development.sameSite, 'lax');
  assert.equal(development.maxAge, 7 * 24 * 60 * 60 * 1000);

  const production = getSessionCookieOptions('production', 7);
  assert.equal(production.httpOnly, true);
  assert.equal(production.secure, true);
  assert.equal(production.sameSite, 'none');
});
