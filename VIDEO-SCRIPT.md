# Demo video script — under 3 minutes (target 2:40)

Rules: <3:00, publicly visible on YouTube, must show the project functioning.
No third-party trademarks/music. Record the real phone call (speaker) beside
the live verdict page. Scripted lines only — no real victim audio.

| Time | Visual | Say / do |
|---|---|---|
| 0:00–0:15 | Face or title card: "RakshaVaani Voice Shield" | "Phone scams hack people, not devices — urgency, secrecy, borrowed authority. This is a voice agent that fights back: it interrogates the suspicious caller." |
| 0:15–0:30 | Dial the Twilio number on camera; greeting plays | "One phone number. Twilio Conversation Relay turns speech to text; our three-agent crew does the rest." |
| 0:30–1:20 | Split screen: call audio + `/verdict` page updating. Read scam script S01 (fake courier) in a "caller" voice, turn by turn | Agent asks its verification question on camera; keep reading the script; agent delivers "Verdict: this is a scam, risk score…" while red flags appear live on the page. Let the agent's voice carry this section — minimal narration. |
| 1:20–1:45 | Second call, genuine script G01 (bank fraud alert) | "The hard part is not flagging real callers. A genuine bank fraud alert shares vocabulary with a scam — listen to the verdict." Agent: "likely genuine". Point at legitimacy cues on screen. |
| 1:45–2:10 | `/eval` page + terminal `node --test` | "20 scripted calls: 10 scam, 10 genuine. Strict accuracy 20 of 20, zero false positives — and we state the limits: scripted, English, author-written. 19 automated tests, zero dependencies." |
| 2:10–2:35 | Architecture diagram / repo tree | "Scout extracts claims, Interrogator asks what breaks scripts, Auditor scores with quoted receipts. Deterministic first — an optional LLM can summarise but never override the verdict." |
| 2:35–2:45 | Number + URL on screen | "Judges: dial [NUMBER], improvise your own scam, and watch the verdict page. RakshaVaani Voice Shield — don't just detect the scam call. Interrogate it." |

Recording checklist: test call first (audio levels, greeting, verdict);
browser zoomed so score/red flags are readable; phone number visible;
export ≤2:55; upload public on YouTube; paste link into Devpost.
