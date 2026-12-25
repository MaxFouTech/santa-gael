'use strict';
// ---------- Accueil : le salon et ses trois portails ----------
const WORLDS = [
  { name: 'Kart', bg: 'kart_bg', who: 'kart_win', wh: 118, make: () => new Kart() },
  { name: 'Temple', bg: 'temple_bg', who: 'ex_win', wh: 150, make: () => new Temple() },
  { name: 'Héros', bg: 'city_bg', who: 'hero_front', wh: 150, make: () => new HeroGame() },
];
const MUTE = { x: 468, y: 866, w: 60, h: 62 };
class Hub {
  constructor(fresh = -1) { playMusic('hub'); this.t = 0; this.fresh = fresh; this.px = [100, 270, 440]; this.py = 252; }
  unlocked(i) { return i === 0 || save.done[i - 1]; }
  down(x, y) {
    if (inRect(x, y, MUTE)) { toggleMute(); return sfx.tap(); }
    for (let i = 0; i < 3; i++) if (Math.hypot((x - this.px[i]) / 85, (y - this.py) / 115) < 1) {
      if (this.unlocked(i)) { sfx.portal(); go(WORLDS[i].make()); } else sfx.hit();
      return;
    }
    if (save.done[2] && y > 850 && x < MUTE.x) { sfx.tap(); go(new Finale()); }
  }
  key(c) { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(c); if (i >= 0 && this.unlocked(i)) go(WORLDS[i].make()); }
  update(dt) { this.t += dt; }
  draw() {
    ctx.fillStyle = '#14122b'; ctx.fillRect(0, 0, W, H);
    const im = IMG.salon, k = .8; ctx.drawImage(im, W / 2 - im.width * k / 2, H - im.height * k, im.width * k, im.height * k);
    const g = ctx.createLinearGradient(0, 90, 0, 480); g.addColorStop(0, 'rgba(20,18,43,1)'); g.addColorStop(1, 'rgba(15,12,40,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 480);
    funText('LES AVENTURES', W / 2, 62, 46, now); funText('DE GAEL', W / 2, 118, 58, now + 1);
    for (let i = 0; i < 3; i++) {
      const ok = this.unlocked(i), pulse = ok && !save.done[i] ? 1 + Math.sin(now * 5) * .05 : 1;
      drawPortal(this.px[i], this.py, 70 * pulse, 90 * pulse, WORLDS[i].bg, now + i, !ok);
      spr(WORLDS[i].who, this.px[i], this.py + 8, WORLDS[i].wh * pulse, { ay: .5, alpha: ok ? 1 : .45 });
      if (!ok) text('🔒', this.px[i], this.py + 55, 38);
      if (save.done[i]) text('⭐', this.px[i] + 50, this.py - 78, 40);
      text(`${i + 1}. ${WORLDS[i].name}`, this.px[i], this.py + 117, 25, ok ? '#fff' : '#99a');
    }
    const next = save.done.indexOf(false);
    if (next >= 0) {
      panel(16, 866, 440, 62);
      text(next === 0 ? 'Lance la boîte dans le portail !' : `Portail ${next + 1} ouvert : à toi !`, 236, 898, 24, '#ffe14d');
    } else { panel(16, 862, 440, 70, 30, '#e8334a'); text('🎁 Ouvrir le cadeau', 236, 898, 30); }
    panel(MUTE.x, MUTE.y, MUTE.w, MUTE.h, 18); text(save.mute ? '🔇' : '🔊', MUTE.x + MUTE.w / 2, MUTE.y + MUTE.h / 2 + 2, 30);
  }
}

// ---------- Final : le héros lance la boîte vers nous ----------
class Finale {
  constructor() { playMusic(null); this.t = 0; this.conf = []; this.did = false; }
  down() { if (this.t > 5) { sfx.tap(); go(new Hub()); } }
  key() { this.down(); }
  update(dt) {
    this.t += dt;
    if (this.t > 1.2 && !this.did) { this.did = true; sfx.portal(); }
    if (this.t > 3) playMusic('noel');
    if (this.t > 3 && this.conf.length < 90) this.conf.push({ x: rnd(0, W), y: -20, vy: rnd(120, 300), vx: rnd(-40, 40), c: pick(RAINBOW), r: rnd(0, 6) });
    for (const c of this.conf) { c.y += c.vy * dt; c.x += c.vx * dt; c.r += dt * 5; if (c.y > H + 20) { c.y = -20; c.x = rnd(0, W); } }
  }
  draw() {
    const t = this.t;
    cityBg();
    if (t < 3) {
      spr(t < 1.2 ? 'hero_front' : 'hero_throw', W / 2, 520 + Math.sin(now * 2) * 12, 330, { ay: .5 });
      if (t < 1.2) spr('box0', W / 2 + 95, 560 + Math.sin(now * 2) * 12, 70, { ay: .5 });
      else { const p = clamp((t - 1.2) / 1.6, 0, 1), e = p * p * p; spr('box' + (Math.floor(t * 8) % 5), lerp(W / 2 + 95, W / 2, p), lerp(520, 480, p), lerp(70, 2600, e), { ay: .5, rot: p * 9 }); }
    } else {
      const im = IMG.box1, k = H / im.height * 1.6; ctx.drawImage(im, W / 2 - im.width * k / 2, H / 2 - im.height * k / 2, im.width * k, im.height * k);
      for (const c of this.conf) { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.fillStyle = c.c; ctx.fillRect(-6, -4, 12, 8); ctx.restore(); }
      const z = clamp((t - 3) / .5, 0, 1), s = z * (2 - z);
      funText('JOYEUX', W / 2, 330, 74 * s, now); funText('SECRET SANTA', W / 2, 430, 62 * s, now + 1); funText('GAEL', W / 2, 580, 150 * s, now + 2);
      if (t > 5 && now % 1 < .65) text('Touche pour rejouer', W / 2, 860, 28, '#fff');
    }
  }
}
