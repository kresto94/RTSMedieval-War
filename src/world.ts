import RAW from './gen/map.json' with { type: 'json' };
import type { Faith } from './factions.ts';
export type Terrain = 'p' | 'h' | 'm' | 'f' | 's' | 'd' | 'w';
export interface Province { name: string; x: number; y: number; owner: string; terrain: Terrain; faith: Faith; pop: number; fert: number; port: number; fort: number; good: string; area: number; adj: number[]; sea: [number, number][]; shape: number[][][] }
interface MapData { w: number; h: number; provs: Province[]; wild: number[][][]; lines: { l: number; r: number; p: number[] }[]; rivers: { w: number; p: number[] }[]; deco: number[][]; seas: [string, number, number, number][]; grid: { w: number; h: number; rle: number[] } }
export const MAP = RAW as unknown as MapData;
export const P = MAP.provs;
export const SEA = 255, WILD = 254;
/** Rozwija punkty zapisane jako różnice w połówkach kilometra. */
export function unpack(d: number[]) { const o = new Float32Array(d.length); let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; o[i] = x / 2; o[i + 1] = y / 2; } return o; }
export const GRID = (() => { const { w, h, rle } = MAP.grid, g = new Uint8Array(w * h); let k = 0; for (let i = 0; i < rle.length; i += 2) { g.fill(rle[i], k, k + rle[i + 1]); k += rle[i + 1]; } return g; })();
export const CELL = MAP.w / MAP.grid.w;
export const provAt = (x: number, y: number) => { const i = Math.floor(x / CELL), j = Math.floor(y / CELL); return i < 0 || j < 0 || i >= MAP.grid.w || j >= MAP.grid.h ? SEA : GRID[j * MAP.grid.w + i]; };
export const TERRAIN: Record<Terrain, [string, string]> = { p: ['równina', '#c9cf73'], h: ['wzgórza', '#c89a55'], m: ['góry', '#8d7f78'], f: ['las', '#5f9150'], s: ['step', '#e0c768'], d: ['pustynia', '#efd9a0'], w: ['mokradła', '#6fa59a'] };
export const FAITH: Record<Faith, [string, string]> = { cat: ['katolicyzm', '#e8c33d'], ort: ['prawosławie', '#8a4bb0'], sun: ['islam sunnicki', '#3a9a4b'], shi: ['islam szyicki', '#a5cf4a'], pag: ['wiara dawna', '#b5562f'] };
