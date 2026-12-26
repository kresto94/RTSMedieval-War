// Zasady gry. Bez DOM, deterministyczne: to samo ziarno i te same rozkazy dają ten sam przebieg.
import { bt, canTac, deploy, fight, men, odds, pickTac, REG, UNITS, UTS, type Result, type Side, type Tac, type Unit, type UT } from './battle.ts';
import { aiTurn, diplomacy } from './ai.ts';
import * as X from './diplo.ts';
import { eliteOf, UPS, UP_COST, UP_YEARS } from './elite.ts';
import { FACTIONS } from './factions.ts';
import * as C from './people.ts';
import * as N from './nobles.ts';
import * as Z from './siege.ts';
import * as L from './fief.ts';
import { backing, lateYear, room } from './late.ts';
import * as K from './tech.ts';
import * as F from './faith.ts';
import * as V from './events.ts';
import { hash, rng } from './rng.ts';
import { P } from './world.ts';
export const VERSION = 7, START = 1080, SEA_RANGE = 900;
export type BId = 'folw' | 'targ' | 'port' | 'kop' | 'kosz' | 'luk' | 'staj' | 'mach' | 'swia' | 'kanc' | 'uni' | 'dzielo' | 'mury';
export const BUILD: Record<BId, { name: string; cost: number; hint: string }> = {
  folw: { name: 'Folwark', cost: 90, hint: 'Podatek z prowincji +12% za poziom.' }, targ: { name: 'Targ', cost: 110, hint: 'Handel +40% za poziom.' },
  port: { name: 'Port', cost: 130, hint: 'Handel +25% i budowa statków.' }, kop: { name: 'Kopalnia', cost: 130, hint: '+14 grzywien rocznie za poziom.' },
  kosz: { name: 'Koszary', cost: 90, hint: 'Topornicy i większy zaciąg.' }, luk: { name: 'Strzelnica', cost: 80, hint: 'Łucznicy, od 2. poziomu kusznicy.' },
  staj: { name: 'Stajnie', cost: 110, hint: 'Lekka jazda, od 2. poziomu rycerstwo.' }, mach: { name: 'Warsztat oblężniczy', cost: 130, hint: 'Machiny oblężnicze.' },
  swia: { name: 'Świątynia', cost: 80, hint: 'Niepokój −6 za poziom.' }, kanc: { name: 'Kancelaria', cost: 150, hint: 'Podatek +8%, dwór ogarnia 2 prowincje więcej.' },
  uni: { name: 'Uniwersytet', cost: 170, hint: 'Punkty nauki. Szybsze odkrycia.' },
  dzielo: { name: 'Wielkie dzieło', cost: 700, hint: 'Katedra, meczet albo sobór na chwałę władcy. Tylko w stolicy. Handel +40%, niepokój −4 w całym państwie.' },
  mury: { name: 'Mury', cost: 100, hint: 'Forteca +1. Dłuższe oblężenie, trudniejszy szturm.' },
};
export const BIDS = Object.keys(BUILD) as BId[];
export interface Army { id: number; f: string; at: number; units: Unit[]; name: string; skill: number; mp: number; tac: Tac; siege: number | null; way?: 'podkop'; breach?: boolean; bribe?: number; tries?: number; avoid?: boolean; reb?: string; set?: boolean; who?: number; /** Hufiec lenny: numer prowincji, która go wystawiła. Nie bierze żołdu. */ vas?: number }
export interface Report { year: number; at: number; kind: 'pole' | 'szturm' | 'morze'; f: [string, string]; start: [number, number]; lost: [number, number]; win: 0 | 1; why: string[]; by?: string; show?: { r: Result; sides: [Side, Side]; ter: string } }
export interface State {
  v: number; seed: number; tick: number; year: number; end: number; player: string; owner: string[]; pop: number[]; gold: Record<string, number>; harvest: number[]; log: string[];
  tax: Record<string, number>; unrest: number[]; fort: number[]; gar: number[]; bld: Partial<Record<BId, number>>[]; bq: ({ b: BId; left: number } | null)[]; rq: { p: number; t: UT; f: string }[];
  armies: Army[]; ships: Record<string, number>; wars: Record<string, number>; truce: Record<string, number>; block?: Record<string, string>; know?: Record<string, number[]>; study?: Record<string, { i: number; p: number }>; fief?: Record<number, L.Fief>; nextId: number; rep: Report[]; over: '' | 'lost' | 'hegemon'; dip: X.Dip; court: C.Court; nob: N.Nob; rel: F.Rel; ev: V.Evs; up: Record<string, number[]>; work: Record<string, { i: number; left: number }>;
}
export const GOODS: Record<string, number> = { zboże: 6, sól: 9, futra: 9, bursztyn: 12, wełna: 8, wino: 9, żelazo: 11, srebro: 16, jedwab: 18, korzenie: 22 };
const byId = new Map(FACTIONS.map(f => [f.id, f])); export const fac = (id: string) => byId.get(id);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Kolejny strumień losowy tej partii. */
export const roll = (s: State) => rng((s.seed ^ Math.imul(++s.tick, 0x9E3779B1)) >>> 0);
const CAP: Record<string, number> = Object.fromEntries(FACTIONS.map(f => [f.id, P.findIndex(p => p.name === f.capital)]));
export const isCapital = (s: State, i: number) => !!s.owner[i] && fac(s.owner[i])!.capital === P[i].name;
export const lands = (s: State, f: string) => { const w = s.owner, l: number[] = []; for (let i = 0; i < w.length; i++) if (w[i] === f) l.push(i); return l; };
export const slots = (i: number) => 4 + (P[i].pop > 300 ? 1 : 0) + (FACTIONS.some(f => !f.late && f.capital === P[i].name) ? 1 : 0);
export const lvl = (s: State, i: number, b: BId) => b === 'mury' ? s.fort[i] : s.bld[i][b] ?? 0;
const HARCH = new Set(['hun', 'rus', 'rum', 'egy', 'mon']);

// ---------- start ----------
export const NAMES: Record<string, string[]> = { slav: ['Sieciech', 'Skarbimir', 'Wszebor', 'Mścisław', 'Świętopełk', 'Jarosław', 'Bogumił', 'Dobromir'], lat: ['Ryszard', 'Gotfryd', 'Rajmund', 'Hugon', 'Robert', 'Konrad', 'Teobald', 'Baldwin'], nord: ['Haakon', 'Erik', 'Sigurd', 'Torkel', 'Magnus', 'Knut', 'Ragnar', 'Ulf'], ort: ['Bazyli', 'Konstantyn', 'Nikefor', 'Andronik', 'Leon', 'Michał', 'Teodor', 'Jerzy'], isl: ['Hasan', 'Jusuf', 'Ibrahim', 'Mahmud', 'Umar', 'Ridwan', 'Tarik', 'Salim'], step: ['Subedej', 'Kadan', 'Orda', 'Burundaj', 'Nogaj', 'Telebuga', 'Szejban', 'Kuremsa'] };
export const culture = (f: string) => ['pol', 'rus', 'hun'].includes(f) ? 'slav' : ['nor', 'swe', 'den'].includes(f) ? 'nord' : f === 'byz' ? 'ort' : ['egy', 'rum', 'alm'].includes(f) ? 'isl' : f === 'mon' ? 'step' : 'lat';
export const PATTERN: Record<string, UT[]> = { slav: ['spear', 'bow', 'light', 'spear', 'axe', 'knight', 'levy', 'bow', 'light'], lat: ['spear', 'bow', 'knight', 'spear', 'axe', 'levy', 'light', 'xbow', 'spear'], nord: ['axe', 'spear', 'bow', 'axe', 'spear', 'levy', 'light', 'axe'], ort: ['spear', 'bow', 'light', 'axe', 'spear', 'knight', 'xbow', 'harch'], isl: ['spear', 'harch', 'bow', 'light', 'spear', 'harch', 'axe', 'levy'], step: ['harch', 'light', 'harch', 'harch', 'spear', 'light', 'harch'] };
export function makeArmy(s: State, f: string, at: number, units: Unit[]): Army { const r = roll(s), n = NAMES[culture(f)]; const a: Army = { id: s.nextId++, f, at, units: deploy(units), name: (n.filter(q => !s.armies.some(z => z.f === f && z.name === q)).concat(n))[Math.floor(r() * Math.max(1, n.filter(q => !s.armies.some(z => z.f === f && z.name === q)).length))], skill: Math.floor(r() * 4), mp: 0, tac: 'mur', siege: null }; a.mp = maxMp(a); a.tac = pickTac(a.units, r()); s.armies.push(a); return a; }
export const garMax = (s: State, i: number) => s.owner[i] ? Math.round((300 + s.fort[i] * 250 + s.pop[i]) * (isCapital(s, i) ? s.owner[i] === 'pap' ? 2.6 : 1.7 : 1) * (1 + K.gain(s, s.owner[i], 'gar') / 100)) : Math.round((s.nob.reb[i] ? 400 : 700) + s.fort[i] * 400 + s.pop[i] * 3);
export function newGame(player: string, years: number, seed: number, hard = 1): State {
  const z = <T>(v: () => T) => P.map(v), s: State = { v: VERSION, seed, tick: 0, year: START, end: START + years, player, owner: P.map(p => p.owner), pop: P.map(p => p.pop), gold: Object.fromEntries(FACTIONS.map(f => [f.id, f.gold])), harvest: z(() => 1), log: [], tax: Object.fromEntries(FACTIONS.map(f => [f.id, 1])), unrest: z(() => 4), fort: P.map(p => p.fort), gar: z(() => 0), bld: P.map((p, i) => startBuildings(p, i)), bq: z(() => null), rq: [], armies: [], ships: {}, wars: {}, truce: {}, nextId: 1, rep: [], over: '', dip: X.newDip(hard), court: C.NO_COURT(), nob: N.NO_NOB(), rel: F.NO_REL(), ev: V.NO_EV(), up: Object.fromEntries(FACTIONS.map(f => [f.id, []])), work: {}, know: {}, study: {} }; C.initCourt(s); N.initNobles(s); L.initFiefs(s);
  P.forEach((_, i) => { s.gar[i] = garMax(s, i); s.unrest[i] = unrestGoal(s, i); });
  for (const f of FACTIONS) {
    s.ships[f.id] = 0; if (f.late) continue; const l = lands(s, f.id), cap = P.findIndex(p => p.name === f.capital), room = Math.max(f.id === 'rum' ? 34 : f.id === 'ven' ? 19 : f.id === 'ire' ? 8 : f.id === 'wal' ? 7 : 10, budget(s, f.id).net * .5), pat = PATTERN[culture(f.id)], units: Unit[] = [];
    for (let up = 0, k = 0; k < 24; k++) { let t = pat[k % pat.length]; if (up + UNITS[t].up > room) t = 'levy'; if (up + UNITS[t].up > room) break; up += UNITS[t].up; units.push({ t, n: REG, x: 0, s: 1 }); }
    makeArmy(s, f.id, cap, units); s.ships[f.id] = Math.min(12, Math.ceil(l.filter(i => P[i].port).length * (['ven', 'den', 'nor', 'byz'].includes(f.id) ? 1.5 : f.id === 'wal' ? .3 : .6))) + (f.id === 'ven' ? 6 : 0);
  }
  s.truce[key('byz', 'rum')] = START + 10; // układ Aleksego Komnena z Rumem (1081)
  return s;
}
function startBuildings(p: typeof P[number], i: number) {
  const cap = FACTIONS.some(f => !f.late && f.capital === p.name), w: [BId, number, boolean][] = cap ? [['staj', 2, true], ['luk', 2, true], ['kosz', 1, true], ['targ', 1, true], ['port', 1, !!p.port]] : [['luk', 1, p.fort > 0], ['staj', 1, p.fort > 1], ['port', 1, !!p.port && p.pop > 180], ['folw', 1, p.fert > 3], ['targ', 1, p.pop > 350]];
  return Object.fromEntries(w.filter(q => q[2]).slice(0, slots(i) - 1).map(q => [q[0], q[1]])) as Partial<Record<BId, number>>;
}

// ---------- gospodarka ----------
export const TAX = [{ name: 'Niski', m: .72, u: -6 }, { name: 'Zwykły', m: 1, u: 0 }, { name: 'Wysoki', m: 1.32, u: 16 }];
export function provIncome(s: State, i: number) {
  const p = P[i], o = s.owner[i], b = s.bld[i], tax = s.pop[i] * (.05 + .015 * p.fert) * s.harvest[i] * (1 + .12 * (b.folw ?? 0) + .08 * (b.kanc ?? 0)) * (1 + K.gain(s, o, 'tax') / 100) * TAX[s.tax[o] ?? 1].m * (o === 'eng' || o === 'byz' ? 1.12 : 1);
  const trade = GOODS[p.good] * (p.port ? 1.5 : 1) * (1 + .4 * (b.targ ?? 0) + .4 * (b.dzielo ?? 0) + .25 * (b.port ?? 0)) * (o === 'ven' ? 2 : 1) * (o === 'egy' && p.good === 'korzenie' ? 1.5 : 1) * (p.port && Z.blocked(s, o) ? .45 : 1) * (1 + K.gain(s, o, 'trade') / 100);
  return Math.round((tax + trade + (b.kop ? (14 + K.gain(s, o, 'mine')) * b.kop : 0)) * (1 - s.unrest[i] / 140) * (besieger(s, i) ? .4 : 1) * N.incomeCut(s, i));
}
export const unitUp = (u: Unit[]) => u.reduce((a, q) => a + UNITS[q.t].up, 0);
/** Dochód z samych prowincji. */
export const grossIncome = (s: State, f: string) => { let t = 0; for (let i = 0; i < s.owner.length; i++) if (s.owner[i] === f) t += provIncome(s, i); return t; };
/** Jaka część danin trafia do władcy. Wielcy książęta zatrzymują swoje, małe dwory ściągają sprawniej. */
export const HOLD: Record<string, number> = { hre: .56, fra: .6, byz: .84, eng: 1, egy: 1, pol: 1.45, rus: 1.08, sco: 1.25, nor: 1.35, swe: 1.2, den: 1.12, hun: 1.45, cas: 1.35, rum: 1.7, ven: 1.25, pap: 1.2 };
export function budget(s: State, f: string) {
  const l = lands(s, f), inc = Math.round(grossIncome(s, f) * (HOLD[f] ?? 1) * (1 + (C.rule(s, f, 'gov') - 5) * .015) * F.seeIncome(s, f) * (1 + V.incMod(s, f) / 100) * (s.dip.hard === 3 && f !== s.player ? 1.25 : 1)), trade = X.tradeFlow(s, f), feud = X.vassalFlow(s, f) + L.fiefFlow(s, f), trib = X.tribute(s, f) + backing(s, f), over = Math.max(0, l.length - capacity(s, f)), court = Math.round(6 + 6 * l.length ** 1.25 + over * 6), forts = l.reduce((a, i) => a + s.fort[i] * 3, 0), army = Math.round(s.armies.reduce((a, q) => a + (q.f === f && q.vas === undefined ? unitUp(q.units) : 0), 0) * (1 - K.gain(s, f, 'pay') / 100)), fleet = Math.round((s.ships[f] ?? 0) * (s.block?.[f] ? 3 : 2) * (1 - K.gain(s, f, 'fleet') / 100)), waste = Math.round(Math.max(0, s.gold[f] - 2000) * .09 + Math.max(0, s.gold[f] - 3000) * .2);
  return { income: inc, trade, feud, trib, court, forts, army, fleet, waste, net: inc + trade + feud + trib - court - forts - army - fleet - waste };
}
export const capacity = (s: State, f: string) => 10 + V.capBy(s, f) + K.gain(s, f, 'cap') + 2 * lands(s, f).reduce((a, i) => a + (s.bld[i].kanc ?? 0), 0);
export const people = (s: State, f: string) => lands(s, f).reduce((a, i) => a + s.pop[i], 0);
export const power = (u: Unit[]) => u.reduce((a, q) => { const k = UNITS[q.t]; return a + q.n / REG * (k.melee + k.def * .6 + k.charge * .4 + k.fire * .6) * (1 + q.x * .06); }, 0);
export const armed = (s: State, f: string) => s.armies.reduce((a, q) => a + (q.f === f ? men(q.units) : 0), 0);
export const might = (s: State, f: string) => s.armies.reduce((a, q) => a + (q.f === f ? power(q.units) : 0), 0);
export function ranking(s: State) { return FACTIONS.map(f => ({ f, n: lands(s, f.id).length, pop: people(s, f.id), inc: budget(s, f.id).income, men: armed(s, f.id) })).map(r => ({ ...r, score: r.n ? Math.round(r.n * 10 + r.pop / 20 + r.inc / 5 + r.men / 200) : 0 })).sort((a, b) => b.score - a.score); }
export function unrestGoal(s: State, i: number) {
  const o = s.owner[i]; if (!o) return 0; const f = fac(o)!;
  return Math.max(0, unrestWhy(s, i).reduce((a, q) => a + q[1], 0) + (f ? 0 : 0));
}
/** Składniki niepokoju z powodami, te same dla gracza i komputera. */
export function unrestWhy(s: State, i: number): [string, number][] {
  const o = s.owner[i]; if (!o) return []; const f = fac(o)!, over = lands(s, o).length - capacity(s, o), w: [string, number][] = [['zwykłe swary', 4]], t = TAX[s.tax[o]].u;
  if (t) w.push([t > 0 ? 'wysoki podatek' : 'niski podatek', t]); if (P[i].faith !== f.faith) w.push(['inna wiara', 14]); if (over > 0) w.push(['za duże państwo', over * 3]); if (P[i].owner !== o && !X.GOALS[o].has(i)) w.push(['obca władza', 12]); if (s.gold[o] < 0) w.push(['długi', 20]);
  if (s.harvest[i] < .82) w.push(['nieurodzaj', 8]); if (o === 'hre') w.push(['opór książąt', 11]); if (o === 'byz') w.push(['spiski', 11]); if ((s.court.shaky[o] ?? 0) > s.year) w.push(['chwiejny tron', C.ageOf(s, C.king(s, o) ?? { born: 0 } as C.Person) < 16 ? 12 : 7]); { const v = C.rule(s, o, 'int') - 5; if (v) w.push([v > 0 ? 'szpiedzy dworu' : 'nieudolny dwór', -v]); } w.push(...N.unrestBy(s, i), ...F.unrestBy(s, o)); { const v = K.gain(s, o, 'calm'); if (v) w.push(['spisane prawa', -v]); } if (s.bld[i].swia) w.push(['świątynia', -6 * s.bld[i].swia!]); { const c = CAP[o], d = c !== undefined && s.owner[c] === o ? s.bld[c].dzielo ?? 0 : 0; if (d) w.push(['wielkie dzieło', -4 * d]); } if (s.armies.some(a => a.f === o && a.at === i)) w.push(['obecność armii', -10]);
  return w;
}

// ---------- budowa i zaciąg ----------
export function buildCost(s: State, i: number, b: BId) { return Math.round(BUILD[b].cost * (lvl(s, i, b) + 1) * (1 - K.gain(s, s.owner[i], 'build') / 100)); }
export function buildBlock(s: State, i: number, b: BId): string {
  const L = lvl(s, i, b), p = P[i]; if (s.bq[i]) return 'trwa inna budowa'; if (besieger(s, i)) return 'oblężenie'; if (L >= (b === 'mury' ? 5 : 3)) return 'najwyższy poziom';
  if (b === 'dzielo') { if (!isCapital(s, i)) return 'tylko w stolicy'; if (s.pop[i] < 120) return 'miasto jest za małe'; } if (b === 'port' && !p.port) return 'brak dostępu do morza'; if (b === 'kop' && !['żelazo', 'srebro', 'sól'].includes(p.good) && p.terrain !== 'm') return 'brak złóż';
  if (!L && b !== 'mury' && b !== 'dzielo' && Object.keys(s.bld[i]).filter(q => q !== 'dzielo').length >= slots(i)) return 'brak miejsca'; if (s.gold[s.owner[i]] < buildCost(s, i, b)) return 'za mało grzywien'; return '';
}
export function startBuild(s: State, i: number, b: BId) { if (buildBlock(s, i, b)) return false; s.gold[s.owner[i]] -= buildCost(s, i, b); s.bq[i] = { b, left: b === 'dzielo' ? 6 : Math.min(3, lvl(s, i, b) + 1) }; return true; }
export function unitCost(f: string, t: UT) { const k = UNITS[t].kind, b = bt(t), m = f === 'pol' && k === 'cav' ? .8 : f === 'hun' && (b === 'light' || b === 'harch') ? .75 : f === 'rum' && b === 'harch' ? .7 : f === 'swe' && (b === 'levy' || b === 'spear') ? .75 : 1; return Math.round(UNITS[t].cost * m); }
export const recruitCap = (s: State, i: number) => 1 + (s.bld[i].kosz ?? 0) + (isCapital(s, i) ? 1 : 0) + (s.owner[i] === 'hre' ? 1 : 0);
export const recruiting = (s: State, i: number) => s.rq.filter(q => q.p === i).length;
export function recruitBlock(s: State, i: number, t: UT): string {
  const o = s.owner[i], n = UNITS[t].need, only = UNITS[t].only; if (besieger(s, i)) return 'oblężenie'; if (only) { if (only !== o) return 'obca formacja'; if (P[i].owner !== o) return 'tylko na ziemiach rodzimych'; if (eliteCount(s, o) >= eliteMax(s, o)) return `limit formacji: ${eliteMax(s, o)}`; } if (t === 'harch' && !HARCH.has(o) && P[i].terrain !== 's') return 'tylko ludy stepu'; if (n && lvl(s, i, n[0] as BId) < n[1]) return `wymaga: ${BUILD[n[0] as BId].name.toLowerCase()} ${n[1]}`;
  if (recruiting(s, i) >= recruitCap(s, i)) return 'limit zaciągu na ten rok'; if (s.pop[i] < P[i].pop * .45) return 'za mało ludzi'; if (s.unrest[i] > 60) return 'bunt wisi w powietrzu'; if (s.gold[o] < unitCost(o, t)) return 'za mało grzywien'; return '';
}
/** Unikalna formacja: dwa oddziały i jeden więcej na każde trzy prowincje. */
export const eliteMax = (s: State, f: string) => 2 + Math.floor(lands(s, f).length / 3);
export const eliteCount = (s: State, f: string) => { const e = eliteOf(f); return s.rq.filter(q => q.f === f && q.t === e).length + s.armies.reduce((t, a) => t + (a.f === f ? a.units.filter(u => u.t === e).length : 0), 0); };
/** Ulepszenia państwa: jedno naraz, każde kolejne droższe. */
export function upBlock(s: State, f: string, i: number): string { const own = s.up[f] ?? []; if (own.includes(i)) return 'gotowe'; if (s.work[f]) return s.work[f].i === i ? `gotowe za ${s.work[f].left} l.` : 'trwa inne ulepszenie'; return s.gold[f] < UP_COST[own.length] ? 'za mało grzywien' : ''; }
export const upCost = (s: State, f: string) => UP_COST[Math.min(2, (s.up[f] ?? []).length)];
export function startUp(s: State, f: string, i: number) { if (upBlock(s, f, i)) return false; s.gold[f] -= upCost(s, f); s.work[f] = { i, left: UP_YEARS }; return true; }
export function recruit(s: State, i: number, t: UT) { if (recruitBlock(s, i, t)) return false; const f = s.owner[i]; s.gold[f] -= unitCost(f, t); s.pop[i] -= REG / 1000; s.rq.push({ p: i, t, f }); return true; }
export function unrecruit(s: State, i: number, t: UT) { const k = s.rq.findIndex(q => q.p === i && q.t === t); if (k < 0) return; const [q] = s.rq.splice(k, 1); s.gold[q.f] += unitCost(q.f, t); s.pop[i] += REG / 1000; }
export const shipCost = (f: string) => f === 'den' || f === 'nor' ? 28 : 40;
export const shipMax = (s: State, f: string) => lands(s, f).reduce((a, i) => a + (P[i].port ? 1 + 2 * (s.bld[i].port ?? 0) : 0), 0) * 2;
export function buyShip(s: State, f: string) { if (s.gold[f] < shipCost(f) || s.ships[f] >= shipMax(s, f)) return false; s.gold[f] -= shipCost(f); s.ships[f]++; return true; }

// ---------- wojna i pokój ----------
export const key = (a: string, b: string) => a < b ? a + '|' + b : b + '|' + a;
export const atWar = (s: State, a: string, b: string) => a !== b && (!a || !b || key(a, b) in s.wars);
export const enemies = (s: State, f: string) => Object.keys(s.wars).flatMap(k => { const [a, b] = k.split('|'); return a === f ? [b] : b === f ? [a] : []; });
export const declare = X.startWar, warBlock = X.warStop;
export function sendHome(s: State, q: Army) { const h = lands(s, q.f).filter(i => !foesAt(s, q.f, i).length).sort((x, y) => dist(x, q.at) - dist(y, q.at))[0]; q.siege = null; if (h === undefined) s.armies = s.armies.filter(a => a !== q); else { q.at = h; q.mp = 0; } }
export const dist = (a: number, b: number) => Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y);

// ---------- armie ----------
export const maxMp = (a: Army) => a.units.length && a.units.every(q => UNITS[q.t].kind === 'cav') ? 4 : 3;
const STEP: Record<string, number> = { p: 1, s: 1, h: 1, d: 1.5, f: 1.5, w: 1.5, m: 2 };
export const besieger = (s: State, i: number) => s.armies.find(a => a.siege !== null && a.at === i);
export const foesAt = (s: State, f: string, i: number) => s.armies.filter(a => a.at === i && a.f !== f && atWar(s, f, a.f));
export const shipsNeeded = (a: Army) => Math.ceil(a.units.length / (a.f === 'den' ? 3 : 2));
export interface Go { cost: number; kind: 'move' | 'fight' | 'siege' | 'war'; sea?: number }
/** Prowincje w zasięgu armii w tym roku. Wejście na obcą ziemię kończy marsz. */
export function reach(s: State, a: Army): Map<number, Go> {
  const out = new Map<number, Go>(), best = new Map([[a.at, 0]]), q: [number, number][] = [[a.at, 0]];
  const kind = (i: number): Go['kind'] => foesAt(s, a.f, i).length ? 'fight' : X.access(s, a.f, s.owner[i]) ? 'move' : a.f && L.liege(s, i) && !atWar(s, a.f, L.liege(s, i)) ? X.access(s, a.f, L.liege(s, i)) ? 'move' : 'war' : atWar(s, a.f, s.owner[i]) ? 'siege' : 'war';
  if (a.mp > 0) while (q.length) { q.sort((x, y) => x[1] - y[1]); const [i, c] = q.shift()!; if (c > best.get(i)!) continue; for (const n of P[i].adj) { const e = Math.min(c + STEP[P[n].terrain], c === 0 ? a.mp : 99); if (e > a.mp || e >= (best.get(n) ?? 1e9)) continue; const k = kind(n); best.set(n, e); out.set(n, { cost: e, kind: k }); if (k === 'move') q.push([n, e]); } }
  if (P[a.at].port && a.mp >= maxMp(a) && s.ships[a.f] >= shipsNeeded(a) && a.units.length && (X.access(s, a.f, s.owner[a.at]) || a.siege !== null)) for (const [n, km] of P[a.at].sea) if (km <= SEA_RANGE && !out.has(n)) out.set(n, { cost: a.mp, kind: kind(n), sea: km });
  out.delete(a.at); return out;
}
export const sideOf = (a: Army, over: Partial<Side> = {}): Side => ({ f: a.f, units: a.units, skill: a.skill, tac: a.tac, ...over }), upOf = (s: State, f: string) => [...(s.up[f] ?? []), ...K.unitTechs(s, f)];
export function fieldSides(s: State, a: Army, foe: Army, at: number, sea = false): [Side, Side] { return [sideOf(a, { up: upOf(s, a.f), landing: sea && a.f !== 'nor' }), sideOf(foe, { wx: Z.weather(s, at, Z.season(a)), up: upOf(s, foe.f), highland: foe.f === 'sco' && s.owner[at] === 'sco' && 'hm'.includes(P[at].terrain) })]; }
export function garrison(s: State, i: number): Unit[] { const n = s.gar[i], o: Unit[] = []; for (const [t, k] of [['levy', .45], ['spear', .35], ['bow', .2]] as [UT, number][]) for (let m = Math.round(n * k); m > 0; m -= REG) o.push({ t, n: Math.min(REG, m), x: 0, s: 1 }); return o; }
export const wallsNow = (s: State, a: Army) => Math.max(0, s.fort[a.at] - a.units.filter(q => bt(q.t) === 'siege').reduce((t, q) => t + q.n / REG, 0) * .75 - (a.siege ?? 0) * 1.5 - (a.breach ? 2 : 0));
export function assaultSides(s: State, a: Army): [Side, Side] { return [sideOf(a, { up: upOf(s, a.f) }), { f: s.owner[a.at], up: upOf(s, s.owner[a.at]), units: garrison(s, a.at), skill: 1, tac: 'mur', wx: Z.weather(s, a.at, 2), fort: wallsNow(s, a) }]; }
export function chance(s: State, a: Army, foe: Army | null, at: number, sea = false, n = 90) { const r = rng(s.seed + s.year * 131 + at), [x, y] = foe ? fieldSides(s, a, foe, at, sea) : assaultSides(s, a); return odds(x, y, P[at].terrain, r, !foe, foe ? (scouting(a, foe) === 2 ? foe.tac : null) : 'mur', n); }
/** Co wiadomo o wrogu: 0 tylko liczebność, 1 skład, 2 także taktyka. */
export function scouting(a: Army, foe: Army) { const e = (q: Army) => men(q.units.filter(u => ['light', 'harch'].includes(bt(u.t)))); return e(a) === 0 ? 0 : e(a) > e(foe) ? 2 : 1; }
function record(s: State, at: number, kind: Report['kind'], f: [string, string], r: Pick<Result, 'start' | 'lost' | 'win' | 'why'>, show?: Report['show']) { X.addScore(s, f[r.win], f[1 - r.win], Math.min(14, 3 + r.lost[1 - r.win] / 250)); s.rep.push({ year: s.year, at, kind, f, start: r.start, lost: r.lost, win: r.win, why: r.why, ...(f.includes(s.player) && show ? { show } : {}) }); if (s.rep.length > 30) s.rep.shift(); }
const drop = (s: State, a: Army) => { s.armies = s.armies.filter(q => q !== a); };
function tidy(s: State, a: Army) { a.units = a.units.filter(u => u.n >= 25); if (!a.units.length) drop(s, a); }
function retreat(s: State, a: Army) { a.siege = null; a.mp = 0; const o = P[a.at].adj.filter(n => X.access(s, a.f, s.owner[n]) && (a.f || s.nob.reb[n] === a.reb) && !foesAt(s, a.f, n).length); if (!o.length) { drop(s, a); return false; } a.at = o.sort((x, y) => s.fort[y] - s.fort[x])[0]; return true; }
/** Łączy wszystkie armie jednego władcy w prowincji. */
export function mergeAt(s: State, f: string, i: number): Army | null { const g = s.armies.filter(a => a.f === f && a.at === i); if (!g.length) return null; const a = g.sort((x, y) => y.skill - x.skill || y.units.length - x.units.length)[0]; if (g.length > 1) { if (g.some(q => q.breach)) a.breach = true; const w = g.find(q => q.way); if (w && !a.breach) a.way = w.way; a.mp = Math.min(...g.map(q => q.mp)); a.siege = g.reduce((t, q) => q.siege === null ? t : Math.max(t ?? 0, q.siege), null as number | null); for (const q of g) if (q !== a) { a.units.push(...q.units); drop(s, q); } a.units = pack(a.units); if (!a.set) a.units = deploy(a.units); } return a; }
/** Skleja nadwątlone oddziały tego samego typu. */
function pack(u: Unit[]) { const o: Unit[] = []; for (const q of u) { const m = o.find(p => p.t === q.t && p.n < REG && p.s === q.s); if (!m || q.n >= REG) { o.push({ ...q }); continue; } const k = Math.min(REG - m.n, q.n); m.x = (m.x * m.n + q.x * k) / (m.n + k); m.n += k; if (q.n - k >= 25) o.push({ ...q, n: q.n - k }); } return o; }
export function split(s: State, a: Army): Army | null { if (a.units.length < 2) return null; const sorted = [...a.units].sort((x, y) => x.t < y.t ? -1 : x.t > y.t ? 1 : 0), two = sorted.filter((_, i) => i % 2), b = makeArmy(s, a.f, a.at, two); b.mp = a.mp; a.units = deploy(sorted.filter((_, i) => !(i % 2))); a.set = false; if (!canTac(a.units, a.tac)) a.tac = pickTac(a.units, .5); return b; }
export interface Outcome { r?: Result; sides?: [Side, Side]; assault?: boolean; msg?: string; taken?: boolean }
/** Przeprawa: wrogie okręty w pobliżu mogą przeciąć szlak. Zwraca false, gdy desant zawrócił. */
function crossing(s: State, a: Army, to: number): string | null {
  const r = roll(s); for (const e of enemies(s, a.f)) { const n = s.ships[e] ?? 0; const shut = Z.targets(s, e).includes(a.f); if (n < 2 || !shut && !lands(s, e).some(i => P[i].port && dist(i, to) < 450) || r() > (shut ? .85 : .6)) continue; const own = s.ships[a.f], p = own * (a.f === 'ven' ? 1.4 : 1) / (own * (a.f === 'ven' ? 1.4 : 1) + n), win = r() < p, m0 = men(a.units);
    s.ships[a.f] = Math.max(0, own - Math.ceil(own * (win ? .1 : .4))); s.ships[e] = Math.max(0, n - Math.ceil(n * (win ? .4 : .1))); if (!win) for (const u of a.units) u.n = Math.round(u.n * .75);
    record(s, to, 'morze', [a.f, e], { start: [own, n], lost: [Math.ceil(own * (win ? .1 : .4)), Math.ceil(n * (win ? .4 : .1))], win: win ? 0 : 1, why: [win ? 'Flota przebiła się i osłoniła transport.' : `Transport zawrócił. Utonęło ${m0 - men(a.units)} ludzi.`] }); if (!win) { a.mp = 0; tidy(s, a); return `Flota (${fac(e)!.name}) zatopiła część transportów. Armia zawróciła.`; } }
  return null;
}
/** Marsz lub atak. Wojna musi być już wypowiedziana. */
export function march(s: State, a: Army, to: number): Outcome {
  const g = reach(s, a).get(to); if (!g || g.kind === 'war') return { msg: 'Tam nie dojdziesz.' }; const from = a.at;
  if (g.sea !== undefined) { const m = crossing(s, a, to); if (m) return { msg: m }; }
  if (g.kind === 'fight') {
    const e = foesAt(s, a.f, to).sort((x, y) => power(y.units) - power(x.units))[0], foe = mergeAt(s, e.f, to)!;
    if (Z.evades(s, foe, a) && foesAt(s, a.f, to).length === 1 && roll(s)() < Z.slipOdds(s, foe, a)) { retreat(s, foe); a.siege = null; a.at = to; a.mp = 0; if (foe.f === s.player) s.log.push(`${foe.name} uniknął bitwy: ${P[to].name}. Wycofał się w porządku.`); settle(s, a); return { msg: `${foe.name} nie przyjął bitwy i odszedł. Zajmujesz pole.` }; }
    const sd = fieldSides(s, a, foe, to, g.sea !== undefined), sides = structuredClone(sd), r = fight(sd[0], sd[1], P[to].terrain, roll(s)); record(s, to, 'pole', [a.f, foe.f], r, { r, sides, ter: P[to].terrain }); if (a.reb || foe.reb) s.rep[s.rep.length - 1].by = 'Buntownicy';
    toll(s, a, r, 0); toll(s, foe, r, 1); C.deed(s, r.win ? foe.f : a.f, 'win'); a.units = r.left[0]; foe.units = r.left[1]; a.mp = 0; const back = a.siege;
    if (r.win === 0) { if (foe.units.length) retreat(s, foe); else drop(s, foe); if (s.armies.includes(foe)) tidy(s, foe); a.siege = null; a.at = to; } else a.siege = back;
    tidy(s, a); if (r.win === 0 && s.armies.includes(a)) settle(s, a); return { r, sides };
  }
  a.siege = null; a.at = to; a.mp = g.kind === 'move' && g.sea === undefined ? Math.max(0, a.mp - g.cost) : 0; if (a.mp < 1) a.mp = 0; settle(s, a); void from; return {};
}
/** Dowódca może zginąć. Informacja trafia do raportu z bitwy. */
function toll(s: State, a: Army, r: Result, i: 0 | 1) { if (!a.f) return; const n = C.fate(s, a, r.win === i, r.lost[i] / Math.max(1, r.start[i])), q = s.rep[s.rep.length - 1]; if (n) q.why = [...q.why, `Poległ dowódca: ${n} (${fac(a.f)!.name}).`]; }
function settle(s: State, a: Army) { const l = L.liege(s, a.at); if (s.owner[a.at] !== a.f && !(l && (l === a.f || !atWar(s, a.f, l))) && atWar(s, a.f, s.owner[a.at]) && !besieger(s, a.at)) Z.fresh(a); if (s.armies.filter(q => q.f === a.f && q.at === a.at).length > 1) mergeAt(s, a.f, a.at); }
export function assault(s: State, a: Army): Outcome {
  if (a.siege === null || a.mp < 0) return { msg: 'Ta armia niczego nie oblega.' }; if (!a.siege) return { msg: 'Drabiny i tarany będą gotowe za rok.' }; const i = a.at, sd = assaultSides(s, a), sides = structuredClone(sd), r = fight(sd[0], sd[1], P[i].terrain, roll(s), true); record(s, i, 'szturm', [a.f, s.owner[i]], r, { r, sides, ter: P[i].terrain }); if (a.reb || s.nob.reb[i]) s.rep[s.rep.length - 1].by = 'Buntownicy';
  const f = a.f; C.deed(s, f, 'assault'); toll(s, a, r, 0); a.units = r.left[0]; a.mp = -1; s.gar[i] = men(r.left[1]); tidy(s, a); let taken = false; if (r.win === 0) { capture(s, i, f); taken = true; } return { r, sides, assault: true, taken };
}
/** Koniec państwa bez ziemi: wojsko, umowy i wojny znikają razem z nim. */
function fall(s: State, f: string) { s.armies = s.armies.filter(a => a.f !== f); s.rq = s.rq.filter(q => q.f !== f); X.bury(s, f); s.ships[f] = 0; X.say(s, `${fac(f)!.name} znika z mapy.`); if (f === s.player) s.over = 'lost'; }
export function capture(s: State, i: number, f: string) {
  if (!f) { N.seize(s, i); return; }
  const old = s.owner[i], lord = L.liege(s, i), cap = !!old && fac(old)!.capital === P[i].name; s.owner[i] = f; s.unrest[i] = P[i].owner === f ? 12 : f === 'cas' ? 24 : 42; s.gar[i] = Math.round(garMax(s, i) * .3); if (s.fort[i] > 1) s.fort[i]--; s.bq[i] = null; s.rq = s.rq.filter(q => q.p !== i); s.pop[i] *= .96; for (const a of s.armies) if (a.at === i) a.siege = null;
  if (s.fief) delete s.fief[i]; if (lord && lord !== f) { X.addScore(s, f, lord, 14); X.remember(s, lord, f, 'zabrane lenno', -10); } if (N.retake(s, i, f)) return; C.deed(s, f, 'gain'); C.deed(s, old, 'loss'); X.onCapture(s, i, old, f, cap); if (!old) return; if (cap) { const g = Math.round(Math.max(0, s.gold[old]) * .3); s.gold[old] -= g; s.gold[f] += g; }
  if (!lands(s, old).length) fall(s, old);
  if (!s.over && f === s.player && lands(s, f).length >= 35 && FACTIONS.filter(q => q.id !== f && s.owner[P.findIndex(p => p.name === q.capital)] === f).length >= 2) s.over = 'hegemon';
}
export function siegeRate(s: State, a: Army) { const i = a.at, eng = Math.min(3, a.units.filter(q => bt(q.t) === 'siege').length), shut = !!P[i].port && Z.blocked(s, s.owner[i]), sea = P[i].port && s.owner[i] && !shut && (s.ships[a.f] ?? 0) <= (s.ships[s.owner[i]] ?? 0); return V.siegeMod(s) * (1 + K.gain(s, a.f, 'siege') / 100) / (1 + s.fort[i]) * (1 + .35 * eng) * (sea ? .6 : shut ? 1.15 : 1) * (a.way ? .75 : 1) * (a.breach ? 1.2 : 1) * (men(a.units) < s.gar[i] * .8 ? .5 : 1); }
export const supply = (s: State, i: number, f: string) => Math.round((1500 + s.pop[i] * 10 + P[i].fert * 300) * ('md'.includes(P[i].terrain) ? .6 : 1) * (s.owner[i] === f ? 1 : .8));

/** Odsyła wojska z ziem, na których nie mają już prawa stać. */
function expel(s: State) { for (const a of [...s.armies]) if (s.owner[a.at] && s.owner[a.at] !== a.f && !X.access(s, a.f, s.owner[a.at]) && !atWar(s, a.f, s.owner[a.at])) sendHome(s, a); }
// ---------- koniec roku ----------
export function endTurn(old: State): State {
  if (old.year >= old.end || old.over) return old; const s = structuredClone(old); if (s.ev.now) { V.choose(s, V.byId(s.ev.now.id).ch.length - 1); s.ev.now = null; } s.log = []; s.rep = []; for (const o of s.dip.offers) if (o.k === 'call') X.answerCall(s, o.f, o.foe!, false); s.dip.news = []; s.dip.offers = []; s.dip.ap = X.AP; s.year++;
  C.courtYear(s); N.nobleYear(s); F.faithYear(s); V.eventYear(s); X.age(s); diplomacy(s); for (let k = 0; k < FACTIONS.length; k++) { const f = FACTIONS[(k * 7 + s.year * 3) % FACTIONS.length].id; if (f !== s.player && lands(s, f).length) aiTurn(s, f); }
  expel(s); lateYear(s); Z.blockYear(s); L.fiefYear(s); K.scienceYear(s);
  for (const a of [...s.armies]) if (a.siege !== null && s.armies.includes(a)) { Z.digYear(s, a); const i = a.at, o = s.owner[i]; a.siege += siegeRate(s, a); s.gar[i] = Math.round(s.gar[i] * .9); if (a.siege >= .999) { capture(s, i, a.f); if (a.f === s.player || o === s.player) s.log.push(`${P[i].name} ${a.f === s.player ? 'poddaje się Tobie' : 'pada po oblężeniu'}.`); } }
  for (const f of Object.keys(s.work)) if (!lands(s, f).length) delete s.work[f]; else if (--s.work[f].left <= 0) { s.up[f] = [...(s.up[f] ?? []), s.work[f].i]; if (f === s.player) s.log.push(`Ulepszenie gotowe: ${UPS[f][s.work[f].i].name}.`); delete s.work[f]; }
  for (const f of FACTIONS) s.gold[f.id] += lands(s, f.id).length ? budget(s, f.id).net : 0;
  P.forEach((p, i) => { const q = s.bq[i]; if (q && !besieger(s, i) && --q.left <= 0) { if (q.b === 'mury') s.fort[i] = Math.min(5, s.fort[i] + 1); else s.bld[i][q.b] = (s.bld[i][q.b] ?? 0) + 1; s.bq[i] = null; if (q.b === 'swia') C.deed(s, s.owner[i], 'church'); if (s.owner[i] === s.player) s.log.push(`${p.name}: gotowe ${BUILD[q.b].name.toLowerCase()}.`); } });
  for (const q of s.rq) { if (s.owner[q.p] !== q.f) continue; const u: Unit = { t: q.t, n: REG, x: 0, s: 1 }, a = s.armies.find(z => z.f === q.f && z.at === q.p); if (a) { if (a.set) { u.s = UNITS[q.t].kind === 'cav' ? 0 : 1; a.units.push(u); } else a.units = deploy([...a.units, u]); } else makeArmy(s, q.f, q.p, [u]); } s.rq = [];
  for (const a of [...s.armies]) { // zaopatrzenie i uzupełnienia
    const here = s.armies.filter(q => q.at === a.at).reduce((t, q) => t + men(q.units), 0), k = (here > supply(s, a.at, a.f) ? .12 : 0) + (a.siege !== null ? .03 : 0);
    if (k) { const n = men(a.units); for (const u of a.units) u.n = Math.round(u.n * (1 - k)); if (k > .1 && a.f === s.player) s.log.push(`${P[a.at].name}: głód zabrał ${n - men(a.units)} ludzi z armii.`); }
    else if (s.owner[a.at] === a.f && s.gold[a.f] > 0) for (const u of a.units) if (u.n < REG) { const g = Math.min(60, REG - u.n); u.n += g; s.gold[a.f] -= Math.round(unitCost(a.f, u.t) * g / REG * .6); s.pop[a.at] -= g / 1000; }
    if (a.f && s.gold[a.f] < -budget(s, a.f).income) { const u = a.units.sort((x, y) => UNITS[y.t].up - UNITS[x.t].up)[0]; if (u) { u.n = 0; if (a.f === s.player) s.log.push(`Niezapłacony żołd: ${UNITS[u.t].name.toLowerCase()} odchodzą.`); } }
    tidy(s, a); a.mp = maxMp(a); if (a.units.length && !canTac(a.units, a.tac)) a.tac = pickTac(a.units, .3);
  }
  s.harvest = P.map((p, i) => { const r = hash(s.seed, s.year, (p.x / 900 | 0) * 31 + (p.y / 900 | 0)), q = hash(s.seed, s.year, 1000 + i); return Math.round((.75 + r * .5 + (q - .5) * .16) * 100) / 100; });
  s.pop = s.pop.map((v, i) => { const cap = P[i].pop * 1.9, g = (.011 + K.gain(s, s.owner[i], 'pop') / 1000) * (1 - v / cap) + (s.harvest[i] - 1) * .02 - (besieger(s, i) ? .05 : 0); return Math.round(Math.max(P[i].pop * .4, v * (1 + g)) * 10) / 10; });
  const R = roll(s); P.forEach((p, i) => {
    if (!besieger(s, i)) s.gar[i] = Math.round(Math.min(garMax(s, i), s.gar[i] + garMax(s, i) * .25)); if (!s.owner[i]) return; s.unrest[i] = Math.round(clamp(s.unrest[i] + (unrestGoal(s, i) - s.unrest[i]) * .3, 0, 100));
    const r = R(); if (s.unrest[i] > 36 && r < (s.unrest[i] - 32) / 150 && !s.armies.some(a => a.f === s.owner[i] && a.at === i) && lands(s, s.owner[i]).length > 1) { const o = s.owner[i], h = P[i].owner && P[i].owner !== o && !lands(s, P[i].owner).length && P[i].owner !== s.player ? P[i].owner : ''; s.owner[i] = h; delete s.nob.hold[i]; s.gar[i] = Math.round(garMax(s, i) * (h ? 1 : .8)); s.unrest[i] = h ? 5 : 0; s.bq[i] = null; s.rq = s.rq.filter(q => q.p !== i); if (h) { s.gold[h] = 300; makeArmy(s, h, i, (['spear', 'axe', 'bow', 'levy', 'levy'] as UT[]).map(t => ({ t, n: REG, x: 0, s: 1 }))); s.dip.aggr[h] = 0; X.say(s, `${fac(h)!.name} odzyskuje wolność. Powstanie: ${p.name}.`); } if (o === s.player) s.log.push(`Bunt! ${p.name} zrzuca Twoją władzę.`); }
  });
  for (const { id } of FACTIONS) if (!lands(s, id).length && (enemies(s, id).length || s.armies.some(a => a.f === id))) fall(s, id);
  expel(s);
  const mine = lands(s, s.player), bad = mine.filter(i => s.harvest[i] < .82); if (bad.length) s.log.push('Nieurodzaj: ' + bad.map(i => P[i].name).join(', ') + '.'); if (s.gold[s.player] < 0) s.log.push('Skarbiec jest pusty. Rosną długi i niepokój.');
  return s;
}

/** Wczytuje zapis. Starsze wersje przechodzą konwersję, uszkodzone dają null. */
export function revive(j: unknown): State | null {
  const s = j as State; if (!s || typeof s !== 'object' || !Number.isInteger(s.year) || typeof s.player !== 'string' || !fac(s.player) || ![1, 2, 3, 4, 5, 6, 7].includes(s.v)) return null;
  if (![s.owner, s.pop, s.harvest].every(a => Array.isArray(a) && a.length === P.length) || !s.pop.every(Number.isFinite) || !s.gold || !FACTIONS.every(f => f.late || Number.isFinite(s.gold[f.id]))) return null;
  if (s.v === 1) return { ...newGame(s.player, s.end - START, s.seed), year: s.year, pop: s.pop, gold: s.gold, harvest: s.harvest };
  if (![s.unrest, s.fort, s.gar, s.bld, s.bq].every(a => Array.isArray(a) && a.length === P.length) || !Array.isArray(s.armies) || !Array.isArray(s.rq) || !s.armies.every(a => a && (a.f === '' ? !!fac(a.reb!) : fac(a.f)) && P[a.at] && Array.isArray(a.units) && a.units.every(u => u.t in UNITS && Number.isFinite(u.n)))) return null;
  if (s.v === 2) s.dip = X.newDip(); s.gold = { ...Object.fromEntries(FACTIONS.map(f => [f.id, 0])), ...s.gold }; if (s.dip?.aggr && s.up && s.tax && s.ships) room(s);
  return s.dip && typeof s.dip === 'object' && s.dip.aggr && s.dip.mem && Array.isArray(s.dip.offers) && Array.isArray(s.dip.trib) ? s.v < 4 ? modern(s) : !C.soundCourt(s.court) || !s.up || !s.work ? null : s.v === 4 ? noble(s) : !N.soundNob(s.nob) ? null : s.v === 5 ? { ...s, v: VERSION, rel: F.NO_REL(s.year), ev: V.NO_EV(s.year) } : !F.soundRel(s.rel) ? null : s.v === 6 ? { ...s, v: VERSION, ev: V.NO_EV(s.year) } : V.soundEv(s.ev) && K.soundTech(s) ? s : null : null;
}
/** Zapis z etapu 2 lub 3 dostaje dwór i ulepszenia. */
function modern(o: State): State { const s: State = { ...o, v: VERSION, court: C.NO_COURT(), nob: N.NO_NOB(), rel: F.NO_REL(o.year), ev: V.NO_EV(o.year), up: Object.fromEntries(FACTIONS.map(f => [f.id, []])), work: {} }; C.initCourt(s); N.initNobles(s); return s; }
/** Zapis z etapu 4a dostaje możnych i prawa dziedziczenia. */
function noble(o: State): State { const s: State = { ...o, v: VERSION, nob: N.NO_NOB(), rel: F.NO_REL(o.year), ev: V.NO_EV(o.year) }; N.initNobles(s); return s; }
export { UTS };
