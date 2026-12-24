'use strict';
/* Shared site helpers: surface this deployment's honest limits in plain
   language, from /api/health. On the Vercel demo the live phone line
   (Twilio Conversation Relay) cannot run and history/settings live only
   in per-instance /tmp, so they may reset. Locally both work and no
   notice is shown. Fails silently if the health check itself fails. */
async function voiceShieldHealth() {
  try {
    const r = await fetch('/api/health');
    if (!r.ok) return null;
    return await r.json();
  } catch (e) { return null; }
}
document.addEventListener('DOMContentLoaded', async () => {
  const h = await voiceShieldHealth();
  if (!h) return;
  const demo = document.getElementById('demo-notice');
  if (demo && (h.relaySupported === false || h.twilioConfigured === false)) {
    demo.hidden = false;
    demo.innerHTML = '<strong>Web demo:</strong> the live phone line isn&rsquo;t connected on this site, so you can&rsquo;t dial in here — but the simulator below runs the exact same crew. To hear it on a real call, run it on a long-running host (see <a href="/about">About</a>).';
  }
  const storage = document.getElementById('storage-note');
  if (storage && h.storage === 'ephemeral-tmp') {
    storage.hidden = false;
    storage.textContent = 'On this demo site, this is kept only while the server instance is warm — it may disappear at any time. Run the app locally for permanent storage.';
  }
});
