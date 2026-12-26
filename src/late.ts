// Państwa, które wchodzą na mapę w trakcie gry: Zakon (ok. 1230) i Złota Orda (1237). Bez DOM.
import { deploy, type UT, REG } from './battle.ts';
import { FACTIONS } from './factions.ts';
import { besieger, fac, garMax, key, lands, makeArmy, sendHome, type State } from './game.ts';
import { say } from './diplo.ts';
import { P } from './world.ts';
const at = (n: string) => P.findIndex(p => p.name === n);
export const LATE = FACTIONS.filter(f => f.late).map(f => f.id);
/** Wsparcie z zewnątrz: darczyńcy z Rzeszy i daniny stepu. Z czasem wysycha. */
export const backing = (s: State, f: string) => f === 'zak' ? (s.year < 1410 ? 45 : 0) : f === 'mon' ? (s.year < 1290 ? 240 : s.year < 1380 ? 150 : 0) : 0;
/** Rozpęd młodego państwa: Orda rwie się na zachód, Zakon korzysta z krucjatowego zapału. */
export const drive = (s: State, f: string) => f === 'mon' ? s.year < 1290 ? 1.8 : 1 : f === 'zak' && s.year < 1350 ? 1.2 : 1;
/** Zapisy sprzed tych państw dostają puste wpisy. */
export function room(s: State) { for (const f of LATE) { s.gold[f] ??= 0; s.tax[f] ??= 1; s.ships[f] ??= 0; s.up[f] ??= []; s.dip.aggr[f] ??= 0; } }
function seat(s: State, f: string, i: number) {
  const o = s.owner[i]; s.owner[i] = f; delete s.nob.reb[i]; delete s.nob.hold[i]; if (s.fief) delete s.fief[i]; s.bq[i] = null; s.rq = s.rq.filter(q => q.p !== i); const b = besieger(s, i); if (b) b.siege = null; s.unrest[i] = 6; s.fort[i] = Math.min(5, s.fort[i] + (f === 'zak' ? 2 : 0)); s.gar[i] = garMax(s, i);
  for (const a of [...s.armies]) if (a.at === i && a.f !== f) { if (a.f) sendHome(s, a); else s.armies = s.armies.filter(q => q !== a); } if (o === s.player && o) s.log.push(`${P[i].name} przepada. Nowy pan: ${fac(f)!.name}.`);
}
/** Step dosyła jeźdźców, dopóki trwa siła Ordy. */
export function lateYear(s: State) {
  if (s.year >= 1400) return; const l = lands(s, 'mon'); if (!l.length) return; const a = s.armies.filter(q => q.f === 'mon'), n = a.reduce((t, q) => t + q.units.length, 0), home = l.includes(at('Step Połowiecki')) ? at('Step Połowiecki') : l[0]; if (n >= (s.year < 1290 ? 32 : 20)) return;
  const b = a.find(q => q.at === home && q.siege === null), u = (['e_mon', 'harch', 'light'] as UT[]).map(t => ({ t, n: REG, x: 0, s: 0 })); if (b) b.units = deploy([...b.units, ...u]); else if (!s.armies.some(q => q.at === home)) band(s, 'mon', home, ['e_mon', 'harch', 'light'], 3, 3);
}
const band = (s: State, f: string, i: number, l: UT[], n: number, skill: number) => { const a = makeArmy(s, f, i, Array.from({ length: n }, (_, k) => ({ t: l[k % l.length], n: REG, x: 1, s: 1 }))); a.skill = skill; };
/** Zakon osiada na ziemiach niczyich, a gdy ich brak, dostaje nadanie od dużego sąsiada. */
export function order(s: State) {
  room(s); if (lands(s, 'zak').length) return false; let free = ['Truso', 'Inflanty', 'Estonia'].filter(n => !s.owner[at(n)]).slice(0, 2);
  if (!free.length) free = ['Truso', 'Inflanty', 'Estonia'].filter(n => { const o = s.owner[at(n)]; return o !== s.player && o !== 'rus' && lands(s, o).length > 5; }).slice(0, 2); if (!free.length) return false; /* książę nadaje Zakonowi ziemię */ for (const n of free) seat(s, 'zak', at(n)); s.gold.zak = 1200; s.tax.zak = 1; s.dip.aggr.zak = 0; band(s, 'zak', at(free[0]), ['e_zak', 'spear', 'xbow', 'spear', 'light'], 12, 3); for (const f of FACTIONS) if (f.id !== 'zak' && lands(s, f.id).length) s.truce[key('zak', f.id)] = s.year + 25; say(s, 'Nad Bałtykiem powstaje nowe państwo: Zakon.'); return true;
}
/** Orda bierze step, nawet gdy ma on już pana. Ostatniej ziemi nikomu nie zabiera. */
export function khan(s: State) {
  room(s); const i = at('Step Połowiecki'), o = s.owner[i]; if (lands(s, 'mon').length || o && lands(s, o).length < 2) return false; seat(s, 'mon', i); s.gold.mon = 2600; s.dip.aggr.mon = 0; for (const n of [20, 18]) band(s, 'mon', i, ['e_mon', 'harch', 'harch', 'light', 'e_mon', 'siege'], n, 4); say(s, 'Na stepie rozbija się Złota Orda. Jej armie stoją u granic Rusi.'); return true;
}
