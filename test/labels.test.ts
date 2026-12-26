import assert from 'node:assert/strict'; import test from 'node:test';
import { FACTIONS } from '../src/factions.ts'; import * as G from '../src/game.ts'; import { countryLabels, wide } from '../src/labels.ts'; import { P, provAt } from '../src/world.ts';
const check = (owner: string[]) => { const l = countryLabels(owner); for (const q of l) { const w = Math.min(q.len, q.hgt * wide(q.text)); for (const k of [-.45, -.25, 0, .25, .45]) { const i = provAt(q.x + Math.cos(q.ang) * w * k, q.y + Math.sin(q.ang) * w * k); assert.equal(owner[i], q.id, `${q.text} wychodzi poza swoje ziemie`); } } return l; };
test('każde państwo ma podpis w całości na własnej ziemi', () => { assert.equal(check(P.map(p => p.owner)).length, FACTIONS.filter(f => !f.late).length); });
test('podpisy trzymają się ziem także po 40 latach zmian', () => { let s = G.newGame('', 100, 9); for (let k = 0; k < 40; k++) s = G.endTurn(s); check(s.owner); });
test('Wenecja nie sięga Alp ani Istrii, a Aleppo pustyni', () => { const a = (n: string) => P.find(p => p.name === n)!.area; assert.ok(a('Wenecja') < 25000 && a('Aleppo') < 80000); });
