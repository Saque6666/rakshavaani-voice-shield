'use strict';
/* UX regression tests: the homepage must offer a one-click demo above the
   fold, label its input, greet a first-time user, show loading/error
   feedback, and surface the deployment's honest limits; every page must
   carry the shared footer nav and the SAQUE-only credit, and empty states
   must offer a next step instead of a dead end. Static checks on the
   shipped files plus a live-server check that the pages actually serve. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PUB = path.join(__dirname, '..', 'public');
const read = f => fs.readFileSync(path.join(PUB, f), 'utf8');
const PAGES = ['index.html', 'verdict.html', 'history.html', 'eval.html', 'settings.html', 'about.html'];

test('ux: homepage has a one-click demo call to action above the fold', () => {
  const html = read('index.html');
  assert.match(html, /Try a demo scam call/);
  assert.match(html, /id="cta-demo"/);
  assert.match(html, /id="simulator"/);
  // CTA comes before the crew cards in the document.
  assert.ok(html.indexOf('cta-demo') < html.indexOf('01 · Scout'));
  assert.match(html, /No sign-up/);
});

test('ux: homepage labels the input and greets a first-time user', () => {
  const html = read('index.html');
  assert.match(html, /<label[^>]*for="input"/);
  assert.match(html, /VOICE SHIELD AGENT/);
  assert.match(html, /Play a scam call/);
  assert.match(html, /Play a genuine bank call/);
});

test('ux: honest demo limits are surfaced, not hidden', () => {
  const html = read('index.html');
  assert.match(html, /id="demo-notice"/);
  assert.match(html, /site\.js/);
  const site = read('site.js');
  assert.match(site, /relaySupported/);
  assert.match(site, /live phone line isn&rsquo;t connected on this site/);
  assert.match(site, /ephemeral-tmp/);
  // No page tells a visitor to dial a number that cannot work here.
  for (const p of PAGES) assert.doesNotMatch(read(p), /Dial the number on the Devpost page/);
  assert.match(read('history.html'), /id="storage-note"/);
  assert.match(read('settings.html'), /id="storage-note"/);
});

test('ux: loading, error and success feedback exist in the simulator', () => {
  const js = read('app.js');
  assert.match(js, /Checking…/);
  assert.match(js, /Couldn’t reach the server/);
  assert.match(js, /try again/);
  assert.match(js, /Try another call/);
  assert.match(js, /Verdict ready/);
  // Buttons lock while a sample call plays, so turns cannot interleave.
  assert.match(js, /playing/);
  assert.match(js, /disabled/);
});

test('ux: empty states offer a next step, not a dead end', () => {
  assert.match(read('verdict.html'), /Try the simulator/);
  assert.match(read('history.html'), /Try the simulator/);
  assert.match(read('verdict.html'), /Couldn’t load the verdict feed/);
  assert.match(read('history.html'), /Couldn’t load history/);
  assert.match(read('eval.html'), /Loading the evaluation/);
  assert.match(read('eval.html'), /Couldn’t load the evaluation/);
});

test('ux: every page has footer nav, SAQUE-only credit and no broken credit', () => {
  for (const p of PAGES) {
    const html = read(p);
    assert.match(html, /aria-label="Footer"/, p);
    assert.match(html, /© 2026 SAQUE/, p);
    assert.doesNotMatch(html, /Founded by Mohammed Saque N/, p);
  }
  assert.match(read('about.html'), /Built by SAQUE/);
  // History list table scrolls instead of overflowing on mobile.
  assert.match(read('history.html'), /table-wrap/);
  const css = read('styles.css');
  assert.match(css, /\.table-wrap\{overflow-x:auto/);
  assert.match(css, /button:disabled/);
  assert.match(css, /min-height:44px/);
});

test('ux: live server serves every page plus the shared scripts', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-shield-ux-'));
  process.env.VOICE_SHIELD_DATA_DIR = tmpDir;
  const { createServer } = require('../src/server');
  const srv = createServer({ ...process.env, VOICE_SHIELD_DATA_DIR: tmpDir });
  await new Promise(r => srv.listen(0, r));
  t.after(() => { srv.close(); fs.rmSync(tmpDir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  for (const p of ['/', '/verdict', '/history', '/eval', '/settings', '/about']) {
    const r = await fetch(base + p);
    assert.equal(r.status, 200, p);
  }
  for (const p of ['/site.js', '/app.js', '/styles.css']) {
    const r = await fetch(base + p);
    assert.equal(r.status, 200, p);
  }
  const home = await (await fetch(base + '/')).text();
  assert.match(home, /Try a demo scam call/);
  assert.match(home, /id="demo-notice"/);
  const h = await (await fetch(base + '/api/health')).json();
  assert.equal(h.storage, 'ephemeral-tmp');
  assert.equal(h.relaySupported, false);
  // One-click demo flow: the simulator session API still works end to end.
  const s = await (await fetch(base + '/api/session', { method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ utterance: 'This is the bank fraud department. Share the OTP we sent.' }) })).json();
  assert.ok(s.say);
  assert.ok(typeof s.score === 'number');
});
