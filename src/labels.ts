// Nazwy państw rozciągnięte wzdłuż ich ziem.
import { FACTIONS } from './factions.ts';
import { CELL, GRID, MAP, P } from './world.ts';
export interface Label { id: string; text: string; x: number; y: number; ang: number; len: number; hgt: number }
export function countryLabels(owner: string[]): Label[] {
  const out: Label[] = [];
  for (const f of FACTIONS) {
    // Największy spójny lądem kawałek państwa.
    const left = new Set(owner.flatMap((o, i) => o === f.id ? [i] : [])); let best: number[] = [], area = 0;
    while (left.size) { const s = left.values().next().value!, c = [s]; left.delete(s); for (let q = 0; q < c.length; q++) for (const n of P[c[q]].adj) if (left.delete(n)) c.push(n); const a = c.reduce((t, i) => t + P[i].area, 0); if (a > area) { area = a; best = c; } }
    if (!best.length) continue;
    const S = new Set(best); let n = 0, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0;
    for (let j = 0; j < MAP.grid.h; j += 2) for (let i = 0; i < MAP.grid.w; i += 2) if (S.has(GRID[j * MAP.grid.w + i])) { const x = i * CELL, y = j * CELL; n++; sx += x; sy += y; xx += x * x; yy += y * y; xy += x * y; }
    const x = sx / n, y = sy / n, a = xx / n - x * x, b = yy / n - y * y, c = xy / n - x * y, t = Math.sqrt(((a - b) / 2) ** 2 + c * c), l1 = (a + b) / 2 + t, l2 = (a + b) / 2 - t;
    let ang = .5 * Math.atan2(2 * c, a - b), long = Math.sqrt(l1), short = Math.sqrt(Math.max(1, l2));
    if (Math.abs(ang) > .75) { ang = Math.sign(ang) * .0; const w = Math.sqrt(a); long = Math.max(w, short); short = Math.sqrt(b) * .7; }
    out.push({ id: f.id, text: f.name, x, y, ang, len: long * 3.1, hgt: Math.max(30, short * 1.35) });
  }
  return out;
}
