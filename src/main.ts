import { armsSvg, iconSvg } from './arms.ts';
import { citySprite } from './cities.ts';
import { FACTIONS } from './factions.ts';
import { budget, endTurn, fac, lands, newGame, people, provIncome, ranking, revive, START, type State } from './game.ts';
import { countryLabels, type Label } from './labels.ts';
import { View, type Cam } from './view.ts';
import { FAITH, MAP, P, provAt, TERRAIN } from './world.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), num = (n: number) => Math.round(n).toLocaleString('pl-PL');
const store = { get(k: string) { try { return JSON.parse(localStorage.getItem('chor.' + k) ?? 'null'); } catch { return null; } }, set(k: string, v: unknown) { try { localStorage.setItem('chor.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
type Mode = 'state' | 'faith' | 'wealth' | 'terrain';
let game: State = newGame('pol', 100, 1), screen: 'title' | 'pick' | 'play' = 'title', mode: Mode = 'state', pick = 'pol', years = 220, sel = -1, labels: Label[] = [], dirty = true;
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
const wealth = (v: number) => v < .5 ? mix('#c9503a', '#f0cf62', v * 2) : mix('#f0cf62', '#3f8f4a', v * 2 - 1);
function recolor() {
  const inc = P.map((_, i) => provIncome(game, i)), order = [...inc].sort((a, b) => a - b), rank = (v: number) => order.indexOf(v) / (order.length - 1);
  view.setOwners(game.owner, P.map((p, i) => mode === 'state' ? fac(game.owner[i])?.color ?? null : mode === 'faith' ? FAITH[p.faith][1] : mode === 'terrain' ? TERRAIN[p.terrain][1] : wealth(rank(inc[i]))));
  labels = countryLabels(game.owner);
  $('legend').innerHTML = mode === 'state' ? '' : (mode === 'faith' ? Object.values(FAITH) : mode === 'terrain' ? Object.values(TERRAIN) : [['ubogie', wealth(.1)], ['średnie', wealth(.5)], ['bogate', wealth(1)]]).map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('');
  for (const b of document.querySelectorAll<HTMLElement>('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); dirty = true;
}

// ---------- nakładka ----------
const FONT = '"Grenze Gotisch","Alegreya Sans",serif';
function text(s: string, x: number, y: number, fill: string, halo: string, w: number) { g.lineWidth = w; g.strokeStyle = halo; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y); }
function overlay() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, vw, vh); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const z = cam.z, on = (x: number, y: number, m = 60) => x > -m && y > -m && x < vw + m && y < vh + m;
  g.globalAlpha = .75; for (const [n, x, y, s] of MAP.seas) { const X = sx(x), Y = sy(y), f = clamp(92 * s * z, 0, 44); if (f < 13 || !on(X, Y, 200)) continue; g.font = `500 ${f}px ${FONT}`; g.letterSpacing = f * .12 + 'px'; g.fillStyle = '#cfe6e4'; g.fillText(n, X, Y); } g.globalAlpha = 1; g.letterSpacing = '0px';
  const cs = clamp(.30 + z * .62, .34, .95), showNames = z > (mode === 'state' ? .52 : .32), busy: [number, number, number, number][] = [];
  const order = P.map((_, i) => i).sort((a, b) => P[a].y - P[b].y);
  if (z > .17) for (const i of order) { const p = P[i], X = sx(p.x), Y = sy(p.y); if (!on(X, Y)) continue; const f = fac(game.owner[i]), cap = f?.capital === p.name && game.owner[i] !== ''; if (z < (mode === 'state' ? .36 : .26) && !cap) continue; const im = citySprite(p.fort, f?.color ?? '#b9ad97', cap, p.faith), w = 72 * cs * 1.2, h = 60 * cs * 1.2; g.drawImage(im, X - w / 2, Y - h * .84, w, h); busy.push([X - w * .4, Y - h * .6, X + w * .4, Y]); }
  if (showNames) { const s = clamp(11.5 + z * 7, 13, 21), hits: typeof busy = [...busy]; for (const i of [...order].sort((a, b) => (i2(b)) - (i2(a)))) { const p = P[i], X = sx(p.x), Y = sy(p.y) + s * .75; if (!on(X, Y)) continue; g.font = `700 ${s}px "Alegreya Sans",sans-serif`; const w = g.measureText(p.name).width / 2 + 2, r: [number, number, number, number] = [X - w, Y - s * .5, X + w, Y + s * .5]; if (i !== sel && hits.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] - 3 && r[3] > q[1])) continue; hits.push(r); text(p.name, X, Y, '#241812', 'rgba(250,240,214,.92)', 4); } }
  const fade = clamp((.535 - z) / .03, 0, 1);
  if (fade > 0 && mode === 'state') { const lab = labels.map(l => { let f = 100; g.font = `700 100px ${FONT}`; const k = l.text.length > 6 ? 4 : 10; g.letterSpacing = k + 'px'; const w = g.measureText(l.text).width; f = Math.min(l.len * z / w * 100, l.hgt * z); return { l, f: clamp(f, 0, 58), k }; });
    const taken: [number, number, number][] = [];
    for (const { l, f, k } of lab.sort((a, b) => b.f - a.f)) { const F = Math.max(f, z > .22 ? 14 : 12), X = sx(l.x); let Y = sy(l.y); if (f < 6 || !on(X, Y, 300)) continue; g.font = `700 ${F}px ${FONT}`; const W = g.measureText(l.text).width / 2 * Math.cos(l.ang); for (const [x, y, w] of taken) if (Math.abs(x - X) < w + W && Math.abs(y - Y) < F * 1.1) Y = y + (Y <= y ? -1 : 1) * F * 1.2; taken.push([X, Y, W]); g.save(); g.translate(X, Y); g.rotate(l.ang); g.globalAlpha = fade; g.font = `700 ${F}px ${FONT}`; g.letterSpacing = k * F / 100 + 'px'; text(l.text, 0, 0, '#1d120c', 'rgba(255,246,222,.80)', Math.max(3, F * .11)); g.restore(); } g.letterSpacing = '0px'; }
}
const i2 = (i: number) => (i === sel ? 1e6 : 0) + (fac(game.owner[i])?.capital === P[i].name ? 5e3 : 0) + P[i].pop;

// ---------- interfejs ----------
const stat = (icon: Parameters<typeof iconSvg>[0], v: string, l: string) => `<div class="stat">${iconSvg(icon)}<b>${v}</b><small>${l}</small></div>`;
function show(s: typeof screen) { screen = s; document.body.dataset.screen = s; for (const id of ['title', 'pick', 'play']) $(id).hidden = id !== s; closePanel(); if (s === 'title') { $('cont').hidden = !revive(store.get('auto')); } dirty = true; }
function chooser() {
  $('shields').innerHTML = FACTIONS.filter(f => f.hard).map(f => `<button data-f="${f.id}" aria-label="${f.name}" aria-pressed="${f.id === pick}">${armsSvg(f.id)}</button>`).join(''); card();
}
function card() {
  const f = fac(pick)!, l = lands(game, pick), b = budget(game, pick);
  $('pcard').innerHTML = `<h2>${f.name}</h2><p class="ruler">${f.ruler}, ${f.title}</p><div class="stats">${stat('castle', String(l.length), 'prowincje')}${stat('village', num(people(game, pick)) + ' tys.', 'ludność')}${stat('coins', num(b.income), 'dochód')}</div><p><b>${f.trait!.split(': ')[0]}.</b> ${f.trait!.split(': ')[1][0].toUpperCase() + f.trait!.split(': ')[1].slice(1)}.</p><p><b>Cel.</b> ${f.goal}.</p><p><b>Trudność.</b> ${['', 'łatwa', 'średnia', 'trudna'][f.hard!]}</p>`;
  for (const e of document.querySelectorAll<HTMLElement>('#shields button')) { const on = e.dataset.f === pick; e.setAttribute('aria-pressed', String(on)); if (on) e.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
}
function hud() {
  const f = fac(game.player)!, b = budget(game, f.id);
  $('me').innerHTML = armsSvg(f.id); $('me').setAttribute('aria-label', f.name); $('year').textContent = String(game.year);
  $('gold').innerHTML = `${iconSvg('coins')}<b>${num(game.gold[f.id])}</b><em class="${b.net < 0 ? 'neg' : ''}">${b.net < 0 ? '−' : '+'}${num(Math.abs(b.net))}</em>`; $('folk').innerHTML = `${iconSvg('village')}<b>${num(people(game, f.id))} tys.</b>`;
  $<HTMLButtonElement>('next').disabled = game.year >= game.end;
}
function openPanel(html: string) { $('pbody').innerHTML = html; $('panel').hidden = false; $('toast').hidden = true; $('panel').scrollTop = 0; }
function closePanel() { $('panel').hidden = true; if (sel >= 0) { sel = -1; view?.select(-1); dirty = true; } }
function openProv(i: number) {
  sel = i; view.select(i); dirty = true; const p = P[i], f = fac(game.owner[i]), h = game.harvest[i];
  openPanel(`<header>${armsSvg(f?.id ?? 'none')}<div><h2>${p.name}</h2><p>${f ? `<button class="link" data-land="${f.id}">${f.name}</button>` : 'ziemia niezależna'}</p></div></header><div class="stats">${stat('village', num(game.pop[i]) + ' tys.', 'ludność')}${stat('coins', num(provIncome(game, i)), 'dochód')}${stat('white-tower', p.fort ? String(p.fort) : 'brak', 'forteca')}</div>
  <dl><dt>Teren</dt><dd>${TERRAIN[p.terrain][0]}</dd><dt>Żyzność</dt><dd><span class="pips">${'<i></i>'.repeat(p.fert)}${'<i class="o"></i>'.repeat(5 - p.fert)}</span></dd><dt>Towar</dt><dd>${p.good}</dd><dt>Wiara</dt><dd>${FAITH[p.faith][0]}</dd><dt>Port</dt><dd>${p.port ? 'jest' : 'brak'}</dd><dt>Zbiory</dt><dd>${h < .82 ? 'nieurodzaj' : h > 1.2 ? 'obfite' : 'zwykłe'}</dd><dt>Sąsiedzi</dt><dd>${p.adj.length ? p.adj.map(a => `<button class="link" data-prov="${a}">${P[a].name}</button>`).join(', ') : 'tylko morze'}</dd></dl>`);
}
function openLand(id: string) {
  const f = fac(id)!, l = lands(game, id), b = budget(game, id), r = ranking(game), k = r.findIndex(q => q.f.id === id) + 1; if (sel >= 0) { sel = -1; view.select(-1); }
  openPanel(`<header>${armsSvg(id)}<div><h2>${f.name}</h2><p>${f.ruler}, ${f.title}</p></div></header><div class="stats">${stat('castle', String(l.length), 'prowincje')}${stat('village', num(people(game, id)) + ' tys.', 'ludność')}${stat('laurel-crown', k + '.', 'miejsce')}</div>
  <dl>${f.trait ? `<dt>Cecha</dt><dd>${f.trait}</dd><dt>Cel</dt><dd>${f.goal}</dd>` : ''}<dt>Wiara</dt><dd>${FAITH[f.faith][0]}</dd><dt>Skarbiec</dt><dd>${num(game.gold[id])} grzywien</dd><dt>Dochód</dt><dd>+${num(b.income)} rocznie</dd><dt>Dwór</dt><dd>−${num(b.court)}</dd><dt>Twierdze</dt><dd>−${num(b.forts)}</dd><dt>Ziemie</dt><dd>${l.map(i => `<button class="link" data-prov="${i}">${P[i].name}</button>`).join(', ')}</dd></dl>`); dirty = true;
}
function openRank() { openPanel(`<header><div><h2>Potęgi świata</h2><p>Rok ${game.year}. Prestiż liczy się z ziem, ludności i dochodu.</p></div></header><ol class="rank">${ranking(game).filter(r => r.n).map(r => `<li${r.f.id === game.player ? ' class="me"' : ''}><button data-land="${r.f.id}">${armsSvg(r.f.id)}<span>${r.f.name}</span><small>${r.n} prow.</small><b>${num(r.score)}</b></button></li>`).join('')}</ol>`); }
function openMenu() {
  const slots = [1, 2, 3, 4, 5].map(n => [n, revive(store.get('slot' + n))] as const);
  openPanel(`<header><div><h2>Kronika</h2><p>Gra zapisuje się sama po każdej turze.</p></div></header><div class="slots">${slots.map(([n, s]) => `<div>${s ? armsSvg(s.player) : armsSvg('none')}<span>${s ? `<b>${fac(s.player)!.name}</b> rok ${s.year}` : 'Puste miejsce'}</span><button data-save="${n}">Zapisz</button>${s ? `<button data-load="${n}">Wczytaj</button>` : ''}</div>`).join('')}</div><div class="row"><button data-act="title">Ekran tytułowy</button></div><p class="fine">Mapa: Natural Earth. Figury herbów i ikony: Game-icons.net, licencja CC BY 3.0. Kroje: Grenze Gotisch i Alegreya Sans, licencja OFL.</p>`);
}
let toastT = 0;
function toast(s: string) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(toastT); toastT = window.setTimeout(() => $('toast').hidden = true, 3800); }
function play(s: State) { game = s; show('play'); recolor(); hud(); flyTo(game.player); }
function next() {
  if (game.year >= game.end) return; game = endTurn(game); const ok = store.set('auto', game); recolor(); hud();
  if (sel >= 0) openProv(sel);
  toast(game.year >= game.end ? `Rok ${game.year}. Koniec kampanii. Twoje miejsce: ${ranking(game).findIndex(r => r.f.id === game.player) + 1}.` : !ok ? 'Nie udało się zapisać gry w pamięci telefonu.' : game.log.join(' ') || `Rok ${game.year} minął spokojnie.`);
  if (game.year >= game.end) openRank();
}

document.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; const d = b.dataset;
  if (d.f) { pick = d.f; card(); flyTo(pick); }
  if (d.mode) { mode = d.mode as Mode; recolor(); }
  if (d.years) { years = +d.years; for (const q of document.querySelectorAll<HTMLElement>('[data-years]')) q.setAttribute('aria-pressed', String(q === b)); }
  if (d.prov) { openProv(+d.prov); fly = { x: P[+d.prov].x, y: P[+d.prov].y, z: Math.max(cam.z, .5) }; }
  if (d.land) { openLand(d.land); flyTo(d.land); }
  if (d.save) { toast(store.set('slot' + d.save, game) ? 'Gra zapisana.' : 'Nie udało się zapisać gry.'); openMenu(); }
  if (d.load) { const s = revive(store.get('slot' + d.load)); if (s) play(s); else toast('Ten zapis jest uszkodzony.'); }
  if (d.act === 'title') { game = newGame(pick, years, 1); show('title'); recolor(); flyTo('hre', minZ() * 1.5); }
});
$('new').onclick = () => { game = newGame(pick, years, 1); mode = 'state'; show('pick'); recolor(); chooser(); flyTo(pick); };
$('cont').onclick = () => { const s = revive(store.get('auto')); if (s) play(s); };
$('back').onclick = () => { show('title'); flyTo('hre', minZ() * 1.5); };
$('start').onclick = () => { play(newGame(pick, years, (Math.random() * 1e9) | 0)); store.set('auto', game); toast(`Rok ${START}. ${fac(pick)!.goal}.`); };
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
  let i = provAt(wx(x), wy(y)); if (cam.z > .24) { let b = 26; P.forEach((p, q) => { const d = Math.hypot(sx(p.x) - x, sy(p.y) - 10 - y); if (d < b) { b = d; i = q; } }); }
  if (screen === 'pick') { const f = fac(game.owner[i] ?? ''); if (f?.hard) { pick = f.id; card(); flyTo(pick); } else if (f) toast(`${f.name}: tym państwem steruje komputer.`); return; }
  if (i < P.length) openProv(i); else closePanel();
}
ov.addEventListener('wheel', e => { if (screen === 'title') return; e.preventDefault(); fly = null; zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0014)); }, { passive: false });
addEventListener('keydown', e => { if (screen !== 'play') return; if (e.key === 'Escape') closePanel(); if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) next(); });

// ---------- pętla ----------
let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (fly) { const k = 1 - Math.exp(-dt * 5); cam.x += (fly.x - cam.x) * k; cam.y += (fly.y - cam.y) * k; cam.z *= (fly.z / cam.z) ** k; if (Math.abs(fly.x - cam.x) * cam.z < .5 && Math.abs(fly.y - cam.y) * cam.z < .5 && Math.abs(fly.z / cam.z - 1) < .003) fly = null; clampCam(); }
  else if (!drag && Math.hypot(vel.x, vel.y) > .3) { cam.x -= vel.x / cam.z; cam.y -= vel.y / cam.z; const k = Math.exp(-dt * 5); vel.x *= k; vel.y *= k; clampCam(); }
  if (dirty) { dirty = false; view.draw(cam, vw, vh); overlay(); }
}
try {
  view = new View(gl, () => dirty = true); resize(); addEventListener('resize', resize); show('title'); recolor();
  cam.z = minZ() * 1.5; cam.x = 2500 - (wide() ? vw * .2 / cam.z : 0); cam.y = 1750 + (wide() ? 0 : vh * .2 / cam.z); clampCam(); document.fonts.ready.then(() => dirty = true); requestAnimationFrame(frame);
  Object.assign(window, { __g: { cam, tap, sx, sy, get game() { return game; }, set game(s) { play(s); }, redraw: () => { fly = null; clampCam(); }, bench: () => { const t = performance.now(); for (let i = 0; i < 60; i++) { view.draw(cam, vw, vh); overlay(); } return (performance.now() - t) / 60; } } });
} catch (e) { $('fail').hidden = false; $('title').hidden = true; console.error(e); }
