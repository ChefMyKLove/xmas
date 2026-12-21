// The ornament studio, on the splash page. Pick a shape (or one of the ready-made ornaments), colour it, paint it, add a photo, then hang it
// on the tree. The finished ornament is kept only in this browser (nothing is uploaded), and it is what unlocks the presents.
(() => {
const W = 360, H = 440, HOOK = { x: 180, y: 96 };
const $ = s => document.querySelector(s);
const COLORS = ['#c8102e', '#e8590c', '#f2c14e', '#2f9e44', '#12805c', '#1c7ed6', '#2a5bd7', '#7a2ea0', '#d6336c', '#ffffff', '#8a5a2b', '#222222'];
const READY = [['dots', 'Purple dots'], ['zig', 'Red zigzag'], ['snow', 'Snowman'], ['star', 'Gold star']];
const SHAPES = [['ball', 'Ball'], ['ginger', 'Gingerbread'], ['star', 'Star'], ['heart', 'Heart'], ['card', 'Photo frame']];
const S = { shape: 'ball', fill: '#c8102e', tool: 'paint', color: '#f2c14e', size: 10, ready: null, photo: null, ph: { x: 0, y: 0, z: 1 }, undo: [], stamp: '✦' };
const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const mask = layer(), paint = layer(), out = layer(), mg = mask.getContext('2d'), pg = paint.getContext('2d'), og = out.getContext('2d');
let view, vg, base = null, drawing = false, last = null, dragPhoto = null;

// ---- shapes: each draws a solid silhouette into the mask canvas ----
function silhouette() {
  mg.clearRect(0, 0, W, H); mg.fillStyle = mg.strokeStyle = '#000'; mg.lineCap = mg.lineJoin = 'round';
  if (S.shape === 'ready') { mg.drawImage(S.ready, 30, 120, 300, 300); return; }
  if (S.shape === 'ball') { mg.beginPath(); mg.arc(180, 268, 140, 0, 7); mg.fill(); mg.fillRect(160, 112, 40, 30); }
  else if (S.shape === 'ginger') { mg.beginPath(); mg.arc(180, 170, 62, 0, 7); mg.fill(); mg.lineWidth = 62; mg.beginPath(); mg.moveTo(180, 235); mg.lineTo(180, 320); mg.stroke(); mg.lineWidth = 48; mg.beginPath(); mg.moveTo(100, 246); mg.lineTo(260, 246); mg.stroke(); mg.beginPath(); mg.moveTo(160, 335); mg.lineTo(122, 410); mg.moveTo(200, 335); mg.lineTo(238, 410); mg.stroke(); }
  else if (S.shape === 'star') { mg.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 76 : 165; mg.lineTo(180 + Math.cos(a) * r, 270 + Math.sin(a) * r); } mg.closePath(); mg.lineWidth = 16; mg.stroke(); mg.fill(); }
  else if (S.shape === 'heart') { mg.beginPath(); mg.moveTo(180, 400); mg.bezierCurveTo(30, 290, 20, 150, 110, 140); mg.bezierCurveTo(150, 136, 172, 160, 180, 188); mg.bezierCurveTo(188, 160, 210, 136, 250, 140); mg.bezierCurveTo(340, 150, 330, 290, 180, 400); mg.fill(); mg.fillRect(160, 112, 40, 40); }
  else { mg.beginPath(); mg.roundRect(60, 120, 240, 300, 40); mg.fill(); }
}
const headCircle = () => ({ x: 180, y: 170, r: 56 }); // where a photo goes on the gingerbread person
function paintClip(g) { g.drawImage(mask, 0, 0); }
// ---- drawing the whole ornament ----
function render() {
  og.clearRect(0, 0, W, H); const t = layer(), tg = t.getContext('2d');
  tg.fillStyle = S.shape === 'ready' ? 'rgba(0,0,0,0)' : S.fill; tg.fillRect(0, 0, W, H); if (S.shape === 'ready') tg.drawImage(S.ready, 30, 120, 300, 300);
  if (S.photo) { tg.save(); if (S.shape === 'ginger') { const h = headCircle(); tg.beginPath(); tg.arc(h.x, h.y, h.r, 0, 7); tg.clip(); } const sc = Math.max(300 / S.photo.width, 300 / S.photo.height) * S.ph.z * (S.shape === 'ginger' ? 0.5 : 1); tg.translate(180 + S.ph.x, (S.shape === 'ginger' ? 170 : 270) + S.ph.y); tg.scale(sc, sc); tg.drawImage(S.photo, -S.photo.width / 2, -S.photo.height / 2); tg.restore(); }
  tg.drawImage(paint, 0, 0); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(mask, 0, 0);
  // dark outline, then the ornament on top
  const ol = layer(), og2 = ol.getContext('2d'); for (let a = 0; a < 16; a++) og2.drawImage(mask, Math.cos(a * 0.3927) * 4, Math.sin(a * 0.3927) * 4); og2.globalCompositeOperation = 'source-in'; og2.fillStyle = '#3a2418'; og2.fillRect(0, 0, W, H);
  og.drawImage(ol, 0, 0); og.drawImage(t, 0, 0);
  if (S.shape !== 'ginger' || true) { og.fillStyle = '#e6b94a'; og.strokeStyle = '#a8801c'; og.lineWidth = 3; og.beginPath(); og.roundRect(HOOK.x - 18, HOOK.y + 6, 36, 26, 5); og.fill(); og.stroke(); og.beginPath(); og.arc(HOOK.x, HOOK.y - 2, 15, 0, 7); og.lineWidth = 5; og.stroke(); }
  vg.clearRect(0, 0, W, H); vg.fillStyle = '#f7efe0'; vg.fillRect(0, 0, W, H); vg.fillStyle = 'rgba(0,0,0,.04)'; for (let y = 0; y < H; y += 20) for (let x = (y / 20) % 2 * 10; x < W; x += 20) vg.fillRect(x, y, 10, 10); vg.drawImage(out, 0, 0);
}
function snap() { S.undo.push(pg.getImageData(0, 0, W, H)); if (S.undo.length > 25) S.undo.shift(); }
const pos = e => { const r = view.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
function stroke(a, b) {
  if (S.tool === 'erase') { pg.save(); pg.globalCompositeOperation = 'destination-out'; pg.lineWidth = S.size * 1.6; pg.lineCap = 'round'; pg.beginPath(); pg.moveTo(a.x, a.y); pg.lineTo(b.x, b.y); pg.stroke(); pg.restore(); return; }
  if (S.tool === 'glitter') { const n = Math.max(2, Math.hypot(b.x - a.x, b.y - a.y) / 3); for (let i = 0; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t + (Math.random() - .5) * S.size * 3, y = a.y + (b.y - a.y) * t + (Math.random() - .5) * S.size * 3, r = Math.random() * 2.6 + 0.8; pg.fillStyle = Math.random() < .3 ? '#fff' : S.color; pg.beginPath(); pg.arc(x, y, r, 0, 7); pg.fill(); } return; }
  pg.strokeStyle = S.color; pg.lineWidth = S.size; pg.lineCap = pg.lineJoin = 'round'; pg.beginPath(); pg.moveTo(a.x, a.y); pg.lineTo(b.x, b.y); pg.stroke();
}
function stampAt(p) { pg.fillStyle = S.color; pg.font = (S.size * 4 + 18) + 'px system-ui, "Segoe UI Symbol", sans-serif'; pg.textAlign = 'center'; pg.textBaseline = 'middle'; pg.fillText(S.stamp, p.x, p.y); }

// ---- the studio panel ----
function build() {
  const d = $('#studio'); d.innerHTML = `
  <div class="st-wrap">
    <div class="st-left"><canvas id="st-view" width="${W}" height="${H}" aria-label="Your ornament. Paint on it with your finger or mouse."></canvas><p class="st-hint" id="st-hint">Paint on the ornament. With a photo added, press “Move photo” to drag it into place.</p></div>
    <div class="st-right">
      <h2>Make your ornament</h2>
      <div class="st-sec"><b>1. Choose a shape</b><div class="st-row" id="st-shapes"></div><b class="st-sub">or start from one of mine</b><div class="st-row" id="st-ready"></div></div>
      <div class="st-sec"><b>2. Colour it</b><div class="st-row" id="st-fill"></div></div>
      <div class="st-sec"><b>3. Paint</b><div class="st-row" id="st-tools"></div><div class="st-row" id="st-colors"></div><div class="st-row"><label>Size <input type="range" id="st-size" min="3" max="40" value="10"></label><button type="button" id="st-undo">Undo</button><button type="button" id="st-clear">Clear paint</button></div></div>
      <div class="st-sec"><b>4. Add a photo (optional)</b><div class="st-row"><label class="st-file">Choose a photo<input type="file" id="st-photo" accept="image/*"></label><label>Zoom <input type="range" id="st-zoom" min="0.4" max="3" step="0.05" value="1" disabled></label><button type="button" id="st-move" hidden aria-pressed="false">Move photo</button><button type="button" id="st-nophoto" hidden>Remove photo</button></div><p class="st-note">A photo stays on this device. Try a face on the gingerbread person, or any photo in the frame.</p></div>
      <div class="st-row st-final"><button type="button" id="st-cancel">Cancel</button><button type="button" id="st-save" class="go">Hang it on the tree</button></div>
    </div>
  </div>`;
  view = $('#st-view'); vg = view.getContext('2d');
  const chips = (host, list, get, set, fmt) => { const el = $(host); el.innerHTML = ''; list.forEach(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.innerHTML = fmt ? fmt(k, n) : n; b.setAttribute('aria-pressed', get() === k); b.onclick = () => { set(k); [...el.children].forEach(c => c.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); }; el.append(b); }); };
  chips('#st-shapes', SHAPES, () => S.shape, k => { S.shape = k; S.ready = null; silhouette(); render(); });
  chips('#st-ready', READY, () => S.ready && S.ready.k, async k => { const im = new Image(); im.src = 'images/ornaments/' + k + '.webp'; await im.decode(); im.k = k; S.ready = im; S.shape = 'ready'; [...$('#st-shapes').children].forEach(c => c.setAttribute('aria-pressed', 'false')); silhouette(); render(); }, (k, n) => `<img src="images/ornaments/${k}.webp" alt="" width="34" height="34"> ${n}`);
  const sw = (host, get, set) => { const el = $(host); COLORS.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.style.background = c; b.setAttribute('aria-label', 'Colour ' + c); b.setAttribute('aria-pressed', get() === c); b.onclick = () => { set(c); [...el.children].forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); }; el.append(b); }); const p = document.createElement('input'); p.type = 'color'; p.value = get(); p.setAttribute('aria-label', 'Pick any colour'); p.oninput = () => { set(p.value); [...el.children].forEach(x => x.setAttribute('aria-pressed', 'false')); }; el.append(p); };
  sw('#st-fill', () => S.fill, c => { S.fill = c; render(); }); sw('#st-colors', () => S.color, c => { S.color = c; if (S.tool === 'erase') setTool('paint'); });
  const TOOLS = [['paint', 'Brush'], ['glitter', 'Glitter'], ['✦', '✦'], ['❄', '❄'], ['♥', '♥'], ['●', '●'], ['erase', 'Eraser']];
  const setTool = k => { if (['paint', 'glitter', 'erase'].includes(k)) S.tool = k; else { S.tool = 'stamp'; S.stamp = k; } [...$('#st-tools').children].forEach((c, i) => c.setAttribute('aria-pressed', TOOLS[i][0] === k)); };
  const tb = $('#st-tools'); TOOLS.forEach(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = n; b.setAttribute('aria-pressed', k === 'paint'); b.onclick = () => setTool(k); tb.append(b); });
  $('#st-size').oninput = e => { S.size = +e.target.value; };
  $('#st-undo').onclick = () => { const s = S.undo.pop(); if (s) { pg.putImageData(s, 0, 0); render(); } };
  $('#st-clear').onclick = () => { snap(); pg.clearRect(0, 0, W, H); render(); };
  $('#st-photo').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const bm = await createImageBitmap(f); const c = layer(); const k = Math.min(1, 900 / Math.max(bm.width, bm.height)); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); S.photo = c; S.ph = { x: 0, y: 0, z: 1 }; $('#st-zoom').disabled = false; $('#st-zoom').value = 1; $('#st-nophoto').hidden = false; $('#st-move').hidden = false; render(); } catch (x) { $('#st-hint').textContent = 'That photo could not be opened. Try a different one.'; } };
  $('#st-zoom').oninput = e => { S.ph.z = +e.target.value; render(); };
  $('#st-move').onclick = e => { S.move = !S.move; e.target.setAttribute('aria-pressed', S.move); e.target.textContent = S.move ? 'Done moving' : 'Move photo'; };
  $('#st-nophoto').onclick = () => { S.photo = null; S.move = false; $('#st-move').hidden = true; $('#st-zoom').disabled = true; $('#st-nophoto').hidden = true; $('#st-photo').value = ''; render(); };
  view.addEventListener('pointerdown', e => { e.preventDefault(); view.setPointerCapture(e.pointerId); const p = pos(e); if (S.photo && S.move) { dragPhoto = { p, o: { ...S.ph } }; return; } snap(); drawing = true; last = p; if (S.tool === 'stamp') { stampAt(p); drawing = false; render(); } else { stroke(p, { x: p.x + .1, y: p.y + .1 }); render(); } });
  view.addEventListener('pointermove', e => { const p = pos(e); if (dragPhoto) { S.ph.x = dragPhoto.o.x + (p.x - dragPhoto.p.x); S.ph.y = dragPhoto.o.y + (p.y - dragPhoto.p.y); render(); return; } if (!drawing) return; stroke(last, p); last = p; render(); });
  const up = () => { drawing = false; dragPhoto = null; }; view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  $('#st-cancel').onclick = () => d.close();
}
const reset = () => { S.shape = 'ball'; S.fill = '#c8102e'; S.ready = null; S.photo = null; S.ph = { x: 0, y: 0, z: 1 }; S.undo = []; S.tool = 'paint'; S.move = false; pg.clearRect(0, 0, W, H); };
function openStudio(onSave) {
  const d = $('#studio'); reset(); build(); silhouette(); render(); d.showModal();
  $('#st-save').onclick = () => { render(); const c = document.createElement('canvas'); c.width = 270; c.height = Math.round(270 * H / W); c.getContext('2d').drawImage(out, 0, 0, c.width, c.height); const img = c.toDataURL('image/webp', 0.86); d.close(); onSave(img, c.width / c.height); };
}
window.XmasStudio = { open: openStudio };
})();
