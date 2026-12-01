// POST /api/score  { day, player, total, name }
// Saves today's score once (later calls can only change the name) and returns the leaderboard.
import { configured, pipeline, validDay, validPlayer, cleanName, send, board, TTL } from './_redis.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' });
  if (!configured()) return send(res, 503, { error: 'Storage is not set up yet' });
  const { day, player, total, name } = req.body || {};
  const t = Number(total);
  if (!validDay(day) || !validPlayer(player) || !Number.isInteger(t) || t < 0 || t > 500) return send(res, 400, { error: 'Bad score' });
  const nm = cleanName(name);
  try {
    const cmds = [['ZADD', `lb:${day}`, 'NX', String(t), player], ['EXPIRE', `lb:${day}`, String(TTL)]];
    if (nm) cmds.push(['HSET', `n:${day}`, player, nm], ['EXPIRE', `n:${day}`, String(TTL)]);
    await pipeline(cmds);
    send(res, 200, { board: await board(day, player) });
  } catch (e) {
    send(res, 502, { error: 'Storage did not answer' });
  }
}
