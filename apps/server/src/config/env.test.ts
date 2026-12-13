import assert from 'node:assert/strict';
import test from 'node:test';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/semester_ai_env_config_test';
process.env.JWT_SECRET = 'test-environment-secret-long-enough-for-validation-123456';

const { environmentSchema } = await import('./env.js');

function productionConfig(clientOrigin: string) {
  return {
    NODE_ENV: 'production',
    MONGO_URI: 'mongodb+srv://user:password@cluster.example.net/semester-ai',
    JWT_SECRET: 'production-secret-that-is-long-and-generated-uniquely-123456',
    CLIENT_ORIGIN: clientOrigin
  };
}

test('production environment accepts an exact HTTPS frontend origin and a comma-separated allowlist', () => {
  assert.equal(environmentSchema.safeParse(productionConfig('https://semester-ai.vercel.app')).success, true);
  assert.equal(environmentSchema.safeParse(productionConfig('https://semester-ai.vercel.app, https://app.example.edu')).success, true);
  assert.equal(environmentSchema.safeParse(productionConfig('https://semester-ai.vercel.app/')).success, true);
});

test('production environment rejects missing, insecure, wildcard, and path-bearing frontend origins', () => {
  for (const origin of ['', 'http://semester-ai.vercel.app', 'https://*.vercel.app', 'https://app.example.edu/dashboard', 'not-a-url']) {
    assert.equal(environmentSchema.safeParse(productionConfig(origin)).success, false, `expected ${origin || 'empty origin'} to fail`);
  }
});

test('Mongo connection strings require an explicit database name instead of silently using test', () => {
  for (const uri of [
    'mongodb://127.0.0.1:27017',
    'mongodb://127.0.0.1:27017/',
    'mongodb+srv://user:password@cluster.example.net/'
  ]) {
    assert.equal(environmentSchema.safeParse({ ...productionConfig('https://semester-ai.vercel.app'), MONGO_URI: uri }).success, false);
  }

  const parsed = environmentSchema.safeParse({
    ...productionConfig('https://semester-ai.vercel.app'),
    MONGO_URI: 'mongodb://127.0.0.1:27017/semester_ai'
  });
  assert.equal(parsed.success, true);
  if (parsed.success) assert.equal(new URL(parsed.data.MONGO_URI).pathname, '/semester_ai');
});
