import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onRequestPost, isTestCopy, lagosDay, tooMany } from '../functions/api/count.js';
import { EVENTS } from '../js/count.js';
import { localDb } from '../scripts/local-db.js';

const site = 'https://rentsabi.pages.dev';
const send = (env, body, { origin = site, url = site, ip = '1.1.1.1' } = {}) => onRequestPost({
  request: new Request(`${url}/api/count`, { method: 'POST', body, headers: { Origin: origin, 'CF-Connecting-IP': ip } }), env,
});
const rows = async (DB) => (await DB.prepare('SELECT * FROM totals ORDER BY event').all()).results.map((r) => ({ ...r }));

test('counts add up to one row a day, with nothing about the visitor', async () => {
  const DB = await localDb();
  for (const ip of ['1.1.1.1', '2.2.2.2', '3.3.3.3']) assert.equal((await send({ DB }, 'open', { ip })).status, 204);
  assert.deepEqual(await rows(DB), [{ day: lagosDay(), site: 'rentsabi', event: 'open', n: 3 }]);
});

test('anything outside the word list is refused', async () => {
  const DB = await localDb();
  assert.equal((await send({ DB }, 'my name')).status, 400);
  assert.equal((await send({ DB }, 'open', { origin: 'https://other.example' })).status, 403);
  assert.deepEqual(await rows(DB), []);
});

test('test copies, repeated use and a missing database never count or fail', async () => {
  const DB = await localDb();
  const copy = 'https://counter.rentsabi.pages.dev';
  assert.equal((await send({ DB }, 'open', { url: copy, origin: copy })).status, 204);
  assert.deepEqual(await rows(DB), []);
  assert.equal((await send({}, 'open')).status, 204);
  assert.equal((await send({ DB: { prepare() { throw new Error('down'); } } }, 'open')).status, 204);
  for (let i = 0; i < 60; i++) assert.equal(tooMany('x', 60, 1000), false);
  assert.equal(tooMany('x', 60, 1000), true);
  assert.equal(isTestCopy('rentsabi.pages.dev'), false);
});

test('the day changes at midnight in Nigeria', () => {
  assert.equal(lagosDay(Date.parse('2026-12-31T22:59Z')), '2026-12-31');
  assert.equal(lagosDay(Date.parse('2026-12-31T23:01Z')), '2027-01-01');
});

test('the page only ever counts words from the list', () => {
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  for (const [, word] of app.matchAll(/tell\('([^']+)'\)/g)) assert.ok(EVENTS.includes(word), word);
  assert.doesNotMatch(app, /sendBeacon/);
});

test('the totals page opens only with the owner’s password', async () => {
  const { onRequestPost: numbers } = await import('../functions/api/numbers.js');
  const DB = await localDb();
  await send({ DB }, 'high', { ip: '4.4.4.4' });
  let ip = 0;
  const ask = (body, env, origin = site) => numbers({ request: new Request(`${site}/api/numbers`, { method: 'POST', body, headers: { Origin: origin, 'CF-Connecting-IP': `9.9.9.${ip++}` } }), env });
  const env = { DB, TOTALS_PASSWORD: 'a long test password' };
  assert.equal((await ask('wrong', env)).status, 401);
  assert.equal((await ask('', env)).status, 401);
  assert.equal((await ask(env.TOTALS_PASSWORD, env, 'https://other.example')).status, 403);
  // With no password, or a weak one, it stays shut.
  assert.equal((await ask('', { DB })).status, 503);
  assert.equal((await ask('short', { DB, TOTALS_PASSWORD: 'short' })).status, 503);
  const answer = await ask(env.TOTALS_PASSWORD, env);
  assert.equal(answer.status, 200);
  const { all, days } = await answer.json();
  assert.equal(all[0].n, 1);
  assert.equal(days[0].event, 'high');
});

test('guessing the password is slowed down', async () => {
  const { onRequestPost: numbers } = await import('../functions/api/numbers.js');
  const env = { DB: await localDb(), TOTALS_PASSWORD: 'a long test password' };
  let last;
  for (let i = 0; i < 9; i++) last = await numbers({ request: new Request(`${site}/api/numbers`, { method: 'POST', body: 'guess', headers: { Origin: site, 'CF-Connecting-IP': '5.5.5.5' } }), env });
  assert.equal(last.status, 429);
});

test('every script on the page can be read by a browser', async () => {
  const { readdirSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const { spawnSync } = await import('node:child_process');
  const folder = new URL('../js/', import.meta.url);
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.js'))) {
    const run = spawnSync(process.execPath, ['--check', fileURLToPath(new URL(file, folder))], { encoding: 'utf8' });
    assert.equal(run.status, 0, `${file}: ${run.stderr}`);
  }
});
