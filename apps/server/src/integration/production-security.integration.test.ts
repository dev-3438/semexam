import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';

process.env.NODE_ENV = 'production';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/semester_ai_production_config_test';
process.env.JWT_SECRET = 'production-config-test-secret-with-more-than-32-characters';
process.env.CLIENT_ORIGIN = 'https://semester-ai.example.edu';

const { default: app } = await import('../app.js');

test('production API allows its configured frontend origin and sets secure cross-origin cookies', async () => {
  assert.equal(app.get('trust proxy'), 1);
  const logout = await request(app)
    .post('/api/auth/logout')
    .set('Origin', 'https://semester-ai.example.edu');
  assert.equal(logout.status, 200);
  const cookie = logout.headers['set-cookie']?.[0] ?? '';
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /Secure/i);
  assert.match(cookie, /SameSite=None/i);
  assert.match(cookie, /Expires=/i);
  assert.equal(logout.headers['access-control-allow-origin'], 'https://semester-ai.example.edu');
  assert.equal(logout.headers['access-control-allow-credentials'], 'true');
});

test('production API rejects missing or untrusted write origins and answers trusted preflights', async () => {
  const missingOrigin = await request(app).post('/api/auth/logout');
  assert.equal(missingOrigin.status, 403);

  const untrustedOrigin = await request(app)
    .post('/api/auth/logout')
    .set('Origin', 'https://malicious.example');
  assert.equal(untrustedOrigin.status, 403);

  const preflight = await request(app)
    .options('/api/auth/login')
    .set('Origin', 'https://semester-ai.example.edu')
    .set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'content-type');
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers['access-control-allow-origin'], 'https://semester-ai.example.edu');
  assert.equal(preflight.headers['access-control-allow-credentials'], 'true');
});
