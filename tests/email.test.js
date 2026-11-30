import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/send-responses.js';

const originalFetch = globalThis.fetch;
const originalKey = process.env.RESEND_API_KEY;
const originalFrom = process.env.STUDY_EMAIL_FROM;
afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const [key, value] of [['RESEND_API_KEY', originalKey], ['STUDY_EMAIL_FROM', originalFrom]]) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});
const payload = { participantId: 'a5a50dba-c589-4fb8-a023-29235dc9c9d0', submissionId: 'dba20dba-c589-4fb8-a023-29235dc9c9d0', submittedAt: '2026-01-01T00:00:00.000Z', answers: { agents: ['Codex'], trust: 6, fit: 'Review changes' } };
async function request(body = payload, method = 'POST', headers = {}) {
  const result = { headers: {}, setHeader(k,v){this.headers[k]=v}, status(s){this.code=s;return this}, json(b){this.body=b;return this} };
  await handler({ method, headers, body }, result);
  return result;
}
function configure() { process.env.RESEND_API_KEY='test-key'; process.env.STUDY_EMAIL_FROM='Study <study@example.com>'; }

test('rejects wrong method, malformed input, and cross-site requests', async () => {
  assert.equal((await request(payload, 'GET')).code,405);
  assert.equal((await request('{')).code,400);
  assert.equal((await request({ ...payload, participantId: 'invalid' })).code,400);
  assert.equal((await request(payload, 'POST', {'sec-fetch-site':'cross-site'})).code,403);
});
test('reports missing configuration without claiming delivery', async () => {
  delete process.env.RESEND_API_KEY;
  assert.equal((await request()).code,503);
});
test('sends to fixed recipient, preserves subject, attaches identified responses, and deduplicates retries', async () => {
  configure();const calls=[];
  globalThis.fetch=async (url,options)=>{calls.push({url,options});return {ok:true}};
  assert.equal((await request()).body.success,true);
  await request();
  const email=JSON.parse(calls[0].options.body);
  assert.deepEqual(email.to,['ronaldotruong2003@gmail.com']);
  assert.equal(email.subject,'PageGuide Terminal Study Responses');
  assert.ok(email.text.includes(payload.participantId));
  assert.deepEqual(JSON.parse(Buffer.from(email.attachments[0].content,'base64')),payload);
  assert.equal(calls[0].options.headers['Idempotency-Key'],calls[1].options.headers['Idempotency-Key']);
});
test('provider failures and network errors are retryable failures', async () => {
  configure();globalThis.fetch=async()=>({ok:false});
  assert.equal((await request()).code,502);
  globalThis.fetch=async()=>{throw new Error('offline')};
  assert.equal((await request()).code,502);
});
