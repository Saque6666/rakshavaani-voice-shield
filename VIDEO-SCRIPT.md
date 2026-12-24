# Demo video script — under 3 minutes (target 2:40)

Rules: <3:00, publicly visible on YouTube, must show the project functioning
on the phone. Judges do not have to watch past 3 minutes, so the live call
comes first — no title-card preamble. No third-party trademarks/music.
Scripted lines only — no real victim audio. Record the real phone call
(speaker) beside the live `/verdict` page, captions on.

| Time | Visual | Say / do (exact lines where quoted) |
|---|---|---|
| 0:00–0:15 | **Already dialling.** Phone on speaker, `/verdict` page beside it. Greeting plays. | No narration. Let judges hear the agent answer a real call in the first seconds: "RakshaVaani Voice Shield. Describe the suspicious call…" |
| 0:15–0:55 | Split screen: call + live verdict card updating. Read scam script S01 (fake courier) in a caller voice, pausing for each interrogation question. | Caller: "This is the courier department. Your parcel is held at customs because illegal items were found in the package." Agent interrogates. Caller: "Pay the customs clearance fee immediately. Transfer the amount to this account id. Do not disconnect and do not tell anyone in the family." Agent: "Verdict: this is a scam, risk score…" — zoom on the red card and the quoted red flags. Minimal narration; the agent's voice carries it. |
| 0:55–1:10 | Face or voiceover over the frozen red verdict card. | "Most voice agents take orders. This one cross-examines. A three-agent crew — Scout, Interrogator, Auditor — interrogates the caller's story in real time, and every point of the score quotes the exact words that earned it." |
| 1:10–1:40 | Second live call, genuine script G01 (bank fraud alert), `/verdict` beside it. | "The hard part is not flagging real callers. A genuine bank fraud alert shares vocabulary with a scam — listen." Read G01; agent verdicts "likely genuine"; point at the legitimacy cues quoted on screen ("we will never ask for your OTP"). |
| 1:40–2:00 | Dashboard presets + `/eval` page. One click: Hindi (romanised) scam preset; then eval summary cards. | "18 international scam patterns, from digital arrest to SIM-swap to executive voice-clone wire fraud, with romanised Hindi, Tamil and Spanish coverage. 48 scripted calls — 24 scam, 24 genuine — strict accuracy 48 of 48, zero false positives. Scripted and author-written, and we say so: that validates the implementation, not field accuracy." |
| 2:00–2:25 | Architecture diagram (README Mermaid) + repo tree + terminal `node --test`. | "Twilio Conversation Relay handles speech; our zero-dependency Node server speaks its WebSocket protocol. The verdict is deterministic and explainable — an optional LLM can summarise but never override it. 27 automated tests." |
| 2:25–2:40 | Phone number + live URL large on screen; dial tone / greeting sting. | "Judges: dial [NUMBER], improvise your own scam — demand an OTP, impose secrecy, threaten a freeze — and watch the verdict page. RakshaVaani Voice Shield. Don't just detect the scam call. Interrogate it." |

## Recording checklist

- [ ] Live test matrix passed on the real number first (`docs/CONVERSATION-RELAY-WIRING.md` Phase 4): scam verdict, genuine verdict, interrupt, silence, DTMF.
- [ ] Audio levels checked: agent voice intelligible on phone speaker; no dead air >2s (cut it in edit, never fake the call).
- [ ] Browser zoomed so score, verdict label and quoted red flags are readable at 720p.
- [ ] Phone number (international format) and live URL visible in final frame; captions enabled/corrected.
- [ ] Export ≤2:55, upload **public** on YouTube, paste link into Devpost, verify link opens logged-out.
- [ ] No third-party trademarks, copyrighted music, or real victim audio anywhere.
