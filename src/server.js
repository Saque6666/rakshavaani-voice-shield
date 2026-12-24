'use strict';
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
const { CallSession, analyse } = require('./crew');
const { twiml } = require('./twiml');
const { createRelayHandler } = require('./relay');
const ws = require('./ws');
const { TAXONOMY } = require('./taxonomy');
const { runEval } = require('../eval/run-eval');
const settings = require('./settings');
const store = require('./store');
const { callReportJSON, callReportMarkdown } = require('./report');

const PUBLIC = path.join(__dirname, '..', 'public');
const MIME = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.json':'application/json', '.svg':'image/svg+xml' };
/* In-memory live verdict feed (demo scope) — completed calls are ALSO
   persisted to data/calls.json so they survive restarts (see store.js). */
const verdictFeed = [];
/* Per-session turn trace: what the caller said, which question was asked and
   why, and how the score moved. Becomes the persisted call record on done. */
const traceBySession = new Map();
function buildRecord(sessionId, r, source, st) {
  const trace = traceBySession.get(sessionId) || [];
  return { id: sessionId, source, startedAt: trace[0]?.at || new Date().toISOString(),
    endedAt: new Date().toISOString(), language: st.language, settings: {
      strictness: st.strictness, scamThreshold: st.scamThreshold,
      suspiciousThreshold: st.suspiciousThreshold, maxTurns: st.maxTurns, llmEnabled: st.llmEnabled },
    verdict: r.verdict, score: r.score, headline: r.headline, advice: r.advice || [],
    patterns: r.patterns, redFlags: r.redFlags, legitimacyCues: r.legitimacyCues || [],
    transcript: r.transcript || [], turns: trace, advisoryNote: r.advisoryNote || null, done: !!r.done };
}
function record(sessionId, r, source, st, { persist = true } = {}) {
  /* One evolving card per session: judges watch the same call's verdict
     sharpen turn by turn instead of scrolling duplicate entries. */
  const entry = { sessionId, source, at: new Date().toISOString(), verdict: r.verdict, score: r.score,
    headline: r.headline, advice: r.advice || [], patterns: r.patterns, redFlags: r.redFlags.slice(0,5),
    legitimacyCues: (r.legitimacyCues || []).slice(0,5), transcript: r.transcript,
    turn: r.turn || (r.transcript || []).length, done: !!r.done };
  const existing = verdictFeed.findIndex(e => e.sessionId === sessionId);
  if (existing >= 0) verdictFeed.splice(existing, 1);
  verdictFeed.unshift(entry);
  verdictFeed.length = Math.min(verdictFeed.length, 50);
  const trace = traceBySession.get(sessionId) || [];
  trace.push({ turn: entry.turn, at: entry.at, caller: (r.transcript || [])[(r.transcript || []).length - 1] || '',
    say: r.say, question: r.question || null, score: r.score, verdict: r.verdict,
    patterns: (r.patterns || []).map(p => p.id),
    redFlags: (r.redFlags || []).map(f => f.id), legitimacyCues: (r.legitimacyCues || []).map(f => f.id) });
  traceBySession.set(sessionId, trace);
  if (r.done && persist) {
    const rec = buildRecord(sessionId, r, source, st);
    store.saveCall(rec); traceBySession.delete(sessionId);
    return rec;
  }
  return null;
}
const relay = createRelayHandler({ onVerdict: (id, r) => record(id, r, 'phone', settings.load()) });
const webSessions = new Map();

function json(res, code, obj) { res.writeHead(code, {'content-type':'application/json'}); res.end(JSON.stringify(obj)); }
function body(req) { return new Promise((resolve) => { let d=''; req.on('data',c=>{d+=c; if(d.length>1e6) req.destroy();}); req.on('end',()=>{ try{resolve(JSON.parse(d||'{}'));}catch{resolve({});} }); }); }

function createServer(env = process.env) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost'); const p = url.pathname;
    try {
      if (p === '/api/health') return json(res, 200, { ok: true, service: 'rakshavaani-voice-shield',
        /* On Vercel VOICE_SHIELD_DATA_DIR=/tmp: history/settings are
           per-instance only and the /relay WebSocket cannot run there. */
        storage: env.VOICE_SHIELD_DATA_DIR ? 'ephemeral-tmp' : 'local-file',
        relaySupported: !env.VOICE_SHIELD_DATA_DIR,
        twilioConfigured: !!env.PUBLIC_WS_URL, llmConfigured: !!(env.LLM_API_KEY && env.LLM_MODEL),
        settings: { language: settings.load().language, strictness: settings.load().strictness },
        historyCalls: store.listCalls().length });
      if (p === '/api/taxonomy') return json(res, 200, TAXONOMY.map(({id,label,description,angle})=>({id,label,description,angle})));
      if (p === '/api/verdicts') return json(res, 200, verdictFeed);
      if (p === '/api/eval') return json(res, 200, await runEval());
      /* --- settings (persisted) --- */
      if (p === '/api/settings' && req.method === 'GET') return json(res, 200, settings.load());
      if (p === '/api/settings' && req.method === 'POST') {
        const b = await body(req);
        const out = settings.save(b || {});
        if (!out.ok) return json(res, 400, { error: 'invalid settings', details: out.errors });
        return json(res, 200, out.settings);
      }
      /* --- full simulated call flow: POST /api/call --- */
      if (p === '/api/call' && req.method === 'POST') {
        const b = await body(req);
        const st = settings.load();
        let turns = Array.isArray(b.turns) ? b.turns : null;
        let scriptId = null;
        if (!turns && typeof b.script === 'string') {
          const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'eval', 'calls.json'), 'utf8'));
          const found = data.calls.find(c => c.id === b.script);
          if (!found) return json(res, 404, { error: `unknown script ${b.script}` });
          turns = found.turns; scriptId = found.id;
        }
        if (!turns || !turns.length) return json(res, 400, { error: 'provide turns: [caller utterances] or script: "<eval id>"' });
        const id = b.sessionId || `call-${Date.now()}`;
        const session = new CallSession(id, { ...st, language: b.language || st.language });
        const source = b.source || 'api-call';
        let last = null;
        for (const t of turns) {
          last = await session.hear(t, { withLlm: true });
          record(id, last, source, st, { persist: false });
          if (last.done) break;
        }
        const rec = buildRecord(id, last, source, st);
        rec.scriptId = scriptId; rec.language = b.language || st.language;
        store.saveCall(rec); traceBySession.delete(id);
        return json(res, 200, rec);
      }
      /* --- call history --- */
      if (p === '/api/calls' && req.method === 'GET') return json(res, 200, store.listCalls());
      const callMatch = p.match(/^\/api\/calls\/([^/]+)(\/export)?$/);
      if (callMatch && req.method === 'GET') {
        const rec = store.getCall(decodeURIComponent(callMatch[1]));
        if (!rec) return json(res, 404, { error: 'call not found' });
        if (callMatch[2]) {
          const format = url.searchParams.get('format') || 'json';
          if (format === 'md') { res.writeHead(200, {'content-type':'text/markdown; charset=utf-8', 'content-disposition': `attachment; filename="${rec.id}.md"`}); return res.end(callReportMarkdown(rec)); }
          res.writeHead(200, {'content-type':'application/json', 'content-disposition': `attachment; filename="${rec.id}.json"`});
          return res.end(callReportJSON(rec));
        }
        return json(res, 200, rec);
      }
      if (callMatch && req.method === 'DELETE' && !callMatch[2]) {
        if (!store.deleteCall(decodeURIComponent(callMatch[1]))) return json(res, 404, { error: 'call not found' });
        return json(res, 200, { ok: true });
      }
      if (p === '/api/analyze' && req.method === 'POST') {
        const b = await body(req);
        const st = settings.load();
        const r = await analyse(b.turns || b.transcript || '', { withLlm: true, settings: st });
        record(`oneshot-${Date.now()}`, r, 'web', st); return json(res, 200, r);
      }
      if (p === '/api/session' && req.method === 'POST') { /* turn-by-turn web simulator, same crew as the phone */
        const b = await body(req);
        const st = settings.load();
        const id = b.sessionId || `web-${Date.now()}`;
        if (!webSessions.has(id)) webSessions.set(id, new CallSession(id, st));
        const r = await webSessions.get(id).hear(b.utterance || '', { withLlm: true });
        record(id, r, 'web-simulator', st); return json(res, 200, r);
      }
      if (p === '/twiml') { /* Twilio Voice webhook for the phone number */
        const wsUrl = env.PUBLIC_WS_URL;
        if (!wsUrl) { res.writeHead(503, {'content-type':'text/plain'}); return res.end('Set PUBLIC_WS_URL=wss://<your-host>/relay'); }
        const st = settings.load();
        res.writeHead(200, {'content-type':'text/xml'});
        return res.end(twiml({ wsUrl, language: env.RELAY_LANGUAGE || st.language, voice: env.RELAY_VOICE,
          ttsProvider: env.RELAY_TTS_PROVIDER, transcriptionProvider: env.RELAY_TRANSCRIPTION_PROVIDER }));
      }
      const page = { '/':'index.html', '/verdict':'verdict.html', '/eval':'eval.html', '/about':'about.html',
        '/history':'history.html', '/settings':'settings.html' }[p];
      const file = page || p.replace(/^\//, '');
      if (/^[\w.-]+$/.test(file)) {
        const full = path.join(PUBLIC, file);
        if (fs.existsSync(full)) { res.writeHead(200, {'content-type': MIME[path.extname(full)] || 'text/plain'}); return res.end(fs.readFileSync(full)); }
      }
      return json(res, 404, { error: 'not found' });
    } catch (e) { return json(res, 500, { error: String(e.message || e) }); }
  });
  server.on('upgrade', (req, socket) => {
    if (new URL(req.url, 'http://localhost').pathname !== '/relay') return socket.destroy();
    ws.upgrade(req, socket, async (msg, send) => { for (const out of await relay(msg)) send(out); });
  });
  return server;
}
if (require.main === module) {
  const port = Number(process.env.PORT || 8080);
  createServer().listen(port, () => console.log(`RakshaVaani Voice Shield on http://localhost:${port}  (TwiML: /twiml, Relay WS: /relay)`));
}
module.exports = { createServer, verdictFeed };
