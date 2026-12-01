// POST /api/report  { player, prompt, code, name, verdict }
// A player says a country should count for a prompt ("add") or shouldn't ("remove").
// Nothing changes automatically: reports are tallied for the owner to review on the feedback page.
import { configured, pipeline, validPlayer, validCode, send } from './_redis.js';

export const REPORTS = 'reports';
const clean = (v, n) => (typeof v === 'string' ? v.normalize('NFC').replace(/[|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '');
function fnv(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST' });
  if (!configured()) return send(res, 503, { error: 'Storage is not set up yet' });
  const { player, code, verdict } = req.body || {};
  const prompt = clean(req.body?.prompt, 120), name = clean(req.body?.name, 40);
  if (!validPlayer(player) || !validCode(code) || !prompt || !['add', 'remove'].includes(verdict)) return send(res, 400, { error: 'Bad report' });
  try {
    // each player can report the same thing once
    const [first] = await pipeline([['SET', `rp:${player}:${fnv(verdict + prompt + code)}`, '1', 'NX', 'EX', String(60 * 60 * 24 * 60)]]);
    if (first === 'OK') await pipeline([['HINCRBY', REPORTS, [verdict, prompt, code, name].join('|'), '1']]);
    send(res, 200, { counted: first === 'OK' });
  } catch (e) {
    send(res, 502, { error: 'Storage did not answer' });
  }
}
