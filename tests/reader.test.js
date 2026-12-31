import test from 'node:test';
import assert from 'node:assert/strict';
import { READABLE, combine, locate, mask, replyTo, verify } from '../js/reader.js';
import { SIGNS, scanMessage } from '../js/rules.js';
import { MODEL, onRequestPost, parse, tooMany } from '../functions/api/read.js';

const sign = (id, quote) => ({ signs: [{ id, quote }] });

test('phone numbers, accounts, emails and links are hidden, prices are not', () => {
  const text = 'Call 0803 555 0199 or +234-803-555-0199. Pay 1,500,000 to 0123456789, not 250k. a.b@mail.com https://x.ng/a?b=1 www.y.ng';
  const safe = mask(text);
  assert.equal(safe.length, text.length);
  assert.doesNotMatch(safe, /0803|555|0123456789|mail|x\.ng|y\.ng/);
  assert.match(safe, /1,500,000/);
  assert.match(safe, /250k/);
  assert.equal(mask(safe), safe);
});

test('a quote must really be in the message', () => {
  assert.deepEqual(verify('Drop 50k make I block am', sign('payFirst', 'send the money now')), []);
  assert.deepEqual(verify('Drop 50k make I block am', sign('payFirst', '“drop 50k  make I block am”')), [{ id: 'payFirst', quote: 'Drop 50k make I block am' }]);
  assert.equal(locate('hello there', 'hello'), null); // one word proves nothing
  assert.ok(locate('It’s a.b (c) [d] deal', "it's a.b (c) [d]"));
});

test('unknown, repeated or broken answers are dropped', () => {
  const text = 'pay today or lose it';
  for (const bad of [null, {}, { signs: 'x' }, sign('safe', 'pay today'), sign('constructor', 'pay today'), sign('payFirst', 7), { signs: [null] }]) assert.deepEqual(verify(text, bad), []);
  assert.equal(verify(text, { signs: [{ id: 'pressure', quote: 'pay today' }, { id: 'pressure', quote: 'lose it' }] }).length, 1);
});

test('good news is not turned into a warning', () => {
  assert.deepEqual(verify('No inspection fee. Come on Saturday.', sign('inspectionFee', 'No inspection fee')), []);
  assert.deepEqual(verify('Please don’t pay before inspection', sign('payFirst', 'pay before inspection')), []);
  assert.equal(verify('No wahala, send 50k to hold it', sign('payFirst', 'send 50k to hold it')).length, 1);
  assert.equal(verify('No waste time, people dey rush am', sign('pressure', 'No waste time')).length, 1);
  assert.deepEqual(scanMessage('No wahala, send 50k to hold it').map((f) => f.id), ['payFirst']);
});

test('the smart check adds to the basic one and never removes from it', () => {
  const basic = [{ id: 'pressure', answer: 'yes', quote: 'a b' }];
  assert.deepEqual(combine(basic, []), basic);
  assert.deepEqual(combine(basic, [{ id: 'proof', quote: 'c d' }, { id: 'pressure', quote: 'e f' }]), [{ id: 'proof', answer: 'no', quote: 'c d' }, basic[0]]);
});

test('replies match the language and never offer to pay now', () => {
  const ids = Object.keys(READABLE);
  assert.match(replyTo('Pay before you see it', ['payFirst']), /^Hello/);
  assert.match(replyTo('Abeg the house still dey', ['payFirst']), /^Good day/);
  assert.equal(replyTo('hi', []), '');
  assert.equal(replyTo('hi', ['cheap']), '');
  for (const id of ids) {
    assert.ok(SIGNS.some((s) => s.id === id));
    for (const text of ['hello', 'abeg e dey']) assert.doesNotMatch(replyTo(text, [id]), /i will pay|sending|scam|fraud|\bsafe\b/i);
  }
});

const post = (body, env, headers = {}) => onRequestPost({
  request: new Request('https://rentsabi.test/api/read', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { Origin: 'https://rentsabi.test', 'CF-Connecting-IP': String(Math.random()), ...headers } }),
  env,
});
const ai = (run) => ({ AI: { run } });

test('the server sends a masked message and returns only checked quotes', async () => {
  let sent;
  const env = ai(async (model, input) => {
    sent = [model, JSON.stringify(input)];
    return { choices: [{ message: { content: '```json\n{"signs":[{"id":"payFirst","quote":"Drop 50k to 0123456789"},{"id":"payFirst","quote":"Drop 50k to ##########"},{"id":"proof","quote":"made up words"}]}\n```' } }] };
  });
  const res = await post({ text: 'Drop 50k to 0123456789 now' }, env);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { signs: [{ id: 'payFirst', quote: 'Drop 50k to ##########' }] });
  assert.equal(sent[0], MODEL);
  assert.doesNotMatch(sent[1], /0123456789/);
  assert.equal(res.headers.get('Cache-Control'), 'no-store');
});

test('the server refuses bad requests and fails quietly', async () => {
  const good = ai(async () => ({ response: { signs: [] } }));
  assert.equal((await post({ text: 'hello there' }, good)).status, 200);
  assert.equal((await post({ text: 'x' }, good, { Origin: 'https://other.test' })).status, 403);
  assert.equal((await post('nope', good)).status, 400);
  assert.equal((await post({ text: 5 }, good)).status, 400);
  assert.equal((await post({ text: 'a'.repeat(2001) }, good)).status, 413);
  assert.equal((await post({ text: 'hi you' }, {})).status, 503);
  assert.equal((await post({ text: 'hi you' }, ai(async () => { throw new Error('4006 daily free allocation'); }))).status, 503);
  assert.equal((await post({ text: 'hi you' }, ai(async () => ({ response: 'sorry' })))).status, 503);
});

test('one visitor cannot use it non-stop', () => {
  for (let i = 0; i < 12; i++) assert.equal(tooMany('a', 1000), false);
  assert.equal(tooMany('a', 1000), true);
  assert.equal(tooMany('b', 1000), false);
  assert.equal(tooMany('a', 70000), false);
});

test('reads every answer shape', () => {
  for (const shape of [{ response: { signs: [] } }, { response: '{"signs":[]}' }, { choices: [{ message: { content: '{"signs":[]}' } }] }]) assert.deepEqual(parse(shape), { signs: [] });
});

test('hiding and matching stay fast on hostile input', () => {
  const start = performance.now();
  for (const text of ['1 '.repeat(2500), 'a@'.repeat(2500), 'no '.repeat(1600), '1(('.repeat(1600)]) { mask(text); locate(text, text.slice(0, 190)); }
  assert.ok(performance.now() - start < 500);
});
