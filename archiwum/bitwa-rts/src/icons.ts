import type { KindId } from './data.ts';
const bow = 'M7 3c11 2 11 16 0 18V3M3 12h16l-3-3m3 3-3 3', horse = 'M8 21h10c0-6 1-12-5-15l-1-3-2 3c-3 2-5 5-6 8l2 2 4-2c0 3-2 4-2 7z';
/** Ścieżki 24×24, te same w HUD-zie i na chorągwiach. */
export const ICONS: Record<KindId, { d: string; fill?: boolean }> = {
  spear: { d: 'M4 20 20 4m0 0-6 1m6-1-1 6M8 20 4 16' }, axe: { d: 'M7 21 14 5M12 4c5-2 8 2 8 7l-6-2z' },
  bow: { d: bow }, xbow: { d: 'M12 3v18M4 11c2-7 14-7 16 0l-8 4z' }, knight: { d: horse, fill: true }, light: { d: horse },
  harchers: { d: 'M8 2c10 2 10 13 0 15V2M4 9h14l-3-3m3 3-3 3M5 21h14' }, general: { d: 'M4 19h16l1-12-5 4-4-7-4 7-5-4z', fill: true },
};
