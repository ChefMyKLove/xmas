(() => {
// Presents under the tree, in % of the scene. x = centre, y = top, h = height.
// who must match PEOPLE in api/login.js (and that person's site). Luna has no site yet: her present shows a note.
const GIFTS = [
  { who: 'tanis', name: 'Tanis', img: 'P13', x: 44.02, y: 67.2, h: 10.67, z: 788 },
  { who: 'viridian', name: 'Viridian', img: 'P4', x: 50.98, y: 64.53, h: 13.33, z: 788 },
  { who: 'soma', name: 'Soma', img: 'P1', x: 56.99, y: 65.06, h: 12.8, z: 788 },
  { who: 'basie', name: 'Basie', img: 'P15', x: 63.48, y: 67.2, h: 10.67, z: 788 },
  { who: 'maisie', name: 'Maisie', img: 'P9', x: 71.56, y: 67.2, h: 10.67, z: 788 },
  { who: 'tanis', name: 'Tanis', img: 'P6', x: 43.2, y: 72.39, h: 9.88, z: 832 },
  { who: 'papa', name: 'Papa', img: 'P7', x: 50.53, y: 72.39, h: 9.88, z: 832 },
  { who: 'osha', name: 'Osha', img: 'P14', x: 57.5, y: 72.39, h: 9.88, z: 832 },
  { who: 'viridian', name: 'Viridian', img: 'P12', x: 65.44, y: 72.39, h: 9.88, z: 832 },
  { who: 'joe', name: 'JoeDad', img: 'P3', x: 73.25, y: 72.39, h: 9.88, z: 832 },
  { who: 'osha', name: 'Osha', img: 'P2', x: 44.83, y: 77.78, h: 9.09, z: 878 },
  { who: 'maisie', name: 'Maisie', img: 'P5', x: 52.46, y: 77.78, h: 9.09, z: 878 },
  { who: 'soma', name: 'Soma', img: 'P16', x: 60.71, y: 77.78, h: 9.09, z: 878 },
  { who: 'luna', name: 'Luna', img: 'P8', x: 69.44, y: 77.78, h: 9.09, z: 878 },
];
const SOON = ['luna'];

// ---- the shared room: everyone hangs ornaments and strings garlands anywhere in the splash room (tree, window, radio, walls) (saved by /api/tree). Hanging an ornament unlocks the presents. ----
// This browser's token proves which items are yours; it never leaves here except to be checked (hashed) by the server.
const ME = 'xmas:me', loadedAt = Date.now();
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => (b % 36).toString(36)).join('');
let me; try { me = JSON.parse(localStorage.getItem(ME)); } catch { /* fresh */ }
if (!me || !me.token) me = { token: rid(32) }; me.o = me.o || []; me.g = me.g || []; delete me.orn;
const MAXO = 6, MAXG = 6;
const keep = () => { try { localStorage.setItem(ME, JSON.stringify(me)); return true; } catch { return false; } };
let migrated = false; try { if (localStorage.getItem('xmas:orn')) { localStorage.removeItem('xmas:orn'); migrated = true; } } catch { /* ok */ } // old private ornaments (some had photos)
const getOrn = () => me.o.length > 0;
const room = document.getElementById('scene'), cv = document.createElement('canvas'); cv.className = 'garl'; cv.setAttribute('aria-hidden', 'true'); room.append(cv);
const pl = document.getElementById('placing'), plmsg = pl.querySelector('span');
let items = [], mine = {}, kinds = [['popcorn', 'Cranberry & popcorn']];
const tiles = {};
fetch('images/garlands/index.json').then(r => r.ok ? r.json() : []).then(l => { for (const g of l) if (/^[a-z0-9-]{1,24}$/.test(g.k) && g.k !== 'popcorn') kinds.push([g.k, String(g.name || g.k).slice(0, 40)]); }).catch(() => {});
const tile = k => { if (!tiles[k]) { const im = tiles[k] = new Image(); im.onload = drawGarlands; im.src = `images/garlands/${k}.webp`; } return tiles[k]; };

function bead(g, x, y, r, i) { // one cranberry or one piece of popcorn, strung on the line
  if (i % 3 === 2) { g.fillStyle = '#9b1226'; g.beginPath(); g.arc(x, y, r * .8, 0, 7); g.fill(); g.fillStyle = '#ff7b8a99'; g.beginPath(); g.arc(x - r * .25, y - r * .28, r * .26, 0, 7); g.fill(); return; }
  g.fillStyle = '#fff4d6'; g.strokeStyle = '#d9c28a'; g.lineWidth = Math.max(1, r * .12);
  for (const [dx, dy, k] of [[-.45, .1, .62], [.4, .15, .6], [0, -.38, .66], [.05, .38, .58]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, k * r, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = '#f0c94a'; g.beginPath(); g.arc(x + r * .1, y + r * .05, r * .26, 0, 7); g.fill();
}
function drawGarlands() {
  const w = room.clientWidth, h = room.clientHeight, d = Math.min(2, devicePixelRatio || 1, 2400 / (w || 1));
  if (!w) return; if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  for (const it of items) {
    if (it.kind !== 'garland') continue;
    const ax = it.a.x / 100 * w, ay = it.a.y / 100 * h, bx = it.b.x / 100 * w, by = it.b.y / 100 * h, cx = (ax + bx) / 2, cy = (ay + by) / 2 + it.sag / 100 * h * 2;
    const len = Math.hypot(bx - ax, by - ay) * 1.15 + 1, r = Math.max(3, w * .0068), step = r * 1.7, n = Math.max(2, Math.round(len / step));
    const at = t => [(1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t * t * bx, (1 - t) ** 2 * ay + 2 * (1 - t) * t * cy + t * t * by];
    if (it.k === 'popcorn') {
      g.strokeStyle = '#5a4630'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(cx, cy, bx, by); g.stroke();
      for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); g.save(); g.shadowColor = '#0006'; g.shadowBlur = 3; g.shadowOffsetY = 1; bead(g, x, y, r, i); g.restore(); }
    } else {
      const im = tile(it.k); if (!im.complete || !im.naturalWidth) continue;
      const th = w * .02, tw = th * im.naturalWidth / im.naturalHeight, m = Math.max(2, Math.round(len / (tw * .9)));
      for (let i = 0; i <= m; i++) { const t = i / m, [x, y] = at(t), [x2, y2] = at(Math.min(1, t + .01)), [x1, y1] = at(Math.max(0, t - .01)); g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y1, x2 - x1)); g.drawImage(im, -tw / 2, -th / 2, tw, th); g.restore(); }
    }
  }
}
function drawOrn(o, drag, id) {
  const key = id || 'mine'; let im = room.querySelector(`.orn[data-k="${key}"]`);
  if (!im) { im = document.createElement('img'); im.className = 'orn'; im.dataset.k = key; im.alt = me.o.includes(id) ? 'Your ornament' : "A family member's ornament"; room.append(im); }
  im.src = o.img; im.style.left = o.x + '%'; im.style.top = o.y + '%'; im.classList.toggle('drag', !!drag); return im;
}
function paint() {
  const all = items.filter(i => !mine[i.id]).concat(Object.entries(mine).map(([id, v]) => ({ id, ...v })));
  items = all;
  const have = new Set(all.filter(i => i.kind === 'orn').map(i => i.id));
  room.querySelectorAll('.orn').forEach(e => { if (!have.has(e.dataset.k)) e.remove(); });
  for (const i of all) if (i.kind === 'orn') drawOrn(i, false, i.id);
  drawGarlands();
}
async function load() { if (!pl.hidden) return; try { const d = await (await fetch('/api/tree', { cache: 'no-store' })).json(); items = d.items || []; paint(); } catch { /* keep what we have */ } }
async function send(op, id, item) {
  try { const r = await fetch('/api/tree', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op, id, token: me.token, item, website: '', t: loadedAt }) }); const d = await r.json().catch(() => ({})); return r.ok && d.ok ? '' : (d.why || 'err'); } catch { return 'err'; }
}
const whyText = w => w === 'slow' ? 'You have hung a lot of things in a short time. Try again in a little while.' : w === 'full' ? 'The tree is full!' : 'That did not save. Please try again.';
addEventListener('resize', drawGarlands); new ResizeObserver(drawGarlands).observe(room);
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); }); setInterval(() => { if (!document.hidden) load(); }, 30000);

function refreshNote() {
  const o = getOrn(), n = document.getElementById('note');
  n.innerHTML = (migrated ? '<p>The room is shared now, so please make your ornament again.</p>' : '')
    + (o ? '<p>Your ornament is up. Now find your gift underneath, or keep decorating: hang ornaments and string garlands anywhere in the room.</p>'
         : '<p>Your gift is under the under-decorated tree. Please make an ornament and hang it anywhere in our shared room, then go open your gift.</p>')
    + `<button type="button" id="make"${o ? ' class="ghost"' : ''}>${o ? 'Make another ornament' : 'Make my ornament'}</button> `
    + (me.g.length < MAXG ? '<button type="button" id="garl-add" class="ghost">Add a garland</button> ' : '')
    + (me.o.length + me.g.length ? '<button type="button" id="all-off" class="ghost">Take mine down</button>' : '');
  if (me.o.length >= MAXO) n.querySelector('#make').remove();
  n.querySelector('#make')?.addEventListener('click', makeOrnament);
  n.querySelector('#garl-add')?.addEventListener('click', pickGarland);
  n.querySelector('#all-off')?.addEventListener('click', async () => { const ids = me.o.concat(me.g); for (const id of ids) { await send('del', id); delete mine[id]; } items = items.filter(i => !ids.includes(i.id)); me.o = []; me.g = []; keep(); paint(); refreshNote(); });
}
function makeOrnament() {
  XmasStudio.open((img, ratio) => {
    const id = rid(12), o = { kind: 'orn', img, ratio, x: 58, y: 46 }, im = drawOrn(o, true, id); plmsg.textContent = 'Drag your ornament anywhere in the room you like.'; pl.hidden = false;
    const move = e => { const r = room.getBoundingClientRect(); o.x = Math.min(98, Math.max(2, (e.clientX - r.left) / r.width * 100)); o.y = Math.min(96, Math.max(4, (e.clientY - r.top) / r.height * 100)); drawOrn(o, true, id); };
    const down = e => { e.preventDefault(); try { im.setPointerCapture(e.pointerId); } catch { /* ok */ } im.addEventListener('pointermove', move); };
    im.addEventListener('pointerdown', down); im.addEventListener('pointerup', () => im.removeEventListener('pointermove', move));
    document.getElementById('placed').onclick = async () => {
      im.removeEventListener('pointerdown', down); pl.hidden = true; drawOrn(o, false, id);
      const why = await send('put', id, o);
      if (why) { need(whyText(why), false); return; }
      me.o.push(id); mine[id] = o; keep(); paint(); refreshNote();
    };
  });
}
function pickGarland() {
  const box = document.getElementById('garl-list'); box.innerHTML = '';
  for (const [k, name] of kinds) { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = () => { document.getElementById('garl').close(); placeGarland(k); }; box.append(b); }
  document.getElementById('garl').showModal();
}
function placeGarland(k) {
  const id = rid(12), g = { kind: 'garland', k, a: { x: 51, y: 39 }, b: { x: 65, y: 39 }, sag: 6 };
  items = items.concat([{ id, ...g }]); const hs = [g.a, g.b].map((pt, i) => { const h = document.createElement('div'); h.className = 'gh'; h.setAttribute('aria-label', 'Drag to move one end of the garland'); room.append(h); return h; });
  const place = () => { hs.forEach((h, i) => { const pt = i ? g.b : g.a; h.style.left = pt.x + '%'; h.style.top = pt.y + '%'; }); g.sag = Math.min(40, Math.round(Math.hypot((g.b.x - g.a.x) * room.clientWidth, (g.b.y - g.a.y) * room.clientHeight) / 100 / room.clientHeight * 12 + 1)); Object.assign(items.find(x => x.id === id), g); drawGarlands(); };
  hs.forEach((h, i) => { const pt = i ? g.b : g.a; h.onpointerdown = e => { e.preventDefault(); h.setPointerCapture(e.pointerId); h.onpointermove = ev => { const r = room.getBoundingClientRect(); pt.x = Math.min(98, Math.max(2, (ev.clientX - r.left) / r.width * 100)); pt.y = Math.min(96, Math.max(4, (ev.clientY - r.top) / r.height * 100)); place(); }; h.onpointerup = () => { h.onpointermove = null; }; }; });
  place(); plmsg.textContent = 'Drag the two dots to string your garland anywhere in the room.'; pl.hidden = false;
  document.getElementById('placed').onclick = async () => {
    hs.forEach(h => h.remove()); pl.hidden = true;
    const why = await send('put', id, g);
    if (why) { items = items.filter(x => x.id !== id); drawGarlands(); need(whyText(why), false); return; }
    me.g.push(id); mine[id] = { ...g }; keep(); paint(); refreshNote();
  };
}
const needDlg = document.getElementById('need');
function need(text, offerMake) {
  document.getElementById('need-msg').textContent = text; document.getElementById('need-go').hidden = !offerMake;
  document.getElementById('need-no').textContent = offerMake ? 'Not now' : 'OK'; needDlg.showModal();
}
document.getElementById('need-no').addEventListener('click', () => needDlg.close());
document.getElementById('need-go').addEventListener('click', () => { needDlg.close(); makeOrnament(); });
load(); refreshNote();


const $ = s => document.querySelector(s);
const gate = $('#gate'), form = $('#form'), pw = $('#pw'), msg = $('#msg'), go = $('#go');
let current = null, openedAt = 0;

for (const p of GIFTS) {
  const b = document.createElement('button');
  b.className = 'gift';
  b.type = 'button';
  b.setAttribute('aria-label', `Open ${p.name}'s present`);
  b.style.cssText = `left:${p.x}%;top:${p.y}%;height:${p.h}%;z-index:${p.z}`;
  b.innerHTML = `<img src="images/presents/${p.img}.webp" alt=""><span class="tag">${p.name}</span>`;
  b.addEventListener('click', () => ask(p));
  $('#scene').append(b);
}

async function askBasie(p) { // Basie's place has no password of its own: being signed in as anyone is enough
  let who = []; try { who = (await (await fetch('/api/me', { cache: 'no-store' })).json()).people || []; } catch { /* treat as signed out */ }
  if (who.length) { location.href = `https://basie.chefmyklove.com/?gift=${p.img}`; return; }
  need("Basie's place opens once you have opened your own present. Find your gift under the tree first.", false);
}
function ask(p) {
  if (p.who === 'basie') { askBasie(p); return; }
  if (!getOrn()) { need('Please make an ornament for the tree first, then you can open your gift.', true); return; }
  current = p; openedAt = Date.now();
  $('#who-label').textContent = p.name;
  pw.value = ''; msg.textContent = '';
  const soon = SOON.includes(p.who);
  form.classList.toggle('soon', soon);
  if (soon) msg.textContent = `${p.name}'s present is still being wrapped. Check back soon!`;
  gate.showModal();
  if (!soon) pw.focus();
}

go.disabled = false; // enabled by JS only: bots that don't run scripts can't submit
$('#cancel').addEventListener('click', () => gate.close());

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (SOON.includes(current.who)) return;
  go.disabled = true; msg.textContent = '';
  try {
    const r = await fetch('/api/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ who: current.who, password: pw.value, website: form.website.value, t: openedAt }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.ok) { location.href = d.url + '?gift=' + encodeURIComponent(current.img); return; }
    msg.textContent = d.early ? 'Presents open on Christmas morning! You can keep decorating until then.' : r.status === 401 ? "That's not the right password." : 'Something went wrong. Try again.';
  } catch { msg.textContent = 'Something went wrong. Try again.'; }
  go.disabled = false; pw.select();
});

// falling snow in the window (ported from adventthis long-table SnowField)
function h01(i, k, s) { let h = Math.imul(i + 1, 374761393) ^ Math.imul(k + 1, 668265263) ^ Math.imul(s + 1, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
const field = $('#snow');
for (let i = 0; i < 70; i++) {
  const r = k => h01(i, k, 3), s = 2 + r(1) * 4, d = 5 + r(2) * 7, e = document.createElement('span');
  e.className = 'snow';
  e.style.cssText = `left:${r(0) * 100}%;--y:${r(5) * 100}cqh;--dx:${(r(6) - .5) * 60}px;width:${s}px;height:${s}px;opacity:${.45 + r(3) * .5};animation-duration:${d}s;animation-delay:-${r(4) * d}s`;
  field.append(e);
}

// upright phone: the scene is wider than the screen, so start with the tree and presents in view (swipe sideways for the rest)
function centreOnPresents() { const el = document.scrollingElement; if (el.scrollWidth > innerWidth) el.scrollLeft = el.scrollWidth * 0.58 - innerWidth / 2; }
centreOnPresents(); addEventListener('load', centreOnPresents);

// bounced here from a person's page: open their prompt
const want = new URLSearchParams(location.search).get('for');
const hit = GIFTS.find(p => p.who === want && !SOON.includes(p.who));
if (hit) ask(hit);
})();
