// Wspólny warsztat malarski: światło pada z lewej z góry, materiały mają fakturę, kontur jest cienki i w barwie przedmiotu.
import { rng } from './rng.ts';
export type G2 = CanvasRenderingContext2D;
export type Mat = 'cloth' | 'mail' | 'steel' | 'gold' | 'wood' | 'leather' | 'fur' | 'plain';
export const shade = (c: string, k: number) => '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))).toString(16).padStart(2, '0'); }).join('');
export const mix = (a: string, b: string, k: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export const rgba = (c: string, a: number) => `rgba(${[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join()},${a})`;
export const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const grad = (g: G2, x0: number, y0: number, x1: number, y1: number, s: [number, string][]) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [k, c] of s) q.addColorStop(k, c); return q; };
/** Miękka plama światła lub cienia. */
export function soft(g: G2, x: number, y: number, rx: number, ry: number, c: string, a: number) { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, rgba(c, a)); q.addColorStop(.5, rgba(c, a * .55)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
const tiles = new Map<string, HTMLCanvasElement>();
/** Kafle faktur: kolczuga, płótno, futro, słoje drewna. */
function tile(m: Mat) {
  const had = tiles.get(m); if (had) return had; const c = canvas(32, 32), g = c.getContext('2d')!, R = rng(m.length * 7 + 3); g.lineCap = 'round';
  if (m === 'mail') for (let y = 0; y < 9; y++) for (let x = -1; x < 9; x++) { const a = x * 4 + (y % 2) * 2, b = y * 4; g.lineWidth = 1.1; g.strokeStyle = 'rgba(12,14,18,.62)'; g.beginPath(); g.arc(a, b, 2, .2, 2.95); g.stroke(); g.lineWidth = .7; g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(a, b - .6, 1.9, .9, 2.4); g.stroke(); }
  if (m === 'cloth') { for (let i = 0; i < 32; i += 2) { g.fillStyle = `rgba(0,0,0,${.03 + R() * .05})`; g.fillRect(0, i, 32, 1); g.fillStyle = `rgba(255,255,255,${.02 + R() * .05})`; g.fillRect(i, 0, 1, 32); } }
  if (m === 'fur') for (let i = 0; i < 170; i++) { const x = R() * 32, y = R() * 32; g.strokeStyle = R() < .5 ? `rgba(20,10,4,${.2 + R() * .3})` : `rgba(255,235,205,${.12 + R() * .28})`; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 3, y + 3 + R() * 3); g.stroke(); }
  if (m === 'wood') for (let i = 0; i < 26; i++) { const y = R() * 32; g.strokeStyle = R() < .65 ? `rgba(30,14,4,${.12 + R() * .22})` : `rgba(255,220,170,${.1 + R() * .15})`; g.lineWidth = .5 + R(); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(10, y + R() * 2, 20, y - R() * 2, 32, y); g.stroke(); }
  if (m === 'leather') for (let i = 0; i < 90; i++) { g.fillStyle = R() < .6 ? `rgba(20,8,0,${.05 + R() * .14})` : `rgba(255,220,180,${.04 + R() * .1})`; g.beginPath(); g.arc(R() * 32, R() * 32, .5 + R() * 1.4, 0, 7); g.fill(); }
  tiles.set(m, c); return c;
}
/** Zamalowuje kształt materiałem. box: zakres x cieniowania, tex: skala faktury, line: grubość konturu. */
export function paint(g: G2, p: Path2D, c: string, m: Mat, box: [number, number], tex = .35, line = .7) {
  const [a, b] = box; g.fillStyle = m === 'steel' ? grad(g, a, 0, b, 0, [[0, shade(c, -.25)], [.22, shade(c, .55)], [.42, c], [.75, shade(c, -.5)], [1, shade(c, -.2)]]) : m === 'gold' ? grad(g, a, 0, b, 0, [[0, shade(c, -.4)], [.2, shade(c, .55)], [.36, c], [.55, shade(c, -.28)], [.7, shade(c, .3)], [1, shade(c, -.5)]]) : grad(g, a, 0, b, 0, [[0, shade(c, .24)], [.35, c], [1, shade(c, -.46)]]);
  g.fill(p); if (m !== 'plain' && m !== 'steel' && m !== 'gold') { const q = g.createPattern(tile(m), 'repeat')!; q.setTransform(new DOMMatrix([tex, 0, 0, tex, 0, 0])); g.fillStyle = q; g.fill(p); }
  if (line) { g.lineJoin = 'round'; g.lineWidth = line; g.strokeStyle = shade(c, -.76); g.stroke(p); }
}
type B4 = [number, number, number, number, number, number, number, number];
/** Pasma włosów lub sierści między dwiema krzywymi. */
export function strands(g: G2, a: B4, b: B4, n: number, c: string, w: number, seed: number, wob = 2) {
  const R = rng(seed); g.lineCap = 'round'; for (let i = 0; i < n; i++) { const t = (i + R()) / n, q = a.map((v, k) => v + (b[k] - v) * t + (k > 1 ? (R() - .5) * wob : 0)); g.strokeStyle = shade(c, (R() - .55) * .8 + (t < .4 ? .1 : -.12)); g.lineWidth = w * (.5 + R()); g.beginPath(); g.moveTo(q[0], q[1]); g.bezierCurveTo(q[2], q[3], q[4], q[5], q[6], q[7]); g.stroke(); }
}
export const GOLD = '#d9a336', STEEL = '#aeb6bd';
let grainC: HTMLCanvasElement | undefined;
/** Ziarno płótna na całym obrazie. */
export function grain(g: G2, w: number, h: number, a = .1) { if (!grainC) { grainC = canvas(256, 256); const q = grainC.getContext('2d')!, d = q.createImageData(256, 256), R = rng(5); for (let i = 0; i < d.data.length; i += 4) { const v = R() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = R() * 90; } q.putImageData(d, 0, 0); } g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(grainC, 'repeat')!; g.fillRect(0, 0, w, h); g.restore(); }
