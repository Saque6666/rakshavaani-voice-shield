# Devpost submission text (paste-ready; fill the bracketed fields at submission)

**Project name:** RakshaVaani Voice Shield — the scam-call interrogator
**Track:** Track 1: The Voice AI Agent
**Phone number for judges:** [INSERT TWILIO NUMBER — international format]
**Repo:** https://github.com/Saque6666/rakshavaani-voice-shield · **Demo video:** [INSERT YOUTUBE URL, <3 min]
**Live verdict page:** https://rakshavaani-voice-shield.vercel.app/verdict

## Inspiration
Phone scams don't hack devices; they hack people — with urgency, secrecy, and
borrowed authority. The victim is alone on the call with a professional liar.
RakshaVaani already detected voice scams in a web app. Voice Shield takes that
fight onto the phone network itself, where the scam actually happens, and
flips the interaction: instead of a bot taking orders, this agent
cross-examines the caller's story.

## What it does
Call the number and describe or replay what the suspicious caller said. A
three-agent crew works the call in real time:
- **Scout** extracts claims — claimed identity, hard asks (OTP, PIN, remote
  access, personal-account payment), pressure tactics (secrecy,
  stay-on-the-line, threats), and legitimacy cues — each with a quote.
- **Interrogator** asks the verification questions that break scam scripts:
  "I will hang up and call the number on my card — what is your name,
  department, and case reference?" Genuine callers answer. Scammers deflect,
  threaten, or flee, and each reaction is scored.
- **Auditor** delivers a spoken verdict — scam / suspicious / likely genuine —
  with a 0–100 risk score where every point traces to a quoted red flag.
A live web page shows verdict, pattern, and red flags as the call happens —
and every finished call is saved to history (`/history`) with its full
turn-by-turn trace and a JSON/Markdown report export. Settings persist on
the server (`/settings`): Relay language, strictness preset (lenient /
standard / strict) or custom verdict thresholds, max interrogation turns,
and the LLM advisory-note toggle — each call record keeps the settings it
ran under, so any verdict can be reproduced.

It recognises 18 international scam patterns: fake courier/customs, KYC
account-freeze, fake bank fraud department, instant-payment refund tricks
(UPI/Zelle/Faster Payments/PIX/M-Pesa), digital arrest, tech-support remote
access, investment/crypto, job-task, utility disconnect, family-emergency
impersonation, lottery, loan advance-fee, marketplace overpayment/rental
deposit, tax-refund/government impersonation, executive voice-clone wire
fraud, charity/disaster impersonation, SIM-swap/eSIM takeover, and
romance/pig-butchering investment. Romanised Hindi, Tamil and Spanish
hard-ask phrases are covered too ("OTP batao", "OTP sollunga", "dígame el
código") — including the genuine "we never ask" equivalents, so a real bank
alert in those languages is not flagged. Native-script/ASR performance is a
stated limitation.

## How we built it
Twilio Conversation Relay handles speech-to-text/text-to-speech; our server
speaks its WebSocket JSON protocol (setup/prompt/interrupt/dtmf in, text
tokens out) behind a TwiML `<Connect><ConversationRelay>` webhook. The crew
is deterministic Node.js with zero dependencies — WebSocket framing included —
so the verdict is fast, explainable, and identical every time. An optional
OpenAI-compatible LLM hook adds a plain-language advisory note but can never
override the verdict. Multi-page live site: dashboard with a turn-by-turn
simulator running the identical crew, live verdict feed, call history with
trace and report export, persistent settings, eval page, about. A full
simulated call runs through `POST /api/call` (script id or raw turns) and
returns the finished record with its per-turn trace. The Relay protocol is
covered end-to-end in the test suite by a mock-Twilio WebSocket client
(`test/end-to-end.test.js`) that speaks real frames to `/relay` — no Twilio
account needed to verify the wiring.

## Evaluation
60 scripted calls (30 scam, 30 genuine; English plus romanised Hindi, Tamil
and Spanish — including hard negatives: a genuine bank fraud alert, urgent
airline rebooking, a police lost-property call, and genuine multilingual
alerts that mention OTPs only to say "never share"). Strict accuracy 60/60,
scam detection 30/30, false positives 0/30, false negatives 0/30. Stated
plainly: transcripts are scripted and author-written against the same
taxonomy, and multilingual samples are romanised text, not native script or
speech-to-text output — so this validates the implementation, not field
accuracy. No real victim audio is used anywhere. 44 automated tests pass
(`node --test`), including a mock-Twilio Conversation Relay end-to-end test
over a real WebSocket.

## Challenges
Not false-flagging legitimate callers was the hard part: a real bank fraud
alert and a scam share vocabulary ("suspicious transaction"). The fix was
scoring legitimacy cues — "we will never ask for your OTP", "hang up and call
the number on your card", verifiable references — and treating negated
education ("never share your OTP") as the opposite of an ask.

## Architecture
```mermaid
flowchart LR
  Caller([Judge dials number]) --> Twilio[Twilio number]
  Twilio -->|Voice webhook| TwiML["/twiml Connect + ConversationRelay"]
  TwiML --> Relay[Conversation Relay STT/TTS]
  Relay <-->|WebSocket JSON| Server[Node server, zero dependencies]
  Server --> Scout[Scout] --> Auditor[Auditor: score + quoted verdict]
  Scout --> Interrogator[Interrogator: verification question]
  Interrogator --> Relay
  Auditor --> Relay
  Auditor --> Verdict[Live verdict page]
```

## What's next
Native-script multilingual interrogation, consented labelled call data for
field accuracy,
carrier/bank partnerships so the shield can be conferenced into a live
suspicious call, and a family-alert flow when a verdict is "scam".

## Built with
Twilio Conversation Relay, Node.js (zero dependencies), WebSockets (RFC 6455),
HTML/CSS/JS. Existing product: RakshaVaani (rakshavaani.vercel.app) — the
entire phone channel, agent crew, taxonomy implementation, live verdict
pages, and eval in this repo are new work built during the submission period.

## Testing instructions for judges
1. Dial [NUMBER]. Read any scam script aloud (examples in the repo,
   `eval/calls.json`) — or improvise one: demand an OTP, impose secrecy,
   threaten a freeze. The agent interrogates, then verdicts.
2. Call again and read a genuine script (G01, the bank fraud alert, or G24,
   the police lost-property call). It should verdict "likely genuine" — the
   false-positive test.
3. Watch https://rakshavaani-voice-shield.vercel.app/verdict during the call (one card per call, quoted red
   flags); try the web simulator at https://rakshavaani-voice-shield.vercel.app/ (scam, genuine, Hindi
   romanised and police presets) and the 60-call eval table at
   https://rakshavaani-voice-shield.vercel.app/eval. Re-open any finished call at https://rakshavaani-voice-shield.vercel.app/history and
   export its report; change verdict thresholds at https://rakshavaani-voice-shield.vercel.app/settings and
   watch the same script score differently.
4. Interrupt the agent mid-sentence and stay silent once — turn-taking
   should recover gracefully.
