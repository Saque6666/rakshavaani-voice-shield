# Twilio Voice AI Hackathon — rules verified against primary source

Checked 24 Dec 2026 against https://twilio.devpost.com/rules (official rules,
crawled same day; judging criteria re-verified from the same page later that day). Conversation Relay protocol checked against Twilio's own
blog/tutorial and protocol references found via search the same day.

## Verified from the official rules
- **Submission period:** 1 Dec 2026 09:00 PT – **25 Jan 2027 17:00 PT
  (= Tue 26 Jan 2027 06:30 IST)**. Judging 4–16 Feb 2027; winners
  19 Feb 2027 14:00 PT.
- **Eligibility:** individuals at least the age of majority where they reside;
  teams/organisations allowed. Excluded: Brazil, Quebec, Russia, Crimea,
  Cuba, Iran, North Korea, OFAC-sanctioned — **India is not excluded**.
  Ace confirmed 24 Dec 2026 he is **20 years old** → age-of-majority
  eligibility is satisfied; no further age confirmation needed.
- **What to build:** a real-time interactive Voice AI agent using **Twilio
  Conversation Relay or Twilio Agent Connect (recommended)**, or Media
  Streams / Elastic SIP Trunking. Track 1 = Voice AI Agent (this entry),
  Track 2 = Voice-First NPC.
- **Functionality:** must **provide a phone number judges can dial OR a
  trigger for an outbound call** to a judge's number; must run consistently
  as depicted; access must stay free/restriction-free until judging ends.
- **New & existing:** pre-existing projects must be **significantly modified
  after 1 Dec 2026** and the update explained. (RakshaVaani existed; the
  entire phone/Relay/crew layer in this repo is new — state this on Devpost.)
- **Submission:** public open-source repo (GitHub/GitLab/Bitbucket) with a
  visible licence file, text description, **<3-minute publicly visible
  YouTube demo** showing the project functioning, and **the phone number**.
  Architecture diagram optional. Materials in English (or translated).
- **Twilio account:** entrants must create one. Free trial: no card, expires
  in 30 days, 75 voice minutes, and **Conversation Relay is NOT available on
  trial accounts**.
- **$25 promo code:** registered entrants may request one via the credit
  request form **by 22 Jan 2027 12:00 PT**; first-come-first-served, not
  guaranteed, ~3 business days processing, **fulfilment paused 23 Dec–4 Jan**,
  code expires 25 Jan 2027 17:00 PT. Redeemed when upgrading the trial
  account (existing upgraded accounts: Billing → Add Funds → Promo Code).
  Account must be active/in good standing.

## Judging criteria (Stage Two, equally weighted)
Stage One is pass/fail: project reasonably fits the theme and applies the
required APIs/SDKs. Stage Two criteria, verbatim in substance:
1. **Technological Implementation** — use of Conversation Relay / Agent
   Connect / Media Streams / Elastic SIP; real-time speech, interruptions,
   latency; working non-trivial code; AI model integrated.
2. **Design** — natural call feel, complete/coherent voice experience, clear
   turn-taking, fitting voice, graceful error handling, not just a POC.
3. **Potential Impact** — real problem for a specific audience, or memorable
   experience; demo shows the agent delivers.
4. **Innovation/Idea** — creative/original, beyond a standard support bot or
   basic chatbot on a phone line.
5. **Presentation** — video shows a live call end to end; explains what it
   does, who it is for, how Twilio powers it; easy to follow.
Ties break on criterion 1, then 2, etc. Prizes: Track 1 1st $7,500 / 2nd
$3,000; Track 2 same; 6× Honourable Mention $1,500 ($30,000 total).

## Verified protocol facts the code depends on
- TwiML: `<Response><Connect><ConversationRelay url="wss://…" welcomeGreeting="…"/></Connect></Response>`;
  the WebSocket URL must be `wss://` (TLS) — plain `ws://` is rejected.
- Inbound JSON: `setup` (callSid/from/to/customParameters), `prompt`
  (voicePrompt/lang/last), `interrupt`, `dtmf`, `error`.
- Outbound JSON: `text` tokens `{type:'text', token, last}` are spoken by
  Twilio TTS; `end` ends the session. welcomeGreeting plays before the first
  prompt, so the server must not also greet (handled in `src/relay.js`).

## Flagged as unverified — confirm at wiring time
- Exact Conversation Relay per-minute pricing and which voices/providers are
  enabled on Ace's upgraded account/region (secondary sources cite ~$0.07/min;
  do not budget on that figure without checking the console).
- Whether an Indian (+91) voice-capable number, or a US/international number,
  is the right purchase for judge dialling + regulatory bundle requirements —
  check in the Twilio console at purchase time; judges are likely dialling
  internationally, so a number they can reach matters more than locality.
- The `end` message's exact `handoffData` semantics and DTMF/interrupt
  attribute spellings for the account's Relay version — code degrades safely
  (unknown messages ignored), but verify on the first live test call.
- Promo-code form URL is linked from the rules page ("credit request form");
  use that link, not a copied URL, when requesting after 5 Jan.
