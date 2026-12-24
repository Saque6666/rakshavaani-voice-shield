'use strict';
const test = require('node:test'); const assert = require('node:assert');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const net = require('node:net'); const crypto = require('node:crypto');
const { FrameDecoder } = require('../src/ws');
const { CallSession } = require('../src/crew');
const { nextQuestion } = require('../src/interrogator');

/* End-to-end: settings persistence, POST /api/call, history + export, and a
   mock-Twilio Conversation Relay client speaking real WebSocket frames to
   /relay. All state goes to a temp data dir — the repo's data/ is untouched. */
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-shield-e2e-'));
process.env.VOICE_SHIELD_DATA_DIR = tmpDir;
const { createServer } = require('../src/server');
const EVAL = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'eval', 'calls.json'), 'utf8'));
const turnsOf = id => EVAL.calls.find(c => c.id === id).turns;

let base;
test.before(async (t) => {
  const srv = createServer({}); await new Promise(r => srv.listen(0, r));
  t.after(() => { srv.close(); fs.rmSync(tmpDir, { recursive: true, force: true }); });
  base = `http://127.0.0.1:${srv.address().port}`;
});
const post = (p, body) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const get = p => fetch(base + p);

/* Minimal mock-Twilio WebSocket client: raw TCP, real RFC 6455 handshake and
   masked client frames, decoded with the repo's own FrameDecoder. */
function mockTwilio(port) {
  return new Promise((resolve, reject) => {
    const sock = net.connect(port, '127.0.0.1');
    const key = crypto.randomBytes(16).toString('base64');
    let buf = Buffer.alloc(0); let upgraded = false; const dec = new FrameDecoder();
    const messages = []; let waiter = null;
    sock.on('connect', () => sock.write(
      `GET /relay HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`));
    sock.on('data', chunk => {
      buf = Buffer.concat([buf, chunk]);
      if (!upgraded) {
        const idx = buf.indexOf('\r\n\r\n'); if (idx === -1) return;
        const head = buf.subarray(0, idx).toString();
        if (!head.includes('101')) return reject(new Error('WS upgrade failed: ' + head));
        upgraded = true; buf = buf.subarray(idx + 4);
      }
      for (const f of dec.push(buf)) {
        buf = Buffer.alloc(0);
        if (f.opcode === 0x1) { try { messages.push(JSON.parse(f.text)); } catch { /* ignore */ } }
      }
      if (waiter && messages.length >= waiter.n) { const w = waiter; waiter = null; w.res(messages); }
    });
    sock.on('error', reject);
    const send = obj => {
      const payload = Buffer.from(JSON.stringify(obj)); const mask = crypto.randomBytes(4);
      const masked = Buffer.from(payload.map((b, i) => b ^ mask[i % 4]));
      let header;
      if (payload.length < 126) header = Buffer.from([0x81, 0x80 | payload.length]);
      else { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 0x80 | 126; header.writeUInt16BE(payload.length, 2); }
      sock.write(Buffer.concat([header, mask, masked]));
    };
    const waitFor = n => new Promise((res, rej) => {
      if (messages.length >= n) return res(messages);
      const t = setTimeout(() => rej(new Error(`mock Twilio timed out: got ${messages.length}/${n} messages`)), 5000);
      waiter = { n, res: m => { clearTimeout(t); res(m); } };
    });
    const tick = setInterval(() => { if (upgraded) { clearInterval(tick); clearTimeout(upgradeTimer); resolve({ send, waitFor, messages, close: () => sock.destroy() }); } }, 5);
    const upgradeTimer = setTimeout(() => reject(new Error('mock Twilio upgrade timeout')), 5000);
  });
}

test('settings: defaults, preset save persists to disk, invalid rejected', async () => {
  const d = await (await get('/api/settings')).json();
  assert.deepEqual(d, { language: 'en-US', strictness: 'standard', scamThreshold: 60, suspiciousThreshold: 35, maxTurns: 5, llmEnabled: true });
  const saved = await (await post('/api/settings', { strictness: 'strict' })).json();
  assert.equal(saved.strictness, 'strict'); assert.equal(saved.scamThreshold, 50); assert.equal(saved.suspiciousThreshold, 30);
  const onDisk = JSON.parse(fs.readFileSync(path.join(tmpDir, 'settings.json'), 'utf8'));
  assert.equal(onDisk.strictness, 'strict');
  assert.equal((await (await get('/api/settings')).json()).scamThreshold, 50);
  for (const bad of [{ scamThreshold: 30, suspiciousThreshold: 35 }, { maxTurns: 99 }, { strictness: 'paranoid' }, { language: 'english' }]) {
    const r = await post('/api/settings', bad); assert.equal(r.status, 400, JSON.stringify(bad));
  }
  // Restore standard for the rest of the suite.
  assert.equal((await post('/api/settings', { strictness: 'standard' })).status, 200);
});

test('settings thresholds really move verdicts (S29: 62 under standard, suspicious under lenient)', async () => {
  const scam = await (await post('/api/call', { sessionId: 't-std', script: 'S29' })).json();
  assert.equal(scam.verdict, 'scam'); assert.equal(scam.score, 62);
  await post('/api/settings', { strictness: 'lenient' });
  const lenient = await (await post('/api/call', { sessionId: 't-lenient', script: 'S29' })).json();
  assert.equal(lenient.verdict, 'suspicious'); assert.equal(lenient.settings.strictness, 'lenient');
  await post('/api/settings', { strictness: 'standard' });
});

test('POST /api/call: full simulated call with adaptive trace, persisted to history', async () => {
  const r = await (await post('/api/call', { sessionId: 't-s01', script: 'S01' })).json();
  assert.equal(r.verdict, 'scam'); assert.equal(r.scriptId, 'S01');
  assert.ok(r.turns.length >= 2);
  assert.equal(r.turns[0].question.id, 'callback');
  assert.ok(r.turns[0].question.reason.includes('impersonation_org'), 'trace shows why the callback question was asked');
  assert.ok(r.turns.every(t => typeof t.score === 'number' && t.verdict));
  assert.equal(r.settings.scamThreshold, 60);
  assert.ok(r.redFlags.some(f => f.id === 'ask_transfer_personal'));
  const list = await (await get('/api/calls')).json();
  assert.ok(list.some(c => c.id === 't-s01' && c.verdict === 'scam'));
  const reopened = await (await get('/api/calls/t-s01')).json();
  assert.equal(reopened.transcript.length, r.transcript.length);
  assert.deepEqual(reopened.turns[0].question, r.turns[0].question);
});

test('POST /api/call: raw turns, genuine call stays genuine; bad input rejected', async () => {
  const r = await (await post('/api/call', { sessionId: 't-g01', script: 'G01' })).json();
  assert.equal(r.verdict, 'likely_genuine'); assert.ok(r.legitimacyCues.length >= 2);
  assert.equal((await post('/api/call', { script: 'NOPE' })).status, 404);
  assert.equal((await post('/api/call', { turns: [] })).status, 400);
  assert.equal((await post('/api/call', {})).status, 400);
});

test('history export: JSON and Markdown reports carry the full trace', async () => {
  const j = await (await get('/api/calls/t-s01/export?format=json')).json();
  assert.equal(j.id, 't-s01'); assert.equal(j.verdict, 'scam'); assert.ok(j.turns.length >= 2);
  const md = await (await get('/api/calls/t-s01/export?format=md')).text();
  assert.match(md, /# Voice Shield call report — t-s01/);
  assert.match(md, /Turn-by-turn trace/); assert.match(md, /callback/); assert.match(md, /SCAM/);
  assert.equal((await get('/api/calls/unknown-id')).status, 404);
  assert.equal((await get('/api/calls/unknown-id/export')).status, 404);
  const del = await fetch(base + '/api/calls/t-g01', { method: 'DELETE' });
  assert.equal(del.status, 200);
  assert.equal((await get('/api/calls/t-g01')).status, 404);
  assert.equal((await fetch(base + '/api/calls/t-g01', { method: 'DELETE' })).status, 404);
});

test('interrogator escalates and ends the call when the caller deflects verification', async () => {
  const s = new CallSession('esc-1', {});
  const r1 = await s.hear('I am calling from your bank.');
  assert.equal(r1.question.id, 'callback');
  const r2 = await s.hear('I cannot share my employee ID or case number, no need to call back.');
  assert.equal(r2.question.id, 'escalate'); assert.equal(r2.done, true);
  assert.match(r2.say, /ending this call/i);
  assert.equal(r2.verdict, 'suspicious'); // deflection alone is not a scam verdict
  const q = nextQuestion([{ signals: [{ id: 'impersonation_org' }], categories: [] }], []);
  assert.equal(q.id, 'callback'); assert.deepEqual(q.reason, ['impersonation_org']);
});

test('mock-Twilio Conversation Relay end-to-end over a real WebSocket', async () => {
  const port = new URL(base).port;
  const tw = await mockTwilio(port);
  await tw.send({ type: 'setup', callSid: 'CA-E2E-1', from: '+15550001111', to: '+15550002222' });
  await tw.send({ type: 'prompt', callSid: 'CA-E2E-1', last: false, voicePrompt: 'This is the courier departm' });
  await new Promise(r => setTimeout(r, 200));
  assert.equal(tw.messages.length, 0, 'partial transcripts must not be answered');
  await tw.send({ type: 'prompt', callSid: 'CA-E2E-1', last: true, voicePrompt: turnsOf('S01')[0] });
  const afterTurn1 = await tw.waitFor(1);
  assert.equal(afterTurn1[0].type, 'text'); assert.equal(afterTurn1[0].last, true);
  assert.match(afterTurn1[0].token, /call back on the official number/i);
  await tw.send({ type: 'prompt', callSid: 'CA-E2E-1', last: true, voicePrompt: turnsOf('S01')[1] + ' ' + turnsOf('S01')[2] });
  const all = await tw.waitFor(3);
  assert.equal(all[1].type, 'text'); assert.match(all[1].token, /Verdict: this is a scam/i);
  assert.equal(all[2].type, 'end');
  assert.equal(JSON.parse(all[2].handoffData).verdict, 'scam');
  tw.close();
  // The phone call is in the live feed AND persisted history.
  const feed = await (await get('/api/verdicts')).json();
  assert.ok(feed.some(v => v.sessionId === 'CA-E2E-1' && v.verdict === 'scam' && v.source === 'phone'));
  const history = await (await get('/api/calls')).json();
  const saved = history.find(c => c.id === 'CA-E2E-1');
  assert.ok(saved && saved.verdict === 'scam' && saved.source === 'phone');
  const full = await (await get('/api/calls/CA-E2E-1')).json();
  assert.ok(full.turns.length >= 2 && full.turns[0].question.id === 'callback');
  const md = await (await get('/api/calls/CA-E2E-1/export?format=md')).text();
  assert.match(md, /CA-E2E-1/); assert.match(md, /SCAM/);
});

test('pages: history and settings serve 200', async () => {
  for (const p of ['/history', '/settings']) {
    const res = await get(p); assert.equal(res.status, 200, p);
    assert.match(await res.text(), /RakshaVaani Voice Shield/);
  }
  const health = await (await get('/api/health')).json();
  assert.equal(health.ok, true); assert.ok(health.historyCalls >= 1);
});
