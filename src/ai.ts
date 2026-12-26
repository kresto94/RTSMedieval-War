// Mózg państw: cele, wojsko, umowy, koalicje. Gra według tych samych reguł co gracz.
import { bt, canTac, men, TAC, TACS, UNITS, type Tac, type UT } from './battle.ts';
import { holder } from './fief.ts';
import { studyMind } from './tech.ts';
import * as X from './diplo.ts';
import { eliteOf } from './elite.ts';
import { nerve, unite } from './people.ts';
import { FACTIONS } from './factions.ts';
import { giftHouse, loyalty, rebels } from './nobles.ts';
import { assault, atWar, besieger, budget, buildBlock, buildCost, buyShip, chance, culture, dist, enemies, fac, foesAt, isCapital, lands, march, might, scouting, PATTERN, power, reach, recruit, recruitBlock, roll, SEA_RANGE, shipMax, siegeRate, split, startBuild, startUp, upCost, supply, type Army, type BId, type State } from './game.ts';
import { drive } from './late.ts';
import { seaMind, siegeMind } from './siege.ts';
import { STEPS } from './events.ts';
import { P } from './world.ts';
/** Śmiałość wobec gracza zależnie od poziomu: łatwy, zwykły, trudny, legenda. */
const NERVE = [.65, .9, 1.15, 1.3];
/** Na wyższych poziomach rywale czekają, aż ktoś inny zwiąże gracza wojną. */
const bold = (s: State, o: string) => o === s.player ? NERVE[s.dip.hard] * (enemies(s, o).length ? [.75, 1, 1.15, 1.3][s.dip.hard] : 1) : 1;

/** Jak państwo planuje na każdym poziomie: chęć do wojny, tempo jej wypowiedzenia, wydatek na wojsko, waga zajętego wroga. */
const MIND = [{ want: .18, go: .3, spend: .72, prey: 0, calm: 1.3, sure: .82 }, { want: .28, go: .42, spend: 1, prey: 0, calm: 1, sure: .74 }, { want: .42, go: .6, spend: 1.08, prey: .25, calm: .8, sure: .68 }, { want: .55, go: .75, spend: 1.14, prey: .4, calm: .65, sure: .6 }];
/** Bystry sąsiad uderza, gdy wróg ma już inną wojnę, bunt albo pusty skarb. */
const weak = (s: State, f: string, o: string) => 1 + MIND[X.witOf(s, f)].prey * ((enemies(s, o).some(e => e !== f) ? 1 : 0) + (s.nob.war[o] ? 1 : 0) + (s.gold[o] < 0 ? .5 : 0));

/** Ziemie, od których zależy cel dziejowy. */
let stepMap: Record<string, Set<string>> | null = null;
/** Ziemie z celu dziejowego. Liczone przy pierwszym użyciu, bo events.ts i ai.ts ładują się w pętli. */
const stepOf = (f: string) => (stepMap ??= Object.fromEntries(FACTIONS.map(q => [q.id, new Set((STEPS[q.id] ?? []).flatMap(w => w[0].split(' albo ')))])))[f];
// ---------- wybór celu ----------
export function wish(s: State, f: string, i: number) { const o = s.owner[i], inc = s.pop[i] * (.05 + .015 * P[i].fert); return 8 + inc * .7 + (P[i].owner === f ? 34 : X.GOALS[f].has(i) ? stepOf(f).has(P[i].name) ? 44 : 30 : 0) + (s.nob.reb[i] === f ? 45 : 0) - s.fort[i] * 5 - (P[i].faith !== fac(f)!.faith ? 5 : 0) + P[i].adj.filter(n => s.owner[n] === f).length * 4 - (o ? 4 : 0); }
function nearSea(s: State, f: string, i: number) { return P[i].port && P[i].sea.some(([n, km]) => km <= Math.min(700, SEA_RANGE) && s.owner[n] === f); }
function chooseAim(s: State, f: string, r: () => number) {
  if (f === 'pap' && lands(s, f).length >= 3 && !enemies(s, f).length) return -1; // papież broni ziem, nie buduje imperium
  const l = lands(s, f), foes = enemies(s, f), my = X.strength(s, f), cand = new Set<number>(), fleet = shipMax(s, f) >= 3; for (const i of l) { for (const n of P[i].adj) if (s.owner[n] !== f) cand.add(n); if (fleet && P[i].port) for (const [n, km] of P[i].sea) if (km <= 700 && s.owner[n] !== f) cand.add(n); }
  const civil = s.nob.war[f] && !foes.length ? new Set(rebels(s, f)) : null; let best = -1, top = [16, 12, 6, 2][X.witOf(s, f)]; for (const i of cand) { if (civil && !civil.has(i)) continue;
    const o = holder(s, i); if (o && X.access(s, f, o)) continue; if (foes.length && !foes.includes(o) && o) continue; let w = wish(s, f, i) + r() * 10 - (P[i].adj.some(n => s.owner[n] === f) ? 0 : 8);
    if (o && !foes.includes(o)) { if (X.warStop(s, f, o)) continue; const c = X.casus(s, f, o), op = X.opinion(s, f, o), k = my / X.bloc(s, o, f) * nerve(s, f, c, fac(o)!.faith === fac(f)!.faith) * bold(s, o) * weak(s, f, o) * drive(s, f); if (o === 'pap' && fac(f)!.faith === 'cat' && r() < .95) continue; if (op > 30 || k < (c ? 1.05 : 1.45) * [1.15, 1, .92, .85][X.witOf(s, f)]) continue; w += Math.min(14, (k - 1) * 12) - op * .15 - (c ? 0 : 12) - s.dip.aggr[f] * .5; }
    if (!o) { if (my < s.gar[i] / 250 * 9 + s.fort[i] * 10) continue; w -= s.dip.aggr[f] * .25; } if (l.length >= 12) w -= (l.length - 11) * [4, 4, 3, 2.5][X.witOf(s, f)]; if (besieger(s, i)) w -= 20; if (w > top) { top = w; best = i; }
  } return best;
}

// ---------- gospodarka ----------
function economy(s: State, f: string, r: () => number) {
  const wit = X.witOf(s, f), l = lands(s, f), foes = enemies(s, f), aim = s.dip.aim[f], b = budget(s, f), base = b.net + b.army, calm = !foes.length, riot = l.filter(i => s.unrest[i] > 28); if (f !== s.player) s.tax[f] = riot.length > l.length / 3 ? 0 : s.gold[f] < 100 && riot.length === 0 ? 2 : 1;
  for (let n = wit > 1 ? Math.min(wit + 1, 1 + Math.floor(s.gold[f] / 500)) : 1; n > 0; n--) if ((calm || wit > 1 && s.gold[f] > 600) && s.gold[f] > (aim ? 550 : 380) * MIND[wit].calm && r() < (wit < 1 ? .6 : 1) * Math.min(.9, .35 + s.gold[f] / 3500)) { const rich = (q: number) => s.pop[q] * P[q].fert * (1 - (s.bld[q].folw ?? 0) * .3), i = riot.length && r() < .6 ? riot[Math.floor(r() * riot.length)] : wit > 1 && r() < .6 ? [...l].filter(q => !s.bq[q]).sort((x, y) => rich(y) - rich(x))[Math.floor(r() * Math.min(3, l.length))] ?? l[0] : l[Math.floor(r() * l.length)], o: BId[] = s.unrest[i] > 28 ? ['swia'] : l.length > 9 ? ['kanc', 'folw', 'targ', 'uni', 'kop', 'swia', 'mury'] : isCapital(s, i) ? ['folw', 'uni', 'targ', 'kosz', 'mach', 'mury', 'port', 'staj', 'luk'] : ['folw', 'targ', 'kop', 'port', 'uni', 'swia', 'kosz', 'mury', 'staj'], c = o.filter(q => !buildBlock(s, i, q) && buildCost(s, i, q) < s.gold[f] - 220 * MIND[wit].calm && !(q === 'mury' && s.fort[i] > 2)); if (c.length) startBuild(s, i, c[Math.floor(r() * Math.min(wit > 1 ? 2 : 4, c.length))]); }
  if (s.gold[f] > 1500 && calm && r() < .5) { const i = l.find(q => isCapital(s, q)); if (i !== undefined && !buildBlock(s, i, 'dzielo')) startBuild(s, i, 'dzielo'); }
  if (s.gold[f] > 1700) for (const h of s.nob.h) if (h.f === f && s.gold[f] > 1500 && loyalty(s, h) < 62) giftHouse(s, h);
  if (calm && !s.work[f] && (s.up[f] ?? []).length < 3 && s.gold[f] > upCost(s, f) + (wit > 1 ? 120 : 260) && r() < (wit > 1 ? .6 : .25)) { const c = [0, 1, 2].filter(i => !s.up[f].includes(i)); startUp(s, f, c[Math.floor(r() * c.length)]); }
  if (aim && s.owner[aim.p] !== f && !P[aim.p].adj.some(n => X.access(s, f, s.owner[n]))) { const need = Math.ceil(Math.max(6, s.armies.filter(a => a.f === f).reduce((t, a) => Math.max(t, a.units.length), 0)) / 2); for (let k = 0; k < 3 && s.ships[f] < need && s.gold[f] > 150; k++) buyShip(s, f); }
  const cap = l.find(i => isCapital(s, i)) ?? [...l].sort((x, y) => s.fort[y] - s.fort[x])[0], pat = PATTERN[culture(f)], limit = base * (foes.length ? .95 : aim || s.gold[f] > 2500 ? .8 : .55) * MIND[wit].spend + (s.gold[f] > 300 && (foes.length || aim || s.gold[f] > 2500) ? s.gold[f] / (s.gold[f] > 2500 ? 7 : [14, 14, 10, 7][wit]) : 0); let up = b.army; const eng = s.armies.filter(a => a.f === f).reduce((t, a) => t + a.units.filter(u => bt(u.t) === 'siege').length, 0);
  for (let k = 0; k < (foes.length ? 7 : Math.max(aim ? 4 : 1, Math.min(8, Math.floor(s.gold[f] / 700)))); k++) { const t: UT = eng < 2 && aim && k === 0 && s.fort[aim.p] > 1 ? 'siege' : wit < 1 && r() < .35 ? 'levy'  : r() < .3 ? eliteOf(f) : pat[Math.floor(r() * pat.length)], spot = [cap, ...l].find(i => !recruitBlock(s, i, t) && !foesAt(s, f, i).length); if (spot === undefined || up + UNITS[t].up > limit || s.gold[f] < (foes.length ? 50 : aim ? 110 : 200)) continue; recruit(s, spot, t); up += UNITS[t].up; }
}

// ---------- wojsko ----------
/** Dobór taktyki. Rozpoznany wróg dostaje kontrę, nierozpoznanego przelicza tylko dobry wódz. */
function plan(s: State, a: Army, foe: Army | null, at: number, wit: number, r: () => number) {
  if (wit < 1 || wit === 1 && r() > .4) return; const ok = TAC.filter(t => canTac(a.units, t)); if (ok.length < 2) return; const seen: Tac | null = foe ? scouting(a, foe) === 2 ? foe.tac : null : 'mur';
  if (seen) { a.tac = ok.find(t => TACS[t].beats === seen) ?? ok.find(t => TACS[seen].beats !== t) ?? a.tac; return; } if (wit < 2) return; const was = a.tac; let best = was, top = -1; for (const t of ok) { a.tac = t; const c = chance(s, a, foe, at, false, wit > 2 ? 40 : 12); if (c > top) { top = c; best = t; } } a.tac = best;
}
/** Marsz z przygotowaniem. Bystry komputer nie rzuca się na silniejszego. */
function strike(s: State, a: Army, i: number, r: () => number) { const w = X.witOf(s, a.f), g = reach(s, a).get(i), foe = g?.kind === 'fight' ? foesAt(s, a.f, i).sort((x, y) => power(y.units) - power(x.units))[0] : null; if (foe) { plan(s, a, foe, i, w, r); if (w > 1 && chance(s, a, foe, i, g!.sea !== undefined, 24) < .28) return false; } march(s, a, i); return true; }
export function route(s: State, a: Army, to: number) { const D = new Map([[to, 0]]), q = [to]; for (let k = 0; k < q.length; k++) for (const n of P[q[k]].adj) if (!D.has(n) && (X.access(s, a.f, s.owner[n]) || n === a.at)) { D.set(n, D.get(q[k])! + 1); q.push(n); } return D; }
function stepTo(s: State, a: Army, to: number) { const D = route(s, a, to); if (!D.has(a.at)) return false; const g = [...reach(s, a)].filter(([i, x]) => x.kind === 'move' && x.sea === undefined && D.has(i)).sort((x, y) => D.get(x[0])! - D.get(y[0])!)[0]; if (g && D.get(g[0])! < D.get(a.at)!) { march(s, a, g[0]); return true; } return false; }
/** Idzie do celu lądem, a gdy się nie da, przez najbliższy port. */
function goFor(s: State, a: Army, to: number) {
  const g = reach(s, a).get(to); if (g && g.kind !== 'war') return strike(s, a, to, roll(s)); if (P[to].adj.some(n => X.access(s, a.f, s.owner[n])) && stepTo(s, a, to)) return true; if (route(s, a, to).has(a.at) || !P[to].port) return false;
  const ports = P[to].sea.filter(([n, km]) => km <= SEA_RANGE && s.owner[n] === a.f).map(q => q[0]); if (ports.includes(a.at)) return true; const D = ports.map(p => [p, route(s, a, p).get(a.at) ?? 99] as const).sort((x, y) => x[1] - y[1])[0]; return !!D && D[1] < 99 && stepTo(s, a, D[0]);
}
function army(s: State, f: string) {
  const foes = enemies(s, f), l = lands(s, f), cap = l.find(i => isCapital(s, i)) ?? [...l].sort((x, y) => s.fort[y] - s.fort[x])[0], aim = s.dip.aim[f]?.p;
  const wit = X.witOf(s, f), r = roll(s); for (const a of s.armies.filter(q => q.f === f).sort((x, y) => y.units.length - x.units.length)) {
    if (!s.armies.includes(a) || wit < 1 && a.siege === null && r() < .2) continue; const p = power(a.units), local = (i: number) => power(foesAt(s, f, i).flatMap(q => q.units));
    const danger = Math.max(0, ...P[a.at].adj.map(local)); if (danger > p * 1.5 && s.owner[a.at] !== f && a.siege !== null) { if (stepTo(s, a, cap)) continue; }
    if (a.siege !== null) { siegeMind(s, a, siegeRate(s, a), roll(s)); if (!s.armies.includes(a) || a.siege === null) continue; if (a.siege && wit > 1) plan(s, a, null, a.at, wit, r); if (a.siege && siegeRate(s, a) < .95 && chance(s, a, null, a.at, false, 60) > MIND[wit].sure) assault(s, a); continue; }
    const threat = s.armies.filter(q => (q.f || q.reb === f) && q.f !== f && atWar(s, f, q.f) && (s.owner[q.at] === f || X.vassals(s, f).includes(s.owner[q.at]))).sort((x, y) => dist(x.at, a.at) - dist(y.at, a.at))[0];
    if (threat && dist(threat.at, a.at) < 1400) { if (p > local(threat.at) * 1.1) { goFor(s, a, threat.at); continue; } if (a.at !== cap && s.owner[a.at] === f) { stepTo(s, a, cap); continue; } if (a.at === cap) continue; }
    if (a.units.length > 14 && a.mp > 0 && men(a.units) > supply(s, a.at, f) * .95 && s.armies.filter(q => q.f === f).length < 5) split(s, a);
    const small = p < might(s, f) * (.28) && a.units.length < 12, mate = s.armies.filter(q => q !== a && q.f === f && q.siege === null).sort((x, y) => y.units.length - x.units.length)[0]; if (small && mate && mate.at !== a.at && dist(mate.at, a.at) < 1600 && stepTo(s, a, mate.at)) continue;
    const ok = (i: number) => men(a.units) > s.gar[i] * (s.fort[i] > 1 ? 1.25 : 1.1) && local(i) * (wit < 1 ? .95 : wit > 1 ? 1.05 : 1.15) < p;
    if (foes.length) { const g = [...reach(s, a)].filter(([i, q]) => (q.kind === 'siege' && foes.includes(holder(s, i)) || q.kind === 'fight') && ok(i)).sort((x, y) => wish(s, f, y[0]) - wish(s, f, x[0]))[0]; if (g && strike(s, a, g[0], r)) continue; }
    if (aim !== undefined && s.owner[aim] !== f && atWar(s, f, holder(s, aim)) && ok(aim)) { if (goFor(s, a, aim)) continue; }
    else if (aim !== undefined && holder(s, aim) && !atWar(s, f, holder(s, aim))) { const edge = P[aim].adj.filter(n => s.owner[n] === f).sort((x, y) => dist(x, a.at) - dist(y, a.at))[0]; if (edge !== undefined && a.at !== edge) { stepTo(s, a, edge); continue; } }
    const back = foes.flatMap(e => lands(s, e)).filter(ok).sort((x, y) => dist(x, a.at) - dist(y, a.at))[0]; if (back !== undefined && goFor(s, a, back)) continue; if (s.owner[a.at] !== f || (aim === undefined && !foes.length && a.at !== cap)) stepTo(s, a, cap);
  }
}
/** Jeden rok państwa sterowanego przez komputer. */
export function aiTurn(s: State, f: string) {
  const r = roll(s), d = s.dip, foes = enemies(s, f), a = d.aim[f];
  if (a && (s.owner[a.p] === f || s.year - a.y > (foes.length ? 9 : X.witOf(s, f) > 1 ? 3 : 6) || X.access(s, f, holder(s, a.p)))) delete d.aim[f]; if (!d.aim[f] && (foes.length || r() < MIND[X.witOf(s, f)].want * drive(s, f) + (a ? .3 : 0)) && !(d.lord[f] && !foes.length)) { const i = chooseAim(s, f, r); if (i >= 0) d.aim[f] = { p: i, y: s.year }; }
  const g = d.aim[f]; if (g && !foes.length && s.year > g.y) { const o = holder(s, g.p); if (o && !atWar(s, f, o)) { const k = X.strength(s, f) / X.bloc(s, o, f) * bold(s, o) * weak(s, f, o) * drive(s, f); if (X.warStop(s, f, o) || k < (X.casus(s, f, o) ? 1 : 1.4) * [1.15, 1, .92, .85][X.witOf(s, f)]) delete d.aim[f]; else if (r() < MIND[X.witOf(s, f)].go && s.gold[f] > 60) { X.startWar(s, f, o); if (atWar(s, f, o)) for (const q of X.allies(s, f)) if (q !== s.player) X.askHelp(s, q, f, o); } } }
  studyMind(s, f, r, X.witOf(s, f)); economy(s, f, r); seaMind(s, f, r); army(s, f);
}

// ---------- umowy między państwami ----------
export function diplomacy(s: State) {
  const d = s.dip, r = roll(s), A = FACTIONS.map(f => f.id).filter(f => lands(s, f).length), me = s.player, offer = (o: X.Offer) => { if (d.offers.length < 4 && !d.offers.some(q => q.f === o.f && q.k === o.k)) d.offers.push(o); };
  for (const k of Object.keys(s.wars)) { // pokój
    if (!(k in s.wars)) continue; const [a, b] = k.split('|');
    // Osaczone małe państwo woli hołd niż zagładę.
    for (const [x, z] of [[a, b], [b, a]]) if (k in s.wars && x !== me && z !== me && z !== 'pap' && !d.lord[z] && !d.lord[x] && lands(s, z).length <= 2 && X.vassals(s, x).length < 3 && s.armies.some(q => q.f === x && q.siege !== null && s.owner[q.at] === z) && r() < .6) X.settlePeace(s, x, z, 'vassal'); if (!(k in s.wars)) continue; if (d.call[k] && d.call[k] in s.wars) continue; const y = s.year - s.wars[k];
    for (const [x, z] of X.warScore(s, a, b) >= 0 ? [[a, b], [b, a]] : [[b, a], [a, b]]) { if (x === me) continue; if (!X.peaceAns(s, x, z, 'white')) { const t = (['vassal', 'demand', 'white'] as X.Term[]).find(t => !(t === 'vassal' && X.warScore(s, x, z) < 45) && (z === me ? t === 'white' || (t === 'demand' ? X.warScore(s, x, z) > 25 : X.warScore(s, x, z) > 70 && lands(s, z).length < 4) : !X.peaceAns(s, z, x, t))); if (z === me) { if (r() < .6 && t) offer({ f: x, k: 'peace', term: t }); } else if (t && r() < .7) X.settlePeace(s, x, z, t); else if (!X.peaceAns(s, z, x, 'pay') && X.warScore(s, x, z) < -30 && r() < .6) X.settlePeace(s, x, z, 'pay'); } if (!(k in s.wars)) break; }
    if (k in s.wars && y > 14 && a !== me && b !== me) X.settlePeace(s, a, b, 'white');
  }
  for (const f of A) { if (f === me || !lands(s, f).length) continue;
    if (d.lord[f]) { const l = d.lord[f]; if (X.strength(s, f) > X.strength(s, l) * .7 && X.opinion(s, f, l) < 0 && r() < .3) X.startWar(s, f, l); continue; }
    for (const v of X.vassals(s, f)) if (v !== me && !X.annexAns(s, v, f) && r() < .25) X.annex(s, v, f);
    if (r() < .16 && X.allies(s, f).length < 2) { const aim = d.aim[f], ow = aim && s.owner[aim.p], c = A.filter(q => q !== f && q !== ow && !X.allyAns(s, q, f) && !X.allyAns(s, f, q)).sort((x, y) => X.opinion(s, f, y) - X.opinion(s, f, x) + (dist(cap(s, f), cap(s, x)) - dist(cap(s, f), cap(s, y))) / 90)[0]; if (c) { if (c === me) offer({ f, k: 'ally' }); else X.makeAlly(s, f, c); } }
    if (r() < .14) { const c = A.filter(q => q !== f && !X.tradeAns(s, q, f) && !X.tradeAns(s, f, q)); if (c.length) { const q = c[Math.floor(r() * c.length)]; if (q === me) offer({ f, k: 'trade' }); else X.makeTrade(s, f, q); } }
    if (r() < .07) { const c = A.filter(q => q !== f && !X.wedNo(s, q, f) && X.opinion(s, f, q) >= 0 && dist(cap(s, f), cap(s, q)) < 3200); if (c.length) { const q = c[Math.floor(r() * c.length)]; if (q === me) offer({ f, k: 'wed' }); else unite(s, f, q); } }
    if (r() < .08) { const c = [...X.neighbours(s, f)].find(q => q !== me && !atWar(s, f, q) && !X.vassalAns(s, q, f)); if (c) X.makeVassal(s, c, f); }
    for (const q of X.allies(s, f)) if (X.opinion(s, f, q) < -5 && r() < .3) X.breakPact(s, f, q, 'ally');
  }
  // koalicje przeciw zbyt potężnym
  const tot = A.reduce((t, f) => t + X.strength(s, f), 0); for (const t of A) { const n = lands(s, t).length, fear = d.aggr[t] + Math.max(0, n - 12) * 6 + Math.max(0, X.strength(s, t) / tot - .14) * 300, on = d.coal[t];
    if (!on && fear > 48) { const m = A.filter(q => q !== t && q !== me && !d.lord[q] && !X.access(s, q, t) && X.opinion(s, q, t) < 0 && (X.neighbours(s, q).has(t) || [...X.neighbours(s, t)].some(z => X.neighbours(s, q).has(z)))); if (m.length >= 2) { d.coal[t] = m; X.say(s, `Koalicja przeciw: ${fac(t)!.name}. Należą: ${m.map(q => fac(q)!.name).join(', ')}.`); if (me && me !== t && X.neighbours(s, me).has(t) && !X.access(s, me, t)) offer({ f: m[0], k: 'coal', foe: t }); } }
    else if (on) { d.coal[t] = on.filter(q => lands(s, q).length && !d.lord[q] && !X.allied(s, q, t)); if (fear < 30 || d.coal[t].length < 2) { delete d.coal[t]; continue; } const free = d.coal[t].filter(q => q !== me && !X.warStop(s, q, t) && enemies(s, q).filter(e => e !== t).length < 1), sum = d.coal[t].reduce((q, f) => q + X.strength(s, f), 0); if (free.length && sum > X.bloc(s, t, '') * 1.15 && r() < .4) { X.say(s, `Koalicja rusza na: ${fac(t)!.name}.`); for (const q of free) if (!atWar(s, q, t)) X.startWar(s, q, t); } }
  }
}
const cap = (s: State, f: string) => { const i = P.findIndex(p => p.name === fac(f)!.capital); return s.owner[i] === f ? i : lands(s, f)[0] ?? i; };
