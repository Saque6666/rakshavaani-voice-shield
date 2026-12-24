# RakshaVaani Voice Shield on Vercel

Live demo deployment: the Vercel project `rakshavaani-voice-shield`
(see README for the current URL). It is a **demo of the HTTP app only** —
it is not the phone line.

## What works on Vercel

- All pages: home simulator, live verdict feed, eval, history, settings, about.
- All HTTP APIs: `GET /api/health`, `GET /api/taxonomy`, `GET /api/eval`,
  `POST /api/session` (turn-by-turn simulator), `POST /api/call`
  (full simulated call, e.g. `{"script":"S01"}`), `GET /api/calls`,
  call export as JSON/Markdown, `GET/POST /api/settings`.
- The same zero-dependency request handler as the local server
  (`src/server.js`) runs behind the serverless adapter (`api/index.js`),
  so verdicts, scores and traces are identical.

## What does NOT work on Vercel (platform limits, not bugs)

- **Twilio Conversation Relay (`/relay`) does not work.** Vercel
  serverless functions cannot hold a long-lived WebSocket, so a real
  phone call cannot be connected here. `/twiml` therefore returns
  503 ("Set PUBLIC_WS_URL=...") by design on this deployment.
- **History and settings are not persistent across requests.**
  The serverless filesystem is writable only under `/tmp`, and each
  invocation may run on a fresh instance. A call saved in one request
  may not appear in history on the next. Settings likewise reset to
  defaults on a cold start. `/api/health` reports `historyCalls` for
  the current instance only.
- **No real telephony.** The Twilio number, Conversation Relay and
  live STT/TTS need a long-running host — see
  `docs/CONVERSATION-RELAY-WIRING.md` for the host requirements and
  the pre-purchase checks (`/api/call` against the host first).

## Run the full platform locally

```sh
node src/server.js   # http://localhost:8080 — Relay on /relay, history in data/
npm test             # 44 tests, incl. a mock-Twilio Relay end-to-end test
```

## Files

- `api/index.js` — serverless adapter only; `src/` is unchanged.
- `vercel.json` — rewrites every path to the adapter; sets
  `VOICE_SHIELD_DATA_DIR=/tmp/voice-shield-data`.
