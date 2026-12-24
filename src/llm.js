'use strict';
/**
 * Optional LLM hook. Core verdict NEVER depends on it: the deterministic
 * Scout/Interrogator/Auditor crew works with no API key and no paid service.
 * If LLM_API_KEY + LLM_MODEL are set, an OpenAI-compatible endpoint
 * (LLM_BASE_URL, default https://api.openai.com/v1) is asked for a short
 * advisory note only. It cannot change the score or verdict, and any
 * failure/timeout silently returns null.
 */
async function advisoryNote({ transcript, verdict }, env = process.env, fetchFn = globalThis.fetch) {
  if (!env.LLM_API_KEY || !env.LLM_MODEL || typeof fetchFn !== 'function') return null;
  const base = (env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
    const res = await fetchFn(`${base}/chat/completions`, {
      method: 'POST', signal: ctl.signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${env.LLM_API_KEY}` },
      body: JSON.stringify({ model: env.LLM_MODEL, max_tokens: 120, messages: [
        { role: 'system', content: 'You summarise suspected phone-scam calls in one or two plain sentences for a potential victim. Do not give a verdict; a separate system already did.' },
        { role: 'user', content: `Deterministic verdict: ${verdict}. Caller said:\n${String(transcript).slice(0, 3000)}` },
      ]}),
    }).finally(() => clearTimeout(t));
    if (!res.ok) return null;
    const data = await res.json();
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch { return null; }
}
module.exports = { advisoryNote };
