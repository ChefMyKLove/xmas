// The shared room: everyone's ornaments and garlands (x, y in % of the splash scene), kept in Upstash Redis (hash "xmas:tree", field = item id).
// GET  -> { items: [...] }
// POST -> { op: 'put', id, token, item, website, t } or { op: 'del', id, token, website, t }
// An item may only be changed by the browser that made it (token is hashed on the server, never sent back).
import { createHash } from 'node:crypto';

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = 'xmas:tree', MAX_ITEMS = 300, MAX_IMG = 90000, WRITES_PER_HOUR = 40;
const GARLAND_KINDS = /^[a-z0-9-]{1,24}$/; // images/garlands/<k>.webp, or the built-in "popcorn"

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const redis = async (...cmd) => {
  const r = await fetch(URL_, { method: 'POST', headers: { authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).result;
};
const sha = s => createHash('sha256').update(s).digest('hex');
const num = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? Math.round(n * 100) / 100 : null; };

function clean(it) { // returns a safe item or null
  if (!it || typeof it !== 'object') return null;
  if (it.kind === 'orn') {
    const x = num(it.x, 1, 99), y = num(it.y, 1, 99), ratio = num(it.ratio, 0.4, 2.5);
    if (x == null || y == null || ratio == null || typeof it.img !== 'string' || it.img.length > MAX_IMG || !/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(it.img)) return null;
    return { kind: 'orn', img: it.img, ratio, x, y };
  }
  if (it.kind === 'garland') {
    const p = it.a && it.b && [num(it.a.x, 0, 100), num(it.a.y, 0, 100), num(it.b.x, 0, 100), num(it.b.y, 0, 100), num(it.sag, 0, 40)];
    if (!p || p.includes(null) || typeof it.k !== 'string' || !GARLAND_KINDS.test(it.k)) return null;
    return { kind: 'garland', k: it.k, a: { x: p[0], y: p[1] }, b: { x: p[2], y: p[3] }, sag: p[4] };
  }
  return null;
}

export default {
  async fetch(request) {
    if (!URL_ || !TOKEN) return json({ items: [], off: true }); // no store yet: tree just shows empty
    try {
      if (request.method === 'GET') {
        const flat = (await redis('HGETALL', KEY)) || [], items = [];
        for (let i = 0; i < flat.length; i += 2) { try { const { owner, ...it } = JSON.parse(flat[i + 1]); items.push({ id: flat[i], ...it }); } catch { /* skip bad row */ } }
        return json({ items });
      }
      if (request.method !== 'POST') return json({ ok: false }, 405);

      let b; try { b = await request.json(); } catch { return json({ ok: false }, 400); }
      const id = String(b.id ?? ''), token = String(b.token ?? '');
      if (!/^[a-z0-9]{8,24}$/.test(id) || token.length < 16 || token.length > 64 || !['put', 'del'].includes(b.op)) return json({ ok: false }, 400);
      const age = Date.now() - Number(b.t);
      if (b.website || !(age >= 3000 && age < 864e5)) return json({ ok: true }); // bot baseline: fake success, change nothing

      const ip = (request.headers.get('x-forwarded-for') || 'x').split(',')[0].trim().slice(0, 64), rk = `xmas:rl:${sha(ip).slice(0, 16)}`;
      const n = await redis('INCR', rk); if (n === 1) await redis('EXPIRE', rk, 3600);
      if (n > WRITES_PER_HOUR) return json({ ok: false, why: 'slow' }, 429);

      const owner = sha(token), old = await redis('HGET', KEY, id), mine = old && JSON.parse(old).owner === owner;
      if (old && !mine) return json({ ok: false }, 403);
      if (b.op === 'del') { if (old) await redis('HDEL', KEY, id); return json({ ok: true }); }
      const it = clean(b.item); if (!it) return json({ ok: false }, 400);
      if (!old && (await redis('HLEN', KEY)) >= MAX_ITEMS) return json({ ok: false, why: 'full' }, 409);
      await redis('HSET', KEY, id, JSON.stringify({ ...it, owner }));
      return json({ ok: true });
    } catch { return json({ ok: false }, 500); }
  },
};
