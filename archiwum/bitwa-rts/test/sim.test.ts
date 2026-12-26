import assert from 'node:assert/strict'; import test from 'node:test';
import { Sim, type Unit } from '../src/sim.ts'; import { duel } from '../tools/balance.ts';
/** Izolowany pojedynek dwóch oddziałów na płaskim polu. */
function arena(seed: number, a: string, b: string, set: (s: Sim, A: Unit, B: Unit) => void, sec = 60) {
  const s = new Sim(['pol', 'teu'], 'fields', seed); s.ter.h.fill(0); s.ter.cover.fill(0);
  const A = s.units.find(u => u.side === 0 && u.kid === a)!, B = s.units.find(u => u.side === 1 && u.kid === b)!;
  for (const u of s.units) if (u !== A && u !== B) { for (const m of u.men) s.st[m] = 2; u.men = []; u.gone = true; }
  set(s, A, B); for (let i = 0; i < sec * 20 && s.winner < 0; i++) s.step(); return { s, A, B };
}
const avg = (f: (seed: number) => number) => { let t = 0; for (let i = 1; i <= 12; i++) t += f(i); return t / 12; };
test('ta sama partia daje ten sam wynik', () => { const a = duel(['pol', 'teu'], 'hills', 5), b = duel(['pol', 'teu'], 'hills', 5); assert.equal(a.tick, b.tick); assert.deepEqual([...a.x], [...b.x]); });
test('szarża w plecy włóczników jest dużo skuteczniejsza niż na włócznie', () => {
  const kills = (ang: number) => avg(sd => arena(sd, 'knight', 'spear', (s, A, B) => { s.place(B, 320, 200, ang); s.place(A, 320, 320, -Math.PI / 2); s.attack(A, B.id, true); }, 14).A.kills);
  const back = kills(-Math.PI / 2), front = kills(Math.PI / 2); assert.ok(back > front * 1.8, `tył ${back}, przód ${front}`);
});
test('topornicy biją włóczników w zwarciu', () => { const w = avg(sd => arena(sd, 'axe', 'spear', (s, A, B) => { s.place(A, 320, 250, -Math.PI / 2); s.place(B, 320, 220, Math.PI / 2); s.attack(A, B.id); s.attack(B, A.id); }, 200).s.winner === 0 ? 1 : 0); assert.ok(w > .55, String(w)); });
test('las osłania przed strzałami', () => { const k = (c: number) => avg(sd => arena(sd, 'bow', 'spear', (s, A, B) => { s.ter.cover.fill(c); s.place(A, 320, 300, -Math.PI / 2); s.place(B, 320, 210, Math.PI / 2); }, 40).A.kills); const o = k(0), w = k(1); assert.ok(o > 3 && o > w * 1.4, `${o} ${w}`); });
test('oddział dochodzi na miejsce i staje frontem', () => { const { A } = arena(1, 'spear', 'xbow', (s, A, B) => { s.place(B, 40, 20, 0); B.holdFire = true; s.place(A, 500, 400, -Math.PI / 2); s.move(A, 420, 330, 0); }, 40); assert.ok(Math.hypot(A.cx - 420, A.cy - 330) < 4); assert.ok(Math.abs(A.ang) < .1); assert.equal(A.order.t, 'hold'); });
test('nikt nie ma błędnej pozycji i każda bitwa się kończy', () => { for (const m of ['fields', 'hills', 'marsh'] as const) for (let i = 0; i < 4; i++) { const s = duel(['pol', 'teu'], m, i); assert.ok(s.x.every(Number.isFinite) && s.y.every(Number.isFinite)); assert.ok(s.winner >= 0, m + i); } });
