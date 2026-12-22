import { createHmac } from 'node:crypto';

// Who is signed in on this browser? Returns the names whose family cookies are valid. Used by the splash page for Basie's place,
// which needs any signed-in family member rather than a password of its own.
const PEOPLE = ['tanis', 'maisie', 'soma', 'osha', 'viridian', 'joe', 'basie', 'papa', 'luna'];
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default {
  async fetch(request) {
    const out = [], jar = request.headers.get('cookie') || '';
    if (process.env.FAM_SECRET) for (const w of PEOPLE) {
      const m = jar.match(new RegExp(`(?:^|;\\s*)fam_${w}=([^;]+)`)); if (!m) continue;
      const [exp, sig] = m[1].split('.');
      if (Number(exp) > Date.now() / 1000 && sig === createHmac('sha256', process.env.FAM_SECRET).update(`${w}.${exp}`).digest('base64url')) out.push(w);
    }
    return json({ people: out, opens: Date.parse(process.env.XMAS_OPEN || '2026-12-25T14:00:00Z') });
  },
};
