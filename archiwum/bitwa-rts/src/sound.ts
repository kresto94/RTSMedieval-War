// Dźwięki generowane w locie, bez plików.
let ac: AudioContext | null = null, noise: AudioBuffer, out: GainNode; const last: Record<string, number> = {};
export const audio = { on: true };
export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  try {
    ac = new AudioContext(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ac = null; }
}
export function suspend() { ac?.suspend().catch(() => {}); }
export function resume() { ac?.resume().catch(() => {}); }
function gate(k: string, s: number) { const n = ac!.currentTime; if (n - (last[k] ?? -9) < s) return false; last[k] = n; return true; }
function burst(f: number, q: number, g: number, len: number, type: BiquadFilterType = 'bandpass', to = f) {
  const t = ac!.currentTime, s = ac!.createBufferSource(), b = ac!.createBiquadFilter(), v = ac!.createGain();
  s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
  v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(v).connect(out); s.start(t, Math.random() * .5, len);
}
function horn(notes: [number, number][], g: number) {
  let t = ac!.currentTime;
  for (const [f, len] of notes) {
    const o = ac!.createOscillator(), b = ac!.createBiquadFilter(), v = ac!.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .97, t); o.frequency.linearRampToValueAtTime(f, t + .08); b.type = 'lowpass'; b.frequency.value = f * 4;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .06); v.gain.setValueAtTime(g, t + len * .7); v.gain.linearRampToValueAtTime(0, t + len);
    o.connect(b).connect(v).connect(out); o.start(t); o.stop(t + len); t += len * .92;
  }
}
export function sfx(k: 'hit' | 'volley' | 'charge' | 'start' | 'rout' | 'win' | 'lose' | 'tap') {
  if (!ac || !audio.on) return;
  if (k === 'hit' && gate(k, .07)) burst(1800 + Math.random() * 2600, 9, .22, .09);
  if (k === 'volley' && gate(k, .25)) burst(2400, 1.5, .12, .3, 'bandpass', 700);
  if (k === 'charge' && gate(k, .5)) { burst(130, 1, .9, .5, 'lowpass', 50); burst(900, 1, .25, .3); }
  if (k === 'start') horn([[196, .35], [294, .35], [392, .9]], .16);
  if (k === 'rout' && gate(k, 1)) horn([[294, .25], [220, .5]], .08);
  if (k === 'win') horn([[262, .3], [330, .3], [392, .3], [523, 1.1]], .16);
  if (k === 'lose') horn([[262, .5], [233, .5], [196, 1.2]], .14);
  if (k === 'tap' && gate(k, .04)) burst(700, 3, .10, .04);
}
