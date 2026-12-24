'use strict';
const { TAXONOMY } = require('./taxonomy');

/** Signal catalogue. weight>0 raises scam score, weight<0 is a legitimacy cue. */
const SIGNALS = [
  // --- hard asks: things no legitimate organisation requests by phone ---
  { id:'ask_otp', label:'Asks for a one-time code / OTP', weight:30,
    re:/(share|tell|read|give|enter|confirm|batao|bataiye|bhejo|sollunga|sollu|anuppunga|digame|dígame|comparte|comparta).{0,30}(otp|one[- ]time (code|password|pin)|verification code|security code|sms code|codigo|código)|(otp|codigo|código).{0,20}(batao|sollunga|digame|dígame|share karo)/i },
  { id:'ask_pin_password', label:'Asks for PIN / password / CVV', weight:30,
    re:/(share|tell|give|enter|confirm|batao|sollunga|digame|dígame).{0,30}(pin|cvv|password|passcode|card number|full card|clave|contrasena|contraseña)/i },
  { id:'ask_remote_access', label:'Asks to install remote-access / screen-sharing software', weight:28,
    re:/(install|download|open).{0,40}(anydesk|teamviewer|quicksupport|remote|screen ?shar)/i },
  { id:'ask_transfer_personal', label:'Directs payment to a personal / named individual account', weight:26,
    re:/(transfer|send|pay|deposit|wire).{0,80}(to (my|this|the following) (account|number|wallet)|this (upi|account|wallet) id)|(pay|transfer|send|deposit).{0,120}personal account|(paisa|paise|amount).{0,30}(bhejo|transfer karo).{0,40}(account|khate)|(panam|kaasu).{0,30}(anuppunga|transfer pannunga).{0,40}(account|kanakku)|(transfiera|envie|envíe|mande).{0,40}(dinero|fondos).{0,40}(esta cuenta|mi cuenta)/i },
  { id:'ask_gift_crypto', label:'Demands gift cards / crypto / vouchers', weight:28,
    re:/(pay|buy|purchase|send|compre|pague).{0,40}(gift cards?|bitcoin|crypto|vouchers?|steam cards?|google play|tarjetas de regalo)/i },
  { id:'ask_fee_to_release', label:'Advance fee demanded to release money/prize/loan/parcel', weight:22,
    re:/(pay|deposit|transfer).{0,50}(fee|charge|tax|deposit).{0,50}(to (release|claim|unlock|receive|get)|before (we|you) (can|receive))/i },
  { id:'ask_banking_while_watching', label:'Asks to open banking / payment app while they watch or stay connected', weight:20,
    re:/(open|log ?in to|login to).{0,30}(banking|bank|payment) app.{0,40}(while|so i|connected|watch)/i },
  { id:'ask_click_link', label:'Pushes a link sent by SMS/WhatsApp to act on', weight:14,
    re:/(click|open|tap) (on )?(the|this) link|link (par|la) click (karo|pannunga)|haga clic en el enlace/i },
  { id:'ask_approve_request', label:'Asks to approve a payment/collect request to "receive" money', weight:24,
    re:/approve (the )?(collect |payment )?request|(request|collect request) approve (karo|pannunga)|apruebe la solicitud/i },
  // --- pressure tactics ---
  { id:'threat_arrest', label:'Threatens arrest / legal action', weight:22,
    re:/(arrest|jail|prison|legal action|court case|warrant).{0,40}(today|tonight|immediately|if you|unless|within)|giraftar ho jaoge|arrest aagiduvinga|sera arrestado|será arrestado/i },
  { id:'threat_freeze_disconnect', label:'Threatens freeze / disconnection / closure', weight:16,
    re:/(account|sim|wallet|connection|card|service).{0,30}(frozen|blocked|suspended|disconnected|closed|deactivated).{0,30}(today|tonight|within|immediately|if)|(account|khata) (band|block) ho jayega|kanakku block aagidum|cuenta (sera|será) bloqueada|bijli kat jayegi|current cut panniduvom/i },
  { id:'urgency', label:'Manufactured urgency / deadline pressure', weight:12,
    re:/(within (the next )?\d+ (minutes|hours)|in the next \d+|immediately|right now|today itself|before (it is|its) too late|last chance|expires? (today|in)|abhi turant|turant karo|ippo udane|udane pannunga|ahora mismo|inmediatamente|ultima oportunidad|última oportunidad)/i },
  { id:'secrecy', label:'Demands secrecy from family / bank staff', weight:20,
    re:/(do not|don'?t|never) (tell|inform|mention).{0,40}(anyone|family|bank|staff|branch|police|mom|dad|husband|wife)|keep (this|it) (secret|confidential|between us)|kisi ko mat batao|yarukkum solladhinga|yarukkum sollatheenga|no se lo (digas|diga) a nadie/i },
  { id:'stay_on_line', label:'Forbids hanging up / keeps victim on the line', weight:20,
    re:/(do not|don'?t|never) (disconnect|hang up|cut the call|end the call)|stay on (the )?(call|line)|keep (the )?call (open|connected)|phone mat kato|call cut mat karo|phone cut pannadhinga|no cuelgue|no cuelgues|mantengase en la linea|manténgase en la línea/i },
  { id:'channel_shift', label:'Moves conversation to WhatsApp/Telegram/personal number', weight:12,
    re:/(continue|talk|chat|message|contact).{0,30}(whatsapp|telegram|signal|my personal number)|whatsapp (par aao|la vaanga|par baat)|continue por whatsapp/i },
  { id:'impersonation_authority', label:'Claims police / government / regulator authority', weight:14,
    re:/(i am|i\'m|this is|speaking from).{0,40}(police|officer|inspector|federal|tax (department|officer)|customs|immigration|court|central bank|regulator|cyber ?cell|crime branch)|main (police )?officer bol raha|naan police officer pesuren|soy (un )?oficial de policia|soy (un )?oficial de policía/i },
  { id:'impersonation_org', label:'Claims to represent a bank/company/courier', weight:6,
    re:/(i am|i\'m|this is|calling from|speaking from).{0,40}(bank|courier|delivery|support|department|company|airlines?|telecom|insurance)|bank se bol raha|bank la irundhu pesuren|llamo del banco|llamando del banco/i },
  { id:'refuses_verification', label:'Refuses / deflects independent verification', weight:20,
    re:/(no need|not necessary|don'?t|cannot|can'?t|won'?t).{0,40}(call (back|the branch|the number)|visit (the )?branch|verify|hang up)|if you (hang up|disconnect).{0,40}(arrest|freeze|blocked|lose|case)/i },
  { id:'evasive_identity', label:'Evasive about identity / case reference', weight:14,
    re:/(cannot|can'?t|not allowed to) (share|give|tell).{0,30}(my name|employee id|case (number|id)|reference|badge)/i },
  { id:'too_good', label:'Too-good-to-be-true return / prize', weight:14,
    re:/(guaranteed|double your|won|prize|free money|100% (profit|return)|paisa double|panam double|duplique su dinero|ha ganado un premio)/i },
  { id:'ask_seed_phrase', label:'Asks for crypto seed / recovery phrase or private key', weight:30,
    re:/(share|tell|give|enter|confirm).{0,30}(seed phrase|recovery phrase|private key|secret phrase)/i },
  { id:'ask_identity_docs', label:'Asks to send photos of passport / national ID / licence outside official channels', weight:16,
    re:/(send|upload|share|whatsapp).{0,40}(photo|picture|copy|scan).{0,30}(passport|national id|identity card|driving licen[cs]e|aadhaar|aadhar)/i },
  { id:'ask_unknown_app', label:'Pushes downloading an app/APK from a link they sent', weight:20,
    re:/(download|install).{0,40}(apk|app from (this|the) link|this link)/i },
  { id:'ask_scan_qr_pay', label:'Pushes scanning a QR code to pay / receive', weight:18,
    re:/scan (this|the) qr (code )?(to )?(pay|receive|get|claim|refund)/i },
  { id:'ask_overpayment_refund', label:'Asks to refund an alleged overpayment / difference', weight:22,
    re:/(refund|return|send back).{0,40}(difference|extra amount|excess|overpayment)/i },
  { id:'ask_deposit_to_withdraw', label:'Demands another deposit before withdrawal / earnings unlock', weight:22,
    re:/(withdrawal|earnings|salary|commission).{0,40}(blocked|locked|held) until you (deposit|pay)|deposit (more|again|another).{0,40}(withdraw|unlock|release)/i },
  // --- legitimacy cues (negative weight) ---
  { id:'legit_never_ask', label:'States they will never ask for codes/PIN/password', weight:-18,
    re:/(we|the bank|our (staff|team)) (will )?never ask.{0,50}(otp|pin|password|code|cvv)|hum kabhi (otp|pin|code) nahi (mangte|mangenge)|otp (ketka maattom|kekka maattom)|nunca (le )?pediremos.{0,40}(codigo|código|clave|contrasena|contraseña)/i },
  { id:'legit_hangup_verify', label:'Invites hanging up and calling the official number', weight:-20,
    re:/(hang up|disconnect).{0,60}(call|dial).{0,60}(number on (your|the) card|official (number|website)|number on (our|the) (website|statement|app))|phone kaat kar.{0,60}(card par|official number)|phone cut panni.{0,60}(official number|card la)|cuelgue y llame.{0,60}(numero oficial|número oficial|numero de su tarjeta|número de su tarjeta)/i },
  { id:'legit_reference', label:'Provides a verifiable reference / ticket / appointment', weight:-8,
    re:/(reference|ticket|case|appointment|booking|order) (number|id|no\.?)( is|:)?\s*[A-Z0-9-]{4,}/i },
  { id:'legit_no_action_needed', label:'Says no action / no payment is needed', weight:-14,
    re:/no (action|payment|fee) (is )?(needed|required|necessary)|you (do not|don'?t) need to (pay|do anything|share)|koi payment nahi karna|payment panna thevai illai|no necesita pagar|ningun pago|ningún pago/i },
  { id:'legit_in_person', label:'Offers in-person / official-app route', weight:-12,
    re:/(visit|come to|attend) (any|your nearest|the) (branch|office|depot|store|station)|inside (the|our) (official )?app|at (any|the) (branch|station)|branch ku vaanga|vaya a la sucursal/i },
  { id:'legit_confirm_only', label:'Asks only yes/no confirmation of a transaction', weight:-10,
    re:/(reply|press|say) (yes|no|1|2).{0,50}(confirm|recognise|recognize|authori[sz]e)/i },
  { id:'legit_written_notice', label:'Points to written notice already sent (statement/letter/email)', weight:-8,
    re:/(letter|email|statement|notice) (we )?(sent|mailed|posted).{0,40}(last|on|dated)|check your (statement|email|app inbox)/i },
];
/* Negated/educational mentions must not count as asks:
   "never share your OTP", "do not enter your PIN for anyone". */
const NEGATED_PAYMENT = /(never|do not|don'?t) ask.{0,50}(payment|pay).{0,40}(personal account|gift card)|never ask for payment to a personal account/i;
const NEGATED_ASK = /(never|do not|don'?t|no one|nobody|we will never).{0,40}(share|tell|give|enter).{0,30}(otp|pin|password|code|cvv|seed phrase|recovery phrase)|(otp|pin|code)[^,.]{0,12}(share mat karo|mat batao|solladhinga|sollatheenga)|yarukkum[^,.]{0,20}solladhinga|no comparta.{0,30}(codigo|código|clave)|nunca comparta/i;

function quoteAround(text, idx, len) {
  const s = Math.max(0, idx - 30), e = Math.min(text.length, idx + len + 30);
  return (s > 0 ? '…' : '') + text.slice(s, e).trim() + (e < text.length ? '…' : '');
}

/** Scout: extract claims + signals from one caller utterance (or full transcript). */
function scout(text) {
  const t = String(text || '');
  const negated = NEGATED_ASK.test(t); const negatedPayment = NEGATED_PAYMENT.test(t);
  const signals = [];
  for (const sig of SIGNALS) {
    const m = sig.re.exec(t);
    if (!m) continue;
    if (negatedPayment && ['ask_transfer_personal','ask_fee_to_release'].includes(sig.id)) continue;
    if (negated && ['ask_otp','ask_pin_password','ask_seed_phrase','secrecy'].includes(sig.id)) continue; // "don't tell anyone your OTP" is education, not secrecy
    signals.push({ id: sig.id, label: sig.label, weight: sig.weight, quote: quoteAround(t, m.index, m[0].length) });
  }
  const categories = [];
  for (const cat of TAXONOMY) {
    for (const tell of cat.tells) {
      const m = new RegExp(tell, 'i').exec(t);
      if (m) { categories.push({ id: cat.id, label: cat.label, weight: cat.weight, quote: quoteAround(t, m.index, m[0].length) }); break; }
    }
  }
  const amounts = [...t.matchAll(/(?:[$₹€£]\s?[\d,]+(?:\.\d+)?|\b\d[\d,]*\s?(?:dollars|rupees|euros|pounds|usd|inr|eur)\b)/gi)].map(m => m[0]);
  const orgMatch = t.match(/(?:calling from|this is|i am|i'?m|speaking from)\s+(?:the\s+)?([A-Z][A-Za-z& ]{2,40}?)(?:\s+(?:bank|department|team|support|courier|police|office))?\b/);
  return { text: t, signals, categories, amounts, claimedOrg: orgMatch ? orgMatch[0].trim() : null };
}
module.exports = { scout, SIGNALS };
