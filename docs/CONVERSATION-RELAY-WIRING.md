# Conversation Relay wiring — step by step (do this after 5 Jan 2027)

For Ace, in order. Nothing here creates an account or spends money by itself:
each step that needs Ace's identity, payment details or approval is marked
**[Ace]**. Rules verified 24 Dec 2026 against https://twilio.devpost.com/rules
(see `docs/RULES-VERIFIED.md`). Deadline: **25 Jan 2027 17:00 PT =
26 Jan 2027 06:30 IST**. Judging: 4–16 Feb 2027 — the number and host must
stay live and free for judges until judging ends.

## Phase 0 — before touching Twilio (any time)

1. Run locally: `node src/server.js`, open `http://localhost:8080`.
2. `node --test` (44 tests) and `node eval/run-eval.js` (60 scripted calls)
   must be green. Read `eval/RESULTS.md` — scripted eval, honest limits.
3. Try the dashboard scripts: scam, genuine bank alert, Hindi (romanised)
   scam, genuine police call. Keep `/verdict` open in a second tab.
4. Try the end-to-end flow without Twilio: `POST /api/call` with
   `{"script":"S01"}` returns the finished call with its per-turn trace;
   re-open it at `/history` and export its Markdown report. Change
   strictness at `/settings` and re-run the same script to see the
   thresholds move the verdict. The mock-Twilio test
   (`node --test test/end-to-end.test.js`) proves the Relay protocol
   end-to-end over a real WebSocket with no account — see "Protocol
   reference" below.

## Phase 1 — register + promo code (from 5 Jan, fulfilment resumes)

4. **[Ace]** Devpost: join the Twilio Voice AI Hackathon
   (https://twilio.devpost.com) with Ace's account. Track 1: The Voice AI Agent.
5. **[Ace]** Create a free Twilio trial account (no card; 30 days, 75 voice
   minutes). Note: **Conversation Relay is not available on trial accounts** —
   that is what the promo/upgrade is for.
6. **[Ace]** Request the $25 promo code via the credit-request form linked
   from the official rules page (use that link, not a copied URL).
   Hard deadline **22 Jan 2027 12:00 PT**, first-come-first-served, allow
   ~3 business days. Fulfilment was paused 23 Dec–4 Jan, so 5 Jan is the
   first realistic day. One code per entrant; request ≠ guarantee.
7. While waiting, deploy the server (Phase 2) so wiring is a paste, not a build.

## Phase 2 — public HTTPS/WSS host

8. Deploy this repo to any Node ≥18 host that keeps a process running and
   supports WebSockets, **or** tunnel a local run for testing only
   (`node src/server.js` + `ngrok http 8080`). Judging needs a stable host,
   not a laptop tunnel.
9. Set environment variables on the host (see `.env.example`; never commit
   real values):
   - `PORT` — host-provided or 8080
   - `PUBLIC_WS_URL=wss://<your-host>/relay` — **must be `wss://`**;
     Twilio rejects plain `ws://`, and `/twiml` returns 503 until this is set.
   - Optional: `RELAY_LANGUAGE` (default `en-US`), `RELAY_VOICE`,
     `RELAY_TTS_PROVIDER`, `RELAY_TRANSCRIPTION_PROVIDER`.
   - Optional LLM advisory note only: `LLM_API_KEY`, `LLM_MODEL`,
     `LLM_BASE_URL`. The verdict never depends on it.
10. Verify before buying anything:
    - `curl https://<your-host>/api/health` → `{"ok":true,...,"twilioConfigured":true}`
    - `curl https://<your-host>/twiml` → XML containing
      `<Connect><ConversationRelay url="wss://<your-host>/relay" .../></Connect>`
    - `curl https://<your-host>/api/settings` → current language/strictness/thresholds
    - Open `https://<your-host>/`, `/verdict`, `/history`, `/settings`, `/eval`, `/about` — all 200.
    - `curl -X POST https://<your-host>/api/call -d '{"script":"S01"}'` → a finished
      `scam` record with its trace, also visible at `/history` — this proves
      the deployed crew, settings and history work before any phone call.

## Phase 3 — upgrade + number **[Ace: payment details]**

11. When the promo code arrives, upgrade the trial account and apply the code
    during upgrade (existing upgraded accounts: Billing → Add Funds →
    Promo Code). Promo credit **expires 25 Jan 2027 17:00 PT** — spend it on
    the number/setup before then, and keep enough balance afterwards for
    judge calls through **16 Feb 2027**.
12. Buy a **voice-capable** number judges can dial internationally. Check in
    the console at purchase time: international reachability, any regulatory
    bundle/address requirements for that country, and per-minute voice +
    Conversation Relay pricing on Ace's account (do not budget on secondary
    sources). A number judges cannot reach scores zero on testing.
13. Configure the number: Phone Numbers → your number → Voice Configuration →
    "A call comes in" → **Webhook**, URL `https://<your-host>/twiml`,
    HTTP POST. Save.

## Phase 4 — live test matrix (record results before filming)

14. Call the number from a real phone. You should hear the Voice Shield
    greeting once (the TwiML `welcomeGreeting`; the server deliberately does
    not greet again on `setup`).
15. Read scam script S01 from `eval/calls.json` aloud, turn by turn, pausing
    for the agent's interrogation question. Expect a spoken "Verdict: this is
    a scam…" and a red card on `/verdict` with quoted red flags.
16. Call again, read genuine script G01 (bank fraud alert). Expect
    "likely genuine" — this is the false-positive test judges will run.
17. Call again and improvise: demand an OTP, impose secrecy, threaten a
    freeze. Then try a romanised Hindi line from S19 if the Relay language
    setting transcribes it usefully — if not, say so honestly in the Devpost
    text rather than claiming multilingual phone support.
18. Robustness checks (judging criteria: real-time speech, interruptions,
    latency, graceful errors):
    - Interrupt the agent mid-sentence — it should stop and take your words.
    - Stay silent after the greeting — note what happens; do not leave dead air
      in the demo video.
    - Press a DTMF key — the relay handles `dtmf` without crashing.
    - Time greeting → first question → verdict; keep latency visibly low.
19. If anything fails, see Troubleshooting below. Do not film until 15–18 pass
    on the real number.

## Phase 5 — submit (well before 26 Jan 06:30 IST)

20. Record the <3-minute public YouTube demo from `VIDEO-SCRIPT.md`
    (live call in the first 10–15 seconds).
21. **[Ace]** Fill Devpost from `DEVPOST.md`: phone number in international
    format, public repo URL (MIT licence visible), video URL, live
    `/verdict` URL, architecture diagram, testing instructions.
22. **[Ace]** Final approval on the filled form, then submit. Keep the host,
    number and balance alive through 16 Feb 2027.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `/twiml` returns 503 | `PUBLIC_WS_URL` unset on host | Set `PUBLIC_WS_URL=wss://<host>/relay`, redeploy/restart |
| Twilio rejects the TwiML | `ws://` instead of `wss://`, or host has no TLS | Use a TLS host/tunnel; URL must start `wss://` |
| Call connects, silence | Webhook points at wrong URL/method, or host process down | Re-check number Voice Configuration; `curl /api/health` |
| Greeting spoken twice | Server greeting on `setup` | Already handled in `src/relay.js` (setup is silent) — check you deployed current code |
| Agent answers partial sentences | Partial transcripts (`last:false`) being acted on | Already ignored in `src/relay.js`; verify deployed version |
| Verdict page empty during call | `/verdict` polling a different host than the number's webhook | Open `/verdict` on the same deployed host |
| Number unreachable internationally | Country/regulatory restrictions on the number | Check console bundle requirements; choose a judge-diallable number |
| Calls stop mid-judging | Balance exhausted; promo expired 25 Jan | Top up before judging; monitor balance weekly to 16 Feb |
| Relay unavailable | Still on trial account | Upgrade (Phase 3); Relay is not on trial accounts |

## Protocol reference (what the code speaks)

- Inbound JSON over WebSocket: `setup` (callSid/from/to), `prompt`
  (voicePrompt/lang/last), `interrupt`, `dtmf`, `error`.
- Outbound JSON: `text` tokens `{type:'text', token, last, interruptible}`
  spoken by Twilio TTS; `end` with `handoffData` ends the session after a
  final verdict. Unknown messages are ignored, never crash the call.
- Implementation: `src/twiml.js`, `src/relay.js`, `src/ws.js` (RFC 6455
  framing in-repo — zero npm dependencies).
- **Verified without Twilio:** `test/end-to-end.test.js` runs a mock-Twilio
  client (raw TCP, real handshake, masked frames) against a live server:
  `setup` → partial `prompt` (ignored) → scam turn 1 (callback question
  spoken) → scam turn 2 (spoken verdict + `end` with `handoffData`), then
  asserts the call in the live feed, in persisted history, and in its
  Markdown export. What it does **not** prove: real Twilio speech-to-text
  quality, real phone audio/latency, or the number's international
  reachability — those need Phase 4 on the real number.
