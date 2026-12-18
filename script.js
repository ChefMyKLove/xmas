(() => {
// Present hotspots, in % of the scene. When the real tree photo arrives, retune x/y/w/h per present.
// c = placeholder ribbon/box colors. Add a person here AND in api/login.js.
const HOT = [
  { who: 'tanis',    name: 'Tanis',    x: 8,  y: 78, w: 9, h: 11, c: ['#c8102e', '#f2c14e'] },
  { who: 'maisie',   name: 'Maisie',   x: 19, y: 82, w: 9, h: 11, c: ['#d6336c', '#f4f4f8'] },
  { who: 'soma',     name: 'Soma',     x: 30, y: 78, w: 9, h: 11, c: ['#2a5bd7', '#dfe6f2'] },
  { who: 'osha',     name: 'Osha',     x: 61, y: 78, w: 9, h: 11, c: ['#7a2ea0', '#f2c14e'] },
  { who: 'viridian', name: 'Viridian', x: 72, y: 82, w: 9, h: 11, c: ['#12805c', '#e0283f'] },
  { who: 'joe',      name: 'Joe',      x: 83, y: 78, w: 9, h: 11, c: ['#e07b00', '#fff'] },
  { who: 'basie',    name: 'Basie',    x: 44, y: 84, w: 9, h: 11, c: ['#0e8aa8', '#f2c14e'] },
];

const $ = s => document.querySelector(s);
const gate = $('#gate'), form = $('#form'), pw = $('#pw'), msg = $('#msg'), go = $('#go');
let current = null, openedAt = 0;

for (const p of HOT) {
  const b = document.createElement('button');
  b.className = 'hot';
  b.type = 'button';
  b.setAttribute('aria-label', `Open ${p.name}'s present`);
  b.style.cssText = `left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%;--c1:${p.c[0]};--c2:${p.c[1]}`;
  b.innerHTML = `<span>${p.name}</span>`;
  b.addEventListener('click', () => ask(p));
  $('#scene').append(b);
}

function ask(p) {
  current = p; openedAt = Date.now();
  $('#who-label').textContent = p.name;
  pw.value = ''; msg.textContent = '';
  gate.showModal(); pw.focus();
}

go.disabled = false; // enabled by JS only: bots that don't run scripts can't submit
$('#cancel').addEventListener('click', () => gate.close());

form.addEventListener('submit', async e => {
  e.preventDefault();
  go.disabled = true; msg.textContent = '';
  try {
    const r = await fetch('/api/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ who: current.who, password: pw.value, website: form.website.value, t: openedAt }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.ok) { location.href = d.url; return; }
    msg.textContent = r.status === 401 ? "That's not the right password." : 'Something went wrong. Try again.';
  } catch { msg.textContent = 'Something went wrong. Try again.'; }
  go.disabled = false; pw.select();
});

// bounced here from a person's page: open their prompt
const want = new URLSearchParams(location.search).get('for');
const hit = HOT.find(p => p.who === want);
if (hit) ask(hit);
})();
