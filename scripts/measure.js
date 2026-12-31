// Measures the smart check on made-up messages. Usage: npm run measure -- https://site
// These messages are invented for testing. They are not from, or about, real people.
import { readFile } from 'node:fs/promises';

const site = new URL(process.argv[2]).origin;
const cases = JSON.parse(await readFile(new URL('../tests/messages.json', import.meta.url), 'utf8'));
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
let caught = 0, expected = 0, extra = 0, cleanWrong = 0, failed = 0;
const times = [];

for (const [i, { text, signs }] of cases.entries()) {
  if (i) await pause(5200); // stays under the site's own limit of 12 a minute
  const start = performance.now();
  const response = await fetch(`${site}/api/read`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: site }, body: JSON.stringify({ text }) });
  if (!response.ok) { failed++; console.log(`${i + 1}. no answer (${response.status})`); continue; }
  times.push(performance.now() - start);
  const got = (await response.json()).signs;
  const ids = got.map((s) => s.id);
  const missed = signs.filter((s) => !ids.includes(s));
  const added = ids.filter((s) => !signs.includes(s));
  expected += signs.length; caught += signs.length - missed.length; extra += added.length;
  if (!signs.length && added.length) cleanWrong++;
  console.log(`${i + 1}. ${missed.length || added.length ? 'CHECK' : 'ok'}${missed.length ? ` missed ${missed}` : ''}${added.length ? ` added ${JSON.stringify(got.filter((s) => added.includes(s.id)))}` : ''}`);
}
times.sort((a, b) => a - b);
console.log(`\nCaught ${caught} of ${expected} signs. ${extra} extra. Genuine messages wrongly flagged: ${cleanWrong} of ${cases.filter((c) => !c.signs.length).length}. No answer: ${failed}. Middle time: ${Math.round(times[times.length >> 1] ?? 0)} ms.`);
