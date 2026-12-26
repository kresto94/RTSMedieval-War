// Podgląd: jak świat zmienia się, gdy nikt nie wypowiada wojen, i jak gdy losowe państwa walczą.
import { FACTIONS } from '../src/factions.ts'; import * as G from '../src/game.ts'; import { P } from '../src/world.ts';
for (const war of [false, true]) { let s = G.newGame('pol', 220, 5), x = 77, bunt = 0, t = 0; const r = () => (x = (x * 48271) % 2147483647) / 2147483647;
  for (let y = 0; y < 220 && !s.over; y++) { if (war && r() < .3) G.declare(s, FACTIONS[r() * 20 | 0].id, FACTIONS[r() * 20 | 0].id); if (war) for (const k of Object.keys(s.wars)) if (r() < .2) G.peace(s, ...(k.split('|') as [string, string])); const q = performance.now(); const own = s.owner; s = G.endTurn(s); t = Math.max(t, performance.now() - q); bunt += own.filter((o, i) => o && !s.owner[i]).length; if ([20, 100, 219].includes(y)) console.log(war ? 'WOJNY' : 'POKÓJ', s.year, FACTIONS.map(f => `${f.name.slice(0, 5)} ${G.lands(s, f.id).length}p ${Math.round(s.gold[f.id])}g ${Math.round(G.armed(s, f.id) / 100) / 10}k`).join(' | ')); }
  console.log('utraty prowincji na rzecz buntu', bunt, 'najdłuższa tura ms', t.toFixed(1), 'koniec', s.over || s.year); }
void P;
