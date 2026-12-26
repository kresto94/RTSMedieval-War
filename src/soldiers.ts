// Figurki wojsk rysowane kodem. Każda patrzy w prawo, stopy w punkcie (0,0), wysokość pieszego ok. 34.
import type { UT } from './battle.ts';
const INK = '#241812', SKIN = '#e8b98c', STEEL = '#c9ced2', STEEL2 = '#8f999f', WOOD = '#8a5a30', LEATHER = '#7a4a2a';
export const shade = (c: string, k: number) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(k < 0 ? parseInt(c.slice(i, i + 2), 16) * (1 + k) : parseInt(c.slice(i, i + 2), 16) + (255 - parseInt(c.slice(i, i + 2), 16)) * k))).toString(16).padStart(2, '0')).join('');
/** step: faza kroku 0-1, hit: wychylenie broni 0-1. */
export function drawSoldier(g: CanvasRenderingContext2D, t: UT, col: string, step = 0, hit = 0) {
  g.lineJoin = g.lineCap = 'round'; const dark = shade(col, -.38);
  const poly = (p: number[], f: string, w = 1.6) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = f; g.fill(); g.strokeStyle = INK; g.lineWidth = w; g.stroke(); };
  const line = (p: number[], c: string, w: number) => { for (const [cc, ww] of [[INK, w + 1.8], [c, w]] as [string, number][]) { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.strokeStyle = cc; g.lineWidth = ww; g.stroke(); } };
  const disc = (x: number, y: number, r: number, f: string) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); };
  const sw = Math.sin(step * Math.PI * 2) * 3.4;
  const legs = () => { line([-2, -11, -2.5 - sw, 0], LEATHER, 2.6); line([2.5, -11, 3 + sw, 0], LEATHER, 2.6); };
  const body = (armor: string | null) => { poly([-5, -24, 5, -24, 7, -9, -7, -9], armor ?? col); if (armor) poly([-3.6, -24, 3.6, -24, 4.6, -9.5, -4.6, -9.5], col, 1.1); g.fillStyle = dark; g.fillRect(-6, -16, 12, 2); };
  const head = (k: 'bare' | 'cap' | 'kettle' | 'nasal' | 'helm' | 'turban') => {
    disc(1, -29, 4.7, SKIN); if (k === 'bare') { g.beginPath(); g.arc(.4, -30, 4.8, 2.9, 6.1); g.lineTo(-4, -28); g.closePath(); g.fillStyle = '#6b4423'; g.fill(); g.stroke(); }
    if (k === 'cap') poly([-4.6, -30, -4, -34, 1, -36, 5.5, -33, 6, -30], '#9a6b3c'); if (k === 'kettle') { poly([-3.8, -31, -2.6, -35, 1, -36.5, 4.6, -35, 5.8, -31], STEEL); line([-6, -31, 8, -31], STEEL, 1.4); }
    if (k === 'nasal') { poly([-4.4, -29.5, -3.4, -34, 1, -38, 5.4, -34, 6.2, -29.5], STEEL); g.beginPath(); g.moveTo(4.5, -31); g.lineTo(4.8, -26.500); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke(); }
    if (k === 'helm') { poly([-4.6, -24.500, -4.6, -34, 1, -36.5, 6.8, -34, 6.8, -25, 1, -23.500], STEEL); g.beginPath(); g.moveTo(2, -30); g.lineTo(6.500, -30); g.strokeStyle = INK; g.lineWidth = 1.7; g.stroke(); } if (k === 'turban') { disc(.6, -33, 5, shade(col, .72)); }
  };
  const kite = (x: number, y: number) => { g.beginPath(); g.moveTo(x - 5, y - 6); g.quadraticCurveTo(x, y - 10, x + 5, y - 6); g.quadraticCurveTo(x + 5, y + 4, x, y + 12); g.quadraticCurveTo(x - 5, y + 4, x - 5, y - 6); g.fillStyle = col; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.7; g.stroke(); g.beginPath(); g.moveTo(x, y - 7.500); g.lineTo(x, y + 9); g.moveTo(x - 4.500, y - 2); g.lineTo(x + 4.500, y - 2); g.strokeStyle = '#fff4e0'; g.lineWidth = 1.7; g.stroke(); };
  const horse = (c: string, cloth: boolean) => {
    const q = Math.sin(step * Math.PI * 2) * 5; for (const [x, d] of [[-12, q], [-8, -q], [9, -q], [13, q]]) line([x, -13, x + d * .6, -6, x + d, 0], shade(c, -.25), 2.8);
    g.beginPath(); g.moveTo(-17, -20); g.quadraticCurveTo(-24, -18, -23, -7); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.strokeStyle = shade(c, -.4); g.lineWidth = 2.8; g.stroke();
    g.beginPath(); g.moveTo(-17, -20); g.quadraticCurveTo(-18, -10, -10, -10); g.lineTo(10, -10); g.quadraticCurveTo(16, -12, 17, -20); g.lineTo(23, -31); g.lineTo(29, -26); g.lineTo(31, -29); g.lineTo(27, -36); g.lineTo(22, -38); g.lineTo(21, -41); g.lineTo(18, -37); g.quadraticCurveTo(12, -31, 9, -24); g.quadraticCurveTo(0, -20, -17, -20); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.7; g.stroke();
    if (cloth) { poly([-17, -21, 14, -23, 17, -8, 11, -5, 5, -8, -1, -5, -7, -8, -13, -5, -18, -9], col); g.strokeStyle = '#fff4e0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-16.500, -11); g.lineTo(15.500, -11); g.stroke(); } disc(25.500, -32.500, .5, INK); };
  const ride = (f: () => void) => { g.save(); g.translate(-2, -14); line([1, -9, 4, 2], LEATHER, 2.8); f(); g.restore(); };
  if (t === 'levy') { legs(); body('#b89465'); head('cap'); line([5 + hit * 6, -19, 5 + hit * 6 + 8, -40 + hit * 14], WOOD, 1.8); const x = 13 + hit * 6, y = -40 + hit * 14; line([x - 3, y - 6, x, y, x + 4, y - 5], STEEL, 1.4); line([x, y, x + .6, y - 7], STEEL, 1.4); line([-1, -21, 6 + hit * 6, -20], '#b89465', 2.8); }
  if (t === 'spear') { legs(); body(null); head('nasal'); const a = hit * 5; line([-8 + a, -10, 21 + a, -36 + hit * 12], WOOD, 1.8); poly([19 + a, -35 + hit * 12, 26 + a, -41 + hit * 13, 23 + a, -32 + hit * 12], STEEL); kite(5, -17); }
  if (t === 'axe') { legs(); body(STEEL2); head('nasal'); g.save(); g.translate(5, -19); g.rotate(-.25 + hit * 1.35); line([0, 5, 0, -21], WOOD, 2); poly([1, -22, 9, -25, 11, -17, 8, -11, 1, -14], STEEL); g.restore(); line([-2, -22, 6, -18], STEEL2, 2.8); }
  if (t === 'bow') { legs(); body(null); head('cap'); poly([-8, -25, -4, -26, -5, -14, -9, -14], LEATHER); line([1, -21, 9, -21], col, 2.6); g.beginPath(); g.arc(4, -21, 12, -1.15, 1.15); g.strokeStyle = INK; g.lineWidth = 3.6; g.stroke(); g.strokeStyle = WOOD; g.lineWidth = 1.900; g.stroke(); g.beginPath(); g.moveTo(8.900, -32); g.lineTo(9 - hit * 9, -21); g.lineTo(8.900, -10); g.strokeStyle = '#fff4e0'; g.lineWidth = 1; g.stroke(); if (hit > .1) line([9 - hit * 9, -21, 21 - hit * 6, -21], WOOD, .8); }
  if (t === 'xbow') { legs(); body(STEEL2); head('kettle'); line([1, -21, 9, -19], STEEL2, 2.8); line([2, -20, 20, -20], WOOD, 2.6); g.beginPath(); g.moveTo(16, -29); g.quadraticCurveTo(22, -20, 16, -11); g.strokeStyle = INK; g.lineWidth = 3.8; g.stroke(); g.strokeStyle = STEEL; g.lineWidth = 2; g.stroke(); }
  if (t === 'light') { horse('#a8713f', false); ride(() => { body(null); head('kettle'); line([-6 + hit * 6, -13, 25 + hit * 6, -28 + hit * 12], WOOD, 1.7); poly([23 + hit * 6, -28 + hit * 12, 30 + hit * 6, -31 + hit * 13, 26 + hit * 6, -24 + hit * 12], STEEL); disc(4, -17, 6, col); disc(4, -17, 1.6, STEEL); }); }
  if (t === 'harch') { horse('#d9c4a0', false); ride(() => { body(null); head('turban'); line([1, -21, 9, -21], col, 2.6); g.beginPath(); g.moveTo(9, -33); g.quadraticCurveTo(17, -27, 12, -21); g.quadraticCurveTo(17, -15, 9, -9); g.strokeStyle = INK; g.lineWidth = 3.6; g.stroke(); g.strokeStyle = WOOD; g.lineWidth = 1.900; g.stroke(); g.beginPath(); g.moveTo(9, -33); g.lineTo(9 - hit * 8, -21); g.lineTo(9, -9); g.strokeStyle = '#fff4e0'; g.lineWidth = 1; g.stroke(); }); }
  if (t === 'knight') { horse('#5a4032', true); ride(() => { body(STEEL); head('helm'); const y = -30 + hit * 13; line([-9 + hit * 4, -16, 36 + hit * 4, y], WOOD, 2.2); poly([33 + hit * 4, y - 1.500, 41 + hit * 4, y - 1.500 + hit * 2, 34 + hit * 4, y + 3], STEEL); poly([22, -26 + hit * 9, 14, -31 + hit * 6, 15, -23 + hit * 6], col, 1.2); kite(3, -17); }); }
  if (t === 'siege') { disc(-14, -5, 5.500, WOOD); disc(14, -5, 5.500, WOOD); poly([-20, -12, 20, -12, 20, -7, -20, -7], '#a87b4a'); line([-12, -12, 0, -36], WOOD, 3); line([12, -12, 0, -36], WOOD, 3); g.save(); g.translate(0, -36); g.rotate(.62 - hit * 1.5); line([-28, 0, 15, 0], '#a87b4a', 2.6); poly([11, 0, 21, 0, 20, 10, 12, 10], STEEL2); g.beginPath(); g.moveTo(-28, 0); g.lineTo(-31, 9); g.strokeStyle = INK; g.lineWidth = 1.500; g.stroke(); disc(-31, 10, 3, STEEL2); g.restore(); disc(0, -36, 2, STEEL); }
}
const cache = new Map<string, HTMLCanvasElement>();
export const SPR = 96, FOOT = 74;
/** Gotowa klatka do bitwy. flip: patrzy w lewo. */
export function sprite(t: UT, col: string, step: number, hit: number, flip: boolean) {
  const key = [t, col, step, hit, flip].join(), had = cache.get(key); if (had) return had; const c = document.createElement('canvas'); c.width = c.height = SPR * 2; const g = c.getContext('2d')!; g.scale(2, 2); g.translate(SPR / 2, FOOT); if (flip) g.scale(-1, 1); drawSoldier(g, t, col, step / 4, hit / 2); if (cache.size > 900) cache.clear(); cache.set(key, c); return c;
}
const urls = new Map<string, string>();
/** Obrazek na kartę oddziału. */
export function portrait(t: UT, col: string) { const key = t + col, had = urls.get(key); if (had) return had; const c = document.createElement('canvas'); c.width = 132; c.height = 120; const g = c.getContext('2d')!, big = t === 'knight' || t === 'light' || t === 'harch' || t === 'siege'; g.translate(big ? 58 : 62, 112); g.scale(big ? 1.72 : 2.5, big ? 1.72 : 2.5); drawSoldier(g, t, col, .12, 0); const u = c.toDataURL(); urls.set(key, u); return u; }
