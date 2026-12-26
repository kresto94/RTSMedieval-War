// Odtwarzanie bitwy z zapisu faz. Tylko pokazuje wynik symulacji, niczego nie rozstrzyga.
import { bt, men, UNITS, type Result, type Side, type UT } from './battle.ts';
import { load, pic, tint } from './art.ts';
import { canvas } from './paint.ts';
import type { Cult } from './scenes.ts';
import { LOOKS, ready, sprite, SPR, FOOT } from './soldiers.ts';
import { rng } from './rng.ts';
import type { Terrain } from './world.ts';
interface Fig { s: number; t: UT; sec: number; w: number; x: number; y: number; ox: number; oy: number; hx: number; hy: number; dead: number; flee: boolean; ph: number; kind: string; look: number; k: number }
interface Shot { x0: number; y0: number; x1: number; y1: number; t: number; d: number }
export const PHASE = { start: 'Wojska stają w szyku', fire: 'Ostrzał', charge: 'Szarża', melee: 'Zwarcie', rout: 'Pościg' };
const W = 1000, H = 560;
export class BattleView {
  figs: Fig[] = []; shots: Shot[] = []; i = -1; clock = 0; done = false; speed = 1; raf = 0; last = 0; bg!: HTMLCanvasElement; cv: HTMLCanvasElement; per = 25; vis = 1000; lanes: number;
  r: Result; sides: [Side, Side]; cols: [string, string]; ter: Terrain; assault: boolean; cult: Cult; onPhase: (i: number, last: boolean) => void;
  constructor(cv: HTMLCanvasElement, r: Result, sides: [Side, Side], cols: [string, string], ter: Terrain, assault: boolean, onPhase: (i: number, last: boolean) => void, cult: Cult = 'west') {
    this.cult = cult;
    Object.assign(this, { cv, r, sides, cols, ter, assault, onPhase }); this.cv = cv; this.r = r; this.sides = sides; this.cols = cols; this.ter = ter; this.assault = assault; this.onPhase = onPhase; this.lanes = assault ? 1 : 3;
    this.vis = H * cv.width / cv.height; this.per = Math.max(25, Math.ceil((men(sides[0].units) + men(sides[1].units)) / (this.vis < 700 ? 135 : 190))); const R = rng(4);
    for (const s of [0, 1]) for (let sec = 0; sec < (assault ? 1 : 4); sec++) {
      // Każdy rodzaj wojska ma własny raster: koń zajmuje dwa razy więcej miejsca, więc jeździec oznacza więcej ludzi.
      const u = sides[s].units.filter(q => assault || q.s === sec), H0 = assault ? 430 : 140, cy = assault || sec === 3 ? 290 : 118 + sec * 172, dir = s ? 1 : -1, tight = sec === 3 ? .72 : 1; let back = 92 + (sec === 3 ? 300 : 0) + (assault && s ? 62 : 0);
      for (const kind of ['cav', 'inf', 'mis', 'eng']) {
        const cav = kind === 'cav', wt = this.per * (cav ? 1.8 : kind === 'eng' ? 4 : 1), dy = cav ? 45 : kind === 'eng' ? 70 : assault ? 44 : 32, dx = (cav ? 62 : kind === 'eng' ? 90 : 34) * tight, rows = Math.max(1, Math.floor(H0 / dy)), list = u.filter(q => UNITS[q.t].kind === kind).sort((a, b) => a.t < b.t ? -1 : 1).flatMap(q => Array.from({ length: Math.max(1, Math.round(q.n / wt)) }, () => q.t)); if (!list.length) continue; if (cav) back += 12; if (kind === 'eng') back += 26;
        list.forEach((t, k) => { const c = Math.floor(k / rows), inCol = Math.min(rows, list.length - c * rows), x = W / 2 + dir * (back + c * dx), y = cy + (k % rows - (inCol - 1) / 2) * dy + (c % 2 ? dy * .3 : -dy * .1), f: Fig = { s, t, sec, w: wt, x: x + dir * 150, y, ox: x + dir * 150, oy: y, hx: x + (R() - .5) * (cav ? 22 : 15), hy: y + (R() - .5) * 11, dead: 0, flee: false, ph: R(), kind, look: 0, k: 1 }; f.look = (k * 2 + c + (R() < .3 ? 1 : 0)) % LOOKS; f.k = kind === 'eng' ? 1.08 : .95 + R() * .1; this.figs.push(f); });
        back += Math.ceil(list.length / rows) * dx + (cav ? 4 : 0);
      }
    }
    // Przy szturmie cały szyk stoi w jednym rzędzie, więc długi szyk ścieśnia się do szerokości ekranu.
    if (assault) for (const s of [0, 1]) { const l = this.figs.filter(q => q.s === s), near = Math.min(...l.map(q => Math.abs(q.hx - W / 2))), far = Math.max(...l.map(q => Math.abs(q.hx - W / 2))), lim = Math.min(W, this.vis) / 2 - 48; if (far > lim && far > near) for (const q of l) { const d = Math.abs(q.hx - W / 2), n = near + (d - near) * Math.max(.3, (lim - near) / (far - near)), m = (s ? 1 : -1) * (n - d); q.hx += m; q.x += m; q.ox += m; } }
    this.paint(); this.step(); void Promise.all([ready(sides.flatMap((q, i) => q.units.map(u => [u.t, cols[i]] as [UT, string]))), load('b_' + ter), ...(assault ? ['log', 'mud', 'stone'].flatMap(k => [load('b_w_' + k), load('b_w_' + k + '_m')]) : [])]).then(() => { this.paint(); this.warm(); this.draw(); });
  }
  /** Klatki szykowane po trochu z wyprzedzeniem, żeby bitwa się nie zacinała. */
  todo: (() => void)[] = [];
  warm() {
    const seen = new Set<string>(); for (const q of this.figs) { const k = q.s + q.t + q.look; if (seen.has(k)) continue; seen.add(k); for (const [st, hit] of [[0, 0], [1, 0], [3, 0], [0, 1], [0, 2]]) this.todo.push(() => { sprite(q.t, this.cols[q.s], st, hit, q.s === 1, q.look); }); }
  }
  paint() {
    const c = this.bg = canvas(W * 1.6, H * 1.6), g = c.getContext('2d')!; g.scale(1.6, 1.6); const im = pic('b_' + this.ter); if (im) g.drawImage(im, 0, 0, W, H); else { g.fillStyle = '#7f8d4c'; g.fillRect(0, 0, W, H); }
    if (this.assault) { const k = (this.sides[1].fort ?? 0) < 1 ? 'log' : this.cult === 'isl' ? 'mud' : 'stone'; g.save(); g.scale(1 / 1.6, 1 / 1.6); tint(g, 'b_w_' + k, 'b_w_' + k + '_m', this.cols[1], 0, 0, 1600, 896); g.restore(); }
    const vg = g.createRadialGradient(W / 2, H / 2, H * .5, W / 2, H / 2, W * .62); vg.addColorStop(0, 'rgba(20,10,4,0)'); vg.addColorStop(1, 'rgba(20,10,4,.38)'); g.fillStyle = vg; if (this.vis <= W) g.fillRect(0, 0, W, H);
  }
  /** Przechodzi do następnej fazy: kto ginie, kto ucieka, dokąd idą szeregi. */
  step() {
    this.i++; const f = this.r.frames[this.i]; if (!f) { this.done = true; return; } this.clock = 0; const lastOne = this.i === this.r.frames.length - 1;
    for (const e of f.ev) { const m = /^(\d):odwód wspiera (.+)$/.exec(e); if (m) { const to = m[2].startsWith('lewe') ? 0 : m[2] === 'środek' ? 1 : 2, s = +m[1]; let k = 0; for (const q of this.figs) if (q.s === s && q.sec === 3 && !q.dead) { q.sec = to; q.hx = W / 2 + (s ? 1 : -1) * (70 + (k / 5 | 0) * (q.kind === 'cav' ? 58 : 32)); q.hy = 118 + to * 172 + (k % 5 - 2) * 29; k++; } } }
    for (const s of [0, 1]) f.c[s].forEach((c, sec) => { const live = this.figs.filter(q => q.s === s && q.sec === sec && !q.dead && !q.flee); if (f.phase === 'rout') return; let over = live.reduce((a, q) => a + q.w, 0) - c.men, kill = 0; for (const q of live) { if (over < q.w * .5) break; over -= q.w; kill++; } if (c.out && sec < 3) { kill = Math.round(live.length * .25); } if (sec === 3 && c.out) return; for (let k = 0; k < kill && live.length; k++) live.splice(Math.floor((k * 7.3 + this.i * 3.1) % live.length), 1)[0].dead = .01 + (k % 9) * .07; if (c.out) for (const q of live) q.flee = true; });
    if (f.phase === 'rout' || lastOne) { const L = 1 - this.r.win, all = this.figs.filter(q => q.s === L && !q.dead); if (f.phase === 'rout') all.forEach((q, k) => { if (k % 5 === 0) q.dead = .3 + (k % 7) * .1; else q.flee = true; }); else if (!this.r.held) for (const q of all) q.flee = true; }
    if (f.phase === 'fire') for (const q of this.figs) if (!q.dead && !q.flee && UNITS[q.t].fire > 2) { const foes = this.figs.filter(z => z.s !== q.s && !z.flee && (z.sec === q.sec || q.sec === 3)); const z = foes[Math.floor(q.ph * foes.length)]; if (z) this.shots.push({ x0: q.x, y0: q.y - 24, x1: z.x + (q.ph - .5) * 30, y1: z.y - 12, t: -q.ph * .5, d: .75 }); }
    this.onPhase(this.i, lastOne);
  }
  tick(dt: number) {
    const f = this.r.frames[Math.min(this.i, this.r.frames.length - 1)]; this.clock += dt; const len = f.phase === 'start' ? 1.5 : f.phase === 'melee' ? 1.25 : f.phase === 'charge' ? 1.6 : 1.5; if (!this.done && this.clock > len) this.step();
    const near = f.phase === 'melee' || f.phase === 'rout';
    for (const q of this.figs) {
      if (q.dead) { q.dead = Math.min(2, q.dead + dt * 1.6); continue; } const dir = q.s ? -1 : 1; let tx = q.hx, ty = q.hy;
      if (q.flee) { tx = q.x - dir * 400; ty = q.y; } else if (this.assault) { if (q.s === 0 && this.i >= 1 && f.phase !== 'fire' && UNITS[q.t].kind !== 'mis' && bt(q.t) !== 'siege') tx += 74; } else if (q.sec < 3) { if (near) tx += dir * (UNITS[q.t].kind === 'mis' || bt(q.t) === 'siege' ? 24 : 76); if (f.phase === 'charge') tx += dir * (UNITS[q.t].charge >= 3 ? 84 : 20); if (f.phase === 'rout' && q.s === this.r.win) tx += dir * (q.kind === 'cav' ? 330 : 90); }
      const v = (q.flee ? 210 : q.kind === 'cav' ? 230 : 135) * (.85 + q.ph * .3), dx = tx - q.x, dy = ty - q.y, d = Math.hypot(dx, dy); if (d > 2) { const m = Math.min(1, v * dt / d); q.x += dx * m; q.y += dy * m; q.ph = (q.ph + dt * 1.9) % 1; }
    }
    for (const a of this.shots) a.t += dt / a.d; this.shots = this.shots.filter(a => a.t < 1.25);
  }
  draw() {
    const g = this.cv.getContext('2d')!, k = this.cv.width / this.vis, off = (W - this.vis) / 2; g.setTransform(k, 0, 0, k, -off * k, 0); g.drawImage(this.bg, 0, 0, W, H); if (off < 0) for (const x of [0, W]) { g.save(); g.translate(x * 2, 0); g.scale(-1, 1); g.drawImage(this.bg, 0, 0, W, H); g.restore(); } const now = performance.now() / 1000, f = this.r.frames[Math.min(this.i, this.r.frames.length - 1)];
    const show = (q: Fig) => { const moving = Math.abs(q.x - q.hx) > 3 && !(f.phase === 'melee' && !q.flee) || q.flee, fight = !this.done && !q.flee && (f.phase === 'melee' && q.kind !== 'eng' && q.sec < 3 || f.phase === 'charge' && UNITS[q.t].charge >= 3) || (f.phase === 'fire' && UNITS[q.t].fire > 2), step = moving ? Math.floor(q.ph * 4) : 0, hit = fight ? [0, 1, 2, 1][Math.floor((now * 3 + q.ph * 9 + q.hy) % 4)] : 0; return sprite(q.t, this.cols[q.s], step, hit, (q.s === 1) !== q.flee, q.look); };
    for (let i = 0; i < 2; i++) this.todo.shift()?.(); const Z0 = this.assault ? .98 : 1; for (const q of this.figs) if (q.dead) { const Z = Z0 * q.k; g.save(); g.translate(q.x, q.y); g.rotate((q.s ? 1 : -1) * Math.min(1, q.dead * 1.2) * 1.5); g.globalAlpha = q.dead > 1.2 ? .5 : .9; g.drawImage(sprite(q.t, this.cols[q.s], 0, 0, q.s === 1, q.look), -SPR / 2 * Z, -FOOT * Z, SPR * Z, SPR * Z); g.restore(); }
    for (const q of this.figs.filter(q => !q.dead && q.x > -60 && q.x < W + 60).sort((a, b) => a.y - b.y)) { const Z = Z0 * q.k; g.fillStyle = 'rgba(24,14,8,.34)'; g.beginPath(); g.ellipse(q.x, q.y + 1, q.kind === 'cav' ? 24 : q.kind === 'eng' ? 34 : 11, q.kind === 'eng' ? 7 : 4.5, 0, 0, 7); g.fill(); g.drawImage(show(q), q.x - SPR / 2 * Z, q.y - FOOT * Z, SPR * Z, SPR * Z); }
    g.strokeStyle = '#3a2413'; g.lineWidth = 1.1; for (const a of this.shots) if (a.t > 0) { const t = Math.min(1, a.t), p = (t: number) => [a.x0 + (a.x1 - a.x0) * t, a.y0 + (a.y1 - a.y0) * t - Math.sin(t * Math.PI) * 74], [x, y] = p(t), [u, v] = p(Math.max(0, t - .035)); g.beginPath(); g.moveTo(u, v); g.lineTo(x, y); g.stroke(); }
    this.sky(g, now, off);
    if (!this.assault && this.lanes === 3) { const c = f.c; for (const s of [0, 1]) for (let i = 0; i < 3; i++) { const q = c[s][i], x = s ? W - off - 96 : off + 16, y = 40 + i * 172, m0 = Math.max(1, this.r.frames[0].c[s][i].mor); g.fillStyle = '#241812'; g.fillRect(x, y, 80, 11); g.fillStyle = q.out ? '#8d8371' : q.mor / m0 > .5 ? '#ffd45e' : '#e2502f'; if (!q.out) g.fillRect(x + 2, y + 2, 76 * Math.min(1, q.mor / m0), 7); g.font = '700 17px "Alegreya Sans",sans-serif'; g.textAlign = s ? 'right' : 'left'; g.lineWidth = 4; g.strokeStyle = 'rgba(255,244,224,.9)'; const l = q.out ? 'rozbity' : String(q.men), tx = s ? x + 80 : x; g.strokeText(l, tx, y + 28); g.fillStyle = '#241812'; g.fillText(l, tx, y + 28); g.strokeStyle = '#241812'; } }
  }
  /** Pogoda nad polem: deszcz, śnieg, mgła albo żar. */
  sky(g: CanvasRenderingContext2D, t: number, off: number) {
    const w = this.sides[1].wx ?? 'sun'; if (w === 'sun') return; const x0 = off, vw = this.vis, h = (i: number, m: number) => (Math.sin(i * 127.1 + m * 311.7) * 43758.5453 % 1 + 1) % 1;
    if (w === 'rain') { g.fillStyle = 'rgba(30,44,64,.2)'; g.fillRect(x0, 0, vw, H); g.strokeStyle = 'rgba(214,230,244,.5)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 150; i++) { const y = (h(i, 1) * H + t * (620 + h(i, 2) * 240)) % (H + 40) - 20, x = x0 + (h(i, 3) * (vw + 80) - y * .22 + 80) % (vw + 40) - 20; g.moveTo(x, y); g.lineTo(x - 5, y + 20); } g.stroke(); }
    if (w === 'snow') { g.fillStyle = 'rgba(226,236,246,.26)'; g.fillRect(x0, 0, vw, H); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); for (let i = 0; i < 150; i++) { const y = (h(i, 1) * H + t * (40 + h(i, 2) * 50)) % (H + 10) - 5, x = x0 + h(i, 3) * vw + Math.sin(t + i) * 9, r = 1.2 + h(i, 4) * 1.8; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fill(); }
    if (w === 'fog') for (let i = 0; i < 9; i++) { const y = (i + .5) * H / 9, x = x0 + vw / 2 + Math.sin(t * .13 + i * 1.9) * vw * .3, m = g.createRadialGradient(0, 0, 0, 0, 0, 1); m.addColorStop(0, 'rgba(232,234,228,.5)'); m.addColorStop(1, 'rgba(232,234,228,0)'); g.save(); g.translate(x, y); g.scale(vw * .62, 78); g.fillStyle = m; g.fillRect(-1, -1, 2, 2); g.restore(); }
    if (w === 'heat') { const m = g.createLinearGradient(0, 0, 0, H); m.addColorStop(0, 'rgba(255,190,80,.34)'); m.addColorStop(1, 'rgba(255,150,40,.08)'); g.fillStyle = m; g.fillRect(x0, 0, vw, H); }
  }
  skip() { while (!this.done) { this.step(); if (this.i > 40) break; } for (let i = 0; i < 90; i++) this.tick(1 / 30); this.draw(); }
  run() { this.last = performance.now(); const loop = (n: number) => { const dt = Math.min(.05, (n - this.last) / 1000) * this.speed; this.last = n; this.tick(dt); this.draw(); if (!this.done || this.clock < 4) this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); }
}
