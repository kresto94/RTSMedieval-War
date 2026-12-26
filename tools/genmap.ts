// Buduje mapę gry z danych Natural Earth (domena publiczna). node tools/genmap.ts <katalog z geojson>
import { readFileSync, writeFileSync } from 'node:fs';
import { RAW, SEAS } from './provinces.ts';
const DIR = process.argv[2], load = (n: string) => JSON.parse(readFileSync(`${DIR}/ne_50m_${n}.json`, 'utf8')).features as any[];
// Odwzorowanie azymutalne równopowierzchniowe (Lambert), w kilometrach, y w dół.
const L0 = 17 * Math.PI / 180, P0 = 47 * Math.PI / 180, X0 = 2500, Y0 = 2020, WW = 4900, HH = 4000;
export const proj = (lon: number, lat: number): [number, number] => {
  const l = lon * Math.PI / 180 - L0, p = lat * Math.PI / 180, k = 6371 * Math.sqrt(2 / (1 + Math.sin(P0) * Math.sin(p) + Math.cos(P0) * Math.cos(p) * Math.cos(l)));
  return [X0 + k * Math.cos(p) * Math.sin(l), Y0 - k * (Math.cos(P0) * Math.sin(p) - Math.sin(P0) * Math.cos(p) * Math.cos(l))];
};
const C = 2.5, GW = WW / C, GH = HH / C, N = GW * GH;
const near = (c: any): boolean => typeof c[0] === 'number' ? c[0] > -45 && c[0] < 75 && c[1] > 12 && c[1] < 80 : c.some(near);
const polys = (g: any): number[][][][] => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
function raster(fs: any[]) {
  const out = new Uint8Array(N), rows: number[][] = Array.from({ length: GH }, () => []);
  for (const f of fs) for (const p of polys(f.geometry)) { if (!near(p)) continue; for (const r of p) for (let i = 0; i + 1 < r.length; i++) {
    const cl = (q: number[]) => [Math.max(-60, Math.min(95, q[0])), Math.max(5, q[1])] as [number, number];
    const [ax, ay] = proj(...cl(r[i])), [bx, by] = proj(...cl(r[i + 1])); if (ay === by) continue;
    const s = Math.max(0, Math.ceil(Math.min(ay, by) / C - .5)), e = Math.min(GH - 1, Math.ceil(Math.max(ay, by) / C - .5) - 1);
    for (let j = s; j <= e; j++) rows[j].push(ax + ((j + .5) * C - ay) / (by - ay) * (bx - ax));
  } }
  rows.forEach((xs, j) => { xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil(xs[q] / C - .5)); i < Math.min(GW, xs[q + 1] / C - .5); i++) out[j * GW + i] ^= 1; });
  return out;
}
const land = raster(load('land')), lakes = raster(load('lakes').filter(f => polys(f.geometry).some(near)));
const regs = load('geography_regions_polys').map(f => ({ ...f, p: Object.fromEntries(Object.entries(f.properties).map(([k, v]) => [k.toLowerCase(), v])) as any })).filter(f => near(f.geometry.coordinates));
const mount = raster(regs.filter(f => f.p.featurecla === 'Range/mtn')), desert = raster(regs.filter(f => f.p.featurecla === 'Desert'));
for (const [lo, la, rx, ry] of [[-4.6, 57.1, 95, 75], [-3.8, 52.6, 35, 65], [23.8, 46, 0, 0], [33.5, 37.2, 260, 40], [35.9, 33.9, 18, 80], [22.3, 39.6, 45, 110]] as const) { const [x, y] = proj(lo, la); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (rx && ((i * C - x) / rx) ** 2 + ((j * C - y) / ry) ** 2 < 1) mount[j * GW + i] = 1; }
for (let i = 0; i < N; i++) if (lakes[i]) land[i] = 0;

const rivers: { w: number; p: [number, number][] }[] = [], wet = new Uint8Array(N);
for (const f of load('rivers_lake_centerlines')) {
  const p = Object.fromEntries(Object.entries(f.properties).map(([k, v]) => [k.toLowerCase(), v])) as any; if (!f.geometry || p.scalerank > 7) continue;
  for (const l of f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates) {
    if (!near(l)) continue;
    let cur: [number, number][] = []; const flush = () => { if (cur.length > 2) rivers.push({ w: p.scalerank <= 3 ? 3 : p.scalerank <= 5 ? 2 : 1, p: cur }); cur = []; };
    for (const q of l) { const [x, y] = proj(q[0], q[1]); if (x < 0 || y < 0 || x >= WW || y >= HH || !land[(y / C | 0) * GW + (x / C | 0)]) { if (cur.length) cur.push([x, y]); flush(); } else cur.push([x, y]); } flush();
  }
}
for (const r of rivers) for (let i = 0; i + 1 < r.p.length; i++) { const [a, b] = r.p[i], [c, d] = r.p[i + 1], n = Math.ceil(Math.hypot(c - a, d - b) / 1.2); for (let q = 0; q <= n; q++) { const x = (a + (c - a) * q / n) / C | 0, y = (b + (d - b) * q / n) / C | 0; if (x >= 0 && y >= 0 && x < GW && y < GH) wet[y * GW + x] = 1; } }

// Podział na prowincje: Dijkstra z wielu miast; góry, rzeki i morze zwiększają koszt.
let seed = 11; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
const NG = 64, lat = Array.from({ length: NG * NG }, rnd), noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, g = (a: number, b: number) => lat[((b % NG + NG) % NG) * NG + (a % NG + NG) % NG]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
const dist = new Float32Array(N).fill(1e9), id = new Int16Array(N).fill(-1), heap: number[] = [], key: number[] = [];
const push = (k: number, v: number) => { let i = heap.length; heap.push(v); key.push(k); while (i) { const p = (i - 1) >> 1; if (key[p] <= k) break; heap[i] = heap[p]; key[i] = key[p]; i = p; } heap[i] = v; key[i] = k; };
const pop = () => { const v = heap[0], k = key[0], lv = heap.pop()!, lk = key.pop()!; if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && key[c + 1] < key[c]) c++; if (key[c] >= lk) break; heap[i] = heap[c]; key[i] = key[c]; i = c; } heap[i] = lv; key[i] = lk; } return [k, v]; };
const cost = new Float32Array(N);
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i; cost[k] = land[k] ? (.6 + noise(i / 16, j / 16) * .5 + noise(i / 6, j / 6) * .35) * (mount[k] ? 1.7 : 1) + (wet[k] ? 7 : 0) : 3.2; }
const cities = RAW.map((r, q) => {
  let [x, y] = proj(+r[1], +r[2]); let i = x / C | 0, j = y / C | 0;
  if (!land[j * GW + i]) { let b = 1e9, bi = i, bj = j; for (let dj = -25; dj <= 25; dj++) for (let di = -25; di <= 25; di++) { const d = di * di + dj * dj; if (d < b && land[(j + dj) * GW + i + di]) { b = d; bi = i + di; bj = j + dj; } } if (b > 600) throw new Error('w morzu: ' + r[0]); i = bi; j = bj; x = (i + .5) * C; y = (j + .5) * C; }
  for (const [a, b] of [[x, y], ...(r[11] ? r[11].split(';').map(s => proj(...s.split(',').map(Number) as [number, number])) : [])]) { const k = (b / C | 0) * GW + (a / C | 0); dist[k] = 0; id[k] = q; push(0, k); }
  return [x, y];
});
/** Ręczna korekta zasięgu: większa liczba to mniejsza prowincja. */
const SLOW: Record<string, number> = { Wenecja: 1.9, Aleppo: 1.55, Damaszek: 1.2, Antiochia: 1.25 }, slow = RAW.map(r => SLOW[r[0]] ?? 1);
const LIMIT = 185; // w komórkach kosztu: ok. 460 km po równinie
while (heap.length) { const [d, k] = pop(); if (d > dist[k] || d > LIMIT) continue; const i = k % GW, j = k / GW | 0; for (const [a, b, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= GW || y >= GH) continue; const n = y * GW + x, e = d + cost[n] * w * slow[id[k]]; if (e < dist[n]) { dist[n] = e; id[n] = id[k]; push(e, n); } } }
// 255 = morze, 254 = dzicz (ląd poza grą)
const g = new Uint8Array(N); for (let k = 0; k < N; k++) g[k] = !land[k] ? 255 : id[k] < 0 || dist[k] > LIMIT ? 254 : id[k];
{ // usuń drobne plamy, dzicz też
  const seen = new Uint8Array(N); for (let s = 0; s < N; s++) if (!seen[s]) { const st = [s], cmp = [s]; seen[s] = 1; let around = -1; while (st.length) { const k = st.pop()!, i = k % GW, j = k / GW | 0; for (const n of [i ? k - 1 : -1, i < GW - 1 ? k + 1 : -1, j ? k - GW : -1, j < GH - 1 ? k + GW : -1]) if (n >= 0) { if (g[n] !== g[s]) around = g[n]; else if (!seen[n]) { seen[n] = 1; st.push(n); cmp.push(n); } } } if (cmp.length < (g[s] === 255 ? 90 : g[s] === 254 ? 400 : 22) && around >= 0) for (const k of cmp) g[k] = around; }
}
for (let pass = 0, ch = 1; ch && pass < 20; pass++) { ch = 0; for (let j = 0; j + 1 < GH; j++) for (let i = 0; i + 1 < GW; i++) { const k = j * GW + i, a = g[k], b = g[k + 1], c = g[k + GW], d = g[k + GW + 1]; if (a === d && a !== b && a !== c) { g[k + 1] = a; ch++; } else if (b === c && b !== a && b !== d) { g[k] = b; ch++; } } }

// Wspólne łuki granic: raz wygładzone, używane przez obie strony.
const at = (i: number, j: number) => i < 0 || j < 0 || i >= GW || j >= GH ? 253 : g[j * GW + i];
const VW = GW + 1, edges = new Map<number, number[][]>(); // wierzchołek -> [sąsiad, lewy, prawy]
const add = (a: number, b: number, l: number, r: number) => { (edges.get(a) ?? edges.set(a, []).get(a)!).push([b, l, r]); (edges.get(b) ?? edges.set(b, []).get(b)!).push([a, r, l]); };
for (let j = 0; j <= GH; j++) for (let i = 0; i <= GW; i++) { const v = j * VW + i; if (i < GW && at(i, j) !== at(i, j - 1)) add(v, v + 1, at(i, j - 1), at(i, j)); if (j < GH && at(i, j) !== at(i - 1, j)) add(v, v + VW, at(i, j), at(i - 1, j)); }
type Arc = { l: number; r: number; p: [number, number][]; a: number; b: number };
const arcs: Arc[] = [], used = new Set<string>(), walk = (s: number, e: number[]) => { const vs = [s]; let v = s, n = e; for (;;) { used.add(v + '>' + n[0]); used.add(n[0] + '>' + v); const from = v; v = n[0]; vs.push(v); const es = edges.get(v)!; if (v === s || es.length !== 2) break; n = es[0][0] === from ? es[1] : es[0]; } arcs.push({ l: e[1], r: e[2], a: s, b: v, p: vs.map(q => [(q % VW) * C, (q / VW | 0) * C]) }); };
for (const [v, es] of edges) if (es.length > 2) for (const e of es) if (!used.has(v + '>' + e[0])) walk(v, e);
for (const [v, es] of edges) for (const e of es) if (!used.has(v + '>' + e[0])) walk(v, e);
const simplify = (p: [number, number][], t: number): [number, number][] => { if (p.length < 3) return p; const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]]; while (st.length) { const [a, b] = st.pop()!; let m = 0, q = -1; const dx = p[b][0] - p[a][0], dy = p[b][1] - p[a][1], L = Math.hypot(dx, dy); for (let i = a + 1; i < b; i++) { const d = L ? Math.abs((p[i][0] - p[a][0]) * dy - (p[i][1] - p[a][1]) * dx) / L : Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]); if (d > m) { m = d; q = i; } } if (m > t) { keep[q] = 1; st.push([a, q], [q, b]); } } return p.filter((_, i) => keep[i]); };
const smooth = (p: [number, number][], n: number, loop: boolean) => { for (let q = 0; q < n; q++) p = p.map((c, i) => { const m = p.length - 1; if (!loop && (i === 0 || i === m)) return c; const a = p[i === 0 ? m - 1 : i - 1], b = p[i === m ? 1 : i + 1]; return [(a[0] + 2 * c[0] + b[0]) / 4, (a[1] + 2 * c[1] + b[1]) / 4] as [number, number]; }); return p; };
for (const a of arcs) if (a.l !== 253 && a.r !== 253) a.p = simplify(smooth(a.p, a.l === 255 || a.r === 255 ? 3 : 7, a.a === a.b), .9); else a.p = simplify(a.p, .1);

const area = (p: [number, number][]) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const rings = (pid: number) => { const by = new Map<number, [Arc, boolean][]>(), out: [number, number][][] = []; for (const a of arcs) { if (a.l === pid) (by.get(a.a) ?? by.set(a.a, []).get(a.a)!).push([a, true]); if (a.r === pid) (by.get(a.b) ?? by.set(a.b, []).get(a.b)!).push([a, false]); } for (const [s] of by) for (let l; (l = by.get(s)) && l.length;) { let v = s; const r: [number, number][] = []; do { const [a, f] = by.get(v)!.pop()!; r.push(...(f ? a.p : [...a.p].reverse()).slice(0, -1)); v = f ? a.b : a.a; } while (v !== s); if (r.length > 2) out.push(r); } return out; };
const has = (r: [number, number][], [x, y]: [number, number]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const q2 = (p: [number, number][]) => { let px = 0, py = 0; return p.flatMap(([x, y]) => { const a = Math.round(x * 2), b = Math.round(y * 2), o = [a - px, b - py]; px = a; py = b; return o; }); }; // różnice, pół km
const shape = (pid: number) => { const rs = rings(pid).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a))), sg = Math.sign(area(rs[0])), ps = rs.filter(r => Math.sign(area(r)) === sg).map(r => [r]); for (const h of rs.filter(r => Math.sign(area(r)) !== sg)) ps.find(p => has(p[0], h[0]))?.push(h); return ps.map(p => p.map(q2)); };

const adj: Record<string, number> = {}; for (const a of arcs) if (a.l < 250 && a.r < 250) { let L = 0; for (let i = 1; i < a.p.length; i++) L += Math.hypot(a.p[i][0] - a.p[i - 1][0], a.p[i][1] - a.p[i - 1][1]); const k = Math.min(a.l, a.r) + '-' + Math.max(a.l, a.r); adj[k] = (adj[k] ?? 0) + L; }
const size = new Array(RAW.length).fill(0); for (let k = 0; k < N; k++) if (g[k] < 250) size[g[k]] += C * C;
// Ozdoby mapy: 0 góry, 1 wzgórza, 2 bór, 3 las, 4 wydmy, 5 palmy, 6 trawy
const deco: number[][] = [], tooNear = (x: number, y: number, r: number) => deco.some(d => Math.abs(d[0] - x) < r && Math.abs(d[1] - y) < r * .72) || cities.some(c => Math.abs(c[0] - x) < 48 && y > c[1] - 38 && y < c[1] + 62);
for (let t = 0; t < 60000; t++) {
  const x = rnd() * WW, y = rnd() * HH, k = (y / C | 0) * GW + (x / C | 0); if (!land[k] || wet[k]) continue;
  let ok = true; for (const [a, b] of [[16, 0], [-16, 0], [0, 10], [0, -14]]) { const q = ((y + b) / C | 0) * GW + ((x + a) / C | 0); if (q < 0 || q >= N || !land[q] || wet[q]) ok = false; } if (!ok) continue;
  const n = noise(x / 170, y / 170), dry = desert[k] || (y > 3170 && !mount[k] && x > 300);
  const T = mount[k] ? (rnd() < .82 ? 0 : 1) : dry ? (rnd() < .85 ? 4 : 5) : x > 3250 && y > 1500 && y < 2500 ? (n > .5 ? 6 : -1) : y < 1150 ? (n > .32 ? 2 : -1) : y < 2050 ? (n > .56 ? 3 : n < .2 ? 1 : -1) : n > .66 ? 3 : n < .27 ? 1 : -1;
  if (T < 0 || tooNear(x, y, [34, 46, 25, 25, 62, 80, 58][T])) continue;
  deco.push([Math.round(x), Math.round(y), T, rnd() * 3 | 0]);
}
deco.sort((a, b) => a[1] - b[1]);
// Raster 5 km do odległości od granic, w RLE.
const rle: number[] = []; let pv = -1, run = 0; for (let j = 0; j < GH; j += 2) for (let i = 0; i < GW; i += 2) { const v = g[j * GW + i]; if (v === pv && run < 65535) run++; else { if (run) rle.push(pv, run); pv = v; run = 1; } } rle.push(pv, run);
// Szlaki morskie między portami (km po wodzie), z ręcznie otwartymi cieśninami.
const HW = GW / 2, HH2 = GH / 2, water = new Uint8Array(HW * HH2); for (let j = 0; j < HH2; j++) for (let i = 0; i < HW; i++) water[j * HW + i] = g[j * 2 * GW + i * 2] === 255 ? 1 : 0;
for (const l of [[[25.9, 39.9], [26.4, 40.2], [26.8, 40.45], [27.6, 40.7], [28.9, 40.9], [29.1, 41.4]], [[10.9, 56.2], [10.9, 55.3], [11.1, 54.5]], [[12.4, 56.3], [12.7, 55.9], [12.8, 55.3]], [[-6.4, 35.9], [-4.8, 36.0]]]) for (let q = 0; q + 1 < l.length; q++) { const [a0, b0] = proj(l[q][0], l[q][1]), [a1, b1] = proj(l[q + 1][0], l[q + 1][1]); for (let t = 0; t <= 60; t++) { const i = (a0 + (a1 - a0) * t / 60) / 5 | 0, j = (b0 + (b1 - b0) * t / 60) / 5 | 0; water[j * HW + i] = water[j * HW + i + 1] = 1; } }
const big = new Uint8Array(HW * HH2), sn = new Uint8Array(HW * HH2); for (let s = 0; s < water.length; s++) if (water[s] && !sn[s]) { const c = [s]; sn[s] = 1; for (let q = 0; q < c.length; q++) { const k = c[q], i = k % HW; for (const n of [i ? k - 1 : -1, i < HW - 1 ? k + 1 : -1, k - HW, k + HW]) if (n >= 0 && n < water.length && water[n] && !sn[n]) { sn[n] = 1; c.push(n); } } if (c.length > 3000) for (const k of c) big[k] = 1; }
const dock = RAW.map((r, q) => { if (r[8] !== '1') return []; const c: [number, number][] = []; for (let j = 1; j < HH2 - 1; j++) for (let i = 1; i < HW - 1; i++) { const k = j * HW + i; if (big[k] && [k - 1, k + 1, k - HW, k + HW].some(n => { const v = g[(n / HW | 0) * 2 * GW + (n % HW) * 2]; return v === q; })) c.push([Math.hypot(i * 5 - cities[q][0], j * 5 - cities[q][1]), k]); } const m = Math.min(...c.map(x => x[0])); if (!c.length) throw new Error('port bez morza: ' + r[0]); return c.filter(x => x[0] < m + 20).map(x => x[1]); });
const sea = dock.map((d, q) => { if (!d.length) return []; const D = new Float32Array(HW * HH2).fill(1e9), b: number[][] = [d]; for (const k of d) D[k] = 0; for (let t = 0; t < b.length && t < 320; t++) for (const k of b[t] ?? []) { if ((D[k] | 0) !== t) continue; const i = k % HW; for (const [o, w] of [[-1, 1], [1, 1], [-HW, 1], [HW, 1], [-HW - 1, 1.414], [-HW + 1, 1.414], [HW - 1, 1.414], [HW + 1, 1.414]]) { const n = k + o; if (n < 0 || n >= big.length || !big[n] || (i === 0 && o % HW === -1) || i === HW - 1) continue; const e = D[k] + w; if (e < D[n] - 1e-3) { D[n] = e; (b[e | 0] ??= []).push(n); } } } return dock.flatMap((o, j) => { if (j === q || !o.length) return []; const m = Math.min(...o.map(k => D[k])); return m < 300 ? [[j, Math.round(m * 5)]] : []; }); });
const name = ['zboże', 'sól', 'futra', 'bursztyn', 'wełna', 'wino', 'żelazo', 'srebro', 'jedwab', 'korzenie'];
const provs = RAW.map((r, i) => { if (r.length < 11 || !name.includes(r[10])) throw new Error('dane: ' + r[0]); return { name: r[0], x: Math.round(cities[i][0]), y: Math.round(cities[i][1]), owner: r[3], terrain: r[4], faith: r[5], pop: +r[6], fert: +r[7], port: +r[8], fort: +r[9], good: r[10], area: Math.round(size[i]), adj: Object.keys(adj).filter(k => adj[k] > 12 && k.split('-').includes(String(i))).map(k => +k.split('-').find(q => q !== String(i))!), sea: sea[i], shape: shape(i) }; });
const lines = arcs.filter(a => a.l !== 253 && a.r !== 253).map(a => ({ l: a.l, r: a.r, p: q2(a.p) }));
const map = { w: WW, h: HH, provs, wild: shape(254), lines, rivers: rivers.map(r => ({ w: r.w, p: q2(simplify(smooth(r.p, 1, false), 1.2)) })), deco, seas: SEAS.map(([n, a, b, s]) => [n, ...proj(a, b).map(Math.round), s]), grid: { w: GW / 2, h: GH / 2, rle } };
const out = JSON.stringify(map); writeFileSync('src/gen/map.json', out);
console.log((out.length / 1024 | 0) + ' kB', 'łuki', arcs.length, 'ozdoby', deco.length, 'rzeki', rivers.length, 'bez sąsiadów:', provs.filter(p => !p.adj.length).map(p => p.name).join(', '));
console.log('szlaki morskie', sea.reduce((a, q) => a + q.length, 0) / 2, 'bez szlaku:', provs.filter(p => p.port && !p.sea.length).map(p => p.name).join(', '), '| Konstantynopol-Trapezunt', sea[45].find(x => provs[x[0]].name === 'Trapezunt'));
console.log('najmniejsze', [...provs].sort((a, b) => a.area - b.area).slice(0, 8).map(p => p.name + ' ' + p.area).join(', '), '| największe', [...provs].sort((a, b) => b.area - a.area).slice(0, 6).map(p => p.name + ' ' + p.area).join(', '));
