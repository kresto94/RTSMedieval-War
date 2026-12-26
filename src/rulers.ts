// Portrety 3D. Wygląd jest umowny: z XI wieku prawie nie ma wiernych wizerunków.
import { art, hasArt } from './art.ts';
import { CULT } from './scenes.ts';
export interface Who { id: number; age: number; sex: 0 | 1; first: boolean; rules: boolean }
/** Adres portretu: władca z 1080 r. ma własny, reszta zależy od kultury, płci, wieku i numeru osoby. */
export function faceKey(id: string, w?: Who) {
  if (!w || w.first && w.rules) return 'r_' + id; const h = (w.id * 2654435761) >>> 9;
  if (w.rules && !w.sex && (id === 'pap' || id === 'ven')) return `${id}_${w.age > 56 ? 2 + h % 2 : h % 2}`;
  const a = w.age < 13 ? 'k' : w.sex ? w.age > 54 ? 'o' : 'a' : w.age < 20 ? 'y' : w.age > 56 ? 'o' : 'a', s = `${CULT[id]}_${'mf'[w.sex]}${a}`;
  if (w.rules) return s === `${CULT[id]}_fo` ? s + '0' : s + (a === 'a' && !w.sex ? h % 2 : 0) + 'c';
  if (w.sex) return s + (a === 'a' ? h % 3 : 0); return s + (a === 'a' ? w.age < 30 ? 0 : w.age < 38 ? 1 : w.age < 45 ? 2 : 3 : a === 'o' ? h % 2 : 0);
}
export const rulerImg = (id: string, w?: Who) => { const k = 'f_' + faceKey(id, w); return art(hasArt(k) ? k : 'f_r_' + id); };
