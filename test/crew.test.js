'use strict';
const test = require('node:test'); const assert = require('node:assert');
const { scout } = require('../src/scout');
const { audit } = require('../src/auditor');
const { nextQuestion } = require('../src/interrogator');
const { CallSession, analyse } = require('../src/crew');
const { TAXONOMY } = require('../src/taxonomy');

test('taxonomy has 18 international patterns with angles', () => {
  assert.equal(TAXONOMY.length, 18);
  for (const t of TAXONOMY) { assert.ok(t.label && t.description && t.angle && t.tells.length >= 3, t.id); }
});
test('scout catches OTP harvesting with a quote', () => {
  const f = scout('Share the OTP we sent to stop the transaction.');
  const s = f.signals.find(x => x.id === 'ask_otp'); assert.ok(s && s.weight > 0 && /OTP/i.test(s.quote));
});
test('scout does not flag "never share your OTP" education', () => {
  const f = scout('We will never ask you to share your OTP or PIN with anyone.');
  assert.ok(!f.signals.some(x => x.id === 'ask_otp' || x.id === 'ask_pin_password'));
  assert.ok(f.signals.some(x => x.id === 'legit_never_ask'));
});
test('scout detects digital-arrest pattern + secrecy + stay-on-line', () => {
  const f = scout('You are under digital arrest. Do not disconnect and do not tell anyone in the family.');
  assert.ok(f.categories.some(c => c.id === 'digital_arrest'));
  assert.ok(f.signals.some(s => s.id === 'stay_on_line'));
});
test('auditor: repeated signal counts once, score clamped', () => {
  const f = scout('Immediately! Immediately! Share the OTP, share the OTP now.');
  const r = audit([f, f, f]); assert.ok(r.score <= 100);
  assert.equal(r.redFlags.filter(x => x.id === 'urgency').length, 1);
});
test('auditor bands: scam / suspicious / likely_genuine', async () => {
  assert.equal((await analyse(['Share the OTP and transfer money to this account id immediately, do not tell anyone.'])).verdict, 'scam');
  assert.equal((await analyse(['Hello, your appointment is tomorrow. Reference number is APT-2210. No action is needed.'])).verdict, 'likely_genuine');
});
test('hard negative: genuine bank fraud alert is not flagged', async () => {
  const r = await analyse(["This is your bank's fraud team. We noticed a suspicious transaction and declined it.",
    'We will never ask for your OTP, PIN or password. No action is needed.',
    'Hang up and call the number on your card. Reference number is FRD-48291.']);
  assert.equal(r.verdict, 'likely_genuine'); assert.ok(r.legitimacyCues.length >= 2);
});
test('interrogator asks callback question for impersonators, never repeats', () => {
  const f = [scout('I am calling from your bank fraud department.')];
  const q1 = nextQuestion(f, []); assert.equal(q1.id, 'callback');
  const q2 = nextQuestion(f, ['callback']); assert.notEqual(q2?.id, 'callback');
});
test('session interrogates first, verdicts when confident', async () => {
  const s = new CallSession('t1');
  const r1 = await s.hear('I am calling from the courier department about your parcel.');
  assert.ok(r1.question && !r1.done);
  const r2 = await s.hear('Your parcel is held at customs. Pay the customs clearance fee immediately, transfer to this account id, do not disconnect, do not tell anyone.');
  assert.equal(r2.verdict, 'scam'); assert.ok(r2.done); assert.match(r2.say, /Verdict: this is a scam/);
});
test('empty input is safe', async () => {
  const r = await analyse([]); assert.equal(r.score, 0);
  const s = new CallSession('t2'); const r2 = await s.hear(''); assert.ok(r2.say.length > 0);
});
