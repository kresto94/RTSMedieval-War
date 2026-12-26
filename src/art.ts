// Gotowe rendery 3D. Skrypt budujący wkłada je do strony jako window.ART (nazwa -> adres danych).
const A = (): Record<string, string> => (globalThis as { ART?: Record<string, string> }).ART ?? {};
export const art = (n: string) => A()[n] ?? '';
export const hasArt = (n: string) => n in A();
const done = new Map<string, HTMLImageElement>(), wait = new Map<string, Promise<void>>();
/** Obraz gotowy do rysowania albo undefined, dopóki się nie rozpakuje. */
export function pic(n: string) { const i = done.get(n); if (!i) void load(n); return i; }
export function load(n: string): Promise<void> {
  let w = wait.get(n); if (w) return w; const i = new Image(); i.src = art(n);
  w = (art(n) ? i.decode() : Promise.reject(new Error('brak grafiki: ' + n))).then(() => { done.set(n, i); }, e => console.warn(String(e))); wait.set(n, w); return w;
}
export const loadAll = (l: string[]) => Promise.all(l.map(load));
/** Zwalnia pamięć po dużych obrazach. */
export const drop = (n: string) => { done.delete(n); wait.delete(n); };
/** Wycinek obrazu z barwą państwa nałożoną tam, gdzie maska jest jasna. */
export function tint(g: CanvasRenderingContext2D, im: string, mask: string, color: string, sx: number, sy: number, w: number, h: number, dw = w, dh = h) {
  const a = pic(im), m = pic(mask); if (!a || !m) return false; const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d', { willReadFrequently: true })!; q.drawImage(m, sx, sy, w, h, 0, 0, w, h); const k = q.getImageData(0, 0, w, h).data;
  q.globalCompositeOperation = 'copy'; q.drawImage(a, sx, sy, w, h, 0, 0, w, h); const d = q.getImageData(0, 0, w, h), p = d.data, r = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255);
  for (let i = 0; i < p.length; i += 4) if (k[i] > 6 && p[i + 3]) { const t = k[i] / 255; for (let j = 0; j < 3; j++) p[i + j] *= 1 - t + t * (r[j] * .94 + .06); }
  q.putImageData(d, 0, 0); g.drawImage(c, 0, 0, w, h, 0, 0, dw, dh); return true;
}
