# RakshaVaani Voice Shield — the scam-call interrogator

**Twilio Voice AI Hackathon · Track 1: The Voice AI Agent**
Founded by **Mohammed Saque N** · Built on [RakshaVaani](https://rakshavaani.vercel.app)

Most voice agents take orders. This one cross-examines. You call the number,
describe or replay what a suspicious caller said, and a three-agent crew
interrogates the story in real time — then delivers a spoken verdict
(**scam / suspicious / likely genuine**) with the exact red flags quoted back,
while a live web page shows the reasoning as it happens.

## The crew

| Agent | Job |
|---|---|
| **Scout** (`src/scout.js`) | Extracts claims from each caller utterance: claimed identity, hard asks (OTP, PIN, remote access, personal-account payment, gift cards), pressure tactics (urgency, secrecy, stay-on-the-line, threats), and legitimacy cues — with quotes. Negated education ("never share your OTP") is not flagged. |
| **Interrogator** (`src/interrogator.js`) | Picks the verification question most likely to break the script: *"I will hang up and call the number on my card — what is your name, department, and case reference?"* Genuine callers answer; scammers deflect, threaten, or flee — and each reaction is scored on the next turn. |
| **Auditor** (`src/auditor.js`) | 0–100 risk score, verdict band, advice. Every point traces to a quoted red flag or legitimacy cue. No black box. |

An 18-pattern international scam taxonomy (`src/taxonomy.js`) covers fake
courier/customs, KYC account-freeze, fake bank fraud department,
instant-payment refund/collect-request (UPI, Zelle, Faster Payments, PIX,
M-Pesa…), digital arrest, tech-support remote access, investment/crypto,
job-task, utility disconnect, family-emergency impersonation, lottery, loan
advance-fee, marketplace overpayment/rental-deposit, tax-refund/government
impersonation, executive voice-clone wire fraud, charity/disaster
impersonation, SIM-swap/eSIM takeover, and romance/pig-butchering scams.
Romanised Hindi/Tamil/Spanish tells and hard-ask phrases are included for
the highest-volume scripts (e.g. "OTP batao", "OTP sollunga", "dígame el
código") — and so are the genuine equivalents ("hum kabhi OTP nahi mangte"),
so education is never scored as an ask. Native-script and speech-to-text
performance are stated limitations, not claims.

**Deterministic first.** The verdict never depends on a paid API. An optional
LLM hook (`src/llm.js`, OpenAI-compatible) can add a plain-language advisory
note; it cannot change the score and fails silently.

## Architecture

```mermaid
flowchart LR
  Caller([Judge / caller dials number]) --> Twilio[Twilio number]
  Twilio -->|Voice webhook| TwiML["GET/POST /twiml<br/>Connect + ConversationRelay"]
  TwiML --> Relay[Twilio Conversation Relay<br/>speech-to-text / text-to-speech]
  Relay <-->|WebSocket JSON<br/>setup / prompt / interrupt / dtmf| Server[Node server · zero dependencies<br/>src/server.js + src/ws.js]
  Server --> Scout[Scout<br/>claims, hard asks, pressure, legitimacy cues]
  Scout --> Interrogator[Interrogator<br/>verification question that breaks the script]
  Scout --> Auditor[Auditor<br/>0-100 score, quoted red flags, verdict]
  Interrogator --> Relay
  Auditor --> Relay
  Auditor --> Verdict[Live verdict page /verdict<br/>one evolving card per call]
  Auditor -. optional advisory note,<br/>can never override verdict .-> LLM[Optional LLM hook<br/>src/llm.js]
  Web[Web simulator /] --> Server
  Eval[48-call scripted eval] --> Auditor
```

## How this maps to the judging criteria

Official criteria (equally weighted, verified 24 Dec 2026 at
https://twilio.devpost.com/rules): Technological Implementation, Design,
Potential Impact, Innovation/Idea, Presentation.

| Criterion | Evidence in this repo |
|---|---|
| Technological Implementation | Real Conversation Relay wiring (`src/twiml.js`, `src/relay.js`, in-repo RFC 6455 WebSocket framing), partial-prompt/interrupt/DTMF handling, deterministic crew + optional LLM advisory hook, 27 automated tests |
| Design | Natural interrogation turn-taking, spoken verdict with reasons, live verdict page with quoted red flags and advice, graceful handling of genuine callers (legitimacy cues) |
| Potential Impact | Phone scams are a global, high-loss problem; a dial-in shield helps at the moment of the call, before money moves, for anyone who can make a phone call |
| Innovation/Idea | Adversarial by design: the agent cross-examines the caller instead of taking orders; reactions to verification questions are themselves scored |
| Presentation | Demo script opens with the live call (`VIDEO-SCRIPT.md`), 48-call scripted eval with stated limits, judge testing instructions on the dashboard and in `DEVPOST.md` |


## Run it (no Twilio account, no npm install — zero dependencies)

```bash
node src/server.js          # http://localhost:8080
node --test                 # 27 tests
node eval/run-eval.js       # 48-call scripted eval -> eval/RESULTS.md
```

Pages: `/` dashboard + turn-by-turn interrogation simulator (same crew as the
phone), `/verdict` live verdict feed, `/eval` evaluation table, `/about`.
API: `POST /api/session`, `POST /api/analyze`, `GET /api/verdicts`,
`GET /api/eval`, `GET /api/taxonomy`, `GET /api/health`.

## Evaluation — honest numbers

48 scripted calls (24 scam, 24 genuine; English plus romanised Hindi, Tamil
and Spanish). Hard negatives: a genuine bank fraud alert, urgent airline
rebooking, a police lost-property call, cash-on-delivery, and genuine
multilingual alerts that mention OTPs only to say "never share". Scripted
transcripts only — **no real victim audio anywhere in this project**.

- Strict accuracy (scam→"scam", genuine→"likely genuine"): **48/48**
- Scam detection (flagged scam or suspicious): **24/24**
- False positives (genuine flagged): **0/24** · False negatives: **0/24**
- Strict accuracy by language: en 39/39, hi-romanised 3/3, ta-romanised 3/3, es 3/3

Limits, stated plainly: transcripts are scripted and written by the project
author against the same taxonomy the detector implements; multilingual
samples are romanised text, not native script or speech-to-text output.
This proves the crew implements the taxonomy correctly and does not
false-flag these hard negatives; it is not field accuracy. See
`eval/RESULTS.md`.

## Wire it to a real phone number (exact steps)

Full step-by-step, including the after-5-Jan promo-code sequence, live test
matrix and troubleshooting: [`docs/CONVERSATION-RELAY-WIRING.md`](docs/CONVERSATION-RELAY-WIRING.md).
Short version:

Prerequisites: an **upgraded** Twilio account (Conversation Relay is not
available on trial accounts) and a public HTTPS/WSS host for this server.

1. **Deploy or tunnel the server.** Any Node ≥18 host, or locally:
   `node src/server.js` + `ngrok http 8080`. Note the public host.
2. **Set env vars** (see `.env.example`): `PUBLIC_WS_URL=wss://<host>/relay`
   (must be `wss://`), optionally `RELAY_LANGUAGE`, `RELAY_VOICE`,
   `RELAY_TTS_PROVIDER`, `RELAY_TRANSCRIPTION_PROVIDER`, and the optional
   `LLM_API_KEY` / `LLM_MODEL` / `LLM_BASE_URL`.
3. **Verify the webhook:** `curl https://<host>/twiml` must return TwiML with
   `<Connect><ConversationRelay …/></Connect>`.
4. **Buy a voice-capable Twilio number** judges can dial internationally.
   In the Twilio console → Phone Numbers → your number → Voice Configuration:
   set **"A call comes in"** to **Webhook**, URL `https://<host>/twiml`,
   HTTP POST. Save.
5. **Test call it.** You should hear the Voice Shield greeting. Read a scam
   script from `eval/calls.json` aloud; the agent should interrogate, then
   verdict. Watch `/verdict` update live. Then read a genuine script (G01)
   and confirm it is *not* flagged.
6. **Keep it up through judging** (until 16 Feb 2027): the rules require
   free, unrestricted judge access until the judging period ends. Mind the
   account balance — the $25 promo credit expires 25 Jan 2027 17:00 PT, so
   top up if call volume needs it.

How a call flows: caller → Twilio number → `GET/POST /twiml` → Conversation
Relay (speech-to-text) → JSON `setup`/`prompt` over WebSocket to `/relay` →
Scout → Interrogator → Auditor → JSON `text` tokens → Relay text-to-speech →
caller hears the question or verdict; `/verdict` updates simultaneously.
The WebSocket framing is implemented in-repo (`src/ws.js`, RFC 6455) — that is
why there are zero dependencies.

## What is new for this hackathon

RakshaVaani (voice-scam detection PWA) existed before the submission period.
Everything in this repository is new work built during it: the phone channel
via Conversation Relay, the Scout/Interrogator/Auditor crew, the 18-pattern
taxonomy implementation (with romanised romanised Hindi/Tamil/Spanish
coverage), the live verdict pages, and the 48-call scripted eval.

## Safety & privacy

The agent never asks for codes, PINs, passwords, or payment — it exists to
stop exactly that. Demo/eval calls are scripted. The live verdict feed is
in-memory and capped at 50 entries; swap in a database and a retention policy
before any production use with real callers.

## Licence

MIT — see `LICENSE`.
