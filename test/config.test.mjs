import test from 'node:test';
import assert from 'node:assert/strict';
import { readConfig } from '../scripts/config.mjs';

const valid = {
  PORT: '5173', WHATSAPP_NUMBER: '59899553986',
  BACKEND_API_URL: 'http://127.0.0.1:3001/api/v1', TURNSTILE_SITE_KEY: 'public-key',
};

test('requires a public backend URL and site key', () => {
  assert.equal(readConfig(valid).backendApiUrl, valid.BACKEND_API_URL);
  assert.equal(readConfig({ ...valid, BACKEND_API_URL: 'https://example.com/api/v1/' }).backendApiUrl, 'https://example.com/api/v1');
  assert.throws(() => readConfig({ ...valid, TURNSTILE_SITE_KEY: '' }), /TURNSTILE_SITE_KEY/);
  assert.throws(() => readConfig({ ...valid, BACKEND_API_URL: 'x' }), /BACKEND_API_URL/);
  assert.throws(() => readConfig({ ...valid, NODE_ENV: 'production' }), /HTTPS/);
});

test('keeps presentation switches', () => {
  assert.equal(readConfig({ ...valid, ENABLE_MAP: 'true' }).enableMap, true);
  assert.equal(readConfig({ ...valid, ENABLE_MESSAGE: 'true' }).enableMessage, true);
});
