'use strict';
// ---------- Socle commun : écran, images, entrées, sons, scènes ----------
const W = 540, H = 960;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
let scale = 1;
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const s = Math.min(innerWidth / W, innerHeight / H);
  cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
  cv.width = Math.round(W * s * dpr); cv.height = Math.round(H * s * dpr);
  scale = cv.width / W;
}
addEventListener('resize', resize);

const NAMES = ['salon', 'kart_bg', 'temple_bg', 'city_bg',
  'kart_back', 'kart_right', 'kart_dizzy', 'kart_win', 'look_boost', 'look_fist',
  'tree', 'stand', 'mascot', 'flags', 'sign', 'tirewall', 'pylon', 'balloons', 'arch', 'gift_peak', 'gift_hill', 'gift_tower', 'gift_big', 'cone', 'tires', 'oil', 'boost', 'coin', 'rival',
  'run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'ex_jump', 'ex_slide', 'ex_stumble', 'ex_look', 'ex_throw', 'ex_win',
  'boulder', 'spikes', 'beam', 'stump', 'torch', 'idol',
  'hero_up', 'hero_bank', 'hero_hit', 'hero_punch', 'hero_front', 'hero_throw', 'robot', 'robot_ko', 'fist',
  'box0', 'box1', 'box2', 'box3', 'box4', 'box_open'];
const IMG = {};
let loaded = 0;

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

// Dessine un sprite de hauteur h, ancré (ax, ay) dans l'image.
function spr(name, x, y, h, o = {}) {
  const im = IMG[name]; if (!im) return;
  const w = h * im.width / im.height;
  ctx.save(); ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  if (o.flip) ctx.scale(-1, 1);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  ctx.drawImage(im, -w * (o.ax ?? .5), -h * (o.ay ?? 1), w, h);
  ctx.restore();
}
// Fond répété en miroir (pas de couture visible). axis 'x' ou 'y'.
function tiled(name, off, axis, x0, y0, w, h) {
  const im = IMG[name], size = axis === 'x' ? w : h;
  let i = Math.floor(off / size), p = -(off - i * size);
  for (; p < (axis === 'x' ? W : H); p += size, i++) {
    ctx.save();
    if (axis === 'x') { ctx.translate(x0 + p + (i & 1 ? w : 0), y0); if (i & 1) ctx.scale(-1, 1); }
    else { ctx.translate(x0, y0 + p + (i & 1 ? h : 0)); if (i & 1) ctx.scale(1, -1); }
    ctx.drawImage(im, 0, 0, w + 1, h + 1); ctx.restore();
  }
}
// Ville fixe + traits de vitesse qui défilent vers le bas.
function cityBg(v = 0) {
  const im = IMG.city_bg, k = H / im.height; ctx.drawImage(im, W / 2 - im.width * k / 2, 0, im.width * k, H);
  if (!v) return;
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let i = 0; i < 14; i++) { const x = (i * 97 + 30) % W, y = (now * v * (.7 + (i % 5) * .12) + i * 173) % (H + 200) - 100; ctx.moveTo(x, y); ctx.lineTo(x, y + 70); }
  ctx.stroke();
}
const FONT = '"Arial Rounded MT Bold","Trebuchet MS","Helvetica Neue",Arial,sans-serif';
function text(s, x, y, size, color = '#fff', align = 'center', outline = '#1b1740') {
  ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(4, size / 5); ctx.strokeStyle = outline;
  ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
}
const RAINBOW = ['#f0425a', '#f7c21c', '#44c552', '#3696ee'];
function funText(s, x, y, size, t = 0) {
  ctx.font = `900 ${size}px ${FONT}`;
  let cx = x - ctx.measureText(s).width / 2, k = 0;
  for (const ch of s) {
    const w = ctx.measureText(ch).width;
    if (ch !== ' ') text(ch, cx + w / 2, y + Math.sin(t * 3 + k * .7) * size * .06, size, RAINBOW[k++ % 4]);
    ctx.font = `900 ${size}px ${FONT}`; cx += w;
  }
}
function panel(x, y, w, h, r = 24, fill = 'rgba(20,18,43,.82)') {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
}
function drawPortal(x, y, rx, ry, bg, t, dim) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.clip();
  const im = IMG[bg], k = Math.max(2 * rx / im.width, 2 * ry / im.height) * 1.25;
  ctx.drawImage(im, x - im.width * k / 2 + Math.sin(t) * rx * .15, y - im.height * k / 2, im.width * k, im.height * k);
  if (dim) { ctx.fillStyle = 'rgba(15,12,40,.72)'; ctx.fillRect(x - rx, y - ry, 2 * rx, 2 * ry); }
  ctx.restore();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    for (let a = 0; a <= 6.3; a += .15) {
      const wob = 1 + Math.sin(a * 5 + t * 4 + i * 2) * .035;
      ctx.lineTo(x + Math.cos(a) * rx * wob, y + Math.sin(a) * ry * wob);
    }
    ctx.closePath();
    ctx.strokeStyle = dim ? ['#556', '#778', '#99a'][i] : ['rgba(60,200,255,.45)', '#7fe3ff', '#fff'][i];
    ctx.lineWidth = [14, 7, 2.5][i]; ctx.stroke();
  }
}
function hearts(n, max, x, y) {
  for (let i = 0; i < max; i++) text('♥', x + i * 34, y, 34, i < n ? '#ff4d6d' : 'rgba(255,255,255,.25)', 'left');
}

// ---------- Sons (synthétisés, aucun fichier) ----------
let AC = null;
function audioOn() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (AC) startMusic(); } if (AC && AC.state === 'suspended') AC.resume(); }
function tone(f, d, type = 'square', v = .12, f2, delay = 0) {
  if (!AC) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02);
}
function noise(d, v = .2, lp = 1200) {
  if (!AC) return; const n = AC.sampleRate * d, b = AC.createBuffer(1, n, AC.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = lp; g.gain.value = v; s.buffer = b; s.connect(f).connect(g).connect(AC.destination); s.start();
}
const sfx = {
  tap() { tone(660, .06, 'triangle', .15); },
  coin() { tone(988, .07, 'square', .08); tone(1319, .14, 'square', .08, null, .07); },
  jump() { tone(280, .16, 'square', .08, 620); },
  slide() { noise(.25, .12, 3000); },
  hit() { noise(.3, .3, 900); tone(140, .3, 'sawtooth', .15, 45); },
  boost() { tone(220, .45, 'sawtooth', .08, 990); },
  warn() { tone(520, .09, 'square', .07); },
  slam() { noise(.35, .35, 500); tone(70, .35, 'sine', .3, 35); },
  punch() { noise(.2, .3, 2500); tone(200, .25, 'square', .15, 900); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .22, 'triangle', .16, null, i * .11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, .25, 'triangle', .15, null, i * .16)); },
  portal() { tone(200, .9, 'sine', .15, 1400); tone(300, .9, 'triangle', .08, 2100); },
};

// ---------- Progression ----------
const save = { done: [false, false, false], mute: false };
try { Object.assign(save, JSON.parse(localStorage.getItem('gael-jeux') || '{}')); } catch (e) {}
function persist() { try { localStorage.setItem('gael-jeux', JSON.stringify(save)); } catch (e) {} }

// ---------- Musique : petites boucles synthétisées ----------
// Chaque piste est une suite de notes « Nom/durée » en croches ; « - » est un silence.
// Batterie : k = grosse caisse, s = caisse claire, h = charleston.
const SONGS = {
  hub: { bpm: 96, tracks: [
    ['triangle', .09, 'E5/2 G5/2 C6/4 D5/2 F5/2 B5/4 C5/2 E5/2 A5/4 G5/2 F5/2 D5/4'],
    ['sine', .12, 'C3/8 G2/8 A2/8 G2/8']] },
  kart: { bpm: 152, tracks: [
    ['square', .045, 'E5 G5 C6 G5 E5 G5 C6/2 D5 F5 A5 F5 D5 F5 A5/2 E5 G5 C6 G5 E6/2 D6 C6 B5 G5 D5 G5 B5/2 -/2 A5 C6 E6 C6 A5 C6 E6/2 G5 B5 D6 B5 G5 B5 D6/2 F5 A5 C6 A5 G5 B5 D6 B5 C6/2 G5/2 C6/2 -/2'],
    ['triangle', .13, 'C3/2 C3/2 G2/2 C3/2 D3/2 D3/2 A2/2 D3/2 C3/2 C3/2 G2/2 C3/2 G2/2 G2/2 D3/2 G2/2 A2/2 A2/2 E3/2 A2/2 G2/2 G2/2 D3/2 G2/2 F2/2 F2/2 G2/2 G2/2 C3/2 G2/2 C3/2 -/2'],
    ['drum', .5, 'k h s h k k s h '.repeat(8)]] },
  temple: { bpm: 116, tracks: [
    ['triangle', .11, 'A4/2 C5/2 E5/2 D5 C5 B4/2 A4/2 G#4/2 -/2 A4/2 C5/2 E5/2 F5 E5 D5/2 B4/2 C5/2 -/2 E5/2 F5/2 E5/2 D5 C5 D5/2 E5/2 D5/2 C5 B4 C5/2 A4/2 B4/2 G#4/2 A4/4 -/4'],
    ['sawtooth', .05, 'A2 A2 - A2 A2 - A2 - E2 E2 - E2 E2 - E2 - A2 A2 - A2 A2 - A2 - D3 D3 - D3 E3 - E3 - C3 C3 - C3 C3 - C3 - G2 G2 - G2 G2 - G2 - A2 A2 - A2 E2 - E2 - A2 A2 - A2 A2 - - -'],
    ['drum', .45, 'k - h - k h s - '.repeat(8)]] },
  hero: { bpm: 140, tracks: [
    ['square', .045, 'D5/3 D5 F5/2 A5/2 G5/3 F5 E5/2 C5/2 D5/3 D5 F5/2 A5/2 C6/3 Bb5 A5/4 Bb5/3 Bb5 A5/2 G5/2 A5/3 G5 F5/2 E5/2 F5/2 G5/2 A5/2 C#5/2 D5/4 -/4'],
    ['triangle', .14, 'D2 D2 D2 D2 D2 D2 D2 D2 C2 C2 C2 C2 C2 C2 C2 C2 D2 D2 D2 D2 D2 D2 D2 D2 F2 F2 F2 F2 F2 F2 F2 F2 Bb1 Bb1 Bb1 Bb1 Bb1 Bb1 Bb1 Bb1 A1 A1 A1 A1 A1 A1 A1 A1 Bb1 Bb1 Bb1 Bb1 A1 A1 A1 A1 D2 D2 D2 D2 D2/2 -/2'],
    ['drum', .5, 'k h s h k h s s '.repeat(8)]] },
  noel: { bpm: 176, tracks: [   // « We Wish You a Merry Christmas » (traditionnel)
    ['square', .05, 'D5/2 G5/2 G5 A5 G5 F#5 E5/2 E5/2 E5/2 A5/2 A5 B5 A5 G5 F#5/2 D5/2 D5/2 B5/2 B5 C6 B5 A5 G5/2 E5/2 D5 D5 E5/2 A5/2 F#5/2 G5/4'],
    ['triangle', .13, '-/2 G2/2 D3/2 D3/2 C3/2 G3/2 G3/2 A2/2 E3/2 E3/2 D3/2 A3/2 A3/2 B2/2 F#3/2 F#3/2 E3/2 B3/2 B3/2 C3/2 D3/2 D3/2 G2/4'],
    ['drum', .4, '-/2 ' + 'k - h - h - '.repeat(7) + 'k - h -']] },
};
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteFreq(n) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n); if (!m) return 0;
  return 440 * Math.pow(2, (SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12 - 9) / 12);
}
for (const s of Object.values(SONGS)) {      // pré-calcul : liste d'événements triés
  s.ev = []; s.len = 0;
  for (const [type, vol, str] of s.tracks) {
    let t = 0;
    for (const tok of str.trim().split(/\s+/)) { const [n, d] = tok.split('/'), dur = +d || 1; if (n !== '-') s.ev.push({ t, dur, n, type, vol }); t += dur; }
    s.len = Math.max(s.len, t);
  }
  s.ev.sort((a, b) => a.t - b.t);
}
const music = { want: null, name: null, timer: 0, out: null };
function playMusic(name) { music.want = name; startMusic(); }
function startMusic() {
  const name = save.mute ? null : music.want;
  if (!AC || name === music.name) return;
  clearInterval(music.timer); if (music.out) { const o = music.out; o.gain.setTargetAtTime(0, AC.currentTime, .05); setTimeout(() => o.disconnect(), 400); }
  music.name = name; music.out = null; if (!name) return;
  const s = SONGS[name], step = 30 / s.bpm, out = music.out = AC.createGain(); out.connect(AC.destination);
  let start = AC.currentTime + .08, i = 0;
  const tick = () => {
    while (start + s.ev[i].t * step < AC.currentTime + .3) {
      const e = s.ev[i], t = start + e.t * step, g = AC.createGain(); g.connect(out);
      if (e.type === 'drum') {
        if (e.n === 'k') { const o = AC.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .12); g.gain.setValueAtTime(e.vol * .5, t); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g); o.start(t); o.stop(t + .16); }
        else { const d = e.n === 's' ? .12 : .04, n = AC.createBufferSource(), f = AC.createBiquadFilter(); n.buffer = noiseBuf(); f.type = 'highpass'; f.frequency.value = e.n === 's' ? 1500 : 6000; g.gain.setValueAtTime(e.vol * (e.n === 's' ? .25 : .12), t); g.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(f).connect(g); n.start(t); n.stop(t + d + .02); }
      } else {
        const o = AC.createOscillator(), d = e.dur * step; o.type = e.type; o.frequency.value = noteFreq(e.n);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(e.vol, t + .012); g.gain.setValueAtTime(e.vol, t + d * .6); g.gain.linearRampToValueAtTime(0, t + d * .95);
        o.connect(g); o.start(t); o.stop(t + d);
      }
      if (++i >= s.ev.length) { i = 0; start += s.len * step; }
    }
  };
  tick(); music.timer = setInterval(tick, 80);
}
let _nb = null;
function noiseBuf() { if (!_nb) { _nb = AC.createBuffer(1, AC.sampleRate * .2, AC.sampleRate); const c = _nb.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; } return _nb; }
function toggleMute() { save.mute = !save.mute; persist(); startMusic(); }

// ---------- Entrées ----------
const ptr = { x: W / 2, y: H / 2, down: false };
const keys = {};
function toLocal(e) { const r = cv.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width * W; ptr.y = (e.clientY - r.top) / r.height * H; }
cv.addEventListener('pointerdown', e => { e.preventDefault(); audioOn(); toLocal(e); ptr.down = true; scene.down && scene.down(ptr.x, ptr.y); });
cv.addEventListener('pointermove', e => { toLocal(e); });
addEventListener('pointerup', () => { ptr.down = false; });
addEventListener('pointercancel', () => { ptr.down = false; });
addEventListener('keydown', e => { if (e.repeat) return; audioOn(); keys[e.code] = true; if (/Arrow|Space/.test(e.code)) e.preventDefault(); scene.key && scene.key(e.code); });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('contextmenu', e => e.preventDefault());

// ---------- Scènes ----------
let scene = { update() {}, draw() {} }, now = 0, shake = 0;
function go(s) { scene = s; }
const HOME = { x: 14, y: 14, w: 56, h: 56 };
const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
function homeButton() { panel(HOME.x, HOME.y, HOME.w, HOME.h, 16, 'rgba(20,18,43,.6)'); text('⌂', HOME.x + 28, HOME.y + 30, 36); }

// Base des trois jeux : écrans d'intro / perdu partagés.
class Game {
  constructor(idx, title, lines) { playMusic(['kart', 'temple', 'hero'][idx]); this.idx = idx; this.title = title; this.lines = lines; this.state = 'intro'; this.t = 0; this.msg = ''; }
  down(x, y) {
    if (inRect(x, y, HOME)) { sfx.tap(); return go(new Hub()); }
    if (this.state === 'intro') { sfx.tap(); this.state = 'play'; this.t = 0; }
    else if (this.state === 'lose' && this.t > .6) { sfx.tap(); go(new this.constructor()); scene.state = 'play'; }
    else if (this.state === 'play') this.press && this.press(x, y);
  }
  key(c) {
    if (c === 'Escape') return go(new Hub());
    if (this.state !== 'play') { if (c === 'Space' || c === 'Enter') this.down(W / 2, H / 2); }
    else this.keyPress && this.keyPress(c);
  }
  fail(msg) { if (this.state !== 'play') return; this.state = 'lose'; this.t = 0; this.msg = msg; playMusic(null); sfx.lose(); }
  win() { if (this.state !== 'play') return; this.state = 'won'; this.t = 0; playMusic(null); sfx.win(); }
  update(dt) { this.t += dt; if (this.state === 'play') this.step(dt); else if (this.state === 'won') this.wonStep(dt); else this.idle && this.idle(dt); }
  wonStep(dt) { if (this.t > 1.6) { save.done[this.idx] = true; persist(); go(this.idx === 2 ? new Finale() : new Throw(this.idx)); } }
  draw() {
    ctx.save();
    if (shake > 0) ctx.translate(rnd(-shake, shake), rnd(-shake, shake));
    this.render(); ctx.restore();
    homeButton();
    if (this.state === 'intro') {
      ctx.fillStyle = 'rgba(10,8,30,.55)'; ctx.fillRect(0, 0, W, H);
      panel(40, 250, W - 80, 400);
      funText(this.title, W / 2, 315, 50, now);
      this.lines.forEach((l, i) => text(l, W / 2, 400 + i * 46, 26, '#fff'));
      if (now % 1 < .65) text('Touche pour jouer !', W / 2, 590, 32, '#ffe14d');
    } else if (this.state === 'lose') {
      ctx.fillStyle = 'rgba(10,8,30,.6)'; ctx.fillRect(0, 0, W, H);
      panel(40, 330, W - 80, 260);
      text(this.msg, W / 2, 400, 40, '#ff6b81');
      text('La boîte t\'attend…', W / 2, 460, 26);
      if (now % 1 < .65) text('Touche pour réessayer', W / 2, 535, 30, '#ffe14d');
    } else if (this.state === 'won') funText('BRAVO !', W / 2, 300, 80, now);
  }
}

// Transition : la boîte file dans le portail vers le monde suivant.
class Throw {
  constructor(idx) { this.idx = idx; this.t = 0; sfx.portal(); }
  update(dt) { this.t += dt; if (this.t > 2.6) go(new Hub(this.idx + 1)); }
  draw() {
    const from = ['kart_bg', 'temple_bg'][this.idx], to = ['temple_bg', 'city_bg'][this.idx], im = IMG[from];
    const k = H / im.height; ctx.drawImage(im, W / 2 - im.width * k / 2, 0, im.width * k, H);
    ctx.fillStyle = 'rgba(10,8,30,.45)'; ctx.fillRect(0, 0, W, H);
    const open = clamp(this.t / .5, 0, 1);
    drawPortal(W / 2, 400, 170 * open, 240 * open, to, now);
    const p = clamp((this.t - .4) / 1.5, 0, 1), e = p * p;
    if (p < 1) spr('box' + (Math.floor(this.t * 9) % 5), lerp(W / 2 - 120, W / 2, e), lerp(900, 400, e), lerp(170, 10, e), { ay: .5, rot: this.t * 5 });
    else { ctx.fillStyle = `rgba(255,255,255,${clamp(1 - (this.t - 1.9) / .5, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
    funText('BRAVO !', W / 2, 110, 70, now);
    text(['Direction le temple !', 'Direction la ville !'][this.idx], W / 2, 760, 32, '#ffe14d');
  }
}

function boot() {
  resize();
  for (const n of NAMES) { const im = new Image(); im.onload = im.onerror = () => { loaded++; }; im.src = `assets/${n}.webp`; IMG[n] = im; }
  let last = performance.now(), started = false;
  (function frame(ts) {
    const dt = Math.min(.05, (ts - last) / 1000); last = ts; now += dt; shake = Math.max(0, shake - dt * 40);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (!started) {
      ctx.fillStyle = '#14122b'; ctx.fillRect(0, 0, W, H);
      text('Chargement…', W / 2, H / 2 - 30, 30);
      panel(120, H / 2 + 10, 300, 18, 9, '#2d2a55'); panel(120, H / 2 + 10, 300 * loaded / NAMES.length + 1, 18, 9, '#7fe3ff');
      if (loaded >= NAMES.length) { started = true; go(new Hub()); }
    } else { scene.update(dt); scene.draw(); }
    requestAnimationFrame(frame);
  })(last);
}
