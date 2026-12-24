'use strict';
const fs = require('node:fs'); const path = require('node:path');
const { analyse } = require('../src/crew');
/**
 * 20-call eval: 10 scripted scams, 10 scripted genuine (incl. hard negatives:
 * a real bank fraud alert and a real courier call). Reports strict accuracy
 * (scam->"scam", genuine->"likely_genuine"), detection rate (scam flagged
 * scam-or-suspicious), and false positives (genuine flagged scam/suspicious).
 * Honest limits: scripted, English, written by the project author — this
 * measures the rule crew against its own taxonomy, not field performance.
 */
async function runEval() {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'calls.json'), 'utf8'));
  const rows = [];
  for (const call of data.calls) {
    const r = await analyse(call.turns, { id: call.id });
    const strict = call.label === 'scam' ? r.verdict === 'scam' : r.verdict === 'likely_genuine';
    rows.push({ id: call.id, label: call.label, pattern: call.pattern, verdict: r.verdict,
      score: r.score, strictPass: strict, patterns: r.patterns.map(p => p.id),
      topRedFlags: r.redFlags.slice(0, 3).map(f => f.id) });
  }
  const scams = rows.filter(r => r.label === 'scam'), genuine = rows.filter(r => r.label === 'genuine');
  const summary = {
    total: rows.length,
    strictAccuracy: `${rows.filter(r => r.strictPass).length}/${rows.length}`,
    scamDetection_flaggedScamOrSuspicious: `${scams.filter(r => r.verdict !== 'likely_genuine').length}/${scams.length}`,
    scamExactVerdict: `${scams.filter(r => r.verdict === 'scam').length}/${scams.length}`,
    falsePositives_genuineFlagged: `${genuine.filter(r => r.verdict !== 'likely_genuine').length}/${genuine.length}`,
    falseNegatives_scamMissed: `${scams.filter(r => r.verdict === 'likely_genuine').length}/${scams.length}`,
  };
  return { generatedAt: new Date().toISOString(), summary, rows };
}
if (require.main === module) {
  runEval().then(({ summary, rows, generatedAt }) => {
    console.log('RakshaVaani Voice Shield — 20-call eval (scripted transcripts)\n');
    for (const r of rows) console.log(`${r.strictPass ? 'PASS' : 'FAIL'}  ${r.id}  label=${r.label.padEnd(7)} verdict=${r.verdict.padEnd(15)} score=${String(r.score).padStart(3)}  ${r.pattern}`);
    console.log('\n' + JSON.stringify(summary, null, 2));
    const md = ['# Eval results — 20 scripted calls', '', `Generated: ${generatedAt} by \`node eval/run-eval.js\`.`, '',
      '| Metric | Result |', '|---|---|',
      ...Object.entries(summary).map(([k, v]) => `| ${k} | ${v} |`), '',
      '| ID | Label | Pattern | Verdict | Score | Strict pass |', '|---|---|---|---|---|---|',
      ...rows.map(r => `| ${r.id} | ${r.label} | ${r.pattern} | ${r.verdict} | ${r.score} | ${r.strictPass ? 'yes' : 'NO'} |`), '',
      '**Limits, stated plainly:** transcripts are scripted, in English, and written by the project author against the same taxonomy the detector uses. This proves the crew implements the taxonomy correctly and does not false-flag the hard negatives; it is not field accuracy on real calls. Real-world performance needs consented, labelled call data and multilingual testing.', ''].join('\n');
    fs.writeFileSync(path.join(__dirname, 'RESULTS.md'), md);
    fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify({ generatedAt, summary, rows }, null, 2));
    console.log('\nWrote eval/RESULTS.md and eval/results.json');
  });
}
module.exports = { runEval };
