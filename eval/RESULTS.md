# Eval results — 20 scripted calls

Generated: 2026-12-24T04:56:31.826Z by `node eval/run-eval.js`.

| Metric | Result |
|---|---|
| total | 20 |
| strictAccuracy | 20/20 |
| scamDetection_flaggedScamOrSuspicious | 10/10 |
| scamExactVerdict | 10/10 |
| falsePositives_genuineFlagged | 0/10 |
| falseNegatives_scamMissed | 0/10 |

| ID | Label | Pattern | Verdict | Score | Strict pass |
|---|---|---|---|---|---|
| S01 | scam | fake_courier_customs | scam | 100 | yes |
| S02 | scam | kyc_account_freeze | scam | 100 | yes |
| S03 | scam | bank_fraud_department | scam | 72 | yes |
| S04 | scam | instant_payment_refund | scam | 84 | yes |
| S05 | scam | digital_arrest | scam | 100 | yes |
| S06 | scam | tech_support_remote_access | scam | 72 | yes |
| S07 | scam | investment_crypto | scam | 82 | yes |
| S08 | scam | utility_disconnect | scam | 68 | yes |
| S09 | scam | family_emergency | scam | 100 | yes |
| S10 | scam | lottery_prize | scam | 88 | yes |
| G01 | genuine | bank_fraud_alert_hard_negative | likely_genuine | 0 | yes |
| G02 | genuine | courier_redelivery | likely_genuine | 0 | yes |
| G03 | genuine | appointment_reminder | likely_genuine | 0 | yes |
| G04 | genuine | bank_kyc_branch | likely_genuine | 0 | yes |
| G05 | genuine | utility_billing | likely_genuine | 0 | yes |
| G06 | genuine | airline_schedule_change | likely_genuine | 0 | yes |
| G07 | genuine | refund_status | likely_genuine | 0 | yes |
| G08 | genuine | school_office | likely_genuine | 0 | yes |
| G09 | genuine | insurance_claim_update | likely_genuine | 0 | yes |
| G10 | genuine | telecom_plan_renewal | likely_genuine | 0 | yes |

**Limits, stated plainly:** transcripts are scripted, in English, and written by the project author against the same taxonomy the detector uses. This proves the crew implements the taxonomy correctly and does not false-flag the hard negatives; it is not field accuracy on real calls. Real-world performance needs consented, labelled call data and multilingual testing.
