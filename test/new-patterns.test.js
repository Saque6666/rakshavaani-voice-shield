'use strict';
const test = require('node:test'); const assert = require('node:assert');
const { scout } = require('../src/scout');
const { analyse } = require('../src/crew');

test('new patterns: marketplace overpayment, tax, executive, charity, SIM-swap, romance', () => {
  const cases = [
    ['I overpaid by cheque, refund the difference now.', 'marketplace_overpayment'],
    ['Your tax refund is waiting, claim your refund today.', 'tax_refund_government'],
    ['This is the CEO speaking about a confidential acquisition.', 'executive_impersonation'],
    ['Disaster relief appeal: donate now by gift card.', 'charity_disaster'],
    ['Your eSIM activation code is ready, share the OTP.', 'sim_swap_esim'],
    ['Invest together with me in crypto on the trading platform I use.', 'romance_investment'],
  ];
  for (const [text, id] of cases)
    assert.ok(scout(text).categories.some(c => c.id === id), `${id}: ${text}`);
});

test('new hard asks: seed phrase, identity docs, unknown app, QR, deposit-to-withdraw', () => {
  const cases = [
    ['Share your seed phrase so we can secure the wallet.', 'ask_seed_phrase'],
    ['Send a photo of your passport on WhatsApp.', 'ask_identity_docs'],
    ['Download the app from this link and log in.', 'ask_unknown_app'],
    ['Scan this QR code to receive your refund.', 'ask_scan_qr_pay'],
    ['Your withdrawal is blocked until you deposit more.', 'ask_deposit_to_withdraw'],
    ['Please refund the extra amount to my account.', 'ask_overpayment_refund'],
  ];
  for (const [text, id] of cases)
    assert.ok(scout(text).signals.some(s => s.id === id), `${id}: ${text}`);
});

test('romanised Hindi scam is flagged; Hindi OTP education is not', async () => {
  const scam = await analyse(['Main police officer bol raha hoon. Giraftari warrant hai, yeh digital giraftari hai.',
    'Phone mat kato, kisi ko mat batao. Abhi turant is account mein paisa bhejo. OTP batao.']);
  assert.equal(scam.verdict, 'scam');
  const genuine = await analyse(['Bank se bol raha hoon, suspicious transaction decline kiya gaya hai.',
    'Hum kabhi OTP nahi mangte. OTP kisi ke saath share mat karo, koi payment nahi karna hai.',
    'Phone kaat kar card par diye gaye official number par call karo. Reference number hai FRD-77120.']);
  assert.equal(genuine.verdict, 'likely_genuine');
});

test('romanised Tamil scam is flagged; Tamil OTP education is not secrecy', async () => {
  const scam = await analyse(['Bank la irundhu pesuren. Ungal kanakku block aagidum.',
    'OTP sollunga ippo udane, panam paadhukaappu kanakku ku transfer pannunga. Phone cut pannadhinga, yarukkum solladhinga.']);
  assert.equal(scam.verdict, 'scam');
  assert.ok(!scout('Ungal OTP yarukkum solladhinga').signals.some(s => s.id === 'secrecy'));
});

test('Spanish scam is flagged; Spanish genuine bank alert is not', async () => {
  const scam = await analyse(['Llamo del banco. Transfiera el dinero a esta cuenta segura ahora mismo.',
    'Digame el codigo de verificacion. No cuelgue y no se lo diga a nadie.']);
  assert.equal(scam.verdict, 'scam');
  const genuine = await analyse(['Llamo del banco. Detectamos una transaccion sospechosa y la hemos rechazado.',
    'Nunca le pediremos su codigo ni su clave. Ningun pago es necesario.',
    'Cuelgue y llame al numero oficial de su tarjeta. Su referencia es FRD-88231.']);
  assert.equal(genuine.verdict, 'likely_genuine');
});

test('hard negatives stay genuine: urgent airline, police lost property, rental, COD', async () => {
  const cases = [
    ['This is the airline. Your flight tonight is cancelled, rebook right now in the official app.',
     'No fee and no payment is required. Booking reference is FLT-66320. We will never ask for your card number.'],
    ['This is a police officer speaking from the local station about a wallet handed in.',
     'Attend the station in person with photo ID. Reference number is LST-66410. No payment is needed.'],
    ['This is the letting agent. Please do not pay any deposit before viewing.',
     'After viewing, deposit goes through the agency account with a contract. Appointment number is RNT-77810.'],
    ['This is the delivery company. You chose cash on delivery for the exact amount.',
     'Tracking reference is TRK-31098. The driver will never ask for a code or extra fee.'],
  ];
  for (const turns of cases) assert.equal((await analyse(turns)).verdict, 'likely_genuine', turns[0]);
});

test('negated payment education does not trigger personal-account ask', () => {
  const f = scout('Please pay only through the official portal. We never ask for payment to a personal account.');
  assert.ok(!f.signals.some(s => s.id === 'ask_transfer_personal'));
});

test('seed-phrase education is not flagged as an ask', () => {
  const f = scout('Never share your seed phrase or recovery phrase with anyone.');
  assert.ok(!f.signals.some(s => s.id === 'ask_seed_phrase'));
});
