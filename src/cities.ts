// Miasta na mapie: rendery 3D z atlasu. Budulec zależy od kultury ziemi, chorągiew i dachy od właściciela.
import { tint } from './art.ts';
import { canvas, GOLD, mix, shade } from './paint.ts';
import { CULT, type Cult } from './scenes.ts';
import { P, provAt, SEA, type Province } from './world.ts';
/** Kultura ziemi: po pierwotnym państwie, a na ziemiach niezależnych po wierze. */
export const landCult = (p: Province): Cult => CULT[p.owner] ?? (p.faith === 'pag' ? 'slav' : p.faith === 'ort' ? 'rus' : p.faith === 'cat' ? 'west' : 'isl');
const cache = new Map<string, HTMLCanvasElement>(), ROW: Cult[] = ['west', 'slav', 'nord', 'celt', 'rus', 'byz', 'ital', 'isl'];
export const CITY = { w: 264, h: 260, foot: .76 };
export function citySprite(fort: number, color: string, capital: boolean, cu: Cult) {
  const key = [fort, color, capital, cu].join(), hit = cache.get(key); if (hit) return hit; const c = canvas(CITY.w, CITY.h), g = c.getContext('2d')!; g.translate(0, 40);
  const ok = tint(g, 'cities', 'cities_m', mix(color, '#8a4a34', .18), Math.max(0, Math.min(4, Math.round(fort))) * 264, ROW.indexOf(cu) * 220, 264, 220);
  if (capital) { g.translate(132, -12); g.scale(2.1, 2.1); const p = new Path2D('M-9 7L-12 -6L-5 0L0 -9L5 0L12 -6L9 7Z'), q = g.createLinearGradient(-12, 0, 12, 0); q.addColorStop(0, '#a8741c'); q.addColorStop(.3, '#ffe9a0'); q.addColorStop(.6, GOLD); q.addColorStop(1, '#8a5a14'); g.fillStyle = q; g.strokeStyle = shade(GOLD, -.85); g.lineWidth = 1.700; g.lineJoin = 'round'; g.stroke(p); g.fill(p); g.fillStyle = '#a3182c'; g.beginPath(); g.arc(0, 2.500, 1.900, 0, 7); g.fill(); }
  if (ok) { if (cache.size > 300) cache.clear(); cache.set(key, c); } return c;
}

const ships = new Map<string, HTMLCanvasElement>();
/** Okręt z żaglem w barwie państwa. */
export function shipSprite(id: string, color: string) { const had = ships.get(id); if (had) return had; const c = canvas(240, 220), k = CULT[id] === 'nord' ? 0 : CULT[id] === 'isl' ? 2 : 1; if (tint(c.getContext('2d')!, 'ships', 'ships_m', color, k * 240, 0, 240, 220)) ships.set(id, c); return c; }
const off = new Map<number, [number, number]>();
/** Najbliższe wody przy porcie: pierwszy punkt poza lądem, z dala od brzegu. */
export function offshore(i: number): [number, number] {
  const had = off.get(i); if (had) return had; const p = P[i]; let best: [number, number] = [p.x + 60, p.y]; search: for (let r = 40; r < 420; r += 20) for (let k = 0; k < 20; k++) { const a = k * .314 + i, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; let ok = true; for (let q = 0; q < 8; q++) if (provAt(x + Math.cos(q * .785) * 38, y + Math.sin(q * .785) * 38) !== SEA) { ok = false; break; } if (ok && provAt(x, y) === SEA) { best = [x, y]; break search; } } off.set(i, best); return best;
}
