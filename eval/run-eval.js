'use strict';
const fs = require('node:fs'); const path = require('node:path');
const { analyse } = require('../src/crew');
/**
 * Scripted-call eval (currently 60 calls: 30 scam, 30 genuine).
 * English plus romanised Hindi/Tamil/Spanish samples; hard negatives include
 * a genuine bank fraud alert, urgent airline rebooking, a police
 * lost-property call, and genuine multilingual bank alerts.
 * Reports strict accuracy (scam->"scam", genuine->"likely_genuine"),
 * detection rate (scam flagged scam-or-suspicious), false positives
 * (genuine flagged), and per-language strict accuracy.
 * Honest limits: scripted, author-written, romanised (not native script,
 * not speech-to-text) — this measures the rule crew against its own
 * taxonomy, not field performance on real calls.
 */
async function runEval() {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'calls.json'), 'utf8'));
  const rows = [];
  for (const call of data.calls) {
    const r = await analyse(call.turns, { id: call.id });
    const strict = call.label === 'scam' ? r.verdict === 'scam' : r.verdict === 'likely_genuine';
    rows.push({ id: call.id, label: call.label, pattern: call.pattern, language: call.language || 'en',
      verdict: r.verdict, score: r.score, strictPass: strict, patterns: r.patterns.map(p => p.id),
      topRedFlags: r.redFlags.slice(0, 3).map(f => f.id),
      legitimacyCues: r.legitimacyCues.map(f => f.id) });
  }
  const scams = rows.filter(r => r.label === 'scam'), genuine = rows.filter(r => r.label === 'genuine');
  const byLanguage = {};
  for (const lang of [...new Set(rows.map(r => r.language))]) {
    const subset = rows.filter(r => r.language === lang);
    byLanguage[lang] = `${subset.filter(r => r.strictPass).length}/${subset.length}`;
  }
  const summary = {
    total: rows.length,
    strictAccuracy: `${rows.filter(r => r.strictPass).length}/${rows.length}`,
    scamDetection_flaggedScamOrSuspicious: `${scams.filter(r => r.verdict !== 'likely_genuine').length}/${scams.length}`,
    scamExactVerdict: `${scams.filter(r => r.verdict === 'scam').length}/${scams.length}`,
    falsePositives_genuineFlagged: `${genuine.filter(r => r.verdict !== 'likely_genuine').length}/${genuine.length}`,
    falseNegatives_scamMissed: `${scams.filter(r => r.verdict === 'likely_genuine').length}/${scams.length}`,
    strictAccuracyByLanguage: byLanguage,
  };
  return { generatedAt: new Date().toISOString(), summary, rows };
}
if (require.main === module) {
  runEval().then(({ summary, rows, generatedAt }) => {
    console.log(`RakshaVaani Voice Shield — ${rows.length}-call eval (scripted transcripts)\n`);
    for (const r of rows) console.log(`${r.strictPass ? 'PASS' : 'FAIL'}  ${r.id}  label=${r.label.padEnd(7)} lang=${r.language.padEnd(14)} verdict=${r.verdict.padEnd(15)} score=${String(r.score).padStart(3)}  ${r.pattern}`);
    console.log('\n' + JSON.stringify(summary, null, 2));
    const flat = Object.entries(summary).flatMap(([k, v]) =>
      v && typeof v === 'object' ? Object.entries(v).map(([lang, val]) => [`${k} (${lang})`, val]) : [[k, v]]);
    const multiScam = rows.filter(r => r.label === 'scam' && r.language !== 'en').length;
    const multiGenuine = rows.filter(r => r.label === 'genuine' && r.language !== 'en').length;
    const nScam = rows.filter(r => r.label === 'scam').length, nGenuine = rows.filter(r => r.label === 'genuine').length;
    const md = [`# Eval results — ${rows.length} scripted calls`, '', `Generated: ${generatedAt} by \`node eval/run-eval.js\`.`, '',
      `${nScam} scripted scam calls and ${nGenuine} scripted genuine calls. English plus romanised Hindi, Tamil and Spanish samples (${multiScam} scam, ${multiGenuine} genuine). Hard negatives include a genuine bank fraud alert, urgent airline rebooking, a police lost-property call, cash-on-delivery, and genuine multilingual bank alerts that mention OTPs only to say "never share".`, '',
      '| Metric | Result |', '|---|---|',
      ...flat.map(([k, v]) => `| ${k} | ${v} |`), '',
      '| ID | Label | Language | Pattern | Verdict | Score | Strict pass | Top red flags / legitimacy cues |', '|---|---|---|---|---|---|---|---|',
      ...rows.map(r => `| ${r.id} | ${r.label} | ${r.language} | ${r.pattern} | ${r.verdict} | ${r.score} | ${r.strictPass ? 'yes' : 'NO'} | ${(r.label === 'scam' ? r.topRedFlags : r.legitimacyCues).join(', ') || '—'} |`), '',
      '**Limits, stated plainly:** transcripts are scripted and written by the project author against the same taxonomy the detector uses. Multilingual samples are romanised text, not native script and not speech-to-text output, so they test keyword coverage only. This proves the crew implements the taxonomy correctly and does not false-flag the hard negatives in this set; it is **not** field accuracy on real calls. Real-world performance needs consented, labelled call data, native-script and ASR-noise testing, and adversarial paraphrases the author did not write.', ''].join('\n');
    fs.writeFileSync(path.join(__dirname, 'RESULTS.md'), md);
    fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify({ generatedAt, summary, rows }, null, 2));
    console.log('\nWrote eval/RESULTS.md and eval/results.json');
  });
}
module.exports = { runEval };
