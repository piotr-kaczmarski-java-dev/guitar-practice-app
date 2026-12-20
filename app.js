{
const $ = id => document.getElementById(id);
const KEY = 'gp-log';
let P = null;          // the plan
let day = 1;

/* ---------- storage ---------- */
let LOG = {};
try { LOG = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(LOG)); } catch (e) {} };
const wk = () => (LOG[P.week] = LOG[P.week] || {});

/* ---------- dates ---------- */
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const dayDate = d => { const s = parseDay(P.start); s.setDate(s.getDate() + d - 1); return s; };
const iso = dt => dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
const short = dt => dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const todayISO = () => iso(new Date());

/* ---------- progress ---------- */
// A day counts as logged once any log field has a value (a number or a ticked box).
const logged = d => { const r = wk()[d]; return !!r && (P.log || []).some(f => f.type === 'check' ? r[f.id] : (r[f.id] ?? '') !== ''); };
// The date a day was logged. Older entries have no date: assume the calendar day they used to fall on.
const logDate = d => (wk()[d] || {}).date || iso(dayDate(d));
// The next day unlocks once the previous one is logged, and not before the next calendar day.
let unlocked = 1;
const calcUnlocked = () => {
  let d = 1;
  while (d < P.days && logged(d) && logDate(d) < todayISO()) d++;
  return d;
};

/* ---------- plan helpers ---------- */
const pick = b => {
  if (!b.variants) return b;
  const v = b.variants.find(v => v.days.includes(day)) || b.variants[b.variants.length - 1];
  return { ...b, ...v };
};
const coreBlocks = () => P.core.map(pick);
const extBlocks = () => (P.extension || []).map(pick);
const todaysChords = () => {
  const s = new Set();
  coreBlocks().concat(extBlocks()).forEach(b => (b.chords || []).forEach(c => s.add(c)));
  return s.size ? [...s] : Object.keys(P.chordLibrary || {});
};

/* ---------- audio ---------- */
let actx = null;
const ac = () => {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch (e) {}
  return actx;
};
const beep = (f = 880, d = .08, t) => {
  const a = ac(); if (!a) return;
  t = t || a.currentTime;
  const o = a.createOscillator(), v = a.createGain();
  o.frequency.value = f;
  v.gain.setValueAtTime(.4, t);
  v.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(v).connect(a.destination);
  o.start(t); o.stop(t + d + .02);
};

/* ---------- drawing ---------- */
const drawHeader = () => {
  $('phase').textContent = P.phase || '';
  $('title').textContent = P.title;
  $('sub').textContent = `Started ${iso(parseDay(P.start))} · ${P.subtitle || ''}`;
  document.title = `Guitar practice · week ${P.week}`;
  $('ver').textContent = `Plan for week ${P.week}, starting ${P.start}.`;
};

const drawDays = () => {
  $('days').innerHTML = Array.from({ length: P.days }, (_, i) => i + 1)
    .map(d => {
      const r = wk()[d];
      const when = logged(d) && r.date ? ` · ${short(parseDay(r.date))}` : '';
      const lock = d > unlocked;
      return `<button data-d="${d}" aria-pressed="${d === day}"${lock ? ' disabled title="Log the previous day to unlock this one"' : ''}>${lock ? '🔒 ' : ''}Day ${d}${when}</button>`;
    }).join('');
};

const stepHTML = (b, i, id) => `<li id="${id}${i}"><span class="min">${b.min} min</span><h3>${b.name}</h3>${b.body || ''}</li>`;
const drawSteps = () => {
  const c = coreBlocks(), e = extBlocks();
  $('core').innerHTML = c.map((b, i) => stepHTML(b, i, 'c')).join('');
  $('ext').innerHTML = e.map((b, i) => stepHTML(b, i, 'e')).join('');
  const m = e.reduce((s, b) => s + b.min, 0);
  $('extT').textContent = `+${m} min good day`;
  $('extT').hidden = !e.length;
  document.querySelector('.exth').textContent = `On a good day, add this (${m} min)`;
  document.querySelector('.exth').hidden = !e.length;
};

const chordSVG = name => {
  const ch = P.chordLibrary[name]; if (!ch) return '';
  const f = [...ch.frets], g = [...(ch.fingers || '000000')];
  const nums = f.filter(c => /\d/.test(c)).map(Number).filter(n => n > 0);
  const base = nums.length && Math.max(...nums) > 4 ? Math.min(...nums) : 1;
  const W = 130, H = 150, x0 = 22, dx = 18, y0 = 28, dy = 28;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${name} chord ${ch.frets}">`;
  for (let i = 0; i < 6; i++) s += `<line x1="${x0 + i * dx}" y1="${y0}" x2="${x0 + i * dx}" y2="${y0 + 4 * dy}" stroke="currentColor" stroke-width="1.5"/>`;
  for (let j = 0; j <= 4; j++) s += `<line x1="${x0}" y1="${y0 + j * dy}" x2="${x0 + 5 * dx}" y2="${y0 + j * dy}" stroke="currentColor" stroke-width="${j || base > 1 ? 1.5 : 5}"/>`;
  if (base > 1) s += `<text x="${x0 - 8}" y="${y0 + dy / 2 + 5}" text-anchor="end" font-size="13" fill="currentColor">${base}</text>`;
  f.forEach((c, i) => {
    const x = x0 + i * dx;
    if (c === 'x') s += `<text x="${x}" y="18" text-anchor="middle" font-size="14" fill="currentColor">✕</text>`;
    else if (c === '0') s += `<circle cx="${x}" cy="13" r="5" fill="none" stroke="currentColor" stroke-width="1.5"/>`;
    else {
      const y = y0 + (+c - base + .5) * dy;
      s += `<circle cx="${x}" cy="${y}" r="8" style="fill:var(--acc)"/>`;
      if (g[i] !== '0') s += `<text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--bg)">${g[i]}</text>`;
    }
  });
  return s + '</svg>';
};
const drawChords = () => {
  const list = todaysChords().filter(n => P.chordLibrary && P.chordLibrary[n]);
  $('chordSec').hidden = !list.length;
  $('chords').innerHTML = list.map(n => `<figure>${chordSVG(n)}<figcaption><b>${n}</b>${P.chordLibrary[n].frets}</figcaption></figure>`).join('');
  $('ctips').innerHTML = (P.chordTips || []).map(t => `<li>${t}</li>`).join('');
};

const drawFretboard = () => {
  const fb = P.fretboard;
  $('fbSec').hidden = !fb;
  if (!fb) return;
  $('fbT').textContent = fb.title;
  $('fbX').textContent = fb.text;
  const n = fb.frets + 1;
  $('neck').style.setProperty('--n', n); $('frets').style.setProperty('--n', n);
  $('neck').innerHTML = Array.from({ length: n }, (_, i) => `<div>${fb.marks[i] ? `<span>${fb.marks[i]}</span>` : ''}</div>`).join('');
  $('frets').innerHTML = Array.from({ length: n }, (_, i) => `<div>${i}</div>`).join('');
};

const drawReading = () => { $('read').innerHTML = (P.reading || []).map(r => `<li>${r}</li>`).join(''); };

/* ---------- timer ---------- */
let ext = false, idx = 0, left = 0, running = false, last = 0, tick = null;
const list = () => ext ? coreBlocks().concat(extBlocks()) : coreBlocks();
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const stop = () => { running = false; clearInterval(tick); };
const show = () => {
  const L = list(), b = L[idx], nc = coreBlocks().length;
  if (!b) {
    $('blk').textContent = 'Session done. Nice work!';
    $('time').textContent = '0:00';
    $('tip').textContent = 'Write your numbers in the log below.';
  } else {
    $('blk').textContent = `${idx + 1}/${L.length} · ${b.name}`;
    $('time').textContent = fmt(left);
    $('tip').textContent = b.tip || '';
  }
  $('segs').innerHTML = L.map((x, i) => `<div style="flex:${x.min}"><i style="width:${i < idx ? 100 : i > idx ? 0 : 100 * (1 - left / (x.min * 60))}%"></i></div>`).join('');
  document.querySelectorAll('ol.steps li').forEach(li => li.classList.remove('now'));
  const cur = idx < nc ? $('c' + idx) : $('e' + (idx - nc));
  if (cur) cur.classList.add('now');
  $('go').textContent = running ? 'Pause' : (b ? 'Start' : 'Again');
};
const load = i => { idx = i; const b = list()[idx]; left = b ? b.min * 60 : 0; show(); };
const finish = () => { idx = list().length; left = 0; stop(); show(); };
const loop = () => {
  const t = Date.now(); left -= (t - last) / 1000; last = t;
  if (left <= 0) {
    beep(660, .15);
    const a = actx; if (a) beep(990, .2, a.currentTime + .18);
    if (idx + 1 < list().length) load(idx + 1); else finish();
  }
  show();
};
$('go').onclick = () => {
  ac();
  if (!list()[idx]) load(0);
  running = !running;
  if (running) { last = Date.now(); tick = setInterval(loop, 250); } else clearInterval(tick);
  show();
};
$('next').onclick = () => { if (idx + 1 < list().length) load(idx + 1); else finish(); };
$('reset').onclick = () => { stop(); load(0); };
$('extT').onclick = () => {
  ext = !ext;
  $('extT').setAttribute('aria-pressed', ext);
  if (!ext && idx >= coreBlocks().length) { stop(); load(0); } else show();
};
// keep the screen awake while the timer runs, where supported
let lock = null;
const wake = async () => { try { if (running && 'wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } } catch (e) {} };
$('go').addEventListener('click', wake);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });

/* ---------- metronome ---------- */
let bpm = 60, mOn = false, nextT = 0, mTimer = null;
const flash = () => { $('beat').classList.add('on'); setTimeout(() => $('beat').classList.remove('on'), 90); };
const sched = () => {
  const a = actx;
  while (nextT < a.currentTime + .12) {
    beep(1500, .03, nextT);
    setTimeout(flash, Math.max(0, (nextT - a.currentTime) * 1000));
    nextT += 60 / bpm;
  }
};
$('mGo').onclick = () => {
  const a = ac(); if (!a) return;
  mOn = !mOn;
  $('mGo').textContent = mOn ? 'Metronome off' : 'Metronome on';
  if (mOn) { nextT = a.currentTime + .05; mTimer = setInterval(sched, 25); } else clearInterval(mTimer);
};
const setB = v => { bpm = Math.min(200, Math.max(40, v)); $('bpm').textContent = bpm; };
$('mDn').onclick = () => setB(bpm - 5);
$('mUp').onclick = () => setB(bpm + 5);

/* ---------- log ---------- */
const drawLogFields = () => {
  $('logF').innerHTML = (P.log || []).map(f => f.type === 'check'
    ? `<label class="chk"><input id="f-${f.id}" data-k="${f.id}" type="checkbox">${f.label}</label>`
    : `<label>${f.label}<input id="f-${f.id}" data-k="${f.id}" type="number" inputmode="numeric" min="0" placeholder="0"></label>`).join('');
};
const best = k => Math.max(0, ...Object.values(wk()).map(r => +r[k] || 0));
const drawBars = () => {
  $('bars').innerHTML = (P.log || []).filter(f => f.target).map(f => {
    const v = best(f.id);
    return `<div class="bar"><div class="t"><span>Best ${f.short || f.label}</span><span>${v} / ${f.target} per min</span></div><div class="b"><i style="width:${Math.min(100, v / f.target * 100)}%"></i></div></div>`;
  }).join('');
};
const fillLog = () => {
  const r = wk()[day] || {};
  $('logDay').textContent = `day ${day}`;
  (P.log || []).forEach(f => { const e = $('f-' + f.id); if (f.type === 'check') e.checked = !!r[f.id]; else e.value = r[f.id] ?? ''; });
  drawBars();
};
$('logF').addEventListener('input', ev => {
  const e = ev.target, k = e.dataset.k; if (!k) return;
  const w = wk(); w[day] = w[day] || {};
  w[day][k] = e.type === 'checkbox' ? e.checked : e.value;
  w[day].saved = new Date().toLocaleString();
  if (!w[day].date) w[day].date = todayISO();
  save(); drawBars(); drawDays();
});
const weekText = () => {
  const w = wk();
  const lines = Object.keys(w).map(Number).sort((a, b) => a - b).map(d => {
    const r = w[d];
    return `Day ${d} (${logDate(d)}): ` + (P.log || []).map(f => `${f.short || f.label}: ${f.type === 'check' ? (r[f.id] ? 'yes' : 'no') : (r[f.id] || '-')}`).join(', ');
  });
  return `Week ${P.week} log\n` + (lines.length ? lines.join('\n') : 'Nothing logged yet.');
};
const copy = async (text, el, ok) => {
  try { await navigator.clipboard.writeText(text); el.textContent = ok; }
  catch (e) { el.textContent = text; }
};
$('copy').onclick = () => copy(weekText(), $('copied'), 'Copied. Paste it to your coach at the check-in.');
$('bk').onclick = () => copy(JSON.stringify(LOG), $('rsM'), 'Backup copied. Keep it somewhere safe, like a note or an email to yourself.');
$('rs').onclick = () => {
  try {
    const d = JSON.parse($('rsT').value);
    if (!d || typeof d !== 'object' || Array.isArray(d)) throw 0;
    for (const w in d) LOG[w] = { ...(LOG[w] || {}), ...d[w] };
    save(); unlocked = calcUnlocked(); drawDays(); fillLog(); $('rsT').value = '';
    $('rsM').textContent = 'Restored.';
  } catch (e) { $('rsM').textContent = "That doesn't look like a backup. Paste the whole text you copied."; }
};

/* ---------- day switching ---------- */
const setDay = d => {
  day = d;
  drawDays(); drawSteps(); drawChords(); fillLog();
  if (!running) load(0); else show();
};
$('days').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) setDay(+b.dataset.d); });

/* ---------- boot ---------- */
const start = plan => {
  P = plan;
  day = unlocked = calcUnlocked();
  drawHeader(); drawFretboard(); drawReading(); drawLogFields();
  setDay(day);
};
fetch('plan.json', { cache: 'no-cache' })
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(start)
  .catch(() => { $('phase').textContent = "Couldn't load the plan. Check your connection and reopen the app."; });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
