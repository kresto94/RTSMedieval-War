// Deterministyczna symulacja bitwy. Bez zależności od DOM. Stały krok 20 Hz.
import { FACTIONS, H, KINDS, MAPS, W, type FactionId, type Kind, type KindId, type MapId } from './data.ts';
import { MUD, Terrain, WOOD } from './terrain.ts';

export const DT = 1 / 20;
export type Side = 0 | 1; // 0 = dół mapy, 1 = góra
export type Order =
  | { t: 'hold' }
  | { t: 'move'; x: number; y: number; ang: number }
  | { t: 'attack'; target: number };
export interface Unit {
  id: number; side: Side; kid: KindId; k: Kind; name: string;
  men: number[]; start: number; files: number;
  x: number; y: number; ang: number; cx: number; cy: number;
  order: Order; run: boolean; moving: boolean; fast: number;
  morale: number; stam: number; ammo: number; recent: number; kills: number;
  contact: number; melee: number; flank: 0 | 1 | 2; shotAt: number;
  routing: boolean; shattered: boolean; gone: boolean; rallies: number;
  fireAt: number; holdFire: boolean; skirmish: boolean; retreat: number;
}
export type Ev = { t: 'rout' | 'rally' | 'general' | 'charge' | 'volley' | 'hit'; unit: number; n?: number };
export interface Arrow { x: number; y: number; tx: number; ty: number; t: number; T: number; atk: number; unit: number }

export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const GC = 6, GX = Math.ceil(W / GC) + 1, GY = Math.ceil(H / GC) + 1;
export const ALIVE = 0, DEAD = 1, GONE = 2;

export class Sim {
  ter: Terrain; rnd: () => number; units: Unit[] = [];
  n = 0;
  x: Float32Array; y: Float32Array; px: Float32Array; py: Float32Array; ang: Float32Array;
  hp: Int8Array; st: Uint8Array; own: Uint8Array; cd: Float32Array; foe: Int32Array; chg: Uint8Array; swing: Float32Array;
  private head = new Int32Array(GX * GY); private next: Int32Array;
  arrows: Arrow[] = []; events: Ev[] = [];
  tick = 0; winner: Side | -1 = -1; genDead = [false, false];
  factions: [FactionId, FactionId];
  moraleMod: [number, number];

  constructor(factions: [FactionId, FactionId], map: MapId, seed = 1, moraleMod: [number, number] = [0, 0]) {
    this.factions = factions; this.moraleMod = moraleMod;
    this.ter = new Terrain(MAPS[map]); this.rnd = rng(seed);
    let total = 0;
    for (const f of factions) for (const u of FACTIONS[f].units) total += KINDS[u.kind].men;
    this.n = total;
    const F = () => new Float32Array(total);
    this.x = F(); this.y = F(); this.px = F(); this.py = F(); this.ang = F(); this.cd = F(); this.swing = F();
    this.hp = new Int8Array(total); this.st = new Uint8Array(total); this.own = new Uint8Array(total);
    this.foe = new Int32Array(total).fill(-1); this.chg = new Uint8Array(total); this.next = new Int32Array(total);
    let i = 0;
    factions.forEach((f, s) => {
      const side = s as Side;
      for (const d of FACTIONS[f].units) {
        const k: Kind = KINDS[d.kind];
        const u: Unit = {
          id: this.units.length, side, kid: d.kind, k, name: d.name ?? k.name, men: [], start: k.men, files: k.files,
          x: 0, y: 0, ang: 0, cx: 0, cy: 0, order: { t: 'hold' }, run: false, moving: false, fast: 0,
          morale: k.morale, stam: 100, ammo: k.ammo * k.men, recent: 0, kills: 0, contact: 0, melee: 0, flank: 0, shotAt: 0,
          routing: false, shattered: false, gone: false, rallies: 0, fireAt: -1, holdFire: false, skirmish: k.mounted && k.range > 0, retreat: 0,
        };
        for (let m = 0; m < k.men; m++, i++) { u.men.push(i); this.own[i] = u.id; this.hp[i] = k.hp; this.cd[i] = this.rnd() * 2; }
        this.units.push(u);
        const dir = side ? 1 : -1; // kierunek „do wroga” w osi y
        const y = side ? 95 : H - 95;
        this.place(u, W / 2 + d.col * 36, y - dir * (d.row - 1) * 26, dir < 0 ? -Math.PI / 2 : Math.PI / 2);
      }
    });
  }

  /** Miejsce k-tego żołnierza w szyku. */
  slot(u: Unit, k: number, n = u.men.length): [number, number] {
    const f = Math.min(u.files, n), rows = Math.ceil(n / f), r = (k / f) | 0, inRow = r === rows - 1 ? n - r * f : f;
    const lx = ((k - r * f) - (inRow - 1) / 2) * u.k.sp, ly = ((rows - 1) / 2 - r) * u.k.sp * 1.1;
    const c = Math.cos(u.ang), s = Math.sin(u.ang);
    return [u.x + c * ly - s * lx, u.y + s * ly + c * lx];
  }
  /** Natychmiastowe ustawienie, używane przy rozstawianiu armii. */
  place(u: Unit, x: number, y: number, ang: number) {
    u.x = u.cx = clamp(x, 15, W - 15); u.y = u.cy = clamp(y, 12, H - 12); u.ang = ang; u.order = { t: 'hold' };
    u.men.forEach((m, k) => { const [a, b] = this.slot(u, k); this.x[m] = this.px[m] = a; this.y[m] = this.py[m] = b; this.ang[m] = ang; });
  }
  active(u: Unit) { return !u.gone && !u.routing; }
  move(u: Unit, x: number, y: number, ang: number, run = u.run, files = u.files) {
    if (!this.active(u)) return;
    u.files = Math.round(clamp(files, 4, Math.max(4, u.men.length / 2)));
    x = clamp(x, 10, W - 10); y = clamp(y, 10, H - 10);
    this.aboutFace(u, Math.hypot(x - u.x, y - u.y) > 12 ? Math.atan2(y - u.y, x - u.x) : ang);
    u.order = { t: 'move', x, y, ang }; u.run = run; u.fireAt = -1;
  }
  attack(u: Unit, target: number, run = u.run) {
    const t = this.units[target];
    if (!this.active(u) || !t || t.gone || t.side === u.side) return;
    if (u.order.t !== 'attack' || u.order.target !== target) this.aboutFace(u, Math.atan2(t.cy - u.y, t.cx - u.x));
    u.order = { t: 'attack', target }; u.run = run; u.retreat = 0;
  }
  hold(u: Unit) { if (this.active(u)) { u.order = { t: 'hold' }; u.x = u.cx; u.y = u.cy; } }
  /** Zwrot w tył: szeregi zamieniają się rolami, zamiast obracać cały blok. */
  private aboutFace(u: Unit, ang: number) {
    if (Math.abs(wrap(ang - u.ang)) > 1.9) { u.men.reverse(); u.ang = wrap(u.ang + Math.PI); }
  }
  near(x: number, y: number, r: number, fn: (i: number, d2: number) => void) {
    const x0 = Math.max(0, ((x - r) / GC) | 0), x1 = Math.min(GX - 1, ((x + r) / GC) | 0), y0 = Math.max(0, ((y - r) / GC) | 0), y1 = Math.min(GY - 1, ((y + r) / GC) | 0);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (let m = this.head[j * GX + i]; m >= 0; m = this.next[m]) {
      const dx = this.x[m] - x, dy = this.y[m] - y, d2 = dx * dx + dy * dy;
      if (d2 <= r * r) fn(m, d2);
    }
  }
  private hurt(i: number, dmg: number, by: number, arrow = false) {
    if (this.st[i]) return;
    this.hp[i] -= dmg;
    if (this.hp[i] > 0) return;
    this.st[i] = DEAD;
    const u = this.units[this.own[i]];
    u.men.splice(u.men.indexOf(i), 1);
    u.recent += 1;
    if (arrow) u.shotAt = 4;
    if (by >= 0 && this.units[by].side !== u.side) this.units[by].kills++;
    if (!u.men.length) this.finish(u);
  }
  private finish(u: Unit) {
    if (u.gone) return;
    u.gone = true;
    if (u.kid === 'general' && !this.genDead[u.side]) { this.genDead[u.side] = true; this.events.push({ t: 'general', unit: u.id }); }
  }

  step() {
    if (this.winner >= 0) return;
    this.tick++;
    this.px.set(this.x); this.py.set(this.y);
    this.head.fill(-1);
    for (let i = 0; i < this.n; i++) if (!this.st[i]) {
      const c = ((this.y[i] / GC) | 0) * GX + ((this.x[i] / GC) | 0);
      this.next[i] = this.head[c]; this.head[c] = i;
    }
    for (const u of this.units) if (!u.gone) this.stepUnit(u);
    // Kolejność na przemian, żeby żadna strona nie biła zawsze pierwsza.
    const fwd = this.tick & 1;
    for (let q = 0; q < this.units.length; q++) {
      const u = this.units[fwd ? q : this.units.length - 1 - q];
      if (!u.gone) this.stepMen(u);
    }
    this.stepArrows();
    if (this.tick % 10 === 0) this.stepMorale();
  }

  private stepUnit(u: Unit) {
    const { k } = u, n = u.men.length;
    let sx = 0, sy = 0;
    for (const m of u.men) { sx += this.x[m]; sy += this.y[m]; }
    u.cx = sx / n; u.cy = sy / n;
    u.melee = u.contact >= 2 ? Math.min(60, u.melee + DT) : Math.max(0, Math.min(u.melee, 2) - DT);
    u.shotAt = Math.max(0, u.shotAt - DT);
    if (u.routing) { u.moving = true; u.fast = 0; return; }

    let tx = u.x, ty = u.y, face = u.ang, go = false, run = u.run, slow = 1;
    const o = u.order;
    if (u.retreat > 0) u.retreat -= DT;
    if (k.range) this.stepFire(u);
    if (o.t === 'move') {
      const d = Math.hypot(o.x - u.x, o.y - u.y);
      face = d > 12 ? Math.atan2(o.y - u.y, o.x - u.x) : o.ang;
      if (d > .6) { go = true; tx = o.x; ty = o.y; }
      else if (Math.abs(wrap(o.ang - u.ang)) < .03) u.order = { t: 'hold' };
    } else if (o.t === 'attack') {
      const t = this.units[o.target];
      if (t.gone) { u.order = { t: 'hold' }; }
      else {
        const d = Math.hypot(t.cx - u.x, t.cy - u.y);
        face = Math.atan2(t.cy - u.y, t.cx - u.x);
        const shoot = k.range > 0 && u.ammo > 0 && !u.holdFire;
        const stop = shoot ? this.reachOf(u, t) * .92 : 1;
        if (d > stop && !(shoot && u.fireAt === t.id && d < this.reachOf(u, t))) {
          go = true; tx = t.cx; ty = t.cy;
          if (!shoot && d < (k.mounted ? 75 : 28)) run = true;
          if (u.contact >= 3) slow = .16;
        }
      }
    } else if (u.fireAt >= 0 && !u.melee) face = Math.atan2(this.units[u.fireAt].cy - u.y, this.units[u.fireAt].cx - u.x);

    const da = wrap(face - u.ang), rate = (u.melee ? .35 : k.mounted ? 2.2 : 1.5) * DT;
    u.ang = wrap(u.ang + clamp(da, -rate, rate));
    u.moving = go;
    if (go) {
      const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy) || 1;
      const lag = Math.hypot(u.cx - u.x, u.cy - u.y);
      let v = (run ? k.run : k.walk) * this.ter.speed(u.x, u.y, dx / d, dy / d, k.mounted) * (.7 + .3 * u.stam / 100);
      v *= slow * clamp(1.5 - lag / 9, .1, 1) * (Math.abs(da) > .7 && d > 12 ? .35 : 1);
      const s = Math.min(d, v * DT);
      u.x += dx / d * s; u.y += dy / d * s;
    }
    if (u.melee > 1 && o.t !== 'move') { u.x += (u.cx - u.x) * .6 * DT; u.y += (u.cy - u.y) * .6 * DT; }

    // Rozpęd: po ok. 1,5 s biegu każdy żołnierz dostaje jedno uderzenie szarży.
    if (go && run && slow === 1 && u.stam > 8 && this.ter.at(u.cx, u.cy) !== MUD) {
      const was = u.fast; u.fast += DT;
      if (was < 1.5 && u.fast >= 1.5) for (const m of u.men) this.chg[m] = 1;
    } else if (!go || !run) { if (u.fast > 0 && !u.melee) for (const m of u.men) this.chg[m] = 0; u.fast = 0; }
    else if (slow < 1) u.fast = 0;

    const rough = this.ter.at(u.cx, u.cy) ? 1.4 : 1;
    if (u.melee > 0) u.stam -= 1.1 * DT; else if (go && run) u.stam -= (k.mounted ? 1.5 : 1.9) * rough * DT; else if (!go) u.stam += 1.6 * DT; else u.stam += .25 * DT;
    u.stam = clamp(u.stam, 0, 100);
  }

  reachOf(u: Unit, t: Unit) { return u.k.range * clamp(1 + (this.ter.height(u.cx, u.cy) - this.ter.height(t.cx, t.cy)) / 45, .75, 1.3); }
  private stepFire(u: Unit) {
    if ((this.tick + u.id) % 8 === 0) {
      u.fireAt = -1;
      if (!u.holdFire && u.ammo > 0 && !u.melee && (u.k.mounted || !u.moving)) {
        const want = u.order.t === 'attack' ? this.units[u.order.target] : null;
        if (want && !want.gone && Math.hypot(want.cx - u.cx, want.cy - u.cy) < this.reachOf(u, want)) u.fireAt = want.id;
        else {
          let best = 1e9;
          for (const e of this.units) if (e.side !== u.side && !e.gone && !e.routing && !e.melee) {
            const d = Math.hypot(e.cx - u.cx, e.cy - u.cy);
            if (d < best && d < this.reachOf(u, e)) { best = d; u.fireAt = e.id; }
          }
        }
      }
      // Harcowanie: odskok przed zbliżającym się wrogiem.
      if (u.skirmish && u.retreat <= 0 && (u.ammo > 0 || u.order.t !== 'attack')) {
        let dx = 0, dy = 0;
        for (const e of this.units) if (e.side !== u.side && this.active(e) && !e.k.range) {
          const d = Math.hypot(e.cx - u.cx, e.cy - u.cy);
          if (d < (e.k.mounted ? 62 : 40)) { dx += (u.cx - e.cx) / d; dy += (u.cy - e.cy) / d; }
        }
        const l = Math.hypot(dx, dy);
        if (l > .01) {
          dx /= l; dy /= l;
          // Przy krawędzi mapy odskakuje wzdłuż niej.
          if (u.cx + dx * 60 < 15 || u.cx + dx * 60 > W - 15) { dx = 0; dy = Math.sign(dy) || 1; }
          if (u.cy + dy * 60 < 15 || u.cy + dy * 60 > H - 15) { dy = 0; dx = u.cx < W / 2 ? 1 : -1; }
          this.move(u, u.cx + dx * 60, u.cy + dy * 60, Math.atan2(-dy, -dx), true); u.retreat = 3;
        }
      }
    }
  }

  private stepMen(u: Unit) {
    const { k } = u, { x, y, foe } = this, n = u.men.length;
    const tired = u.stam / 100, home = u.side ? -1 : 1;
    const eager = u.order.t === 'attack' && !(k.range && u.ammo > 0) || u.melee > 0;
    const leaving = u.order.t === 'move';
    const target = u.fireAt >= 0 ? this.units[u.fireAt] : null;
    let contact = 0, shots = 0, impacts = 0;
    const men = u.men.slice();
    for (let q = 0; q < n; q++) {
      const i = men[q];
      if (this.st[i]) continue;
      this.cd[i] -= DT; this.swing[i] = Math.max(0, this.swing[i] - DT * 3);
      if (u.routing) { this.flee(u, i, home); continue; }
      let f = foe[i];
      if (f >= 0 && this.st[f]) f = foe[i] = -1;
      if ((this.tick + i) % 4 === 0) {
        let best = 1e9; f = -1;
        const r = leaving ? k.reach + .6 : eager ? 8 : 4;
        this.near(x[i], y[i], r, (m, d2) => {
          const e = this.units[this.own[m]];
          if (e.side === u.side) return;
          if (e.routing) d2 += 14;
          if (d2 < best) { best = d2; f = m; }
        });
        foe[i] = f;
      }
      const [sx, sy] = this.slot(u, q, n);
      let gx = sx, gy = sy, v = (u.run || u.fast ? k.run : k.walk) * 1.35, stop = .25, look = u.ang;
      if (f >= 0) {
        const dx = x[f] - x[i], dy = y[f] - y[i], d = Math.hypot(dx, dy), reach = Math.max(k.reach, this.units[this.own[f]].k.reach * .85);
        if (d <= reach) {
          contact++;
          if (!leaving || Math.hypot(sx - x[i], sy - y[i]) < 3) {
            gx = x[i]; gy = y[i]; look = Math.atan2(dy, dx);
            if (this.cd[i] <= 0 || this.chg[i]) { if (this.chg[i]) impacts++; this.strike(u, i, f, tired); }
          }
        } else if (!leaving && eager) { gx = x[f]; gy = y[f]; stop = reach * .8; v = k.run * (.7 + .3 * tired); }
      }
      if (target && this.cd[i] <= 0 && f < 0 && u.ammo > 0) { this.loose(u, i, target); shots++; }
      const dx = gx - x[i], dy = gy - y[i], d = Math.hypot(dx, dy);
      let vx = 0, vy = 0;
      if (d > stop) {
        const s = Math.min(d / DT * .35, v * this.ter.speed(x[i], y[i], dx / d, dy / d, k.mounted));
        vx = dx / d * s; vy = dy / d * s;
        if (d > 1.2) look = Math.atan2(dy, dx);
      }
      // Rozpychanie, żeby ludzie nie stali na sobie, a linie się nie przenikały.
      const rad = k.mounted ? 2.5 : 1.45;
      this.near(x[i], y[i], rad, (m, d2) => {
        if (m === i || d2 < 1e-6) { if (m !== i) vx += (i & 1 ? 1 : -1); return; }
        const l = Math.sqrt(d2), foeSide = this.units[this.own[m]].side !== u.side;
        const p = (rad - l) / l * (foeSide ? 4 : this.own[m] === u.id ? 1.1 : .6);
        vx += (x[i] - x[m]) * p; vy += (y[i] - y[m]) * p;
      });
      x[i] = clamp(x[i] + vx * DT, 1, W - 1); y[i] = clamp(y[i] + vy * DT, 1, H - 1);
      this.ang[i] += clamp(wrap(look - this.ang[i]), -6 * DT, 6 * DT);
    }
    u.contact = contact;
    if (shots) this.events.push({ t: 'volley', unit: u.id, n: shots });
    if (impacts > 2) this.events.push({ t: 'charge', unit: u.id, n: impacts });
  }

  private strike(u: Unit, i: number, f: number, tired: number) {
    const e = this.units[this.own[f]], ek = e.k, k = u.k;
    const toAtk = Math.atan2(this.y[i] - this.y[f], this.x[i] - this.x[f]);
    const front = Math.cos(wrap(this.ang[f] - toAtk)) > .25;
    this.swing[i] = 1; this.cd[i] = 1.6 + this.rnd() * .8;
    const dh = clamp((this.ter.height(this.x[i], this.y[i]) - this.ter.height(this.x[f], this.y[f])) * 1.6, -3, 3);
    let p = .12 + (k.atk - (front ? ek.def : ek.def * .35)) * .016 + dh * .015 - (1 - tired) * .06;
    if (k.spear && ek.mounted) p += .15;
    if (e.routing) p += .3;
    let dmg = 1;
    if (this.chg[i]) {
      this.chg[i] = 0;
      if (ek.spear && front && k.mounted && !e.fast && !e.routing) { // najazd na włócznie
        if (this.rnd() < .55) this.hurt(i, 2, e.id);
        p *= .6;
      } else { p += k.charge * .035; if (k.mounted) { dmg = 2; this.x[f] += Math.cos(u.ang) * 1.2; this.y[f] += Math.sin(u.ang) * 1.2; this.x[f] = clamp(this.x[f], 1, W - 1); this.y[f] = clamp(this.y[f], 1, H - 1); } }
    }
    if (this.rnd() < clamp(p, .04, .92)) { this.hurt(f, dmg, u.id); if (this.rnd() < .2) this.events.push({ t: 'hit', unit: u.id }); }
  }
  private loose(u: Unit, i: number, t: Unit) {
    const m = t.men[(this.rnd() * t.men.length) | 0];
    if (m === undefined) return;
    this.cd[i] = u.k.reload * (.85 + this.rnd() * .3) * (u.moving ? 1.5 : 1); u.ammo--;
    const d = Math.hypot(this.x[m] - this.x[i], this.y[m] - this.y[i]), T = .35 + d / 62, sc = 1 + d * .022;
    const lead = t.moving && !t.melee ? T * (t.run ? t.k.run : t.k.walk) * .8 : 0;
    const g = () => (this.rnd() + this.rnd() + this.rnd() - 1.5) * 1.6 * sc;
    this.arrows.push({ x: this.x[i], y: this.y[i], tx: this.x[m] + Math.cos(t.ang) * lead + g(), ty: this.y[m] + Math.sin(t.ang) * lead + g(), t: 0, T, atk: u.k.matk, unit: u.id });
    this.ang[i] = Math.atan2(this.y[m] - this.y[i], this.x[m] - this.x[i]);
  }
  private stepArrows() {
    let w = 0;
    for (const a of this.arrows) {
      a.t += DT;
      if (a.t < a.T) { this.arrows[w++] = a; continue; }
      let best = 1e9, hit = -1;
      this.near(a.tx, a.ty, 1.7, (m, d2) => { if (d2 < best) { best = d2; hit = m; } });
      if (hit < 0) continue;
      const e = this.units[this.own[hit]];
      const front = Math.cos(wrap(this.ang[hit] - Math.atan2(a.y - a.ty, a.x - a.tx))) > .2;
      let p = .40 + (a.atk - e.k.armor - (front && !e.k.mounted && !e.k.range ? 2 : 0)) * .035;
      if (this.ter.at(a.tx, a.ty) === WOOD) p *= .5;
      if (this.rnd() < clamp(p, .05, .85)) this.hurt(hit, 1, a.unit, true);
    }
    this.arrows.length = w;
  }

  private flee(u: Unit, i: number, home: number) {
    let dx = (((i * 7919) % 100) / 100 - .5) * .7, dy = home;
    const l = Math.hypot(dx, dy); dx /= l; dy /= l;
    const v = u.k.run * (.9 + ((i * 31) % 20) / 100) * this.ter.speed(this.x[i], this.y[i], dx, dy, u.k.mounted);
    this.x[i] = clamp(this.x[i] + dx * v * DT, 1, W - 1); this.y[i] += dy * v * DT;
    this.ang[i] = Math.atan2(dy, dx);
    if (this.y[i] < 1 || this.y[i] > H - 1) {
      this.y[i] = clamp(this.y[i], 1, H - 1); this.st[i] = GONE;
      u.men.splice(u.men.indexOf(i), 1);
      if (!u.men.length) this.finish(u);
    }
  }

  private stepMorale() {
    const gens = this.units.filter(u => u.kid === 'general' && this.active(u));
    for (const u of this.units) {
      if (u.gone) continue;
      u.recent *= .94;
      let t = u.k.morale + this.moraleMod[u.side] - (1 - u.men.length / u.start) * 42 - Math.min(42, u.recent / u.start * 105);
      const g = gens.find(q => q.side === u.side);
      if (g && Math.hypot(g.cx - u.cx, g.cy - u.cy) < 90) t += 10;
      if (this.genDead[u.side]) t -= 10;
      let own = 0, foes = 0, fr = 0, er = 0, close = 1e9;
      u.flank = 0;
      for (const e of this.units) {
        if (e.gone || e === u) continue;
        const d = Math.hypot(e.cx - u.cx, e.cy - u.cy);
        if (d > 75) continue;
        if (e.side === u.side) { if (e.routing) { if (d < 60) fr++; } else if (d < 45) own += e.men.length * (e.k.mounted ? 1.8 : 1); continue; }
        if (e.routing) { er++; continue; }
        close = Math.min(close, d);
        if (d < 45) foes += e.men.length * (e.k.mounted ? 1.8 : 1);
        if (d < 32 && e.contact > 1 && u.contact > 1) {
          const c = Math.cos(wrap(Math.atan2(e.cy - u.cy, e.cx - u.cx) - u.ang));
          if (c < -.45) u.flank = 2; else if (c < .4 && u.flank < 1) u.flank = 1;
        }
      }
      own += u.men.length * (u.k.mounted ? 1.8 : 1);
      t -= [0, 8, 18][u.flank] + Math.min(15, fr * 5) - Math.min(12, er * 4) + (foes > own * 1.8 ? 8 : 0) + (u.stam < 25 ? 5 : 0);
      u.morale = clamp(u.morale + clamp(t - u.morale, -3.2, 1.1), 0, 100);
      if (!u.routing && (u.morale < 13 || u.men.length < u.start * .12)) {
        u.routing = true; u.order = { t: 'hold' }; u.fireAt = -1; u.contact = 0; u.melee = 0;
        u.shattered = u.rallies >= 1 || u.men.length < u.start * .3;
        for (const m of u.men) { this.foe[m] = -1; this.chg[m] = 0; }
        this.events.push({ t: 'rout', unit: u.id });
      } else if (u.routing && !u.shattered && u.morale > 27 && close > 70) {
        u.routing = false; u.rallies++; u.x = u.cx; u.y = u.cy; u.ang = u.side ? Math.PI / 2 : -Math.PI / 2; u.fast = 0;
        this.events.push({ t: 'rally', unit: u.id });
      }
    }
    const up = [0, 1].map(s => this.units.some(u => u.side === s && this.active(u)));
    if (!up[0] || !up[1]) this.winner = up[0] ? 0 : 1;
  }
  count(side: Side) { let n = 0, s = 0; for (const u of this.units) if (u.side === side) { s += u.start; n += u.men.length; } return [n, s]; }
  dead(u: Unit) { let d = 0; for (let i = 0; i < this.n; i++) if (this.own[i] === u.id && this.st[i] === DEAD) d++; return d; }
}
