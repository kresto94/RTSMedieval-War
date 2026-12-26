// Malowane tarcze rodów możnych. Kształt zależy od kultury, godło i podział pola od numeru rodu.
import { iconPath, type IconId } from './arms.ts';
import { canvas, grad, rgba, shade, soft, type G2 } from './paint.ts';
import { rng } from './rng.ts';
import { CULT } from './scenes.ts';
const CH: Record<string, IconId[]> = { slav: ['bear-head', 'boar', 'raven', 'horseshoe', 'oak-leaf', 'bull-horns', 'broadsword', 'sun', 'swan', 'pine-tree'], nord: ['wolf-head', 'raven', 'drakkar', 'crossed-axes', 'bear-head', 'pine-tree', 'hunting-horn'], isl: ['crescent-blade', 'star-formation', 'horse-head', 'sun', 'moon', 'broadsword', 'hawk-emblem'], lat: ['deer-head', 'tower-flag', 'rose', 'scallop', 'hawk-emblem', 'clover', 'hunting-horn', 'boar', 'wolf-head', 'swan', 'sun'] };
const FIELD = ['#8f1f2c', '#214a8c', '#1f6a42', '#2b2523', '#6a2d78', '#a3581f', '#17686b', '#7a3b22'], METAL = ['#e0b04a', '#e9e4d6'];
const cache = new Map<string, string>();
/** Rysuje tarczę w polu 120×144. */
export function drawHouse(g: G2, id: number, f: string) {
  const r = rng(id * 7919 + 17), cu = CULT[f] ?? 'west', bag = CH[cu === 'nord' ? 'nord' : cu === 'isl' ? 'isl' : cu === 'slav' || cu === 'rus' || cu === 'byz' ? 'slav' : 'lat'], round = cu === 'nord' || cu === 'isl', c1 = FIELD[id * 3 % 8], c2 = METAL[Math.floor(r() * 2)], alt = FIELD[(id * 3 + 2 + Math.floor(r() * 4)) % 8], div = Math.floor(r() * 6), ch = bag[id % bag.length];
  const S = round ? new Path2D('M60 18a54 54 0 1 0 .01 0z') : cu === 'slav' || cu === 'rus' || cu === 'byz' ? new Path2D('M60 6C88 6 104 24 102 48C99 86 80 120 60 138C40 120 21 86 18 48C16 24 32 6 60 6Z') : new Path2D('M12 10H108V64C108 102 84 126 60 138C36 126 12 102 12 64Z');
  soft(g, 60, 134, 48, 8, '#000000', .35); g.save(); g.clip(S); g.fillStyle = grad(g, 0, 0, 120, 144, [[0, shade(c1, .2)], [1, shade(c1, -.25)]]); g.fillRect(0, 0, 120, 144);
  const zone = new Path2D(['M60 0H120V144H60Z', 'M0 0H120V50H0Z', 'M0 0L30 0L120 108V144L90 144L0 36Z', 'M60 60L120 144H0Z', '', 'M0 0H60V72H0ZM60 72H120V144H60Z'][div]); g.fillStyle = grad(g, 0, 0, 120, 144, [[0, shade(alt, .25)], [1, shade(alt, -.2)]]); g.fill(zone); g.strokeStyle = rgba('#000000', .35); g.lineWidth = 1.5; g.stroke(zone);
  for (let i = 0; i < 26; i++) { g.strokeStyle = rgba(r() < .5 ? '#000000' : '#ffffff', .05 + r() * .06); g.lineWidth = .5 + r(); const x = r() * 120, y = r() * 144; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 - r() * 12, y + 10 + r() * 22); g.stroke(); } // rysy na drewnie i skórze
  const p = new Path2D(iconPath(ch)), k = (round ? 68 : 66) / 512, cy = round ? 72 : 62; for (const [dx, dy, col] of [[2, 3, rgba('#000000', .5)], [-.8, -1, shade(c2, .6)], [0, 0, '']] as const) { g.save(); g.translate(60 - 256 * k + dx, cy - 256 * k + dy); g.scale(k, k); g.fillStyle = col || grad(g, 0, 0, 512, 512, [[0, shade(c2, .3)], [.55, c2], [1, shade(c2, -.35)]]); g.fill(p); g.restore(); }
  soft(g, 38, 34, 46, 34, '#ffffff', .28); soft(g, 96, 124, 60, 50, '#000000', .35); g.restore();
  g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#24150d'; g.stroke(S); g.lineWidth = 5.500; g.strokeStyle = grad(g, 10, 0, 110, 140, [[0, '#f6dc97'], [.4, '#b98a35'], [1, '#6a4716']]); g.stroke(S);
  const pt = round ? Array.from({ length: 8 }, (_, i) => [60 + 54 * Math.cos(i * Math.PI / 4), 72 + 54 * Math.sin(i * Math.PI / 4)]) : [[60, 6]]; if (round) for (const [x, y] of pt) { g.fillStyle = '#24150d'; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); g.fillStyle = '#f2d48a'; g.beginPath(); g.arc(x - .6, y - .8, 2.2, 0, 7); g.fill(); }
}
export function houseImg(id: number, f: string) { const k = f + id; let u = cache.get(k); if (!u) { const c = canvas(180, 216), g = c.getContext('2d')!; g.scale(1.5, 1.5); drawHouse(g, id, f); cache.set(k, u = c.toDataURL()); } return u; }
