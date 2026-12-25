'use strict';
// ---------- Jeu 3 : super-héros contre le robot géant ----------
class HeroGame extends Game {
  constructor() {
    super(2, 'SUPER GAEL', ['Glisse le doigt pour voler.', 'Esquive les poings du robot,', 'puis fonce sur son cœur', 'quand il brille !']);
    this.hx = W / 2; this.hy = 720; this.vx = 0; this.lives = 3; this.inv = 0; this.hp = 3; this.rx = W / 2; this.flash = 0;
    this.phase = 'wait'; this.pt = 1.2; this.count = 0; this.fists = []; this.punchT = 0;
  }
  get core() { return { x: this.rx, y: 215 }; }
  step(dt) {
    let tx = this.hx, ty = this.hy;
    if (ptr.down) { tx = ptr.x; ty = ptr.y - 70; }
    const kx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), ky = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
    tx += kx * 60; ty += ky * 60;
    const open = this.phase === 'open', ox = this.hx;
    this.hx = clamp(lerp(this.hx, tx, Math.min(1, dt * 12)), 45, W - 45);
    this.hy = clamp(lerp(this.hy, ty, Math.min(1, dt * 12)), open ? 200 : 430, H - 60);
    this.vx = lerp(this.vx, (this.hx - ox) / dt, Math.min(1, dt * 10));
    this.inv = Math.max(0, this.inv - dt); this.flash = Math.max(0, this.flash - dt); this.punchT = Math.max(0, this.punchT - dt);
    this.rx = W / 2 + Math.sin(now * .8) * 45;
    const speed = 1 + (3 - this.hp) * .28;
    this.pt -= dt;
    if (this.phase === 'wait' && this.pt <= 0) {
      if (this.count >= 4) { this.phase = 'open'; this.pt = 4.5; this.count = 0; sfx.boost(); }
      else {
        this.count++; this.phase = 'attack';
        const xs = [clamp(this.hx + rnd(-30, 30), 70, W - 70)];
        if (this.hp < 3 || this.count > 2) { let x2; do x2 = rnd(70, W - 70); while (Math.abs(x2 - xs[0]) < 170); xs.push(x2); }
        if (this.hp === 1) { let x3, n = 0; do x3 = rnd(70, W - 70); while (n++ < 30 && xs.some(x => Math.abs(x3 - x) < 150)); if (n < 30) xs.push(x3); }
        this.fists = xs.map((x, i) => ({ x, t: -i * .12, tip: -50, sounded: false })); this.warnT = .85 / speed; sfx.warn();
      }
    } else if (this.phase === 'attack') {
      let alive = false;
      for (const f of this.fists) {
        f.t += dt; const a = f.t - this.warnT;                    // a<0 : avertissement
        if (a < 0) { alive = true; continue; }
        const dn = .22, hold = .3, up = .35;
        if (a < dn) f.tip = lerp(-50, H - 30, a / dn);
        else if (a < dn + hold) { f.tip = H - 30; if (!f.sounded) { f.sounded = true; sfx.slam(); shake = 14; } }
        else if (a < dn + hold + up) f.tip = lerp(H - 30, -50, (a - dn - hold) / up);
        else { f.tip = -50; continue; }
        alive = true;
        if (this.inv <= 0 && Math.abs(this.hx - f.x) < 78 && this.hy - 50 < f.tip) {
          this.lives--; this.inv = 1.6; shake = 16; sfx.hit(); this.hx += this.hx < f.x ? -90 : 90;
          if (this.lives <= 0) return this.fail('Le robot a gagné…');
        }
      }
      if (!alive) { this.phase = 'wait'; this.pt = .55 / speed; this.fists = []; }
    } else if (this.phase === 'open') {
      if (Math.hypot(this.hx - this.core.x, this.hy - 60 - this.core.y) < 95) {
        this.hp--; this.flash = .4; this.punchT = .5; shake = 20; sfx.punch(); this.hy = 620; ptr.down = false;
        this.phase = 'wait'; this.pt = 1.1;
        if (this.hp <= 0) this.win();
      } else if (this.pt <= 0) { this.phase = 'wait'; this.pt = .6; }
    }
  }
  wonStep(dt) { if (this.t > 2.4) { save.done[2] = true; persist(); go(new Finale()); } }
  render() {
    cityBg(900);
    const won = this.state === 'won', open = this.phase === 'open' && this.state === 'play';
    const ry = 215 + Math.sin(now * 1.7) * 10 + (won ? this.t * this.t * 260 : 0);
    if (open) { const g = ctx.createRadialGradient(this.rx, ry, 10, this.rx, ry, 150 + Math.sin(now * 12) * 20); g.addColorStop(0, 'rgba(255,200,60,.95)'); g.addColorStop(1, 'rgba(255,120,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 500); }
    spr(won || this.flash > 0 ? 'robot_ko' : 'robot', this.rx + (this.flash > 0 ? rnd(-8, 8) : 0), ry, 360, { ay: .47, rot: won ? this.t * .5 : 0 });
    if (open) {
      const c = this.core; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c.x, c.y, 46 + Math.sin(now * 12) * 8, 0, 7); ctx.stroke();
      text('FONCE SUR LE CŒUR !', W / 2, 440, 34, '#ffe14d'); text('▲', W / 2, 395 - (now * 60 % 20), 40, '#ffe14d');
    }
    for (const f of this.fists) {
      if (f.t < 0) continue;
      if (f.t < this.warnT) {
        ctx.fillStyle = `rgba(255,50,70,${.18 + .18 * Math.sin(now * 25)})`; ctx.fillRect(f.x - 70, 0, 140, H);
        text('!', f.x, 500, 90, '#ff4d6d');
      } else if (f.tip > -40) { ctx.fillStyle = '#4a4f58'; ctx.fillRect(f.x - 48, -10, 96, Math.max(0, f.tip - 200)); spr('fist', f.x, f.tip, 265); }
    }
    if (!won || this.t < 9) {
      const blink = this.inv > 0 && Math.floor(now * 14) % 2;
      if (!blink) {
        if (this.state === 'lose' || this.inv > 1.1) spr('hero_hit', this.hx, this.hy, 150, { ay: .5 });
        else if (won) spr('hero_front', this.hx, this.hy, 170, { ay: .5 });
        else if (this.punchT > 0 || (open && this.hy < 430)) spr('hero_punch', this.hx, this.hy, 165, { ay: .5 });
        else if (Math.abs(this.vx) > 260) spr('hero_bank', this.hx, this.hy, 140, { ay: .5, flip: this.vx < 0 });
        else spr('hero_up', this.hx, this.hy + Math.sin(now * 6) * 4, 160, { ay: .5 });
        if (!won) spr('box0', this.hx + 28, this.hy + 22, 30, { ay: .5, rot: .3 });
      }
    }
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash})`; ctx.fillRect(0, 0, W, H); }
    panel(84, 14, W - 98, 56, 16, 'rgba(20,18,43,.6)');
    hearts(this.lives, 3, 98, 44);
    text('Robot', 262, 43, 22, '#fff', 'left');
    for (let i = 0; i < 3; i++) panel(336 + i * 54, 32, 46, 18, 9, i < this.hp ? '#ff9a3d' : '#2d2a55');
  }
}
