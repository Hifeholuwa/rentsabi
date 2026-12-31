// POST /api/count: adds one to a daily total. The body is a single word from the list below.
// It stores the day, the site, the word and a number. Nothing about the visitor is stored.
import { EVENTS, SITE } from '../../js/count.js';

export const ADD = `INSERT INTO totals (day, site, event, n) VALUES (?, ?, ?, 1)
ON CONFLICT (day, site, event) DO UPDATE SET n = n + 1`;

/** Today's date in Nigeria, which is one hour ahead of UTC all year. */
export const lagosDay = (now = Date.now()) => new Date(now + 3600000).toISOString().slice(0, 10);

/** Test copies live at <branch>.<site>.pages.dev and must not change the real totals. */
export const isTestCopy = (host) => /^[^.]+\.[^.]+\.pages\.dev$/.test(host);

// A light brake on repeated use. It lives in memory only and forgets within a minute or so.
const recent = new Map();
export function tooMany(who, limit, now = Date.now()) {
  if (recent.size > 5000) recent.clear();
  const times = (recent.get(who) ?? []).filter((t) => now - t < 60000);
  times.push(now);
  recent.set(who, times.slice(-limit - 1));
  return times.length > limit;
}

const done = (status) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export async function onRequestPost({ request, env }) {
  const { origin, hostname } = new URL(request.url);
  if (request.headers.get('Origin') !== origin) return done(403);
  if (Number(request.headers.get('Content-Length') ?? 0) > 40) return done(413);
  const event = await request.text();
  if (!EVENTS.includes(event)) return done(400);
  // Many people in Nigeria share one address, so this limit is generous.
  if (!env.DB || isTestCopy(hostname) || tooMany(request.headers.get('CF-Connecting-IP') ?? '', 60)) return done(204);
  try {
    await env.DB.prepare(ADD).bind(lagosDay(), SITE, event).run();
  } catch {
    // A missed count must never disturb a visitor.
  }
  return done(204);
}
