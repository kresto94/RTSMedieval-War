// Możni: rody, wierność, żądania, długi, dzielnice książąt i wojny domowe. Bez DOM.
import { FACTIONS } from './factions.ts';
import { deploy, men, pickTac, REG, type Unit } from './battle.ts';
import { assault, atWar, SEA_RANGE, type Army, besieger, chance, culture, fac, foesAt, garMax, isCapital, lands, march, NAMES, power, reach, roll, type State } from './game.ts';
import { access, addAggr, neighbours, opinion, remember, say } from './diplo.ts';
import * as C from './people.ts';
import { gain } from './tech.ts';
import { loyBy } from './faith.ts';
import { loyBy as goalLoy } from './events.ts';
import { P } from './world.ts';
export type Law = 'prim' | 'sen' | 'elek' | 'wyb';
export const LAWS: Record<Law, [string, string]> = {
  prim: ['Pierworodztwo', 'Tron bierze najstarszy syn. Ziemie zostają w całości.'], sen: ['Seniorat', 'Tron bierze najstarszy mężczyzna w rodzie, a krewni dostają dzielnice.'],
  elek: ['Elekcja w rodzie', 'Możni wybierają najzdolniejszego z rodu. Twoje wskazanie pomaga.'], wyb: ['Wolny wybór', 'Następcę wybiera kolegium, także spoza rodziny.'],
};
export interface House { id: number; f: string; head: string; born: number; seat: number; amb: number; mem: number; favor: number; secret: boolean; mute: number }
export type AskKind = 'land' | 'tax' | 'gold' | 'heir';
export interface Ask { h: number; k: AskKind; i?: number; who?: number }
export interface Civil { y: number; by: number[]; who?: number; name: string; /** Obce państwo, które opłaca buntowników. */ pat?: string }
export interface Nob { law: Record<string, Law>; will: Record<string, number>; h: House[]; hold: Record<number, { k: 'h' | 'p'; id: number }>; ask: Ask | null; plot: Record<string, { y: number; by: number[] }>; war: Record<string, Civil>; reb: Record<number, string>; vow: { t: number; y: number } | null; nid: number }
export const NO_NOB = (): Nob => ({ law: {}, will: {}, h: [], hold: {}, ask: null, plot: {}, war: {}, reb: {}, vow: null, nid: 1 });
export const GOLD_ASK = 120, GIFT = 80, SPY = 40, LAW_COST = 300, BUYOUT = 150, ANGRY = 34;
const LAW0: Record<string, Law> = { pol: 'sen', rus: 'sen', hre: 'elek', den: 'elek', nor: 'elek', swe: 'elek', wal: 'elek', ire: 'elek', rum: 'elek', alm: 'elek', ven: 'wyb', pap: 'wyb', zak: 'wyb', mon: 'elek', sco: 'elek' };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), pick = <T>(r: () => number, l: T[]) => l[Math.floor(r() * l.length)];

// ---------- odczyt ----------
export const lawOf = (s: State, f: string): Law => s.nob.law[f] ?? 'prim';
export const houses = (s: State, f: string) => s.nob.h.filter(h => h.f === f);
export const house = (s: State, id: number) => s.nob.h.find(h => h.id === id);
export const title = (h: House) => `${h.head}, pan: ${P[h.seat].name}`;
export const rebels = (s: State, f: string) => Object.keys(s.nob.reb).map(Number).filter(i => s.nob.reb[i] === f);
/** Wierność rodu 0-100 z powodami. Te same reguły dla gracza i komputera. */
export function loyWhy(s: State, h: House): [string, number][] {
  const f = h.f, w: [string, number][] = [], n = lands(s, f).length, k = C.king(s, f), d = C.rule(s, f, 'dip') - 5, t = s.tax[f];
  if (d) w.push([d > 0 ? 'zręczny władca' : 'niezręczny władca', d * 3]); if (t !== 1) w.push([t ? 'wysoki podatek' : 'niski podatek', t ? -16 : 8]); if (h.amb) w.push(['ambicja rodu', -5 * h.amb]);
  if ((s.court.shaky[f] ?? 0) > s.year) w.push(['chwiejny tron', -10]); if (k && C.ageOf(s, k) < 16) w.push(['dziecko na tronie', -8]); if (n > 12) w.push(['za duże państwo', -Math.min(24, (n - 12) * 2)]);
  if (s.gold[f] < 0) w.push(['długi skarbu', -10]); if (C.load(s, f) >= 75) w.push(['władca u kresu sił', -8]); if (f === 'hre') w.push(['dumni książęta', -6]); { const v = gain(s, f, 'loy'); if (v) w.push(['wiece i zjazdy', v]); } w.push(...loyBy(s, f), ...goalLoy(s, f));
  if (Object.values(s.nob.hold).some(q => q.k === 'h' && q.id === h.id)) w.push(['nadane lenno', 16]); const m = Math.round(h.mem); if (m) w.push([m > 0 ? 'pamięć o łaskach' : 'pamięć o krzywdach', m]); return w;
}
export const loyalty = (s: State, h: House) => clamp(Math.round(50 + loyWhy(s, h).reduce((a, q) => a + q[1], 0)), 0, 100);
export const mood = (s: State, f: string) => { const l = houses(s, f); return l.length ? Math.round(l.reduce((a, h) => a + loyalty(s, h), 0) / l.length) : 100; };
export const incomeCut = (s: State, i: number) => { const q = s.nob.hold[i]; return !q ? 1 : q.k === 'h' ? .8 : .65; };
export function unrestBy(s: State, i: number): [string, number][] { const o: [string, number][] = []; if (s.nob.hold[i]?.k === 'p') o.push(['dzielnica księcia', 5]); const h = s.nob.h.find(q => q.seat === i && q.f === s.owner[i]); if (h) { const l = loyalty(s, h); if (l < ANGRY) o.push(['niechętny ród', 8]); else if (l >= 70) o.push(['wierny ród', -4]); } return o; }
/** Kto i co dostanie, gdy panujący umrze dziś. Pusta lista: państwo zostaje w całości. */
export function split(s: State, f: string, heir?: C.Person): { p: C.Person; i: number }[] {
  if (lawOf(s, f) !== 'sen') return []; heir ??= C.heirs(s, f)[0]; const k = C.king(s, f), l = lands(s, f), cap = P.findIndex(p => p.name === fac(f)!.capital), far = l.filter(i => !isCapital(s, i) && s.nob.hold[i]?.k !== 'h').sort((a, b) => Math.hypot(P[b].x - P[cap].x, P[b].y - P[cap].y) - Math.hypot(P[a].x - P[cap].x, P[a].y - P[cap].y) || a - b);
  const kin = C.family(s, f).filter(p => p.blood && !p.sex && p !== heir && p !== k && C.ageOf(s, p) >= 16).sort((a, b) => a.born - b.born || a.id - b.id); return kin.slice(0, Math.min(3, far.length, Math.floor((l.length - 1) / 3))).map((p, j) => ({ p, i: far[j] }));
}
/** Po objęciu tronu: nowe dzielnice zamiast starych. Zwraca opis. */
export function partition(s: State, f: string): string { for (const i of lands(s, f)) if (s.nob.hold[i]?.k === 'p') delete s.nob.hold[i]; const l = split(s, f, C.king(s, f)); for (const q of l) s.nob.hold[q.i] = { k: 'p', id: q.p.id }; delete s.nob.will[f]; return l.length ? `Podział ziem: ${l.map(q => `${P[q.i].name} (${q.p.name})`).join(', ')}.` : ''; }

// ---------- rody ----------
const want = (n: number) => clamp(Math.round(n / 3) + 1, 1, 4);
function raise(s: State, r: () => number, f: string) { const used = houses(s, f), free = lands(s, f).filter(i => !used.some(h => h.seat === i)).sort((a, b) => +isCapital(s, a) - +isCapital(s, b) || s.pop[b] - s.pop[a]); if (!free.length || (used.length && isCapital(s, free[0]))) return; s.nob.h.push({ id: s.nob.nid++, f, head: headName(s, r, f), born: s.year - 25 - Math.floor(r() * 25), seat: free[0], amb: Math.floor(r() * 3), mem: 0, favor: 0, secret: false, mute: 0 }); }
function headName(s: State, r: () => number, f: string) { const l = NAMES[culture(f)], u = houses(s, f).map(h => h.head), o = l.filter(n => !u.includes(n)); return pick(r, o.length ? o : l); }
export function initNobles(s: State) { s.nob = NO_NOB(); const r = roll(s); for (const { id } of FACTIONS) { s.nob.law[id] = LAW0[id] ?? 'prim'; if (id !== 'pap') for (let k = want(lands(s, id).length); k > 0; k--) raise(s, r, id); } }
/** Prowincja, o którą ród może poprosić: najbliższa siedziby, bez stolicy i cudzych nadań. */
export function landFor(s: State, h: House) { const l = lands(s, h.f); if (l.length < 4 || Object.values(s.nob.hold).some(q => q.k === 'h' && q.id === h.id)) return -1; const c = l.filter(i => !isCapital(s, i) && !s.nob.hold[i] && (i === h.seat || !s.nob.h.some(q => q.seat === i && q.f === h.f))); return c.sort((a, b) => Math.hypot(P[a].x - P[h.seat].x, P[a].y - P[h.seat].y) - Math.hypot(P[b].x - P[h.seat].x, P[b].y - P[h.seat].y))[0] ?? -1; }
const feel = (h: House, v: number) => { h.mem = clamp(h.mem + v, -50, 45); };

// ---------- czyny władcy ----------
export function grant(s: State, h: House) { const i = landFor(s, h); if (i < 0) return false; s.nob.hold[i] = { k: 'h', id: h.id }; feel(h, 8); h.favor = Math.min(2, h.favor + 1); return true; }
export function giftHouse(s: State, h: House) { if (s.gold[h.f] < GIFT) return false; s.gold[h.f] -= GIFT; feel(h, 12); C.deed(s, h.f, 'gift'); return true; }
/** Szansa szpiegów na zdobycie sekretu rodu. */
export const spyOdds = (s: State, f: string) => clamp(.3 + (C.rule(s, f, 'int') - 5) * .07, .1, .75);
export function spy(s: State, h: House): boolean | null { if (s.gold[h.f] < SPY || h.secret) return null; s.gold[h.f] -= SPY; if (roll(s)() < spyOdds(s, h.f)) { h.secret = true; return true; } feel(h, -7); return false; }
/** Dług albo sekret ucisza ród na sześć lat i wyprowadza go ze spisku. */
export function hush(s: State, h: House) { if (!h.favor && !h.secret) return false; if (h.favor) h.favor--; else { h.secret = false; feel(h, -6); } h.mute = s.year + 6; const p = s.nob.plot[h.f]; if (p) { p.by = p.by.filter(q => q !== h.id); if (!p.by.length) delete s.nob.plot[h.f]; } return true; }
export function takeBack(s: State, i: number) { const q = s.nob.hold[i], f = s.owner[i]; if (!q || !f) return false; if (q.k === 'p') { if (s.gold[f] < BUYOUT) return false; s.gold[f] -= BUYOUT; } else { const h = house(s, q.id); if (h) feel(h, -30); } delete s.nob.hold[i]; return true; }
export function lawBlock(s: State, f: string) { const l = lawOf(s, f); return l === 'prim' ? 'już obowiązuje' : l === 'wyb' ? 'ustrój na to nie pozwala' : s.nob.war[f] ? 'trwa wojna domowa' : mood(s, f) < 55 ? `średnia wierność ${mood(s, f)}, trzeba 55` : s.gold[f] < LAW_COST ? 'za mało grzywien' : ''; }
export function setLaw(s: State, f: string) { if (lawBlock(s, f)) return false; s.gold[f] -= LAW_COST; s.nob.law[f] = 'prim'; for (const h of houses(s, f)) feel(h, -12); return true; }
export function setWill(s: State, f: string, id: number) { const p = C.person(s, id); if (!p || p.f !== f || !p.blood || lawOf(s, f) === 'wyb' || s.court.king[f] === id || s.nob.will[f] === id) return false; s.nob.will[f] = id; if (lawOf(s, f) !== 'elek') for (const h of houses(s, f)) feel(h, -6); return true; }
/** Podatek podniesiony wbrew obietnicy obraża wszystkie rody. */
export function taxed(s: State) { const v = s.nob.vow; if (!v || s.year >= v.y || s.tax[s.player] <= v.t) return false; s.nob.vow = null; for (const h of houses(s, s.player)) feel(h, -14); return true; }

// ---------- żądania ----------
export function askText(s: State, a: Ask) { const f = house(s, a.h)!.f; return a.k === 'land' ? `Chce ziemi w lenno: ${P[a.i!].name}. Skarb straci piątą część jej dochodu.` : a.k === 'gold' ? `Chce urzędu i ${GOLD_ASK} grzywien na jego objęcie.` : a.k === 'tax' ? 'Chce niższych podatków i obietnicy, że nie wzrosną przez 5 lat.' : `Chce innego następcy tronu: ${C.person(s, a.who)?.name ?? '?'}. Dziś pierwszy w kolejce jest: ${C.heirs(s, f)[0]?.name ?? 'nikt'}.`; }
function makeAsk(s: State, r: () => number, h: House): Ask | null { const f = h.f, i = landFor(s, h), hs = C.heirs(s, f), o: Ask[] = [{ h: h.id, k: 'gold' }]; if (i >= 0) o.push({ h: h.id, k: 'land', i }); if (s.tax[f] > 0) o.push({ h: h.id, k: 'tax' }); if (hs.length > 1 && lawOf(s, f) !== 'wyb') o.push({ h: h.id, k: 'heir', who: hs[1 + Math.floor(r() * Math.min(3, hs.length - 1))].id }); return pick(r, o); }
export function agreeBlock(s: State, a: Ask) { const h = house(s, a.h); if (!h) return 'ród już nie istnieje'; return a.k === 'gold' && s.gold[h.f] < GOLD_ASK ? 'za mało grzywien' : a.k === 'land' && (s.owner[a.i!] !== h.f || s.nob.hold[a.i!]) ? 'ta ziemia nie jest już wolna' : a.k === 'heir' && !C.heirs(s, h.f).some(p => p.id === a.who) ? 'ta osoba nie może już dziedziczyć' : ''; }
export function agree(s: State, a: Ask) {
  if (agreeBlock(s, a)) return false; const h = house(s, a.h)!, f = h.f; if (a.k === 'gold') { s.gold[f] -= GOLD_ASK; feel(h, 14); }
  if (a.k === 'land') { s.nob.hold[a.i!] = { k: 'h', id: h.id }; feel(h, 8); h.favor = Math.min(2, h.favor + 1); } if (a.k === 'tax') { s.tax[f] = Math.max(0, s.tax[f] - 1); if (f === s.player) s.nob.vow = { t: s.tax[f], y: s.year + 5 }; for (const q of houses(s, f)) feel(q, q === h ? 12 : 3); }
  if (a.k === 'heir') { s.nob.will[f] = a.who!; feel(h, 14); h.favor = Math.min(2, h.favor + 1); C.burden(s, f, 6); } return true;
}
export function refuse(s: State, a: Ask, how: 'no' | 'favor' | 'secret' = 'no') { const h = house(s, a.h); if (!h) return; if (how === 'favor' && h.favor) { h.favor--; feel(h, -2); } else if (how === 'secret' && h.secret) { h.secret = false; feel(h, -6); } else { feel(h, -20); for (const q of houses(s, h.f)) if (q !== h) feel(q, -6); } }

// ---------- wojna domowa ----------
const plotters = (s: State, f: string) => houses(s, f).filter(h => h.mute <= s.year && loyalty(s, h) < ANGRY);
/** Pretendent: książę z dzielnicą, potem inny dorosły krewny. */
export function claimant(s: State, f: string): C.Person | undefined { const own = lands(s, f).flatMap(i => s.nob.hold[i]?.k === 'p' ? [s.nob.hold[i].id] : []), hs = C.heirs(s, f), k = C.family(s, f).filter(p => p.blood && !p.sex && p.id !== s.court.king[f] && C.ageOf(s, p) >= 16); return k.find(p => own.includes(p.id)) ?? k.find(p => p !== hs[0]) ?? k[0]; }
function give(s: State, i: number, f: string) { s.owner[i] = f; delete s.nob.reb[i]; s.unrest[i] = 18; s.gar[i] = Math.round(garMax(s, i) * .5); s.bq[i] = null; }
/** Armia pretendenta przechodzi pod sztandar państwa (zwycięstwo lub ugoda). */
function enlist(s: State, f: string) { for (const a of s.armies) if (!a.f && a.reb === f) { a.f = f; delete a.reb; a.siege = null; a.mp = 0; } }
/** Buntownicy zdobyli miasto. Upadek stolicy kończy wojnę na ich korzyść. */
export function seize(s: State, i: number) {
  const a = s.armies.find(q => !q.f && q.at === i), f = s.owner[i], w = s.nob.war[f]; for (const q of s.armies) if (q.at === i) q.siege = null; if (!a || !w) return; const cap = isCapital(s, i);
  if (cap) { depose(s, roll(s), f, w.who, w.name); if (f === s.player) s.log.push(`Buntownicy biorą stolicę. Tron obejmuje ${C.rulerName(s, f)}. Grasz dalej jako nowy władca.`); else say(s, `${fac(f)!.name}: buntownicy biorą stolicę i tron.`); return; }
  s.owner[i] = ''; s.nob.reb[i] = f; delete s.nob.hold[i]; s.bq[i] = null; s.rq = s.rq.filter(q => q.p !== i); s.unrest[i] = 0; s.gar[i] = Math.round(garMax(s, i) * .5); if (f === s.player) s.log.push(`${P[i].name} pada. Miasto trzymają teraz buntownicy.`);
}
/** Rok armii buntowników: szturm, bitwa z osłabionym wojskiem, oblężenie albo obrona własnych miast. */
export const BACK = 150;
/** Kto może poprzeć bunt: obcy, bez sojuszu, z powodem do niechęci. */
export function backBlock(s: State, f: string, q: string): string { const w = s.nob.war[f]; if (!w) return 'nie ma tam buntu'; if (w.pat) return w.pat === q ? 'już ich popierasz' : `popiera ich już ktoś inny: ${fac(w.pat)!.name}`; if (q === f || access(s, q, f)) return 'to Twój sprzymierzeniec'; return s.gold[q] < BACK ? 'za mało grzywien' : ''; }
export function back(s: State, f: string, q: string) {
  if (backBlock(s, f, q)) return false; const w = s.nob.war[f], a = s.armies.find(z => !z.f && z.reb === f), l = rebels(s, f); if (!a && !l.length) return false; s.gold[q] -= BACK; w.pat = q; const u: Unit[] = Array.from({ length: 4 }, (_, k) => ({ t: (['spear', 'bow', 'light', 'axe'] as const)[k], n: REG, x: 1, s: 1 }));
  if (a) a.units = deploy([...a.units, ...u]); else s.armies.push({ id: s.nextId++, f: '', reb: f, at: l[0], units: deploy(u), name: w.name, skill: 2, mp: 0, tac: 'mur', siege: null }); remember(s, f, q, 'poparcie buntu', -30); if (f === s.player) s.log.push(`${fac(q)!.name} płaci buntownikom i przysyła im cztery oddziały.`); else if (q !== s.player) say(s, `${fac(q)!.name} popiera buntowników. Bunt trwa w państwie: ${fac(f)!.name}.`); return true;
}
/** Szuka protektora wśród sąsiadów i wrogów. */
function patron(s: State, r: () => number, f: string) { if (s.nob.war[f].pat || r() > .35) return; const q = FACTIONS.map(z => z.id).filter(z => z !== s.player && z !== 'pap' && lands(s, z).length && s.gold[z] > BACK * 2.5 && (neighbours(s, f).has(z) || atWar(s, z, f)) && opinion(s, z, f) < -8 && !backBlock(s, f, z)).sort((a, b) => opinion(s, a, f) - opinion(s, b, f))[0]; if (q) back(s, f, q); }
/** Bez drogi lądem buntownicy wsiadają na kupieckie statki i lądują pod innym portem. */
function sail(s: State, r: () => number, a: Army, f: string) { if (!P[a.at].port || s.owner[a.at] || r() > .4) return; const to = P[a.at].sea.filter(([i, km]) => km <= SEA_RANGE && s.owner[i] === f && !isCapital(s, i) && !foesAt(s, '', i).length && men(a.units) > s.gar[i] * 1.2).sort((x, y) => s.fort[x[0]] - s.fort[y[0]])[0]; if (!to) return; a.at = to[0]; a.siege = 0; a.mp = 0; if (f === s.player) s.log.push(`Buntownicy lądują z morza: ${P[to[0]].name}.`); }
function rebelYear(s: State, r: () => number, f: string) {
  const l = rebels(s, f); for (const a of s.armies.filter(q => !q.f && q.reb === f)) {
    if (a.units.length < 3 + l.length * 2 && r() < .6) a.units = deploy([...a.units, { t: r() < .5 ? 'spear' : 'levy', n: REG, x: 0, s: 1 }]);
    if (a.siege !== null) { if (a.siege && chance(s, a, null, a.at, false, 30) > .7) assault(s, a); continue; } const p = power(a.units), local = (i: number) => power(foesAt(s, '', i).flatMap(q => q.units)), g = [...reach(s, a)].filter(([i, q]) => q.sea === undefined && (s.owner[i] === f || s.nob.reb[i] === f));
    const hit = g.filter(([i, q]) => q.kind === 'fight' && s.owner[i] !== '' && local(i) * 1.2 < p || q.kind === 'fight' && s.nob.reb[i] === f && local(i) * 1.1 < p)[0]; if (hit) { march(s, a, hit[0]); continue; }
    const town = g.filter(([i, q]) => q.kind === 'siege' && men(a.units) > s.gar[i] * 1.2 && Math.max(0, ...P[i].adj.map(local)) < p * 1.1).sort((x, y) => s.fort[x[0]] - s.fort[y[0]] - (s.unrest[x[0]] - s.unrest[y[0]]) / 20)[0]; if (town && s.year > s.nob.war[f].y) march(s, a, town[0]); else if (!town && s.year > s.nob.war[f].y) sail(s, r, a, f);
  }
}
function depose(s: State, r: () => number, f: string, who: number | undefined, name: string) { const pat = s.nob.war[f]?.pat; if (pat) { remember(s, f, pat, 'pomógł zdobyć tron', 55); if (pat === s.player) s.log.push(`${fac(f)!.name}: popierany przez Ciebie pretendent zdobywa tron i pamięta, komu go zawdzięcza.`); } enlist(s, f); for (const i of rebels(s, f)) if (!s.owner[i]) give(s, i, f); for (const h of houses(s, f)) h.mem = Math.max(6, h.mem + 25); delete s.nob.war[f]; delete s.nob.plot[f]; s.tax[f] = Math.min(1, s.tax[f]); C.usurp(s, r, f, who, name); }
export function revolt(s: State, r: () => number, f: string, by: House[]) {
  const l = lands(s, f), me = f === s.player, p = claimant(s, f), name = p ? p.name : by[0].head, ids = by.map(h => h.id); delete s.nob.plot[f]; if (me) s.nob.ask = null;
  if (l.length < 4) { if (r() < .5) { depose(s, r, f, p?.id, name); if (me) s.log.push(`Przewrót pałacowy. Tron bierze ${C.rulerName(s, f)}. Grasz dalej jako nowy władca.`); } else { crush(s, by); if (me) s.log.push('Przewrót się nie udał. Spiskowcy tracą głowy.'); } return; }
  const prince = l.filter(i => s.nob.hold[i]?.k === 'p' && s.nob.hold[i].id === p?.id), base = [...new Set([...by.map(h => h.seat), ...l.filter(i => s.nob.hold[i]?.k === 'h' && ids.includes(s.nob.hold[i].id)), ...prince, ...l.filter(i => s.unrest[i] > 30)])].filter(i => s.owner[i] === f && !isCapital(s, i) && !besieger(s, i) && !s.armies.some(a => a.f === f && a.at === i)).slice(0, Math.floor(l.length / 2));
  if (!base.length) { crush(s, by); if (me) s.log.push('Bunt możnych zgasł, zanim się zaczął. Wojsko stało na miejscu.'); return; }
  const gone: Unit[] = [], cut = base.length / l.length * .6; for (const a of s.armies) if (a.f === f) { const n = Math.min(a.units.length - 1, Math.floor(a.units.length * cut)); if (n > 0) gone.push(...a.units.splice(a.units.length - n, n)); }
  for (const i of base) { s.owner[i] = ''; s.nob.reb[i] = f; delete s.nob.hold[i]; s.bq[i] = null; s.unrest[i] = 0; s.gar[i] = garMax(s, i); } s.rq = s.rq.filter(q => s.owner[q.p] === q.f); s.nob.war[f] = { y: s.year, by: ids, ...(p ? { who: p.id } : {}), name }; delete s.dip.aim[f];
  { const at = [...base].sort((x, y) => s.fort[y] - s.fort[x])[0], u = deploy([...gone, ...base.slice(0, 4).flatMap((): Unit[] => [{ t: 'spear', n: REG, x: 0, s: 1 }, { t: 'levy', n: REG, x: 0, s: 1 }])]); s.armies.push({ id: s.nextId++, f: '', reb: f, at, units: u, name, skill: p ? Math.min(5, Math.round(p.sk.war / 2)) : 2, mp: 0, tac: pickTac(u, r()), siege: null }); }
  if (me) s.log.push(`Wojna domowa! ${name} sięga po tron. Buntują się: ${base.map(i => P[i].name).join(', ')}. Część wojska przeszła do buntowników, a ich armia rusza w pole.`); else say(s, `Wojna domowa: ${fac(f)!.name}. O tron walczy ${name}.`);
}
/** Przywódcy przegrywają: ich miejsca zajmują nowe rody, reszta zapamięta strach. */
function crush(s: State, by: House[]) { const ids = by.map(h => h.id); for (const i in s.nob.hold) if (s.nob.hold[i].k === 'h' && ids.includes(s.nob.hold[i].id)) delete s.nob.hold[i]; s.nob.h = s.nob.h.filter(h => !ids.includes(h.id)); if (by[0]) for (const h of houses(s, by[0].f)) feel(h, 10); }
/** Szansa pretendenta na tron w najbliższym roku. */
export function peril(s: State, f: string) { const w = s.nob.war[f]; if (!w) return 0; const a = rebels(s, f).length, b = lands(s, f).length; return s.year - w.y < 3 || a < b * .5 ? 0 : a >= b ? .6 : .3; }
export function truceCost(s: State, f: string) { return 100 + 50 * rebels(s, f).length; }
/** Ugoda: pieniądze i upokorzenie kończą wojnę domową. */
export function settle(s: State, f: string) { const w = s.nob.war[f], c = truceCost(s, f); if (!w || s.gold[f] < c) return false; s.gold[f] -= c; for (const i of rebels(s, f)) give(s, i, f); for (const h of houses(s, f)) h.mem = Math.max(8, h.mem); C.burden(s, f, 25); enlist(s, f); delete s.nob.war[f]; return true; }
function civilYear(s: State, r: () => number, f: string) {
  const w = s.nob.war[f], me = f === s.player, l = rebels(s, f), n = s.year - w.y; if (!l.length) { crush(s, w.by.flatMap(id => house(s, id) ?? [])); delete s.nob.war[f]; const p = C.person(s, w.who); if (p && p.f === f && s.court.king[f] !== p.id) C.die(s, r, p, ' po klęsce buntu'); if (me) s.log.push('Wojna domowa wygrana. Buntownicy rozbici.'); else say(s, `${fac(f)!.name}: władca pokonuje buntowników.`); return; }
  if (r() < peril(s, f)) { depose(s, r, f, w.who, w.name); if (me) s.log.push(`Przegrywasz wojnę domową. Tron bierze ${C.rulerName(s, f)}. Grasz dalej jako nowy władca.`); else say(s, `${fac(f)!.name}: buntownicy sadzają na tronie nowego władcę, ${C.rulerName(s, f)}.`); return; }
  if (n >= 7) { for (const i of l) delete s.nob.reb[i]; delete s.nob.war[f]; if (me) s.log.push(`Koniec wojny domowej. Odpadają na stałe: ${l.map(i => P[i].name).join(', ')}.`); return; }
  patron(s, r, f); rebelYear(s, r, f); if (s.nob.war[f] !== w) return;
  if (n >= 1 && r() < .2) { const c = [...new Set(l.flatMap(i => P[i].adj))].filter(i => s.owner[i] === f && !isCapital(s, i) && s.unrest[i] > 24 && !besieger(s, i) && !s.armies.some(a => a.f === f && a.at === i)); if (c.length) { const i = pick(r, c); s.owner[i] = ''; s.nob.reb[i] = f; delete s.nob.hold[i]; s.bq[i] = null; s.rq = s.rq.filter(q => q.p !== i); s.unrest[i] = 0; s.gar[i] = garMax(s, i); if (me) s.log.push(`${P[i].name} przechodzi na stronę buntowników.`); } }
}

// ---------- rok ----------
export function nobleYear(s: State) {
  const n = s.nob, r = roll(s), me = s.player; if (n.ask) { if (house(s, n.ask.h)) { refuse(s, n.ask); s.log.push(`${house(s, n.ask.h)!.head} nie doczekał się odpowiedzi i czuje się urażony.`); } n.ask = null; } if (n.vow && n.vow.y <= s.year) n.vow = null;
  for (const i in n.reb) if (s.owner[i] || !lands(s, n.reb[i]).length) delete n.reb[i]; for (const f in n.war) if (!lands(s, f).length) delete n.war[f];
  n.h = n.h.filter(h => { if (!lands(s, h.f).length) return false; if (s.owner[h.seat] !== h.f && n.reb[h.seat] !== h.f) { const l = lands(s, h.f).filter(i => !n.h.some(q => q !== h && q.seat === i) && !isCapital(s, i)); if (!l.length) return houses(s, h.f).length < 2 && (h.seat = lands(s, h.f)[0], true); h.seat = l[0]; } return true; });
  for (const i in n.hold) { const q = n.hold[i], o = s.owner[i]; if (!o || (q.k === 'h' ? house(s, q.id)?.f !== o : C.person(s, q.id)?.f !== o || s.court.king[o] === q.id)) delete n.hold[i]; } for (const f in n.will) if (C.person(s, n.will[f])?.f !== f) delete n.will[f];
  for (const { id: f } of FACTIONS) { const l = lands(s, f); if (!l.length || f === 'pap') continue;
    if (houses(s, f).length < want(l.length) && r() < .3) raise(s, r, f);
    for (const h of houses(s, f)) { h.mem *= .93; const y = s.year - h.born; if (y > 48 && r() < (y - 45) / 160) { const old = h.head; h.head = headName(s, r, f); h.born = s.year - 20 - Math.floor(r() * 15); h.amb = Math.floor(r() * 3); h.mem *= .5; h.secret = false; if (f === me) s.court.news.push(`Umiera ${old}, pan: ${P[h.seat].name}. Rodem kieruje ${h.head}.`); } }
    if (n.war[f]) { civilYear(s, r, f); continue; }
    const hs = houses(s, f); if (hs.length && r() < .34) { const h = [...hs].sort((a, b) => loyalty(s, a) - loyalty(s, b))[r() < .5 ? 0 : Math.floor(r() * hs.length)], a = makeAsk(s, r, h); if (a) { if (f === me) n.ask = a; else { const L = loyalty(s, h); if (L < 64 && (a.k !== 'gold' || s.gold[f] > 200) && (a.k !== 'land' || l.length > 4) && r() < .9) agree(s, a); else refuse(s, a, h.favor ? 'favor' : 'no'); } } }
    if (f !== me) { const w = hs.find(h => loyalty(s, h) < ANGRY + 6); if (w && s.gold[f] > 260 && r() < .6) giftHouse(s, w); if (lawOf(s, f) === 'sen' && s.gold[f] > 700 && r() < .04) setLaw(s, f); }
    const bad = plotters(s, f), p = n.plot[f], enough = bad.length >= 2 || (bad.length === 1 && hs.length < 3); if (!enough) { if (p) { delete n.plot[f]; if (f === me) s.log.push('Spisek możnych się rozpadł.'); } continue; }
    if (!p) { if (r() < .5) { n.plot[f] = { y: s.year, by: bad.map(h => h.id) }; if (f === me) s.log.push(`Spisek! Przeciw Tobie zmawiają się: ${bad.map(h => h.head).join(', ')}. Masz co najmniej dwa lata.`); } } else { p.by = bad.map(h => h.id); if (s.year - p.y >= 2 && r() < .45) revolt(s, r, f, bad); }
  }
  s.armies = s.armies.filter(a => a.f || n.war[a.reb!]); // po wojnie domowej armia buntowników się rozchodzi
}
/** Zdobycie zbuntowanej ziemi. Własna wraca bez złej sławy. Zwraca true, gdy odbił ją prawowity władca. */
export function retake(s: State, i: number, f: string) { const o = s.nob.reb[i]; delete s.nob.reb[i]; delete s.nob.hold[i]; if (!o || o !== f) return false; s.unrest[i] = 18; addAggr(s, f, 0); return true; }
export const soundNob = (n: Nob | undefined): n is Nob => !!n && Array.isArray(n.h) && n.h.every(h => h && !!fac(h.f) && !!P[h.seat] && Number.isFinite(h.mem)) && !!n.law && !!n.will && !!n.hold && !!n.plot && !!n.war && !!n.reb;
