import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import request from 'supertest';
import { createMutationOriginGuard } from './origin.middleware.js';

const allowedOrigins = new Set(['https://semester-ai.example.edu']);
const app = express();
app.use(createMutationOriginGuard(allowedOrigins));
app.post('/write', (_req, res) => res.status(204).send());
app.get('/read', (_req, res) => res.status(200).json({ ok: true }));

test('production origin guard allows the configured frontend and blocks untrusted or missing write origins', async () => {
  const allowed = await request(app).post('/write').set('Origin', 'https://semester-ai.example.edu');
  assert.equal(allowed.status, 204);

  const untrusted = await request(app).post('/write').set('Origin', 'https://malicious.example').send({});
  assert.equal(untrusted.status, 403);

  const missing = await request(app).post('/write').send({});
  assert.equal(missing.status, 403);
});

test('read-only requests are not blocked by the mutation origin guard', async () => {
  const response = await request(app).get('/read');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { ok: true });
});
