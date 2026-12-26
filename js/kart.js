'use strict';
// ---------- Jeu 1 : kart (route en fausse 3D) ----------
class Kart extends Game {
  constructor() {
    super(0, 'KART', ['Glisse le doigt à gauche ou à droite', 'pour piloter. Évite les obstacles :', '5 chocs et le kart tombe en panne.', 'Rejoins le portail à temps !']);
    this.pos = 0; this.speed = 0; this.x = 0; this.steer = 0; this.spin = 0; this.boostT = 0;
    this.time = 60; this.coins = 0; this.LEN = 38000; this.bgx = 0; this.objs = [];
    for (let z = 2500; z < this.LEN - 1200; z += rnd(800, 1250)) {
      const r = Math.random(), x = rnd(-.85, .85);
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
      if (Math.random() < .22) this.objs.push({ z, x: side * 1.28, type: 'tirewall', h: 120, deco: 1 });
      else { const d = pick(DECO); this.objs.push({ z, x: side * rnd(1.5, 2.7), type: d[0], h: d[1], deco: 1, flip: side < 0 }); }
    }
    // Montagnes de cadeaux : un rang proche, un rang lointain plus haut.
    for (let z = 500; z < this.LEN + 2500; z += rnd(380, 620)) for (const side of [-1, 1]) {
      const near = pick([['gift_tower', 520], ['gift_big', 440], ['gift_hill', 420]]);
      this.objs.push({ z: z + rnd(-120, 120), x: side * rnd(3.0, 4.2), type: near[0], h: near[1], deco: 1, flip: Math.random() < .5 });
      this.objs.push({ z: z + rnd(-150, 150), x: side * rnd(5.2, 8), type: pick(['gift_peak', 'gift_peak', 'gift_hill']), h: rnd(1100, 1700), deco: 1, flip: Math.random() < .5 });
    }
    this.objs.push({ z: 700, x: 0, type: 'arch', h: 760, deco: 1 }, { z: this.LEN, x: 0, type: 'arch', h: 760, deco: 1 });
    this.moodT = 0; this.hp = 5;
  }
  curve(p) { return (Math.sin(p / 2600) + Math.sin(p / 1100) * .5) * Math.min(1, p / 3000); }
  step(dt) {
    let s = 0;
    if (ptr.down) s = clamp((ptr.x - W / 2) / 130, -1, 1);
    if (keys.ArrowLeft) s = -1; if (keys.ArrowRight) s = 1;
    this.steer = lerp(this.steer, s, Math.min(1, dt * 10));
    const max = this.boostT > 0 ? 1350 : Math.abs(this.x) > 1.12 ? 380 : 900;
    this.speed += (max - this.speed) * dt * (this.speed > max ? 2.5 : .9);
    this.spin = Math.max(0, this.spin - dt); this.boostT = Math.max(0, this.boostT - dt);
    const k = this.speed / 900, c = this.curve(this.pos);
    if (this.spin <= 0) this.x += this.steer * 1.9 * dt * Math.min(1, k + .3);
    this.x = clamp(this.x - c * .75 * dt * k * k, -1.5, 1.5);
    this.pos += this.speed * dt; this.bgx += c * this.speed * dt * .12;
    for (const o of this.objs) {
      if (o.v) o.z += o.v * dt;
      if (o.deco || o.gone || Math.abs(o.z - this.pos) > 55 || Math.abs(o.x - this.x) > (o.flat ? .33 : .26)) continue;
      o.gone = true;
      if (o.type === 'coin') { this.coins++; sfx.coin(); this.moodT = .6; }
      else if (o.type === 'boost') { this.boostT = 2; sfx.boost(); }
      else if (this.spin <= 0) { this.spin = o.type === 'oil' ? .8 : 1.1; this.speed *= o.type === 'oil' ? .6 : .3; this.boostT = 0; shake = 10; sfx.hit(); if (o.type !== 'oil' && --this.hp <= 0) return this.fail('Kart en panne !'); }
    }
    this.moodT -= dt;
    this.time -= dt;
    if (this.pos >= this.LEN) this.win(); else if (this.time <= 0) this.fail('Temps écoulé !');
  }
  wonStep(dt) { this.speed *= .96; this.pos += this.speed * dt; super.wonStep(dt); }
  render() {
    const HY = 340, PY = H - 90, D0 = 120, C = (PY - HY) * D0, RW = 430;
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
      const p = proj(o.z, o.x); if (!p || p.y > H + 500 || p.x < -900 || p.x > W + 900) continue;
      spr(o.type, p.x, p.y - (o.type === 'coin' ? 30 * p.s : 0), o.h * p.s, { alpha: clamp(p.s * 14, 0, 1), ay: o.flat ? .6 : 1, flip: o.flip });
    }
    if (this.boostT > 0) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; for (let i = 0; i < 10; i++) { const a = rnd(0, 7), r = rnd(260, 520); ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r, 600 + Math.sin(a) * r); ctx.lineTo(W / 2 + Math.cos(a) * (r + 90), 600 + Math.sin(a) * (r + 90)); ctx.stroke(); } }
    const bob = Math.sin(now * 40) * this.speed / 900 * 1.5, ky = H - 55 + bob;
    const KH = 300;
    if (this.state === 'won') spr('kart_win', W / 2, ky, KH + 20);
    else if (this.spin > 0) spr('kart_dizzy', W / 2, ky, KH + 20, { rot: Math.sin(this.spin * 14) * .25, ay: .9 });
    else if (this.boostT > 0) spr('look_boost', W / 2, ky + 20, KH + 30);
    else if (this.moodT > 0) spr('look_fist', W / 2, ky, KH + 40);
    else if (Math.abs(this.steer) > .3) spr('kart_right', W / 2, ky, KH - 30, { flip: this.steer < 0 });
    else spr('kart_back', W / 2, ky, KH - 10);
    // HUD
    panel(84, 14, W - 98, 56, 16, 'rgba(20,18,43,.6)');
    text('⏱ ' + Math.ceil(Math.max(0, this.time)), 100, 43, 28, this.time < 10 ? '#ff6b81' : '#fff', 'left');
    spr('coin', 232, 60, 34); text(this.coins, 256, 43, 28, '#ffe14d', 'left');
    panel(320, 34, 170, 14, 7, '#2d2a55'); panel(320, 34, 170 * clamp(this.pos / this.LEN, 0, 1) + 1, 14, 7, '#7fe3ff');
    panel(84, 76, 222, 36, 14, 'rgba(20,18,43,.6)'); text('♥', 104, 95, 26, '#ff4d6d');
    for (let i = 0; i < 5; i++) panel(124 + i * 35, 86, 30, 16, 6, i < this.hp ? (this.hp <= 2 ? '#ff4d6d' : '#44c552') : '#2d2a55');
    spr('box0', 320 + 170 * clamp(this.pos / this.LEN, 0, 1), 54, 26);
  }
}
