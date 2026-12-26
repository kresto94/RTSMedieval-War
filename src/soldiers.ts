// Wojsko: rendery 3D. Pasek ma 5 klatek: stoi, krok, krok, zamach, cios, a w trzech rzędach trzech różnych ludzi. Barwę państwa nakłada maska.
import { load, tint } from './art.ts';
import { bt, type BT, type UT } from './battle.ts';
import { FACTIONS } from './factions.ts';
import { CULT, type Cult } from './scenes.ts';
export { shade } from './paint.ts';
const byCol = new Map(FACTIONS.map(f => [f.color, CULT[f.id]])), BASES: BT[] = ['levy', 'spear', 'axe', 'bow', 'xbow', 'light', 'harch', 'knight'], KEYS = [...BASES.flatMap(t => ['west', 'rus', 'isl'].map(c => `${t}_${c}`)), 'siege_west', ...FACTIONS.map(f => `e_${f.id}_x`)];
/** Nazwa zestawu grafik: unikalna formacja ma własny, reszta zależy od kręgu kultury. */
const kit = (ut: UT, col: string) => { if (ut.startsWith('e_')) return ut + '_x'; const t = bt(ut), c: Cult = byCol.get(col) ?? 'west'; return t === 'siege' ? 'siege_west' : `${t}_${c === 'isl' ? 'isl' : c === 'rus' || c === 'byz' ? 'rus' : 'west'}`; };
/** Ilu różnych ludzi ma oddział; machina jest jedna. */
export const LOOKS = 3;
export const SPR = 96, FOOT = 74;
/** Barwa tkaniny: jasne kolory państw są na wojsku głębsze, żeby nie wyglądały jak puder. */
const deep = new Map<string, string>();
export function cloth(col: string) {
  const had = deep.get(col); if (had) return had; const c = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16) / 255), hi = Math.max(...c), lo = Math.min(...c), gray = hi - lo < .12, top = gray ? hi : Math.min(hi, .78), k = gray ? 1 : 1.75;
  const o = '#' + c.map(v => Math.round(255 * Math.max(0, top - Math.min(top, (hi - v) * k * top / hi))).toString(16).padStart(2, '0')).join(''); deep.set(col, o); return o;
}
const cache = new Map<string, HTMLCanvasElement>(), none = document.createElement('canvas'); none.width = none.height = 1;
/** Klatka do bitwy. flip: patrzy w lewo, look: który z trzech ludzi. */
export function sprite(t: UT, col: string, step: number, hit: number, flip: boolean, look = 0) {
  const f = hit ? 2 + hit : [0, 1, 0, 2][step], v = bt(t) === 'siege' ? 0 : look % LOOKS, key = t + col + f + flip + v, had = cache.get(key); if (had) return had; const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d')!; if (flip) { g.translate(192, 0); g.scale(-1, 1); }
  const k = kit(t, col); if (!tint(g, 's_' + k, 'sm_' + k, cloth(col), (4 - f) * 192, v * 192, 192, 192)) return none; if (cache.size > 900) cache.clear(); cache.set(key, c); return c;
}
/** Rozpakowuje grafiki przed bitwą. */
export const ready = (l: [UT, string][]) => Promise.all([...new Set(l.map(([t, c]) => kit(t, c)))].flatMap(k => [load('s_' + k), load('sm_' + k)]));
const urls = new Map<string, string>();
/** Obrazek na kartę oddziału. */
export function portrait(ut: UT, col: string) {
  const key = ut + col, had = urls.get(key); if (had) return had; const c = document.createElement('canvas'), i = KEYS.indexOf(kit(ut, col)); c.width = 264; c.height = 240; const g = c.getContext('2d')!, s = g.createRadialGradient(132, 0, 0, 132, 0, 110); s.addColorStop(0, 'rgba(20,8,2,.55)'); s.addColorStop(1, 'rgba(20,8,2,0)'); g.save(); g.translate(0, 229); g.scale(1, .09); g.fillStyle = s; g.fillRect(0, -120, 264, 240); g.restore();
  if (!tint(g, 'troops', 'troops_m', cloth(col), i % 9 * 264, Math.floor(i / 9) * 240, 264, 240)) return ''; const u = c.toDataURL('image/webp', .9); urls.set(key, u); return u;
}
