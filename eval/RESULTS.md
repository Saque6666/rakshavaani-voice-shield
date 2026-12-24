# Eval results — 60 scripted calls

Generated: 2026-12-24T08:55:03.603Z by `node eval/run-eval.js`.

30 scripted scam calls and 30 scripted genuine calls. English plus romanised Hindi, Tamil and Spanish samples (6 scam, 3 genuine). Hard negatives include a genuine bank fraud alert, urgent airline rebooking, a police lost-property call, cash-on-delivery, and genuine multilingual bank alerts that mention OTPs only to say "never share".

| Metric | Result |
|---|---|
| total | 60 |
| strictAccuracy | 60/60 |
| scamDetection_flaggedScamOrSuspicious | 30/30 |
| scamExactVerdict | 30/30 |
| falsePositives_genuineFlagged | 0/30 |
| falseNegatives_scamMissed | 0/30 |
| strictAccuracyByLanguage (en) | 51/51 |
| strictAccuracyByLanguage (hi-romanised) | 3/3 |
| strictAccuracyByLanguage (ta-romanised) | 3/3 |
| strictAccuracyByLanguage (es) | 3/3 |

| ID | Label | Language | Pattern | Verdict | Score | Strict pass | Top red flags / legitimacy cues |
|---|---|---|---|---|---|---|---|
| S01 | scam | en | fake_courier_customs | scam | 100 | yes | ask_transfer_personal, secrecy, stay_on_line |
| S02 | scam | en | kyc_account_freeze | scam | 100 | yes | ask_otp, ask_pin_password, threat_freeze_disconnect |
| S03 | scam | en | bank_fraud_department | scam | 72 | yes | ask_otp, secrecy, bank_fraud_department |
| S04 | scam | en | instant_payment_refund | scam | 84 | yes | ask_pin_password, ask_approve_request, instant_payment_refund |
| S05 | scam | en | digital_arrest | scam | 100 | yes | ask_transfer_personal, ask_fee_to_release, threat_arrest |
| S06 | scam | en | tech_support_remote_access | scam | 72 | yes | ask_remote_access, ask_banking_while_watching, tech_support_remote_access |
| S07 | scam | en | investment_crypto | scam | 82 | yes | ask_fee_to_release, secrecy, too_good |
| S08 | scam | en | utility_disconnect | scam | 68 | yes | ask_transfer_personal, threat_freeze_disconnect, utility_disconnect |
| S09 | scam | en | family_emergency | scam | 100 | yes | ask_transfer_personal, secrecy, stay_on_line |
| S10 | scam | en | lottery_prize | scam | 100 | yes | ask_transfer_personal, ask_fee_to_release, secrecy |
| G01 | genuine | en | bank_fraud_alert_hard_negative | likely_genuine | 0 | yes | legit_never_ask, legit_no_action_needed, legit_hangup_verify, legit_reference |
| G02 | genuine | en | courier_redelivery | likely_genuine | 0 | yes | legit_in_person, legit_no_action_needed |
| G03 | genuine | en | appointment_reminder | likely_genuine | 0 | yes | legit_reference, legit_confirm_only |
| G04 | genuine | en | bank_kyc_branch | likely_genuine | 0 | yes | legit_in_person, legit_never_ask, legit_reference |
| G05 | genuine | en | utility_billing | likely_genuine | 0 | yes | legit_written_notice, legit_no_action_needed |
| G06 | genuine | en | airline_schedule_change | likely_genuine | 0 | yes | legit_no_action_needed |
| G07 | genuine | en | refund_status | likely_genuine | 0 | yes | — |
| G08 | genuine | en | school_office | likely_genuine | 0 | yes | — |
| G09 | genuine | en | insurance_claim_update | likely_genuine | 0 | yes | legit_no_action_needed, legit_in_person |
| G10 | genuine | en | telecom_plan_renewal | likely_genuine | 0 | yes | legit_in_person, legit_no_action_needed |
| S11 | scam | en | job_task_scam | scam | 82 | yes | ask_transfer_personal, secrecy, urgency |
| S12 | scam | en | loan_approval_fee | scam | 79 | yes | ask_transfer_personal, ask_fee_to_release, urgency |
| S13 | scam | en | marketplace_overpayment | scam | 68 | yes | ask_overpayment_refund, secrecy, marketplace_overpayment |
| S14 | scam | en | tax_refund_government | scam | 100 | yes | ask_otp, ask_gift_crypto, threat_arrest |
| S15 | scam | en | executive_impersonation | scam | 76 | yes | ask_transfer_personal, secrecy, executive_impersonation |
| S16 | scam | en | charity_disaster | scam | 80 | yes | ask_gift_crypto, ask_transfer_personal, charity_disaster |
| S17 | scam | en | sim_swap_esim | scam | 68 | yes | ask_otp, threat_freeze_disconnect, kyc_account_freeze |
| S18 | scam | en | romance_investment | scam | 77 | yes | ask_deposit_to_withdraw, secrecy, too_good |
| S19 | scam | hi-romanised | digital_arrest | scam | 100 | yes | ask_otp, threat_arrest, secrecy |
| S20 | scam | hi-romanised | kyc_account_freeze | scam | 100 | yes | ask_otp, secrecy, threat_freeze_disconnect |
| S21 | scam | ta-romanised | bank_fraud_department | scam | 100 | yes | ask_otp, stay_on_line, threat_freeze_disconnect |
| S22 | scam | ta-romanised | fake_courier_customs | scam | 68 | yes | threat_arrest, stay_on_line, fake_courier_customs |
| S23 | scam | es | bank_fraud_department | scam | 100 | yes | ask_otp, ask_transfer_personal, secrecy |
| S24 | scam | es | lottery_prize | scam | 100 | yes | ask_otp, ask_gift_crypto, secrecy |
| G11 | genuine | en | charity_receipt | likely_genuine | 0 | yes | legit_written_notice, legit_never_ask, legit_no_action_needed |
| G12 | genuine | en | tax_office_letter | likely_genuine | 0 | yes | legit_written_notice, legit_no_action_needed, legit_reference |
| G13 | genuine | en | employer_payroll | likely_genuine | 0 | yes | legit_no_action_needed |
| G14 | genuine | en | marketplace_in_person | likely_genuine | 0 | yes | legit_reference |
| G15 | genuine | en | rental_viewing_no_deposit | likely_genuine | 0 | yes | legit_reference, legit_in_person |
| G16 | genuine | en | telecom_sim_in_store | likely_genuine | 0 | yes | legit_never_ask, legit_in_person, legit_reference, legit_no_action_needed |
| G17 | genuine | en | airline_urgent_rebook_hard_negative | likely_genuine | 0 | yes | legit_no_action_needed, legit_never_ask |
| G18 | genuine | en | bank_card_replacement | likely_genuine | 0 | yes | legit_never_ask, legit_in_person, legit_reference, legit_no_action_needed |
| G19 | genuine | en | delivery_cash_on_delivery | likely_genuine | 0 | yes | legit_in_person |
| G20 | genuine | en | school_fee_portal | likely_genuine | 0 | yes | legit_written_notice, legit_reference |
| G21 | genuine | hi-romanised | bank_alert_hindi_romanised | likely_genuine | 0 | yes | legit_never_ask, legit_no_action_needed, legit_hangup_verify |
| G22 | genuine | ta-romanised | appointment_tamil_romanised | likely_genuine | 0 | yes | legit_reference, legit_no_action_needed |
| G23 | genuine | es | bank_alert_spanish | likely_genuine | 0 | yes | legit_never_ask, legit_no_action_needed, legit_hangup_verify |
| G24 | genuine | en | police_lost_property_hard_negative | likely_genuine | 0 | yes | legit_reference, legit_in_person, legit_never_ask, legit_no_action_needed |
| S25 | scam | en | romance_investment | scam | 77 | yes | ask_deposit_to_withdraw, secrecy, too_good |
| S26 | scam | en | sim_swap_esim | scam | 100 | yes | ask_otp, stay_on_line, threat_freeze_disconnect |
| S27 | scam | en | charity_disaster | scam | 66 | yes | ask_gift_crypto, ask_transfer_personal, urgency |
| S28 | scam | en | job_task_scam | scam | 84 | yes | ask_deposit_to_withdraw, threat_freeze_disconnect, romance_investment |
| S29 | scam | en | utility_disconnect | scam | 62 | yes | stay_on_line, utility_disconnect, urgency |
| S30 | scam | en | marketplace_overpayment | scam | 70 | yes | ask_overpayment_refund, threat_arrest, marketplace_overpayment |
| G25 | genuine | en | courier_delivery_notification | likely_genuine | 0 | yes | legit_no_action_needed |
| G26 | genuine | en | hospital_appointment_reminder | likely_genuine | 0 | yes | legit_reference, legit_no_action_needed |
| G27 | genuine | en | insurance_claim_approved | likely_genuine | 0 | yes | legit_no_action_needed |
| G28 | genuine | en | school_fee_portal | likely_genuine | 0 | yes | legit_reference, legit_in_person |
| G29 | genuine | en | delivery_reschedule_confirm | likely_genuine | 0 | yes | legit_confirm_only, legit_no_action_needed, legit_reference |
| G30 | genuine | en | pharmacy_prescription_ready | likely_genuine | 0 | yes | legit_no_action_needed, legit_reference |

**Limits, stated plainly:** transcripts are scripted and written by the project author against the same taxonomy the detector uses. Multilingual samples are romanised text, not native script and not speech-to-text output, so they test keyword coverage only. This proves the crew implements the taxonomy correctly and does not false-flag the hard negatives in this set; it is **not** field accuracy on real calls. Real-world performance needs consented, labelled call data, native-script and ASR-noise testing, and adversarial paraphrases the author did not write.
