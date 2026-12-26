// Zasady gry. Bez DOM, deterministyczne: to samo ziarno daje ten sam przebieg.
import { FACTIONS } from './factions.ts';
import { P } from './world.ts';
export const VERSION = 1, START = 1080;
export interface State { v: number; seed: number; year: number; end: number; player: string; owner: string[]; pop: number[]; gold: Record<string, number>; harvest: number[]; log: string[] }
export const GOODS: Record<string, number> = { zboże: 6, sól: 9, futra: 9, bursztyn: 12, wełna: 8, wino: 9, żelazo: 11, srebro: 16, jedwab: 18, korzenie: 22 };
const byId = new Map(FACTIONS.map(f => [f.id, f]));
export const fac = (id: string) => byId.get(id);
function hash(a: number, b: number, c: number) { let h = (a ^ Math.imul(b, 0x9E3779B1) ^ Math.imul(c, 0x85EBCA6B)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D); h = Math.imul(h ^ (h >>> 12), 0x297A2D39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }

export function newGame(player: string, years: number, seed: number): State {
  return { v: VERSION, seed, year: START, end: START + years, player, owner: P.map(p => p.owner), pop: P.map(p => p.pop), gold: Object.fromEntries(FACTIONS.map(f => [f.id, f.gold])), harvest: P.map(() => 1), log: [] };
}
/** Podatek i towar jednej prowincji w grzywnach na rok. */
export function provIncome(s: State, i: number) { const p = P[i]; return Math.round(s.pop[i] * (.05 + .015 * p.fert) * s.harvest[i] + GOODS[p.good] * (p.port ? 1.5 : 1)); }
export const lands = (s: State, f: string) => s.owner.flatMap((o, i) => o === f ? [i] : []);
export function budget(s: State, f: string) {
  const l = lands(s, f), inc = l.reduce((a, i) => a + provIncome(s, i), 0), court = Math.round(6 + 6 * l.length ** 1.25), forts = l.reduce((a, i) => a + P[i].fort * 3, 0);
  return { income: inc, court, forts, net: inc - court - forts };
}
export const people = (s: State, f: string) => lands(s, f).reduce((a, i) => a + s.pop[i], 0);
export function ranking(s: State) { return FACTIONS.map(f => ({ f, n: lands(s, f.id).length, pop: people(s, f.id), inc: budget(s, f.id).income })).map(r => ({ ...r, score: Math.round(r.n * 10 + r.pop / 20 + r.inc / 5) })).sort((a, b) => b.score - a.score); }
export function endTurn(s: State): State {
  if (s.year >= s.end) return s;
  const n: State = { ...s, year: s.year + 1, gold: { ...s.gold }, log: [] };
  for (const f of FACTIONS) n.gold[f.id] = s.gold[f.id] + budget(s, f.id).net;
  // Pogoda jest wspólna dla regionu, los tylko lekko ją zmienia.
  n.harvest = P.map((p, i) => { const r = hash(s.seed, n.year, (p.x / 900 | 0) * 31 + (p.y / 900 | 0)), q = hash(s.seed, n.year, 1000 + i); return Math.round((.75 + r * .5 + (q - .5) * .16) * 100) / 100; });
  n.pop = s.pop.map((v, i) => { const cap = P[i].pop * 1.9, g = .011 * (1 - v / cap) + (n.harvest[i] - 1) * .02; return Math.round(Math.max(P[i].pop * .4, v * (1 + g)) * 10) / 10; });
  const mine = lands(n, n.player), bad = mine.filter(i => n.harvest[i] < .82), good = mine.filter(i => n.harvest[i] > 1.2);
  if (bad.length) n.log.push('Nieurodzaj: ' + bad.map(i => P[i].name).join(', ') + '.');
  if (good.length) n.log.push('Obfite zbiory: ' + good.map(i => P[i].name).join(', ') + '.');
  if (n.gold[n.player] < 0) n.log.push('Skarbiec jest pusty. Dług rośnie.');
  return n;
}
/** Sprawdza wczytany zapis. Zwraca null, gdy jest uszkodzony lub z nowszej wersji. */
export function revive(j: unknown): State | null {
  const s = j as State;
  if (!s || typeof s !== 'object' || s.v !== VERSION || !Number.isInteger(s.year) || !fac(s.player)) return null;
  if (![s.owner, s.pop, s.harvest].every(a => Array.isArray(a) && a.length === P.length) || !s.pop.every(Number.isFinite) || !s.gold || !FACTIONS.every(f => Number.isFinite(s.gold[f.id]))) return null;
  return { ...s, log: Array.isArray(s.log) ? s.log.map(String) : [] };
}
