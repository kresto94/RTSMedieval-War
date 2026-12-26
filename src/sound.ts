// Dźwięk i muzyka generowane w locie. Melodie układa program według skali kultury, bez nagrań i bez cudzych utworów.
import { rng } from './rng.ts';
export type Cue = 'tap' | 'coin' | 'build' | 'seal' | 'event' | 'bad' | 'year' | 'horn' | 'hit' | 'volley' | 'charge' | 'rout' | 'win' | 'lose' | 'bell';
export type Mood = 'lat' | 'slav' | 'nord' | 'ort' | 'isl' | 'war';
/** Skale w półtonach od dźwięku podstawowego. */
const SCALE: Record<Mood, number[]> = { lat: [0, 2, 3, 5, 7, 9, 10], slav: [0, 2, 3, 5, 7, 8, 10], nord: [0, 2, 3, 5, 7, 10], ort: [0, 1, 3, 5, 7, 8, 10], isl: [0, 1, 4, 5, 7, 8, 10], war: [0, 1, 3, 5, 7, 8, 10] };
const ROOT: Record<Mood, number> = { lat: 146.83, slav: 130.81, nord: 110, ort: 123.47, isl: 146.83, war: 82.41 }, BEAT: Record<Mood, number> = { lat: .42, slav: .46, nord: .5, ort: .56, isl: .36, war: .2 };
type AC = BaseAudioContext; interface Rig { c: AC; out: AudioNode; noise: AudioBuffer; plucks: Map<string, AudioBuffer>; amp: AudioNode }
function rig(c: AC, out: AudioNode): Rig {
  const noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = noise.getChannelData(0), r = rng(7); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  // Wzmacniacz gitarowy: przester, a za nim filtr naśladujący kolumnę.
  const drive = c.createWaveShaper(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 9) * .8 + Math.tanh(x * 30) * .15; } drive.curve = curve;
  const hp = c.createBiquadFilter(), mid = c.createBiquadFilter(), lp = c.createBiquadFilter(), g = c.createGain(); hp.type = 'highpass'; hp.frequency.value = 75; mid.type = 'peaking'; mid.frequency.value = 1500; mid.gain.value = 5; lp.type = 'lowpass'; lp.frequency.value = 4300; g.gain.value = .3; drive.connect(hp).connect(mid).connect(lp).connect(g).connect(out);
  return { c, out, noise, plucks: new Map(), amp: drive };
}
/** Struna szarpana (Karplus-Strong). mute: krótkie, tłumione uderzenie. */
function pluck(R: Rig, f: number, len: number, bright: number): AudioBuffer {
  const k = `${Math.round(f * 4)}|${len}|${bright}`; let b = R.plucks.get(k); if (b) return b; const sr = R.c.sampleRate, n = Math.floor(sr * len), p = Math.max(2, Math.round(sr / f)), line = new Float32Array(p), r = rng(Math.round(f * 10)); let y = 0; for (let i = 0; i < p; i++) { y += ((r() * 2 - 1) - y) * bright; line[i] = y; }
  b = R.c.createBuffer(1, n, sr); const d = b.getChannelData(0), damp = Math.pow(.001, 1 / (len * f)); for (let i = 0, j = 0; i < n; i++) { const q = (j + 1) % p; d[i] = line[j] * Math.min(1, (n - i) / (sr * .02)); line[j] = (line[j] * .5 + line[q] * .5) * damp; j = q; } if (R.plucks.size > 160) R.plucks.clear(); R.plucks.set(k, b); return b;
}
function string(R: Rig, t: number, f: number, g: number, len = 1.8, bright = .45, to: AudioNode = R.out) { const s = R.c.createBufferSource(), v = R.c.createGain(); s.buffer = pluck(R, f, len, bright); v.gain.value = g; s.connect(v).connect(to); s.start(t); }
function burst(R: Rig, t: number, f: number, q: number, g: number, len: number, type: BiquadFilterType = 'bandpass', to = f) { const s = R.c.createBufferSource(), b = R.c.createBiquadFilter(), v = R.c.createGain(); s.buffer = R.noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(v).connect(R.out); s.start(t, (f * 7 + t * 13) % .5, len + .02); }
function tone(R: Rig, t: number, f: number, g: number, len: number, type: OscillatorType, cut: number, att = .05, bend = 1) { const o = R.c.createOscillator(), b = R.c.createBiquadFilter(), v = R.c.createGain(); o.type = type; o.frequency.setValueAtTime(f * bend, t); o.frequency.linearRampToValueAtTime(f, t + Math.min(.09, len / 3)); b.type = 'lowpass'; b.frequency.value = cut; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + att); v.gain.setValueAtTime(g, t + Math.max(att, len * .6)); v.gain.linearRampToValueAtTime(0, t + len); o.connect(b).connect(v).connect(R.out); o.start(t); o.stop(t + len + .02); }
const drum = (R: Rig, t: number, f: number, g: number) => { const o = R.c.createOscillator(), v = R.c.createGain(); o.frequency.setValueAtTime(f * 2.2, t); o.frequency.exponentialRampToValueAtTime(f, t + .07); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(v).connect(R.out); o.start(t); o.stop(t + .32); burst(R, t, 900, .7, g * .25, .05); };
const horn = (R: Rig, t: number, l: [number, number][], g: number) => { for (const [f, len] of l) { tone(R, t, f, g, len, 'sawtooth', f * 4, .06, .97); tone(R, t, f * 1.004, g * .5, len, 'triangle', f * 6, .08); t += len * .9; } };

/** Jeden dźwięk gry w chwili t. */
export function cue(R: Rig, k: Cue, t: number, r: () => number = Math.random) {
  if (k === 'tap') burst(R, t, 700, 3, .1, .04); else if (k === 'coin') { for (const [i, f] of [2100, 2900, 2500].entries()) { tone(R, t + i * .06, f, .05, .16, 'triangle', 9000, .003); burst(R, t + i * .06, 5200, 6, .06, .05); } } else if (k === 'build') for (let i = 0; i < 3; i++) { burst(R, t + i * .17, 1500, 5, .3, .06); drum(R, t + i * .17, 150, .16); }
  else if (k === 'seal') { drum(R, t, 90, .5); burst(R, t + .02, 380, 1, .2, .16); } else if (k === 'event') { for (const [i, m] of [0, 5, 7, 12].entries()) string(R, t + i * .13, 220 * 2 ** (m / 12), .4, 1.6); } else if (k === 'bad') { tone(R, t, 98, .2, 1.3, 'sawtooth', 420, .1); tone(R, t, 104, .16, 1.3, 'sawtooth', 420, .1); drum(R, t, 60, .6); }
  else if (k === 'year') { string(R, t, 196, .3, 1.2); string(R, t + .1, 293.7, .25, 1.2); } else if (k === 'bell') for (const [m, g] of [[1, .2], [2.01, .12], [2.76, .09], [5.4, .04]]) { const o = R.c.createOscillator(), v = R.c.createGain(); o.frequency.value = 330 * m; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0005, t + 2.6 / Math.sqrt(m)); o.connect(v).connect(R.out); o.start(t); o.stop(t + 2.7); }
  else if (k === 'horn') horn(R, t, [[146.8, .4], [220, .4], [293.7, 1]], .13); else if (k === 'hit') burst(R, t, 1800 + r() * 2600, 9, .2, .09); else if (k === 'volley') burst(R, t, 2600, 1.5, .16, .4, 'bandpass', 700); else if (k === 'charge') { for (let i = 0; i < 9; i++) drum(R, t + i * .085 + (i % 3) * .012, 70 + i % 2 * 14, .2 + i * .03); burst(R, t, 130, 1, .6, .8, 'lowpass', 60); }
  else if (k === 'rout') horn(R, t, [[293.7, .25], [220, .5]], .07); else if (k === 'win') horn(R, t, [[196, .25], [246.9, .25], [293.7, .25], [392, 1.2]], .12); else if (k === 'lose') horn(R, t, [[220, .5], [207.7, .5], [164.8, 1.4]], .11);
}
/** Melodia jednego taktu: krok po skali z powrotem do dźwięku podstawowego. */
export function phrase(m: Mood, bar: number, seed: number): { at: number; deg: number; len: number }[] {
  const part = Math.floor(bar / 4) % 4, r = rng(seed + [0, 1, 0, 2][part] * 97 + (bar % 4 === 3 ? 31 : bar % 2) * 13), S = SCALE[m].length, o: { at: number; deg: number; len: number }[] = []; let d = [0, 2, 4, 2][bar % 4], q = 0; const N = m === 'isl' ? 8 : 6;
  while (q < N) { const len = r() < .55 ? 1 : 2, last = bar % 4 === 3 && q + len >= N - 1; if (r() < .86 || last) o.push({ at: q, deg: last ? 0 : d, len }); d += [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)]; d = Math.max(-2, Math.min(S + 2, d)); q += len; } return o;
}
/** Spokojne melodie są cichsze z natury, więc dostają więcej głośności. */
const level = (m: Mood) => m === 'war' ? .38 : 1.35;
const freq = (m: Mood, deg: number, oct = 1) => { const S = SCALE[m], n = S.length, o = Math.floor(deg / n); return ROOT[m] * oct * 2 ** (o + S[((deg % n) + n) % n] / 12); };
/** Układa jeden takt od chwili t i zwraca jego długość. */
export function bar(R: Rig, m: Mood, n: number, t: number, seed: number): number {
  if (m === 'war') return riff(R, n, t, seed); const b = BEAT[m], N = m === 'isl' ? 8 : 6, r = rng(seed * 3 + n), L = N * b, rest = n % 16 > 13; 
  if (n % 2 === 0) { tone(R, t, ROOT[m] / 2, .05, L * 2.05, 'sawtooth', 300, .7); tone(R, t, ROOT[m] / 2 * 1.498, .035, L * 2.05, 'sawtooth', 340, .9); }
  if (m === 'ort' || m === 'nord') tone(R, t, freq(m, [0, 3, 4, 0][n % 4]), .028, L, 'triangle', 700, .4);
  if (!rest) for (const q of phrase(m, n, seed)) { const at = t + q.at * b + r() * .012, f = freq(m, q.deg, m === 'nord' ? 2 : 1); string(R, at, f, .34, 1.7, m === 'isl' ? .75 : .45); if (m === 'isl' && q.len > 1) string(R, at + b * .5, f, .18, 1, .75); if ((m === 'lat' || m === 'slav') && n % 8 > 3) tone(R, at, f * 2, .022, q.len * b * .95, 'triangle', 2600, .05, .985); }
  for (const [i, g] of (m === 'isl' ? [[0, .3], [3, .16], [4, .24], [6, .16]] : m === 'nord' ? [[0, .34], [3, .2]] : m === 'ort' ? [] : [[0, .26], [2, .1], [3, .18], [5, .1]])) if (n % 16 > 3) drum(R, t + i * b, m === 'nord' ? 62 : 85, g); return L;
}
/** Bitwa: tłumione uderzenia na przesterze, akordy kwintowe, podwójna stopa i werbel. */
function riff(R: Rig, n: number, t: number, seed: number): number {
  const b = BEAT.war / 2, part = Math.floor(n / 4) % 4, r = rng(seed + [0, 1, 0, 2][part] * 41 + (n % 4 === 3 ? 9 : 0)), roots = part === 3 ? [0, 5, 3, 1] : [0, 0, 3, 1], base = roots[n % 4], half = part === 3;
  for (let i = 0; i < 16; i++) { const at = t + i * b, hit = i % 16 === 0 || r() < .24 && i > 2 && !half; if (hit || half && i % 8 === 0) { const f = ROOT.war * 2 ** ((base + (i ? [0, 1, 3, 5][Math.floor(r() * 4)] : 0)) / 12), len = half ? 1.7 : .55; for (const k of [1, 1.498, 2]) { string(R, at, f * k, .7, len, .8, R.amp); } } else if (!half && (i % 4 !== 3 || r() < .4)) string(R, at, ROOT.war * 2 ** (base / 12), .6, .13, .9, R.amp);
    if (!half && (i % 4 === 0 || r() < .4) || half && i % 8 === 0) drum(R, at, 52, .5); if (i % 8 === 4) { burst(R, at, 1900, .8, .32, .16); drum(R, at, 170, .22); } if (i % 4 === 0) burst(R, at, 8000, 1.5, .07, i === 0 ? .5 : .07, 'highpass'); }
  if (n % 8 > 3) for (const q of phrase('war', n, seed + 5)) if (q.len > 1 || q.at === 0) tone(R, t + q.at * b * 2.6, freq('war', q.deg, 4), .035, q.len * b * 2.7, 'sawtooth', 2100, .03, .97); return 16 * b;
}

// ---------- odtwarzanie w grze ----------
let ac: AudioContext | null = null, fx: Rig, mu: Rig, muG: GainNode, fxG: GainNode, mood: Mood = 'lat', want: Mood = 'lat', n = 0, at = 0, seed = 1, timer = 0; const last: Record<string, number> = {};
export const audio = { music: true, sfx: true };
/** Przeglądarka pozwala grać dopiero po dotknięciu ekranu. */
export function unlock() { if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); return; } try { ac = new AudioContext({ latencyHint: 'playback' }); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(ac.destination); muG = ac.createGain(); fxG = ac.createGain(); muG.connect(lim); fxG.connect(lim); muG.gain.value = audio.music ? level(mood) : 0; fxG.gain.value = .75; mu = rig(ac, muG); fx = rig(ac, fxG); at = ac.currentTime + .3; timer = window.setInterval(plan, 300); } catch { ac = null; } }
function plan() { if (!ac || !audio.music || ac.state !== 'running') return; if (want !== mood) { mood = want; n = 0; muG.gain.setTargetAtTime(level(mood), ac.currentTime, .1); at = Math.max(ac.currentTime + .1, Math.min(at, ac.currentTime + .4)); } if (at < ac.currentTime) at = ac.currentTime + .1; while (at < ac.currentTime + 1.1) at += bar(mu, mood, n++, at, seed); }
export function sfx(k: Cue, gap = .05) { if (!ac || !audio.sfx || ac.state !== 'running') return; const t = ac.currentTime; if (t - (last[k] ?? -9) < gap) return; last[k] = t; cue(fx, k, t); }
export function setMood(m: Mood, s = 1) { want = m; seed = s; } export function setMusic(v: boolean) { audio.music = v; if (ac) { muG.gain.setTargetAtTime(v ? level(want) : 0, ac.currentTime, .15); at = ac.currentTime + .1; } }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); }); void timer;
/** Nagranie próbki poza czasem rzeczywistym: do testów i podglądu. */
export async function render(m: Mood, sec: number, s: number, cues: Cue[] = []): Promise<Float32Array> { const c = new OfflineAudioContext(1, Math.round(44100 * sec), 44100), lim = c.createDynamicsCompressor(), g = c.createGain(); lim.threshold.value = -14; lim.ratio.value = 6; g.gain.value = cues.length ? .75 : level(m); g.connect(lim).connect(c.destination); const R = rig(c, g); let t = .05, k = 0; if (cues.length) cues.forEach((q, i) => cue(R, q, .05 + i * 2, () => .5)); else while (t < sec) t += bar(R, m, k++, t, s); return (await c.startRendering()).getChannelData(0); }
