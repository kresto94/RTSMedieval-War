// Symulacja bitwy: ostrzał, szarża, zwarcie, pościg. Bez DOM, wynik zależy tylko od danych i ziarna.
import type { Terrain } from './world.ts';
import { bonus, ELITE, type EId, type SK } from './elite.ts';
export type BT = 'levy' | 'spear' | 'axe' | 'bow' | 'xbow' | 'light' | 'harch' | 'knight' | 'siege';
export type UT = BT | EId;
export interface UType { name: string; one: string; fire: number; charge: number; melee: number; def: number; mor: number; cost: number; up: number; kind: 'inf' | 'mis' | 'cav' | 'eng'; need?: [string, number]; hint: string; base?: BT; only?: string }
export const REG = 250;
const BASE: Record<BT, UType> = {
  levy: { name: 'Pospolite ruszenie', one: 'Ruszenie', fire: 1, charge: 1, melee: 4, def: 5, mor: 35, cost: 8, up: 1, kind: 'inf', hint: 'Tanie i kruche.' },
  spear: { name: 'Włócznicy', one: 'Włócznie', fire: 0, charge: 2, melee: 7, def: 11, mor: 55, cost: 20, up: 2, kind: 'inf', hint: 'Zatrzymują szarżę jazdy.' },
  axe: { name: 'Topornicy', one: 'Topory', fire: 0, charge: 5, melee: 10, def: 8, mor: 60, cost: 26, up: 3, kind: 'inf', need: ['kosz', 1], hint: 'Przełamują piechotę.' },
  bow: { name: 'Łucznicy', one: 'Łuki', fire: 8, charge: 0, melee: 4, def: 4, mor: 45, cost: 22, up: 2, kind: 'mis', need: ['luk', 1], hint: 'Ostrzał przed zwarciem.' },
  xbow: { name: 'Kusznicy', one: 'Kusze', fire: 11, charge: 0, melee: 5, def: 6, mor: 50, cost: 34, up: 3, kind: 'mis', need: ['luk', 2], hint: 'Silniejszy ostrzał, wyższa cena.' },
  light: { name: 'Lekka jazda', one: 'Lekka', fire: 2, charge: 9, melee: 8, def: 7, mor: 55, cost: 36, up: 4, kind: 'cav', need: ['staj', 1], hint: 'Rozpoznanie i pościg.' },
  harch: { name: 'Łucznicy konni', one: 'Konni', fire: 8, charge: 3, melee: 5, def: 6, mor: 50, cost: 38, up: 4, kind: 'cav', need: ['staj', 1], hint: 'Ruchliwy ostrzał.' },
  knight: { name: 'Rycerstwo', one: 'Rycerze', fire: 0, charge: 18, melee: 12, def: 11, mor: 70, cost: 70, up: 7, kind: 'cav', need: ['staj', 2], hint: 'Najsilniejsza szarża w grze.' },
  siege: { name: 'Machiny oblężnicze', one: 'Machiny', fire: 3, charge: 0, melee: 2, def: 3, mor: 40, cost: 60, up: 5, kind: 'eng', need: ['mach', 1], hint: 'Osłabiają mury i skracają oblężenie.' },
};
export const UTS = Object.keys(BASE) as BT[], UNITS: Record<UT, UType> = { ...BASE, ...ELITE }, ALLT = Object.keys(UNITS) as UT[];
/** Typ podstawowy: unikalna formacja walczy i wygląda jak odmiana swojej podstawy. */
export const bt = (t: UT): BT => UNITS[t].base ?? t as BT;
/** s: 0 lewe skrzydło, 1 środek, 2 prawe skrzydło, 3 odwód. */
export interface Unit { t: UT; n: number; x: number; s: number }
export type Tac = 'mur' | 'klin' | 'nek' | 'flank' | 'srod' | 'odw';
export const TACS: Record<Tac, { name: string; beats: Tac; hint: string; need: string }> = {
  mur: { name: 'Mur tarcz', beats: 'klin', hint: 'Dobry na szarżę klinem, słaby na nękanie.', need: '40% piechoty' },
  klin: { name: 'Szarża klinem', beats: 'nek', hint: 'Dobra na nękanie, słaba na mur tarcz.', need: '20% jazdy' },
  nek: { name: 'Nękanie', beats: 'mur', hint: 'Dobre na mur tarcz, słabe na szarżę klinem.', need: '25% strzelców' },
  flank: { name: 'Oskrzydlenie', beats: 'srod', hint: 'Dobre na głęboki środek, słabe na silny odwód.', need: '20% jazdy' },
  srod: { name: 'Głęboki środek', beats: 'odw', hint: 'Dobry na silny odwód, słaby na oskrzydlenie.', need: '50% piechoty' },
  odw: { name: 'Silny odwód', beats: 'flank', hint: 'Dobry na oskrzydlenie, słaby na głęboki środek.', need: '15% ludzi w odwodzie' },
};
export const TAC = Object.keys(TACS) as Tac[];
export type Wx = 'sun' | 'rain' | 'fog' | 'heat' | 'snow';
/** fire i cav to mnożniki ostrzału i siły jazdy (szarża i zwarcie), tire zmęczenia. */
export const WX: Record<Wx, { name: string; fire: number; cav: number; tire: number; hint: string }> = {
  sun: { name: 'pogodnie', fire: 1, cav: 1, tire: 1, hint: 'Bez wpływu na walkę.' }, rain: { name: 'deszcz', fire: .5, cav: .85, tire: 1, hint: 'Ostrzał −50%, jazda −15%.' },
  fog: { name: 'mgła', fire: .6, cav: 1, tire: 1, hint: 'Ostrzał −40%, słabsze rozpoznanie. Łatwiej uniknąć bitwy.' }, heat: { name: 'upał', fire: 1, cav: 1, tire: 2, hint: 'Wojsko męczy się dwa razy szybciej.' }, snow: { name: 'śnieg', fire: .85, cav: .75, tire: 1.3, hint: 'Jazda −25%, ostrzał −15%.' },
};
export interface Side { f: string; units: Unit[]; skill: number; tac: Tac; wx?: Wx; fort?: number; landing?: boolean; highland?: boolean; up?: number[] }
export interface Cell { men: number; mor: number; out: boolean }
export interface Frame { phase: 'start' | 'fire' | 'charge' | 'melee' | 'rout'; c: [Cell[], Cell[]]; lost: [number, number]; ev: string[] }
export interface Result { win: 0 | 1; held: boolean; frames: Frame[]; start: [number, number]; lost: [number, number]; left: [Unit[], Unit[]]; why: string[] }

export const men = (u: Unit[]) => u.reduce((a, q) => a + q.n, 0);
const share = (u: Unit[], f: (q: Unit) => boolean) => men(u.filter(f)) / (men(u) || 1);
const isMis = (q: Unit) => ['bow', 'xbow', 'harch'].includes(bt(q.t));
export function canTac(u: Unit[], t: Tac) { const inf = share(u, q => UNITS[q.t].kind === 'inf'), cav = share(u, q => UNITS[q.t].kind === 'cav'); return t === 'mur' ? inf >= .4 : t === 'klin' || t === 'flank' ? cav >= .2 : t === 'nek' ? share(u, isMis) >= .25 : t === 'srod' ? inf >= .5 : share(u, q => q.s === 3) >= .15; }
/** Domyślny szyk: piechota i strzelcy przez całą linię, jazda na skrzydłach, ruszenie w odwodzie. */
export function deploy(units: Unit[]): Unit[] {
  const u = units.map(q => ({ ...q })), w = [0, 0, 0, 0], put = (q: Unit, s: number) => { q.s = s; w[s] += q.n; };
  for (const q of u.filter(q => UNITS[q.t].kind === 'cav').sort((a, b) => UNITS[b.t].charge - UNITS[a.t].charge)) put(q, w[0] <= w[2] ? 0 : 2);
  for (const k of ['spear', 'axe', 'bow', 'xbow', 'levy', 'siege'] as UT[]) for (const q of u.filter(q => bt(q.t) === k)) put(q, w[1] <= Math.min(w[0], w[2]) * 1.4 + 1 ? 1 : w[0] <= w[2] ? 0 : 2);
  if (u.length >= 7) { const r = u.filter(q => q.s === 1 && q.t !== 'siege').sort((a, b) => UNITS[a.t].cost - UNITS[b.t].cost)[0]; if (r && w[1] - r.n > 0) r.s = 3; }
  for (const s of [0, 1, 2]) if (!u.some(q => q.s === s)) { const from = [0, 1, 2, 3].sort((a, b) => u.filter(q => q.s === b).length - u.filter(q => q.s === a).length)[0], g = u.filter(q => q.s === from); if (g.length > 1) g[g.length - 1].s = s; }
  return u;
}
export function pickTac(u: Unit[], r: number): Tac { const o = TAC.filter(t => canTac(u, t)); return o.length ? o[Math.floor(r * o.length)] : 'mur'; }
const WIDTH: Record<Terrain, number> = { p: 2400, s: 2800, d: 2600, h: 1800, f: 1500, w: 1200, m: 1000 };
const CAV: Record<Terrain, number> = { p: 1, s: 1.1, d: 1, h: .8, f: .5, w: .4, m: .45 }, FIRE: Record<Terrain, number> = { p: 1, s: 1, d: 1, h: 1, f: .6, w: .9, m: .8 }, DEF: Record<Terrain, number> = { p: 1, s: 1, d: 1, h: 1.12, f: 1.08, w: 1.15, m: 1.25 };
/** Rozrzut szczęścia całej armii i zmęczenie, które z każdą rundą zwarcia odbiera ducha obu stronom. Na murach nie działa: inaczej każda twierdza padałaby w jednym szturmie. */
const DAY = 1, TIRE = 2;
interface Sec { u: Unit[]; mor: number; m0: number; n0: number; out: boolean }
export const TNAME: Record<Terrain, string> = { p: 'równina', s: 'step', d: 'pustynia', h: 'wzgórza', f: 'las', w: 'mokradła', m: 'góry' };
const SN = ['lewe skrzydło', 'środek', 'prawe skrzydło'];

/** Strona 0 atakuje. assault: szturm murów, jeden sektor, szarża bez znaczenia. */
export function fight(a: Side, b: Side, terrain: Terrain, rnd: () => number, assault = false): Result {
  const S = [a, b], V = (s: number, q: Unit, k: SK) => UNITS[q.t][k] + bonus(S[s].f, S[s].up, bt(q.t), k), nS = assault ? 1 : 3, width = assault ? 1100 : WIDTH[terrain], start: [number, number] = [men(a.units), men(b.units)];
  const mk = (sd: Side, s: number): Sec => { const u = sd.units.filter(q => q.n > 0 && (assault ? s === 0 : q.s === (s === 1 && nS === 1 ? q.s : s))).map(q => ({ ...q })), n = men(u), mor = n ? u.reduce((t, q) => t + q.n * (V(S.indexOf(sd), q, 'mor') + q.x * 4), 0) / n + sd.skill * 3 : 0; return { u, mor, m0: mor, n0: n, out: !n }; };
  const F = S.map(sd => Array.from({ length: nS }, (_, i) => mk(sd, i))), R = S.map(sd => assault ? null : mk(sd, 3)), fled: Unit[][] = [[], []], frames: Frame[] = [], ev: string[] = [];
  const M = { fire: [0, 0], charge: [0, 0], melee: [0, 0], spears: [0, 0], flank: [0, 0], first: null as null | [number, number, string], res: [0, 0] };
  const tac = [a.tac && TACS[a.tac].beats === b.tac ? 1.2 : TACS[b.tac].beats === a.tac ? .85 : 1, 0]; tac[1] = tac[0] === 1.2 ? .85 : tac[0] === .85 ? 1.2 : 1;
  const lead = S.map(q => 1 + q.skill * .04), fort = b.fort ?? 0, wx = WX[b.wx ?? 'sun']; let edge = -1;
  const def = (s: number, c: Sec) => { const n = men(c.u) || 1; return c.u.reduce((t, q) => t + q.n * V(s, q, 'def') * (1 + q.x * .06), 0) / n * (s === 1 ? DEF[terrain] * (1 + fort * .42) * (b.highland ? 1.2 : 1) : 1); };
  // Dzień bitwy sprzyja jednej armii bardziej, a każdy sektor ma własny los.
  const day = [0, 1].map(() => Array.from({ length: 3 }, () => 0)); for (const s of [0, 1]) { const d = (rnd() + rnd() - 1) * DAY; for (const i of [0, 1, 2]) day[s][i] = Math.max(.3, 1 + d + (rnd() + rnd() - 1) * .34); }
  const luck = () => .85 + rnd() * .3, avg = (s: number, u: Unit[], k: 'melee' | 'fire' | 'charge') => u.reduce((t, q) => t + q.n * V(s, q, k) * (1 + q.x * .07), 0) / (men(u) || 1);
  const power = (n: number) => Math.min(width, n) + Math.max(0, n - width) * .25, land = (s: number) => s === 0 && a.landing ? .85 : 1;
  type Hit = [side: number, sec: number, loss: number, mor: number]; let lost: [number, number] = [0, 0];
  const target = (s: number, i: number) => { const o = F[1 - s]; if (!o[i].out) return i; let t = -1; for (let j = 0; j < nS; j++) if (!o[j].out && (t < 0 || Math.abs(j - i) < Math.abs(t - i))) t = j; return t; };
  const apply = (hits: Hit[], phase: string) => { for (const [s, i, l, m] of hits) { const c = F[s][i], n = men(c.u); if (!n) continue; const k = Math.min(1, l / n); for (const q of c.u) q.n *= 1 - k; lost[s] += n * k; c.mor -= k * 400 + m; } for (const s of [0, 1]) for (let i = 0; i < nS; i++) { const c = F[s][i]; if (!c.out && (c.mor <= 0 || men(c.u) < c.n0 * .15)) { c.out = true; fled[s].push(...c.u); c.u = []; ev.push(`${s}:${nS === 1 ? (s ? 'załoga murów' : 'szturm') : SN[i]} ${nS === 1 && !s ? 'załamany' : 'pęka'}`); if (!M.first) M.first = [s, i, phase]; } } };
  const snap = (phase: Frame['phase']) => { frames.push({ phase, c: [0, 1].map(s => [...F[s], ...(R[s] ? [R[s]!] : [])].map(c => ({ men: Math.round(men(c.u)), mor: Math.max(0, Math.round(c.mor)), out: c.out }))) as [Cell[], Cell[]], lost: lost.map(Math.round) as [number, number], ev: ev.splice(0) }); lost = [0, 0]; };
  const reserves = () => { for (const s of [0, 1]) { const r = R[s]; if (!r || r.out || !r.u.length) continue; const c = F[s].map((q, i) => [q, i] as const).filter(([q]) => q.out || q.mor < q.m0 * .45).sort((p, q) => (p[0].out ? -1 : p[0].mor) - (q[0].out ? -1 : q[0].mor))[0]; if (!c) continue; const n = men(c[0].u), m = men(r.u); c[0].mor = (c[0].mor * n * (c[0].out ? 0 : 1) + r.mor * m) / (n + m || 1); c[0].u.push(...r.u); c[0].n0 = Math.max(1, n + m); c[0].out = false; r.u = []; r.out = true; M.res[s] = 1; ev.push(`${s}:odwód wspiera ${SN[c[1]]}`); } };
  const over = () => { const o = F.map(q => q.filter(c => c.out).length); return assault ? o[0] + o[1] > 0 : o[0] >= 2 || o[1] >= 2; };
  if (!assault) { // manewr: kto lepiej zna teren i wroga, wybiera pole bitwy
    const sc = S.map(q => q.skill + share(q.units, u => ['light', 'harch'].includes(bt(u.t))) * (b.wx === 'fog' ? 2 : 4) + rnd() * 3); if (Math.abs(sc[0] - sc[1]) > 1.2) { edge = sc[0] > sc[1] ? 0 : 1; lead[edge] *= 1.07; ev.push(`${edge}:lepszy manewr i wybór pola`); }
  }
  snap('start');
  for (let r = 0; r < 2 && !over(); r++) {
    const h: Hit[] = []; for (const s of [0, 1]) F[s].forEach((c, i) => { const t = target(s, i), sh = c.u.filter(q => V(s, q, 'fire') > 0); if (c.out || t < 0 || !sh.length) return; const l = power(men(sh)) * .02 * avg(s, sh, 'fire') / def(1 - s, F[1 - s][t]) * FIRE[terrain] * wx.fire * tac[s] * lead[s] * luck() * day[s][i]; M.fire[s] += l; h.push([1 - s, t, l, 0]); });
    apply(h, 'ostrzał'); snap('fire');
  }
  if (!assault && !over()) {
    const h: Hit[] = []; for (const s of [0, 1]) F[s].forEach((c, i) => {
      const t = target(s, i), ch = c.u.filter(q => V(s, q, 'charge') >= 3); if (c.out || t < 0 || !ch.length) return; const T = F[1 - s][t], n = men(ch), cav = men(ch.filter(q => UNITS[q.t].kind === 'cav')) / n, sp = share(T.u, q => bt(q.t) === 'spear') + share(T.u, q => q.t === 'levy') * .3;
      const l = power(n) * .02 * avg(s, ch, 'charge') * (1 - .6 * sp * cav) / def(1 - s, T) * (cav * CAV[terrain] * wx.cav + 1 - cav) * tac[s] * lead[s] * land(s) * luck() * day[s][i], back = Math.min(n, power(men(T.u))) * .02 * avg(1 - s, T.u, 'melee') * (1 + .5 * sp * cav) / def(s, { ...c, u: ch }) * luck();
      M.charge[s] += l; if (sp * cav > .3) M.spears[1 - s] += back; h.push([1 - s, t, l, n * cav > men(T.u) * .15 ? 10 * (1 - .6 * sp) * CAV[terrain] : 0], [s, i, back, 0]);
    }); apply(h, 'szarża'); reserves(); snap('charge');
  }
  for (let r = 0; r < 8 && !over(); r++) {
    const h: Hit[] = []; for (const s of [0, 1]) F[s].forEach((c, i) => { const t = target(s, i); if (c.out || t < 0) return; const fl = t !== i, l = power(men(c.u)) * .02 * avg(s, c.u, 'melee') * (wx.cav < 1 ? 1 - share(c.u, q => UNITS[q.t].kind === 'cav') * (1 - wx.cav) : 1) / (def(1 - s, F[1 - s][t]) * (fl ? .6 : 1)) * tac[s] * lead[s] * land(s) * luck() * day[s][i]; M.melee[s] += l; if (fl) M.flank[s]++; h.push([1 - s, t, l, (fl ? 15 : 0) + (assault ? 0 : r * TIRE * wx.tire)]); });
    apply(h, 'zwarcie'); if (!over()) reserves(); snap('melee');
  }
  const o = F.map(q => q.filter(c => c.out).length), held = !over(), win: 0 | 1 = held ? 1 : assault ? (o[1] ? 0 : 1) : o[0] === o[1] ? (F[0].reduce((t, c) => t + Math.max(0, c.mor), 0) > F[1].reduce((t, c) => t + Math.max(0, c.mor), 0) ? 0 : 1) : o[0] < o[1] ? 0 : 1, L = 1 - win;
  const all = [0, 1].map(s => [...F[s].flatMap(c => c.u), ...(R[s]?.u ?? []), ...fled[s]]);
  if (!held && !(assault && win === 1)) {
    const cs = share(all[win], q => UNITS[q.t].kind === 'cav') + share(all[win], q => ['light', 'harch'].includes(bt(q.t))) * .5, own = share(all[L], q => UNITS[q.t].kind === 'cav');
    const k = clamp((.10 + .30 * cs - .12 * own) * (terrain === 'f' || terrain === 'm' ? .6 : 1), .05, .4), n = men(all[L]); for (const q of all[L]) q.n *= 1 - k; lost[L] += n * k; if (n * k > 1) ev.push(`${L}:pościg zabiera ${Math.round(n * k)} ludzi`); snap('rout');
  }
  const left = all.map((u, s) => merge(sides(S[s]), u)) as [Unit[], Unit[]];
  if (win === 0 || !held) { const back = (start[win] - men(left[win])) * .3, n = men(left[win]) || 1; for (const q of left[win]) q.n = Math.round(q.n * (1 + back / n)); }
  for (const s of [0, 1]) left[s] = left[s].map(q => ({ ...q, n: Math.min(REG, Math.round(q.n)), x: Math.min(3, q.x + (s === win ? .5 : .2)) })).filter(q => q.n >= 25);
  // Trzy najważniejsze przyczyny wyniku, od najcięższej.
  const W = win, who = (s: number) => s === 0 ? 'atakującego' : 'obrońcy', why: [number, string][] = [], num = (x: number) => x.toFixed(1).replace('.', ',');
  const ratio = start[W] / Math.max(1, start[L]); if (ratio > 1.15) why.push([(ratio - 1) * 60, `Przewaga liczebna ${num(ratio)} do 1.`]);
  if (tac[W] > 1) why.push([48, `Taktyka „${TACS[S[W].tac].name}” trafiła w „${TACS[S[L].tac].name}”: siła ×1,2 przeciw ×0,85.`]);
  if (M.first && M.first[0] === L && !assault) why.push([34 + M.flank[W] * 5, `${SN[M.first[1]][0].toUpperCase() + SN[M.first[1]].slice(1)} ${who(L)} pękło w fazie: ${M.first[2]}.${M.flank[W] ? ' Reszta dostała cios z boku.' : ''}`.replace('Środek ' + who(L) + ' pękło', 'Środek ' + who(L) + ' pękł')]);
  if (M.charge[W] > start[L] * .012) why.push([M.charge[W] / start[L] * 1300, `Szarża ${who(W)} zabrała ${Math.round(M.charge[W])} ludzi i złamała ducha.`]);
  if (M.spears[W] > 5) why.push([M.spears[W] / start[L] * 1600, `Włócznicy ${who(W)} odparli szarżę jazdy. Napastnicy stracili ${Math.round(M.spears[W])}.`]);
  if (M.fire[W] > M.fire[L] * 1.3 && M.fire[W] > start[L] * .01) why.push([(M.fire[W] - M.fire[L]) / start[L] * 1100, `Lepszy ostrzał: ${Math.round(M.fire[W])} zabitych wobec ${Math.round(M.fire[L])}.`]);
  if (W === 1 && fort > .4) why.push([fort * 26, `Mury poziomu ${num(fort)} chroniły obrońców.`]); if (W === 1 && DEF[terrain] > 1.05 && !assault) why.push([(DEF[terrain] - 1) * 170, `Teren (${TNAME[terrain]}) pomógł obrońcom.`]);
  if (edge === W) why.push([17, `Lepszy manewr ${who(W)}: bitwa na wybranym przez niego polu.`]);
  if (wx.fire < .8 && share(S[L].units, isMis) > .3 && !assault) why.push([share(S[L].units, isMis) * 60, `${b.wx === 'rain' ? 'Deszcz' : 'Mgła'} odebrał${b.wx === 'rain' ? '' : 'a'} siłę strzelcom ${who(L)}.`]); if (wx.cav < .85 && share(S[L].units, q => UNITS[q.t].kind === 'cav') > .35 && !assault) why.push([share(S[L].units, q => UNITS[q.t].kind === 'cav') * 55, `${b.wx === 'rain' ? 'Rozmokła ziemia zatrzymała' : 'Śnieg zatrzymał'} jazdę ${who(L)}.`]);
  if (S[W].skill > S[L].skill + 1) why.push([(S[W].skill - S[L].skill) * 9, `Lepszy dowódca: ${S[W].skill} do ${S[L].skill}.`]); if (W === 1 && a.landing) why.push([25, 'Atakujący walczył prosto po desancie.']);
  if (M.res[W] && !M.res[L]) why.push([24, `Odwód ${who(W)} załatał linię w krytycznej chwili.`]); if (held) why.push([90, 'Atak wytracił impet. Obrońca utrzymał pole.']);
  const q0 = avg(W, S[W].units, 'melee') + def(W, mk(S[W], 0)) * .5, q1 = avg(L, S[L].units, 'melee') + def(L, mk(S[L], 0)) * .5; if (q0 > q1 * 1.12) why.push([(q0 / q1 - 1) * 90, `Lepsze wojsko ${who(W)} w zwarciu.`]);
  why.push([1, 'Wynik ważył się do końca. Zdecydowało szczęście.']);
  return { win, held, frames, start, lost: [0, 1].map(s => start[s] - men(left[s])) as [number, number], left, why: why.sort((p, q) => q[0] - p[0]).slice(0, 3).filter((q, i) => i === 0 || q[0] > 5).map(q => q[1]) };
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const sides = (s: Side) => s.units;
/** Oddziały zachowują kolejność i przydział do sektorów. */
function merge(orig: Unit[], now: Unit[]) { const pool = [...now]; return orig.map(o => { const i = pool.findIndex(q => q.t === o.t && q.s === o.s && q.x === o.x); return i < 0 ? { ...o, n: 0 } : { ...pool.splice(i, 1)[0] }; }); }
/** Szansa strony 0 z wielu szybkich symulacji. foeTac = null: taktyka wroga nieznana. */
export function odds(a: Side, b: Side, t: Terrain, rnd: () => number, assault = false, foeTac: Tac | null = null, n = 90) { let w = 0; for (let i = 0; i < n; i++) if (fight(a, { ...b, tac: foeTac ?? pickTac(b.units, rnd()) }, t, rnd, assault).win === 0) w++; return w / n; }
