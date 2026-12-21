// The hi-fi under the window. Click it to play; nothing loads or plays until then.
// Songs and track list come from the family OS (os.chefmyklove.com/radio/, public on purpose): old public-domain and open-licence
// recordings, the same ones as the OS Radio app and A Long Table. CC BY / CC BY-SA tracks keep their visible credit below.
(() => {
  const $ = id => document.getElementById(id);
  const root = $('radio'), btn = $('rbtn'), ctl = $('rctl'), now = $('rnow'), credit = $('rcredit');
  if (!root) return;
  const BASE = /(^|\.)chefmyklove\.com$/.test(location.hostname) ? 'https://os.chefmyklove.com' : 'http://localhost:8128';
  const ORDER = ['xmas', 'jazz', 'world', 'ambient'], LABEL = { xmas: 'Christmas', jazz: 'Jazz', world: 'World', ambient: 'Ambient' };
  let data = null, audio = null, st = 'xmas', list = [], i = 0, fails = 0;
  // Shuffle: every song once in random order before any repeats; Previous steps back through what was played.
  let shuffle = true, bag = [], hist = [];
  try { shuffle = localStorage.getItem('xmas:shuffle') !== 'off'; } catch { /* default on */ }

  const url = t => t.src || BASE + '/radio/audio/' + t.id + '.mp3';
  const tracks = k => (k === 'ambient' ? data.ambient : data.stations[k].tracks);
  const say = (t, c) => { now.textContent = t; credit.textContent = ''; if (c) c(credit); };

  function load() {
    return data ? Promise.resolve() : new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = BASE + '/radio/stations.js'; s.onload = () => { data = window.OS_RADIO; data ? ok() : no(); }; s.onerror = no; document.head.append(s);
    });
  }
  function show() {
    const t = list[i]; if (!t) return;
    say('♪ ' + t.title + ' · ' + LABEL[st], c => {
      if (!t.licence) return;
      c.append(t.by + '. ');
      const l = document.createElement('a'); l.href = t.licenceUrl; l.target = '_blank'; l.rel = 'noopener noreferrer'; l.textContent = t.licence; c.append(l);
      if (t.source) { c.append(' · '); const s = document.createElement('a'); s.href = t.source; s.target = '_blank'; s.rel = 'noopener noreferrer'; s.textContent = 'Source'; c.append(s); }
    });
  }
  function advance(d) {
    if (!data) return;
    if (!shuffle) return play(st, i + d);
    if (d < 0) return play(st, hist.length ? hist.pop() : i - 1);
    if (!bag.length) { bag = list.map((_, n) => n).filter(n => n !== i); for (let n = bag.length - 1; n > 0; n--) { const j = Math.floor(Math.random() * (n + 1)); [bag[n], bag[j]] = [bag[j], bag[n]]; } }
    hist.push(i); if (hist.length > 50) hist.shift();
    play(st, bag.pop());
  }
  function play(k, idx) {
    if (k !== st || !list.length) { bag = []; hist = []; }
    st = k; list = tracks(k); i = (idx + list.length) % list.length;
    if (!audio) {
      audio = new Audio(); audio.volume = 0.5;
      audio.addEventListener('ended', () => advance(1));
      audio.addEventListener('playing', () => { fails = 0; sync(true); });
      audio.addEventListener('pause', () => sync(false));
      audio.addEventListener('error', () => { if (++fails < 3) advance(1); else { sync(false); say("The radio can't tune in right now."); } });
    }
    audio.src = url(list[i]); audio.play().catch(() => {}); show();
  }
  function sync(on) { root.classList.toggle('on', on); btn.setAttribute('aria-pressed', String(on)); btn.setAttribute('aria-label', on ? 'Turn the radio off' : 'Turn the radio on'); }

  btn.addEventListener('click', async () => {
    if (audio && list.length) { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); return; }
    ctl.hidden = false; say('Tuning in…');
    try { await load(); } catch { say("The radio can't tune in right now."); return; }
    play('xmas', Math.floor(Math.random() * data.stations.xmas.tracks.length));
  });
  const sh = $('rshuffle');
  sh.setAttribute('aria-pressed', String(shuffle));
  sh.addEventListener('click', () => { shuffle = !shuffle; bag = []; hist = []; sh.setAttribute('aria-pressed', String(shuffle)); try { localStorage.setItem('xmas:shuffle', shuffle ? 'on' : 'off'); } catch { /* not saved */ } });
  $('rnext').addEventListener('click', () => advance(1));
  $('rprev').addEventListener('click', () => advance(-1));
  $('rstation').addEventListener('click', () => { if (!data) return; const k = ORDER[(ORDER.indexOf(st) + 1) % ORDER.length]; play(k, shuffle ? Math.floor(Math.random() * tracks(k).length) : 0); });
})();
