import assert from 'node:assert/strict'; import test from 'node:test';
import * as G from '../src/game.ts'; import * as L from '../src/late.ts'; import * as Z from '../src/siege.ts'; import * as N from '../src/nobles.ts'; import * as F from '../src/fief.ts'; import * as C from '../src/people.ts'; import { P } from '../src/world.ts'; import { rng } from '../src/rng.ts';
const at = (n: string) => P.findIndex(p => p.name === n), S = (p = 'pol', seed = 3) => G.newGame(p, 330, seed);
test('późne państwa nie mają ziemi na starcie, a mają herb, skarb i miejsce w rankingu', () => { const s = S(); assert.deepEqual(L.LATE.sort(), ['mon', 'zak']); for (const f of L.LATE) { assert.equal(G.lands(s, f).length, 0); assert.equal(typeof s.gold[f], 'number'); } });
test('Zakon osiada nad Bałtykiem, także na cudzej ziemi, ale nie odbiera jej graczowi', () => {
  const s = S(); s.year = 1230; assert.ok(L.order(s)); assert.ok(G.lands(s, 'zak').length >= 1); assert.ok(s.armies.some(a => a.f === 'zak')); assert.equal(L.order(s), false, 'drugi raz nie powstaje'); assert.ok(C.king(G.endTurn(s), 'zak'), 'po roku ma wielkiego mistrza');
  const t = S(); t.year = 1230; for (const n of ['Truso', 'Inflanty', 'Estonia']) t.owner[at(n)] = 'pol'; L.order(t); assert.equal(G.lands(t, 'zak').length, 0, 'gracz zachowuje ziemię');
});
test('Złota Orda przychodzi z wojskiem i dosyła posiłki', () => { const s = S(); s.year = 1237; L.khan(s); const n = () => s.armies.filter(a => a.f === 'mon').reduce((t, a) => t + a.units.length, 0); assert.ok(n() >= 20, String(n())); s.armies = s.armies.filter(a => a.f !== 'mon'); L.lateYear(s); assert.ok(n() > 0); });
test('pory roku: ten sam rok ma różną pogodę, a wynik jest stały', () => { const s = S(); let diff = 0; P.forEach((_, i) => { const w = ([0, 1, 2] as const).map(q => Z.weather(s, i, q)); assert.deepEqual(w, ([0, 1, 2] as const).map(q => Z.weather(s, i, q))); if (new Set(w).size > 1) diff++; }); assert.ok(diff > P.length * .3, String(diff)); });
test('flota blokuje kilku wrogów i zdejmuje blokady osobno', () => { const s = S('ven'); s.block = { ven: 'byz,sic' }; assert.deepEqual(Z.targets(s, 'ven'), ['byz', 'sic']); assert.ok(Z.blocked(s, 'byz') && Z.blocked(s, 'sic') && !Z.blocked(s, 'pol')); Z.unblock(s, 'ven', 'byz'); assert.deepEqual(Z.targets(s, 'ven'), ['sic']); Z.unblock(s, 'ven', 'sic'); assert.deepEqual(Z.targets(s, 'ven'), []); });
test('wielkie dzieło stoi w stolicy, poza limitem miejsc, i uspokaja kraj', () => {
  const s = S('byz'), c = at(['Konstantynopol'].find(n => at(n) >= 0) ?? '') >= 0 ? at('Konstantynopol') : G.lands(s, 'byz').find(i => G.isCapital(s, i))!, o = G.lands(s, 'byz').find(i => i !== c)!; s.gold.byz = 5000; assert.equal(G.buildBlock(s, o, 'dzielo'), 'tylko w stolicy'); assert.equal(G.buildBlock(s, c, 'dzielo'), '');
  const sum = (i: number) => G.unrestWhy(s, i).reduce((t, q) => t + q[1], 0), a = sum(o), m = G.provIncome(s, c); s.bld[c].dzielo = 1; assert.equal(sum(o), a - 4); assert.ok(G.provIncome(s, c) > m);
});
test('obce państwo może poprzeć buntowników, ale tylko jedno i za opłatą', () => {
  const s = S(), k = C.king(s, 'pol')!; for (const [n, y] of [['Mieszko', 1045], ['Leszek', 1050]] as const) { const q = { ...structuredClone(k), id: s.court.nid++, name: n, born: y }; delete q.sp; delete q.no; s.court.ppl.push(q); } for (const h of N.houses(s, 'pol')) h.mem = -50; N.revolt(s, rng(2), 'pol', N.houses(s, 'pol')); assert.ok(s.nob.war.pol, 'jest wojna domowa');
  s.gold.hre = 1000; assert.equal(N.backBlock(s, 'pol', 'hre'), ''); assert.ok(N.back(s, 'pol', 'hre')); assert.equal(s.gold.hre, 1000 - N.BACK); assert.notEqual(N.backBlock(s, 'pol', 'hun'), ''); assert.ok(s.armies.some(a => !a.f && a.reb === 'pol'));
});
test('lenno daje oddział tylko wtedy, gdy jest wierne', () => { const s = S('fra'), i = F.fiefs(s, 'fra')[0]; assert.ok(i !== undefined); s.fief![i].v = 80; assert.ok(F.levyOf(s, i) >= 2); s.fief![i].v = 20; assert.equal(F.levyOf(s, i), 0); });
