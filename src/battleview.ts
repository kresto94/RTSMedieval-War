// Odtwarzanie bitwy z zapisu faz. Tylko pokazuje wynik symulacji, niczego nie rozstrzyga.
import { bt, men, UNITS, type Result, type Side, type UT } from './battle.ts';
import { shade, sprite, SPR, FOOT } from './soldiers.ts';
import { rng } from './rng.ts';
import type { Terrain } from './world.ts';
interface Fig { s: number; t: UT; sec: number; x: number; y: number; ox: number; oy: number; hx: number; hy: number; dead: number; flee: boolean; ph: number; kind: string }
interface Shot { x0: number; y0: number; x1: number; y1: number; t: number; d: number }
const GROUND: Record<Terrain, [string, string]> = { p: ['#a9bd63', '#96ad52'], s: ['#d2c069', '#c2ae58'], d: ['#e3c98d', '#d4b775'], h: ['#b3b265', '#a09f55'], f: ['#86a35a', '#75924c'], w: ['#8aa77c', '#6f9285'], m: ['#aaa596', '#969182'] };
export const PHASE = { start: 'Wojska stają w szyku', fire: 'Ostrzał', charge: 'Szarża', melee: 'Zwarcie', rout: 'Pościg' };
const W = 1000, H = 560;
export class BattleView {
  figs: Fig[] = []; shots: Shot[] = []; i = -1; clock = 0; done = false; speed = 1; raf = 0; last = 0; bg!: HTMLCanvasElement; cv: HTMLCanvasElement; per = 25; vis = 1000; lanes: number;
  r: Result; sides: [Side, Side]; cols: [string, string]; ter: Terrain; assault: boolean; onPhase: (i: number, last: boolean) => void;
  constructor(cv: HTMLCanvasElement, r: Result, sides: [Side, Side], cols: [string, string], ter: Terrain, assault: boolean, onPhase: (i: number, last: boolean) => void) {
    Object.assign(this, { cv, r, sides, cols, ter, assault, onPhase }); this.cv = cv; this.r = r; this.sides = sides; this.cols = cols; this.ter = ter; this.assault = assault; this.onPhase = onPhase; this.lanes = assault ? 1 : 3;
    this.vis = Math.min(W, H * cv.width / cv.height); this.per = Math.max(25, Math.ceil((men(sides[0].units) + men(sides[1].units)) / 330)); const R = rng(4);
    for (const s of [0, 1]) for (let sec = 0; sec < (assault ? 1 : 4); sec++) {
      const u = sides[s].units.filter(q => assault || q.s === sec), rank: Record<string, number> = { cav: 0, inf: 1, mis: 2, eng: 3 }, list = u.flatMap(q => Array.from({ length: Math.max(1, Math.round(q.n / this.per)) }, () => q.t)).sort((a, b) => rank[UNITS[a].kind] - rank[UNITS[b].kind]);
      const rows = assault ? 12 : 6, dy = assault ? 36 : 23, cy = assault ? 290 : sec === 3 ? 290 : 118 + sec * 172;
      list.forEach((t, k) => { const c = Math.floor(k / rows), inCol = Math.min(rows, list.length - c * rows), back = 92 + (sec === 3 ? 300 : 0), dx = sec === 3 ? 17 : 26, x = W / 2 + (s ? 1 : -1) * (back + (assault && s ? 62 : 0) + c * dx), y = cy + (k % rows - (inCol - 1) / 2) * dy; const f: Fig = { s, t, sec, x, y, ox: x + (s ? 1 : -1) * 150, oy: y, hx: x + (R() - .5) * 6, hy: y + (R() - .5) * 5, dead: 0, flee: false, ph: R(), kind: UNITS[t].kind }; f.x = f.ox; this.figs.push(f); });
    }
    this.paint(); this.step();
  }
  paint() {
    const c = this.bg = document.createElement('canvas'); c.width = W * 1.5; c.height = H * 1.5; const g = c.getContext('2d')!; g.scale(1.5, 1.5); const [a, b] = GROUND[this.ter], R = rng(11), t = this.ter; g.fillStyle = a; g.fillRect(0, 0, W, H); g.lineJoin = 'round';
    for (let i = 0; i < 26; i++) { g.fillStyle = b; g.globalAlpha = .5; g.beginPath(); g.ellipse(R() * W, R() * H, 50 + R() * 90, 12 + R() * 20, 0, 0, 7); g.fill(); } g.globalAlpha = 1; g.strokeStyle = shade(b, -.28); g.lineWidth = 1.5; for (let i = 0; i < 240; i++) { const x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x - 3, y - 6); g.lineTo(x, y); g.lineTo(x + 3, y - 6); g.stroke(); }
    if (t === 'w') for (let i = 0; i < 12; i++) { g.fillStyle = '#5d93a0'; g.strokeStyle = '#2f5a66'; g.beginPath(); g.ellipse(R() * W, R() * H, 30 + R() * 50, 8 + R() * 10, 0, 0, 7); g.fill(); g.stroke(); }
    g.strokeStyle = '#241812'; g.lineWidth = 2; const edge = (n: number, f: (x: number, y: number) => void) => { const p = Array.from({ length: n }, () => [R() * W, R() < .72 ? 8 + R() * 26 : H - 6 + R() * 14]).sort((p, q) => p[1] - q[1]); for (const [x, y] of p) f(x, y); };
    if (t === 'f' || t === 'p' || t === 'h' || t === 'w') edge(t === 'f' ? 60 : 14, (x, y) => { const s = .8 + R() * .5; g.fillStyle = '#6b4526'; g.fillRect(x - 2.5, y - 8, 5, 12); g.strokeRect(x - 2.5, y - 8, 5, 12); g.beginPath(); for (const [q, w, r] of [[-9, -14, 10], [9, -14, 10], [0, -23, 12]]) { g.moveTo(x + q * s + r * s, y + w * s); g.arc(x + q * s, y + w * s, r * s, 0, 7); } g.fillStyle = '#5c7f3c'; g.stroke(); g.fill(); });
    if (t === 'm' || t === 'd') edge(t === 'm' ? 26 : 10, (x, y) => { const s = 14 + R() * 20; g.beginPath(); g.moveTo(x - s, y + 6); g.lineTo(x - s * .3, y - s); g.lineTo(x + s * .3, y - s * .7); g.lineTo(x + s, y + 6); g.closePath(); g.fillStyle = t === 'm' ? '#c9c1ae' : '#c9a468'; g.fill(); g.stroke(); });
    if (this.assault) { const x = W / 2 + 74, hgt = 26 + Math.min(5, this.sides[1].fort ?? 0) * 4; g.fillStyle = '#c9bfa8'; g.fillRect(x + 34, 0, W, H); g.fillStyle = '#b5aa90'; for (let i = 0; i < 90; i++) g.fillRect(x + 40 + R() * 380, R() * H, 14, 3); for (let y = -10; y < H + 40; y += 40) { if (y > 250 && y < 330) continue; g.fillStyle = '#e6dcc6'; g.fillRect(x, y - hgt, 32, 42 + hgt); g.strokeRect(x, y - hgt, 32, 42 + hgt); g.fillStyle = '#b3a58c'; g.fillRect(x + 1, y, 30, 40); g.strokeStyle = '#8b7d63'; g.strokeRect(x + 1, y + 12, 30, 14); g.strokeStyle = '#241812'; } for (const y of [250, 372]) { g.fillStyle = '#e6dcc6'; g.fillRect(x - 10, y - hgt - 34, 52, hgt + 44); g.strokeRect(x - 10, y - hgt - 34, 52, hgt + 44); g.fillStyle = this.cols[1]; g.beginPath(); g.moveTo(x - 16, y - hgt - 34); g.lineTo(x + 16, y - hgt - 78); g.lineTo(x + 48, y - hgt - 34); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#241812'; g.fillRect(x + 13, y - hgt - 14, 6, 18); } }
  }
  /** Przechodzi do następnej fazy: kto ginie, kto ucieka, dokąd idą szeregi. */
  step() {
    this.i++; const f = this.r.frames[this.i]; if (!f) { this.done = true; return; } this.clock = 0; const lastOne = this.i === this.r.frames.length - 1;
    for (const e of f.ev) { const m = /^(\d):odwód wspiera (.+)$/.exec(e); if (m) { const to = m[2].startsWith('lewe') ? 0 : m[2] === 'środek' ? 1 : 2, s = +m[1]; let k = 0; for (const q of this.figs) if (q.s === s && q.sec === 3 && !q.dead) { q.sec = to; q.hx = W / 2 + (s ? 1 : -1) * (70 + (k / 6 | 0) * 22); q.hy = 118 + to * 172 + (k % 6 - 2.5) * 23; k++; } } }
    for (const s of [0, 1]) f.c[s].forEach((c, sec) => { const live = this.figs.filter(q => q.s === s && q.sec === sec && !q.dead && !q.flee); if (f.phase === 'rout') return; const want = Math.round(c.men / this.per); let kill = live.length - want; if (c.out && sec < 3) { kill = Math.round(live.length * .25); } if (sec === 3 && c.out) return; for (let k = 0; k < kill && live.length; k++) live.splice(Math.floor((k * 7.3 + this.i * 3.1) % live.length), 1)[0].dead = .01 + (k % 9) * .07; if (c.out) for (const q of live) q.flee = true; });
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
    const g = this.cv.getContext('2d')!, k = this.cv.width / this.vis, off = (W - this.vis) / 2; g.setTransform(k, 0, 0, k, -off * k, 0); g.drawImage(this.bg, 0, 0, W, H); const now = performance.now() / 1000, f = this.r.frames[Math.min(this.i, this.r.frames.length - 1)];
    const show = (q: Fig) => { const moving = Math.abs(q.x - q.hx) > 3 && !(f.phase === 'melee' && !q.flee) || q.flee, fight = !this.done && !q.flee && (f.phase === 'melee' && q.kind !== 'eng' && q.sec < 3 || f.phase === 'charge' && UNITS[q.t].charge >= 3) || (f.phase === 'fire' && UNITS[q.t].fire > 2), step = moving ? Math.floor(q.ph * 4) : 0, hit = fight ? [0, 1, 2, 1][Math.floor((now * 3 + q.ph * 9 + q.hy) % 4)] : 0; return sprite(q.t, this.cols[q.s], step, hit, (q.s === 1) !== q.flee); };
    const Z = this.assault ? .92 : .84; for (const q of this.figs) if (q.dead) { g.save(); g.translate(q.x, q.y); g.rotate((q.s ? 1 : -1) * Math.min(1, q.dead * 1.2) * 1.5); g.globalAlpha = q.dead > 1.2 ? .5 : .9; g.drawImage(sprite(q.t, this.cols[q.s], 0, 0, q.s === 1), -SPR / 2 * Z, -FOOT * Z, SPR * Z, SPR * Z); g.restore(); }
    for (const q of this.figs.filter(q => !q.dead && q.x > -60 && q.x < W + 60).sort((a, b) => a.y - b.y)) { g.fillStyle = 'rgba(30,18,10,.22)'; g.beginPath(); g.ellipse(q.x, q.y + 1, q.kind === 'cav' ? 17 : 8, 3, 0, 0, 7); g.fill(); g.drawImage(show(q), q.x - SPR / 2 * Z, q.y - FOOT * Z, SPR * Z, SPR * Z); }
    g.strokeStyle = '#241812'; g.lineWidth = 1.7; for (const a of this.shots) if (a.t > 0) { const t = Math.min(1, a.t), p = (t: number) => [a.x0 + (a.x1 - a.x0) * t, a.y0 + (a.y1 - a.y0) * t - Math.sin(t * Math.PI) * 74], [x, y] = p(t), [u, v] = p(Math.max(0, t - .05)); g.beginPath(); g.moveTo(u, v); g.lineTo(x, y); g.stroke(); }
    if (!this.assault && this.lanes === 3) { const c = f.c; for (const s of [0, 1]) for (let i = 0; i < 3; i++) { const q = c[s][i], x = s ? W - off - 96 : off + 16, y = 40 + i * 172, m0 = Math.max(1, this.r.frames[0].c[s][i].mor); g.fillStyle = '#241812'; g.fillRect(x, y, 80, 11); g.fillStyle = q.out ? '#8d8371' : q.mor / m0 > .5 ? '#ffd45e' : '#e2502f'; if (!q.out) g.fillRect(x + 2, y + 2, 76 * Math.min(1, q.mor / m0), 7); g.font = '700 17px "Alegreya Sans",sans-serif'; g.textAlign = s ? 'right' : 'left'; g.lineWidth = 4; g.strokeStyle = 'rgba(255,244,224,.9)'; const l = q.out ? 'rozbity' : String(q.men), tx = s ? x + 80 : x; g.strokeText(l, tx, y + 28); g.fillStyle = '#241812'; g.fillText(l, tx, y + 28); g.strokeStyle = '#241812'; } }
  }
  skip() { while (!this.done) { this.step(); if (this.i > 40) break; } for (let i = 0; i < 90; i++) this.tick(1 / 30); this.draw(); }
  run() { this.last = performance.now(); const loop = (n: number) => { const dt = Math.min(.05, (n - this.last) / 1000) * this.speed; this.last = n; this.tick(dt); this.draw(); if (!this.done || this.clock < 4) this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); }
}
