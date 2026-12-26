// Malowane sceny oblężenia: głód, podkop i wyłom. Własny układ, bez wzorów z zewnątrz.
import { canvas, grad, soft } from './paint.ts';
import { brush, SH, SW } from './scenes.ts';
import { shade } from './soldiers.ts';
export type SiegeArt = 'glod' | 'podkop' | 'wylom';
const done = new Map<string, string>();
export function siegeScene(k: SiegeArt): HTMLCanvasElement {
  const cv = canvas(SW, SH), g = cv.getContext('2d')!, b = brush(g, k === 'glod' ? 31 : k === 'podkop' ? 57 : 83), S = '#b9ad93';
  if (k === 'glod') b.sky('#7d8ea6', '#d9cdb4', '#f1e2b8', 590, 120, '#fff0c4', 9); else if (k === 'podkop') b.sky('#27314f', '#a96f5a', '#f0a35e', 160, 200, '#ffc27a', 6); else b.sky('#59708f', '#d8b48f', '#ffd9a0', 420, 130, '#ffe6b0', 8);
  b.ridge(250, 50, k === 'podkop' ? '#6a5a66' : '#8f9c86', k === 'podkop' ? '#4e4350' : '#6f7f68'); b.field(292, k === 'podkop' ? '#7a6a44' : '#97994f', k === 'podkop' ? '#43381f' : '#5f6230', 300, '#ffe2a0');
  const y = 304, gap: [number, number] | null = k === 'wylom' ? [388, 486] : null; // miasto za murem
  for (const [x, h, w] of [[330, 74, 40], [392, 92, 34], [452, 66, 46], [520, 86, 38], [584, 70, 44], [648, 80, 34]] as const) { b.wall(x, y - 20, w, h, shade(S, .12)); b.fillP(`M${x - 5} ${y - 20 - h}L${x + w / 2} ${y - 48 - h}L${x + w + 5} ${y - 20 - h}Z`, grad(g, x, 0, x + w, 0, [[0, '#a4553a'], [1, '#6a2f20']])); b.win(x + w / 2 - 3, y - h + 4, 6, 14); }
  for (const [x, w] of gap ? [[276, gap[0] - 276], [gap[1], 744 - gap[1]]] : [[276, 468]]) { b.wall(x, y, w, 62, S); b.merlon(x, y - 60, w, S, 11); }
  for (const x of [276, 512, 744]) { soft(g, x, y + 4, 40, 9, '#160c05', .5); b.tower(x, y + 4, 23, 96, S); b.win(x - 3, y - 44, 6, 18); b.banner(x, y - 108, 24, '#2f5f86', .7); }
  if (gap) { // gruz w wyłomie i dym
    b.fillP(`M${gap[0] - 22} ${y + 16}L${gap[0] - 4} ${y - 34}L${gap[0] + 16} ${y - 14}L${gap[0] + 48} ${y - 4}L${gap[1] - 18} ${y - 18}L${gap[1] + 4} ${y - 40}L${gap[1] + 24} ${y + 16}Z`, grad(g, 0, y - 40, 0, y + 16, [[0, '#a3977c'], [1, '#5b5140']]));
    for (let i = 0; i < 90; i++) { const x = gap[0] - 26 + b.R() * (gap[1] - gap[0] + 52), v = y - 14 + b.R() * 40, r = 3 + b.R() * 8; soft(g, x + 2, v + r * .6, r * 1.5, r * .6, '#1c1006', .5); b.fillP(`M${x - r} ${v}L${x - r * .4} ${v - r}L${x + r * .7} ${v - r * .8}L${x + r} ${v + r * .2}L${x} ${v + r * .6}Z`, grad(g, x - r, v - r, x + r, v + r, [[0, '#dcd0b4'], [1, '#6d6350']])); }
    for (let i = 0; i < 16; i++) soft(g, 420 + b.R() * 70 + i * 3, y - 40 - i * 11, 34 + i * 3, 20 + i * 2, i % 3 ? '#6d6256' : '#c9b79c', .3);
  }
  const tent = (a: number, v: number, s: number, c: string) => { soft(g, a + 6 * s, v + 2, 54 * s, 8 * s, '#160c05', .5); const L = `M${a - 44 * s} ${v}L${a} ${v - 62 * s}L${a + 44 * s} ${v}Q${a} ${v + 8 * s} ${a - 44 * s} ${v}Z`; b.fillP(L, grad(g, a - 44 * s, 0, a + 44 * s, 0, [[0, shade(c, .28)], [.5, c], [1, shade(c, -.45)]])); b.fillP(`M${a - 9 * s} ${v + 4 * s}L${a} ${v - 40 * s}L${a + 10 * s} ${v + 4 * s}Z`, '#2a170d'); b.banner(a, v - 60 * s, 18 * s, '#a3303a', .6 * s); };
  for (const [a, v, s, c] of [[60, 344, .7, '#e6dbc0'], [140, 336, .6, '#c99a4a'], [214, 350, .72, '#e6dbc0'], [96, 388, 1, '#b8483c']] as const) tent(a, v, s, c);
  const beam = (x0: number, y0: number, x1: number, y1: number, w: number, c = '#6b4524') => { g.lineCap = 'round'; for (const [q, e, d] of [[w + 2, '#1c0f06', 0], [w, c, 0], [w * .35, '#b98a55', -w * .22]] as const) { g.strokeStyle = e; g.lineWidth = q; g.beginPath(); g.moveTo(x0 + d, y0 + d); g.lineTo(x1 + d, y1 + d); g.stroke(); } };
  const thrower = (x: number, v: number, s: number) => { soft(g, x, v + 3, 66 * s, 9 * s, '#160c05', .55); beam(x - 52 * s, v, x + 52 * s, v, 8 * s); beam(x - 34 * s, v, x, v - 74 * s, 7 * s); beam(x + 34 * s, v, x, v - 74 * s, 7 * s); beam(x - 40 * s, v - 28 * s, x + 74 * s, v - 124 * s, 7 * s, '#7d5430'); b.fillP(`M${x - 62 * s} ${v - 34 * s}h34v26h-34Z`.replace(/h34v26h-34/, `h${34 * s}v${26 * s}h${-34 * s}`), grad(g, 0, v - 34 * s, 0, v - 8 * s, [[0, '#8a5d33'], [1, '#4a2c14']])); g.strokeStyle = '#2a170d'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(x + 74 * s, v - 124 * s); g.quadraticCurveTo(x + 96 * s, v - 92 * s, x + 84 * s, v - 66 * s); g.stroke(); };
  thrower(k === 'podkop' ? 640 : 590, 378, .9); if (k !== 'podkop') thrower(250, 398, 1.05);
  const man = (a: number, v: number, q: number, spear = true) => { g.fillStyle = 'rgba(26,13,6,.86)'; g.beginPath(); g.ellipse(a, v - 9 * q, 4 * q, 9 * q, 0, 0, 7); g.arc(a, v - 21 * q, 3.4 * q, 0, 7); g.fill(); if (spear) { g.strokeStyle = 'rgba(26,13,6,.8)'; g.lineWidth = 1.3 * q; g.beginPath(); g.moveTo(a + 5 * q, v); g.lineTo(a + 8 * q, v - 38 * q); g.stroke(); } };
  if (k === 'podkop') { // przekrój: chodnik ze stemplami prowadzi pod mur
    b.fillP(`M150 ${SH}L166 398Q240 378 330 384Q470 372 560 380Q700 372 ${SW} 388V${SH}Z`, grad(g, 0, 376, 0, SH, [[0, '#6b4a2a'], [.3, '#4c321b'], [1, '#2c1b0e']]));
    for (let i = 0; i < 150; i++) { const x = 180 + b.R() * (SW - 180), v = 392 + b.R() * (SH - 392), r = 1.5 + b.R() * 4; g.fillStyle = b.R() < .5 ? 'rgba(190,150,100,.32)' : 'rgba(18,9,4,.4)'; g.beginPath(); g.ellipse(x, v, r * 1.5, r, 0, 0, 7); g.fill(); }
    const top = SH - 58; b.fillP(`M168 402Q200 ${top - 6} 260 ${top}H548Q566 ${top + 22} 548 ${SH - 10}H232Q180 ${SH - 20} 168 402Z`, grad(g, 180, 0, 560, 0, [[0, '#3a2412'], [.6, '#6a3f1a'], [1, '#2a170b']]));
    for (const x of [270, 330, 390, 450, 510]) { beam(x, SH - 11, x, top + 4, 6); beam(x - 18, top + 3, x + 18, top + 3, 6); } for (const x of [300, 420, 528]) { soft(g, x, top + 20, 44, 28, '#ffb04a', .5); b.fillP(`M${x - 4} ${top + 24}Q${x - 3} ${top + 14} ${x} ${top + 8}Q${x + 2} ${top + 14} ${x + 4} ${top + 24}Z`, '#fff0a8'); }
    for (const x of [315, 372, 436, 494, 540]) man(x, SH - 12, 1.1, false); for (const x of [532, 548]) beam(x, SH - 34, x + 14, SH - 22, 2.5, '#9a8f80');
  } else { const run = k === 'wylom'; for (let i = 0; i < (run ? 60 : 34); i++) { const row = Math.floor(i / 15), a = run ? 360 + i % 15 * 10 + row * 8 + Math.sin(i * 7) * 5 : 330 + i % 15 * 15 + Math.sin(i * 7) * 3, v = (run ? 338 : 372) + row * 17 + Math.cos(i * 5) * 2; man(a, v, .8 + (v - 330) / 120); } }
  if (k === 'glod') for (const [a, v] of [[172, 408], [420, 420]] as const) { soft(g, a, v - 8, 54, 36, '#ff9a3c', .5); b.fillP(`M${a - 9} ${v}Q${a - 7} ${v - 14} ${a} ${v - 28}Q${a + 3} ${v - 14} ${a + 9} ${v}Z`, '#ffb347'); b.fillP(`M${a - 4} ${v}Q${a - 3} ${v - 8} ${a} ${v - 15}Q${a + 3} ${v - 8} ${a + 4} ${v}Z`, '#fff2b0'); }
  b.end(k === 'podkop' ? '#ff9a5c' : '#ffdca0'); return cv;
}
export function siegeImg(k: SiegeArt) { let u = done.get(k); if (!u) done.set(k, u = siegeScene(k).toDataURL('image/jpeg', .84)); return u; }
