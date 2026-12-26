// Herby jako warstwy na tarczy 100×120. Figury: Game-icons (CC BY 3.0), pola i układ własne.
import ICON from './gen/icons.json' with { type: 'json' };
export type IconId = keyof typeof ICON;
type Charge = [icon: IconId, color: string, x: number, y: number, size: number, flip?: 1, rot?: number];
type Arms = { bg: string; shapes?: [d: string, color: string][]; ch?: Charge[] };
const R = '#c22134', G = '#f2bd3a', W = '#fbf4e4', B = '#2450a0', K = '#1d1a18', V = '#6b2f86', E = '#1f7a45', T = '#127f86';
const S = 'M4 3H96V60C96 90 74 108 50 118C26 108 4 90 4 60Z';
const bars = (n: number, c: string) => Array.from({ length: n }, (_, i) => [`M0 ${3 + (i * 2 + 1) * 115 / (n * 2)}h100v${115 / (n * 2)}h-100z`, c] as [string, string]);
export const ARMS: Record<string, Arms> = {
  pol: { bg: R, ch: [['eagle-emblem', W, 50, 56, 84], ['crown', G, 50, 15, 20]] },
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
  cas: { bg: R, shapes: [['M50 0h50v58h-50zM0 58h50v62h-50z', W]], ch: [['castle', G, 27, 33, 38], ['castle', G, 71, 78, 36], ['lion', V, 73, 32, 38], ['lion', V, 30, 78, 34]] },
  egy: { bg: E, shapes: [['M62 28A31 31 0 1 0 62 84A25 25 0 1 1 62 28Z', G]], ch: [['star-formation', G, 66, 56, 26]] },
  rum: { bg: '#38b5b2', ch: [['high-shot', K, 50, 56, 74]] },
  pap: { bg: W, shapes: [['M50 0h50v120h-50z', G]], ch: [['house-keys', R, 50, 58, 72]] },
  sic: { bg: B, shapes: Array.from({ length: 20 }, (_, i) => { const k = (i >> 1) - 1, j = i & 1, x = 4 + k * 12 + j * 12, y = 4 + k * 12 - j * 12 + 12; return [`M${x} ${y}l12 12l-12 12l-12 -12z`, (k + j) & 1 ? R : W] as [string, string]; }) },
  alm: { bg: K, ch: [['star-formation', W, 50, 56, 74]] },
  wal: { bg: G, shapes: [['M50 0h50v58h-50zM0 58h50v62h-50z', R]], ch: [['lion', R, 27, 32, 38], ['lion', G, 73, 32, 38], ['lion', G, 30, 78, 34], ['lion', R, 70, 78, 34]] },
  ire: { bg: '#146b3a', ch: [['harp', G, 50, 55, 76]] },
  none: { bg: '#8d8371', shapes: [['M0 0L100 120V96L20 0Z', '#a89d88']] },
};
let uid = 0;
/** Samodzielny SVG herbu, z obrysem i delikatnym światłem. */
export function armsSvg(id: string, attrs = '') {
  const a = ARMS[id] ?? ARMS.none, c = 'a' + uid++;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 121" ${attrs}><clipPath id="${c}"><path d="${S}"/></clipPath><g clip-path="url(#${c})"><path fill="${a.bg}" d="M0 0h100v121h-100z"/>${(a.shapes ?? []).map(([d, f]) => `<path fill="${f}" fill-rule="evenodd" d="${d}"/>`).join('')}${(a.ch ?? []).map(([i, f, x, y, s, fl, rot = 0]) => `<path fill="${f}" transform="translate(${x} ${y}) rotate(${rot}) scale(${(fl ? -1 : 1) * s / 512} ${s / 512}) translate(-256 -256)" d="${ICON[i]}"/>`).join('')}<path d="M50 0h50v121h-50z" fill="#000" opacity=".10"/><path d="M4 3H96V9H10V60C10 87 30 104 50 113V118C26 108 4 90 4 60Z" fill="#fff" opacity=".22"/></g><path d="${S}" fill="none" stroke="#1d1a18" stroke-width="4"/></svg>`;
}
export const iconSvg = (i: IconId, attrs = '') => `<svg viewBox="0 0 512 512" aria-hidden="true" ${attrs}><path fill="currentColor" d="${ICON[i]}"/></svg>`;
export const iconPath = (i: IconId) => ICON[i];
