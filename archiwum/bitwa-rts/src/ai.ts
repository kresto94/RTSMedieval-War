// Dowódca komputerowy. Wydaje te same rozkazy co gracz i widzi to samo.
import { H, W } from './data.ts';
import { wrap, type Side, type Sim, type Unit } from './sim.ts';
export type Level = 0 | 1 | 2;
const dist = (a: { cx: number; cy: number }, b: { cx: number; cy: number }) => Math.hypot(a.cx - b.cx, a.cy - b.cy);

export class AI {
  phase: 'advance' | 'shoot' | 'assault' = 'advance';
  private shootT = 0; private busy = new Map<number, number>();
  sim: Sim; side: Side; level: Level;
  constructor(sim: Sim, side: Side, level: Level) { this.sim = sim; this.side = side; this.level = level; }

  step() {
    const every = [40, 24, 14][this.level];
    if (this.sim.tick % every === this.side) this.think(every / 20);
  }
  private think(dt: number) {
    const s = this.sim;
    const mine = s.units.filter(u => u.side === this.side && s.active(u));
    const foes = s.units.filter(u => u.side !== this.side && s.active(u));
    if (!mine.length || !foes.length) return;
    const line = mine.filter(u => u.k.cls === 'inf');
    const body = line.length ? line : mine;
    const cx = body.reduce((a, u) => a + u.cx, 0) / body.length, cy = body.reduce((a, u) => a + u.cy, 0) / body.length;
    let gap = 1e9;
    for (const a of body) for (const b of foes) gap = Math.min(gap, dist(a, b));
    if (gap < 62 || mine.some(u => u.k.cls === 'inf' && u.melee > 0)) this.phase = 'assault';
    else if (this.phase === 'advance' && gap < 112) this.phase = 'shoot';
    if (this.phase === 'shoot') {
      this.shootT += dt;
      const ammo = mine.some(u => u.k.range && u.ammo > u.start * 3);
      if (!ammo || this.shootT > [12, 26, 26][this.level]) this.phase = 'assault';
    }
    const ex = foes.reduce((a, u) => a + u.cx, 0) / foes.length, ey = foes.reduce((a, u) => a + u.cy, 0) / foes.length;
    if (this.phase !== 'assault') this.formUp(mine, foes, cx, cy, ex, ey, this.phase === 'advance' ? 40 : 0);
    else {
      const taken = new Map<number, number>();
      for (const u of mine) {
        if (u.kid === 'general') this.general(u, mine, foes, cx, cy, ex, ey);
        else if (u.k.range) this.shooter(u, foes);
        else if (u.k.mounted) this.rider(u, foes, dt);
        else this.foot(u, foes, taken);
      }
    }
  }

  private formUp(mine: Unit[], foes: Unit[], cx: number, cy: number, ex: number, ey: number, stepLen: number) {
    const a = Math.atan2(ey - cy, ex - cx), dx = Math.cos(a), dy = Math.sin(a);
    const px = cx + dx * stepLen, py = cy + dy * stepLen;
    const across = (u: Unit) => -(u.cx - cx) * dy + (u.cy - cy) * dx;
    const go = (u: Unit, side: number, fwd: number) => {
      const x = Math.min(W - 20, Math.max(20, px - dy * side + dx * fwd)), y = Math.min(H - 14, Math.max(14, py + dx * side + dy * fwd));
      if (Math.hypot(x - u.x, y - u.y) > 6) this.sim.move(u, x, y, a, false);
    };
    const inf = mine.filter(u => u.k.cls === 'inf').sort((p, q) => across(p) - across(q));
    const mis = mine.filter(u => u.k.range && !u.k.mounted).sort((p, q) => across(p) - across(q));
    const cav = mine.filter(u => u.k.mounted && u.kid !== 'general').sort((p, q) => across(p) - across(q));
    const wing = Math.max(1, inf.length) * 18 + 30;
    inf.forEach((u, i) => go(u, (i - (inf.length - 1) / 2) * 35, 0));
    mis.forEach((u, i) => go(u, (i - (mis.length - 1) / 2) * 44, 24));
    const left = cav.filter(u => across(u) < 0), right = cav.filter(u => across(u) >= 0);
    for (const [g, sgn] of [[left, -1], [right, 1]] as const) g.forEach((u, i) => {
      // Jazda przechwytuje wroga, który sam podchodzi pod szyk.
      const t = foes.find(f => dist(f, u) < 65 && !(f.k.spear));
      if (t && this.level > 0 && !u.k.range) this.sim.attack(u, t.id, true); else go(u, sgn * (wing + 8), -i * 28);
    });
    for (const u of mine) if (u.kid === 'general') go(u, 0, -34);
  }

  private foot(u: Unit, foes: Unit[], taken: Map<number, number>) {
    if (u.melee > 1 && u.order.t === 'attack' && foes.some(f => u.order.t === 'attack' && f.id === u.order.target)) { taken.set(u.order.target, (taken.get(u.order.target) ?? 0) + 1); return; }
    let best = 1e9, t: Unit | null = null;
    for (const f of foes) {
      let c = dist(u, f) + (taken.get(f.id) ?? 0) * 32;
      if (f.k.mounted) c += u.k.spear ? (f.melee ? -10 : 45) : 60;
      if (f.k.range && f.k.mounted) c += 90;
      if (c < best) { best = c; t = f; }
    }
    if (t) { taken.set(t.id, (taken.get(t.id) ?? 0) + 1); this.sim.attack(u, t.id, false); }
  }
  private shooter(u: Unit, foes: Unit[]) {
    const near = foes.filter(f => !f.k.range && !f.melee && dist(u, f) < (f.k.mounted ? 45 : 32));
    if (u.melee > 0) return;
    if (near.length && this.level > 0 && !u.k.mounted) {
      const f = near[0], a = Math.atan2(u.cy - f.cy, u.cx - f.cx);
      if (!f.k.mounted) { this.sim.move(u, u.cx + Math.cos(a) * 40, u.cy + Math.sin(a) * 40, a + Math.PI, true); return; }
    }
    if (u.ammo <= 0) { const t = foes.filter(f => f.melee > 0 || f.k.range).sort((a, b) => dist(u, a) - dist(u, b))[0]; if (t) this.sim.attack(u, t.id, true); return; }
    if (u.fireAt >= 0 && !(u.order.t === 'attack' && this.sim.units[u.order.target].melee)) return;
    const t = foes.filter(f => !f.melee).sort((a, b) => dist(u, a) - dist(u, b))[0];
    if (t && u.retreat <= 0) this.sim.attack(u, t.id, false);
    else if (!t && u.order.t === 'attack') this.sim.hold(u); // nie strzela w plecy swoim
  }
  private rider(u: Unit, foes: Unit[], dt: number) {
    const s = this.sim, wait = (this.busy.get(u.id) ?? 0) - dt;
    this.busy.set(u.id, wait);
    if (wait > 0) return;
    if (u.order.t === 'attack' && u.melee > 0) {
      const t = s.units[u.order.target];
      if (this.level > 0 && u.melee > 8 && !t.routing && !t.k.mounted && u.stam > 25) { // odskok i ponowna szarża
        const a = Math.atan2(u.cy - t.cy, u.cx - t.cx);
        s.move(u, u.cx + Math.cos(a) * 50, u.cy + Math.sin(a) * 50, a + Math.PI, true); this.busy.set(u.id, 4.5);
      }
      if (!t.routing && !t.gone) return;
    }
    let best = -1e9, t: Unit | null = null;
    for (const f of foes) {
      const d = dist(u, f), toMe = Math.atan2(u.cy - f.cy, u.cx - f.cx), front = Math.cos(wrap(toMe - f.ang));
      let v = -d * .35;
      if (this.level > 0) {
        if (f.k.range && !f.k.mounted) v += 45; else if (f.k.range) v -= 30;
        if (f.melee) v += 25 + (front < .3 ? 30 : 0);
        if (f.k.spear && !f.melee && front > .2) v -= 80;
        if (f.k.mounted && !f.k.range) v += 18;
        if (f.kid === 'general') v += 5;
      }
      if (v > best) { best = v; t = f; }
    }
    if (!t) return;
    const front = Math.cos(wrap(Math.atan2(u.cy - t.cy, u.cx - t.cx) - t.ang));
    const d = dist(u, t);
    if (this.level > 0 && t.melee && !t.k.mounted && front > .1 && d < 130) { // obejście na tyły
      const side = Math.sign(-(u.cx - t.cx) * Math.sin(t.ang) + (u.cy - t.cy) * Math.cos(t.ang)) || 1;
      const x = t.cx - Math.sin(t.ang) * side * 48 - Math.cos(t.ang) * 34, y = t.cy + Math.cos(t.ang) * side * 48 - Math.sin(t.ang) * 34;
      s.move(u, x, y, Math.atan2(t.cy - y, t.cx - x), true); this.busy.set(u.id, Math.min(7, Math.hypot(x - u.cx, y - u.cy) / 13)); return;
    }
    s.attack(u, t.id, d < 120);
  }
  private general(u: Unit, mine: Unit[], foes: Unit[], cx: number, cy: number, ex: number, ey: number) {
    const near = foes.filter(f => dist(u, f) < 60 && !(f.k.spear && !f.melee)).sort((a, b) => dist(u, a) - dist(u, b))[0];
    const last = mine.length <= 3 || foes.length <= 3;
    if (near || last) { const t = near ?? foes.sort((a, b) => dist(u, a) - dist(u, b))[0]; if (u.melee < 1) this.sim.attack(u, t.id, true); return; }
    const a = Math.atan2(ey - cy, ex - cx);
    if (Math.hypot(cx - u.x, cy - u.y) > 55) this.sim.move(u, cx - Math.cos(a) * 36, cy - Math.sin(a) * 36, a, false);
  }
}
