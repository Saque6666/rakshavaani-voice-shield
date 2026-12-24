'use strict';
/* Vercel adapter test: drive api/index.js through a real local HTTP
   server (the same way Vercel invokes the handler) and prove the
   pages + APIs work end to end, with /tmp-backed (ephemeral) storage. */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.VOICE_SHIELD_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-test-'));
const handler = require('../api/index');

let base;
let server;
test.before(async () => {
  server = http.createServer((req, res) => handler(req, res));
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());
async function get(p) { const r = await fetch(base + p); return { status: r.status, body: await r.text() }; }
async function post(p, obj) {
  const r = await fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(obj) });
  return { status: r.status, body: await r.json() };
}

test('vercel adapter: homepage, health, taxonomy', async () => {
  const home = await get('/');
  assert.equal(home.status, 200);
  assert.match(home.body, /Voice Shield/);
  const h = await get('/api/health');
  assert.equal(h.status, 200);
  const hj = JSON.parse(h.body);
  assert.equal(hj.ok, true);
  assert.equal(hj.storage, 'ephemeral-tmp');
  assert.equal(hj.relaySupported, false);
  const tax = await get('/api/taxonomy');
  assert.equal(tax.status, 200);
  assert.ok(JSON.parse(tax.body).length >= 18);
});

test('vercel adapter: simulated call S01 then history', async () => {
  const call = await post('/api/call', { script: 'S01' });
  assert.equal(call.status, 200);
  assert.equal(call.body.verdict, 'scam');
  const history = await get('/history');
  assert.equal(history.status, 200);
  const calls = await get('/api/calls');
  assert.equal(calls.status, 200);
  assert.ok(JSON.parse(calls.body).some((c) => c.id === call.body.id));
});
