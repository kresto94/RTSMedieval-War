// Miasta na mapie, malowane tym samym pędzlem co widoki państw. Budulec zależy od kultury ziemi, chorągiew i dachy od właściciela.
import { canvas, GOLD, mix, shade, soft } from './paint.ts';
import { brush, CULT, type Cult } from './scenes.ts';
import type { Province } from './world.ts';
/** Kultura ziemi: po pierwotnym państwie, a na ziemiach niezależnych po wierze. */
export const landCult = (p: Province): Cult => CULT[p.owner] ?? (p.faith === 'pag' ? 'slav' : p.faith === 'ort' ? 'rus' : p.faith === 'cat' ? 'west' : 'isl');
const cache = new Map<string, HTMLCanvasElement>();
export function citySprite(fort: number, color: string, capital: boolean, cu: Cult) {
  const key = [fort, color, capital, cu].join(); const hit = cache.get(key); if (hit) return hit;
  const c = canvas(288, 240), g = c.getContext('2d')!; g.scale(2.4, 2.4); g.translate(60, 84); const b = brush(g, fort * 13 + cu.length * 5 + cu.charCodeAt(0)), wood = cu === 'slav' || cu === 'nord' || cu === 'rus' || cu === 'celt', isl = cu === 'isl', dom = isl || cu === 'byz' || cu === 'rus';
  const st = { west: '#cfc3a8', ital: '#e0c39a', byz: '#d8a888', isl: '#d6a874', rus: '#e6d2b2', slav: '#cdbb9c', nord: '#a8a090', celt: '#a29c90' }[cu], roof = mix(color, cu === 'nord' || cu === 'celt' ? '#6b5236' : '#8a4a34', .22), low = wood ? '#8a6240' : st, lt = wood ? 'log' as const : isl ? 'mud' as const : 'stone' as const;
  soft(g, 4, 2, 24 + fort * 8, 8, '#1c0f06', .6);
  const rim = (fn: () => void) => { g.save(); g.shadowColor = 'rgba(24,12,6,.85)'; g.shadowBlur = 2.4; fn(); g.restore(); };
  const house = (x: number, y: number, w: number, h: number) => { b.wall(x - w, y, w * 2, h, low, lt); if (isl) b.merlon(x - w, y - h, w * 2, low, 3); else b.roof(x - w, y - h, w * 2, h * .95, roof, 3); g.fillStyle = '#23130b'; g.fillRect(x - 1.300, y - h * .55, 2.600, h * .55); };
  const tow = (x: number, y: number, w: number, h: number, r = true) => { b.wall(x - w, y, w * 2, h, r && wood && fort < 2 ? low : st, r && wood && fort < 2 ? 'log' : isl ? 'mud' : 'stone'); if (r && !isl && cu !== 'byz') b.cone(x, y - h, w, w * 2, roof); else b.merlon(x - w - 1, y - h, w * 2 + 2, st, 3.600); g.fillStyle = '#23130b'; g.fillRect(x - .9, y - h * .7, 1.800, 5); };
  const wall = (w: number, h: number) => { b.wall(-w, 1, w * 2, h, st, isl ? 'mud' : 'stone'); b.merlon(-w, 1 - h, w * 2, st, 3.600); b.win(0, 1, 4.200, h * .72, false, isl); };
  const hall = (r: number, y: number, h: number) => { if (dom) { b.wall(-r, y, r * 2, h, st); b.dome(0, y - h, r, cu === 'rus' ? GOLD : isl ? mix(color, '#d8c49a', .35) : '#8b98a2', cu === 'rus' ? 1.050 : .9, isl ? 'c' : 'x'); } else { b.wall(-r, y, r * 2, h, st); b.roof(-r, y - h, r * 2, h * .7, roof, 3); b.wins(-r * .5, y - h * .3, 3, r * .5, 1.300, h * .5, true); } };
  rim(() => {
    if (fort <= 0) { house(-10, -4, 7, 8); house(9, 1, 8, 9); if (cu !== 'isl') b.oak(22, 1, 15, '#5d7a38'); else b.palm(22, 1, 20); }
    else if (fort <= 1) { house(-15, -2, 7, 8); tow(0, -3, 6.500, 23); house(15, 1, 8, 9); if (wood) b.palis(-24, 25, 4, 7); }
    else if (fort <= 2) { hall(9, -7, 22); wall(23, 13); tow(-24, 1, 6, 19); tow(24, 1, 6, 19); }
    else if (fort <= 3) { hall(12, -9, 25); tow(16, -9, 5, 32); wall(29, 15); tow(-30, 1, 7, 25); tow(30, 1, 7, 25); tow(-15, 1, 5, 20, false); }
    else { hall(16, -11, 28); tow(-21, -11, 5.500, 35); tow(21, -11, 5.500, 35); wall(36, 17); tow(-37, 1, 8, 28); tow(37, 1, 8, 28); tow(-18, 1, 6, 23, false); tow(18, 1, 6, 23, false); }
    b.banner(fort <= 0 ? 0 : fort <= 1 ? 0 : fort <= 3 ? -29 : -36, fort <= 0 ? -4 : fort <= 1 ? -34 : fort <= 2 ? -27 : fort <= 3 ? -34 : -39, 15, color, .42);
  });
  if (capital) { g.translate(0, -73); const p = new Path2D('M-9 7L-12 -6L-5 0L0 -9L5 0L12 -6L9 7Z'); const q = g.createLinearGradient(-12, 0, 12, 0); q.addColorStop(0, '#a8741c'); q.addColorStop(.3, '#ffe9a0'); q.addColorStop(.6, GOLD); q.addColorStop(1, '#8a5a14'); g.fillStyle = q; g.strokeStyle = shade(GOLD, -.8); g.lineWidth = 1.600; g.lineJoin = 'round'; g.fill(p); g.stroke(p); g.fillStyle = '#a3182c'; g.beginPath(); g.arc(0, 2.500, 1.900, 0, 7); g.fill(); }
  if (cache.size > 300) cache.clear(); cache.set(key, c); return c;
}
