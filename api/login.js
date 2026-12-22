import { scryptSync, timingSafeEqual, createHmac } from 'node:crypto';

// Add a name here AND in script.js when a new person joins; set PW_HASH_<NAME> in Vercel.
const PEOPLE = ['tanis', 'maisie', 'soma', 'osha', 'viridian', 'joe', 'basie', 'papa', 'luna'];
const MAX_AGE = 60 * 60 * 24 * 14; // stay unlocked for 14 days
// Presents stay locked until Christmas morning. A master password (PW_HASH_MASTER) opens any present until MASTER_UNTIL.
// Override the times in Vercel with XMAS_OPEN / MASTER_UNTIL (ISO dates). Defaults: 6am Pacific Dec 25, master ends midnight Pacific after Dec 25.
const openAt = () => Date.parse(process.env.XMAS_OPEN || '2026-12-25T14:00:00Z');
const masterUntil = () => Date.parse(process.env.MASTER_UNTIL || '2026-12-26T08:00:00Z');

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

function passwordOk(who, pw) {
  const stored = process.env[`PW_HASH_${who.toUpperCase()}`]; // "saltHex:hashHex" (scrypt)
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  const a = scryptSync(pw, Buffer.from(salt, 'hex'), 32), b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return json({ ok: false }, 405);
    if (!process.env.FAM_SECRET) return json({ ok: false }, 500); // fail closed

    let b;
    try { b = await request.json(); } catch { return json({ ok: false }, 400); }
    const who = String(b.who ?? '').slice(0, 20).toLowerCase();
    const pw = String(b.password ?? '').slice(0, 64); // caps match maxlength in the HTML
    if (!PEOPLE.includes(who)) return json({ ok: false }, 400);
    const url = `https://${who}.chefmyklove.com/`;

    // Bot baseline: honeypot filled, or form submitted < 3s after opening -> fake success, no cookie.
    const age = Date.now() - Number(b.t);
    if (b.website || !(age >= 3000 && age < 864e5)) return json({ ok: true, url });

    await new Promise(r => setTimeout(r, 600)); // slow down guessing
    const master = Date.now() < masterUntil() && passwordOk('master', pw);
    if (!master) {
      if (Date.now() < openAt()) return json({ ok: false, early: true, opens: openAt() }, 403); // not checked: nothing to learn before Christmas
      if (!passwordOk(who, pw)) return json({ ok: false }, 401);
    }

    const exp = Math.min(Math.floor(Date.now() / 1000) + MAX_AGE, master ? Math.floor(masterUntil() / 1000) : Infinity);
    const sig = createHmac('sha256', process.env.FAM_SECRET).update(`${who}.${exp}`).digest('base64url');
    return json({ ok: true, url }, 200, {
      'set-cookie': `fam_${who}=${exp}.${sig}; Domain=.chefmyklove.com; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
    });
  },
};
