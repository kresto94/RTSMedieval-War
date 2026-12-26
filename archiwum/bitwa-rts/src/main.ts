import { AI, type Level } from './ai.ts';
import { FACTIONS, H, KINDS, MAPS, W, type FactionId, type MapId } from './data.ts';
import { ICONS } from './icons.ts';
import { Renderer } from './render.ts';
import { DT, Sim, type Unit } from './sim.ts';
import { audio, resume, sfx, suspend, unlock } from './sound.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const LEVELS = ['Łatwy', 'Średni', 'Trudny'];
const opt = { side: 'pol' as FactionId, map: 'fields' as MapId, level: 1 as Level, sound: true, seen: false };
try { const o = JSON.parse(localStorage.getItem('choragwie') ?? '{}'); if (o.side in FACTIONS) opt.side = o.side; if (o.map in MAPS) opt.map = o.map; if ([0, 1, 2].includes(o.level)) opt.level = o.level; opt.sound = o.sound !== false; opt.seen = !!o.seen; } catch { /* bez zapisu */ }
const save = () => { try { localStorage.setItem('choragwie', JSON.stringify(opt)); } catch { /* bez zapisu */ } };
audio.on = opt.sound;

const gl = $<HTMLCanvasElement>('gl'), ov = $<HTMLCanvasElement>('ov'), g = ov.getContext('2d')!;
let ren: Renderer;
let sim: Sim, ais: AI[] = [], mode: 'menu' | 'deploy' | 'battle' | 'end' = 'menu';
let speed = 1, paused = false, acc = 0, sel = new Set<number>(), add = false, lineMode = false, run = false;
const cam = { x: W / 2, y: H / 2, z: 2 }; let vw = 1, vh = 1, dpr = 1, quality = 1;
const icons = Object.fromEntries(Object.entries(ICONS).map(([k, v]) => [k, new Path2D(v.d)]));
const svg = (k: keyof typeof ICONS) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k].d}" fill="${ICONS[k].fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>`;

// ---------- kamera ----------
const sx = (x: number) => (x - cam.x) * cam.z + vw / 2, sy = (y: number) => (y - cam.y) * cam.z + vh / 2;
const wx = (x: number) => (x - vw / 2) / cam.z + cam.x, wy = (y: number) => (y - vh / 2) / cam.z + cam.y;
const minZ = () => Math.min(vw / W, vh / H) * .92;
function clampCam() { cam.z = clamp(cam.z, minZ(), 16); const mx = Math.max(0, W / 2 - vw / cam.z / 2 + 40), my = Math.max(0, H / 2 - vh / cam.z / 2 + 60); cam.x = clamp(cam.x, W / 2 - mx, W / 2 + mx); cam.y = clamp(cam.y, H / 2 - my, H / 2 + my); }
function resize() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
  gl.width = vw * dpr * quality; gl.height = vh * dpr * quality; ov.width = vw * dpr; ov.height = vh * dpr;
  if (mode === 'menu') menuCam(); clampCam();
}
function menuCam() { const wide = vw > 720; cam.z = wide ? Math.max(vw / 330, 2.6) : 3; cam.x = W / 2 - (wide ? vw * .2 / cam.z : 0); cam.y = H / 2 + (wide ? 0 : vh * .26 / cam.z); }

// ---------- przebieg gry ----------
function newSim(player: FactionId, level: Level) {
  const foe: FactionId = player === 'pol' ? 'teu' : 'pol';
  sim = new Sim([player, foe], opt.map, (Math.random() * 1e9) | 0, [[6, 0, -3][level], [-5, 0, 3][level]]);
  ren.load(sim); acc = 0; sel.clear();
}
function menu() {
  mode = 'menu'; newSim('pol', 1); ais = [new AI(sim, 0, 1), new AI(sim, 1, 1)]; speed = 1; paused = false;
  // Bitwa w tle startuje od razu blisko zwarcia.
  for (let i = 0; i < 520; i++) { ais[0].step(); ais[1].step(); sim.step(); sim.events.length = 0; }
  menuCam(); show();
}
function deploy() {
  unlock(); newSim(opt.side, opt.level); ais = [new AI(sim, 1, opt.level)]; mode = 'deploy'; speed = 1; paused = false; run = false; lineMode = false; add = false;
  cam.z = Math.max(vw / 330, minZ()); cam.x = W / 2; cam.y = H - 95 - (vh * .1) / cam.z; clampCam();
  cards(); show(); hint(opt.seen ? 'Ustaw wojsko poniżej linii, potem ruszaj do boju.' : 'Dotknij chorągwi, a potem miejsca, gdzie ma stanąć. Mapę przesuwasz palcem, przybliżasz dwoma.', opt.seen ? 5 : 14);
}
function fight() { mode = 'battle'; sel.clear(); sfx('start'); show(); hint(opt.seen ? 'Do boju!' : 'Przeciągnij palcem od swojej chorągwi na wroga, żeby zaatakować. W razie czego włącz pauzę i wydaj rozkazy spokojnie.', opt.seen ? 2 : 12); opt.seen = true; save(); }
function finish() {
  mode = 'end'; const won = sim.winner === 0; sfx(won ? 'win' : 'lose');
  $('r-title').textContent = won ? 'Zwycięstwo' : 'Klęska';
  const t = [0, 1].map(s => sim.units.filter(u => u.side === s).reduce((a, u) => a + sim.dead(u), 0));
  $('r-sum').textContent = `Bitwa trwała ${Math.floor(sim.tick / 1200)} min ${Math.round(sim.tick / 20) % 60} s. Padło ${t[0]} Twoich ludzi i ${t[1]} wrogów.`;
  $('r-rows').innerHTML = sim.units.filter(u => u.side === 0).sort((a, b) => b.kills - a.kills).map(u => `<tr><th>${svg(u.kid)}<span>${u.name}</span></th><td>${u.start - sim.dead(u)} / ${u.start}</td><td>${u.kills}</td></tr>`).join('');
  show(); $('result').scrollTop = 0;
}
function show() {
  document.body.dataset.mode = mode;
  $('menu').hidden = mode !== 'menu'; $('hud').hidden = mode === 'menu' || mode === 'end'; $('result').hidden = mode !== 'end';
  $('go').hidden = mode !== 'deploy'; $('time').hidden = mode !== 'battle'; sync();
}
let hintT = 0;
function hint(s: string, sec = 3) { $('hint').textContent = s; $('hint').hidden = false; hintT = sec; }

// ---------- HUD ----------
function cards() {
  $('cards').innerHTML = sim.units.filter(u => u.side === 0).map(u => `<button class="card" data-u="${u.id}" aria-label="${u.name}">${svg(u.kid)}<b></b><i class="mor"><s></s></i><small>${u.k.short}</small></button>`).join('');
  $('hud').style.setProperty('--fac', FACTIONS[opt.side].color); $('hud').style.setProperty('--facink', FACTIONS[opt.side].ink);
}
const setText = (e: Element, s: string) => { if (e.textContent !== s) e.textContent = s; };
const moraleCol = (m: number) => m > 45 ? '#7fae4a' : m > 24 ? '#e0a52e' : '#d8402f';
function sync() {
  if (mode === 'menu') return;
  for (const c of document.querySelectorAll<HTMLElement>('.card')) {
    const u = sim.units[+c.dataset.u!];
    setText(c.querySelector('b')!, u.gone ? '–' : String(u.men.length));
    const m = c.querySelector<HTMLElement>('s')!; m.style.width = (u.gone ? 0 : u.morale) + '%'; m.style.background = moraleCol(u.morale);
    c.classList.toggle('sel', sel.has(u.id)); c.classList.toggle('rout', u.routing); c.classList.toggle('gone', u.gone); c.classList.toggle('fight', u.melee > 0);
    c.setAttribute('aria-pressed', String(sel.has(u.id)));
  }
  const a = sim.count(0), b = sim.count(1), p = a[0] / (a[0] + b[0] || 1) * 100;
  $('pow').style.width = p + '%'; setText($('n0'), String(a[0])); setText($('n1'), String(b[0]));
  $('pow').style.background = FACTIONS[sim.factions[0]].color; $('bar').style.background = FACTIONS[sim.factions[1]].color;
  const s = picked(), one = s.length === 1 ? s[0] : null;
  $('orders').hidden = !s.length;
  $('run').classList.toggle('on', run); $('line').classList.toggle('on', lineMode); $('add').classList.toggle('on', add);
  const shooters = s.filter(u => u.k.range); $('fire').hidden = !shooters.length; $('fire').classList.toggle('on', shooters.some(u => !u.holdFire));
  const sk = s.filter(u => u.k.range && u.k.mounted); $('skir').hidden = !sk.length; $('skir').classList.toggle('on', sk.some(u => u.skirmish));
  setText($('info'), one ? `${one.name}: ${state(one)}` : s.length ? `Wybrane oddziały: ${s.length}` : '');
  setText($('pause'), paused ? 'Wznów' : 'Pauza'); $('pause').classList.toggle('on', paused); setText($('spd'), '×' + speed);
}
function state(u: Unit) {
  const m = u.morale > 60 ? 'pewni siebie' : u.morale > 40 ? 'spokojni' : u.morale > 24 ? 'zachwiani' : 'bliscy ucieczki';
  if (mode === 'deploy') return u.k.hint;
  return (u.routing ? 'uciekają' : u.flank === 2 ? 'atakowani od tyłu, ' + m : u.flank ? 'oskrzydleni, ' + m : m) + (u.stam < 30 ? ', wyczerpani' : u.stam < 60 ? ', zmęczeni' : '') + (u.k.range ? `, strzały: ${Math.ceil(u.ammo / Math.max(1, u.men.length))}` : '');
}
const picked = () => [...sel].map(i => sim.units[i]).filter(u => sim.active(u));
function select(ids: number[], plus = add) { if (!plus) sel.clear(); for (const i of ids) if (sel.has(i)) sel.delete(i); else if (sim.active(sim.units[i])) sel.add(i); const s = picked(); run = s.length > 0 && s.every(u => u.run); sfx('tap'); sync(); }

// ---------- rozkazy ----------
const pings: { x: number; y: number; t: number; c: string }[] = [];
const zoneY = H * .62;
function faceAt(x: number, y: number, fx: number, fy: number) {
  let b = 230, a = Math.hypot(x - fx, y - fy) > 8 ? Math.atan2(y - fy, x - fx) : -Math.PI / 2;
  for (const e of sim.units) if (e.side && sim.active(e)) { const d = Math.hypot(e.cx - x, e.cy - y); if (d < b) { b = d; a = Math.atan2(e.cy - y, e.cx - x); } }
  return a;
}
function moveTo(us: Unit[], x: number, y: number) {
  if (!us.length) return;
  const cx = us.reduce((a, u) => a + u.cx, 0) / us.length, cy = us.reduce((a, u) => a + u.cy, 0) / us.length;
  const a = mode === 'deploy' ? -Math.PI / 2 : faceAt(x, y, cx, cy);
  for (const u of us) { const X = x + u.cx - cx, Y = y + u.cy - cy; if (mode === 'deploy') sim.place(u, X, Math.max(zoneY + 8, Y), a); else sim.move(u, X, Y, a, run); }
  pings.push({ x, y, t: 1, c: '#fff' }); sfx('tap');
}
function strike(us: Unit[], e: Unit) { if (mode !== 'battle') return; for (const u of us) sim.attack(u, e.id, run); if (us.length) { pings.push({ x: e.cx, y: e.cy, t: 1, c: '#ff5a43' }); sfx('tap'); } }
/** Rozkłada wybrane oddziały wzdłuż narysowanej linii frontu. */
function plan(us: Unit[], x0: number, y0: number, x1: number, y1: number) {
  let dx = x1 - x0, dy = y1 - y0; const L = Math.hypot(dx, dy); if (L < 6) return [];
  dx /= L; dy /= L;
  let a = Math.atan2(-dx, dy), ex = 0, ey = 0, n = 0;
  for (const e of sim.units) if (e.side && sim.active(e)) { ex += e.cx; ey += e.cy; n++; }
  if (n && Math.cos(a) * (ex / n - (x0 + x1) / 2) + Math.sin(a) * (ey / n - (y0 + y1) / 2) < 0) a += Math.PI;
  const tot = us.reduce((s, u) => s + u.men.length * u.k.sp, 0), sorted = [...us].sort((p, q) => p.cx * dx + p.cy * dy - q.cx * dx - q.cy * dy);
  let at = 0;
  return sorted.map(u => { const w = L * u.men.length * u.k.sp / tot, m = at + w / 2; at += w; return { u, x: x0 + dx * m, y: y0 + dy * m, ang: a, files: clamp(Math.round((w - 4) / u.k.sp), 4, Math.max(4, u.men.length / 2)) }; });
}
function drawLine(p: ReturnType<typeof plan>) {
  for (const o of p) if (mode === 'deploy') { o.u.files = Math.round(o.files); sim.place(o.u, o.x, Math.max(zoneY + 8, o.y), o.ang); } else sim.move(o.u, o.x, o.y, o.ang, run, o.files);
  if (p.length) { sfx('tap'); lineMode = false; sync(); }
}

// ---------- dotyk i mysz ----------
function pick(x: number, y: number, side: 0 | 1) {
  let best = 1e9, r: Unit | null = null;
  for (const u of sim.units) if (u.side === side && !u.gone) {
    const bx = sx(u.cx), by = sy(u.cy); let d = Math.hypot(x - bx, y - by + 18) - 24;
    for (let q = 0; q < u.men.length; q += 3) d = Math.min(d, Math.hypot(x - sx(sim.x[u.men[q]]), y - sy(sim.y[u.men[q]])) - Math.max(8, cam.z * 2));
    if (d < 0 && d < best) { best = d; r = u; }
  }
  return r;
}
const pts = new Map<number, { x: number; y: number }>();
let ges: { t: 'pan' | 'order' | 'line' | 'pinch' | 'none'; x: number; y: number; X: number; Y: number; moved: boolean; u?: Unit; d?: number; plus?: boolean } | null = null;
ov.addEventListener('pointerdown', e => {
  unlock(); if (mode !== 'deploy' && mode !== 'battle') return;
  ov.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) { const [a, b] = [...pts.values()]; ges = { t: 'pinch', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, X: 0, Y: 0, moved: true, d: Math.hypot(a.x - b.x, a.y - b.y) }; return; }
  if (pts.size > 2) return;
  const own = pick(e.clientX, e.clientY, 0), act = own && sim.active(own) ? own : undefined;
  const line = (lineMode || e.button === 2) && picked().length > 0;
  ges = { t: line ? 'line' : act ? 'order' : 'pan', x: e.clientX, y: e.clientY, X: e.clientX, Y: e.clientY, moved: false, u: act, plus: e.shiftKey || e.ctrlKey };
});
ov.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p || !ges) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ges.t === 'pinch') {
    if (pts.size < 2) return;
    const [a, b] = [...pts.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, d = Math.hypot(a.x - b.x, a.y - b.y);
    const X = wx(ges.x), Y = wy(ges.y); cam.z = clamp(cam.z * d / (ges.d || d), minZ(), 16); cam.x = X - (mx - vw / 2) / cam.z; cam.y = Y - (my - vh / 2) / cam.z; ges.x = mx; ges.y = my; ges.d = d; clampCam(); return;
  }
  ges.X = e.clientX; ges.Y = e.clientY;
  if (!ges.moved && Math.hypot(e.clientX - ges.x, e.clientY - ges.y) > 9) { ges.moved = true; if (ges.t === 'order' && ges.u && !sel.has(ges.u.id)) select([ges.u.id], false); }
  if (ges.t === 'pan' && ges.moved) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); }
});
const up = (e: PointerEvent) => {
  if (!pts.delete(e.pointerId)) return;
  const q = ges; if (!q) return;
  if (q.t === 'pinch') { ges = pts.size ? { ...q, t: 'none' } : null; return; }
  ges = null; if (e.type === 'pointercancel' || q.t === 'none') return;
  const x = e.clientX, y = e.clientY, s = picked();
  if (q.t === 'line' && q.moved) return drawLine(plan(s, wx(q.x), wy(q.y), wx(x), wy(y)));
  if (q.t === 'pan' && q.moved) return;
  const foe = pick(x, y, 1);
  if (q.t === 'order' && !q.moved) return select([q.u!.id], add || !!q.plus || sel.size === 1 && sel.has(q.u!.id));
  if (foe && s.length && mode === 'battle') return strike(s, foe);
  if (foe && !s.length) return hint(`${foe.name}: ${foe.men.length} ludzi, ${foe.k.hint}`, 4);
  if (s.length) moveTo(s, wx(x), wy(y));
};
ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
ov.addEventListener('contextmenu', e => e.preventDefault());
ov.addEventListener('wheel', e => { if (mode === 'menu' || mode === 'end') return; e.preventDefault(); const X = wx(e.clientX), Y = wy(e.clientY); cam.z = clamp(cam.z * Math.exp(-e.deltaY * .0015), minZ(), 16); cam.x = X - (e.clientX - vw / 2) / cam.z; cam.y = Y - (e.clientY - vh / 2) / cam.z; clampCam(); }, { passive: false });
let lastCard = { id: -1, t: 0 };
$('cards').addEventListener('click', e => {
  const c = (e.target as Element).closest<HTMLElement>('.card'); if (!c) return; const id = +c.dataset.u!, u = sim.units[id], me = e as MouseEvent;
  if (lastCard.id === id && performance.now() - lastCard.t < 350 && !u.gone) { cam.x = u.cx; cam.y = u.cy; clampCam(); if (!sel.has(id)) select([id]); lastCard.id = -1; return; }
  lastCard = { id, t: performance.now() }; select([id], add || me.shiftKey || me.ctrlKey || sel.size === 1 && sel.has(id));
});
const on = (id: string, f: () => void) => $(id).addEventListener('click', () => { unlock(); f(); });
const mine = (f: (u: Unit) => boolean) => sim.units.filter(u => u.side === 0 && sim.active(u) && f(u)).map(u => u.id);
on('all', () => { const a = mine(() => true); if (picked().length === a.length) { sel.clear(); sync(); } else select(a, false); });
on('g-inf', () => select(mine(u => u.k.cls === 'inf'), false)); on('g-mis', () => select(mine(u => u.k.range > 0), false)); on('g-cav', () => select(mine(u => u.k.cls === 'cav'), false));
on('add', () => { add = !add; sync(); }); on('none', () => { sel.clear(); lineMode = false; sync(); });
on('run', () => { run = !run; for (const u of picked()) u.run = run; sync(); });
on('line', () => { lineMode = !lineMode; if (lineMode) hint('Narysuj palcem linię frontu. Długa daje płytki szyk, krótka głęboki.', 5); sync(); });
on('stop', () => { for (const u of picked()) sim.hold(u); sync(); });
on('fire', () => { const s = picked().filter(u => u.k.range), v = s.some(u => !u.holdFire); s.forEach(u => u.holdFire = v); sync(); });
on('skir', () => { const s = picked().filter(u => u.k.range && u.k.mounted), v = s.some(u => u.skirmish); s.forEach(u => u.skirmish = !v); sync(); });
const togglePause = () => { paused = !paused; sync(); if (paused) hint('Pauza. Możesz dalej wydawać rozkazy.', 3); };
on('pause', togglePause); on('spd', () => { speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; sync(); });
on('go', fight); on('start', deploy); on('again', deploy); on('tomenu', menu);
on('quit', () => { paused = true; $('leave').hidden = false; sync(); }); on('stay', () => { paused = false; $('leave').hidden = true; sync(); }); on('exit', () => { $('leave').hidden = true; menu(); });
for (const id of ['snd', 'snd2']) on(id, () => { opt.sound = audio.on = !audio.on; save(); sndLabel(); });
function sndLabel() { for (const id of ['snd', 'snd2']) setText($(id), audio.on ? 'Dźwięk: tak' : 'Dźwięk: nie'); }
addEventListener('keydown', e => {
  if (mode !== 'battle' && mode !== 'deploy' || !$('leave').hidden) return;
  if (e.code === 'Space' && mode === 'battle') { e.preventDefault(); (document.activeElement as HTMLElement)?.blur?.(); togglePause(); }
  if (e.key === 'Escape') $('none').click(); if (e.key === 'r') $('run').click(); if (e.key === 'f') $('line').click();
  if (e.ctrlKey && e.key === 'a') { e.preventDefault(); $('all').click(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'battle') paused = true; suspend(); } else { resume(); sync(); } });

// ---------- menu ----------
function radios() {
  const mk = (box: string, name: string, items: [string, string][], cur: string, set: (v: string) => void) => {
    $(box).innerHTML = items.map(([v, l]) => `<label><input type="radio" name="${name}" id="${name}-${v}" value="${v}" ${v === cur ? 'checked' : ''}><span>${l}</span></label>`).join('');
    $(box).addEventListener('change', e => { set((e.target as HTMLInputElement).value); save(); note(); });
  };
  const note = () => { $('maphint').textContent = MAPS[opt.map].hint; };
  mk('o-side', 'side', [['pol', 'Polska'], ['teu', 'Krzyżacy']], opt.side, v => opt.side = v as FactionId);
  mk('o-map', 'map', Object.entries(MAPS).map(([k, m]) => [k, m.name]), opt.map, v => { opt.map = v as MapId; menu(); });
  mk('o-lvl', 'lvl', LEVELS.map((l, i) => [String(i), l]), String(opt.level), v => opt.level = +v as Level);
  note();
}

// ---------- nakładka ----------
function banner(u: Unit, a: number) {
  const f = FACTIONS[sim.factions[u.side]], s = clamp(.72 + cam.z * .06, .78, 1.12);
  const lead = u.moving ? a : 0; void lead;
  g.save(); g.translate(sx(u.cx), sy(u.cy) - 8); g.scale(s, s);
  if (u.routing) g.globalAlpha = .55 + .35 * Math.sin(performance.now() / 120);
  g.strokeStyle = '#2b1a0c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-13, 10); g.lineTo(-13, -31); g.stroke();
  g.beginPath(); g.moveTo(-13, -30); g.lineTo(15, -30); g.lineTo(15, -3); g.lineTo(8, -7); g.lineTo(1, -2); g.lineTo(-6, -7); g.lineTo(-13, -3); g.closePath();
  g.fillStyle = u.routing ? '#f7f3ea' : f.color; g.fill(); g.lineWidth = sel.has(u.id) ? 3 : 1.6; g.strokeStyle = sel.has(u.id) ? '#ffd45e' : '#1a100a'; g.stroke();
  g.save(); g.translate(-9, -29); g.scale(.86, .86); g.lineWidth = 2; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = g.fillStyle = u.routing ? '#1b1a19' : f.ink; g.stroke(icons[u.kid]); if (ICONS[u.kid].fill) g.fill(icons[u.kid]); g.restore();
  g.fillStyle = '#17100b'; g.fillRect(-14, 1, 30, 5); g.fillStyle = moraleCol(u.morale); g.fillRect(-13, 2, 28 * u.men.length / u.start, 3);
  if (u.flank && !u.routing) { g.fillStyle = '#ff5a43'; g.beginPath(); g.moveTo(20, -30); g.lineTo(27, -18); g.lineTo(13, -18); g.fill(); g.fillStyle = '#fff'; g.fillRect(19, -26, 2, 4); g.fillRect(19, -21, 2, 2); }
  g.restore();
}
function box(x: number, y: number, ang: number, w: number, d: number, fill: string, stroke: string) {
  g.save(); g.translate(sx(x), sy(y)); g.rotate(ang); g.fillStyle = fill; g.strokeStyle = stroke; g.lineWidth = 1.8; const W2 = w * cam.z, D = Math.max(4, d * cam.z);
  g.beginPath(); g.rect(-D / 2, -W2 / 2, D, W2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(D / 2, -7); g.lineTo(D / 2 + 9, 0); g.lineTo(D / 2, 7); g.fillStyle = stroke; g.fill(); g.restore();
}
const depth = (u: Unit, files: number) => Math.ceil(u.men.length / Math.max(1, files)) * u.k.sp * 1.1;
function arrowTo(x: number, y: number, X: number, Y: number, c: string, wd: number) {
  const a = Math.atan2(Y - y, X - x); g.strokeStyle = g.fillStyle = c; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(X - Math.cos(a) * 9, Y - Math.sin(a) * 9); g.stroke();
  g.beginPath(); g.moveTo(X, Y); g.lineTo(X - Math.cos(a - .45) * 15, Y - Math.sin(a - .45) * 15); g.lineTo(X - Math.cos(a + .45) * 15, Y - Math.sin(a + .45) * 15); g.fill();
}
function overlay(dt: number) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, vw, vh);
  if (mode === 'deploy') { const y = sy(zoneY); g.fillStyle = 'rgba(20,10,5,.34)'; g.fillRect(0, 0, vw, y); g.setLineDash([10, 7]); g.strokeStyle = '#fff4e6'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); g.lineTo(vw, y); g.stroke(); g.setLineDash([]); }
  for (const u of picked()) {
    const f = Math.min(u.files, u.men.length);
    box(u.cx, u.cy, u.ang, f * u.k.sp + 3, depth(u, f) + 3, 'rgba(255,212,94,.10)', '#ffd45e');
    const o = u.order;
    if (o.t === 'move') { arrowTo(sx(u.cx), sy(u.cy), sx(o.x), sy(o.y), 'rgba(255,255,255,.75)', 2); box(o.x, o.y, o.ang, f * u.k.sp, depth(u, f), 'rgba(255,255,255,.10)', 'rgba(255,255,255,.6)'); }
    if (o.t === 'attack') { const t = sim.units[o.target]; if (!t.gone) arrowTo(sx(u.cx), sy(u.cy), sx(t.cx), sy(t.cy), 'rgba(255,90,67,.9)', 2.5); }
    if (u.k.range && u.ammo > 0) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(sx(u.cx), sy(u.cy), u.k.range * cam.z, u.ang - .75, u.ang + .75); g.stroke(); }
  }
  for (const u of [...sim.units].sort((a, b) => a.cy - b.cy)) if (!u.gone) banner(u, 0);
  if (ges?.moved && ges.t === 'order') { const e = pick(ges.X, ges.Y, 1), c = e && mode === 'battle' ? '#ff5a43' : '#fff'; for (const u of picked()) arrowTo(sx(u.cx), sy(u.cy), ges.X, ges.Y, c, 3.5); }
  if (ges?.moved && ges.t === 'line') for (const o of plan(picked(), wx(ges.x), wy(ges.y), wx(ges.X), wy(ges.Y))) box(o.x, o.y, o.ang, o.files * o.u.k.sp, depth(o.u, o.files), 'rgba(255,212,94,.25)', '#ffd45e');
  for (let i = pings.length; i--;) { const p = pings[i]; p.t -= dt * 2; if (p.t <= 0) { pings.splice(i, 1); continue; } g.strokeStyle = p.c; g.globalAlpha = p.t; g.lineWidth = 3; g.beginPath(); g.arc(sx(p.x), sy(p.y), 8 + (1 - p.t) * 26, 0, 7); g.stroke(); g.globalAlpha = 1; }
}

// ---------- pętla ----------
let last = performance.now(), syncT = 0, slowT = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (hintT > 0 && (hintT -= dt) <= 0) $('hint').hidden = true;
  if ((mode === 'battle' || mode === 'menu') && !paused) {
    acc += dt * speed;
    for (let q = 0; acc >= DT; q++) {
      if (q > 9) { acc = 0; break; }
      for (const a of ais) a.step();
      sim.step(); acc -= DT;
    }
    if (mode === 'battle') for (const e of sim.events) {
      const u = sim.units[e.unit];
      if (e.t === 'hit' || e.t === 'volley' || e.t === 'charge') sfx(e.t);
      if (e.t === 'rout') { sfx('rout'); hint(u.side ? `${u.name} wroga uciekają!` : `${u.name}: Twoi ludzie uciekają!`); sel.delete(u.id); }
      if (e.t === 'rally' && !u.side) hint(`${u.name}: oddział wraca pod komendę.`);
      if (e.t === 'general') hint(u.side ? 'Wódz wroga pokonany! Morale przeciwnika spada.' : 'Straciliśmy dowódcę! Morale armii spada.', 4);
    }
    sim.events.length = 0;
    if (sim.winner >= 0) { if (mode === 'menu') menu(); else finish(); }
    // Na słabszym GPU schodzimy z rozdzielczością samej sceny.
    slowT = slowT * .97 + dt * .03; if (slowT > .03 && quality > .55 && sim.tick > 100) { quality -= .15; slowT = .016; resize(); }
  }
  ren.draw(paused ? 1 : clamp(acc / DT, 0, 1), cam.x, cam.y, 2 * cam.z / vw, 2 * cam.z / vh);
  overlay(dt);
  if ((syncT += dt) > .2) { syncT = 0; if (mode === 'battle') sync(); }
}
try {
  ren = new Renderer(gl); resize(); radios(); sndLabel(); menu(); addEventListener('resize', resize); requestAnimationFrame(frame);
  (window as any).__g = { get sim() { return sim; }, get mode() { return mode; }, cam, sel, sx, sy, fight, set speed(v: number) { speed = v; }, KINDS };
} catch (e) { $('fail').hidden = false; $('menu').hidden = true; console.error(e); }
