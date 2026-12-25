'use strict';
// ---------- Jeu 1 : kart (route en fausse 3D) ----------
class Kart extends Game {
  constructor() {
    super(0, 'KART', ['Glisse le doigt à gauche ou à droite', 'pour piloter. Évite les obstacles,', 'roule sur les flèches jaunes,', 'et rejoins le portail à temps !']);
    this.pos = 0; this.speed = 0; this.x = 0; this.steer = 0; this.spin = 0; this.boostT = 0;
    this.time = 60; this.coins = 0; this.LEN = 38000; this.bgx = 0; this.objs = [];
    for (let z = 2500; z < this.LEN - 1200; z += rnd(480, 760)) {
      const r = Math.random(), x = rnd(-.8, .8);
      if (r < .25) this.objs.push({ z, x, type: 'cone', h: 130 });
      else if (r < .42) this.objs.push({ z, x, type: 'tires', h: 160 });
      else if (r < .55) this.objs.push({ z, x, type: 'oil', h: 85, flat: 1 });
      else if (r < .68) this.objs.push({ z, x, type: 'rival', h: 200, v: 430 });
      else if (r < .82) this.objs.push({ z, x, type: 'boost', h: 105, flat: 1 });
      else for (let i = 0; i < 4; i++) this.objs.push({ z: z + i * 110, x, type: 'coin', h: 105 });
    }
    // Décor de bord de piste (sans collision) et arches de départ / d'arrivée.
    const DECO = [['tree', 430], ['tree', 380], ['stand', 500], ['mascot', 520], ['flags', 440], ['sign', 380], ['pylon', 500], ['balloons', 400]];
    for (let z = 300; z < this.LEN + 1500; z += rnd(110, 190)) for (const side of [-1, 1]) {
      if (Math.random() < .12) continue;
      if (Math.random() < .22) this.objs.push({ z, x: side * 1.32, type: 'tirewall', h: 120, deco: 1 });
      else { const d = pick(DECO); this.objs.push({ z, x: side * rnd(1.6, 3.4), type: d[0], h: d[1], deco: 1, flip: side < 0 }); }
    }
    this.objs.push({ z: 700, x: 0, type: 'arch', h: 620, deco: 1 }, { z: this.LEN, x: 0, type: 'arch', h: 620, deco: 1 });
    this.mood = ''; this.moodT = 0;
  }
  curve(p) { return (Math.sin(p / 2600) + Math.sin(p / 1100) * .5) * Math.min(1, p / 3000); }
  step(dt) {
    let s = 0;
    if (ptr.down) s = clamp((ptr.x - W / 2) / 130, -1, 1);
    if (keys.ArrowLeft) s = -1; if (keys.ArrowRight) s = 1;
    this.steer = lerp(this.steer, s, Math.min(1, dt * 10));
    const max = this.boostT > 0 ? 1350 : Math.abs(this.x) > 1.08 ? 380 : 900;
    this.speed += (max - this.speed) * dt * (this.speed > max ? 2.5 : .9);
    this.spin = Math.max(0, this.spin - dt); this.boostT = Math.max(0, this.boostT - dt);
    const k = this.speed / 900, c = this.curve(this.pos);
    if (this.spin <= 0) this.x += this.steer * 1.9 * dt * Math.min(1, k + .3);
    this.x = clamp(this.x - c * .75 * dt * k * k, -1.5, 1.5);
    this.pos += this.speed * dt; this.bgx += c * this.speed * dt * .12;
    for (const o of this.objs) {
      if (o.v) o.z += o.v * dt;
      if (o.deco || o.gone || Math.abs(o.z - this.pos) > 55 || Math.abs(o.x - this.x) > (o.flat ? .4 : .32)) continue;
      o.gone = true;
      if (o.type === 'coin') { this.coins++; sfx.coin(); this.mood = 'look_fist'; this.moodT = .5; }
      else if (o.type === 'boost') { this.boostT = 2; sfx.boost(); }
      else if (this.spin <= 0) { this.spin = o.type === 'oil' ? .8 : 1.1; this.speed *= o.type === 'oil' ? .6 : .3; this.boostT = 0; shake = 10; sfx.hit(); }
    }
    this.moodT -= dt;
    if (this.moodT <= 0 && this.objs.some(o => !o.deco && !o.gone && !o.flat && o.type !== 'coin' && o.z - this.pos > 60 && o.z - this.pos < 420 && Math.abs(o.x - this.x) < .4)) { this.mood = 'look_scared'; this.moodT = .25; }
    this.time -= dt;
    if (this.pos >= this.LEN) this.win(); else if (this.time <= 0) this.fail('Temps écoulé !');
  }
  wonStep(dt) { this.speed *= .96; this.pos += this.speed * dt; super.wonStep(dt); }
  render() {
    const HY = 340, PY = H - 90, D0 = 120, C = (PY - HY) * D0, RW = 330;
    const c = this.curve(this.pos);
    const g = ctx.createLinearGradient(0, 0, 0, HY); g.addColorStop(0, '#3d8fe8'); g.addColorStop(1, '#bfe6ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, HY + 2);
    tiled('kart_bg', this.bgx + 5000, 'x', 0, HY - 372, 1109, 390);
    const cx = (y, d) => W / 2 - this.x * RW * (y - HY) / (PY - HY) + c * Math.pow((d - D0) / 1000, 2) * 55;
    for (let y = HY + 1; y < H; y += 2) {
      const d = C / (y - HY), hw = RW * (y - HY) / (PY - HY), x = cx(y, d), band = Math.floor((this.pos + d) / 170) & 1;
      ctx.fillStyle = band ? '#69c94a' : '#5fbd42'; ctx.fillRect(0, y, W, 2);
      ctx.fillStyle = band ? '#f0425a' : '#fff'; ctx.fillRect(x - hw * 1.13, y, hw * 2.26, 2);
      ctx.fillStyle = band ? '#5a606b' : '#535863'; ctx.fillRect(x - hw, y, hw * 2, 2);
      if (band) { ctx.fillStyle = '#fff'; ctx.fillRect(x - hw * .02, y, hw * .04, 2); }
    }
    const list = this.objs.filter(o => !o.gone && o.z - this.pos > -100 && o.z - this.pos < 6500).sort((a, b) => b.z - a.z);
    const proj = (z, lane) => { const d = z - this.pos + D0; if (d < 25) return null; const y = HY + C / d; return { y, s: (y - HY) / (PY - HY), x: cx(y, d) + lane * RW * (y - HY) / (PY - HY) }; };
    const end = proj(this.LEN + 300, 0);
    if (end && end.s > .012) drawPortal(end.x + this.x * RW * end.s, end.y - 260 * end.s, 200 * end.s, 260 * end.s, 'temple_bg', now);
    for (const o of list) {
      const p = proj(o.z, o.x); if (!p || p.y > H + 500 || p.x < -500 || p.x > W + 500) continue;
      spr(o.type, p.x, p.y - (o.type === 'coin' ? 30 * p.s : 0), o.h * p.s, { alpha: clamp(p.s * 14, 0, 1), ay: o.flat ? .6 : 1, flip: o.flip });
    }
    if (this.boostT > 0) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; for (let i = 0; i < 10; i++) { const a = rnd(0, 7), r = rnd(260, 520); ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r, 600 + Math.sin(a) * r); ctx.lineTo(W / 2 + Math.cos(a) * (r + 90), 600 + Math.sin(a) * (r + 90)); ctx.stroke(); } }
    const bob = Math.sin(now * 40) * this.speed / 900 * 1.5, ky = H - 55 + bob;
    const KH = 300;
    if (this.state === 'won') spr('kart_win', W / 2, ky, KH + 20);
    else if (this.spin > 0) spr('kart_dizzy', W / 2, ky, KH + 20, { rot: Math.sin(this.spin * 14) * .25, ay: .9 });
    else if (Math.abs(this.steer) > .3) spr('look_turn', W / 2, ky, KH - 20, { flip: this.steer < 0 });
    else if (this.boostT > 0) spr('look_boost', W / 2, ky + 20, KH + 30);
    else if (this.moodT > 0) spr(this.mood, W / 2, ky, this.mood === 'look_fist' ? KH + 40 : KH);
    else spr(now % 5 < 1.4 ? 'look_back' : 'look_side', W / 2, ky, KH);
    // HUD
    panel(84, 14, W - 98, 56, 16, 'rgba(20,18,43,.6)');
    text('⏱ ' + Math.ceil(Math.max(0, this.time)), 100, 43, 28, this.time < 10 ? '#ff6b81' : '#fff', 'left');
    spr('coin', 232, 60, 34); text(this.coins, 256, 43, 28, '#ffe14d', 'left');
    panel(320, 34, 170, 14, 7, '#2d2a55'); panel(320, 34, 170 * clamp(this.pos / this.LEN, 0, 1) + 1, 14, 7, '#7fe3ff');
    spr('box0', 320 + 170 * clamp(this.pos / this.LEN, 0, 1), 54, 26);
  }
}
