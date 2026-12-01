// POST /api/pick  { day, round, code, player }
// Counts one right answer. Each player can only count once per prompt per day.
import { configured, pipeline, validDay, validPlayer, validCode, send, TTL, ROUNDS } from './_redis.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' });
  if (!configured()) return send(res, 503, { error: 'Storage is not set up yet' });
  const { day, round, code, player } = req.body || {};
  const r = Number(round);
  if (!validDay(day) || !validPlayer(player) || !validCode(code) || !Number.isInteger(r) || r < 0 || r >= ROUNDS) return send(res, 400, { error: 'Bad pick' });
  try {
    const [first] = await pipeline([['SET', `u:${day}:${player}:${r}`, code, 'NX', 'EX', String(TTL)]]);
    if (first === 'OK') await pipeline([['HINCRBY', `c:${day}:${r}`, code, '1'], ['EXPIRE', `c:${day}:${r}`, String(TTL)]]);
    send(res, 200, { counted: first === 'OK' });
  } catch (e) {
    send(res, 502, { error: 'Storage did not answer' });
  }
}
