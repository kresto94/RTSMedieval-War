// Lenna: niezależne ziemie, które uznają seniora, płacą mu daninę i liczą na jego obronę. Bez DOM.
import { rule } from './people.ts';
import { atWar, culture, enemies, fac, lands, makeArmy, PATTERN, roll, sendHome, type State } from './game.ts';
import { addAggr, say } from './diplo.ts';
import { cursed, isMus } from './faith.ts';
import { REG, type UT } from './battle.ts';
import { P } from './world.ts';
export interface Fief { l: string; v: number; y: number; /** Rok, od którego może wystawić nowy hufiec. */ a?: number }
export const FAITHFUL = 65, BREAK = 12, WAIT = 10, GIFT = 60;
const START_FIEFS: [string, string, number][] = [['Brugia', 'fra', 44], ['Angers', 'fra', 48], ['Bordeaux', 'fra', 36], ['Tuluza', 'fra', 32], ['Halicz', 'rus', 42], ['Połock', 'rus', 26], ['Antiochia', 'byz', 34], ['Toledo', 'cas', 44], ['Sewilla', 'cas', 34], ['Saragossa', 'cas', 34], ['Ulster', 'ire', 32]];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export function initFiefs(s: State) { s.fief = {}; for (const [n, l, v] of START_FIEFS) { const i = P.findIndex(p => p.name === n); if (i >= 0 && !s.owner[i]) s.fief[i] = { l, v, y: s.year }; } }
export const liege = (s: State, i: number) => s.owner[i] ? '' : s.fief?.[i]?.l ?? '';
/** Z kim trzeba się liczyć, wchodząc na tę ziemię: właściciel albo senior lenna. */
export const holder = (s: State, i: number) => s.owner[i] || liege(s, i);
export const fiefs = (s: State, f: string) => Object.keys(s.fief ?? {}).map(Number).filter(i => liege(s, i) === f);
export const due = (s: State, i: number) => Math.round(s.pop[i] * (.05 + .015 * P[i].fert) * .16 * (.5 + (s.fief?.[i]?.v ?? 0) / 100));
export const fiefFlow = (s: State, f: string) => { let t = 0; if (s.fief) for (const i in s.fief) if (s.fief[i].l === f && !s.owner[i]) t += due(s, +i); return t; };
/** Do jakiej wierności zmierza lenno i dlaczego. */
export function loyalWhy(s: State, i: number): [string, number][] {
  const l = liege(s, i); if (!l) return []; const w: [string, number][] = [['zwyczaj i przysięga', 48]], q = P[i].faith, mus = q === 'sun' || q === 'shi', d = (rule(s, l, 'dip') - 5) * 3, a = Math.round((s.dip.aggr[l] ?? 0) * .5);
  if (mus !== isMus(l)) w.push(['obca wiara', -12]); if (d) w.push([d > 0 ? 'zręczny senior' : 'szorstki senior', d]); if (a) w.push(['strach przed wcieleniem', -a]); if (s.nob.war[l]) w.push(['wojna domowa seniora', -20]); if (cursed(s, l)) w.push(['klątwa', -15]); if (s.gold[l] < 0) w.push(['długi seniora', -8]); if (enemies(s, l).length > 1) w.push(['senior uwikłany w wojny', -6]); if (s.ev.goal[l]) w.push(['sława seniora', 8]); return w;
}
export const annexCost = (s: State, i: number) => Math.round((90 + s.pop[i] * .35) / 5) * 5;
export function annexNo(s: State, i: number): string { const q = s.fief?.[i], l = liege(s, i); if (!q || !l) return 'to nie lenno'; if (s.year - q.y < WAIT) return `najwcześniej w ${q.y + WAIT} r.`; if (q.v < FAITHFUL) return `wierność ${Math.round(q.v)}, a trzeba ${FAITHFUL}`; return s.gold[l] < annexCost(s, i) ? 'za mało grzywien' : ''; }
export function annexFief(s: State, i: number) { if (annexNo(s, i)) return false; const l = liege(s, i); s.gold[l] -= annexCost(s, i); s.owner[i] = l; s.unrest[i] = 14; s.gar[i] = Math.round(s.gar[i] * .4); delete s.fief![i]; for (const j of fiefs(s, l)) s.fief![j].v = Math.max(0, s.fief![j].v - 8); if (l === s.player) s.log.push(`${P[i].name}: lenno staje się Twoją prowincją.`); else say(s, `${fac(l)!.name} wciela lenno: ${P[i].name}.`); return true; }
export function giftFief(s: State, i: number) { const l = liege(s, i); if (!l || s.gold[l] < GIFT) return false; s.gold[l] -= GIFT; s.fief![i].v = clamp(s.fief![i].v + 12, 0, 100); return true; }
/** Senior sam zrywa hołd. Ziemię można potem zdobyć siłą, ale inne lenna to widzą. */
export function dropFief(s: State, i: number) { const l = liege(s, i); if (!l) return; delete s.fief![i]; addAggr(s, l, 6); for (const j of fiefs(s, l)) s.fief![j].v = Math.max(0, s.fief![j].v - 15); }
/** Ile oddziałów wystawia lenno, gdy senior wojuje. */
export const levyOf = (s: State, i: number) => (s.fief?.[i]?.v ?? 0) < 45 ? 0 : clamp(Math.round(s.pop[i] / 110) + 1, 2, 5);
/** Hufce lenne: stają na wezwanie w czasie wojny, a po pokoju wracają do domu. */
function callUp(s: State) {
  s.armies = s.armies.filter(a => a.vas === undefined || !!a.f && enemies(s, a.f).length > 0 && lands(s, a.f).length > 0 && (liege(s, a.vas) === a.f || s.owner[a.vas] === a.f));
  for (const k of Object.keys(s.fief!)) { const i = +k, l = liege(s, i), n = levyOf(s, i); if (!l || !n || !enemies(s, l).length || (s.fief![i].a ?? 0) > s.year || s.armies.some(a => a.vas === i || a.at === i)) continue; const p = PATTERN[isMus(l) || ['sun', 'shi'].includes(P[i].faith) ? 'isl' : culture(l)]; makeArmy(s, l, i, Array.from({ length: n }, (_, j) => ({ t: p[j % p.length] as UT, n: REG, x: 0, s: 1 }))).vas = i; s.fief![i].a = s.year + 8; if (l === s.player) s.log.push(`${P[i].name}: lenno przysyła hufiec na wojnę (${n} oddz.). Nie bierze żołdu.`); }
}
export function fiefYear(s: State) {
  if (!s.fief) return; callUp(s); const r = roll(s); for (const k of Object.keys(s.fief)) { const i = +k, q = s.fief[i], l = q.l, me = l === s.player; if (s.owner[i] || !lands(s, l).length) { delete s.fief[i]; continue; }
    const goal = loyalWhy(s, i).reduce((t, x) => t + x[1], 0); q.v = clamp(q.v + clamp((goal - q.v) * .08, -4, 2) + (r() - .5) * 2, 0, 100);
    if (q.v < BREAK) { delete s.fief[i]; if (me) s.log.push(`${P[i].name} wypowiada Ci hołd i idzie własną drogą.`); else say(s, `${P[i].name} odrzuca seniora: ${fac(l)!.name}.`); continue; }
    if (!me) { if (!annexNo(s, i) && s.gold[l] > annexCost(s, i) * 1.25 && r() < .3) annexFief(s, i); else if (s.gold[l] > 380 && s.year - q.y >= WAIT - 3 && q.v < FAITHFUL + 3 && fiefs(s, l).every(j => s.fief![j].v <= q.v) && r() < .4) giftFief(s, i); }
  }
  // Po pokoju z seniorem nikt nie może dalej oblegać jego lenna.
  for (const a of [...s.armies]) { const l = liege(s, a.at); if (a.siege !== null && l && a.f && a.f !== l && !atWar(s, a.f, l)) sendHome(s, a); }
}
