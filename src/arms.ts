// Herby jako warstwy na tarczy 100×120. Większość figur: Game-icons (CC BY 3.0). Pola, układ, zamek i klucze własne.
import ICON from './gen/icons.json' with { type: 'json' };
export type IconId = keyof typeof ICON;
type Charge = [icon: IconId, color: string, x: number, y: number, size: number, flip?: 1, rot?: number];
type Arms = { bg: string; shapes?: [d: string, color: string][]; ch?: Charge[]; own?: [d: string, color: string][] };
const R = '#c22134', G = '#f2bd3a', W = '#fbf4e4', B = '#2450a0', K = '#1d1a18', V = '#6b2f86', E = '#1f7a45', T = '#127f86';
const S = 'M4 3H96V60C96 90 74 108 50 118C26 108 4 90 4 60Z';
const bars = (n: number, c: string) => Array.from({ length: n }, (_, i) => [`M0 ${3 + (i * 2 + 1) * 115 / (n * 2)}h100v${115 / (n * 2)}h-100z`, c] as [string, string]);
/** Własne figury: zamek o trzech wieżach i klucz Piotrowy, w układzie tarczy. */
const castle = (x: number, y: number, k: number) => { const q = (a: number, b: number) => `${(x + a * k).toFixed(1)} ${(y + b * k).toFixed(1)}`, box = (a: number, b: number, w: number, h: number) => `M${q(a, b)}L${q(a + w, b)}L${q(a + w, b + h)}L${q(a, b + h)}Z`, merl = (a: number, b: number, w: number) => [0, 1, 2].map(i => box(a + i * w * .4, b, w * .2, 3)).join(''); return box(-16, -2, 32, 18) + box(-15, -10, 8, 9) + merl(-15, -13, 8) + box(7, -10, 8, 9) + merl(7, -13, 8) + box(-5, -17, 10, 16) + merl(-5, -20, 10) + `M${q(-4, 16)}L${q(-4, 9)}Q${q(0, 3)} ${q(4, 9)}L${q(4, 16)}Z` + box(-1.2, -12, 2.4, 5) + box(-12, -6, 2, 4) + box(10, -6, 2, 4); };
const key = (m: 1 | -1) => { const x = 50, y = 53, a = m * .62, c = Math.cos(a), s = Math.sin(a), q = (u: number, v: number) => `${(x + (u * m) * c - v * s).toFixed(1)} ${(y + (u * m) * s + v * c).toFixed(1)}`, poly = (p: number[][]) => 'M' + p.map(([u, v]) => q(u, v)).join('L') + 'Z', ring = (v: number, r: number) => 'M' + Array.from({ length: 20 }, (_, i) => q(Math.cos(i * Math.PI / 10) * r, v + Math.sin(i * Math.PI / 10) * r)).join('L') + 'Z'; return poly([[-2.2, -22], [2.2, -22], [2.2, 27], [-2.2, 27]]) + ring(31, 9) + ring(31, 4.8) + poly([[2.2, -22], [15, -22], [15, -17], [10, -17], [10, -13], [15, -13], [15, -8], [2.2, -8]]) + poly([[-3.6, 17], [3.6, 17], [3.6, 20], [-3.6, 20]]); };
export const ARMS: Record<string, Arms> = {
  pol: { bg: R, ch: [['eagle-emblem', W, 50, 61, 80], ['crown', G, 50, 20, 20]] },
  hre: { bg: G, ch: [['eagle-emblem', K, 50, 58, 82]] },
  fra: { bg: B, ch: [['fleur-de-lys', G, 28, 30, 38], ['fleur-de-lys', G, 72, 30, 38], ['fleur-de-lys', G, 50, 76, 42]] },
  eng: { bg: R, ch: [['lion', G, 50, 32, 50], ['lion', G, 50, 76, 50]] },
  sco: { bg: G, shapes: [['M12 11H88V59C88 84 70 99 50 108C30 99 12 84 12 59ZM17 16V59C17 81 33 94 50 102C67 94 83 81 83 59V16Z', R]], ch: [['lion', R, 50, 54, 60]] },
  den: { bg: R, shapes: [['M40 0h18v42h42v18h-42v60h-18v-60h-40v-18h40z', W]] },
  nor: { bg: '#a01c2c', ch: [['drakkar-dragon', G, 50, 56, 78]] },
  swe: { bg: B, ch: [['queen-crown', G, 28, 32, 36], ['queen-crown', G, 72, 32, 36], ['queen-crown', G, 50, 76, 40]] },
  hun: { bg: W, shapes: bars(4, R) },
  rus: { bg: T, ch: [['trident', G, 50, 58, 84, undefined, -135]] },
  byz: { bg: V, shapes: [['M43 0h14v47h43v14h-43v60h-14v-60h-43v-14h43z', G], ...[[17, 13], [67, 13], [19, 69], [66, 69]].map(([x, y]) => [`M${x} ${y}h9c6 0 8 3 8 6.5c0 2.500-1 4.500-3 5.500c3 1 4.500 3 4.500 6c0 5-3.500 7-9 7h-9.500zM${x + 5} ${y + 4.500}v5h4c4 0 4-5 0-5zM${x + 5} ${y + 13.500}v6.500h4.500c5 0 5-6.500 0-6.500z`, G] as [string, string])] },
  ven: { bg: '#8c1836', ch: [['griffin-symbol', G, 50, 54, 82]] },
  cas: { bg: R, shapes: [['M50 0h50v58h-50zM0 58h50v62h-50z', W]], own: [[castle(28, 33, 1.02), G], [castle(70, 78, .95), G]], ch: [['lion', V, 73, 32, 38], ['lion', V, 30, 78, 34]] },
  egy: { bg: E, shapes: [['M62 28A31 31 0 1 0 62 84A25 25 0 1 1 62 28Z', G]], ch: [['star-formation', G, 66, 56, 26]] },
  rum: { bg: '#38b5b2', ch: [['high-shot', K, 50, 56, 74]] },
  pap: { bg: W, shapes: [['M50 0h50v120h-50z', G]], own: [[key(-1), '#c9ccd2'], [key(1), '#a8232c']] },
  sic: { bg: B, shapes: Array.from({ length: 20 }, (_, i) => { const k = (i >> 1) - 1, j = i & 1, x = 4 + k * 12 + j * 12, y = 4 + k * 12 - j * 12 + 12; return [`M${x} ${y}l12 12l-12 12l-12 -12z`, (k + j) & 1 ? R : W] as [string, string]; }) },
  alm: { bg: K, ch: [['star-formation', W, 50, 56, 74]] },
  wal: { bg: G, shapes: [['M50 0h50v58h-50zM0 58h50v62h-50z', R]], ch: [['lion', R, 27, 32, 38], ['lion', G, 73, 32, 38], ['lion', G, 30, 78, 34], ['lion', R, 70, 78, 34]] },
  ire: { bg: '#146b3a', ch: [['harp', G, 50, 55, 76]] },
  zak: { bg: W, shapes: [['M43 0h14v46h43v14h-43v60h-14v-60h-43v-14h43z', K]] },
  mon: { bg: '#23407e', shapes: [['M50 14a40 40 0 1 0 .1 0zM50 22a32 32 0 1 1-.1 0z', G]], ch: [['trident', G, 50, 56, 50, undefined, -135]] },
  none: { bg: '#8d8371', shapes: [['M0 0L100 120V96L20 0Z', '#a89d88']] },
};
let uid = 0;
const tone = (c: string, k: number) => '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))).toString(16).padStart(2, '0'); }).join('');
/** Samodzielny SVG herbu: wypukłe godło, wzorzyste pole i kuta rama. Światło pada z lewej z góry, bez filtrów, żeby telefon nie zwalniał. */
export function armsSvg(id: string, attrs = '') {
  const a = ARMS[id] ?? ARMS.none, c = 'a' + uid++, gr = new Map<string, string>();
  const ink = (f: string) => { if (!gr.has(f)) gr.set(f, c + 'g' + gr.size); return `url(#${gr.get(f)})`; };
  // Każda figura to trzy warstwy: cień, rozświetlona krawędź i metal lub emalia.
  const lift = (d: string, f: string, pre = '', rule = '') => `<path transform="translate(1.5 2.1)${pre}" d="${d}" fill="#120a06" opacity=".5"${rule}/><path transform="translate(-.8 -.9)${pre}" d="${d}" fill="${tone(f, .62)}"${rule}/><path${pre ? ` transform="${pre.trim()}"` : ''} d="${d}" fill="${ink(f)}"${rule}/>`;
  const field = ink(a.bg), shapes = (a.shapes ?? []).map(([d, f]) => lift(d, f, '', ' fill-rule="evenodd"')).join('');
  const ch = (a.ch ?? []).map(([i, f, x, y, s, fl, rot = 0]) => lift(ICON[i], f, ` translate(${x} ${y}) rotate(${rot}) scale(${(fl ? -1 : 1) * s / 512} ${s / 512}) translate(-256 -256)`)).join('') + (a.own ?? []).map(([d, f]) => lift(d, f, '', ' fill-rule="evenodd"')).join('');
  const defs = [...gr].map(([f, n]) => `<linearGradient id="${n}" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="80" y2="118"><stop stop-color="${tone(f, .26)}"/><stop offset=".45" stop-color="${f}"/><stop offset="1" stop-color="${tone(f, -.36)}"/></linearGradient>`).join('').replaceAll('userSpaceOnUse" x1="10" y1="0" x2="80" y2="118"', 'objectBoundingBox" x1="0" y1="0" x2=".7" y2="1"');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 121" ${attrs}><defs>${defs}<clipPath id="${c}"><path d="${S}"/></clipPath><pattern id="${c}p" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H12M0 0V12" stroke="#fff" stroke-opacity=".17" stroke-width=".8"/><path d="M0 1H12M1 0V12" stroke="#000" stroke-opacity=".18" stroke-width=".8"/><circle cx="6.500" cy="6.500" r="1.300" fill="#fff" fill-opacity=".16"/></pattern><radialGradient id="${c}l" cx=".28" cy=".18" r=".95"><stop stop-color="#fff" stop-opacity=".36"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0c0604" stop-opacity=".5"/></radialGradient><linearGradient id="${c}m" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0bd"/><stop offset=".3" stop-color="#d8a43c"/><stop offset=".55" stop-color="#8a5b1a"/><stop offset=".78" stop-color="#e2b550"/><stop offset="1" stop-color="#5d3a10"/></linearGradient></defs><g clip-path="url(#${c})"><path fill="${field}" d="M0 0h100v121h-100z"/>${shapes}<path fill="url(#${c}p)" d="M0 0h100v121h-100z"/>${ch}<path fill="url(#${c}l)" d="M0 0h100v121h-100z"/><path d="${S}" fill="none" stroke="#120a06" stroke-opacity=".45" stroke-width="13"/></g><path d="${S}" fill="none" stroke="#1c110a" stroke-width="7" stroke-linejoin="round"/><path d="${S}" fill="none" stroke="url(#${c}m)" stroke-width="4.600" stroke-linejoin="round"/>${[[6, 5], [94, 5], [50, 115]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.200" fill="#2a180b"/><circle cx="${x - .4}" cy="${y - .5}" r="2.100" fill="#ffe9a8"/>`).join('')}</svg>`;
}
/** Ikona interfejsu z lekkim światłem i cieniem, w kolorze tekstu. */
export const iconSvg = (i: IconId, attrs = '') => { const c = 'i' + uid++; return `<svg viewBox="0 0 512 512" aria-hidden="true" ${attrs}><defs><linearGradient id="${c}" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient></defs><path fill="#000" opacity=".3" transform="translate(12 18)" d="${ICON[i]}"/><path fill="currentColor" d="${ICON[i]}"/><path fill="url(#${c})" d="${ICON[i]}"/></svg>`; };
export const iconPath = (i: IconId) => ICON[i];
