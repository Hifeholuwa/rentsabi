// POST /api/numbers: the totals for both websites. It needs the owner's password, which is
// set as TOTALS_PASSWORD in Cloudflare and never appears in this repository.
import { lagosDay, tooMany } from './count.js';

const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const hash = async (text) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

/** Compares every byte, so the time taken says nothing about the password. */
export async function same(a, b) {
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function onRequestPost({ request, env }) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return reply(403, { error: 'origin' });
  // Without a proper password the page stays shut.
  if (!env.DB || !(env.TOTALS_PASSWORD?.length >= 12)) return reply(503, { error: 'off' });
  if (tooMany(`numbers ${request.headers.get('CF-Connecting-IP') ?? ''}`, 8)) return reply(429, { error: 'busy' });
  const given = (await request.text()).slice(0, 200);
  if (!(await same(given, env.TOTALS_PASSWORD))) return reply(401, { error: 'password' });

  const today = lagosDay();
  const from = lagosDay(Date.now() - 29 * 86400000);
  try {
    const [all, days] = await env.DB.batch([
      env.DB.prepare('SELECT site, event, SUM(n) AS n, MIN(day) AS since FROM totals GROUP BY site, event'),
      env.DB.prepare('SELECT day, site, event, n FROM totals WHERE day >= ? ORDER BY day').bind(from),
    ]);
    return reply(200, { today, all: all.results, days: days.results });
  } catch {
    return reply(503, { error: 'unavailable' });
  }
}
