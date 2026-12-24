'use strict';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let sessionId = null;
let lastText = '';
let playing = false;
const chat = document.getElementById('chat'), input = document.getElementById('input'),
  result = document.getElementById('result'), status = document.getElementById('status'),
  sendBtn = document.getElementById('send');
const demoBtns = ['demo-scam', 'demo-genuine', 'demo-hindi', 'demo-police'].map(id => document.getElementById(id));
const WELCOME = 'Hi — I’m Voice Shield. Paste what the caller just said, or tap “Play a scam call” below to watch me interrogate one. If it’s a scam, I’ll show you the exact words that prove it.';
function bubble(who, text) { chat.insertAdjacentHTML('beforeend',
  `<div class="msg ${who}"><small>${who === 'caller' ? 'SUSPICIOUS CALLER' : 'VOICE SHIELD AGENT'}</small>${esc(text)}</div>`);
  chat.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
function welcome() { chat.innerHTML = `<div class="msg agent"><small>VOICE SHIELD AGENT</small>${esc(WELCOME)}</div>`; }
function setBusy(busy) {
  sendBtn.disabled = busy; sendBtn.textContent = busy ? 'Checking…' : 'Send caller turn';
  const lock = busy || playing;
  demoBtns.forEach(b => { b.disabled = lock; });
  document.getElementById('cta-demo').disabled = lock;
  document.getElementById('cta-genuine').disabled = lock;
}
const VERDICT_LABEL = { scam: 'SCAM — hang up', suspicious: 'SUSPICIOUS — verify independently', likely_genuine: 'LIKELY GENUINE' };
function renderResult(r) {
  const flags = r.redFlags.map(f =>
    `<li><strong>${esc(f.label)}</strong> <span class="weight">+${f.weight}</span><blockquote>“${esc(f.quote)}”</blockquote></li>`).join('');
  const cues = (r.legitimacyCues || []).map(f =>
    `<li><strong>${esc(f.label)}</strong> <span class="weight">${f.weight}</span><blockquote>“${esc(f.quote)}”</blockquote></li>`).join('');
  result.innerHTML = `<div class="verdict ${r.verdict}">
    <div class="row" style="justify-content:space-between"><span class="verdict-label">${VERDICT_LABEL[r.verdict] || esc(r.verdict)}</span>
    <span class="tag">turn ${r.turn}${r.done ? ' · final verdict' : ' · interrogating…'}</span></div>
    <div class="score">${r.score}<span class="score-max">/100 risk</span></div>
    <div class="meter" role="img" aria-label="Risk score ${r.score} out of 100"><div class="meter-fill ${r.verdict}" style="width:${r.score}%"></div></div>
    <p class="headline">${esc(r.headline)}</p>
    ${(r.patterns || []).map(p => `<span class="tag">${esc(p.label)}</span>`).join('')}
    ${flags ? `<h4>Red flags — quoted from the caller</h4><ul class="flags">${flags}</ul>` : '<p>No red flags yet.</p>'}
    ${cues ? `<h4>Legitimacy cues — why this may be genuine</h4><ul class="flags cues">${cues}</ul>` : ''}
    ${(r.advice || []).length ? `<h4>What to do</h4><ul>${r.advice.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    ${r.advisoryNote ? `<p>${esc(r.advisoryNote)}</p>` : ''}
    ${r.done ? `<p>✓ Verdict ready — saved to <a href="/history">History</a> with its full trace and the settings it ran under.</p>
    <div class="row"><button type="button" id="try-again">Try another call</button>
    <a href="/verdict"><button type="button" class="ghost">Watch it on Live verdict</button></a></div>` : ''}</div>`;
  const again = document.getElementById('try-again');
  if (again) again.onclick = () => { reset(); input.focus(); document.getElementById('simulator').scrollIntoView({ behavior: 'smooth' }); };
  if (r.done) result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
function showError() {
  status.innerHTML = `<div class="error-box" role="alert"><strong>Couldn’t reach the server.</strong> Your message wasn’t checked. Check your connection, then <button type="button" class="ghost" id="retry">try again</button>.</div>`;
  document.getElementById('retry').onclick = () => { status.innerHTML = ''; send(lastText); };
}
async function send(text, opts = {}) {
  if (!text.trim() || (sendBtn.disabled && !opts.force) || (playing && !opts.force)) return;
  lastText = text;
  bubble('caller', text); input.value = '';
  setBusy(true); status.textContent = 'Voice Shield is checking the caller’s story…';
  try {
    const res = await fetch('/api/session', { method: 'POST', headers: {'content-type':'application/json'},
      body: JSON.stringify({ sessionId, utterance: text }) });
    if (!res.ok) throw new Error('server error ' + res.status);
    const r = await res.json();
    sessionId = r.sessionId; status.textContent = ''; bubble('agent', r.say); renderResult(r);
  } catch (e) { status.textContent = ''; showError(); }
  setBusy(false);
}
const SCRIPTS = {
  scam: ['This is the courier department. Your parcel is held at customs because illegal items were found in the package.',
         'To avoid a police case you must pay the customs clearance fee immediately. Transfer the amount to this account id I am sending on WhatsApp.',
         'Do not disconnect the call and do not tell anyone in the family until the clearance is done.'],
  genuine: ["This is your bank's fraud team. We noticed a suspicious transaction and have declined it.",
            'We will never ask for your OTP, PIN or password. No action is needed if you recognise the payment.',
            'If you do not recognise it, hang up and call the number on your card. Your reference number is FRD-48291.'],
  hindi: ['Main police officer bol raha hoon. Aapke naam par giraftari warrant hai, yeh digital giraftari hai.',
          'Phone mat kato aur kisi ko mat batao. Abhi turant is account mein paisa bhejo, warna giraftar ho jaoge.',
          'OTP batao taaki hum verification complete karein.'],
  police: ['Hello, this is a police officer speaking from the local station about a wallet handed in with your name in it.',
           'Please attend the station in person with photo ID to collect it. Your reference number is LST-66410.',
           'No payment is needed and we will never ask for bank codes. You can verify by calling the station number on the official website.'],
};
async function play(name) {
  if (playing) return;
  reset(); playing = true; setBusy(true);
  status.textContent = 'Playing a sample call — the agent answers each line…';
  for (const line of SCRIPTS[name]) { await send(line, { force: true }); await new Promise(r => setTimeout(r, 700)); }
  playing = false; setBusy(false); status.textContent = '';
}
function reset() { sessionId = null; result.innerHTML = ''; status.innerHTML = ''; welcome(); }
sendBtn.onclick = () => send(input.value);
document.getElementById('demo-scam').onclick = () => play('scam');
document.getElementById('demo-genuine').onclick = () => play('genuine');
document.getElementById('demo-hindi').onclick = () => play('hindi');
document.getElementById('demo-police').onclick = () => play('police');
document.getElementById('reset').onclick = reset;
document.getElementById('cta-demo').onclick = () => { document.getElementById('simulator').scrollIntoView({ behavior: 'smooth' }); play('scam'); };
document.getElementById('cta-genuine').onclick = () => { document.getElementById('simulator').scrollIntoView({ behavior: 'smooth' }); play('genuine'); };
input.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(input.value); });
