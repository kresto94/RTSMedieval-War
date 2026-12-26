// Wiara: łaska papieża, spór o biskupów, klątwa, korony, krucjaty i dżihad. Bez DOM.
import { bt, deploy, fight, men, pickTac, REG, UNITS, type Side, type Unit } from './battle.ts';
import { FACTIONS } from './factions.ts';
import { atWar, besieger, capture, garMax, enemies, fac, garrison, lands, makeArmy, power, roll, type Army, type State } from './game.ts';
import { addAggr, bound, allied, remember, say } from './diplo.ts';
import * as C from './people.ts';
import { P } from './world.ts';
export type HK = 'c' | 'j';
export interface Host { k: HK; at: number; y: number; go: number; pot: number; tries: number; siege: number; host: { f: string; u: Unit[] }[]; gave: Record<string, number>; sent: Record<string, number> }
export interface Rel { mem: Record<string, number>; inv: Record<string, 'k' | 'p'>; exc: Record<string, number>; anti: number; crown: Record<string, number>; host: Host | null; next: Record<HK, number>; vigil: Record<string, number> }
export const NO_REL = (y = 1080): Rel => ({ mem: { hre: -25 }, inv: { hre: 'k', fra: 'k', eng: 'k', hun: 'k' }, exc: { hre: 1080 }, anti: 1080, crown: {}, host: null, next: { c: Math.max(1092, y + 8), j: Math.max(1098, y + 12) }, vigil: {} });
export const TITHE = 100, PENANCE = 200, ANTI = 150, CROWN = 300, CALL = 200, HOLY = { c: 'Krucjata', j: 'Dżihad' } as const, PREP = 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), at = (n: string) => { const i = P.findIndex(p => p.name === n); if (i < 0) throw new Error('cel: ' + n); return i; };
const HOLY_LAND = at('Jerozolima'), ROME = at('Rzym'), SOUTH = ['Antiochia', 'Toledo', 'Saragossa'].map(at), NORTH = ['Obodrzyci', 'Szczecin', 'Gdańsk', 'Truso', 'Inflanty', 'Estonia', 'Finlandia'].map(at);
/** Kto może ubiegać się o wyższy tytuł. */
export const CROWNS: Record<string, [string, string]> = { pol: ['król', 'królowa'], sic: ['król Sycylii', 'królowa Sycylii'], hre: ['cesarz', 'cesarzowa'] };
export const isCat = (f: string) => fac(f)?.faith === 'cat', isMus = (f: string) => ['sun', 'shi'].includes(fac(f)?.faith ?? ''), sworn = (k: HK, f: string) => k === 'c' ? isCat(f) : isMus(f);
const feel = (s: State, f: string, v: number) => { if (isCat(f) && f !== 'pap') s.rel.mem[f] = clamp((s.rel.mem[f] ?? 0) + v, -60, 50); };

// ---------- łaska papieża ----------
export const antipope = (s: State, f: string) => f === 'hre' && s.rel.anti > 0;
export function favourWhy(s: State, f: string): [string, number][] {
  const w: [string, number][] = [[(s.rel.inv[f] ?? 'p') === 'p' ? 'papież mianuje biskupów' : 'władca mianuje biskupów', (s.rel.inv[f] ?? 'p') === 'p' ? 10 : -12]], l = lands(s, f), ch = Math.min(12, l.reduce((a, i) => a + (s.bld[i].swia ?? 0) * 2, 0));
  if (C.has(s, f, 'pob')) w.push(['pobożny władca', 8]); if (C.has(s, f, 'cyn')) w.push(['cyniczny władca', -8]); if (ch) w.push(['świątynie', ch]); if (atWar(s, f, 'pap')) w.push(['wojna z papieżem', -45]); if (s.owner[ROME] === f) w.push(['zajęty Rzym', -30]); if (antipope(s, f)) w.push(['antypapież', -40]);
  const m = Math.round(s.rel.mem[f] ?? 0); if (m) w.push([m > 0 ? 'zasługi' : 'winy', m]); return w;
}
export const favour = (s: State, f: string) => clamp(Math.round(50 + favourWhy(s, f).reduce((a, q) => a + q[1], 0)), 0, 100);
export const cursed = (s: State, f: string) => !!s.rel.exc[f];
/** Dochód z biskupstw obsadzanych przez władcę. */
export const seeIncome = (s: State, f: string) => isCat(f) && f !== 'pap' && s.rel.inv[f] === 'k' ? 1.05 : 1;
export function loyBy(s: State, f: string): [string, number][] { const w: [string, number][] = []; if (cursed(s, f)) w.push(antipope(s, f) ? ['klątwa, ale jest antypapież', -5] : ['klątwa papieża', -12]); if (s.rel.crown[f]) w.push(['blask korony', 8]); return w; }
export function unrestBy(s: State, f: string): [string, number][] { const w: [string, number][] = []; if (cursed(s, f)) w.push(['klątwa', antipope(s, f) ? 2 : 6]); if ((s.rel.vigil[f] ?? 0) > s.year) w.push(['fundacje', -6]); return w; }
/** Napaść chrześcijanina na katolika psuje łaskę, na papieża najbardziej. */
export function onWar(s: State, a: string, b: string, why: string) { if (isCat(a) && isCat(b)) { if (b === 'pap') feel(s, a, -30); else if (!cursed(s, b)) feel(s, a, why ? -4 : -10); } }

/** Zmiana łaski z wydarzenia. */
export const grace = feel;

// ---------- czyny ----------
/** Im większe zasługi, tym mniej znaczy kolejny dar. */
export const titheGain = (s: State, f: string) => Math.max(1, Math.round(10 * (1 - Math.max(0, s.rel.mem[f] ?? 0) / 20)));
export function tithe(s: State, f: string) { if (!isCat(f) || f === 'pap' || s.gold[f] < TITHE) return false; s.gold[f] -= TITHE; if (lands(s, 'pap').length) s.gold.pap += TITHE; feel(s, f, titheGain(s, f)); C.deed(s, f, 'gift'); return true; }
export function bishops(s: State, f: string, who: 'k' | 'p') { if (!isCat(f) || f === 'pap' || (s.rel.inv[f] ?? 'p') === who) return false; s.rel.inv[f] = who; if (who === 'k') feel(s, f, -8); return true; }
export function penance(s: State, f: string) { if (!cursed(s, f) || s.gold[f] < PENANCE) return false; s.gold[f] -= PENANCE; delete s.rel.exc[f]; s.rel.inv[f] = 'p'; if (antipope(s, f)) s.rel.anti = 0; s.rel.mem[f] = Math.max(20, s.rel.mem[f] ?? 0); C.burden(s, f, 15); return true; }
export function setAnti(s: State, f: string) { if (f !== 'hre' || s.rel.anti || !cursed(s, f) || s.gold[f] < ANTI) return false; s.gold[f] -= ANTI; s.rel.anti = s.year; return true; }
/** Fundacja klasztoru, meczetu lub cerkwi: pięć spokojniejszych lat. */
export function endow(s: State, f: string) { if (s.gold[f] < TITHE || (s.rel.vigil[f] ?? 0) > s.year) return false; s.gold[f] -= TITHE; s.rel.vigil[f] = s.year + 5; C.deed(s, f, 'church'); return true; }
export function crownBlock(s: State, f: string) { if (!CROWNS[f]) return 'nie dla tego państwa'; if (s.rel.crown[f]) return 'korona zdobyta'; const own = antipope(s, f) && s.owner[ROME] === f; if (!own) { if (cursed(s, f)) return 'ciąży na Tobie klątwa'; if (!lands(s, 'pap').length) return 'papież jest na wygnaniu'; const v = favour(s, f); if (v < 70) return `łaska ${v}, trzeba 70`; } if (f !== 'hre' && lands(s, f).length < 6) return 'trzeba 6 prowincji'; return s.gold[f] < CROWN ? 'za mało grzywien' : ''; }
export function crownIt(s: State, f: string) { if (crownBlock(s, f)) return false; s.gold[f] -= CROWN; s.rel.crown[f] = s.year; C.burden(s, f, -20); say(s, `Koronacja: ${C.rulerName(s, f)} to teraz ${C.rulerTitle(s, f)}. Państwo: ${fac(f)!.name}.`); return true; }

// ---------- święta wojna ----------
/** Czy ziemia jest dziś celem: krucjata bije w niechrześcijan, dżihad odzyskuje ziemie muzułmanów. */
export function validAim(s: State, k: HK, i: number) { const o = s.owner[i]; return k === 'c' ? (o ? isMus(o) : P[i].faith !== 'cat' && P[i].faith !== 'ort') : !!o && !isMus(o) && ['sun', 'shi'].includes(P[i].faith); }
export function aims(s: State, k: HK) { return k === 'c' ? [HOLY_LAND, ...SOUTH, ...(s.year >= 1120 ? NORTH : [])].filter(i => validAim(s, k, i)) : P.flatMap((_, i) => validAim(s, k, i) ? [i] : []).sort((a, b) => +(b === HOLY_LAND) - +(a === HOLY_LAND) || s.pop[b] - s.pop[a]); }
export function callBlock(s: State, f: string, k: HK) { if (!sworn(k, f)) return 'nie Twoja wiara'; if (s.rel.host) return 'trwa już święta wojna'; if (s.year < s.rel.next[k]) return `wezwanie możliwe od ${s.rel.next[k]} r.`; if (!aims(s, k).length) return 'brak celu'; if (k === 'c') { if (!lands(s, 'pap').length) return 'papież jest na wygnaniu'; if (cursed(s, f)) return 'ciąży na Tobie klątwa'; const v = favour(s, f); if (v < 65) return `łaska ${v}, trzeba 65`; } return s.gold[f] < CALL ? 'za mało grzywien' : ''; }
export function proclaim(s: State, k: HK, i: number) { s.rel.host = { k, at: i, y: s.year, go: s.year + PREP, pot: 0, tries: 0, siege: 0, host: [], gave: {}, sent: {} }; say(s, `${HOLY[k]}! Cel: ${P[i].name}. Wymarsz w ${s.year + PREP} r.`); if (s.player && s.owner[i] === s.player) s.log.push(`${HOLY[k]} rusza na Twoją ziemię: ${P[i].name}. Wróg uderzy w ${s.year + PREP + 1} r.`); }
export function call(s: State, f: string, k: HK, i: number) { if (callBlock(s, f, k) || !validAim(s, k, i)) return false; s.gold[f] -= CALL; proclaim(s, k, i); s.rel.host!.pot = CALL; s.rel.host!.gave[f] = CALL; return true; }
/** Wkład: siła wysłanych wojsk i pieniądze. Od niego zależy łup i kto bierze zdobycz. */
export const share = (h: Host, f: string) => { const t = Object.values(h.gave).reduce((a, v) => a + v / 8, 0) + Object.values(h.sent).reduce((a, v) => a + v, 0); return t ? ((h.gave[f] ?? 0) / 8 + (h.sent[f] ?? 0)) / t : 0; };
export const joined = (h: Host) => FACTIONS.map(f => f.id).filter(f => h.gave[f] || h.sent[f]).sort((a, b) => share(h, b) - share(h, a));
/** Sunnici i szyici nie idą pod jedną chorągwią, chyba że łączy ich sojusz. */
function schism(s: State, h: Host, f: string) { const o = h.k === 'j' ? joined(h).find(q => q !== f && fac(q)!.faith !== fac(f)!.faith && !allied(s, q, f)) : undefined; return o ? `spór sunnitów z szyitami: wyprawę prowadzi ${fac(o)!.name}` : ''; }
export function joinBlock(s: State, f: string, how: 'gold' | 'men') { const h = s.rel.host; if (!h || !sworn(h.k, f)) return 'nie dotyczy'; if (s.year >= h.go) return 'wojsko już wyruszyło'; if (s.owner[h.at] === f) return 'to Twoja ziemia'; if (h.k === 'c' && cursed(s, f)) return 'ciąży na Tobie klątwa'; const rift = schism(s, h, f); if (rift) return rift; if (how === 'gold') return s.gold[f] < TITHE ? 'za mało grzywien' : ''; return donor(s, f) ? '' : 'żadna armia nie odda trzech oddziałów'; }
const donor = (s: State, f: string): Army | undefined => s.armies.filter(a => a.f === f && a.siege === null && a.units.length > 3).sort((a, b) => b.units.length - a.units.length)[0];
export function giveGold(s: State, f: string) { if (joinBlock(s, f, 'gold')) return false; const h = s.rel.host!; s.gold[f] -= TITHE; h.pot += TITHE; h.gave[f] = (h.gave[f] ?? 0) + TITHE; feel(s, f, 5); return true; }
export function giveMen(s: State, f: string) { if (joinBlock(s, f, 'men')) return 0; const h = s.rel.host!, a = donor(s, f)!, u = [...a.units].filter(q => bt(q.t) !== 'siege').sort((x, y) => power([y]) - power([x])).filter((_, i) => i % 2 === 0).slice(0, 3); if (!u.length) return 0; a.units = a.units.filter(q => !u.includes(q)); a.tac = pickTac(a.units, .5); const g = h.host.find(q => q.f === f); if (g) g.u.push(...u); else h.host.push({ f, u }); h.sent[f] = (h.sent[f] ?? 0) + Math.round(power(u)); feel(s, f, 7); return men(u); }
export const hostMen = (h: Host) => h.host.reduce((a, q) => a + men(q.u), 0);
/** Oddziały wracają do domu. Kto stracił ziemie, traci i wojsko. */
function disband(s: State, h: Host, keep = '') { for (const g of h.host) { const u = g.u.filter(q => q.n >= 25), l = lands(s, g.f); if (!g.f || !u.length || !l.length) continue; const cap = l.find(i => P[i].name === fac(g.f)!.capital) ?? l[0], to = g.f === keep && s.owner[h.at] === keep ? h.at : cap, a = s.armies.find(q => q.f === g.f && q.at === to && q.siege === null); if (a) { a.units.push(...u); if (!a.set) a.units = deploy(a.units); } else makeArmy(s, g.f, to, u); } s.rel.next[h.k] = s.year + 22; s.rel.host = null; }
const news = (s: State, h: Host, t: string) => { if (sworn(h.k, s.player) || s.owner[h.at] === s.player) s.log.push(t); else say(s, t); };
function holyYear(s: State, r: () => number) {
  const h = s.rel.host!, name = HOLY[h.k], place = P[h.at].name; if (!validAim(s, h.k, h.at)) { news(s, h, `${name}: koniec przygotowań, bo ${place} zmienia pana.`); if (s.year <= h.go) for (const f in h.gave) if (lands(s, f).length) s.gold[f] += h.gave[f]; disband(s, h); return; }
  if (s.year < h.go) return;
  if (s.year === h.go) { const n = Math.min(24, Math.floor(h.pot / 50) + (h.k === 'c' ? 2 : 5)); h.host.push({ f: '', u: Array.from({ length: n }, (_, i) => ({ t: (h.k === 'c' ? ['spear', 'levy', 'bow', 'axe'] : ['light', 'spear', 'harch', 'bow'])[i % 4] as Unit['t'], n: REG, x: 0, s: 1 })) }); for (const g of h.host) for (const u of g.u) u.n = Math.round(u.n * .76); news(s, h, `${name}: ${hostMen(h).toLocaleString('pl-PL')} ludzi rusza w drogę. Cel: ${place}.`);
    for (const { id: f } of FACTIONS) if (isCat(f) && h.k === 'c' && f !== 'pap' && lands(s, f).length && !h.gave[f] && !h.sent[f]) feel(s, f, -6); return; }
  const all = () => h.host.flatMap(g => g.u), foe = s.owner[h.at], best = joined(h).filter(f => lands(s, f).length)[0] ?? '', face = h.sent[s.player] || h.gave[s.player] ? s.player : best;
  const clash = (d: Side, assault: boolean) => { const a: Side = { f: face, units: deploy(all()), skill: 2, tac: 'mur' }; a.tac = pickTac(a.units, r()); const sides = structuredClone([a, d]) as [Side, Side], q = fight(a, d, P[h.at].terrain, r, assault), left = [...q.left[0]]; const n0 = Math.max(1, hostMen(h)), k = men(left) / n0; for (const g of h.host) { for (const u of g.u) u.n = Math.round(u.n * k); g.u = g.u.filter(u => u.n >= 25); } h.host = h.host.filter(g => g.u.length); s.rep.push({ year: s.year, at: h.at, kind: assault ? 'szturm' : 'pole', f: [face, foe], start: q.start, lost: q.lost, win: q.win, why: q.why, ...([face, foe].includes(s.player) && s.player ? { show: { r: q, sides, ter: P[h.at].terrain } } : {}) }); return q; };
  const army = foe ? s.armies.filter(a => a.f === foe && a.at === h.at).sort((a, b) => b.units.length - a.units.length)[0] : undefined; h.tries++; let win = true;
  if (army && hostMen(h)) { const q = clash({ f: foe, units: army.units, skill: army.skill, tac: army.tac }, false); win = q.win === 0; army.units = q.left[1].filter(u => u.n >= 25); if (win || !army.units.length) { s.armies = s.armies.filter(a => a !== army); if (army.units.length) { const l = lands(s, foe).filter(i => i !== h.at); if (l.length) { army.at = l[0]; army.siege = null; army.mp = 0; s.armies.push(army); } } } }
  if (win && hostMen(h)) { h.siege++; if (h.siege > 1 || s.fort[h.at] < 2) { const q = clash({ f: foe, units: garrison(s, h.at), skill: 1, tac: 'mur', fort: Math.max(0, s.fort[h.at] - 1.2 * h.siege) }, true); s.gar[h.at] = men(q.left[1]); if (q.win === 0) { victory(s, h, best); return; } } else s.gar[h.at] = Math.round(s.gar[h.at] * .85); }
  if (hostMen(h) < 700 || h.tries >= 4) { news(s, h, `${name} kończy się klęską. ${place} wytrzymuje, a resztki wojska wracają do domu.`); if (h.k === 'c') for (const f of joined(h)) C.burden(s, f, 5); if (foe) C.deed(s, foe, 'win'); disband(s, h); }
}
function victory(s: State, h: Host, f: string) {
  const name = HOLY[h.k], place = P[h.at].name, foe = s.owner[h.at], loot = 250 + Math.round(s.pop[h.at] * 1.5), who = joined(h).filter(q => lands(s, q).length); if (!f) { news(s, h, `${name} zdobywa miasto, ale nikt nie zostaje, by nim rządzić: ${place}.`); if (foe && lands(s, foe).length > 1) { s.owner[h.at] = ''; delete s.nob.hold[h.at]; s.rq = s.rq.filter(q => q.p !== h.at); s.bq[h.at] = null; } disband(s, h); return; }
  const ag = s.dip.aggr[f]; capture(s, h.at, f); s.dip.aggr[f] = ag; addAggr(s, f, 2); s.unrest[h.at] = 24; for (const q of who) { s.gold[q] += Math.round(loot * share(h, q)); feel(s, q, 10); if (C.has(s, q, 'pob')) C.burden(s, q, -15); for (const z of who) remember(s, q, z, 'wspólna święta wojna', 12); }
  const mine = s.player ? Math.round(loot * share(h, s.player)) : 0; news(s, h, `${name} zwycięża! ${place} przypada państwu: ${fac(f)!.name}.${mine ? ` Twój łup: ${mine} grzywien.` : ''}`); disband(s, h, f);
}

// ---------- rok ----------
export function faithYear(s: State) {
  const n = s.rel, r = roll(s), me = s.player, pope = lands(s, 'pap').length > 0;
  for (const { id: f } of FACTIONS) { if (!lands(s, f).length) { delete n.exc[f]; delete n.mem[f]; delete n.crown[f]; if (f === 'hre') n.anti = 0; continue; } if (!isCat(f) || f === 'pap') { if (f !== me && f !== 'pap' && s.gold[f] > 900 && r() < .06) endow(s, f); continue; }
    n.mem[f] = (n.mem[f] ?? 0) * .93; const v = favour(s, f); if (!cursed(s, f) && v < 15 && pope && r() < .4) { n.exc[f] = s.year; if (f === me) s.log.push('Papież rzuca na Ciebie klątwę. Możni i poddani tracą zaufanie, a sąsiedzi zyskują powód do wojny.'); else say(s, `Klątwa papieża: ${C.rulerName(s, f)}, ${fac(f)!.name}.`); } else if (cursed(s, f) && !antipope(s, f) && v >= 40) { delete n.exc[f]; if (f === me) s.log.push('Papież zdejmuje z Ciebie klątwę.'); }
    if (f === me) { if (!cursed(s, f) && v < 25) s.log.push(`Papież grozi Ci klątwą. Łaska: ${v}.`); continue; }
    if (cursed(s, f) && s.gold[f] > PENANCE + 100 && r() < (antipope(s, f) ? .04 : .25)) { penance(s, f); say(s, `${fac(f)!.name}: władca odbywa pokutę i wraca do łask papieża.`); } else if (!cursed(s, f) && v < 35 && s.gold[f] > 350 && r() < .4) tithe(s, f); if (CROWNS[f] && !crownBlock(s, f) && r() < .2) crownIt(s, f); if (!s.rel.vigil[f] && s.gold[f] > 900 && r() < .06) endow(s, f); }
  // Papież bez ziemi wraca do Rzymu, gdy miasto trzyma łaskawy katolik sterowany przez komputer.
  { const o = s.owner[ROME]; if (!pope && o && o !== me && isCat(o) && !antipope(s, o) && lands(s, o).length > 1 && !besieger(s, ROME) && r() < .1) { s.owner[ROME] = 'pap'; delete s.nob.hold[ROME]; s.bq[ROME] = null; s.rq = s.rq.filter(q => q.p !== ROME); s.unrest[ROME] = 8; s.gar[ROME] = garMax(s, ROME); s.gold.pap = Math.max(300, s.gold.pap); for (const a of s.armies) if (a.f === o && a.at === ROME) { a.at = lands(s, o)[0]; a.siege = null; } feel(s, o, 25); say(s, `Papież wraca do Rzymu. Miasto oddaje mu ${fac(o)!.name}.`); } }
  if (n.host) { const h = n.host; if (s.year < h.go) for (const { id: f } of FACTIONS) if (f !== me && sworn(h.k, f) && lands(s, f).length && s.owner[h.at] !== f && !(s.owner[h.at] && (allied(s, f, s.owner[h.at]) || bound(s, f, s.owner[h.at])))) { const zeal = (C.has(s, f, 'pob') ? .3 : 0) + (C.has(s, f, 'amb') ? .1 : 0) - (C.has(s, f, 'cyn') ? .2 : 0) + .22; if (!enemies(s, f).length && !s.nob.war[f] && r() < zeal) giveMen(s, f); if (s.gold[f] > 350 && r() < zeal) giveGold(s, f); } holyYear(s, r); }
  else for (const k of ['c', 'j'] as HK[]) if (!n.host && s.year >= n.next[k] && r() < (k === 'c' ? .16 : .1)) { const l = aims(s, k); if (l.length && (k === 'j' || pope) && (k === 'c' || FACTIONS.some(f => isMus(f.id) && lands(s, f.id).length))) proclaim(s, k, l[0] === HOLY_LAND && r() < .6 ? l[0] : l[Math.floor(r() * l.length)]); }
}
export const soundRel = (n: Rel | undefined): n is Rel => !!n && !!n.mem && !!n.inv && !!n.exc && !!n.crown && !!n.next && !!n.vigil && Number.isFinite(n.anti) && (n.host === null || (!!n.host && !!P[n.host.at] && Array.isArray(n.host.host) && n.host.host.every(g => Array.isArray(g.u) && g.u.every(u => u.t in UNITS && Number.isFinite(u.n)))));
