// Shared helpers for the API routes. Files starting with "_" are not routes on Vercel.
// Talks to Upstash Redis over its REST API, so there are no npm dependencies.

// Find the database settings whatever Vercel named them: UPSTASH_REDIS_REST_URL, KV_REST_API_URL,
// either with a custom prefix (like STORAGE_KV_REST_API_URL), or just a redis:// connection string.
function findSettings(env) {
  const keys = Object.keys(env);
  for (const [urlEnd, tokenEnd] of [['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'], ['KV_REST_API_URL', 'KV_REST_API_TOKEN']]) {
    const u = keys.find(k => k.endsWith(urlEnd) && env[k]);
    if (u) { const t = env[u.slice(0, -urlEnd.length) + tokenEnd]; if (t) return [env[u], t]; }
  }
  // rediss://default:TOKEN@HOST:6379 -> Upstash's REST endpoint is https://HOST with the same token
  for (const k of keys.filter(k => /(REDIS_URL|KV_URL)$/.test(k) && env[k])) {
    try { const u = new URL(env[k]); if (u.password && u.hostname) return ['https://' + u.hostname, decodeURIComponent(u.password)]; } catch {}
  }
  return ['', ''];
}
const [RAW_BASE, TOKEN] = findSettings(process.env);
const BASE = RAW_BASE.replace(/\/$/, '');

export const TTL = 60 * 60 * 24 * 35; // keep each day's data for 35 days
export const ROUNDS = 5;

export const configured = () => Boolean(BASE && TOKEN);

// Run several Redis commands in one request. Returns each command's result (null on error).
export async function pipeline(commands) {
  const res = await fetch(BASE + '/pipeline', {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error('Redis request failed: ' + res.status);
  const out = await res.json();
  return out.map(x => (x && !x.error ? x.result : null));
}

// HGETALL comes back as [field, value, field, value, ...]
export function pairs(flat) {
  const o = {};
  if (Array.isArray(flat)) for (let i = 0; i < flat.length; i += 2) o[flat[i]] = Number(flat[i + 1]) || 0;
  return o;
}

// A day key like 2026-12-01, within a day or so of now (players are in different time zones)
export function validDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const t = Date.parse(day + 'T12:00:00Z');
  return Number.isFinite(t) && Math.abs(t - Date.now()) < 2 * 864e5;
}
export const validPlayer = p => typeof p === 'string' && /^[a-z0-9]{16,40}$/.test(p);
export const validCode = c => typeof c === 'string' && /^[A-Z]{2}$/.test(c);
export function cleanName(n) {
  if (typeof n !== 'string') return '';
  return n.normalize('NFC').replace(/[^\p{L}\p{N} _.'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}

export function send(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(body);
}

// Today's leaderboard: top 20 with names, plus this player's rank and how many they beat.
export async function board(day, player) {
  const lb = `lb:${day}`, names = `n:${day}`;
  const [top, count, myRank, myScore] = await pipeline([
    ['ZREVRANGE', lb, '0', '19', 'WITHSCORES'],
    ['ZCARD', lb],
    player ? ['ZREVRANK', lb, player] : ['ECHO', ''],
    player ? ['ZSCORE', lb, player] : ['ECHO', ''],
  ]);
  const rows = [];
  for (let i = 0; Array.isArray(top) && i < top.length; i += 2) rows.push({ player: top[i], total: Number(top[i + 1]) || 0 });
  let beaten = null;
  const ids = rows.map(r => r.player);
  const [nameList, below] = await pipeline([
    ids.length ? ['HMGET', names, ...ids] : ['ECHO', ''],
    myScore !== null && myScore !== '' ? ['ZCOUNT', lb, '-inf', '(' + myScore] : ['ECHO', ''],
  ]);
  rows.forEach((r, i) => { r.name = (Array.isArray(nameList) && nameList[i]) || ''; r.me = r.player === player; delete r.player; });
  const players = Number(count) || 0;
  if (typeof below === 'number' && players > 1) beaten = Math.round((100 * below) / (players - 1));
  return { rows, players, rank: typeof myRank === 'number' ? myRank + 1 : null, beaten };
}
