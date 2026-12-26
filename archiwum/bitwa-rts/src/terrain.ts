import { H, W, type Blob, type MapDef } from './data.ts';
export const CELL = 4, GW = W / CELL + 1, GH = H / CELL + 1;
export const OPEN = 0, WOOD = 1, MUD = 2;

const wob = (a: number, s: number) => 1 + .13 * Math.sin(a * 3 + s) + .08 * Math.sin(a * 5 + s * 2.3);
export function inside(b: Blob, x: number, y: number) {
  const dx = (x - b[0]) / b[2], dy = (y - b[1]) / b[3];
  return Math.hypot(dx, dy) / wob(Math.atan2(dy, dx), b[0]);
}
export class Terrain {
  h = new Float32Array(GW * GH);
  cover = new Uint8Array(GW * GH);
  def: MapDef;
  constructor(def: MapDef) {
    this.def = def;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = i * CELL, y = j * CELL, k = j * GW + i;
      let h = 1.2 * Math.sin(x * .021 + 1) * Math.cos(y * .027);
      for (const b of def.hills) h += b[4]! * Math.exp(-((x - b[0]) ** 2 / b[2] ** 2 + (y - b[1]) ** 2 / b[3] ** 2) * 1.6);
      this.h[k] = h;
      if (def.mud.some(b => inside(b, x, y) < 1)) this.cover[k] = MUD;
      else if (def.woods.some(b => inside(b, x, y) < 1)) this.cover[k] = WOOD;
    }
  }
  height(x: number, y: number) {
    const fx = Math.min(GW - 1.001, Math.max(0, x / CELL)), fy = Math.min(GH - 1.001, Math.max(0, y / CELL));
    const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * GW + i, h = this.h;
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + GW] * (1 - u) + h[k + GW + 1] * u) * v;
  }
  at(x: number, y: number) {
    const i = Math.min(GW - 1, Math.max(0, Math.round(x / CELL))), j = Math.min(GH - 1, Math.max(0, Math.round(y / CELL)));
    return this.cover[j * GW + i];
  }
  /** Mnożnik prędkości przy ruchu z (x,y) w kierunku jednostkowym (dx,dy). */
  speed(x: number, y: number, dx: number, dy: number, mounted: boolean) {
    const c = this.at(x, y);
    const g = (this.height(x + dx * 5, y + dy * 5) - this.height(x - dx * 5, y - dy * 5)) / 10;
    const s = Math.min(1.12, Math.max(.6, 1 - g * 1.3));
    return s * (c === WOOD ? (mounted ? .55 : .78) : c === MUD ? (mounted ? .42 : .62) : 1);
  }
}
