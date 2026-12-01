// POST /api/feedback  { player, rating, message, screen }   anyone playing can send feedback
// GET  /api/feedback?key=YOUR_FEEDBACK_KEY                   the owner reads the latest 200 messages
import { configured, pipeline, validPlayer, send } from './_redis.js';

const LIST = 'feedback';
const MOODS = ['😍', '🙂', '😐', '🙁'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export default async function handler(req, res) {
  if (!configured()) return send(res, 503, { error: 'Storage is not set up yet' });

  if (req.method === 'GET') {
    const key = process.env.FEEDBACK_KEY;
    if (!key || req.query?.key !== key) return send(res, 404, { error: 'Not found' });
    const [items, rep] = await pipeline([['LRANGE', LIST, '0', '199'], ['HGETALL', 'reports']]);
    const rows = (items || []).map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean);
    // answer reports: "verdict|prompt|code|name" -> how many players reported it
    const reports = [];
    for (let i = 0; Array.isArray(rep) && i < rep.length; i += 2) { const [verdict, prompt, code, name] = String(rep[i]).split('|'); reports.push({ verdict, prompt, code, name, n: Number(rep[i + 1]) || 0 }); }
    reports.sort((a, b) => b.n - a.n);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Uncharted feedback and reports</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;background:#f4f4f1;color:#1c1e3a}h1{font-size:22px}article{background:#fff;border:2px solid #1c1e3a;padding:12px 14px;margin:10px 0}small{color:#5f6178}p{margin:6px 0 0;white-space:pre-wrap}</style>
<h1>Answer reports (${reports.length})</h1>
<p><small>Players think these answers are wrong. Nothing changes until you fix the answer lists.</small></p>
${reports.map(r => `<article><b>${r.n}×</b> ${r.verdict === 'add' ? '✅ <b>Should count:</b>' : '❌ <b>Shouldn’t count:</b>'} ${esc(r.name || r.code)} (${esc(r.code)})<p>${esc(r.prompt)}</p></article>`).join('') || '<p>No reports yet.</p>'}
<h1>Feedback (${rows.length})</h1>${rows.map(r => `<article><small>${esc(new Date(r.at).toLocaleString('en-US'))} · ${esc(r.screen || '')}</small>${r.rating !== null && r.rating !== undefined ? ` <span>${MOODS[r.rating] || ''}</span>` : ''}<p>${esc(r.message || '')}</p></article>`).join('') || '<p>No feedback yet.</p>'}`);
  }

  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST or GET' });
  const { player, rating, message, screen } = req.body || {};
  const msg = typeof message === 'string' ? message.trim().slice(0, 1000) : '';
  const r = Number.isInteger(rating) && rating >= 0 && rating < MOODS.length ? rating : null;
  if (!validPlayer(player) || (!msg && r === null)) return send(res, 400, { error: 'Write something or pick a face' });
  try {
    // one message per player every 30 seconds, and keep the newest 2,000
    const [ok] = await pipeline([['SET', `fbrl:${player}`, '1', 'NX', 'EX', '30']]);
    if (ok !== 'OK') return send(res, 429, { error: 'Slow down a little' });
    const entry = JSON.stringify({ at: Date.now(), rating: r, message: msg, screen: typeof screen === 'string' ? screen.slice(0, 20) : '' });
    await pipeline([['LPUSH', LIST, entry], ['LTRIM', LIST, '0', '1999']]);
    send(res, 200, { ok: true });
  } catch (e) {
    send(res, 502, { error: 'Storage did not answer' });
  }
}
