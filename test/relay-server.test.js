'use strict';
const test = require('node:test'); const assert = require('node:assert');
const { twiml } = require('../src/twiml');
const { createRelayHandler } = require('../src/relay');
const { FrameDecoder, encodeFrame, acceptKey } = require('../src/ws');
const { createServer } = require('../src/server');
const { advisoryNote } = require('../src/llm');

test('TwiML wires ConversationRelay with greeting and wss url', () => {
  const x = twiml({ wsUrl: 'wss://example.com/relay' });
  assert.match(x, /<Connect>\s*<ConversationRelay/); assert.match(x, /welcomeGreeting=/); assert.match(x, /wss:\/\/example\.com\/relay/);
});
test('TwiML rejects plain ws://', () => assert.throws(() => twiml({ wsUrl: 'ws://example.com/relay' }), /wss/));
test('relay: setup is silent (greeting already spoken), prompt answers with text token', async () => {
  const seen = []; const h = createRelayHandler({ onVerdict: (id, r) => seen.push(r) });
  assert.deepEqual(await h({ type: 'setup', callSid: 'CA1', from: '+1000', to: '+2000' }), []);
  const out = await h({ type: 'prompt', callSid: 'CA1', voicePrompt: 'I am calling from your bank. Share the OTP immediately.', last: true });
  assert.equal(out[0].type, 'text'); assert.equal(out[0].last, true); assert.ok(out[0].token.length > 10);
  assert.equal(seen.length, 1);
});
test('relay: partial prompts and interrupts produce no speech; scam ends session', async () => {
  const h = createRelayHandler({});
  await h({ type: 'setup', callSid: 'CA2' });
  assert.deepEqual(await h({ type: 'prompt', voicePrompt: 'hello', last: false }), []);
  assert.deepEqual(await h({ type: 'interrupt', utteranceUntilInterrupt: 'wait' }), []);
  const out = await h({ type: 'prompt', callSid: 'CA2', last: true,
    voicePrompt: 'You are under digital arrest. Stay on the call, do not disconnect, do not tell anyone, transfer the deposit to this account immediately or you will be arrested today.' });
  assert.ok(out.some(m => m.type === 'end')); assert.match(out[0].token, /scam/i);
});
test('relay: unknown/malformed messages are ignored', async () => {
  const h = createRelayHandler({});
  assert.deepEqual(await h(null), []); assert.deepEqual(await h({ type: 'nope' }), []);
});
test('websocket framing: masked client frame round-trips, fragmentation joins', () => {
  const payload = Buffer.from(JSON.stringify({ type: 'prompt', voicePrompt: 'héllo' }));
  const mask = Buffer.from([1, 2, 3, 4]);
  const masked = Buffer.from(payload.map((b, i) => b ^ mask[i % 4]));
  const frame = Buffer.concat([Buffer.from([0x81, 0x80 | payload.length]), mask, masked]);
  const dec = new FrameDecoder();
  assert.deepEqual(dec.push(frame.subarray(0, 3)), []); // partial chunk waits
  const msgs = dec.push(frame.subarray(3));
  assert.equal(JSON.parse(msgs[0].text).voicePrompt, 'héllo');
  assert.ok(encodeFrame('x'.repeat(300))[1] === 126); // extended length
  assert.equal(acceptKey('dGhlIHNhbXBsZSBub25jZQ=='), 's3pPLMBiTxaQ9kYGzzhZRbK+xOo='); // RFC 6455 vector
});
test('llm hook is inert without keys and never throws on failure', async () => {
  assert.equal(await advisoryNote({ transcript: 'x', verdict: 'scam' }, {}), null);
  assert.equal(await advisoryNote({ transcript: 'x', verdict: 'scam' },
    { LLM_API_KEY: 'k', LLM_MODEL: 'm' }, async () => { throw new Error('down'); }), null);
});
test('server: pages, health, analyze, twiml guard, 404', async (t) => {
  const srv = createServer({}); await new Promise(r => srv.listen(0, r)); t.after(() => srv.close());
  const base = `http://127.0.0.1:${srv.address().port}`;
  for (const p of ['/', '/verdict', '/eval', '/about']) {
    const res = await fetch(base + p); assert.equal(res.status, 200, p);
    assert.match(await res.text(), /Mohammed Saque N/);
  }
  assert.equal((await (await fetch(base + '/api/health')).json()).ok, true);
  const r = await (await fetch(base + '/api/analyze', { method: 'POST', headers: {'content-type':'application/json'},
    body: JSON.stringify({ transcript: 'Share the OTP immediately and transfer to this account id. Do not tell anyone.' }) })).json();
  assert.equal(r.verdict, 'scam');
  assert.equal((await fetch(base + '/twiml')).status, 503); // no PUBLIC_WS_URL yet
  assert.equal((await fetch(base + '/nope')).status, 404);
  const tax = await (await fetch(base + '/api/taxonomy')).json(); assert.equal(tax.length, 18);
});
test('eval set: 60 scripted calls, detection and false positives reported', async () => {
  const { runEval } = require('../eval/run-eval');
  const { summary, rows } = await runEval();
  assert.equal(rows.length, 60);
  assert.equal(rows.filter(r => r.label === 'scam').length, 30);
  assert.equal(rows.filter(r => r.label === 'genuine').length, 30);
  assert.equal(summary.falsePositives_genuineFlagged, '0/30');
  assert.equal(summary.falseNegatives_scamMissed, '0/30');
  assert.equal(summary.strictAccuracy, '60/60');
  assert.ok(rows.some(r => r.language === 'hi-romanised'));
  assert.ok(rows.some(r => r.language === 'ta-romanised'));
  assert.ok(rows.some(r => r.language === 'es'));
});
