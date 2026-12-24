'use strict';
/**
 * Vercel serverless adapter for RakshaVaani Voice Shield.
 *
 * The local app is a long-running zero-dependency Node HTTP server
 * (src/server.js) with a raw WebSocket Conversation Relay endpoint
 * (/relay) and JSON-file persistence (data/). Vercel serverless cannot
 * do either of those things:
 *   - No long-lived WebSocket: /relay (Twilio Conversation Relay) does
 *     NOT work on this deployment. Real phone calls need a long-running
 *     host — see docs/VERCEL.md and docs/CONVERSATION-RELAY-WIRING.md.
 *   - No persistent filesystem: history/settings are written to
 *     /tmp (VOICE_SHIELD_DATA_DIR, set in vercel.json), which is
 *     per-invocation / per-instance only. A call saved here may not be
 *     visible on the next request. The deployment is labelled as a
 *     demo on the site itself (see public/index.html note via /api/health).
 * What DOES work here: every HTTP page and API — the simulator,
 * POST /api/call, taxonomy, eval, settings (within one warm instance),
 * history (within one warm instance) and report export.
 *
 * The adapter reuses the exact same request handler as the local
 * server (createServer), so behaviour is identical where the platform
 * allows it. Nothing in src/ was changed for Vercel.
 */
process.env.VOICE_SHIELD_DATA_DIR =
  process.env.VOICE_SHIELD_DATA_DIR || '/tmp/voice-shield-data';
const { createServer } = require('../src/server');

const server = createServer();

module.exports = (req, res) => {
  server.emit('request', req, res);
};
