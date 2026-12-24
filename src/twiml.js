'use strict';
const esc = s => String(s).replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
const GREETING = 'RakshaVaani Voice Shield. Describe the suspicious call, or play the caller\u2019s words. I will interrogate the story and give a live verdict. What did the caller say first?';
/**
 * TwiML for the number's Voice webhook: hands the call to Conversation Relay,
 * which does speech-to-text / text-to-speech and talks JSON to our WebSocket.
 */
function twiml({ wsUrl, language = 'en-US', voice, ttsProvider, transcriptionProvider } = {}) {
  if (!wsUrl || !/^wss:\/\//.test(wsUrl)) throw new Error('PUBLIC_WS_URL must be a wss:// URL (Twilio rejects plain ws://)');
  const attrs = [`url="${esc(wsUrl)}"`, `welcomeGreeting="${esc(GREETING)}"`, `language="${esc(language)}"`,
    'interruptible="speech"', 'dtmfDetection="true"'];
  if (voice) attrs.push(`voice="${esc(voice)}"`);
  if (ttsProvider) attrs.push(`ttsProvider="${esc(ttsProvider)}"`);
  if (transcriptionProvider) attrs.push(`transcriptionProvider="${esc(transcriptionProvider)}"`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n  <Connect>\n    <ConversationRelay ${attrs.join(' ')} />\n  </Connect>\n</Response>`;
}
module.exports = { twiml, GREETING };
