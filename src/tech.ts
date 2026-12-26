// Nauka: punkty, cena odkryć, wybór i skutki. Bez DOM.
import { enemies, lands, type State } from './game.ts';
import { neighbours, trading } from './diplo.ts';
import { rule } from './people.ts';
import { FACTIONS } from './factions.ts';
import { TECH0, TECHS, type Branch, type Fx } from './techs.ts';
export const COST = [0, 26, 50, 84, 130, 185], BANK = 40;
export const known = (s: State, f: string) => s.know?.[f] ?? [];
/** Suma skutków jednego rodzaju. */
export function gain(s: State, f: string, k: Fx) { const l = f ? s.know?.[f] : undefined; let t = 0; if (l) for (const i of l) t += TECHS[i].fx?.[k] ?? 0; return t; }
export const unitTechs = (s: State, f: string) => known(s, f).filter(i => TECHS[i].u).map(i => i + TECH0);
export const unis = (s: State, f: string) => lands(s, f).reduce((t, i) => t + (s.bld[i].uni ?? 0), 0);
/** Punkty nauki rocznie. Kolejne uniwersytety dają coraz mniej, żeby wielkie państwa nie uciekły reszcie. */
export const science = (s: State, f: string) => Math.round((1.6 + 1.7 * unis(s, f) ** .75 + rule(s, f, 'gov') * .12 + gain(s, f, 'pts')) * 10) / 10;
/** Kto w pobliżu już to zna: sąsiedzi i partnerzy handlowi. */
export const teachers = (s: State, f: string, i: number) => { const nb = neighbours(s, f); return FACTIONS.filter(q => q.id !== f && known(s, q.id).includes(i) && (nb.has(q.id) || trading(s, f, q.id))).map(q => q.id); };
export function cost(s: State, f: string, i: number) { const t = TECHS[i]; return Math.round(COST[t.t] * (1 - .12 * Math.min(4, teachers(s, f, i).length)) * (1 + Math.max(0, t.y - s.year) / 50)); }
export function studyBlock(s: State, f: string, i: number): string { const t = TECHS[i], k = known(s, f); if (k.includes(i)) return 'znane'; return t.t > 1 && !k.some(q => TECHS[q].b === t.b && TECHS[q].t === t.t - 1) ? 'najpierw odkrycie z poprzedniego stopnia' : ''; }
export function study(s: State, f: string, i: number) { if (studyBlock(s, f, i)) return false; s.study ??= {}; s.study[f] = { i, p: s.study[f]?.p ?? 0 }; return true; }
export const yearsLeft = (s: State, f: string, i: number) => Math.max(1, Math.ceil((cost(s, f, i) - (s.study?.[f]?.p ?? 0)) / science(s, f)));
export function scienceYear(s: State) {
  s.know ??= {}; s.study ??= {}; for (const { id: f } of FACTIONS) { if (!lands(s, f).length) { delete s.study[f]; continue; } const q = s.study[f] ??= { i: -1, p: 0 }; q.p += science(s, f);
    if (q.i >= 0 && q.p >= cost(s, f, q.i)) { q.p -= cost(s, f, q.i); (s.know[f] ??= []).push(q.i); if (f === s.player) s.log.push(`Odkrycie: ${TECHS[q.i].name}. ${TECHS[q.i].hint}`); q.i = -1; }
    if (q.i < 0) { q.p = Math.min(BANK, q.p); if (f === s.player && known(s, f).length < TECHS.length) s.log.push('Uczeni czekają. Wybierz następne odkrycie w karcie państwa.'); } }
}
/** Wybór komputera. Lepszy gracz (wit 2-3) bierze to, co tanie i potrzebne, słaby losuje. */
export function studyMind(s: State, f: string, r: () => number, wit: number) {
  if ((s.study?.[f]?.i ?? -1) >= 0) return; const l = TECHS.map((_, i) => i).filter(i => !studyBlock(s, f, i)); if (!l.length) return; if (wit < 1) { study(s, f, l[Math.floor(r() * l.length)]); return; }
  const war = enemies(s, f).length > 0, like: Record<Branch, number> = { gos: 1.25, pan: 1, woj: war ? 1.35 : .85 }, v = (i: number) => like[TECHS[i].b] * (TECHS[i].t + 1) / cost(s, f, i) * (1 + r() * (wit > 1 ? .25 : .9)); study(s, f, l.map(i => [i, v(i)]).sort((a, b) => b[1] - a[1])[0][0]);
}
export const soundTech = (s: State) => Object.values(s.know ?? {}).every(l => Array.isArray(l) && l.every(i => !!TECHS[i])) && Object.values(s.study ?? {}).every(q => q && (q.i === -1 || !!TECHS[q.i]) && Number.isFinite(q.p));
