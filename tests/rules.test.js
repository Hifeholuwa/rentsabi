import test from 'node:test';
import assert from 'node:assert/strict';
import { SIGNS, LEVELS, assess, scanMessage, agentQuestions, shareText } from '../js/rules.js';

// Every answer in its non-risky form.
const clear = Object.fromEntries(SIGNS.map((s) => [s.id, s.risky === 'yes' ? 'no' : 'yes']));

// Composite cases written from scam patterns in published reports (docs/sources.md).
// They are not quotes from, or records about, real people.
const cases = [
  ['deposit to hold a flat before viewing', { payFirst: 'yes', pressure: 'yes', cheap: 'yes' }, 'high'],
  ['one flat rented to many people', { alreadyTaken: 'yes' }, 'high'],
  ['caretaker with keys but no authority', { proof: 'no', accountMatch: 'no' }, 'high'],
  ['account switched at the last minute', { accountChanged: 'yes' }, 'high'],
  ['video tour only, no visit', { noInspection: 'yes', reusedPhotos: 'yes' }, 'high'],
  ['small fees for homes that never appear', { inspectionFee: 'yes', identity: 'no', pressure: 'yes' }, 'high'],
  ['copied photos at a low price', { reusedPhotos: 'yes', cheap: 'yes' }, 'caution'],
  ['genuine agent who charges an inspection fee', { inspectionFee: 'yes' }, 'caution'],
  ['genuine landlord in a hurry', { pressure: 'yes' }, 'caution'],
  ['genuine agent, everything checked', {}, 'few'],
  ['genuine agent, price not compared yet', { cheap: 'unsure' }, 'few'],
  ['first contact, little known', { proof: 'unsure', accountMatch: 'unsure', paperwork: 'unsure' }, 'unknown'],
];
for (const [name, answers, expected] of cases) {
  test(`case: ${name} -> ${expected}`, () => {
    assert.equal(assess({ ...clear, ...answers }).level.id, expected);
  });
}

test('no answers is never a pass', () => {
  const result = assess({});
  assert.equal(result.level.id, 'unknown');
  assert.equal(result.unknowns.length, SIGNS.length);
});

test('never calls an agent or home safe', () => {
  const words = JSON.stringify([LEVELS, SIGNS]).toLowerCase();
  assert.doesNotMatch(words, /\b(is|are|looks) (safe|genuine|legit)\b(?<!prove the agent or the home is genuine)/);
  assert.match(LEVELS.few.summary, /does not prove/);
});

test('sign ids are unique', () => {
  assert.equal(new Set(SIGNS.map((s) => s.id)).size, SIGNS.length);
});

const ids = (message) => scanMessage(message).map((f) => f.id).sort();
const messages = [
  ['The flat is available. Send 250k to hold it, five other people are interested.', ['payFirst', 'pressure']],
  ['You will pay commitment fee before inspection', ['payFirst']],
  ['Inspection fee na 10k', ['inspectionFee']],
  ['Somebody wan pay today o, transfer sharp sharp', ['pressure']],
  ['My account get issue, use this new account', ['accountChanged']],
  ['You can only view after payment', ['noInspection']],
  ['No inspection for now, caretaker travelled', ['noInspection']],
  // Genuine messages must not be flagged.
  ['No inspection fee. Come and see the house on Saturday.', []],
  ['Please don’t pay before inspection.', []],
  ['Good morning. The two bedroom is still available, when can you come?', []],
  ['You will get a receipt and tenancy agreement from our office in Yaba.', []],
  ['', []],
];
for (const [message, expected] of messages) {
  test(`scan: ${message || '(empty)'}`, () => assert.deepEqual(ids(message), expected));
}

test('scan stays fast on very long input', () => {
  const start = performance.now();
  scanMessage('pay send transfer account people '.repeat(20000));
  assert.ok(performance.now() - start < 500);
});

test('questions for the agent leave out things the renter checks alone', () => {
  const questions = agentQuestions(assess({}));
  assert.ok(questions.length > 0);
  assert.ok(questions.every((q) => q.includes('?')));
  assert.ok(!questions.some((q) => q.startsWith('Ask a neighbour')));
});

test('share text has the result, a disclaimer and the link', () => {
  const text = shareText(assess({ ...clear, payFirst: 'yes' }), 'https://example.test/');
  assert.match(text, /Don’t pay yet/);
  assert.match(text, /not proof/);
  assert.match(text, /example\.test/);
});
