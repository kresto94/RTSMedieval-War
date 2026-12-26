// Dyplomacja: stosunki z powodami, umowy, wojny, pokój, wasale, koalicje. Te same reguły dla gracza i komputera.
import { cursed, isCat, onWar } from './faith.ts';
import { FACTIONS } from './factions.ts';
import { atWar, enemies, fac, grossIncome, key, lands, might, sendHome, type State } from './game.ts';
import { deed, kin, rule, wedAns } from './people.ts';
import { blocked } from './siege.ts';
import { gain } from './tech.ts';
import { P } from './world.ts';
export interface Dip { wit?: Record<string, number>; ally: Record<string, number>; trade: Record<string, number>; pass: Record<string, number>; lord: Record<string, string>; since: Record<string, number>; mem: Record<string, [why: string, v: number][]>; aggr: Record<string, number>; score: Record<string, number>; call: Record<string, string>; trib: { from: string; to: string; g: number; until: number }[]; coal: Record<string, string[]>; offers: Offer[]; news: string[]; ap: number; aim: Record<string, { p: number; y: number } | undefined>; hard: number }
export type Offer = { f: string; k: 'ally' | 'trade' | 'pass' | 'peace' | 'call' | 'coal' | 'vassal' | 'wed'; term?: Term; foe?: string };
export type Term = 'white' | 'demand' | 'pay' | 'vassal';
export const newDip = (hard = 1): Dip => ({ ally: {}, trade: {}, pass: {}, lord: {}, since: {}, mem: {}, aggr: Object.fromEntries(FACTIONS.map(f => [f.id, 0])), score: {}, call: {}, trib: [], coal: {}, offers: [], news: [], ap: AP, aim: {}, hard });
/** Jakość planowania państwa: 0 łatwy, 3 legenda. Wpis wit służy tylko pomiarom. */
export const witOf = (s: State, f: string) => s.dip.wit?.[f] ?? s.dip.hard;
export const AP = 3, LEVELS = ['Łatwy', 'Zwykły', 'Trudny', 'Legenda'];
const GOAL_NAMES: Record<string, string> = { pol: 'Szczecin,Gdańsk,Truso,Halicz', hre: 'Rzym,Florencja,Genua,Prowansja', fra: 'Brugia,Angers,Bordeaux,Tuluza,Prowansja,Caen', eng: 'Gwynedd,Deheubarth,Edynburg,Perth,Inverness,Dublin,Limerick,Ulster', sco: 'York,Orkady,Ulster', den: 'Obodrzyci,Gotlandia,Estonia,Szczecin,Gdańsk', nor: 'Ulster,Dublin,Inverness,Limerick', swe: 'Finlandia,Estonia,Gotlandia', hun: 'Chorwacja,Serbia,Halicz', rus: 'Połock,Halicz,Step Połowiecki', byz: 'Nicea,Ikonium,Ankara,Antiochia,Serbia', ven: 'Chorwacja,Dyrrachium,Korynt,Kreta', cas: 'Toledo,Saragossa,Walencja,Sewilla,Barcelona', egy: 'Jerozolima,Damaszek,Tyr,Aleppo,Antiochia', rum: 'Konstantynopol,Adrianopol,Trapezunt,Antiochia,Gruzja', pap: 'Florencja', sic: 'Dyrrachium,Tunis,Benewent', alm: 'Sewilla,Bidżaja,Tunis,Walencja,Toledo', wal: 'Nottingham', ire: 'Ulster', zak: 'Truso,Kiernów,Inflanty,Estonia,Gdańsk', mon: 'Kijów,Czernihów,Włodzimierz,Halicz,Rostów,Smoleńsk,Gruzja,Wołoszczyzna' };
/** Ziemie, do których państwo rości prawa poza własnymi z 1080 r. */
export const GOALS: Record<string, Set<number>> = Object.fromEntries(Object.entries(GOAL_NAMES).map(([f, l]) => [f, new Set(l.split(',').map(n => { const i = P.findIndex(p => p.name === n); if (i < 0) throw new Error('cel: ' + n); return i; }))]));
export const claims = (f: string, i: number) => P[i].owner === f || GOALS[f].has(i);
const D = (s: State) => s.dip, alive = (s: State, f: string) => s.owner.includes(f), nm = (f: string) => fac(f)!.name;
export const say = (s: State, t: string) => { if (D(s).news.length < 14) D(s).news.push(t); };
export const allied = (s: State, a: string, b: string) => key(a, b) in D(s).ally;
export const allies = (s: State, f: string) => FACTIONS.map(q => q.id).filter(q => q !== f && allied(s, f, q));
export const trading = (s: State, a: string, b: string) => key(a, b) in D(s).trade;
export const lordOf = (s: State, f: string): string | undefined => D(s).lord[f];
export const vassals = (s: State, f: string) => Object.keys(D(s).lord).filter(v => D(s).lord[v] === f);
export const bound = (s: State, a: string, b: string) => D(s).lord[a] === b || D(s).lord[b] === a;
/** Czy wojska f mogą przejść przez ziemie o. */
export const access = (s: State, f: string, o: string) => o === f || (!!o && (allied(s, f, o) || bound(s, f, o) || key(f, o) in D(s).pass));
let nbCache: { o: string; m: Map<string, Set<string>> } | null = null;
/** Sąsiedzi lądem oraz przez wąskie morze (do 350 km). */
export function neighbours(s: State, f: string): Set<string> {
  const o = s.owner.join(); if (nbCache?.o !== o) { const m = new Map(FACTIONS.map(q => [q.id, new Set<string>()])); P.forEach((p, i) => { const a = s.owner[i]; if (!a) return; for (const n of p.adj) if (s.owner[n] && s.owner[n] !== a) m.get(a)!.add(s.owner[n]); for (const [n, km] of p.sea) if (km < 350 && s.owner[n] && s.owner[n] !== a) m.get(a)!.add(s.owner[n]); }); nbCache = { o, m }; }
  return nbCache.m.get(f) ?? new Set();
}
export function remember(s: State, who: string, about: string, why: string, v: number) { if (!who || !about || who === about) return; const k = who + '>' + about, l = D(s).mem[k] ??= [], e = l.find(q => q[0] === why); if (e) e[1] = Math.max(-60, Math.min(50, e[1] + v)); else l.push([why, v]); }
const muslim = (f: string) => ['sun', 'shi'].includes(fac(f)!.faith);
/** Dlaczego a lubi albo nie lubi b. */
export function opinionWhy(s: State, a: string, b: string): [string, number][] {
  const w: [string, number][] = [], A = fac(a)!, B = fac(b)!, near = neighbours(s, a).has(b); w.push(A.faith === B.faith ? ['wspólna wiara', 10] : muslim(a) !== muslim(b) ? ['obca wiara', -18] : ['inny obrządek', -7]);
  if (near) w.push(['spory graniczne', -6]); const held = s.owner.filter((o, i) => o === b && P[i].owner === a).length; if (held) w.push(['trzyma nasze ziemie', -Math.min(50, held * 18)]);
  const want = s.owner.filter((o, i) => o === b && P[i].owner !== a && GOALS[a].has(i)).length; if (want) w.push(['mamy roszczenia', -Math.min(16, want * 5)]);
  if (allied(s, a, b)) w.push(['sojusz', 35]); if (trading(s, a, b)) w.push(['handel', 10]); if (D(s).lord[a] === b) w.push(['nasz senior', 5]); if (D(s).lord[b] === a) w.push(['nasz wasal', 25]); if (atWar(s, a, b)) w.push(['wojna', -50]);
  const ag = Math.round((D(s).aggr[b] ?? 0) * (near ? .7 : .35)); if (ag > 1) w.push(['podboje', -ag]); if (!atWar(s, a, b) && enemies(s, a).some(e => atWar(s, b, e))) w.push(['wspólny wróg', 20]);
  { const v = rule(s, b, 'dip') - 5; if (v) w.push([v > 0 ? 'zręczny władca' : 'szorstki władca', v]); } { const v = gain(s, b, 'fame'); if (v) w.push(['sława dworu', v]); } if (kin(s, a, b)) w.push(['więzy krwi', 14]); if (cursed(s, b) && !cursed(s, a) && isCat(a)) w.push(['klątwa', -15]);
  for (const [n, v] of D(s).mem[a + '>' + b] ?? []) if (Math.abs(v) >= 1) w.push([n, Math.round(v)]); return w;
}
export const opinion = (s: State, a: string, b: string) => Math.max(-100, Math.min(100, opinionWhy(s, a, b).reduce((t, q) => t + q[1], 0)));
/** Siła z zapasem: wojsko pod bronią i to, co państwo zdoła wystawić. */
export const strength = (s: State, f: string) => might(s, f) + grossIncome(s, f) * .35;
export const bloc = (s: State, f: string, not: string) => strength(s, f) + [...new Set([...allies(s, f), ...vassals(s, f), ...(D(s).lord[f] ? [D(s).lord[f]] : [])])].filter(q => q !== not && !allied(s, q, not)).reduce((t, q) => t + strength(s, q) * .5, 0);

// ---------- odpowiedzi: '' to zgoda, inaczej powód odmowy ----------
export function allyAns(s: State, to: string, from: string): string {
  if (atWar(s, to, from)) return 'trwa wojna'; if (D(s).lord[to] || D(s).lord[from]) return 'wasal nie prowadzi własnej polityki'; if (allied(s, to, from)) return 'sojusz już trwa'; if (allies(s, to).length >= 3) return 'ma już trzech sojuszników'; if (allies(s, from).length >= 3) return 'masz już trzech sojuszników'; if ((D(s).coal[from] ?? []).includes(to)) return 'należy do koalicji przeciw Tobie';
  if (muslim(to) !== muslim(from)) return 'nie zwiąże się z innowiercami'; const o = opinion(s, to, from), foe = [...neighbours(s, to)].some(n => n !== from && strength(s, n) > strength(s, to) * 1.2 && opinion(s, to, n) < 0); if (strength(s, from) < strength(s, to) * .2) return 'uważa Cię za zbyt słabego'; return o >= (foe ? 15 : 28) ? '' : `stosunki ${o}, a chce co najmniej ${foe ? 15 : 28}`;
}
export function tradeAns(s: State, to: string, from: string): string { if (atWar(s, to, from)) return 'trwa wojna'; if (trading(s, to, from)) return 'umowa już trwa'; const n = (f: string) => Object.keys(D(s).trade).filter(k => k.split('|').includes(f)).length, cap = (f: string) => f === 'ven' ? 8 : 4; if (n(to) >= cap(to)) return 'ma już dość umów'; if (n(from) >= cap(from)) return 'masz już dość umów'; if (!linked(s, to, from)) return 'brak drogi ani portów'; const o = opinion(s, to, from); return o >= -12 ? '' : `stosunki ${o}, a chce co najmniej −12`; }
export const wedNo = (s: State, to: string, from: string) => wedAns(s, to, from, opinion(s, to, from));
export function passAns(s: State, to: string, from: string): string { if (atWar(s, to, from)) return 'trwa wojna'; if (access(s, from, to)) return 'przejście jest już otwarte'; const o = opinion(s, to, from); return o >= 12 ? '' : `stosunki ${o}, a chce co najmniej 12`; }
export function vassalAns(s: State, to: string, from: string): string { if (D(s).lord[to]) return 'ma już seniora'; if (D(s).lord[from]) return 'sam jesteś wasalem'; const n = lands(s, to).length; if (n > 3) return 'ma więcej niż trzy prowincje'; if (vassals(s, to).length) return 'ma własnych wasali'; if (to === 'pap') return 'papież nie klęka przed nikim'; if (strength(s, from) < strength(s, to) * 4) return 'nie boi się Ciebie: chce czterokrotnej przewagi'; const o = opinion(s, to, from); return o >= 5 ? '' : `stosunki ${o}, a chce co najmniej 5`; }
export function annexCost(s: State, v: string, f: string) { return lands(s, v).length * (f === 'fra' ? 110 : 220); }
export function annexAns(s: State, v: string, f: string): string { if (D(s).lord[v] !== f) return 'to nie Twój wasal'; const y = s.year - (D(s).since[v] ?? s.year); if (y < 10) return `wasal dopiero od ${y} lat, trzeba 10`; const o = opinion(s, v, f); if (o < 30) return `stosunki ${o}, a trzeba 30`; return s.gold[f] < annexCost(s, v, f) ? 'za mało grzywien' : ''; }
const linked = (s: State, a: string, b: string) => neighbours(s, a).has(b) || (s.owner.some((o, i) => o === a && P[i].port) && s.owner.some((o, i) => o === b && P[i].port));
/** Wynik wojny z punktu widzenia f, od −100 do 100. */
export const warScore = (s: State, f: string, foe: string) => Math.max(-100, Math.min(100, Math.round((D(s).score[key(f, foe)] ?? 0) * (f < foe ? 1 : -1))));
export const addScore = (s: State, f: string, foe: string, v: number) => { if (foe && f && atWar(s, f, foe)) D(s).score[key(f, foe)] = Math.max(-100, Math.min(100, (D(s).score[key(f, foe)] ?? 0) + v * (f < foe ? 1 : -1))); };
export const TERMS: Record<Term, { name: string; hint: string }> = { white: { name: 'Pokój bez warunków', hint: 'Każdy trzyma to, co ma.' }, demand: { name: 'Żądaj trybutu', hint: 'Płaci czwartą część dochodu przez 5 lat.' }, pay: { name: 'Zapłać za pokój', hint: 'Płacisz czwartą część dochodu przez 5 lat.' }, vassal: { name: 'Żądaj hołdu', hint: 'Zostaje Twoim wasalem.' } };
export function peaceAns(s: State, to: string, from: string, term: Term): string {
  const y = s.year - (s.wars[key(to, from)] ?? s.year), sc = warScore(s, to, from), r = strength(s, from) / Math.max(1, strength(s, to)), busy = enemies(s, to).length - 1, sieging = s.armies.some(q => q.f === to && q.siege !== null && s.owner[q.at] === from);
  if (D(s).call[key(to, from)]) { const m = D(s).call[key(to, from)]; if (m in s.wars) return 'o pokoju decyduje sojusznik, który zaczął wojnę'; }
  const will = y * 7 - sc * .8 + Math.max(-40, Math.min(40, (r - 1) * 30)) + busy * 12 - (sieging ? 25 : 0) + (s.gold[to] < 0 ? 15 : 0), need = { white: 22, demand: 55, pay: 0, vassal: 85 }[term]; if (term === 'vassal' && (lands(s, to).length > 4 || D(s).lord[to] || D(s).lord[from] || to === 'pap')) return lands(s, to).length > 4 ? 'ma więcej niż cztery prowincje' : 'nie może złożyć hołdu';
  return will >= need ? '' : sieging && will + 25 >= need ? 'właśnie Cię oblega' : sc > 10 ? 'wygrywa tę wojnę' : y < 2 ? 'wojna dopiero się zaczęła' : r < .9 ? 'uważa się za silniejszego' : term === 'white' ? 'chce walczyć dalej' : 'to za wysoka cena';
}

// ---------- skutki ----------
export function makeAlly(s: State, a: string, b: string) { D(s).ally[key(a, b)] = s.year; say(s, `Sojusz: ${nm(a)} i ${nm(b)}.`); }
export function makeTrade(s: State, a: string, b: string) { D(s).trade[key(a, b)] = s.year; }
export function makePass(s: State, a: string, b: string) { D(s).pass[key(a, b)] = s.year; }
export function makeVassal(s: State, v: string, l: string) { const d = D(s); for (const k of [...Object.keys(d.ally), ...Object.keys(d.trade)]) if (k.split('|').includes(v) && k in d.ally) delete d.ally[k]; for (const w of vassals(s, v)) free(s, w); for (const e of enemies(s, v)) closeWar(s, v, e); d.lord[v] = l; d.since[v] = s.year; delete d.aim[v]; delete s.truce[key(v, l)]; for (const m in d.coal) d.coal[m] = d.coal[m].filter(q => q !== v); addAggr(s, l, 8); say(s, `${nm(v)} składa hołd. Senior: ${nm(l)}.`); }
export function free(s: State, v: string) { const l = D(s).lord[v]; delete D(s).lord[v]; delete D(s).since[v]; if (l) say(s, `${nm(v)} nie ma już seniora.`); }
export function breakPact(s: State, f: string, o: string, k: 'ally' | 'trade' | 'pass') { delete D(s)[k][key(f, o)]; if (k === 'ally') { remember(s, o, f, 'zerwany sojusz', -25); say(s, `${nm(f)} zrywa sojusz z: ${nm(o)}.`); } else remember(s, o, f, 'zerwana umowa', -6); }
export function annex(s: State, v: string, f: string) { if (annexAns(s, v, f)) return false; s.gold[f] -= annexCost(s, v, f); const g = s.armies.filter(a => a.f === v); for (const a of g) a.f = f; for (const i of lands(s, v)) { s.owner[i] = f; s.unrest[i] = 22; s.bq[i] = null; } s.rq = s.rq.filter(q => q.f !== v); s.ships[f] += s.ships[v]; s.ships[v] = 0; bury(s, v); addAggr(s, f, 6); say(s, `${nm(f)} wciela wasala: ${nm(v)}.`); return true; }
export function gift(s: State, f: string, to: string) { if (s.gold[f] < 100) return false; s.gold[f] -= 100; s.gold[to] += 100; deed(s, f, 'gift'); remember(s, to, f, 'podarunki', Math.max(4, 14 - grossIncome(s, to) / 60)); return true; }
export const addAggr = (s: State, f: string, v: number) => { D(s).aggr[f] = Math.min(100, (D(s).aggr[f] ?? 0) + v); };
/** Powód wojny. Pusty, gdy go nie ma. */
export function casus(s: State, a: string, b: string): string { if (a === 'mon' && s.year < 1290) return 'wola chana'; if (s.owner.some((o, i) => o === b && P[i].owner === a)) return 'odzyskanie ziem'; if ((D(s).coal[b] ?? []).includes(a)) return 'koalicja'; if (s.owner.some((o, i) => o === b && GOALS[a].has(i))) return 'roszczenie'; if (muslim(a) !== muslim(b)) return 'wiara'; if (cursed(s, b) && !cursed(s, a) && isCat(a)) return 'klątwa papieża'; return ''; }
export function warStop(s: State, a: string, b: string): string { const t = s.truce[key(a, b)]; if (t && t > s.year) return `rozejm do ${t} r.`; if (allied(s, a, b)) return 'macie sojusz'; if (D(s).lord[a]) return D(s).lord[a] === b ? '' : 'wasal nie wypowiada wojen'; if (D(s).lord[b] === a) return 'to Twój wasal'; return ''; }
function openWar(s: State, a: string, b: string, root: string) { if (a === b || atWar(s, a, b) || !alive(s, a) || !alive(s, b)) return; const d = D(s), k = key(a, b); s.wars[k] = s.year; d.score[k] = 0; if (root && root !== k) d.call[k] = root; for (const t of ['ally', 'trade', 'pass'] as const) delete d[t][k]; delete s.truce[k]; }
/** Wypowiedzenie wojny. Sojusznicy obrońcy i wasale obu stron dołączają. */
export function startWar(s: State, a: string, b: string): boolean {
  if (a === b || !a || !b || !alive(s, a) || !alive(s, b) || atWar(s, a, b) || warStop(s, a, b)) return false; const c = casus(s, a, b), d = D(s), root = key(a, b), rebel = d.lord[a] === b; if (rebel) free(s, a); const lord = d.lord[b];
  onWar(s, a, b, c); openWar(s, a, b, ''); if (b === 'pap' && !muslim(a)) for (const q of FACTIONS) if (q.faith === 'cat' && q.id !== a) remember(s, q.id, a, 'napaść na papieża', -25); addAggr(s, a, c || rebel ? 3 : 12); remember(s, b, a, 'napaść', -20); if (!c && !rebel) deed(s, a, 'baseless'); if (!c && !rebel) for (const n of neighbours(s, a)) remember(s, n, a, 'wojna bez powodu', -10); say(s, `Wojna! ${nm(a)} uderza na: ${nm(b)}${c ? ` (${c})` : rebel ? ' (bunt wasala)' : ' (bez powodu)'}.`);
  for (const v of vassals(s, a)) if (v !== b) openWar(s, v, b, root); for (const v of vassals(s, b)) openWar(s, v, a, root); if (lord && lord !== a && !allied(s, lord, a)) openWar(s, lord, a, root);
  for (const q of allies(s, b)) if (q !== a) callAlly(s, q, b, a, root); return true;
}
function callAlly(s: State, q: string, friend: string, foe: string, root: string) {
  if (allied(s, q, foe) || bound(s, q, foe) || atWar(s, q, foe)) return; if (q === s.player) { D(s).offers.push({ f: friend, k: 'call', foe }); return; }
  const t = s.truce[key(q, foe)], ok = opinion(s, q, friend) > 10 && !(t && t > s.year) && enemies(s, q).length < 2 && strength(s, foe) < (strength(s, q) + strength(s, friend)) * 2.2; if (ok) { openWar(s, q, foe, root); say(s, `${nm(q)} staje u boku sojusznika: ${nm(friend)}.`); } else { delete D(s).ally[key(q, friend)]; remember(s, friend, q, 'nie dotrzymał sojuszu', -25); say(s, `${nm(q)} porzuca sojusznika: ${nm(friend)}.`); }
}
/** Gracz odpowiada na wezwanie sojusznika. */
export function answerCall(s: State, friend: string, foe: string, yes: boolean) { if (yes && alive(s, foe) && atWar(s, friend, foe)) openWar(s, s.player, foe, key(friend, foe)); if (!yes) { delete D(s).ally[key(s.player, friend)]; remember(s, friend, s.player, 'nie dotrzymał sojuszu', -30); for (const n of neighbours(s, s.player)) remember(s, n, s.player, 'zawodny sojusznik', -6); } }
/** Prośba do sojusznika o udział w trwającej wojnie. */
export function helpAns(s: State, q: string, from: string, foe: string): string { if (atWar(s, q, foe)) return 'już walczy'; if (allied(s, q, foe) || bound(s, q, foe)) return 'ma z nim umowę'; const t = s.truce[key(q, foe)]; if (t && t > s.year) return 'ma z nim rozejm'; if (enemies(s, q).length) return 'prowadzi inną wojnę'; if (opinion(s, q, from) < 35) return 'za słabe stosunki'; return strength(s, foe) > (strength(s, q) + strength(s, from)) * 1.4 ? 'boi się przeciwnika' : ''; }
export function askHelp(s: State, q: string, from: string, foe: string) { if (!allied(s, q, from) || helpAns(s, q, from, foe)) return false; openWar(s, q, foe, key(from, foe)); remember(s, q, from, 'wezwany na wojnę', -10); say(s, `${nm(q)} dołącza do wojny. Wróg: ${nm(foe)}.`); return true; }
function closeWar(s: State, a: string, b: string) { const k = key(a, b); if (!(k in s.wars)) return; delete s.wars[k]; delete D(s).score[k]; delete D(s).call[k]; s.truce[k] = s.year + 6; for (const q of [...s.armies]) if ((q.f === a && s.owner[q.at] === b && !access(s, a, b)) || (q.f === b && s.owner[q.at] === a && !access(s, b, a))) sendHome(s, q); for (const m in D(s).call) if (D(s).call[m] === k) { const [x, y] = m.split('|'); closeWar(s, x, y); } }
/** Pokój na warunkach: term z punktu widzenia from. */
export function settlePeace(s: State, from: string, to: string, term: Term) { const inc = (f: string) => Math.max(5, Math.round(grossIncome(s, f) * .25)); closeWar(s, from, to); if (term === 'white') { deed(s, from, 'white'); deed(s, to, 'white'); } if (term === 'pay') deed(s, from, 'payoff'); if (term === 'demand') deed(s, to, 'payoff'); if (term === 'demand') D(s).trib.push({ from: to, to: from, g: inc(to), until: s.year + 5 }); if (term === 'pay') D(s).trib.push({ from, to, g: inc(from), until: s.year + 5 }); if (term === 'vassal') makeVassal(s, to, from); else say(s, `Pokój: ${nm(from)} i ${nm(to)}${term === 'white' ? '' : `. Trybut płaci ${nm(term === 'demand' ? to : from)}`}.`); }
/** Sprzątanie po państwie, które straciło ostatnią ziemię. */
export function bury(s: State, f: string) { const d = D(s); for (const e of enemies(s, f)) { const k = key(f, e); delete s.wars[k]; delete d.score[k]; delete d.call[k]; } for (const m in d.call) if (!(d.call[m] in s.wars)) delete d.call[m]; for (const t of ['ally', 'trade', 'pass'] as const) for (const k in d[t]) if (k.split('|').includes(f)) delete d[t][k]; for (const v of vassals(s, f)) free(s, v); delete d.lord[f]; delete d.since[f]; delete d.coal[f]; for (const t in d.coal) d.coal[t] = d.coal[t].filter(q => q !== f); d.trib = d.trib.filter(t => t.from !== f && t.to !== f); d.offers = d.offers.filter(o => o.f !== f && o.foe !== f); delete d.aim[f]; d.aggr[f] = 0; delete s.rel.exc[f]; if (f === 'hre') s.rel.anti = 0; }
/** Po zdobyciu prowincji: strach sąsiadów i wynik wojny. */
export function onCapture(s: State, i: number, old: string, f: string, capital: boolean) { const mine = P[i].owner === f; addAggr(s, f, mine ? 0 : (old ? 7 : 4) * (GOALS[f].has(i) ? .6 : 1)); if (old) { addScore(s, f, old, capital ? 40 : 20); remember(s, old, f, 'utracone ziemie', -12); } }
export const tribute = (s: State, f: string) => D(s).trib.reduce((t, q) => t + (q.to === f ? q.g : q.from === f ? -q.g : 0), 0);
export const vassalFlow = (s: State, f: string) => vassals(s, f).reduce((t, v) => t + Math.round(grossIncome(s, v) * .15), 0) - (D(s).lord[f] ? Math.round(grossIncome(s, f) * .15) : 0);
export const tradeFlow = (s: State, f: string) => Object.keys(D(s).trade).reduce((t, k) => { const [a, b] = k.split('|'); return a === f || b === f ? t + Math.round((4 + Math.min(grossIncome(s, a), grossIncome(s, b)) * .05) * (blocked(s, a) || blocked(s, b) ? .5 : 1)) : t; }, 0);
/** Zdejmuje przeterminowane umowy i studzi emocje. */
export function age(s: State) { const d = D(s); d.trib = d.trib.filter(t => t.until > s.year && alive(s, t.from) && alive(s, t.to)); for (const f in d.aggr) d.aggr[f] = Math.max(0, d.aggr[f] * .95 - 1); for (const k in d.mem) { d.mem[k] = d.mem[k].map(q => [q[0], q[1] * .93] as [string, number]).filter(q => Math.abs(q[1]) >= 1); if (!d.mem[k].length) delete d.mem[k]; } for (const k in s.truce) if (s.truce[k] <= s.year) delete s.truce[k]; for (const k in s.wars) { d.score[k] = (d.score[k] ?? 0) * .97; const [a, b] = k.split('|'); for (const [x, y] of [[a, b], [b, a]]) for (const q of s.armies) if (q.f === x && q.siege !== null && s.owner[q.at] === y) addScore(s, x, y, 3); } }
