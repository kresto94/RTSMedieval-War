// Malowany widok pracowni uczonych, własny, w stylu pozostałych scen.
import { canvas, grad, shade, soft } from './paint.ts';
import { brush, SH, SW } from './scenes.ts';
let url = '';
export function loreScene() {
  const cv = canvas(SW, SH), g = cv.getContext('2d')!, b = brush(g, 777);
  g.fillStyle = grad(g, 0, 0, 0, SH, [[0, '#24160f'], [1, '#4a2d1b']]); g.fillRect(0, 0, SW, SH); b.wall(0, 330, SW, 330, '#8a7152', 'stone', .3);
  // okno z widokiem na miasto
  g.save(); const W = new Path2D('M300 262V120Q300 50 400 26Q500 50 500 120V262Z'); g.clip(W); b.sky('#5f8fc4', '#d8d6c4', '#ffe3a6', 440, 90, '#fff2bc', 4); b.ridge(214, 34, '#93a781', '#6f8a55'); for (const [x, h] of [[322, 60], [360, 88], [408, 70], [452, 96]]) b.tower(x, 262, 10, h, '#d3c19a', '#9c4632'); g.restore();
  g.strokeStyle = '#c3aa7c'; g.lineWidth = 12; g.stroke(W); g.strokeStyle = '#3a2617'; g.lineWidth = 3; for (const x of [350, 400, 450]) { g.beginPath(); g.moveTo(x, 36); g.lineTo(x, 262); g.stroke(); } for (const y of [110, 170, 224]) { g.beginPath(); g.moveTo(302, y); g.lineTo(498, y); g.stroke(); }
  // regały z księgami
  const C = ['#8e2430', '#2f5a52', '#c08a35', '#5b3a66', '#7a4a25', '#34507a', '#a9713f']; let n = 0; for (const x of [16, 556]) { g.fillStyle = grad(g, x, 0, x + 228, 0, [[0, '#5d3a20'], [1, '#2c190c']]); g.fillRect(x, 34, 228, 300); for (let r = 0; r < 4; r++) { const y = 104 + r * 72; g.fillStyle = '#170c06'; g.fillRect(x + 10, y - 62, 208, 62); let q = x + 13; while (q < x + 206) { const w = 9 + n * 7 % 9, h = 38 + n * 13 % 20, c = C[n * 5 % 7]; n++; if (n % 11 === 0) { q += 14; continue; } g.fillStyle = grad(g, q, 0, q + w, 0, [[0, shade(c, .28)], [.5, c], [1, shade(c, -.5)]]); g.fillRect(q, y - h, w, h); g.fillStyle = '#e3bd62'; g.fillRect(q + 1, y - h + 7, w - 2, 2); g.fillRect(q + 1, y - 9, w - 2, 1.5); q += w + 1; } g.fillStyle = grad(g, 0, y, 0, y + 9, [[0, '#8a5a31'], [1, '#3a2110']]); g.fillRect(x + 4, y, 220, 9); } }
  soft(g, 400, 300, 330, 150, '#ffdf9a', .32);
  // stół
  b.fillP(`M90 340H710L770 ${SH}H30Z`, grad(g, 0, 336, 0, SH, [[0, '#a06a38'], [.5, '#6e431f'], [1, '#3a200d']])); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(35,16,5,${.12 + i % 4 * .05})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(80 - i % 5 * 9, 346 + i * 3.7); g.lineTo(720 + i % 6 * 7, 345 + i * 3.7); g.stroke(); }
  // otwarta księga
  soft(g, 396, 414, 140, 16, '#1a0c04', .6); for (const s of [-1, 1]) { b.fillP(`M400 404Q${400 + s * 50} 384 ${400 + s * 122} 398L${400 + s * 106} 346Q${400 + s * 46} 334 400 352Z`, grad(g, 400, 0, 400 + s * 122, 0, [[0, '#c9b083'], [.2, '#f8ecce'], [1, '#e2cfa3']])); g.strokeStyle = 'rgba(70,40,22,.6)'; g.lineWidth = 1.5; for (let r = 0; r < 6; r++) { const y = 354 + r * 7; g.beginPath(); g.moveTo(400 + s * 16, y + 3); g.quadraticCurveTo(400 + s * 54, y - 7, 400 + s * (92 + r * 2), y); g.stroke(); } } b.fillP('M312 352l20 -5l4 17l-20 5Z', '#b3242f');
  // sfera: trzy obręcze
  soft(g, 200, 398, 60, 9, '#1a0c04', .6); g.lineWidth = 5; for (const [rx, ry, a] of [[50, 50, 0], [50, 17, .4], [50, 17, -.7]]) { g.strokeStyle = grad(g, 150, 280, 250, 370, [[0, '#ffe49a'], [.5, '#c28e35'], [1, '#6a4312']]); g.beginPath(); g.ellipse(200, 322, rx, ry, a, 0, 6.3); g.stroke(); } soft(g, 200, 322, 13, 13, '#ffe9a8', .9); b.fillP('M194 372H206L212 390H230V398H170V390H188Z', '#9a6a26');
  // świeca i kałamarz z piórem
  soft(g, 612, 306, 120, 100, '#ffb650', .5); b.fillP('M600 394V332H622V394Z', grad(g, 600, 0, 622, 0, [[0, '#fff6dc'], [1, '#c9ac78']])); b.fillP('M611 330Q598 314 611 292Q624 314 611 330Z', '#ffd765'); b.fillP('M586 392H636L628 402H594Z', '#8a5a1e'); b.fillP('M536 398V376Q536 368 546 368H556Q566 368 566 376V398Z', grad(g, 536, 0, 566, 0, [[0, '#5a6f88'], [1, '#1b2634']])); b.fillP('M551 372Q546 330 578 302Q576 340 554 372Z', '#f3ead6');
  // zwój z rysunkiem łuku
  b.fillP('M262 432L318 412L340 436H270Z', '#ead9ae'); b.end('#ffd9a0'); return cv;
}
export const loreImg = () => url ||= loreScene().toDataURL('image/jpeg', .84);
