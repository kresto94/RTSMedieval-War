// Nazwy państw: każda szuka miejsca i kąta, przy których najwięcej liter mieści się na własnej ziemi.
import { FACTIONS } from './factions.ts';
import { CELL, GRID, MAP, P } from './world.ts';
export interface Label { id: string; text: string; x: number; y: number; ang: number; len: number; hgt: number }
const STEP = 10, ANG = [0, -.18, .18, -.36, .36, -.56, .56];
/** Szerokość napisu w wysokościach litery, z zapasem na odstępy. */
export const wide = (t: string) => t.length * .56 + .5;
export function countryLabels(owner: string[]): Label[] {
  const W = MAP.grid.w, H = MAP.grid.h, out: Label[] = [];
  for (const f of FACTIONS) {
    // Największy spójny lądem kawałek państwa.
    const left = new Set(owner.flatMap((o, i) => o === f.id ? [i] : [])); let best: number[] = [], area = 0;
    while (left.size) { const s = left.values().next().value!, c = [s]; left.delete(s); for (let q = 0; q < c.length; q++) for (const n of P[c[q]].adj) if (left.delete(n)) c.push(n); const a = c.reduce((t, i) => t + P[i].area, 0); if (a > area) { area = a; best = c; } }
    if (!best.length) continue; const S = new Set(best), asp = wide(f.name);
    const own = (x: number, y: number) => { const i = x / CELL | 0, j = y / CELL | 0; return i >= 0 && j >= 0 && i < W && j < H && S.has(GRID[j * W + i]); };
    // Obok stolicy zwykle stoi chorągiew armii, więc napis woli ją ominąć.
    const hit = (x: number, y: number, a: number, w: number, h: number) => { const dx = bx - x, dy = by - y, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); return Math.abs(u) < w + 40 && Math.abs(v) < h * .5 + 50; };
    const run = (x: number, y: number, dx: number, dy: number) => { let n = 0; while (n < 150 && own(x + dx * (n + 1) * STEP, y + dy * (n + 1) * STEP)) n++; return n * STEP; };
    const cap = P.find(p => p.name === f.capital)!, bx = cap.x + 75, by = cap.y - 35; let top = 0, L: Label | null = null; const g = area > 250000 ? 12 : 6;
    for (let j = 0; j < H; j += g) for (let i = 0; i < W; i += g) { if (!S.has(GRID[j * W + i])) continue; const x = i * CELL, y = j * CELL;
      for (const a of ANG) { const c = Math.cos(a), s = Math.sin(a), half = Math.min(run(x, y, c, s), run(x, y, -c, -s)) + STEP / 2; if (half * 2 / asp <= top) continue;
        // Wysokość: najwęższe miejsce pasa pod napisem, sprawdzane w pięciu punktach.
        let h = 1e9; for (const q of [-.8, -.4, 0, .4, .8]) { const u = x + c * half * q, v = y + s * half * q; h = Math.min(h, (Math.min(run(u, v, -s, c), run(u, v, s, -c)) + STEP / 2) * 2); if (h <= top) break; }
        const size = Math.min(half * 2 / asp, h * .9) * (1 - Math.abs(a) * .25) * (hit(x, y, a, Math.min(half * 2, h * .9 * asp) / 2, Math.min(half * 2 / asp, h * .9)) ? .62 : 1); if (size > top) { top = size; L = { id: f.id, text: f.name, x, y, ang: a, len: half * 2, hgt: h * .9 }; } } }
    if (L) out.push(L);
  }
  return out;
}
