'use strict';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let sessionId = null;
const chat = document.getElementById('chat'), input = document.getElementById('input'), result = document.getElementById('result');
function bubble(who, text) { chat.insertAdjacentHTML('beforeend',
  `<div class="msg ${who}"><small>${who === 'caller' ? 'SUSPICIOUS CALLER' : 'VOICE SHIELD AGENT'}</small>${esc(text)}</div>`);
  chat.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
async function send(text) {
  if (!text.trim()) return;
  bubble('caller', text); input.value = '';
  const r = await (await fetch('/api/session', { method: 'POST', headers: {'content-type':'application/json'},
    body: JSON.stringify({ sessionId, utterance: text }) })).json();
  sessionId = r.sessionId; bubble('agent', r.say);
  result.innerHTML = `<div class="verdict ${r.verdict}"><div class="score">${r.score}<span style="font-size:18px;color:var(--muted)">/100 · ${esc(r.verdict.replace('_',' '))}</span></div>
    <p>${esc(r.headline)}</p>${(r.patterns||[]).map(p=>`<span class="tag">${esc(p.label)}</span>`).join('')}
    <ul>${r.redFlags.map(f=>`<li><strong>${esc(f.label)}</strong> (+${f.weight}) — “${esc(f.quote)}”</li>`).join('') || '<li>No red flags yet.</li>'}</ul>
    ${r.legitimacyCues.length ? `<p>Legitimacy cues: ${r.legitimacyCues.map(f=>esc(f.label)).join('; ')}</p>` : ''}
    ${r.advisoryNote ? `<p>${esc(r.advisoryNote)}</p>` : ''}</div>`;
}
const SCRIPTS = {
  scam: ['This is the courier department. Your parcel is held at customs because illegal items were found in the package.',
         'To avoid a police case you must pay the customs clearance fee immediately. Transfer the amount to this account id I am sending on WhatsApp.',
         'Do not disconnect the call and do not tell anyone in the family until the clearance is done.'],
  genuine: ["This is your bank's fraud team. We noticed a suspicious transaction and have declined it.",
            'We will never ask for your OTP, PIN or password. No action is needed if you recognise the payment.',
            'If you do not recognise it, hang up and call the number on your card. Your reference number is FRD-48291.'],
};
async function play(name) { reset(); for (const line of SCRIPTS[name]) { await send(line); await new Promise(r=>setTimeout(r,700)); } }
function reset() { sessionId = null; chat.innerHTML = ''; result.innerHTML = ''; }
document.getElementById('send').onclick = () => send(input.value);
document.getElementById('demo-scam').onclick = () => play('scam');
document.getElementById('demo-genuine').onclick = () => play('genuine');
document.getElementById('reset').onclick = reset;
input.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(input.value); });
