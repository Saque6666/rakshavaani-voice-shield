'use strict';
/**
 * Interrogator: the questions that break a scam script. A genuine caller can
 * answer them; a scammer must refuse, deflect, or threaten — and each of
 * those reactions is itself a Scout signal on the next turn.
 * Questions are chosen by what the Scout has seen so far, most decisive first.
 * Each question lists the `needs` signals it responds to, so the trace can
 * show *why* it was asked. `escalate` fires only when the caller deflects a
 * verification question already asked — the crew then ends the call instead
 * of interrogating in circles.
 */
const QUESTIONS = [
  { id:'escalate', needs:['refuses_verification','evasive_identity'],
    when:(ids, askedIds)=>askedIds.length > 0 && (ids.has('refuses_verification') || ids.has('evasive_identity')),
    text:'You have not answered the verification question. A real organisation can be checked on its official number. I am ending this call — hang up and report the number.' },
  { id:'callback', needs:['impersonation_org','impersonation_authority','bank_fraud_department','tax_refund_government','executive_impersonation','sim_swap_esim'],
    when:(ids)=>ids.has('impersonation_org')||ids.has('impersonation_authority')||ids.has('bank_fraud_department')||ids.has('tax_refund_government')||ids.has('executive_impersonation')||ids.has('sim_swap_esim'),
    text:'Before we continue: I will hang up and call back on the official number printed on my card and statement. What is your full name, department, and case reference so they can connect me to you?' },
  { id:'why_secret', needs:['ask_otp','ask_pin_password','ask_approve_request','ask_seed_phrase','ask_scan_qr_pay'],
    when:(ids)=>ids.has('ask_otp')||ids.has('ask_pin_password')||ids.has('ask_approve_request')||ids.has('ask_seed_phrase')||ids.has('ask_scan_qr_pay'),
    text:'Why would receiving money, or stopping fraud, require my one-time code, PIN, or approving a payment request? Your own bank says it never asks for those.' },
  { id:'in_person', needs:['digital_arrest','threat_arrest','fake_courier_customs','marketplace_overpayment'],
    when:(ids)=>ids.has('digital_arrest')||ids.has('threat_arrest')||ids.has('fake_courier_customs')||ids.has('marketplace_overpayment'),
    text:'Give me the case or tracking number and the exact office address. I will attend in person with a lawyer and settle it there.' },
  { id:'payment_destination', needs:['ask_transfer_personal','ask_fee_to_release','ask_gift_crypto','ask_overpayment_refund','ask_deposit_to_withdraw','charity_disaster','romance_investment'],
    when:(ids)=>ids.has('ask_transfer_personal')||ids.has('ask_fee_to_release')||ids.has('ask_gift_crypto')||ids.has('ask_overpayment_refund')||ids.has('ask_deposit_to_withdraw')||ids.has('charity_disaster')||ids.has('romance_investment'),
    text:'Why is payment going to a personal account, gift cards, or crypto instead of the organisation\u2019s official account with a receipt?' },
  { id:'written_notice', needs:['urgency','threat_freeze_disconnect','kyc_account_freeze','utility_disconnect','loan_approval_fee','job_task_scam'],
    when:(ids)=>ids.has('urgency')||ids.has('threat_freeze_disconnect')||ids.has('kyc_account_freeze')||ids.has('utility_disconnect')||ids.has('loan_approval_fee')||ids.has('job_task_scam'),
    text:'Send this in writing through the official app, email, or letter first. Why must it be settled on this call, in minutes?' },
  { id:'identity', needs:[],
    when:()=>true,
    text:'State your full name, employee ID, organisation, and a reference number I can verify independently.' },
];
function nextQuestion(findings, askedIds = []) {
  const ids = new Set();
  for (const f of findings) { f.signals.forEach(s=>ids.add(s.id)); f.categories.forEach(c=>ids.add(c.id)); }
  const q = QUESTIONS.find(q => !askedIds.includes(q.id) && q.when(ids, askedIds));
  if (!q) return null;
  return { id: q.id, text: q.text, reason: q.needs.filter(n => ids.has(n)) };
}
module.exports = { nextQuestion, QUESTIONS };
