// AI kontra AI: sprawdza balans, długość bitew i koszt kroku symulacji.
import { AI, type Level } from '../src/ai.ts';
import { MAPS, type FactionId, type MapId } from '../src/data.ts';
import { Sim, type Side } from '../src/sim.ts';
export function duel(f: [FactionId, FactionId], map: MapId, seed: number, lv: [Level, Level] = [1, 1], cap = 15 * 60 * 20) {
  const s = new Sim(f, map, seed), ai = [new AI(s, 0, lv[0]), new AI(s, 1, lv[1])];
  while (s.winner < 0 && s.tick < cap) { ai[0].step(); ai[1].step(); s.step(); s.events.length = 0; }
  return s;
}
type Job = [string, [FactionId, FactionId], MapId, [Level, Level]];
const jobs: Job[] = [];
for (const m of Object.keys(MAPS) as MapId[]) jobs.push(['pol vs teu ' + m, ['pol', 'teu'], m, [1, 1]], ['teu vs pol ' + m, ['teu', 'pol'], m, [1, 1]]);
jobs.push(['lustro pol', ['pol', 'pol'], 'fields', [1, 1]], ['trudny vs łatwy', ['pol', 'pol'], 'fields', [2, 0]], ['trudny vs średni', ['pol', 'pol'], 'fields', [2, 1]], ['trudny vs średni (teu)', ['teu', 'teu'], 'hills', [2, 1]]);
if (process.argv[1]?.endsWith('balance.ts')) {
  const N = +(process.argv[2] ?? 40), one = process.argv[3];
  if (one === undefined) {
    const { spawn } = await import('node:child_process'), { availableParallelism } = await import('node:os');
    const q = jobs.map((_, i) => i);
    const work = async () => { for (let i; (i = q.shift()) !== undefined;) await new Promise(r => spawn(process.execPath, [process.argv[1], String(N), String(i)], { stdio: 'inherit' }).on('exit', r)); };
    await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, work));
  } else {
    const [label, f, map, lv] = jobs[+one];
    let w = 0, d = 0, t = 0; const loss = [0, 0], kills: Record<string, number> = {};
    for (let i = 0; i < N; i++) {
      const s = duel(f, map, 100 + i, lv);
      if (s.winner === 0) w++; else if (s.winner < 0) d++;
      t += s.tick / 20;
      for (const u of s.units) { loss[u.side] += s.dead(u) / N; const k = u.side + u.kid; kills[k] = (kills[k] ?? 0) + u.kills / N; }
    }
    console.log(`${label.padEnd(26)} strona0 ${w}/${N} remis ${d} czas ${(t / N).toFixed(0)}s zabici ${loss.map(l => l.toFixed(0))}` + (map === 'fields' && lv[0] === lv[1] ? '\n   ' + Object.entries(kills).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', ') : ''));
  }
}
