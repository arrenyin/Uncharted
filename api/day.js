// GET /api/day?day=YYYY-MM-DD[&player=ID][&board=1]
// Returns how many players picked each country for each of the day's 5 prompts,
// which picks this player already sent, and optionally the leaderboard.
import { configured, pipeline, pairs, validDay, validPlayer, send, board, ROUNDS } from './_redis.js';

export default async function handler(req, res) {
  if (!configured()) return send(res, 503, { error: 'Storage is not set up yet' });
  const { day, player, board: wantBoard } = req.query || {};
  if (!validDay(day)) return send(res, 400, { error: 'Bad day' });
  const me = validPlayer(player) ? player : null;
  try {
    const cmds = [];
    for (let i = 0; i < ROUNDS; i++) cmds.push(['HGETALL', `c:${day}:${i}`]);
    cmds.push(['ZCARD', `lb:${day}`]);
    if (me) cmds.push(['MGET', ...Array.from({ length: ROUNDS }, (_, i) => `u:${day}:${me}:${i}`)]);
    const out = await pipeline(cmds);
    const body = {
      counts: out.slice(0, ROUNDS).map(pairs),
      players: Number(out[ROUNDS]) || 0,
      mine: me && Array.isArray(out[ROUNDS + 1]) ? out[ROUNDS + 1] : [],
    };
    if (wantBoard && me) body.board = await board(day, me);
    send(res, 200, body);
  } catch (e) {
    send(res, 502, { error: 'Storage did not answer' });
  }
}
