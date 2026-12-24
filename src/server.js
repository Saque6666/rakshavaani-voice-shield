'use strict';
const http = require('node:http'); const fs = require('node:fs'); const path = require('node:path');
const { CallSession, analyse } = require('./crew');
const { twiml } = require('./twiml');
const { createRelayHandler } = require('./relay');
const ws = require('./ws');
const { TAXONOMY } = require('./taxonomy');
const { runEval } = require('../eval/run-eval');

const PUBLIC = path.join(__dirname, '..', 'public');
const MIME = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.json':'application/json', '.svg':'image/svg+xml' };
/* In-memory live verdict feed (demo scope; swap for a database in production). */
const verdictFeed = [];
function record(sessionId, r, source) {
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
}
const relay = createRelayHandler({ onVerdict: (id, r) => record(id, r, 'phone') });
const webSessions = new Map();

function json(res, code, obj) { res.writeHead(code, {'content-type':'application/json'}); res.end(JSON.stringify(obj)); }
function body(req) { return new Promise((resolve) => { let d=''; req.on('data',c=>{d+=c; if(d.length>1e6) req.destroy();}); req.on('end',()=>{ try{resolve(JSON.parse(d||'{}'));}catch{resolve({});} }); }); }

function createServer(env = process.env) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost'); const p = url.pathname;
    try {
      if (p === '/api/health') return json(res, 200, { ok: true, service: 'rakshavaani-voice-shield', twilioConfigured: !!env.PUBLIC_WS_URL, llmConfigured: !!(env.LLM_API_KEY && env.LLM_MODEL) });
      if (p === '/api/taxonomy') return json(res, 200, TAXONOMY.map(({id,label,description,angle})=>({id,label,description,angle})));
      if (p === '/api/verdicts') return json(res, 200, verdictFeed);
      if (p === '/api/eval') return json(res, 200, await runEval());
      if (p === '/api/analyze' && req.method === 'POST') {
        const b = await body(req);
        const r = await analyse(b.turns || b.transcript || '', { withLlm: true });
        record('web-oneshot', r, 'web'); return json(res, 200, r);
      }
      if (p === '/api/session' && req.method === 'POST') { /* turn-by-turn web simulator, same crew as the phone */
        const b = await body(req);
        const id = b.sessionId || `web-${Date.now()}`;
        if (!webSessions.has(id)) webSessions.set(id, new CallSession(id));
        const r = await webSessions.get(id).hear(b.utterance || '', { withLlm: true });
        record(id, r, 'web-simulator'); return json(res, 200, r);
      }
      if (p === '/twiml') { /* Twilio Voice webhook for the phone number */
        const wsUrl = env.PUBLIC_WS_URL;
        if (!wsUrl) { res.writeHead(503, {'content-type':'text/plain'}); return res.end('Set PUBLIC_WS_URL=wss://<your-host>/relay'); }
        res.writeHead(200, {'content-type':'text/xml'});
        return res.end(twiml({ wsUrl, language: env.RELAY_LANGUAGE, voice: env.RELAY_VOICE,
          ttsProvider: env.RELAY_TTS_PROVIDER, transcriptionProvider: env.RELAY_TRANSCRIPTION_PROVIDER }));
      }
      const page = { '/':'index.html', '/verdict':'verdict.html', '/eval':'eval.html', '/about':'about.html' }[p];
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
