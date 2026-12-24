'use strict';
const { scout } = require('./scout');
const { audit } = require('./auditor');
const { nextQuestion } = require('./interrogator');
const { advisoryNote } = require('./llm');

/**
 * One call session with the three-role crew.
 *   Scout        – extracts claims/signals from each caller utterance
 *   Interrogator – picks the verification question most likely to break the script
 *   Auditor      – scores everything so far, quotes red flags, issues verdict
 * The agent speaks the interrogation question while the call is still
 * ambiguous; once the Auditor is confident (scam >= scamThreshold, or
 * >=maxTurns turns, or >=3 turns with a stable likely_genuine), it speaks
 * the verdict and ends. If the caller deflects a verification question the
 * Interrogator escalates and ends the call instead of circling.
 * `settings` (language aside) comes from src/settings.js — defaults
 * reproduce the original behaviour (scam >= 60, suspicious >= 35, 5 turns).
 */
class CallSession {
  constructor(id, settings = {}) {
    this.id = id; this.turns = []; this.findings = []; this.asked = [];
    this.startedAt = new Date().toISOString();
    this.settings = {
      scamThreshold: settings.scamThreshold ?? 60,
      suspiciousThreshold: settings.suspiciousThreshold ?? 35,
      maxTurns: settings.maxTurns ?? 5,
      llmEnabled: settings.llmEnabled ?? true,
      language: settings.language || 'en-US',
      strictness: settings.strictness || 'standard',
    };
  }
  /** Feed one caller utterance; returns what the voice agent should say next. */
  async hear(utterance, opts = {}) {
    const text = String(utterance || '').trim();
    this.turns.push(text);
    const found = scout(text); this.findings.push(found);
    const result = audit(this.findings, { scam: this.settings.scamThreshold, suspicious: this.settings.suspiciousThreshold });
    let done = result.verdict === 'scam' || this.turns.length >= this.settings.maxTurns ||
      (this.turns.length >= 3 && result.verdict === 'likely_genuine');
    let say, question = null;
    if (done) {
      say = verdictSpeech(result);
    } else {
      question = nextQuestion(this.findings, this.asked);
      if (question) {
        this.asked.push(question.id); say = question.text;
        if (question.id === 'escalate') done = true; // deflection after verification: end the call
      } else { say = verdictSpeech(result); done = true; }
    }
    const useLlm = opts.withLlm && this.settings.llmEnabled;
    const note = useLlm ? await advisoryNote({ transcript: this.turns.join('\n'), verdict: result.verdict }) : null;
    return { sessionId: this.id, turn: this.turns.length, say, question, done,
             ...result, advisoryNote: note, transcript: [...this.turns] };
  }
}
function verdictSpeech(r) {
  const top = r.redFlags.slice(0, 3).map(f => f.label.toLowerCase()).join('; ');
  if (r.verdict === 'scam')
    return `Verdict: this is a scam, risk score ${r.score} out of 100. Red flags: ${top}. Hang up now. Do not pay and do not share any code. Call the organisation yourself on its official number.`;
  if (r.verdict === 'suspicious')
    return `Verdict: suspicious, risk score ${r.score} out of 100. Warning signs: ${top || 'unverifiable claims'}. Do not act on this call. Hang up and verify through the official number or app.`;
  return `Verdict: likely genuine, risk score ${r.score} out of 100. No strong scam pattern detected. For any payment, still use the official app or branch.`;
}
/** One-shot analysis of a full transcript (array of caller turns or one string). */
async function analyse(input, opts = {}) {
  const turns = Array.isArray(input) ? input : String(input).split(/\n+/).filter(Boolean);
  const s = new CallSession(opts.id || 'oneshot', opts.settings || {});
  let last = null;
  for (const t of turns) last = await s.hear(t, opts);
  return last || { verdict: 'likely_genuine', score: 0, redFlags: [], legitimacyCues: [], patterns: [], transcript: [] };
}
module.exports = { CallSession, analyse, verdictSpeech };
