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

// ---- the ornament: made here, hung on the tree, kept only in this browser. Hanging one is what lets you open a present. ----
const KEY = 'xmas:orn';
const getOrn = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const setOrn = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch { return false; } };
const tbox = document.getElementById('treebox');
function drawOrn(o, drag) {
  let im = tbox.querySelector('.orn'); if (!im) { im = document.createElement('img'); im.className = 'orn'; im.alt = 'Your ornament, hanging on the tree'; tbox.append(im); }
  im.src = o.img; im.style.left = o.x + '%'; im.style.top = o.y + '%'; im.classList.toggle('drag', !!drag); return im;
}
function refreshNote() {
  const o = getOrn(), n = document.getElementById('note');
  n.innerHTML = o ? '<p>Your ornament is on the tree. Now find your gift underneath.</p><button type="button" id="remake" class="ghost">Make a different ornament</button>'
                  : '<p>Your gift is under the under-decorated tree. Please get an ornament ready and then go open your gift.</p><button type="button" id="make">Make my ornament</button>';
  const b = n.querySelector('button'); b.addEventListener('click', makeOrnament);
}
function makeOrnament() {
  XmasStudio.open((img, ratio) => {
    const o = { img, ratio, x: 50, y: 52 }, im = drawOrn(o, true), pl = document.getElementById('placing'); pl.hidden = false;
    const move = e => { const r = tbox.getBoundingClientRect(); o.x = Math.min(88, Math.max(12, (e.clientX - r.left) / r.width * 100)); o.y = Math.min(90, Math.max(12, (e.clientY - r.top) / r.height * 100)); drawOrn(o, true); };
    const down = e => { e.preventDefault(); try { im.setPointerCapture(e.pointerId); } catch { /* ok */ } im.addEventListener('pointermove', move); };
    im.addEventListener('pointerdown', down); im.addEventListener('pointerup', () => im.removeEventListener('pointermove', move));
    document.getElementById('placed').onclick = () => {
      im.removeEventListener('pointerdown', down); pl.hidden = true; drawOrn(o, false);
      if (!setOrn(o)) alert('This browser would not save your ornament, so you may be asked to make it again next time.');
      refreshNote();
    };
  });
}
const needDlg = document.getElementById('need');
function need(text, offerMake) {
  document.getElementById('need-msg').textContent = text; document.getElementById('need-go').hidden = !offerMake;
  document.getElementById('need-no').textContent = offerMake ? 'Not now' : 'OK'; needDlg.showModal();
}
document.getElementById('need-no').addEventListener('click', () => needDlg.close());
document.getElementById('need-go').addEventListener('click', () => { needDlg.close(); makeOrnament(); });
{ const o = getOrn(); if (o) drawOrn(o, false); refreshNote(); }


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
    msg.textContent = r.status === 401 ? "That's not the right password." : 'Something went wrong. Try again.';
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
