'use strict';
// ---------- Jeu 2 : temple (course devant la boule) ----------
class Temple extends Game {
  constructor() {
    super(1, 'TEMPLE', ['La boule arrive ! Touche à droite', 'pour SAUTER les pièges,', 'à gauche pour GLISSER sous', 'les serpents de pierre.']);
    this.dist = 0; this.LEN = 21000; this.GY = 838; this.px = 175; this.y = 0; this.vy = 0; this.slide = 0; this.hurt = 0;
    this.gap = 1; this.gapS = 1; this.idols = 0; this.obs = []; this.next = 900; this.dust = [];
  }
  get v() { return 400 + 230 * clamp(this.dist / this.LEN, 0, 1); }
  jump() { if (this.y === 0 && this.slide <= .15) { this.vy = -930; this.slide = 0; sfx.jump(); } }
  duck() { if (this.y === 0 && this.slide <= 0) { this.slide = .7; sfx.slide(); } else if (this.y < 0) this.vy = Math.max(this.vy, 900); }
  press(x) { x < W / 2 ? this.duck() : this.jump(); }
  keyPress(c) { if (c === 'ArrowUp' || c === 'Space') this.jump(); if (c === 'ArrowDown') this.duck(); }
  step(dt) {
    this.dist += this.v * dt;
    this.vy += 2700 * dt; this.y = Math.min(0, this.y + this.vy * dt); if (this.y === 0) this.vy = 0;
    this.slide = Math.max(0, this.slide - dt); this.hurt = Math.max(0, this.hurt - dt);
    this.gap = Math.min(1, this.gap + dt * .035); this.gapS = lerp(this.gapS, this.gap, dt * 4);
    if (this.dist > this.next && this.dist < this.LEN - 900) {
      const type = pick(['spikes', 'stump', 'beam', 'beam', 'spikes']);
      this.obs.push({ x: this.dist + W + 100, type });
      if (Math.random() < .6) this.obs.push({ x: this.dist + W + 100 + rnd(230, 330), type: 'idol', high: Math.random() < .5 });
      this.next = this.dist + rnd(.95, 1.5) * this.v;
    }
    const top = this.GY + this.y - (this.slide > 0 ? 62 : 150), bot = this.GY + this.y;
    for (const o of this.obs) {
      const sx = o.x - this.dist; if (o.done || sx < this.px - 90 || sx > this.px + 90) continue;
      const B = { spikes: [44, this.GY - 62, this.GY], stump: [36, this.GY - 85, this.GY], beam: [80, this.GY - 240, this.GY - 96], idol: [50, this.GY - (o.high ? 250 : 90), this.GY - (o.high ? 170 : 10)] }[o.type];
      if (Math.abs(sx - this.px) > B[0] + 24 || bot < B[1] || top > B[2]) continue;
      o.done = true;
      if (o.type === 'idol') { o.gone = true; this.idols++; this.gap = Math.min(1, this.gap + .05); sfx.coin(); }
      else { this.gap -= .28; this.hurt = .55; shake = 12; sfx.hit(); }
    }
    this.obs = this.obs.filter(o => o.x - this.dist > -300);
    if (Math.random() < dt * 30) this.dust.push({ x: this.bx() + rnd(60, 150), y: this.GY - rnd(0, 30), r: rnd(8, 22), a: .5 });
    for (const d of this.dust) { d.x -= this.v * dt * .4; d.y -= 30 * dt; d.a -= dt * .7; } this.dust = this.dust.filter(d => d.a > 0);
    shake = Math.max(shake, (1 - this.gapS) * 5 + 1);
    if (this.gap <= .02) this.fail('Aplati par la boule !'); else if (this.dist >= this.LEN) this.win();
  }
  bx() { return lerp(-95, this.px - 55, 1 - this.gapS); }
  render() {
    const GY = this.GY;
    tiled('temple_bg', this.dist, 'x', 0, 0, 1440, 960);
    const pe = this.LEN + 330 - this.dist; if (pe < W + 300) drawPortal(pe, GY - 190, 120, 190, 'city_bg', now);
    for (const o of this.obs) {
      const sx = o.x - this.dist; if (o.gone) continue;
      if (o.type === 'spikes') spr('spikes', sx, GY + 8, 92);
      else if (o.type === 'stump') spr('stump', sx, GY + 6, 108);
      else if (o.type === 'beam') { ctx.fillStyle = '#3a2a1c'; ctx.fillRect(sx - 62, 0, 8, GY - 200); ctx.fillRect(sx + 40, 0, 8, GY - 200); spr('beam', sx, GY - 96, 108); }
      else spr('idol', sx, GY - (o.high ? 170 : 10) + Math.sin(now * 5 + o.x) * 6, 80);
    }
    for (const d of this.dust) { ctx.fillStyle = `rgba(190,160,120,${d.a})`; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill(); }
    spr('boulder', this.bx(), GY - 165, 350, { ay: .5, rot: this.dist / 165 });
    const py = GY + this.y + 6;
    if (this.state === 'won') spr(this.t < .5 ? 'ex_throw' : 'ex_win', this.px, py, 190);
    else if (this.state === 'lose') spr('ex_stumble', this.px, py, 175, { rot: .5 });
    else if (this.hurt > 0) spr('ex_stumble', this.px, py, 180);
    else if (this.y < 0) spr('ex_jump', this.px, py + 10, 190);
    else if (this.slide > 0) spr('ex_slide', this.px, py, 105);
    else if (this.gapS < .5 && now % 1.2 < .5) spr('ex_look', this.px, py, 188);
    else { const f = Math.floor(this.dist / 42) % 6; spr('run' + f, this.px, py - (f % 3 === 2 ? 7 : 0), 185); }
    const vg = ctx.createRadialGradient(W / 2, 560, 200, W / 2, 560, 620); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,5,0,.7)'); ctx.fillStyle = vg; ctx.fillRect(-20, -20, W + 40, H + 40);
    if (this.state === 'play') {
      panel(14, 868, 250, 78, 22, 'rgba(20,18,43,.5)'); panel(276, 868, 250, 78, 22, 'rgba(20,18,43,.5)');
      text('⬇ GLISSER', 139, 908, 28); text('⬆ SAUTER', 401, 908, 28);
    }
    panel(84, 14, W - 98, 56, 16, 'rgba(20,18,43,.6)');
    spr('idol', 112, 64, 44); text(this.idols, 136, 43, 28, '#ffe14d', 'left');
    text('Boule', 200, 43, 22, '#fff', 'left'); panel(266, 34, 90, 14, 7, '#2d2a55'); panel(266, 34, 90 * (1 - clamp(this.gapS, 0, 1)) + 1, 14, 7, '#ff6b81');
    panel(376, 34, 120, 14, 7, '#2d2a55'); panel(376, 34, 120 * clamp(this.dist / this.LEN, 0, 1) + 1, 14, 7, '#7fe3ff');
    spr('box0', 376 + 120 * clamp(this.dist / this.LEN, 0, 1), 54, 26);
  }
}
