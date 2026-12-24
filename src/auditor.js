'use strict';
/**
 * Auditor: turns accumulated Scout findings into a calibrated verdict.
 * Score 0–100. Verdict bands come from `thresholds` (defaults: >=60 scam,
 * >=35 suspicious) so the /settings page can move them without touching
 * the scoring logic. Repeated same signal counts once (a caller repeating
 * "immediately" is one tactic, not five). Distinct categories stack at half
 * weight after the first, because mixed scripts (courier + arrest) are a
 * known escalation pattern. Every point is traceable to a quoted red flag
 * — no black-box score.
 */
function audit(findings, thresholds = {}) {
  const scamAt = thresholds.scam ?? 60, suspAt = thresholds.suspicious ?? 35;
  const seen = new Map();
  for (const f of findings) for (const s of f.signals) if (!seen.has(s.id)) seen.set(s.id, s);
  const cats = new Map();
  for (const f of findings) for (const c of f.categories) if (!cats.has(c.id)) cats.set(c.id, c);

  let score = 0; const reasons = [];
  for (const s of seen.values()) { score += s.weight; reasons.push({ kind: s.weight >= 0 ? 'red_flag' : 'legitimacy', ...s }); }
  [...cats.values()].forEach((c, i) => {
    const w = i === 0 ? c.weight : Math.round(c.weight / 2);
    score += w; reasons.push({ kind: 'pattern', id: c.id, label: `Matches known pattern: ${c.label}`, weight: w, quote: c.quote });
  });
  score = Math.max(0, Math.min(100, score));
  const verdict = score >= scamAt ? 'scam' : score >= suspAt ? 'suspicious' : 'likely_genuine';
  const headline = {
    scam: 'This matches a known scam script. Do not pay, do not share codes, hang up.',
    suspicious: 'Several warning signs. Verify independently before doing anything asked.',
    likely_genuine: 'No strong scam pattern detected. Still verify through official channels for any payment.',
  }[verdict];
  const advice = {
    scam: ['Hang up now.','Do not share OTP, PIN, password or screen access.','Call the organisation on its official number (card / statement / official site).','Report the number to your bank / carrier / local cybercrime portal.'],
    suspicious: ['Pause — urgency is the weapon.','Hang up and call back on the official number.','Never pay to a personal account or approve a request to "receive" money.'],
    likely_genuine: ['For any payment or credential, still use the official app/branch.','Keep the reference number for your records.'],
  }[verdict];
  return { score, verdict, headline, advice, thresholds: { scam: scamAt, suspicious: suspAt },
    redFlags: reasons.filter(r => r.weight > 0).sort((a,b)=>b.weight-a.weight),
    legitimacyCues: reasons.filter(r => r.weight < 0),
    patterns: [...cats.values()].map(c => ({ id:c.id, label:c.label })) };
}
module.exports = { audit };
