import { armsSvg, iconPath, iconSvg } from './arms.ts';
import { CITY, citySprite, landCult, offshore, shipSprite } from './cities.ts';
import { eventImg, holyImg, loreImg, sceneImg, siegeImg } from './scenes.ts';
import { textures, theme, vista } from './theme.ts';
import { FACTIONS } from './factions.ts';
import * as Z from './siege.ts';
import { WX, ALLT, canTac, deploy, men, TAC, TACS, TNAME, UNITS, UTS, type Tac, type UT, type Unit } from './battle.ts';
import { BattleView, PHASE } from './battleview.ts';
import { portrait } from './soldiers.ts';
import { art, loadAll } from './art.ts';
import { rulerImg } from './rulers.ts';
import * as X from './diplo.ts';
import * as C from './people.ts';
import * as N from './nobles.ts';
import * as F from './faith.ts';
import * as E from './events.ts';
import { audio, setMood, setMusic, sfx, unlock, type Mood } from './sound.ts';
import { houseImg } from './housearms.ts';
import { eliteOf, SKN, UPS } from './elite.ts';
import * as G from './game.ts';
import * as L from './fief.ts';
import * as K from './tech.ts';
import { BRANCH, TECHS, type Branch } from './techs.ts';
import { budget, endTurn, fac, lands, newGame, people, provIncome, ranking, revive, START, type Army, type BId, type Go, type Outcome, type State } from './game.ts';
import { countryLabels, type Label } from './labels.ts';
import { View, type Cam } from './view.ts';
import { FAITH, MAP, P, provAt, TERRAIN } from './world.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), num = (n: number) => Math.round(n).toLocaleString('pl-PL');
const store = { get(k: string) { try { return JSON.parse(localStorage.getItem('chor.' + k) ?? 'null'); } catch { return null; } }, set(k: string, v: unknown) { try { localStorage.setItem('chor.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
type Mode = 'state' | 'dip' | 'faith' | 'wealth' | 'terrain';
let game: State = newGame('pol', 100, 1), screen: 'title' | 'pick' | 'play' = 'title', mode: Mode = 'state', pick = 'pol', years = 220, level = 1, sel = -1, labels: Label[] = [], dirty = true, army = -1, unit = -1, tab: 'info' | 'build' | 'rec' = 'info', range = new Map<number, Go>();
let badges: { x: number; y: number; id: number }[] = [];
const cam: Cam = { x: 2500, y: 2000, z: .3 }; let vw = 1, vh = 1, dpr = 1, fly: { x: number; y: number; z: number } | null = null, view: View;
const gl = $<HTMLCanvasElement>('gl'), ov = $<HTMLCanvasElement>('ov'), g = ov.getContext('2d')!;

// ---------- kamera ----------
const sx = (x: number) => (x - cam.x) * cam.z + vw / 2, sy = (y: number) => (y - cam.y) * cam.z + vh / 2, wx = (x: number) => (x - vw / 2) / cam.z + cam.x, wy = (y: number) => (y - vh / 2) / cam.z + cam.y;
const minZ = () => Math.max(vw / MAP.w, vh / MAP.h) * 1.0;
function clampCam() { cam.z = clamp(cam.z, minZ(), 1.8); const mx = vw / 2 / cam.z, my = vh / 2 / cam.z, pad = 60 / cam.z; cam.x = clamp(cam.x, Math.min(MAP.w / 2, mx - pad), Math.max(MAP.w / 2, MAP.w - mx + pad)); cam.y = clamp(cam.y, Math.min(MAP.h / 2, my - pad), Math.max(MAP.h / 2, MAP.h - my + pad)); dirty = true; }
function resize() { vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); gl.width = ov.width = Math.round(vw * dpr); gl.height = ov.height = Math.round(vh * dpr); clampCam(); }
const wide = () => vw > 720;
function flyTo(f: string, z?: number) { const L = labels.find(l => l.id === f), c = P[P.findIndex(p => p.name === fac(f)!.capital)], x = L?.x ?? c.x, y = L?.y ?? c.y; z ??= clamp(Math.min(vw, vh * 1.5) / Math.max(700, (L?.len ?? 600) * 1.9), minZ(), .8); const side = screen === 'pick' && wide(); fly = { x: x - (side ? vw * .2 / z : 0), y: y + (screen === 'pick' && !wide() ? vh * .24 / z : 0), z }; if (matchMedia('(prefers-reduced-motion: reduce)').matches) { Object.assign(cam, fly); fly = null; clampCam(); } }

// ---------- barwy mapy ----------
const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const LVL = ['Rywale się wahają, źle dobierają wojsko i rzadko Cię atakują.', 'Rywale planują rozsądnie, ale nie liczą każdej bitwy.', 'Rywale liczą szanse, dobierają kontry i uderzają większymi armiami. Dochód mają zwykły.', 'Rywale planują najlepiej, jak umieją, i dostają o 25% wyższy dochód.'];
const DIPC = { me: '#ffd45e', ally: '#3f8f4a', vas: '#2f9a9a', war: '#b3202f' };
function dipCol(o: string) { const m = game.player; if (!o) return null; if (o === m) return DIPC.me; if (G.atWar(game, m, o)) return DIPC.war; if (X.allied(game, m, o)) return DIPC.ally; if (X.bound(game, m, o)) return DIPC.vas; const v = X.opinion(game, o, m); return v < 0 ? mix('#efe3c4', '#e08a4a', Math.min(1, -v / 50)) : mix('#efe3c4', '#a9cf7e', Math.min(1, v / 50)); }
const wealth = (v: number) => v < .5 ? mix('#c9503a', '#f0cf62', v * 2) : mix('#f0cf62', '#3f8f4a', v * 2 - 1);
function recolor() {
  if (!view) return; // grafika jeszcze się wczytuje
  const inc = P.map((_, i) => provIncome(game, i)), order = [...inc].sort((a, b) => a - b), rank = (v: number) => order.indexOf(v) / (order.length - 1);
  view.setOwners(game.owner, P.map((p, i) => mode === 'state' ? fac(game.owner[i])?.color ?? (L.liege(game, i) ? mix(fac(L.liege(game, i))!.color, '#e9dcc0', .55) : game.nob.reb[i] ? mix(fac(game.nob.reb[i])!.color, '#2a1a12', .5) : null) : mode === 'dip' ? dipCol(game.owner[i]) : mode === 'faith' ? FAITH[p.faith][1] : mode === 'terrain' ? TERRAIN[p.terrain][1] : wealth(rank(inc[i]))));
  labels = countryLabels(game.owner);
  $('legend').innerHTML = mode === 'state' ? '' : (mode === 'dip' ? [['Ty', DIPC.me], ['sojusz', DIPC.ally], ['wasal lub senior', DIPC.vas], ['przyjazne', '#a9cf7e'], ['niechętne', '#e08a4a'], ['wojna', DIPC.war]] : mode === 'faith' ? Object.values(FAITH) : mode === 'terrain' ? Object.values(TERRAIN) : [['ubogie', wealth(.1)], ['średnie', wealth(.5)], ['bogate', wealth(1)]]).map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('');
  for (const b of document.querySelectorAll<HTMLElement>('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); dirty = true;
}

// ---------- nakładka ----------
const FONT = '"Grenze Gotisch","Alegreya Sans",serif';
function text(s: string, x: number, y: number, fill: string, halo: string, w: number) { g.lineWidth = w; g.strokeStyle = halo; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); }
function overlay() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, vw, vh); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const z = cam.z, on = (x: number, y: number, m = 60) => x > -m && y > -m && x < vw + m && y < vh + m;
  g.globalAlpha = .75; for (const [n, x, y, s] of MAP.seas) { const X = sx(x), Y = sy(y), f = clamp(92 * s * z, 0, 44); if (f < 13 || !on(X, Y, 200)) continue; g.font = `500 ${f}px ${FONT}`; g.letterSpacing = f * .12 + 'px'; g.fillStyle = '#cfe6e4'; g.fillText(n, X, Y); } g.globalAlpha = 1; g.letterSpacing = '0px';
  const cs = clamp(.30 + z * .62, .34, .95), showNames = z > (mode === 'state' || mode === 'dip' ? .52 : .32), busy: [number, number, number, number][] = [];
  const order = P.map((_, i) => i).sort((a, b) => P[a].y - P[b].y);
  if (screen === 'play') {  for (const [i, q] of range) { const X = sx(P[i].x), Y = sy(P[i].y); if (!on(X, Y)) continue; const r = clamp(56 * z, 13, 30); g.setLineDash(q.sea ? [5, 5] : []); for (const [c, w] of [['#241812', 7], [RCOL[q.kind], 4]] as [string, number][]) { g.beginPath(); g.ellipse(X, Y - r * .3, r, r * .8, 0, 0, 7); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } g.setLineDash([]); } }
  if (z > .17) for (const i of order) { const p = P[i], X = sx(p.x), Y = sy(p.y); if (!on(X, Y)) continue; const f = fac(game.owner[i]), cap = f?.capital === p.name && game.owner[i] !== ''; if (z < (mode === 'state' || mode === 'dip' ? .36 : .26) && !cap) continue; const im = citySprite(p.fort, f?.color ?? '#b9ad97', cap, landCult(p)), w = 98 * cs, h = w * CITY.h / CITY.w; g.drawImage(im, X - w / 2, Y - h * CITY.foot, w, h); busy.push([X - w * .4, Y - h * .6, X + w * .4, Y]); }
  if (screen === 'play') for (const k in game.nob.reb) { const i = +k, X = sx(P[i].x), Y = sy(P[i].y) - 34 * cs; if (z < .17 || !on(X, Y)) continue; const S = clamp(40 * z + 12, 18, 32), q = new Path2D(iconPath('black-flag')); g.save(); g.translate(X - S / 2, Y - S); g.scale(S / 512, S / 512); g.lineWidth = 60; g.strokeStyle = '#ffe7a6'; g.stroke(q); g.fillStyle = '#7a1420'; g.fill(q); g.restore(); }
  const H = game.rel.host; if (screen === 'play' && H) { const X = sx(P[H.at].x), Y = sy(P[H.at].y) - 40 * cs; if (on(X, Y)) { const S = clamp(44 * z + 16, 24, 40), q = new Path2D(iconPath(H.k === 'c' ? 'jerusalem-cross' : 'moon')); g.fillStyle = '#241812'; g.beginPath(); g.arc(X, Y - S * .5, S * .68, 0, 7); g.fill(); g.fillStyle = H.k === 'c' ? '#f6ecd2' : '#1d6a45'; g.beginPath(); g.arc(X, Y - S * .5, S * .6, 0, 7); g.fill(); g.save(); g.translate(X - S * .42, Y - S * .92); g.scale(S * .84 / 512, S * .84 / 512); g.fillStyle = H.k === 'c' ? '#a8232c' : '#f0d27a'; g.fill(q); g.restore(); } }
  if (showNames) { const s = clamp(11.5 + z * 7, 13, 21), hits: typeof busy = [...busy]; for (const i of [...order].sort((a, b) => (i2(b)) - (i2(a)))) { const p = P[i], X = sx(p.x), Y = sy(p.y) + s * .75; if (!on(X, Y)) continue; g.font = `700 ${s}px "Alegreya Sans",sans-serif`; const w = g.measureText(p.name).width / 2 + 2, r: [number, number, number, number] = [X - w, Y - s * .5, X + w, Y + s * .5]; if (i !== sel && hits.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] - 3 && r[3] > q[1])) continue; hits.push(r); text(p.name, X, Y, '#241812', 'rgba(250,240,214,.92)', 4); } }
  const fade = clamp((.535 - z) / .03, 0, 1);
  if (fade > 0 && (mode === 'state' || mode === 'dip')) { const lab = labels.map(l => { let f = 100; g.font = `700 100px ${FONT}`; const k = l.text.length > 6 ? 4 : 10; g.letterSpacing = k + 'px'; const w = g.measureText(l.text).width; f = Math.min(l.len * z / w * 100, l.hgt * z); return { l, f: clamp(f, 0, 58), k }; });
    // Napis za duży dla swojej ziemi maleje, a gdy i to nie pomaga, czeka na przybliżenie.
    const taken: [number, number, number][] = [];
    for (const { l, f, k } of lab.sort((a, b) => b.f - a.f)) { const F = Math.max(f, 11), X = sx(l.x), Y = sy(l.y); if (f < 6.5 || !on(X, Y, 300)) continue; g.font = `700 ${F}px ${FONT}`; g.letterSpacing = k * F / 100 + 'px'; const m = g.measureText(l.text).width / 2, n = Math.ceil(m / F), dots = Array.from({ length: 2 * n + 1 }, (_, i) => { const u = m * (i / n - 1); return [X + u * Math.cos(l.ang), Y + u * Math.sin(l.ang), F * .5] as [number, number, number]; }); if (dots.some(d => taken.some(t => Math.hypot(t[0] - d[0], t[1] - d[1]) < t[2] + d[2]))) continue; taken.push(...dots); g.save(); g.translate(X, Y); g.rotate(l.ang); g.globalAlpha = fade; text(l.text, 0, 0, '#1d120c', 'rgba(255,246,222,.80)', Math.max(3, F * .11)); g.restore(); } g.letterSpacing = '0px'; }
  expedition(); troops(on);
}
const i2 = (i: number) => (i === sel ? 1e6 : 0) + (fac(game.owner[i])?.capital === P[i].name ? 5e3 : 0) + P[i].pop;

textures();
// ---------- interfejs ----------
const stat = (icon: Parameters<typeof iconSvg>[0], v: string, l: string) => `<div class="stat">${iconSvg(icon)}<b>${v}</b><small>${l}</small></div>`;
function show(s: typeof screen) { screen = s; document.body.dataset.screen = s; for (const id of ['title', 'pick', 'play']) $(id).hidden = id !== s; closePanel(); if (s === 'title') { $('cont').hidden = !revive(store.get('auto')); } dirty = true; }
function chooser() {
  $('shields').innerHTML = FACTIONS.filter(f => f.hard).map(f => `<button data-f="${f.id}" aria-label="${f.name}" aria-pressed="${f.id === pick}">${armsSvg(f.id)}</button>`).join(''); card();
}
function card() {
  const f = fac(pick)!, l = lands(game, pick), b = budget(game, pick);
  theme(pick, f.color); $('pcard').innerHTML = `${vista(pick, f.color)}<div class="who"><img src="${face(pick)}" alt=""><div><h2>${f.name}</h2><p class="ruler">${C.rulerName(game, pick)}, ${f.title}</p></div></div><div class="stats">${stat('castle', String(l.length), 'prowincje')}${stat('village', num(people(game, pick)) + ' tys.', 'ludność')}${stat('coins', num(b.income), 'dochód')}</div><p><b>${f.trait!.split(': ')[0]}.</b> ${f.trait!.split(': ')[1][0].toUpperCase() + f.trait!.split(': ')[1].slice(1)}.</p><p><b>Formacja.</b> ${UNITS[eliteOf(pick)].name}.</p><p><b>Cel.</b> ${f.goal}.</p><p><b>Trudność.</b> ${['', 'łatwa', 'średnia', 'trudna'][f.hard!]}</p>`;
  for (const e of document.querySelectorAll<HTMLElement>('#shields button')) { const on = e.dataset.f === pick; e.setAttribute('aria-pressed', String(on)); if (on) e.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
}
function hud() {
  const f = fac(game.player)!, b = budget(game, f.id);
  if ($('panel').hidden) theme(f.id, f.color); $('me').innerHTML = armsSvg(f.id); $('me').setAttribute('aria-label', f.name); $('year').textContent = String(game.year);
  $('gold').innerHTML = `${iconSvg('coins')}<b>${num(game.gold[f.id])}</b><em class="${b.net < 0 ? 'neg' : ''}">${b.net < 0 ? '−' : '+'}${num(Math.abs(b.net))}</em>`; $('folk').innerHTML = `${iconSvg('village')}<b>${num(people(game, f.id))} tys.</b>`; $('host').innerHTML = `${iconSvg('crossed-swords')}<b>${num(G.armed(game, f.id))}</b>`;
  $<HTMLButtonElement>('next').disabled = game.year >= game.end || !!game.over;
}
function openPanel(html: string, id = '') { const f = fac(id); $('pbody').innerHTML = (f ? vista(id, f.color) : '') + html; const t = f ?? fac(game.player); if (t) theme(t.id, t.color); $('panel').hidden = false; $('toast').hidden = true; $('pbody').scrollTop = 0; }
function closePanel() { $('panel').hidden = true; pickArmy(-1); if (sel >= 0) { sel = -1; view?.select(-1); dirty = true; } }
function openProv(i: number) {
  pickArmy(-1); if (sel !== i) { tab = 'info'; reveal(i); } sel = i; view.select(i); dirty = true; const p = P[i], f = fac(game.owner[i]), h = game.harvest[i];
  openPanel(`<header>${armsSvg(f?.id ?? 'none')}<div><h2>${p.name}</h2><p>${f ? `<button class="link" data-land="${f.id}">${f.name}</button>` : game.nob.reb[i] ? `buntownicy, <button class="link" data-land="${game.nob.reb[i]}">${fac(game.nob.reb[i])!.name}</button>` : L.liege(game, i) ? `lenno, senior: <button class="link" data-land="${L.liege(game, i)}">${fac(L.liege(game, i))!.name}</button>` : 'ziemia niezależna'}</p></div></header><div class="stats">${stat('village', num(game.pop[i]) + ' tys.', 'ludność')}${stat('coins', num(provIncome(game, i)), 'dochód')}${stat('white-tower', game.fort[i] ? String(game.fort[i]) : 'brak', 'forteca')}</div>${holdBox(i)}${fiefBox(i)}${provWar(i)}
  <dl><dt>Teren</dt><dd>${TERRAIN[p.terrain][0]}</dd><dt>Żyzność</dt><dd><span class="pips">${'<i></i>'.repeat(p.fert)}${'<i class="o"></i>'.repeat(5 - p.fert)}</span></dd><dt>Towar</dt><dd>${p.good}</dd><dt>Wiara</dt><dd>${FAITH[p.faith][0]}</dd><dt>Port</dt><dd>${p.port ? 'jest' : 'brak'}</dd><dt>Pogoda</dt><dd>${([0, 1, 2] as const).map(q => `${Z.SEASON[q]}: ${WX[Z.weather(game, i, q)].name}`).join(', ')}</dd><dt>Zbiory</dt><dd>${h < .82 ? 'nieurodzaj' : h > 1.2 ? 'obfite' : 'zwykłe'}</dd><dt>Sąsiedzi</dt><dd>${p.adj.length ? p.adj.map(a => `<button class="link" data-prov="${a}">${P[a].name}</button>`).join(', ') : 'tylko morze'}</dd></dl>`, f?.id);
}
function openLand(id: string) {
  const f = fac(id)!, l = lands(game, id), b = budget(game, id), r = ranking(game), k = r.findIndex(q => q.f.id === id) + 1; pickArmy(-1); if (sel >= 0) { sel = -1; view.select(-1); }
  openPanel(`<header><img class="face" src="${face(id)}" alt="">${armsSvg(id)}<div><h2>${f.name}</h2><p>${C.rulerName(game, id)}, ${C.rulerTitle(game, id)}</p></div></header><div class="stats">${stat('castle', String(l.length), 'prowincje')}${stat('village', num(people(game, id)) + ' tys.', 'ludność')}${stat('laurel-crown', k + '.', 'miejsce')}</div>${id === game.player ? tutBox() : ''}${landWar(id)}${goalBox(id)}
  <dl>${f.trait ? `<dt>Cecha</dt><dd>${f.trait}</dd>` : ''}<dt>Wiara</dt><dd>${FAITH[f.faith][0]}</dd><dt>Skarbiec</dt><dd>${num(game.gold[id])} grzywien</dd><dt>Dochód</dt><dd>+${num(b.income)} rocznie</dd><dt>Sprawność danin</dt><dd>${Math.round((G.HOLD[id] ?? 1) * 100)}%</dd>${b.trade ? `<dt>Umowy handlowe</dt><dd>+${num(b.trade)}</dd>` : ''}${b.feud ? `<dt>${b.feud > 0 ? 'Daniny wasali i lenn' : 'Danina dla seniora'}</dt><dd>${b.feud > 0 ? '+' : '−'}${num(Math.abs(b.feud))}</dd>` : ''}${b.trib ? `<dt>Trybuty</dt><dd>${b.trib > 0 ? '+' : '−'}${num(Math.abs(b.trib))}</dd>` : ''}<dt>Dwór</dt><dd>−${num(b.court)}</dd><dt>Twierdze</dt><dd>−${num(b.forts)}</dd><dt>Żołd</dt><dd>−${num(b.army)}</dd><dt>Flota</dt><dd>−${num(b.fleet)}</dd>${b.waste ? `<dt>Kradzież i hojność</dt><dd>−${num(b.waste)}</dd>` : ''}<dt>Ludzie pod bronią</dt><dd>${num(G.armed(game, id))}</dd><dt>Ziemie</dt><dd>${l.map(i => `<button class="link" data-prov="${i}">${P[i].name}</button>`).join(', ')}</dd></dl>`, id); dirty = true;
}
function openRank() { openPanel(`<header><div><h2>Potęgi świata</h2><p>Rok ${game.year}. Prestiż liczy się z ziem, ludności, dochodu i wojska.</p></div></header><ol class="rank">${ranking(game).filter(r => r.n).map(r => `<li${r.f.id === game.player ? ' class="me"' : ''}><button data-land="${r.f.id}">${armsSvg(r.f.id)}<span>${r.f.name}</span><small>${r.n} prow.</small><b>${num(r.score)}</b></button></li>`).join('')}</ol>`); }
function openMenu() {
  const slots = [1, 2, 3, 4, 5].map(n => [n, revive(store.get('slot' + n))] as const);
  openPanel(`<header><div><h2>Kronika</h2><p>Gra zapisuje się sama po każdej turze.</p></div></header><div class="slots">${slots.map(([n, s]) => `<div>${s ? armsSvg(s.player) : armsSvg('none')}<span>${s ? `<b>${fac(s.player)!.name}</b> rok ${s.year}` : 'Puste miejsce'}</span><button data-save="${n}">Zapisz</button>${s ? `<button data-load="${n}">Wczytaj</button>` : ''}</div>`).join('')}</div><div class="row"><button data-act="title">Ekran tytułowy</button><button data-snd="m" aria-pressed="${audio.music}">Muzyka: ${audio.music ? 'gra' : 'wyłączona'}</button><button data-snd="s" aria-pressed="${audio.sfx}">Dźwięki: ${audio.sfx ? 'są' : 'wyłączone'}</button></div><p class="fine">Mapa: Natural Earth. Figury herbów i ikony: Game-icons.net, licencja CC BY 3.0. Kroje: Grenze Gotisch i Alegreya Sans, licencja OFL. Rzeźba terenu: Terrain Tiles (Mapzen), dane ArcticDEM, DGM Österreich, EU-DEM Copernicus, ETOPO1 NOAA, © Kartverket, © Environment Agency 2015, USGS. Modele postaci: MakeHuman, CC0.</p>`);
}
let toastT = 0, warned = 0;
function toast(s: string) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(toastT); toastT = window.setTimeout(() => $('toast').hidden = true, 3800); }
function play(s: State) { game = s; show('play'); recolor(); hud(); flyTo(game.player); }
function next() {
  if (game.over) { openPanel(`<header>${armsSvg(game.player)}<div><h2>${game.over === 'lost' ? 'Koniec rodu' : 'Hegemon'}</h2><p>${game.over === 'lost' ? 'Straciłeś ostatnią ziemię.' : 'Masz 35 prowincji i stolice dwóch rywali.'}</p></div></header>`); hud(); return; }
  if (game.year >= game.end || game.over) return; if (game.ev.now && warned !== game.year) { warned = game.year; yearReport(); $('pbody').scrollTop = 0; toast('Czeka decyzja. Zakończ rok jeszcze raz, jeśli nie chcesz jej podjąć.'); return; } pickArmy(-1); game = endTurn(game); { const w = game.log.join(' '); sfx(/Umiera/.test(w) ? 'bell' : /Bunt!|Wojna domowa|splądrowana|klątw|pada po/.test(w) ? 'bad' : /zwycięża|Krok do celu|Cel dziejowy/.test(w) ? 'win' : game.ev.now ? 'event' : 'year'); } const ok = store.set('auto', game); recolor(); hud();
  if (sel >= 0) openProv(sel);
  toast(game.year >= game.end ? `Rok ${game.year}. Koniec kampanii. Twoje miejsce: ${ranking(game).findIndex(r => r.f.id === game.player) + 1}.` : !ok ? 'Nie udało się zapisać gry w pamięci telefonu.' : game.log.slice(0, 2).join(' ') || game.dip.news[0] || `Rok ${game.year} minął spokojnie.`);
  if (game.over) { openPanel(`<header>${armsSvg(game.player)}<div><h2>${game.over === 'lost' ? 'Koniec rodu' : 'Hegemon'}</h2><p>${game.over === 'lost' ? `${fac(game.player)!.name} traci ostatnią ziemię w ${game.year} r.` : `Masz ${lands(game, game.player).length} prowincji i stolice dwóch rywali. Wygrywasz w ${game.year} r.`}</p></div></header>`); return; }
  if (game.year >= game.end) openRank(); else if (sel < 0 && (game.dip.offers.length || game.ev.now || game.log.length > 1 || game.rel.host?.y === game.year && F.sworn(game.rel.host.k, game.player) || game.log.some(l => /Wojna domowa|wojn[ęy] domow|Umiera|Przewr|Spisek|Bunt|Krok do celu|Cel dziejowy|Mongoł|Krucjata|Dżihad|Papież|buntownik/.test(l)) || game.nob.ask || game.nob.plot[game.player]?.y === game.year || game.rep.some(r => r.f.includes(game.player)) || game.dip.news.some(n => n.includes(fac(game.player)!.name)))) yearReport();
}

// ---------- armie na mapie ----------
const ARM_IMG = new Map<string, HTMLImageElement>();
const armsImg = (id: string) => { let m = ARM_IMG.get(id); if (!m) { m = new Image(); m.onload = () => dirty = true; m.src = 'data:image/svg+xml,' + encodeURIComponent(armsSvg(id, 'width="100" height="121"')); ARM_IMG.set(id, m); } return m; };
/** Święta wojna w drodze: szlak od głównego uczestnika do celu i chorągiew w miejscu, gdzie jest teraz wojsko. */
function hostSpot(): { x: number; y: number; a: [number, number]; b: [number, number]; m: [number, number] } | null {
  const h = game.rel.host; if (!h) return null; const f = F.joined(h).find(q => G.lands(game, q).length), start = f ? P.findIndex(p => p.name === fac(f)!.capital) : P.findIndex(p => p.name === (h.k === 'c' ? 'Rzym' : 'Damaszek')); if (start === h.at || start < 0) return null;
  const A = P[start], B = P[h.at], a: [number, number] = [A.x, A.y], b: [number, number] = [B.x, B.y], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m: [number, number] = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * .13, (a[1] + b[1]) / 2 - Math.abs(b[0] - a[0]) * .13], t = game.year < h.go ? Math.min(.04, 60 / d) : game.year === h.go ? .55 : .96, u = 1 - t; return { a, b, m, x: u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], y: u * u * a[1] + 2 * u * t * m[1] + t * t * b[1] };
}
function expedition() {
  const h = game.rel.host, q = screen === 'play' && h ? hostSpot() : null; if (!q || !h) return; const col = h.k === 'c' ? '#a8232c' : '#1d6a45'; g.save(); g.lineCap = 'round'; for (const [w, c] of [[7, 'rgba(255,244,214,.75)'], [3.4, col]] as const) { g.lineWidth = w; g.strokeStyle = c; g.setLineDash([2, 11]); g.beginPath(); g.moveTo(sx(q.a[0]), sy(q.a[1])); g.quadraticCurveTo(sx(q.m[0]), sy(q.m[1]), sx(q.b[0]), sy(q.b[1])); g.stroke(); } g.restore(); if (game.year > h.go) return;
  const X = sx(q.x), Y = sy(q.y), S = clamp(34 * cam.z + 24, 30, 44), sail = provAt(q.x, q.y) === 255, n = F.hostMen(h), p = new Path2D(iconPath(sail ? 'drakkar' : h.k === 'c' ? 'jerusalem-cross' : 'moon')); g.fillStyle = '#241812'; g.beginPath(); g.arc(X, Y, S * .66, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(X, Y, S * .58, 0, 7); g.fill(); g.save(); g.translate(X - S * .4, Y - S * .4); g.scale(S * .8 / 512, S * .8 / 512); g.fillStyle = '#fff0cc'; g.fill(p); g.restore();
  g.font = '700 13px "Alegreya Sans",sans-serif'; const t = game.year < h.go ? `zbiórka${n ? `, ${n.toLocaleString('pl-PL')} ludzi` : ''}` : `${n.toLocaleString('pl-PL')} ludzi`, w = g.measureText(t).width / 2 + 6; g.fillStyle = '#fff4e0'; g.strokeStyle = '#241812'; g.lineWidth = 1.6; g.fillRect(X - w, Y + S * .62, w * 2, 18); g.strokeRect(X - w, Y + S * .62, w * 2, 18); g.fillStyle = '#241812'; g.fillText(t, X, Y + S * .62 + 9.500);
}
const G_at = (id: number) => game.armies.find(a => a.id === id)?.at ?? -1;
const mineArmy = () => game.armies.find(a => a.id === army && a.f === game.player);
function pickArmy(id: number) { if (army === id) return; army = id; unit = -1; const a = mineArmy(); range = a ? G.reach(game, a) : new Map(); dirty = true; }
const RCOL: Record<Go['kind'], string> = { move: '#ffd45e', fight: '#e2502f', siege: '#ff9a3c', war: '#fff4e0' };
function troops(on: (x: number, y: number, m?: number) => boolean) {
  badges = []; if (screen !== 'play') return; const z = cam.z, k = clamp(.55 + z * .8, .62, 1.05);
  const by = new Map<number, Army[]>(); for (const a of game.armies) if (z > .3 || a.f === game.player || a.siege !== null) by.set(a.at, [...by.get(a.at) ?? [], a]);
  for (const [i, l] of by) l.forEach((a, n) => {
    const X = sx(P[i].x) + (30 + n * 34) * k, Y = sy(P[i].y) - 26 * k; if (!on(X, Y)) return; const w = 26 * k, h = w * 1.21, s = Math.round(men(a.units) / 100) / 10; badges.push({ x: X, y: Y + 4, id: a.id });
    g.strokeStyle = '#241812'; g.lineWidth = 3; g.beginPath(); g.moveTo(X, Y - h * .7); g.lineTo(X, Y + h * .85); g.stroke(); if (a.id === army) { g.fillStyle = '#ffd45e'; g.beginPath(); g.arc(X, Y, w * .86, 0, 7); g.fill(); g.lineWidth = 2; g.stroke(); }
    const im = armsImg(a.f || 'none'); if (im.complete && im.naturalWidth) g.drawImage(im, X - w / 2, Y - h / 2, w, h); const t = s.toLocaleString('pl-PL', { minimumFractionDigits: 1 }), f = Math.max(12, 13 * k); g.font = `700 ${f}px "Alegreya Sans",sans-serif`; const W = g.measureText(t).width / 2 + 5; g.fillStyle = a.f === game.player && a.mp > 0 ? '#ffd45e' : '#fff4e0'; g.fillRect(X - W, Y + h * .45, W * 2, f + 3); g.lineWidth = 1.6; g.strokeRect(X - W, Y + h * .45, W * 2, f + 3); g.fillStyle = '#241812'; g.fillText(t, X, Y + h * .45 + f / 2 + 2);
    if (a.siege !== null) { const p = new Path2D(iconPath('primitive-torch')), S = 24 * k; g.save(); g.translate(sx(P[i].x) - 34 * k, sy(P[i].y) - 38 * k); g.scale(S / 512, S / 512); g.lineWidth = 70; g.strokeStyle = '#241812'; g.stroke(p); g.fillStyle = '#ff9a3c'; g.fill(p); g.restore(); }
  });
  // Floty: gracza i jego wrogów, a także każda, która prowadzi blokadę.
  if (z > .16) for (const q of FACTIONS) { const n = game.ships[q.id] ?? 0, tg = Z.targets(game, q.id); if (!n || !(q.id === game.player || tg.length || game.player && G.atWar(game, q.id, game.player))) continue;
    const mine = P.flatMap((p, i) => game.owner[i] === q.id && p.port ? [i] : []), spots = tg.length ? tg.flatMap(t => { const l = P.flatMap((p, i) => game.owner[i] === t && p.port ? [i] : []); return l.sort((a, b) => Math.min(...mine.map(m => G.dist(m, a))) - Math.min(...mine.map(m => G.dist(m, b)))).slice(0, 1); }) : mine.slice(0, 1);
    for (const i of spots) { const [wx, wy] = offshore(i), X = sx(wx), Y = sy(wy), W = 66 * k; if (!on(X, Y)) continue; g.drawImage(shipSprite(q.id, q.color), X - W / 2, Y - W * .62, W, W * 220 / 240); const f = Math.max(11, 12 * k), t = String(Math.max(1, Math.round(n / spots.length))); g.font = `700 ${f}px "Alegreya Sans",sans-serif`; g.lineWidth = 3; g.strokeStyle = '#241812'; g.strokeText(t, X, Y + W * .34); g.fillStyle = '#fff4e0'; g.fillText(t, X, Y + W * .34); } }
  // Kotwica w czerwonym kole: port pod blokadą.
  if (game.block && Object.keys(game.block).length && z > .22) P.forEach((p, i) => { if (!p.port || !Z.blocked(game, game.owner[i])) return; const X = sx(p.x) - 26 * k, Y = sy(p.y) + 20 * k, S = 19 * k; if (!on(X, Y)) return; g.fillStyle = '#241812'; g.beginPath(); g.arc(X, Y, S * .72, 0, 7); g.fill(); g.fillStyle = '#a8232c'; g.beginPath(); g.arc(X, Y, S * .62, 0, 7); g.fill(); g.save(); g.translate(X - S * .42, Y - S * .42); g.scale(S * .84 / 512, S * .84 / 512); g.fillStyle = '#fff0cc'; g.fill(new Path2D(iconPath('anchor'))); g.restore(); });
}

// ---------- panele wojny i budowy ----------
const pips = (n: number, m: number) => `<span class="pips">${'<i></i>'.repeat(n)}${'<i class="o"></i>'.repeat(m - n)}</span>`;
const count = (u: Unit[]) => ALLT.map(t => [t, men(u.filter(q => q.t === t))] as const).filter(q => q[1]);
const plural = (n: number, a: string, b: string, c: string) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const BIC: Record<BId, Parameters<typeof iconSvg>[0]> = { folw: 'windmill', targ: 'shop', port: 'anchor', kop: 'mine-wagon', kosz: 'barracks', luk: 'archery-target', staj: 'horseshoe', mach: 'trebuchet', swia: 'church', kanc: 'scroll-quill', uni: 'open-book', dzielo: 'byzantin-temple', mury: 'stone-wall' };
function provWar(i: number) {
  const o = game.owner[i], own = o === game.player && !!o, here = game.armies.filter(a => a.at === i), bes = G.besieger(game, i);
  const list = here.map(a => `<button class="arow" data-army="${a.id}">${armsSvg(a.f || 'none')}<span>${a.f === game.player ? 'Twoja armia' : 'Armia: ' + who(a)}${a.siege !== null ? ', oblega' : ''}</span><b>${num(men(a.units))}</b></button>`).join('');
  const why = own ? G.unrestWhy(game, i).map(([n, v]) => `${n} ${v > 0 ? '+' : '−'}${Math.abs(v)}`).join(', ') : '';
  let h = list + (own ? `<div class="seg tabs"><button data-tab="info" aria-pressed="${tab === 'info'}">Przegląd</button><button data-tab="build" aria-pressed="${tab === 'build'}">Budowa</button><button data-tab="rec" aria-pressed="${tab === 'rec'}">Zaciąg</button></div>` : '');
  if (own && tab === 'build') { const q = game.bq[i], used = Object.keys(game.bld[i]).filter(b => b !== 'dzielo').length; h += `<p class="note">${q ? `W budowie: ${G.BUILD[q.b].name.toLowerCase()}, gotowe za ${q.left} ${plural(q.left, 'rok', 'lata', 'lat')}.` : `Zajęte miejsca: ${used} z ${G.slots(i)}. Mury i wielkie dzieło nie zajmują miejsca.`}</p><div class="blist">${G.BIDS.filter(b => !['brak dostępu do morza', 'brak złóż'].includes(G.buildBlock({ ...game, bq: P.map(() => null) }, i, b))).map(b => { const bl = G.buildBlock(game, i, b), L = G.lvl(game, i, b); return `<button data-build="${b}"${bl ? ' disabled' : ''}>${iconSvg(BIC[b])}<span><b>${G.BUILD[b].name}</b>${pips(L, b === 'mury' ? 5 : 3)}<small>${bl && bl !== 'trwa inna budowa' ? bl[0].toUpperCase() + bl.slice(1) + '. ' : ''}${G.BUILD[b].hint}</small></span><em>${G.buildCost(game, i, b)}</em></button>`; }).join('')}</div>`; }
  if (own && tab === 'rec') { const n = G.recruiting(game, i); h += `<p class="note">Zaciąg w tym roku: ${n} z ${G.recruitCap(game, i)}. Oddziały po 250 ludzi staną do służby za rok.</p><div class="blist">${([eliteOf(o), ...UTS] as UT[]).map(t => { const bl = G.recruitBlock(game, i, t), q = game.rq.filter(r => r.p === i && r.t === t).length; return `<div class="ur${UNITS[t].only ? ' elite' : ''}"><button data-rec="${t}"${bl ? ' disabled' : ''}><img src="${portrait(t, fac(o)!.color)}" alt=""><span><b>${UNITS[t].name}</b><small>${bl && bl !== 'limit zaciągu na ten rok' ? bl[0].toUpperCase() + bl.slice(1) + '.' : UNITS[t].hint} Żołd ${UNITS[t].up}.</small></span><em>${G.unitCost(o, t)}</em></button>${q ? `<button class="un" data-unrec="${t}" aria-label="Cofnij zaciąg: ${UNITS[t].name}">${q} ✕</button>` : ''}</div>`; }).join('')}</div>`; }
  return h + `<dl class="war"><dt>Załoga</dt><dd>${num(game.gar[i])}</dd>${bes ? `<dt>Oblężenie</dt><dd>${who(bes)}, ${Math.round(Math.min(1, bes.siege!) * 100)}%</dd>` : ''}${o ? `<dt>Niepokój</dt><dd>${game.unrest[i]} na 100${why ? `<small>${why}</small>` : ''}</dd>` : ''}</dl>`;
}
function landWar(id: string) {
  if (id === game.player) { const c = G.shipCost(id), ld = C.load(game, id), mx = G.shipMax(game, id), en = G.enemies(game, id); return `<div class="two"><button data-act="court">${iconSvg('crown')}<span><b>Ród i dwór</b><small>Brzemię ${ld} na 100</small></span></button><button data-act="forge">${iconSvg('crossed-swords')}<span><b>Ulepszenia wojsk</b><small>${game.work[id] ? `${UPS[id][game.work[id].i].name}, ${game.work[id].left} l.` : `Gotowe: ${game.up[id].length} z 3`}</small></span></button>${id === 'pap' ? '' : `<button data-act="nobles">${iconSvg('imperial-crown')}<span><b>Możni</b><small>${nobleLine(id)}</small></span></button>`}<button data-act="faith">${iconSvg(F.isMus(id) ? 'samara-mosque' : 'church')}<span><b>${F.isCat(id) ? 'Wiara i Rzym' : 'Wiara'}</b><small>${faithLine(id)}</small></span></button><button data-act="lore"${id === 'pap' ? '' : ' class="full"'}>${iconSvg('astrolabe')}<span><b>Odkrycia</b><small>${loreLine(id)}</small></span></button></div>${L.fiefs(game, id).length ? `<p class="note">Lenna: ${L.fiefs(game, id).map(i => `<button class="link" data-prov="${i}">${P[i].name}</button> (${Math.round(game.fief![i].v)})`).join(', ')}. W nawiasie wierność.</p>` : ''}<div class="seg tabs" role="group" aria-label="Podatek">${G.TAX.map((t, i) => `<button data-tax="${i}" aria-pressed="${game.tax[id] === i}">${t.name} podatek</button>`).join('')}</div>${mx ? `<div class="row ships">${iconSvg('drakkar')}<span>Statki: <b>${game.ships[id]}</b> z ${mx}</span><button data-act="ship"${game.ships[id] >= mx || game.gold[id] < c ? ' disabled' : ''}>Buduj za ${c}</button></div>` : ''}${Z.blocked(game, id) ? `<p class="note"><b class="lose">Twoje porty blokuje: ${Z.blockers(game, id).map(q => fac(q)!.name).join(', ')}.</b> Handel morski spada. Rozbuduj flotę.</p>` : ''}${en.length ? `<p class="note">Wojna: ${en.map(e => `<button class="link" data-land="${e}">${fac(e)!.name}</button>`).join(', ')}.</p>` : ''}`; }
  return charBox(id) + fleetBox(id) + envoy(id);
}
/** Blokada portów wroga jako rozkaz dla całej floty. */
function fleetBox(t: string) {
  const f = game.player; if (!G.atWar(game, f, t)) return ''; const on = Z.targets(game, f).includes(t), no = Z.blockStop(game, f, t); if (no === 'wróg nie ma portów') return '';
  return `<div class="dips"><button data-block="${t}"${!on && no ? ' disabled' : ''}><b>${on ? 'Zdejmij blokadę portów' : 'Blokuj porty'}</b><small>${on ? 'Handel wroga morzem jest zdławiony. Flota może zostać zaatakowana.' : no ? `Nie teraz: ${no}. Statki: ${game.ships[f]} do ${game.ships[t]}.` : `Handel portów −55%, oblegane porty bez zapasów. Koszt: ${game.ships[f]} grzywien rocznie.`}</small></button></div>`;
}
/** Przesuwa mapę, gdy panel zasłania wskazane miejsce. */
function reveal(i: number) { const X = sx(P[i].x), Y = sy(P[i].y), right = wide() ? vw - 400 : vw - 30, low = wide() ? vh - 90 : vh * .38; if (X > 40 && X < right && Y > 90 && Y < low && !fly) return; const z = Math.max(cam.z, .42); fly = { x: P[i].x + (wide() ? 190 / z : 0), y: P[i].y + (wide() ? 0 : vh * .25 / z), z }; }
const SEC = ['Lewe skrzydło', 'Środek', 'Prawe skrzydło', 'Odwód'];
function openArmy(id: number) {
  const a = game.armies.find(q => q.id === id); if (!a) { closePanel(); return; } if (sel >= 0) { sel = -1; view.select(-1); } if (army !== id) { pickArmy(id); reveal(a.at); }
  const f = fac(a.f) ?? { name: who(a), color: '#6f6658' }, mine = a.f === game.player, n = men(a.units), sup = G.supply(game, a.at, a.f), my = mineArmyNear(a), sc = mine ? 2 : my ? G.scouting(my, a) : 0;
  const head = `<header>${armsSvg(a.f || 'none')}<div><h2>${a.name}</h2><p>${mine ? 'Twój dowódca' : f.name}, <button class="link" data-prov="${a.at}">${P[a.at].name}</button></p></div></header><div class="stats">${stat('crossed-swords', num(n), 'ludzi')}${stat('laurel-crown', a.skill + ' z 5', 'dowodzenie')}${stat('coins', num(G.unitUp(a.units)), 'żołd')}</div>`;
  if (!mine) { openPanel(head + (sc ? `<dl>${count(a.units).map(([t, m]) => `<dt>${UNITS[t].name}</dt><dd>${num(m)}</dd>`).join('')}</dl>` : '<p class="note">Skład nieznany. Lekka jazda w pobliżu go rozpozna.</p>')); return; }
  const kinds = new Set([...range.values()].map(q => q.kind)), hint = a.siege !== null ? `Oblężenie: ${Math.round(Math.min(1, a.siege) * 100)}%, co rok +${Math.round(G.siegeRate(game, a) * 100)}%.${a.siege ? '' : ' Szturm możliwy za rok.'}` : range.size ? `Dotknij prowincji w kółku, by wydać rozkaz.` : 'Ta armia skończyła marsz w tym roku.';
  const key = [...kinds].map(k => `<span><i style="background:${RCOL[k]}"></i>${{ move: 'marsz', fight: 'bitwa', siege: 'oblężenie', war: 'wymaga wojny' }[k]}</span>`).join('');
  openPanel(`${head}<p class="note">${hint}${n > sup ? ` <b>Głód:</b> ta ziemia wyżywi ${num(sup)}.` : ''}</p>${key ? `<div class="key">${key}</div>` : ''}${a.siege !== null ? siegeCard(a) : ''}
  <div class="secs">${SEC.map((s, i) => `<div><small>${s}</small><div>${a.units.map((u, j) => u.s === i ? `<button data-unit="${j}" aria-pressed="${j === unit}" aria-label="${UNITS[u.t].name}, ${u.n} ludzi"><img src="${portrait(u.t, f.color)}" alt=""><b>${u.n}</b></button>` : '').join('') || '<em>pusto</em>'}</div></div>`).join('')}</div>
  ${unit >= 0 && a.units[unit] ? `<div class="umenu"><p><b>${UNITS[a.units[unit].t].name}.</b> ${UNITS[a.units[unit].t].hint} Doświadczenie ${a.units[unit].x.toFixed(1).replace('.', ',')} z 3.</p><div class="row">${SEC.map((s, i) => i === a.units[unit].s ? '' : `<button data-sec="${i}">${s}</button>`).join('')}<button data-act="disband">Rozpuść</button></div></div>` : ''}
  <h3>Dowodzi</h3><div class="tacs lead"><button data-lead="0" aria-pressed="${a.who === undefined}">${a.who === undefined ? a.name : 'Najemny wódz'}</button>${C.leaders(game, a.f).slice(0, 5).map(p => `<button data-lead="${p.id}" aria-pressed="${a.who === p.id}">${C.fullName(p)}<small>${C.relation(game, p)}, wojna ${p.sk.war}</small></button>`).join('')}</div><p class="note">Członek rodu może zginąć w bitwie.</p>
  <h3>Taktyka</h3>${tactics(a)}<h3>Gdy wróg zaatakuje</h3><div class="tacs"><button data-act="stand" aria-pressed="${!a.avoid}">Przyjmij bitwę</button><button data-act="slip" aria-pressed="${!!a.avoid}">Unikaj bitwy</button></div>${a.avoid ? '<p class="note">Armia spróbuje się wycofać. Pomaga jazda, mgła i trudny teren, przeszkadza lekka jazda wroga. Porzuci oblężenie.</p>' : ''}<div class="row"><button data-act="split"${a.units.length < 2 || a.siege !== null ? ' disabled' : ''}>Podziel armię</button>${a.set ? '<button data-act="auto">Szyk domyślny</button>' : ''}</div>`); dirty = true;
}
/** Kto dowodzi: państwo albo buntownicy z jego wojny domowej. */
const who = (a: Army) => fac(a.f)?.name ?? (a.reb === game.player ? 'Buntownicy' : `Buntownicy (${fac(a.reb!)?.name ?? ''})`);
const pct = (v: number) => Math.round(v * 100) + '%', upper = (t: string) => t[0].toUpperCase() + t.slice(1);
function siegeCard(a: Army) {
  const i = a.at, dig = Z.digBlock(game, a), br = Z.bribeBlock(game, a), storm = !a.siege ? 'drabiny będą gotowe za rok' : a.mp < 0 ? 'jeden szturm na rok' : '', art = a.breach ? 'wylom' : a.way ? 'podkop' : 'glod', o = game.owner[i];
  return `<section class="holy"><div class="hs" style="background-image:url(${siegeImg(art)})"><h3>${a.breach ? 'Wyłom w murach' : a.way ? 'Kopiemy pod mury' : 'Pierścień wokół miasta'}</h3></div><div class="hb"><p>Załoga: ${num(game.gar[i])}. Mury: ${G.wallsNow(game, a).toFixed(1).replace('.', ',')} z ${game.fort[i]}.${P[i].port && o ? Z.blocked(game, o) ? ' Port zablokowany.' : (game.ships[a.f] ?? 0) <= (game.ships[o] ?? 0) ? ' <b class="lose">Miasto dostaje zapasy morzem.</b> Pomoże blokada portów.' : '' : ''}</p>
  <div class="tacs"><button data-act="starve" aria-pressed="${!a.way}">Tylko głodem</button><button data-act="dig" aria-pressed="${!!a.way}"${dig ? ' disabled' : ''}>Podkop<small>${dig ? upper(dig) : `${pct(Z.digOdds(game, a))} na rok`}</small></button></div>${a.way ? `<p class="note">Podkop kosztuje ${Z.DIG} grzywien rocznie i spowalnia głód o ćwierć. Wyłom obniża mury o 2. Machiny zwiększają szansę.</p>` : ''}
  <div class="dips"><button data-act="bribe"${br ? ' disabled' : ''}><b>Przekup straż: ${Z.bribeCost(game, i)} grzywien</b><small>${br ? upper(br) + '.' : `Szansa ${pct(Z.bribeOdds(game, a))}. Porażka zabiera połowę złota i ostrzega miasto.`}</small></button><button data-act="assault"${storm ? ' disabled' : ''}><b>Szturmuj mury</b><small>${storm ? upper(storm) + '.' : 'Pokaże szanse, zanim ruszysz.'}</small></button></div></div></section>`;
}
const tactics = (a: Army) => `<div class="tacs">${TAC.map(t => { const ok = canTac(a.units, t); return `<button data-tac="${t}" aria-pressed="${a.tac === t}"${ok ? '' : ' disabled'}>${TACS[t].name}${ok ? '' : `<small>${TACS[t].need}</small>`}</button>`; }).join('')}</div><p class="note">${TACS[a.tac].hint}</p>`;
const mineArmyNear = (foe: Army) => game.armies.filter(a => a.f === game.player && (a.at === foe.at || P[foe.at].adj.includes(a.at))).sort((x, y) => G.scouting(y, foe) - G.scouting(x, foe))[0];
function refresh() { recolor(); hud(); const a = mineArmy(); range = a ? G.reach(game, a) : new Map(); if (a) openArmy(a.id); else if (sel >= 0) openProv(sel); store.set('auto', game); dirty = true; }
/** Rozkaz dla armii: marsz, oblężenie, bitwa albo pytanie o wojnę. */
function order(a: Army, i: number) {
  const q = range.get(i)!; if (q.kind === 'war') { const o = L.holder(game, i), b = G.warBlock(game, a.f, o); openPanel(`<header>${armsSvg(o)}<div><h2>${P[i].name}</h2><p>${game.owner[i] ? 'To ziemia państwa' : 'To lenno państwa'} ${fac(o)!.name}. Wejście wymaga wojny albo prawa przemarszu.</p></div></header>${b ? `<p class="note">Trwa ${b}.</p>` : `${casusNote(o)}<div class="row"><button class="big" data-war="${o}">Wypowiedz wojnę</button></div>`}<div class="row"><button data-land="${o}">Dyplomacja</button><button data-army="${a.id}">Wróć do armii</button></div>`); return; }
  if (q.kind === 'fight') { const foe = G.foesAt(game, a.f, i).sort((x, y) => G.power(y.units) - G.power(x.units))[0]; preBattle(a, foe, i); return; }
  const o = G.march(game, a, i); toast(o.msg ?? (q.kind === 'siege' ? `${P[i].name}: oblężenie. Poddadzą się za ok. ${Math.max(1, Math.ceil(1 / G.siegeRate(game, a)))} ${plural(Math.max(1, Math.ceil(1 / G.siegeRate(game, a))), 'rok', 'lata', 'lat')}.` : `${a.name} staje w prowincji ${P[i].name}.`)); if (!game.armies.includes(a)) pickArmy(game.armies.find(x => x.f === game.player && x.at === i)?.id ?? -1); refresh(); if (o.msg || q.kind === 'siege') $('toast').hidden = false;
}

// ---------- dwór i ulepszenia ----------
const whoOf = (p: C.Person) => ({ id: p.id, age: C.ageOf(game, p), sex: p.sex, first: p.name === fac(p.f)!.ruler, rules: game.court.king[p.f] === p.id });
const face = (id: string) => { const k = C.king(game, id); return rulerImg(id, k && whoOf(k)); };
const word = (t: C.Trait, p: C.Person) => p.sex ? C.TRAITS[t].f : C.TRAITS[t].m;
const loadBar = (v: number) => `<div class="load"><b class="${v >= 50 ? 'lose' : ''}">${v}</b><div class="bar flat"><i style="left:0;width:${v}%;background:${v >= 75 ? '#b3202f' : v >= 50 ? '#e08a4a' : '#3f8f4a'}"></i></div></div>`;
function charBox(id: string) { const k = C.king(game, id); return k ? `<p class="note"><b>${k.tr.map((t, i) => i ? word(t, k).toLowerCase() : word(t, k)).join(', ')}.</b> Wiek: ${C.ageOf(game, k)}. Następca: ${C.ELECT.has(id) ? 'z wyboru' : (h => h ? `${h.name}, ${C.relation(game, h)}` : 'brak')(C.heirs(game, id)[0])}.</p>` : ''; }
function openCourt() {
  const s = game, f = s.player, k = C.king(s, f); if (!k) return; const v = C.load(s, f), hs = C.heirs(s, f), fam = C.family(s, f).filter(p => p !== k).sort((a, b) => (hs.indexOf(a) + 1 || 99) - (hs.indexOf(b) + 1 || 99)), ap = s.dip.ap, single = [k, ...hs].find(q => q.sp === undefined && C.ageOf(s, q) >= 16 && C.ageOf(s, q) < 60);
  openPanel(`<header><img class="face" src="${face(f)}" alt=""><div><h2>${C.fullName(k)}</h2><p>${C.rulerTitle(s, f)}, lat ${C.ageOf(s, k)}. <button class="link" data-land="${f}">${fac(f)!.name}</button></p></div></header>
  <div class="sk">${(Object.keys(C.SKILLS) as C.Skill[]).map(q => `<div title="${C.SKILLS[q][1]}"><b>${C.rule(s, f, q)}</b><small>${C.SKILLS[q][0]}</small></div>`).join('')}</div>
  <h3>Brzemię</h3>${loadBar(v)}<p class="note">${v >= 75 ? 'Władca jest na skraju. Umiejętności −2 i większe ryzyko śmierci.' : v >= 50 ? 'Władca jest przemęczony. Umiejętności −1.' : 'Czyny wbrew charakterowi zwiększają brzemię. Od 50 słabną umiejętności.'}</p>
  <dl>${k.tr.map(t => `<dt>${word(t, k)}</dt><dd><small>Ciąży: ${C.TRAITS[t].bad}. Pomaga: ${C.TRAITS[t].good}.</small></dd>`).join('')}</dl>
  <div class="dips"><button data-act="feast"${ap < 1 || v < 1 || s.gold[f] < C.FEAST ? ' disabled' : ''}><b>Uczta i łowy</b><small>${C.FEAST} grzywien i punkt kancelarii. Brzemię −25.</small></button>${single && f !== 'pap' ? `<button data-act="spouse"${ap < 1 ? ' disabled' : ''}><b>Ślub z rodem możnych</b><small>${C.fullName(single)}. Obcy dwór da więzy krwi: szukaj w dyplomacji.</small></button>` : ''}</div>
  ${heirBox(f)}<h3>Rodzina</h3><div class="fam">${fam.map(p => { const h = hs.indexOf(p), led = s.armies.find(a => a.who === p.id); return `<div${h === 0 ? ' class="heir"' : ''}><img src="${rulerImg(f, whoOf(p))}" alt=""><span><b>${C.fullName(p)}</b><small>${C.relation(s, p)}, ${C.ageOf(s, p)} l.${h === 0 ? ' <b>Następca.</b>' : ''}${led ? ` Dowodzi: ${P[led.at].name}.` : ''}</small><small>${p.tr.map(t => word(t, p).toLowerCase()).join(', ')}</small>${p.blood && N.lawOf(s, f) !== 'wyb' && s.nob.will[f] !== p.id && h > 0 ? `<button class="link" data-will="${p.id}"${ap < 1 ? ' disabled' : ''}>Wskaż na następcę</button>` : ''}</span><em>${p.sk.war}/${p.sk.gov}/${p.sk.dip}/${p.sk.int}</em></div>`; }).join('') || `<p class="note">${C.ELECT.has(f) ? 'Następcę wskaże wybór.' : 'Brak rodziny. Po śmierci władcy możni wybiorą nową dynastię.'}</p>`}</div>${fam.length ? '<p class="note">Liczby: wojna, zarząd, dyplomacja, intryga.</p>' : ''}`, f);
}
// ---------- możni ----------
const cap1 = (t: string) => t[0].toUpperCase() + t.slice(1);
function nobleLine(f: string) { const s = game, w = s.nob.war[f], p = s.nob.plot[f]; return w ? `<b class="lose">Wojna domowa: ${N.rebels(s, f).length} ${plural(N.rebels(s, f).length, 'ziemia', 'ziemie', 'ziem')} w buncie</b>` : p ? '<b class="lose">Spisek przeciw Tobie</b>' : s.nob.ask ? '<b class="lose">Ród czeka na odpowiedź</b>' : `Średnia wierność ${N.mood(s, f)} na 100`; }
const whoH = (h: N.House) => ({ id: 9000 + h.id * 7, age: game.year - h.born, sex: 0 as const, first: false, rules: false });
/** Prawo dziedziczenia i zapowiedź podziału ziem. */
function heirBox(f: string) {
  const s = game, law = N.lawOf(s, f), h = C.heirs(s, f)[0], sp = N.split(s, f), b = N.lawBlock(s, f), cut = sp.reduce((a, q) => a + provIncome(s, q.i) * .35, 0);
  return `<h3>Następstwo tronu</h3><dl><dt>Prawo</dt><dd>${N.LAWS[law][0]}<small>${N.LAWS[law][1]}</small></dd>${h ? `<dt>Następca</dt><dd>${C.fullName(h)}, ${C.ageOf(s, h)} l.${s.nob.will[f] === h.id ? '<small>Z Twojego wskazania.</small>' : ''}</dd>` : ''}</dl>
  ${sp.length ? `<div class="warn"><b>Gdy umrzesz, państwo się podzieli</b><ul>${sp.map(q => `<li><button class="link" data-prov="${q.i}">${P[q.i].name}</button>: ${q.p.name}</li>`).join('')}</ul><small>Dzielnice oddadzą o 35% mniej (razem ok. ${num(cut)} grzywien rocznie), a książęta mogą sięgnąć po tron. Zapobiega temu pierworodztwo.</small></div>` : ''}
  ${law === 'prim' || law === 'wyb' ? '' : `<div class="dips"><button data-act="law"${b || s.dip.ap < 1 ? ' disabled' : ''}><b>Wprowadź pierworodztwo za ${N.LAW_COST}</b><small>${b ? cap1(b) + '.' : 'Koniec podziałów i wyborów. Wierność rodów −12.'}</small></button></div>`}`;
}
function holdBox(i: number) { const q = game.nob.hold[i], o = game.owner[i], me = o === game.player; if (!q || !o) return ''; const h = q.k === 'h' ? N.house(game, q.id) : null, p = q.k === 'p' ? C.person(game, q.id) : null; return `<div class="hold">${h ? `<img src="${houseImg(h.id, h.f)}" alt="">` : p ? `<img src="${rulerImg(o, whoOf(p))}" alt="">` : ''}<span><b>${h ? `Lenno: ${h.head}` : `Dzielnica: ${p?.name ?? ''}`}</b><small>${h ? 'Skarb dostaje o 20% mniej.' : 'Skarb dostaje o 35% mniej.'}</small></span>${me ? `<button data-take="${i}"${q.k === 'p' && game.gold[o] < N.BUYOUT ? ' disabled' : ''}>${h ? 'Odbierz' : `Wykup za ${N.BUYOUT}`}</button>` : ''}</div>`; }
function civilBox(f: string) {
  const s = game, w = s.nob.war[f], p = s.nob.plot[f]; if (w) { const l = N.rebels(s, f), c = N.truceCost(s, f), z = N.peril(s, f); return `<div class="warn"><b>Wojna domowa od ${w.y} r.</b><p>O tron walczy ${w.name}. Odbij zbuntowane ziemie, zanim urośnie w siłę: ${l.map(i => `<button class="link" data-prov="${i}">${P[i].name}</button>`).join(', ')}.</p><p>${z ? `Ryzyko utraty tronu w tym roku: <b>${Math.round(z * 100)}%</b>.` : s.year - w.y < 3 ? 'Przez pierwsze trzy lata pretendent nie zdobędzie tronu.' : 'Buntownicy są za słabi, żeby zdobyć tron.'}</p><div class="row"><button data-act="settle"${s.gold[f] < c ? ' disabled' : ''}>Ugoda za ${c}</button></div><small>Ugoda zwraca ziemie, ale brzemię rośnie o 25.</small></div>`; }
  return p ? `<div class="warn"><b>Spisek od ${p.y} r.</b><p>Zmawiają się: ${p.by.map(i => N.house(s, i)?.head).filter(Boolean).join(', ')}. Bunt może wybuchnąć od ${p.y + 2} r. Podnieś ich wierność do ${N.ANGRY}, ucisz ich długiem lub sekretem albo postaw armię w ich siedzibach.</p></div>` : '';
}
const loyBar = (v: number) => `<div class="load"><b>${v}</b><div class="bar flat"><i style="left:0;width:${v}%;background:${v < N.ANGRY ? '#b3202f' : v < 50 ? '#c98a24' : '#3f8f4a'}"></i></div></div>`;
function openNobles() {
  const s = game, f = s.player, ap = s.dip.ap, g0 = s.gold[f], hs = N.houses(s, f), od = Math.round(N.spyOdds(s, f) * 100), b = (k: string, h: N.House, t: string, no: string, hint: string, free = false) => { const z = no || (!free && ap < 1 ? 'brak punktów kancelarii' : ''); return `<button data-noble="${k}" data-h="${h.id}"${z ? ' disabled' : ''}><b>${t}</b><small>${z ? cap1(z) + '.' : hint}</small></button>`; };
  openPanel(`<header>${armsSvg(f)}<div><h2>Możni</h2><p><button class="link" data-land="${f}">${fac(f)!.name}</button>, rody i ich wierność</p></div></header>${civilBox(f)}${s.nob.ask ? askCard() : ''}<p class="note">Rody poniżej ${N.ANGRY} spiskują. Punkty kancelarii: <span class="pips">${'<i></i>'.repeat(ap)}${'<i class="o"></i>'.repeat(X.AP - ap)}</span></p>
  ${hs.map(h => { const v = N.loyalty(s, h), i = N.landFor(s, h), w = N.loyWhy(s, h); return `<section class="house"><div class="hh"><img class="arm" src="${houseImg(h.id, f)}" alt=""><img class="face" src="${rulerImg(f, whoH(h))}" alt=""><div><h3>${h.head}</h3><small>pan: <button class="link" data-prov="${h.seat}">${P[h.seat].name}</button>, ${s.year - h.born} l.</small>${h.favor ? `<small>Jest Ci dłużny przysługę${h.favor > 1 ? ' (2)' : ''}.</small>` : ''}${h.secret ? '<small>Znasz jego sekret.</small>' : ''}${h.mute > s.year ? `<small>Siedzi cicho do ${h.mute} r.</small>` : ''}</div></div>${loyBar(v)}<p class="note">${s.nob.war[f]?.by.includes(h.id) ? '<b class="lose">Walczy po stronie pretendenta.</b> ' : ''}${w.length ? w.map(([n, q]) => `${n} ${sign(q)}`).join(', ') : 'Nie ma powodów do skarg.'}</p>
  <div class="dips duo">${b('gift', h, `Dary za ${N.GIFT}`, g0 < N.GIFT ? 'za mało grzywien' : '', 'Wierność +12.')}${b('land', h, 'Nadaj lenno', i < 0 ? 'brak wolnej ziemi' : '', i < 0 ? '' : `${P[i].name}. Wierność +24 i dług.`)}${b('spy', h, `Szpiedzy za ${N.SPY}`, h.secret ? 'sekret już znasz' : g0 < N.SPY ? 'za mało grzywien' : '', `Szansa na sekret ${od}%. Wpadka: −7.`)}${b('hush', h, 'Ucisz', h.favor || h.secret ? '' : 'nie masz długu ani sekretu', '6 lat bez spisków.', true)}</div></section>`; }).join('')}`, f);
}
function askCard() { const s = game, a = s.nob.ask, h = a && N.house(s, a.h); if (!a || !h) return ''; const no = N.agreeBlock(s, a); return `<div class="offer"><img class="face" src="${rulerImg(h.f, whoH(h))}" alt=""><div><b>${h.head}</b><small>pan: ${P[h.seat].name}, wierność ${N.loyalty(s, h)}</small><p>${N.askText(s, a)}</p>${no ? `<small>${cap1(no)}.</small>` : ''}<div class="row"><button class="yes" data-ask="yes"${no ? ' disabled' : ''}>Zgoda</button>${h.favor ? '<button data-ask="favor">Przypomnij dług</button>' : ''}${h.secret ? '<button data-ask="secret">Użyj sekretu</button>' : ''}<button data-ask="no">Odmów</button></div><small>Odmowa: wierność −20, a pozostałych rodów −6. Dług i sekret łagodzą odmowę.</small></div></div>`; }
function nobleClick(d: DOMStringMap): boolean {
  const s = game, f = s.player, done = (m: string, back: () => void) => { const t = $('pbody').scrollTop; recolor(); hud(); back(); $('pbody').scrollTop = t; store.set('auto', s); if (m) toast(m); return true; };
  if (d.act === 'nobles') { openNobles(); return true; } if (d.act === 'settle') return done(N.settle(s, f) ? 'Ugoda zawarta. Ziemie wracają.' : '', openNobles);
  if (d.act === 'law') { if (s.dip.ap < 1 || !N.setLaw(s, f)) return true; s.dip.ap--; return done('Odtąd dziedziczy najstarszy syn.', openCourt); }
  if (d.will) { if (s.dip.ap < 1 || !N.setWill(s, f, +d.will)) return true; s.dip.ap--; return done(`Następcą ma być ${C.person(s, +d.will)!.name}.`, openCourt); }
  if (d.take) { const i = +d.take; return done(N.takeBack(s, i) ? `${P[i].name} wraca pod Twoją władzę.` : '', () => openProv(i)); }
  if (d.ask && s.nob.ask) { const a = s.nob.ask, h = N.house(s, a.h)!, y = d.ask === 'yes', at = $('pbody').querySelector('.house') ? openNobles : yearReport; if (y && !N.agree(s, a)) return true; if (!y) N.refuse(s, a, d.ask as 'no' | 'favor' | 'secret'); s.nob.ask = null; return done(y ? `${h.head} dziękuje. Wierność ${N.loyalty(s, h)}.` : `${h.head} odchodzi z niczym. Wierność ${N.loyalty(s, h)}.`, at); }
  if (d.noble) { const h = N.house(s, +d.h!); if (!h || (d.noble !== 'hush' && s.dip.ap < 1)) return true; let m = ''; if (d.noble === 'gift' && N.giftHouse(s, h)) m = `${h.head} przyjmuje dary.`; if (d.noble === 'land' && N.grant(s, h)) m = `${h.head} dostaje lenno.`; if (d.noble === 'spy') { const r = N.spy(s, h); if (r !== null) m = r ? `Szpiedzy znają sekret: ${h.head}.` : `Szpiedzy wpadli. ${h.head} jest oburzony.`; } if (d.noble === 'hush') { if (N.hush(s, h)) m = `${h.head} milknie na sześć lat.`; } else if (m) s.dip.ap--; return done(m, openNobles); }
  return false;
}
// ---------- wiara ----------
function faithLine(f: string) { const s = game, h = s.rel.host; return F.cursed(s, f) ? '<b class="lose">Ciąży na Tobie klątwa</b>' : h && (F.sworn(h.k, f) || s.owner[h.at] === f) ? `<b>${F.HOLY[h.k]}: ${P[h.at].name}</b>` : F.isCat(f) && f !== 'pap' ? `Łaska papieża ${F.favour(s, f)} na 100` : FAITH[fac(f)!.faith][0]; }
function holyCard() {
  const s = game, f = s.player, h = s.rel.host!, mine = s.owner[h.at] === f, jo = F.joined(h), prep = s.year < h.go, b = (k: 'gold' | 'men', t: string, hint: string) => { const no = F.joinBlock(s, f, k); return `<button data-holy="${k}"${no ? ' disabled' : ''}><b>${t}</b><small>${no ? cap1(no) + '.' : hint}</small></button>`; }, o = s.owner[h.at];
  return `<section class="holy"><div class="hs" style="background-image:url(${holyImg(h.k)})"><h3>${F.HOLY[h.k]}</h3></div><div class="hb"><p>Cel: <button class="link" data-prov="${h.at}">${P[h.at].name}</button>, ${o ? fac(o)!.name : 'ziemia niezależna'}. ${prep ? `Wymarsz w ${h.go} r.` : `W polu od ${h.go} r., ${num(F.hostMen(h))} ludzi.`}</p>${jo.length ? `<ul class="share">${jo.slice(0, 6).map(q => `<li>${armsSvg(q)}<span>${fac(q)!.name}</span><div class="bar flat"><i style="left:0;width:${Math.round(F.share(h, q) * 100)}%;background:${h.k === 'c' ? '#b3202f' : '#2f8a5c'}"></i></div><b>${Math.round(F.share(h, q) * 100)}%</b></li>`).join('')}</ul>` : '<p class="note">Nikt jeszcze nie przystąpił.</p>'}${mine ? '<p><b>To Twoja ziemia.</b> Postaw tam armię i wzmocnij mury.</p>' : prep && F.sworn(h.k, f) ? `<div class="dips duo">${b('men', 'Wyślij 3 oddziały', 'Z największej armii. Ocaleni wrócą.')}${b('gold', `Daj ${F.TITHE} grzywien`, 'Za to staną najemnicy.')}</div><p class="note">Łup dzieli się według wkładu. Miasto bierze ten, kto dał najwięcej.</p>` : ''}</div></section>`;
}
function openFaith() {
  const s = game, f = s.player, ap = s.dip.ap, cat = F.isCat(f) && f !== 'pap', v = F.favour(s, f), g0 = s.gold[f], cur = F.cursed(s, f), inv = s.rel.inv[f] ?? 'p', b = (k: string, t: string, no: string, hint: string, x = '') => { const z = no || (ap < 1 ? 'brak punktów kancelarii' : ''); return `<button data-rel="${k}"${x}${z ? ' disabled' : ''}><b>${t}</b><small>${z ? cap1(z) + '.' : hint}</small></button>`; };
  const hk: F.HK | null = cat ? 'c' : F.isMus(f) ? 'j' : null, poor = (n: number) => g0 < n ? 'za mało grzywien' : '', vg = (s.rel.vigil[f] ?? 0) > s.year, block = hk && F.callBlock(s, f, hk), list = hk ? F.aims(s, hk).slice(0, 4) : [];
  openPanel(`<header>${armsSvg(cat ? 'pap' : f)}<div><h2>${cat ? 'Wiara i Rzym' : 'Wiara'}</h2><p><button class="link" data-land="${f}">${fac(f)!.name}</button>, ${FAITH[fac(f)!.faith][0]}</p></div></header>${s.rel.host ? holyCard() : ''}
  ${cur ? `<div class="warn"><b>Klątwa od ${s.rel.exc[f]} r.</b><p>${F.antipope(s, f) ? 'Antypapież łagodzi jej skutki, ale łaska prawdziwego papieża przepadła.' : 'Wierność rodów −12, niepokój +6, a katolicy mają powód do wojny z Tobą.'}</p></div>` : ''}
  ${cat ? `<h3>Łaska papieża</h3>${loyBar(v)}<p class="note">${F.favourWhy(s, f).map(([n, q]) => `${n} ${sign(q)}`).join(', ')}. Poniżej 15 grozi klątwa.</p>
  <h3>Kto mianuje biskupów?</h3><div class="seg tabs"><button data-inv="p" aria-pressed="${inv === 'p'}">Papież</button><button data-inv="k" aria-pressed="${inv === 'k'}">Ty</button></div><p class="note">Papież: łaska +10. Ty: łaska −12, dochód +5%.</p>` : ''}
  <div class="dips">${cat ? b('tithe', `Dar dla Rzymu za ${F.TITHE}`, poor(F.TITHE), `Łaska +${F.titheGain(s, f)}. Kolejne dary znaczą coraz mniej.`) : ''}${cur ? b('penance', `Pokuta za ${F.PENANCE}`, poor(F.PENANCE), 'Zdejmuje klątwę. Biskupów mianuje papież, brzemię +15.') : ''}${f === 'hre' && cur && !s.rel.anti ? b('anti', `Antypapież za ${F.ANTI}`, poor(F.ANTI), 'Klątwa mniej boli, ale łaska spada o 40.') : ''}${b('endow', `Fundacja za ${F.TITHE}`, vg ? `działa do ${s.rel.vigil[f]} r.` : poor(F.TITHE), 'Niepokój −6 w całym państwie przez 5 lat.')}${F.CROWNS[f] ? b('crown', `Koronacja za ${F.CROWN}`, F.crownBlock(s, f), `Tytuł: ${F.CROWNS[f][C.king(s, f)?.sex ?? 0]}. Wierność rodów +8 na stałe.`) : ''}</div>
  ${hk && !s.rel.host ? `<h3>${F.HOLY[hk]}</h3><p class="note">${block ? `Teraz niemożliwe: ${block}.` : `Ogłoszenie kosztuje ${F.CALL} grzywien i punkt kancelarii. Wybierz cel.`}</p>${block ? '' : `<div class="dips duo">${list.map(i => b('call', P[i].name, '', s.owner[i] ? fac(s.owner[i])!.name : 'ziemia niezależna', ` data-at="${i}"`)).join('')}</div>`}` : ''}`, cat ? 'pap' : f);
}
function faithClick(d: DOMStringMap): boolean {
  const s = game, f = s.player, done = (m: string, paid: boolean, back = openFaith) => { if (m && paid) s.dip.ap--; const t = $('pbody').scrollTop; recolor(); hud(); back(); $('pbody').scrollTop = t; if (m) { store.set('auto', s); toast(m); } return true; };
  if (d.act === 'faith') { openFaith(); return true; } const from = document.querySelector('[data-inv],[data-rel]') ? openFaith : yearReport;
  if (d.holy) { if (d.holy === 'gold') return done(F.giveGold(s, f) ? 'Grzywny zasilają wyprawę.' : '', false, from); const n = F.giveMen(s, f); return done(n ? `Wyrusza ${num(n)} Twoich ludzi.` : '', false, from); }
  if (d.inv) return done(F.bishops(s, f, d.inv as 'k' | 'p') ? (d.inv === 'k' ? 'Odtąd sam mianujesz biskupów.' : 'Biskupów mianuje papież.') : '', false);
  if (d.rel && s.dip.ap > 0) { const k = d.rel, m = k === 'tithe' ? F.tithe(s, f) && 'Rzym przyjmuje dar.' : k === 'penance' ? F.penance(s, f) && 'Klątwa zdjęta.' : k === 'anti' ? F.setAnti(s, f) && 'Masz własnego papieża.' : k === 'endow' ? F.endow(s, f) && 'Fundacja uspokaja kraj.' : k === 'crown' ? F.crownIt(s, f) && `Koronacja! ${C.rulerName(s, f)}: ${C.rulerTitle(s, f)}.` : k === 'call' ? F.call(s, f, F.isMus(f) ? 'j' : 'c', +d.at!) && `Ogłoszono świętą wojnę. Cel: ${P[+d.at!].name}.` : ''; return done(m || '', true); }
  return false;
}
// ---------- wydarzenia, cele i pierwsze kroki ----------
function eventCard() {
  const s = game, n = s.ev.now, f = s.player; if (!n) return s.ev.info ? `<p class="done">${s.ev.info}</p>` : ''; const e = E.byId(n.id);
  return `<section class="holy"><div class="hs ev" style="background-image:url(${eventImg(e.a)})"><h3>${e.t}</h3></div><div class="hb"><p class="tale">${E.fill(s, f, n, e.x)}</p><div class="dips">${e.ch.map((c, k) => { const no = E.pickBlock(s, f, c), one = E.hint(s, f, n, c[1]); return `<button data-ev="${k}"${no ? ' disabled' : ''}><b>${c[0]}</b><small>${e.ch.length === 1 ? 'Dalej.' : c[2] === undefined ? one : `${Math.round(c[2] * 100)}%: ${one} Inaczej: ${E.hint(s, f, n, c[3]!)}`}${no ? ` ${cap1(no)}.` : ''}</small></button>`; }).join('')}</div></div></section>`;
}
function goalBox(id: string) {
  const s = game, l = E.progress(s, id); if (!l.length) return ''; const y = s.ev.goal[id], k = l.filter(q => q.ok || q.paid).length, inc = E.incMod(s, id);
  return `<h3>Cel dziejowy</h3><p class="note">${fac(id)!.goal}. ${y ? `<b>Spełniony w ${y} r.</b> Stały dochód +5%, wierność rodów +6 i 4 prowincje więcej bez kary.` : `Gotowe: ${k} z ${l.length}.`}</p><ul class="steps">${l.map(q => `<li class="${q.ok || q.paid ? 'ok' : ''}">${q.t}</li>`).join('')}</ul>${!y && id === s.player ? `<p class="note">Każdy krok: ${E.STEP_GOLD} grzywien. Całość: ${E.GOAL_GOLD} i stałe premie. Zaliczony krok zostaje zaliczony, nawet gdy stracisz ziemię.</p>` : ''}${inc && id === s.player ? `<p class="note">Wydarzenia i cel zmieniają dziś dochód o ${sign(inc)}%.</p>` : ''}`;
}
function tutBox() { const s = game; if (s.year >= E.TUT_END || s.ev.tut.length >= E.TUT.length) return ''; return `<section class="tut"><h3>Pierwsze kroki</h3><ul class="steps">${E.TUT.map(([id, t, how]) => { const ok = s.ev.tut.includes(id); return `<li class="${ok ? 'ok' : ''}"><b>${t}</b>${ok ? '' : `<small>${how}</small>`}</li>`; }).join('')}</ul><p class="note">Za każdy krok ${E.TUT_GOLD} grzywien.</p></section>`; }
function eventClick(d: DOMStringMap): boolean {
  if (d.ev) { const g = game.gold[game.player], id = game.ev.now?.id ?? '', c = id ? E.byId(id).ch[+d.ev] : undefined, t = E.choose(game, +d.ev); if (!t) return true; game.ev.info = `<b>${c![0]}.</b> ${t}`; sfx(t.startsWith('Nie udało') ? 'bad' : game.gold[game.player] === g ? 'seal' : 'coin'); if (id === 'komnen') theme(game.player, fac(game.player)!.color); recolor(); hud(); store.set('auto', game); yearReport(); $('pbody').scrollTop = 0; return true; }
  if (d.snd) { if (d.snd === 'm') setMusic(!audio.music); else audio.sfx = !audio.sfx; store.set('dzwiek', { m: audio.music, s: audio.sfx }); sfx('tap'); openMenu(); return true; } return false;
}
/** Nagradza pierwsze kroki zaraz po ich wykonaniu. */
function lesson() { if (screen !== 'play') return; const l = E.tutor(game); if (l.length) { hud(); store.set('auto', game); sfx('coin'); toast(`${l.join(', ')}: gotowe. Nagroda ${l.length * E.TUT_GOLD} grzywien.`); } }
const MOOD: Record<string, Mood> = { lat: 'lat', slav: 'slav', nord: 'nord', ort: 'ort', isl: 'isl' }, tune = () => { if (bv && !$('battle').hidden) return; setMood(MOOD[G.culture(screen === 'title' ? 'pol' : screen === 'pick' ? pick : game.player)] ?? 'lat', screen === 'play' ? game.seed % 9973 : 11); };
function loreLine(f: string) { const q = game.study?.[f]; return q && q.i >= 0 ? `${TECHS[q.i].name}, jeszcze ${K.yearsLeft(game, f, q.i)} l.` : K.known(game, f).length === TECHS.length ? 'Poznane wszystko' : 'Wybierz, co badać'; }
let branch: Branch = 'gos';
function openLore() {
  const s = game, f = s.player, q = s.study?.[f], k = K.known(s, f), n = K.unis(s, f), cur = q && q.i >= 0 ? TECHS[q.i] : null, c = cur ? K.cost(s, f, q!.i) : 0;
  openPanel(`<header>${armsSvg(f)}<div><h2>Odkrycia</h2><p><button class="link" data-land="${f}">${fac(f)!.name}</button>, znane: ${k.length} z ${TECHS.length}</p></div></header><div class="elitecard"><div class="stage" style="background-image:url(${loreImg()});background-position:50% 70%"></div><div><b>${cur ? cur.name : 'Uczeni czekają'}</b><small>${cur ? `${cur.hint} Gotowe za ${K.yearsLeft(s, f, q!.i)} ${plural(K.yearsLeft(s, f, q!.i), 'rok', 'lata', 'lat')}.` : 'Wybierz odkrycie z listy. Niewykorzystane punkty przepadają powyżej 40.'}</small>${cur ? `<div class="bar flat"><i style="left:0;width:${Math.min(100, Math.round(q!.p / c * 100))}%;background:#3f8f4a"></i></div>` : ''}</div></div>
  <p class="note">Punkty nauki: <b>${String(K.science(s, f)).replace('.', ',')}</b> rocznie. Poziomy uniwersytetów: ${n}. Więcej dają uniwersytety, zdolny władca i szkoły.</p><div class="seg tabs">${(Object.keys(BRANCH) as Branch[]).map(b => `<button data-branch="${b}" aria-pressed="${b === branch}">${BRANCH[b]}</button>`).join('')}</div>
  <div class="dips lore">${TECHS.map((t, i) => [t, i] as const).filter(([t]) => t.b === branch).map(([t, i]) => { const no = K.studyBlock(s, f, i), on = q?.i === i, w = no ? [] : K.teachers(s, f, i), y = t.y - s.year; return `<button data-study="${i}"${no || on ? ' disabled' : ''}${no === 'znane' ? ' class="known"' : on ? ' class="on"' : ''}><b>${t.name}${no === 'znane' ? ' ✓' : on ? ', w toku' : ''}</b><small>Stopień ${t.t}. ${t.hint}${no === 'znane' ? '' : no ? ` ${cap1(no)}.` : ` Czas: ${K.yearsLeft(s, f, i)} l.${w.length ? ` Taniej o ${Math.min(4, w.length) * 12}%, bo znają to: ${w.slice(0, 3).map(x => fac(x)!.name).join(', ')}.` : ''}${y > 0 ? ` Przed epoką, drożej o ${Math.round(y * 2)}%.` : ''}`}</small></button>`; }).join('')}</div>`, f);
}
/** Karta lenna: wierność z powodami i to, co może zrobić senior. */
function fiefBox(i: number) {
  const s = game, l = L.liege(s, i); if (!l) return ''; const q = s.fief![i], me = l === s.player, no = L.annexNo(s, i), why = L.loyalWhy(s, i).map(([n, v]) => `${n} ${v > 0 ? '+' : '−'}${Math.abs(v)}`).join(', ');
  return `<div class="hold">${armsSvg(l)}<span><b>Lenno: ${fac(l)!.name}</b><small>Danina ${L.due(s, i)} rocznie. Kto je napadnie, ma wojnę z seniorem.</small></span></div><p class="note">Wierność: <b>${Math.round(q.v)}</b>. ${me ? `Dąży do ${Math.round(L.loyalWhy(s, i).reduce((t, x) => t + x[1], 0))}: ${why}. Poniżej ${L.BREAK} lenno odejdzie.` : ''}</p>${me ? `<div class="dips"><button data-fief="annex"${no ? ' disabled' : ''}><b>Wciel za ${L.annexCost(s, i)}</b><small>${no ? cap1(no) + '.' : 'Zostaje Twoją prowincją. Inne lenna się zaniepokoją.'}</small></button><button data-fief="gift"${s.gold[l] < L.GIFT ? ' disabled' : ''}><b>Dar za ${L.GIFT}</b><small>Wierność +12.</small></button><button data-fief="drop"><b>Zerwij hołd</b><small>Możesz ją potem zdobyć siłą. Reszta lenn straci 15 wierności.</small></button></div>` : ''}`;
}
function openForge() {
  const s = game, f = s.player, e = eliteOf(f), u = UNITS[e], b = UNITS[u.base!]; const row = (k: keyof typeof SKN) => u[k] === b[k] ? '' : `<dt>${SKN[k][0].toUpperCase() + SKN[k].slice(1)}</dt><dd>${u[k]} <small>zwykle ${b[k]}</small></dd>`;
  openPanel(`<header>${armsSvg(f)}<div><h2>Wojsko</h2><p><button class="link" data-land="${f}">${fac(f)!.name}</button>, formacja i ulepszenia</p></div></header>
  <div class="elitecard"><div class="stage" style="background-image:url(${sceneImg(f)})"><img src="${portrait(e, fac(f)!.color)}" alt=""></div><div><b>${u.name}</b><small>${u.hint} Oddziały: ${G.eliteCount(s, f)} z ${G.eliteMax(s, f)}. Zaciąg tylko na ziemiach rodzimych.</small></div></div><dl><dt>Podstawa</dt><dd>${b.name}</dd>${(Object.keys(SKN) as (keyof typeof SKN)[]).map(row).join('')}<dt>Koszt i żołd</dt><dd>${G.unitCost(f, e)} i ${u.up}</dd></dl>
  <h3>Ulepszenia państwa</h3><p class="note">Jedno naraz, każde trwa 3 lata. Kolejne są droższe.</p><div class="dips">${UPS[f].map((q, i) => { const no = G.upBlock(s, f, i); return `<button data-up="${i}"${no ? ' disabled' : ''}><b>${q.name}${no === 'gotowe' ? ' ✓' : ` za ${G.upCost(s, f)}`}</b><small>${q.b.map(t => UNITS[t].name).join(', ')}: ${SKN[q.s]} +${q.v}.${no && no !== 'gotowe' ? ` ${no[0].toUpperCase() + no.slice(1)}.` : ''}</small></button>`; }).join('')}</div>`, f);
}

// ---------- dyplomacja ----------
const sign = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
function casusNote(o: string) { const m = game.player, c = X.casus(game, m, o), help = X.allies(game, o).filter(q => q !== m && !X.allied(game, q, m)), l = X.lordOf(game, o); return `<p class="note">${c ? `Powód wojny: <b>${c}</b>.` : '<b>Brak powodu wojny.</b> Sąsiedzi stracą do Ciebie zaufanie.'}${help.length || l ? ` Mogą mu pomóc: ${[...help, ...(l && l !== m ? [l] : [])].map(q => fac(q)!.name).join(', ')}.` : ''}</p>`; }
function envoy(id: string) {
  const s = game, m = s.player, op = X.opinion(s, id, m), war = G.atWar(s, m, id), sc = X.warScore(s, m, id), a = Math.round(X.strength(s, id) / Math.max(1, X.strength(s, m)) * 100), ap = s.dip.ap;
  const st = [X.allied(s, m, id) ? 'sojusz' : '', X.trading(s, m, id) ? 'handel' : '', !X.allied(s, m, id) && !X.bound(s, m, id) && X.access(s, m, id) ? 'prawo przemarszu' : '', X.lordOf(s, id) === m ? 'Twój wasal' : '', X.lordOf(s, m) === id ? 'Twój senior' : '', war ? `wojna od ${s.wars[G.key(m, id)]} r.` : ''].filter(Boolean);
  const btn = (act: string, name: string, no: string, hint: string, term = '', free = false) => { const b = no || (!free && ap < 1 ? 'brak punktów kancelarii' : ''); return `<button data-dip="${act}" data-to="${id}"${term ? ` data-term="${term}"` : ''}${b ? ' disabled' : ''}><b>${name}</b><small>${b ? 'Odmowa: ' + b : hint}</small></button>`; };
  const acts: string[] = []; if (war) for (const t of ['white', 'demand', 'pay', 'vassal'] as X.Term[]) acts.push(btn('peace', X.TERMS[t].name, X.peaceAns(s, id, m, t), X.TERMS[t].hint, t, true));
  else {
    if (s.nob.war[id]) { const no = N.backBlock(s, id, m); acts.push(`<button data-rebaid="${id}"${no ? ' disabled' : ''}><b>Poprzyj buntowników</b><small>${no ? `Nie teraz: ${no}.` : `${N.BACK} grzywien. Pretendent zapamięta pomoc, władca zniewagę.`}</small></button>`); }
    acts.push(btn('gift', 'Podarunek', s.gold[m] < 100 ? 'za mało grzywien' : '', '100 grzywien poprawia stosunki.'));
    if (!C.kin(s, id, m) || !X.wedNo(s, id, m)) { const pr = C.match(s, m, id); acts.push(btn('wed', 'Małżeństwo', X.wedNo(s, id, m), pr ? `${pr[0].name} (${C.ageOf(s, pr[0])} l.) i ${pr[1].name} (${C.ageOf(s, pr[1])} l.)` : '')); }
    acts.push(X.trading(s, m, id) ? btn('notrade', 'Zerwij handel', '', 'Tracisz dochód z umowy.', '', true) : btn('trade', 'Umowa handlowa', X.tradeAns(s, id, m), 'Dochód dla obu stron.'));
    if (X.allied(s, m, id)) { acts.push(btn('noally', 'Zerwij sojusz', '', 'Zapamięta to na lata.', '', true)); for (const e of G.enemies(s, m)) acts.push(btn('help', `Wezwij przeciw: ${fac(e)!.name}`, X.helpAns(s, id, m, e), 'Dołączy do Twojej wojny.', e)); }
    else if (!X.bound(s, m, id)) { acts.push(btn('ally', 'Sojusz', X.allyAns(s, id, m), 'Bronicie się nawzajem.')); if (!X.access(s, m, id)) acts.push(btn('pass', 'Prawo przemarszu', X.passAns(s, id, m), 'Twoje armie przejdą przez jego ziemie.')); acts.push(btn('vassal', 'Zażądaj hołdu', X.vassalAns(s, id, m), 'Płaci daninę i walczy u Twego boku.')); }
    if (X.lordOf(s, id) === m) { acts.push(btn('annex', `Wciel za ${X.annexCost(s, id, m)}`, X.annexAns(s, id, m), 'Jego ziemie stają się Twoje.')); acts.push(btn('free', 'Uwolnij', '', 'Zyska samodzielność.', '', true)); }
  }
  const stop = X.warStop(s, m, id), co = s.dip.coal[id]; return `<div class="op"><b class="${op < 0 ? 'lose' : 'won'}">${sign(op)}</b><div class="bar"><i style="left:${Math.min(50, 50 + op / 2)}%;width:${Math.abs(op) / 2}%;background:${op < 0 ? '#b3202f' : '#3f8f4a'}"></i></div><small>${X.opinionWhy(s, id, m).map(([n, v]) => `${n} ${sign(v)}`).join(', ')}</small></div>
  <p class="note">Siła: ${a}% Twojej.${st.length ? ` Teraz: ${st.join(', ').replace(/\.$/, '')}.` : ''}${war ? ` Przewaga w wojnie: ${sign(sc)}.` : ''}${co ? ` Koalicja przeciw niemu: ${co.map(q => fac(q)!.name).join(', ')}.` : ''}</p>
  <p class="note">Punkty kancelarii: ${`<span class="pips">${'<i></i>'.repeat(ap)}${'<i class="o"></i>'.repeat(X.AP - ap)}</span>`}</p><div class="dips">${acts.join('')}</div>${war ? '' : stop ? `<p class="note">Wojna niemożliwa: ${stop}.</p>` : `${casusNote(id)}<div class="row"><button data-war="${id}">${X.lordOf(s, m) === id ? 'Wypowiedz posłuszeństwo' : 'Wypowiedz wojnę'}</button></div>`}`;
}
function envoyAct(k: string, to: string, term: X.Term) {
  const s = game, m = s.player, n = fac(to)!.name; let msg = '', cost = 1;
  if (!['peace', 'notrade', 'noally', 'free'].includes(k) && s.dip.ap < 1) return;
  if (k === 'gift') { if (X.gift(s, m, to)) msg = `${n} przyjmuje dary.`; } if (k === 'trade' && !X.tradeAns(s, to, m)) { X.makeTrade(s, m, to); msg = `Umowa handlowa: ${n}.`; } if (k === 'wed' && !X.wedNo(s, to, m)) { const q = C.unite(s, m, to); if (q) msg = `Ślub: ${q}.`; } if (k === 'ally' && !X.allyAns(s, to, m)) { X.makeAlly(s, m, to); msg = `Sojusz: ${n}.`; } if (k === 'pass' && !X.passAns(s, to, m)) { X.makePass(s, m, to); msg = `${n} otwiera drogi dla Twoich armii.`; }
  if (k === 'vassal' && !X.vassalAns(s, to, m)) { X.makeVassal(s, to, m); msg = `${n} składa Ci hołd.`; } if (k === 'annex' && X.annex(s, to, m)) msg = `${n} staje się częścią Twojego państwa.`; if (k === 'help' && X.askHelp(s, to, m, term)) msg = `${n} idzie z Tobą na wojnę.`;
  if (k === 'peace') { cost = 0; if (!X.peaceAns(s, to, m, term)) { X.settlePeace(s, m, to, term); msg = `Pokój: ${n}. Rozejm na 6 lat.`; } } if (k === 'notrade') { cost = 0; X.breakPact(s, m, to, 'trade'); msg = `Koniec umowy handlowej: ${n}.`; } if (k === 'noally') { cost = 0; X.breakPact(s, m, to, 'ally'); msg = `Koniec sojuszu: ${n}.`; } if (k === 'free') { cost = 0; X.free(s, to); X.remember(s, to, m, 'odzyskana wolność', 25); msg = `${n} jest wolne.`; }
  if (!msg) return; s.dip.ap -= cost; const t = $('pbody').scrollTop; recolor(); hud(); if (G.lands(s, to).length) openLand(to); else openLand(m); $('pbody').scrollTop = t; store.set('auto', game); toast(msg);
}
const OFF: Record<X.Offer['k'], (o: X.Offer) => [string, string, string]> = {
  wed: o => { const q = C.match(game, game.player, o.f); return [q ? `Proponuje małżeństwo: ${q[0].name} (${C.ageOf(game, q[0])} l.) i ${q[1].name} (${C.ageOf(game, q[1])} l.).` : 'Proponował małżeństwo, ale para nie jest już wolna.', 'Zgoda', 'Odmów']; },
  ally: () => ['Proponuje sojusz. Będziecie się nawzajem bronić.', 'Przyjmij', 'Odmów'], trade: () => ['Proponuje umowę handlową.', 'Przyjmij', 'Odmów'], pass: () => ['Prosi o prawo przemarszu.', 'Zezwól', 'Odmów'], vassal: () => ['Żąda hołdu.', 'Uklęknij', 'Odmów'],
  peace: o => [{ white: 'Proponuje pokój bez warunków.', demand: 'Da pokój za trybut: czwarta część dochodu przez 5 lat.', pay: 'Zapłaci trybut za pokój.', vassal: 'Da pokój, jeśli złożysz hołd.' }[o.term!], 'Podpisz', 'Odrzuć'], call: o => [`Wzywa Cię na wojnę jako sojusznika. Wróg: ${fac(o.foe!)!.name}. Odmowa zrywa sojusz.`, 'Ruszam', 'Odmów'], coal: o => [`Zaprasza do koalicji przeciw: ${fac(o.foe!)!.name}.`, 'Dołącz', 'Odmów'] };
const offers = () => game.dip.offers.map((o, i) => { const [t, y, n] = OFF[o.k](o); return `<div class="offer"><img class="face" src="${face(o.f)}" alt=""><div><b>${C.rulerName(game, o.f)}</b><small><button class="link" data-land="${o.f}">${fac(o.f)!.name}</button></small><p>${t}</p><div class="row"><button class="yes" data-offer="${i}" data-yes="1">${y}</button><button data-offer="${i}" data-yes="0">${n}</button></div></div></div>`; }).join('');
function answer(i: number, yes: boolean) {
  const s = game, m = s.player, [o] = s.dip.offers.splice(i, 1); if (!o) return; let msg = yes ? '' : 'Odmowa wysłana.';
  if (o.k === 'call') { X.answerCall(s, o.f, o.foe!, yes); msg = yes ? `Wojna u boku sojusznika: ${fac(o.f)!.name}.` : `Sojusz zerwany: ${fac(o.f)!.name}.`; } else if (yes) {
    if (o.k === 'wed' && !X.wedNo(s, o.f, m)) { const q = C.unite(s, m, o.f); if (q) msg = `Ślub: ${q}.`; } if (o.k === 'ally' && !X.allyAns(s, o.f, m)) { X.makeAlly(s, m, o.f); msg = `Sojusz: ${fac(o.f)!.name}.`; } if (o.k === 'trade' && !X.tradeAns(s, o.f, m)) { X.makeTrade(s, m, o.f); msg = `Umowa handlowa: ${fac(o.f)!.name}.`; }
    if (o.k === 'peace' && G.atWar(s, m, o.f)) { X.settlePeace(s, o.f, m, o.term!); msg = `Pokój: ${fac(o.f)!.name}.`; } if (o.k === 'coal' && s.dip.coal[o.foe!]) { s.dip.coal[o.foe!].push(m); msg = 'Należysz do koalicji.'; }
    if (!msg) msg = 'Propozycja jest już nieaktualna.';
  } recolor(); hud(); yearReport(); store.set('auto', game); toast(msg);
}

// ---------- bitwa ----------
let pend: { a: Army; foe: Army | null; at: number } | null = null, bv: BattleView | null = null;
const army2 = (f: string, u: Unit[], name: string, sk: number, know: boolean, extra: string) => `<div class="host">${f ? armsSvg(f) : armsSvg('none')}<h3>${name}</h3><b class="n">${num(men(u))}</b><small>Dowodzenie ${sk} z 5</small>${know ? `<ul>${count(u).map(([t, m]) => `<li><img src="${portrait(t, fac(f)?.color ?? '#b9ad97')}" alt=""><span>${UNITS[t].name}</span><b>${num(m)}</b></li>`).join('')}</ul>` : '<p>Skład nieznany. Weź lekką jazdę na rozpoznanie.</p>'}<p>${extra}</p></div>`;
function preBattle(a: Army, foe: Army | null, at: number) {
  pend = { a, foe, at }; const wx = Z.weather(game, at, foe ? Z.season(a) : 2), slip = foe && Z.evades(game, foe, a) ? Z.slipOdds(game, foe, a) : 0, o = game.owner[at], sea = range.get(at)?.sea !== undefined, ch = Math.round(G.chance(game, a, foe, at, sea, 160) * 100), sc = foe ? G.scouting(a, foe) : 2, g2 = foe ? foe.units : G.garrison(game, at), w = foe ? 0 : G.wallsNow(game, a);
  $('bbody').innerHTML = `<h2>${foe ? 'Bitwa' : 'Szturm'}: ${P[at].name}</h2><p class="sub">Teren: ${TNAME[P[at].terrain]}. Pora: ${Z.SEASON[foe ? Z.season(a) : 2]}. Pogoda: ${WX[wx].name}.${wx === 'sun' ? '' : ' ' + WX[wx].hint}${sea ? a.f === 'nor' ? ' Desant bez kary.' : ' Desant osłabia atak o 15%.' : ''}${foe ? '' : ` Mury: ${w.toFixed(1).replace('.', ',')} z ${game.fort[at]}.`}</p><div class="vs">${army2(a.f, a.units, a.name, a.skill, true, `Taktyka: ${TACS[a.tac].name}`)}<div class="odds"><b>${ch > 95 ? '&gt;95' : ch < 5 ? '&lt;5' : ch}%</b><small>szans na zwycięstwo</small></div>${army2(foe ? foe.f : o, g2, foe ? (foe.f ? foe.name : `${foe.name} (buntownicy)`) : 'Załoga', foe ? foe.skill : 1, sc > 0, sc === 2 ? `Taktyka: ${TACS[foe ? foe.tac : 'mur'].name}` : 'Taktyka nieznana')}</div>${slip ? `<p class="note">Wróg jest dużo słabszy i może uniknąć bitwy: ${pct(slip)}.</p>` : ''}${tactics(a)}<div class="row"><button class="big" data-act="fight">${foe ? 'Do ataku' : 'Szturmuj'}</button><button data-act="nofight">Odstąp</button></div>`; $('battle').hidden = false; $('battle').scrollTop = 0; $('toast').hidden = true;
}
/** Pokazuje bitwę: świeżo rozegraną albo z raportu. */
function runBattle() {
  const { a, foe, at } = pend!, reb = foe ? !!foe.reb : !!game.nob.reb[at], o: Outcome = foe ? G.march(game, a, at) : G.assault(game, a); pend = null; if (!o.r) { $('battle').hidden = true; toast(o.msg ?? ''); refresh(); return; }
  battleAt = at; playBattle(o.r, o.sides!, P[at].terrain, !!o.assault, o.taken ? `${P[at].name} jest w Twoich rękach.` : '', reb ? 'Buntownicy' : '');
}
let battleAt = 0;
function playBattle(r: NonNullable<Outcome['r']>, sd: NonNullable<Outcome['sides']>, ter: typeof P[number]['terrain'], assault: boolean, note: string, by = '') {
  $('battle').hidden = false; $('battle').scrollTop = 0; $('toast').hidden = true; const col = (f: string) => fac(f)?.color ?? '#b9ad97', nm = (f: string) => fac(f)?.name ?? (by || 'Niezależni'); store.set('auto', game);
  $('bbody').innerHTML = `<div class="btop">${armsSvg(sd[0].f)}<div><b id="m0"></b><small>${nm(sd[0].f)}</small></div><h2 id="phase"></h2><div class="rt"><b id="m1"></b><small>${nm(sd[1].f)}</small></div>${armsSvg(sd[1].f || 'none')}</div><canvas id="field" role="img" aria-label="Przebieg bitwy"></canvas><p id="bev"></p><div id="bend"><div class="row"><button data-act="fast">Szybciej</button><button data-act="skip">Pokaż wynik</button></div></div>`;
  const cv = $<HTMLCanvasElement>('field'), b = cv.getBoundingClientRect(); cv.width = Math.round(b.width * dpr); cv.height = Math.round(b.height * dpr); const lost = [0, 0];
  bv = new BattleView(cv, r, [sd[0], sd[1]], [col(sd[0].f), col(sd[1].f) === col(sd[0].f) ? '#b9ad97' : col(sd[1].f)], ter, assault, (i, last) => {
    const f = r.frames[i]; lost[0] += f.lost[0]; lost[1] += f.lost[1]; $('phase').textContent = PHASE[f.phase]; for (const s of [0, 1]) $('m' + s).textContent = num(r.start[s] - lost[s]);
    sfx(f.phase === 'start' ? 'horn' : f.phase === 'fire' ? 'volley' : f.phase === 'charge' ? 'charge' : f.phase === 'rout' ? 'rout' : 'hit'); if (f.phase === 'melee') for (let k = 1; k < 9; k++) setTimeout(() => bv && !$('battle').hidden && sfx('hit', .03), k * 130); $('bev').textContent = f.ev.map(e => { const s = +e[0], t = e.slice(2); return `${nm(sd[s].f)}: ${t}.`; }).join(' ') || (f.phase === 'start' ? '' : `Straty: ${num(f.lost[0])} i ${num(f.lost[1])}.`);
    if (last) { const me = sd[0].f === game.player ? 0 : 1, win = r.win === me; sfx(win ? 'win' : 'lose'); $('bend').innerHTML = `<h2 class="${win ? 'won' : 'lose'}">${win ? 'Zwycięstwo' : 'Porażka'}</h2>${note ? `<p><b>${note}</b></p>` : ''}<p>Straty: ${nm(sd[0].f)} ${num(r.lost[0])}, ${nm(sd[1].f)} ${num(r.lost[1])}.</p><h3>Dlaczego?</h3><ol>${r.why.map(w => `<li>${w}</li>`).join('')}</ol><div class="row"><button class="big" data-act="endbattle">Wróć na mapę</button></div>`; $('bend').scrollIntoView({ block: 'nearest' }); }
  }, landCult(P[battleAt])); bv.run(); setMood('war', r.start[0] % 997); if (matchMedia('(prefers-reduced-motion: reduce)').matches) bv.skip();
}
function yearReport() {
  openPanel(`<header>${armsSvg(game.player)}<div><h2>Rok ${game.year}</h2><p>Co się wydarzyło</p></div></header>${game.rel.host && (F.sworn(game.rel.host.k, game.player) || game.owner[game.rel.host.at] === game.player) && (game.year - game.rel.host.y < 1 || game.year >= game.rel.host.go) ? holyCard() : ''}${eventCard()}${askCard()}${offers()}${game.log.map(l => `<p class="note">${l}</p>`).join('')}${game.rep.map((r, ri) => [r, ri] as const).filter(([r]) => r.f.includes(game.player)).map(([r, ri]) => { const me = r.f[0] === game.player ? 0 : 1, w = r.win === me, foe = r.by ?? fac(r.f[1 - me])?.name ?? 'Niezależni'; return `<div class="rep"><h3>${{ pole: 'Bitwa', szturm: 'Szturm', morze: 'Starcie na morzu' }[r.kind]}: <button class="link" data-prov="${r.at}">${P[r.at].name}</button></h3><p><b class="${w ? 'won' : 'lose'}">${w ? 'Zwycięstwo' : 'Porażka'}.</b> Przeciwnik: ${foe}. Twoje straty: ${num(r.lost[me])}${r.kind === 'morze' ? plural(r.lost[me], ' statek', ' statki', ' statków') : ''}, wroga: ${num(r.lost[1 - me])}.</p><ol>${r.why.map(q => `<li>${q}</li>`).join('')}</ol>${r.show ? `<div class="row"><button data-replay="${ri}">Obejrzyj bitwę</button></div>` : ''}</div>`; }).join('')}${game.court.news.length ? `<h3>Na dworze</h3><ul class="news">${game.court.news.map(n => `<li>${n}</li>`).join('')}</ul>` : ''}${game.dip.news.length ? `<h3>Wieści ze świata</h3><ul class="news">${game.dip.news.map(n => `<li>${n}</li>`).join('')}</ul>` : ''}`);
}
function warClick(d: DOMStringMap): boolean {
  const a = mineArmy();
  if (nobleClick(d) || faithClick(d) || eventClick(d)) return true; if (d.army) { openArmy(+d.army); return true; }
  if (d.tab) { tab = d.tab as typeof tab; const t = $('pbody').scrollTop; openProv(sel); $('pbody').scrollTop = t; return true; }
  if (d.build) { G.startBuild(game, sel, d.build as BId); keep(); return true; }
  if (d.rec) { G.recruit(game, sel, d.rec as UT); keep(); return true; } if (d.unrec) { G.unrecruit(game, sel, d.unrec as UT); keep(); return true; }
  if (d.tax) { game.tax[game.player] = +d.tax; if (N.taxed(game)) setTimeout(() => toast('Złamana obietnica. Rody są oburzone podatkiem.')); recolor(); hud(); openLand(game.player); store.set('auto', game); return true; }
  if (d.lead) { const a = mineArmy(); if (a) { C.lead(game, a, +d.lead || null); keep(); } return true; }
  if (d.up) { if (G.startUp(game, game.player, +d.up)) toastAfter(`Rusza praca: ${UPS[game.player][+d.up].name}.`, () => { hud(); openForge(); store.set('auto', game); }); return true; }
  if (d.act === 'lore') { openLore(); return true; } if (d.branch) { const t = $('pbody').scrollTop; branch = d.branch as Branch; openLore(); $('pbody').scrollTop = t; return true; }
  if (d.study) { if (K.study(game, game.player, +d.study)) { const t = $('pbody').scrollTop; openLore(); $('pbody').scrollTop = t; store.set('auto', game); toast(`Uczeni badają: ${TECHS[+d.study].name}.`); } return true; }
  if (d.fief) { const i = sel; if (d.fief === 'annex') L.annexFief(game, i); if (d.fief === 'gift') L.giftFief(game, i); if (d.fief === 'drop') L.dropFief(game, i); recolor(); hud(); openProv(i); store.set('auto', game); return true; }
  if (d.act === 'court') { openCourt(); return true; } if (d.act === 'forge') { openForge(); return true; }
  if (d.act === 'feast' && game.dip.ap > 0 && C.feast(game, game.player)) { game.dip.ap--; hud(); openCourt(); store.set('auto', game); return true; }
  if (d.act === 'spouse' && game.dip.ap > 0) { const n = C.seekSpouse(game, game.player); if (n) { game.dip.ap--; openCourt(); store.set('auto', game); toast(`Ślub: ${n}.`); } return true; }
  if (d.dip) { envoyAct(d.dip, d.to!, d.term as X.Term); return true; } if (d.offer) { answer(+d.offer, d.yes === '1'); return true; } if (d.replay) { const r = game.rep[+d.replay]; playBattle(r.show!.r, r.show!.sides, r.show!.ter as typeof P[number]['terrain'], r.kind === 'szturm', '', r.by); return true; }
  if (d.block) { const t = d.block, on = Z.targets(game, game.player).includes(t); if (on) Z.unblock(game, game.player, t); if (on || Z.blockade(game, game.player, t)) toastAfter(on ? 'Blokada zdjęta.' : `Flota blokuje porty: ${fac(t)!.name}.`, () => { recolor(); openLand(t); }); return true; }
  if (d.rebaid) { const t = d.rebaid; if (N.back(game, t, game.player)) toastAfter('Buntownicy dostają złoto i cztery oddziały.', () => { recolor(); openLand(t); }); return true; }
  if (d.war) { if (G.declare(game, game.player, d.war)) toastAfter(`Wojna: ${fac(d.war)!.name}.`, () => { if (a) refresh(); else { recolor(); openLand(d.war!); } }); return true; }
  if (d.tac && (pend?.a ?? a)) { const q = pend?.a ?? a!; q.tac = d.tac as Tac; if (pend) preBattle(pend.a, pend.foe, pend.at); else keep(); return true; }
  if (d.unit && a) { unit = unit === +d.unit ? -1 : +d.unit; keep(); return true; }
  if (d.sec && a && a.units[unit]) { a.units[unit].s = +d.sec; a.set = true; if (!canTac(a.units, a.tac)) a.tac = TAC.find(t => canTac(a.units, t)) ?? 'mur'; keep(); return true; }
  switch (d.act) {
    case 'ship': G.buyShip(game, game.player); hud(); openLand(game.player); store.set('auto', game); return true;
    case 'split': if (a) { G.split(game, a); unit = -1; refresh(); } return true;
    case 'auto': if (a) { a.units = deploy(a.units); a.set = false; if (!canTac(a.units, a.tac)) a.tac = TAC.find(t => canTac(a.units, t)) ?? 'mur'; unit = -1; keep(); } return true;
    case 'disband': if (a && a.units[unit]) { if (a.units.length === 1) { toast('Ostatniego oddziału nie można rozpuścić.'); return true; } a.units.splice(unit, 1); unit = -1; if (!canTac(a.units, a.tac)) a.tac = TAC.find(t => canTac(a.units, t)) ?? 'mur'; keep(); } return true;
    case 'starve': if (a) { delete a.way; keep(); } return true; case 'dig': if (a && !Z.digBlock(game, a)) { a.way = 'podkop'; keep(); } return true;
    case 'stand': if (a) { delete a.avoid; keep(); } return true; case 'slip': if (a) { a.avoid = true; keep(); } return true;
    case 'bribe': if (a) { const n = P[a.at].name, ok = Z.bribe(game, a); if (ok !== null) toastAfter(ok ? `Brama otwarta! ${n} jest w Twoich rękach.` : 'Zdrajca wziął złoto i doniósł załodze.', refresh); } return true;
    case 'assault': if (a) preBattle(a, null, a.at); return true;
    case 'fight': runBattle(); return true; case 'nofight': pend = null; $('battle').hidden = true; if (a) openArmy(a.id); return true;
    case 'fast': if (bv) bv.speed = bv.speed === 1 ? 3 : 1; return true; case 'skip': bv?.skip(); return true;
    case 'endbattle': bv?.stop(); bv = null; $('battle').hidden = true; if (!mineArmy()) { pickArmy(-1); $('panel').hidden = true; } refresh(); if (game.over) next(); return true;
  } return false;
}
function keep() { const t = $('pbody').scrollTop; refresh(); $('pbody').scrollTop = t; }
function toastAfter(s: string, f: () => void) { f(); hud(); store.set('auto', game); toast(s); }


document.addEventListener('click', e => {
  unlock(); tune(); const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; const d = b.dataset; sfx(d.build ? 'build' : d.rec ? 'horn' : /^(ally|trade|pass|peace|vassal|wed)/.test(d.dip ?? '') || d.ask || d.rel ? 'seal' : 'tap'); queueMicrotask(() => { tune(); lesson(); });
  if (d.f) { pick = d.f; card(); flyTo(pick); }
  if (d.mode) { mode = d.mode as Mode; recolor(); }
  if (d.level) { level = +d.level; $('lvl').textContent = LVL[level]; for (const q of document.querySelectorAll<HTMLElement>('[data-level]')) q.setAttribute('aria-pressed', String(q === b)); }
  if (d.years) { years = +d.years; for (const q of document.querySelectorAll<HTMLElement>('[data-years]')) q.setAttribute('aria-pressed', String(q === b)); }
  if (d.prov) openProv(+d.prov);
  if (d.land) { openLand(d.land); flyTo(d.land); }
  if (d.save) { toast(store.set('slot' + d.save, game) ? 'Gra zapisana.' : 'Nie udało się zapisać gry.'); openMenu(); }
  if (d.load) { const s = revive(store.get('slot' + d.load)); if (s) play(s); else toast('Ten zapis jest uszkodzony.'); }
  if (warClick(d)) return;
  if (d.act === 'title') { game = newGame(pick, years, 1); show('title'); recolor(); flyTo('hre', minZ() * 1.5); }
});
$('new').onclick = () => { game = newGame(pick, years, 1); mode = 'state'; show('pick'); recolor(); chooser(); flyTo(pick); };
$('cont').onclick = () => { const s = revive(store.get('auto')); if (s) play(s); };
$('back').onclick = () => { show('title'); flyTo('hre', minZ() * 1.5); };
$('start').onclick = () => { play(newGame(pick, years, (Math.random() * 1e9) | 0, level)); store.set('auto', game); toast(`Rok ${START}. ${fac(pick)!.goal}.`); };
$('next').onclick = next; $('me').onclick = () => { openLand(game.player); flyTo(game.player); }; $('rank').onclick = openRank; $('menu').onclick = openMenu; $('close').onclick = closePanel;

// ---------- gesty ----------
const pts = new Map<number, { x: number; y: number }>(); let drag: { x: number; y: number; moved: boolean; d: number } | null = null, vel = { x: 0, y: 0 }, lastMove = 0;
const zoomAt = (x: number, y: number, k: number) => { const X = wx(x), Y = wy(y); cam.z = clamp(cam.z * k, minZ(), 1.8); cam.x = X - (x - vw / 2) / cam.z; cam.y = Y - (y - vh / 2) / cam.z; clampCam(); };
ov.addEventListener('pointerdown', e => { if (screen === 'title') return; ov.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); fly = null; vel = { x: 0, y: 0 }; const a = [...pts.values()]; drag = a.length === 2 ? { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, moved: true, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) } : a.length === 1 ? { x: e.clientX, y: e.clientY, moved: false, d: 0 } : drag; });
ov.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p || !drag) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (pts.size >= 2) { const [a, b] = [...pts.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, d = Math.hypot(a.x - b.x, a.y - b.y); cam.x -= (mx - drag.x) / cam.z; cam.y -= (my - drag.y) / cam.z; zoomAt(mx, my, d / (drag.d || d)); Object.assign(drag, { x: mx, y: my, d }); return; }
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return; drag.moved = true; cam.x -= dx / cam.z; cam.y -= dy / cam.z; vel = { x: vel.x * .6 + dx * .4, y: vel.y * .6 + dy * .4 }; lastMove = performance.now(); clampCam();
});
const up = (e: PointerEvent) => {
  if (!pts.delete(e.pointerId)) return; if (pts.size) { drag = { x: [...pts.values()][0].x, y: [...pts.values()][0].y, moved: true, d: 0 }; vel = { x: 0, y: 0 }; return; }
  if (performance.now() - lastMove > 60) vel = { x: 0, y: 0 };
  if (drag && !drag.moved && e.type === 'pointerup') tap(e.clientX, e.clientY); drag = null;
};
ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
function tap(x: number, y: number) {
  if (screen === 'play') { const b = badges.find(q => Math.abs(q.x - x) < 24 && Math.abs(q.y - y) < 24); if (b && !(army >= 0 && range.has(G_at(b.id)))) { openArmy(b.id); return; } }
  let i = provAt(wx(x), wy(y)); if (cam.z > .24) { let b = 26; P.forEach((p, q) => { const d = Math.hypot(sx(p.x) - x, sy(p.y) - 10 - y); if (d < b) { b = d; i = q; } }); }
  if (screen === 'pick') { const f = fac(game.owner[i] ?? ''); if (f?.hard) { pick = f.id; card(); flyTo(pick); } else if (f) toast(`${f.name}: tym państwem steruje komputer.`); return; }
  const a = mineArmy(); if (a && i < P.length && range.has(i)) { order(a, i); return; }
  if (i < P.length) openProv(i); else closePanel();
}
ov.addEventListener('wheel', e => { if (screen === 'title') return; e.preventDefault(); fly = null; zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0014)); }, { passive: false });
/** Przycisk „wstecz” w telefonie. Zwraca false, gdy nie ma czego zamknąć i można wyjść z gry. */
function goBack() {
  if (!$('battle').hidden) { document.querySelector<HTMLElement>('#battle [data-act=nofight], #battle [data-act=endbattle]')?.click(); return true; }
  if (screen === 'title') return false; if (screen === 'pick') { $('back').click(); return true; }
  if (!$('panel').hidden || army >= 0 || sel >= 0) closePanel(); else openMenu(); return true;
}
(window as unknown as { __back: () => boolean }).__back = goBack;
addEventListener('keydown', e => { if (screen !== 'play') return; if (!$('battle').hidden) return; if (e.key === 'Escape') closePanel(); if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) next(); });

// ---------- pętla ----------
let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (fly) { const k = 1 - Math.exp(-dt * 5); cam.x += (fly.x - cam.x) * k; cam.y += (fly.y - cam.y) * k; cam.z *= (fly.z / cam.z) ** k; if (Math.abs(fly.x - cam.x) * cam.z < .5 && Math.abs(fly.y - cam.y) * cam.z < .5 && Math.abs(fly.z / cam.z - 1) < .003) fly = null; clampCam(); }
  else if (!drag && Math.hypot(vel.x, vel.y) > .3) { cam.x -= vel.x / cam.z; cam.y -= vel.y / cam.z; const k = Math.exp(-dt * 5); vel.x *= k; vel.y *= k; clampCam(); }
  if (dirty) { dirty = false; view.draw(cam, vw, vh); overlay(); }
}
{ const q = store.get('dzwiek') as { m?: boolean; s?: boolean } | null; if (q) { audio.music = q.m !== false; audio.sfx = q.s !== false; } } ov.addEventListener('pointerup', () => { unlock(); tune(); queueMicrotask(lesson); });
try {
  $('title').style.setProperty('--art', `url(${art('tytul')})`); await loadAll(['cities', 'cities_m', 'troops', 'troops_m', 'ships', 'ships_m']); view = new View(gl, () => dirty = true); resize(); addEventListener('resize', resize); show('title'); recolor(); ($('new') as HTMLButtonElement).disabled = ($('cont') as HTMLButtonElement).disabled = false;
  cam.z = minZ() * 1.5; cam.x = 2500 - (wide() ? vw * .2 / cam.z : 0); cam.y = 1750 + (wide() ? 0 : vh * .2 / cam.z); clampCam(); document.fonts.ready.then(() => dirty = true); requestAnimationFrame(frame);
  Object.assign(window, { __g: { cam, tap, sx, sy, get game() { return game; }, set game(s) { play(s); }, openArmy, openProv, order, G, redraw: () => { fly = null; clampCam(); }, bench: () => { const t = performance.now(); for (let i = 0; i < 60; i++) { view.draw(cam, vw, vh); overlay(); } return (performance.now() - t) / 60; } } });
} catch (e) { $('fail').hidden = false; $('title').hidden = true; console.error(e); }
