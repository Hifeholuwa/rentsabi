// Measures the smart check on made-up messages, 12 at a time to respect the site's limit.
// Usage: npm run measure -- https://site 1     (then 2, a minute later)
// These messages are invented for testing. They are not from, or about, real people.
import { readFile } from 'node:fs/promises';

const site = new URL(process.argv[2]).origin;
const part = Number(process.argv[3] ?? 1);
const all = JSON.parse(await readFile(new URL('../tests/messages.json', import.meta.url), 'utf8'));
const cases = all.slice((part - 1) * 12, part * 12);
const total = { caught: 0, expected: 0, extra: 0, genuine: 0, wronglyFlagged: 0, noAnswer: 0 };

async function check({ text, signs }, i) {
  const start = performance.now();
  let got;
  try {
    const response = await fetch(`${site}/api/read`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: site }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(response.status);
    got = (await response.json()).signs;
  } catch (error) {
    total.noAnswer++;
    console.log(`${i}. no answer: ${error.message}`);
    return;
  }
  const missed = signs.filter((s) => !got.some((g) => g.id === s));
  const added = got.filter((s) => !signs.includes(s.id));
  total.expected += signs.length;
  total.caught += signs.length - missed.length;
  total.extra += added.length;
  if (!signs.length) { total.genuine++; if (added.length) total.wronglyFlagged++; }
  console.log(`${i}. ${missed.length || added.length ? 'CHECK' : 'ok'} ${Math.round(performance.now() - start)} ms${missed.length ? `, missed ${missed}` : ''}${added.length ? `, added ${JSON.stringify(added)}` : ''}`);
}

for (let j = 0; j < cases.length; j += 4) {
  await Promise.all(cases.slice(j, j + 4).map((c, k) => check(c, (part - 1) * 12 + j + k + 1)));
}
console.log(total);
