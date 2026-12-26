// Oblężenia, blokady portów, pogoda i unikanie bitwy. Bez DOM.
import { bt, men, REG, UNITS, type Wx } from './battle.ts';
import { rule } from './people.ts';
import { atWar, capture, dist, enemies, fac, foesAt, isCapital, lands, maxMp, power, roll, SEA_RANGE, type Army, type State } from './game.ts';
import { access, say } from './diplo.ts';
import { P } from './world.ts';
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, c: number) => { let h = Math.imul(a ^ Math.imul(b, 0x9E3779B1) ^ Math.imul(c + 7, 0x85EBCA6B), 0xC2B2AE35); h ^= h >>> 15; h = Math.imul(h, 0x27D4EB2F); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

// ---------- pogoda ----------
/** Pogoda jest wspólna dla okolicy i znana z góry na trzy pory roku, więc można ją uwzględnić w planach. */
/** Pora wyprawy: świeża armia bije się latem, zmęczona marszem jesienią, a oblegająca zimuje pod murami. */
export type Season = 0 | 1 | 2;
export const SEASON = ['lato', 'jesień', 'zima'];
export const season = (a: Army): Season => a.siege ? 2 : a.mp < maxMp(a) ? 1 : 0;
export function weather(s: State, i: number, q: Season = 0): Wx {
  const p = P[i], r = mix(s.seed, s.year * 4 + q, (p.x / 600 | 0) * 40 + (p.y / 600 | 0)), hot = 'ds'.includes(p.terrain) || p.y > 2700, cold = p.y < 1500;
  if (hot) return q === 0 ? r < .58 ? 'sun' : r < .97 ? 'heat' : 'rain' : q === 1 ? r < .72 ? 'sun' : r < .82 ? 'heat' : 'rain' : r < .62 ? 'sun' : 'rain';
  return q === 0 ? r < .72 ? 'sun' : r < .92 ? 'rain' : 'fog' : q === 1 ? r < .42 ? 'sun' : r < .76 ? 'rain' : 'fog' : r < .34 ? 'sun' : r < (cold ? .84 : .60) ? 'snow' : r < .92 ? 'fog' : 'rain';
}

// ---------- podkop i przekupstwo ----------
export const DIG = 40;
export const engines = (a: Army) => Math.min(3, a.units.filter(u => bt(u.t) === 'siege').length);
export function digBlock(s: State, a: Army): string { const i = a.at; if (a.siege === null) return 'brak oblężenia'; if (a.breach) return 'wyłom już jest'; if (s.fort[i] < 1) return 'nie ma tu murów'; if (P[i].terrain === 'w') return 'grunt jest podmokły'; if (P[i].terrain === 'm') return 'pod murami jest lita skała'; return a.f && s.gold[a.f] < DIG ? 'za mało grzywien' : ''; }
/** Szansa na wyłom w ciągu roku. */
export const digOdds = (s: State, a: Army) => clamp(.34 + .13 * engines(a) - .05 * s.fort[a.at], .1, .75);
export function digYear(s: State, a: Army) {
  if (a.way !== 'podkop') return; const i = a.at, me = a.f === s.player, o = s.owner[i]; if (digBlock(s, a)) { delete a.way; return; } if (a.f) s.gold[a.f] -= DIG; const r = roll(s)();
  if (r < digOdds(s, a)) { a.breach = true; delete a.way; if (me) s.log.push(`${P[i].name}: podkop udany! W murach zieje wyłom, szturm będzie łatwiejszy.`); else if (o === s.player) s.log.push(`${P[i].name}: wróg podkopał mury i zrobił wyłom.`); }
  else if (r > .84) { const n = men(a.units); for (const u of a.units) u.n = Math.max(25, Math.round(u.n * .95)); if (me) s.log.push(`${P[i].name}: obrońcy zawalili chodnik. Ginie ${n - men(a.units)} ludzi, kopiemy dalej.`); }
}
export const bribeCost = (s: State, i: number) => Math.round((60 + s.fort[i] * 45 + s.gar[i] * .06 + (isCapital(s, i) ? 200 : 0)) / 5) * 5;
export function bribeOdds(s: State, a: Army) {
  const i = a.at, o = s.owner[i]; return clamp((.12 + .035 * rule(s, a.f, 'int') - (o ? .025 * rule(s, o, 'int') : .08) + s.unrest[i] / 180 + Math.min(1, a.siege ?? 0) * .3 + (P[i].owner === a.f ? .12 : 0) - (isCapital(s, i) ? .2 : 0)) * .6 ** (a.tries ?? 0), .02, .7);
}
export function bribeBlock(s: State, a: Army): string { if (a.siege === null || !a.f) return 'brak oblężenia'; if (a.bribe === s.year) return 'jedna próba na rok'; return s.gold[a.f] < bribeCost(s, a.at) ? 'za mało grzywien' : ''; }
/** Zdrajca otwiera bramę albo bierze połowę złota i donosi. */
export function bribe(s: State, a: Army): boolean | null {
  if (bribeBlock(s, a)) return null; const i = a.at, o = s.owner[i], c = bribeCost(s, i), p = bribeOdds(s, a), f = a.f; a.bribe = s.year;
  if (roll(s)() < p) { s.gold[f] -= c; capture(s, i, f); s.unrest[i] = Math.max(8, s.unrest[i] - 10); if (o === s.player) s.log.push(`Zdrada! Przekupiony człowiek otworzył bramę: ${P[i].name}.`); return true; }
  s.gold[f] -= Math.round(c / 2); a.tries = (a.tries ?? 0) + 1; if (o === s.player) s.log.push(`${P[i].name}: straż schwytała zdrajcę opłaconego przez wroga.`); return false;
}
/** Nowe oblężenie zaczyna się od zera. */
export function fresh(a: Army) { a.siege = 0; delete a.way; delete a.breach; delete a.bribe; delete a.tries; }

// ---------- blokada portów ----------
const ports = (s: State, f: string) => lands(s, f).filter(i => P[i].port), navy = (s: State, f: string) => (s.ships[f] ?? 0) * (f === 'ven' ? 1.4 : 1);
/** Czyje porty blokuje flota. Każdy kolejny cel dzieli jej siłę. */
export const targets = (s: State, f: string): string[] => s.block?.[f] ? s.block[f].split(',') : [];
const part = (s: State, f: string, more = 0) => navy(s, f) / Math.max(1, targets(s, f).length + more);
export const blockers = (s: State, t: string) => t && s.block ? Object.keys(s.block).filter(f => targets(s, f).includes(t)) : [];
export const blocked = (s: State, t: string) => { if (t && s.block) for (const f in s.block) if (targets(s, f).includes(t)) return true; return false; };
export function blockStop(s: State, f: string, t: string): string {
  if (!atWar(s, f, t) || !t) return 'potrzebna wojna'; const a = ports(s, f), b = ports(s, t); if (!b.length) return 'wróg nie ma portów'; if (s.ships[f] < 3) return 'potrzeba 3 statków'; if (part(s, f, targets(s, f).includes(t) ? 0 : 1) < Math.max(2.9, navy(s, t) * 1.25)) return targets(s, f).length ? 'za mało statków na kolejną blokadę' : 'flota wroga jest za silna';
  return a.some(i => b.some(j => dist(i, j) < SEA_RANGE)) ? '' : 'porty wroga są za daleko';
}
export function blockade(s: State, f: string, t: string) { if (t && blockStop(s, f, t)) return false; s.block ??= {}; if (t) s.block[f] = [...new Set([...targets(s, f), t])].join(); else delete s.block[f]; return true; }
export function unblock(s: State, f: string, t: string) { const l = targets(s, f).filter(q => q !== t); if (l.length) s.block![f] = l.join(); else if (s.block) delete s.block[f]; }
export function blockYear(s: State) {
  if (!s.block) return; const r = roll(s); for (const f of Object.keys(s.block)) for (const t of targets(s, f)) { const mine = f === s.player || t === s.player, end = () => unblock(s, f, t);
    if (!atWar(s, f, t) || !lands(s, f).length || !lands(s, t).length) { end(); continue; } if (blockStop(s, f, t)) { end(); if (mine) s.log.push(`Koniec blokady portów: ${fac(t)!.name}.`); continue; }
    const a = part(s, f), b = navy(s, t); if (b < a * .45 || r() > .4) continue; const win = r() < a / (a + b), A = s.ships[f], B = s.ships[t], la = Math.ceil(A * (win ? .12 : .4)), lb = Math.ceil(B * (win ? .4 : .15)); s.ships[f] -= la; s.ships[t] -= lb; if (!win) end(); const at = ports(s, t)[0];
    if (mine) s.rep.push({ year: s.year, at, kind: 'morze', f: [f, t], start: [A, B], lost: [la, lb], win: win ? 0 : 1, why: [win ? 'Wypad z portu odparty. Blokada trwa.' : 'Wypad z portu przerwał blokadę.'] }); else if (!win) say(s, `${fac(t)!.name} przerywa blokadę morską. Blokował: ${fac(f)!.name}.`);
  }
}

// ---------- unikanie bitwy ----------
const swift = (a: Army) => { const n = men(a.units) || 1; return a.units.reduce((t, u) => t + (UNITS[u.t].kind === 'cav' ? u.n : 0) + (['light', 'harch'].includes(bt(u.t)) ? u.n * .5 : 0), 0) / n; };
export const wayOut = (s: State, a: Army) => P[a.at].adj.some(n => access(s, a.f, s.owner[n]) && (a.f || s.nob.reb[n] === a.reb) && !foesAt(s, a.f, n).length);
/** Szansa, że armia wymknie się przed starciem. */
export function slipOdds(s: State, a: Army, by: Army) { if (!wayOut(s, a)) return 0; const w = weather(s, a.at, season(by)); return clamp(.38 + swift(a) * .35 - swift(by) * .4 + (a.skill - by.skill) * .05 + (w === 'fog' ? .15 : 0) + ('fmh'.includes(P[a.at].terrain) ? .08 : 0) - men(a.units) / REG * .008, .08, .85); }
/** Gracz decyduje sam. Komputer schodzi z drogi dużo silniejszemu, ale nie oddaje stolicy. */
export const evades = (s: State, a: Army, by: Army) => a.f === s.player ? !!a.avoid : !isCapital(s, a.at) && power(by.units) > power(a.units) * 1.7;
/** Komputer: sposób oblężenia i blokady. */
export function siegeMind(s: State, a: Army, rate: number, r: () => number) { if (a.siege === null) return; if (!a.way && s.fort[a.at] > 1 && rate < .4 && s.gold[a.f] > 200 && !digBlock(s, a)) a.way = 'podkop'; if (s.gold[a.f] > bribeCost(s, a.at) * 2.5 && bribeOdds(s, a) > .36 && r() < .3) bribe(s, a); }
export function seaMind(s: State, f: string, r: () => number) { if (targets(s, f).length > 1 || (s.ships[f] ?? 0) < 4 || r() > .35) return; const t = enemies(s, f).find(e => !targets(s, f).includes(e) && !blockStop(s, f, e)); if (t) { blockade(s, f, t); if (t === s.player) s.log.push(`Wroga flota blokuje Twoje porty: ${fac(f)!.name}.`); } }
