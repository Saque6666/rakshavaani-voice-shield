'use strict';
const { CallSession } = require('./crew');
/**
 * Twilio Conversation Relay WebSocket protocol (JSON text frames).
 * Inbound : setup {callSid,from,to,customParameters}
 *           prompt {voicePrompt,lang,last}
 *           interrupt {utteranceUntilInterrupt,durationUntilInterruptMs}
 *           dtmf {digit}   error {...}
 * Outbound: text {token,last,interruptible}  — spoken by Twilio TTS
 *           end  {handoffData}               — ends the relay session
 * handleRelayMessage is pure/testable; server.js owns the socket framing.
 * onVerdict(sessionId, result) lets the live verdict page update mid-call.
 */
function createRelayHandler({ onVerdict, loadSettings } = {}) {
  const sessions = new Map();
  const settingsOf = () => { try { return (loadSettings || require('./settings').load)(); } catch { return {}; } };
  return async function handle(msg) {
    if (!msg || typeof msg.type !== 'string') return [];
    switch (msg.type) {
      case 'setup': {
        const s = new CallSession(msg.callSid || `call-${Date.now()}`, settingsOf());
        s.from = msg.from || null; s.to = msg.to || null;
        sessions.set(s.id, s);
        return []; // welcomeGreeting in TwiML already spoke; don't double-greet
      }
      case 'prompt': {
        if (msg.last === false) return []; // partial transcript; wait for final
        const s = sessions.get(msg.callSid) || [...sessions.values()].at(-1) || new CallSession('relay', settingsOf());
        sessions.set(s.id, s);
        const r = await s.hear(msg.voicePrompt || '', { withLlm: true });
        if (onVerdict) onVerdict(s.id, r);
        const out = [{ type: 'text', token: r.say, last: true, interruptible: true }];
        if (r.done) out.push({ type: 'end', handoffData: JSON.stringify({ verdict: r.verdict, score: r.score }) });
        return out;
      }
      case 'interrupt': return []; // caller barged in; next prompt carries their words
      case 'dtmf': {
        const s = [...sessions.values()].at(-1);
        if (!s) return [];
        const r = await s.hear(`Caller pressed key ${msg.digit}.`, {});
        if (onVerdict) onVerdict(s.id, r);
        return [{ type: 'text', token: r.say, last: true, interruptible: true }];
      }
      case 'error': return [{ type: 'text', token: 'Sorry, there was a connection problem. Please call back.', last: true }];
      default: return [];
    }
  };
}
module.exports = { createRelayHandler };
