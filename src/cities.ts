// Miasta rysowane kodem: osada, gród, zamek, wielkie miasto. Dach w barwie państwa.
const cache = new Map<string, HTMLCanvasElement>();
export function citySprite(fort: number, color: string, capital: boolean, faith: string) {
  const key = [fort, color, capital, faith].join(); const hit = cache.get(key); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = 144; c.height = 120; const g = c.getContext('2d')!; g.scale(1.2, 1.2); g.translate(60, 84); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = '#241812';
  const stone = '#e6dcc6', shade = '#b3a58c', wood = '#a87b4a';
  const poly = (p: number[], f: string) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = f; g.fill(); g.stroke(); };
  const house = (x: number, y: number, w: number, h: number) => { poly([x - w, y, x - w, y - h, x + w, y - h, x + w, y], wood); poly([x - w - 3, y - h, x, y - h - w * 1.2, x + w + 3, y - h], color); };
  const tower = (x: number, y: number, w: number, h: number, roof = true) => { poly([x - w, y, x - w, y - h, x + w, y - h, x + w, y], stone); g.fillStyle = shade; g.fillRect(x + w * .2, y - h + 1.5, w * .8 - 1.5, h - 3); if (roof) poly([x - w - 3, y - h, x, y - h - w * 2.3, x + w + 3, y - h], color); else for (const q of [-1, 0, 1]) { g.fillStyle = stone; g.fillRect(x + q * w * .8 - 2.5, y - h - 5, 5, 6); g.strokeRect(x + q * w * .8 - 2.5, y - h - 5, 5, 5); } g.fillStyle = '#241812'; g.fillRect(x - 1.5, y - h * .62, 3, 6); };
  const dome = (x: number, y: number, r: number) => { poly([x - r, y, x - r, y - r, x + r, y - r, x + r, y], stone); g.beginPath(); g.arc(x, y - r, r, Math.PI, 0); g.closePath(); g.fillStyle = color; g.fill(); g.stroke(); g.beginPath(); g.moveTo(x, y - r * 2); g.lineTo(x, y - r * 2 - 7); g.stroke(); };
  const wall = (x: number, w: number, h: number) => { poly([x - w, 0, x - w, -h, x + w, -h, x + w, 0], stone); g.fillStyle = '#241812'; g.beginPath(); g.arc(x, -7, 5, Math.PI, 0); g.rect(x - 5, -7, 10, 7); g.fill(); for (let q = -w + 4; q < w; q += 9) { g.fillStyle = stone; g.fillRect(q - 2, -h - 4, 5, 5); g.strokeRect(q - 2, -h - 4, 5, 4); } };
  g.fillStyle = 'rgba(30,18,10,.28)'; g.beginPath(); g.ellipse(2, 1, 16 + fort * 6, 6, 0, 0, 7); g.fill();
  const east = faith === 'sun' || faith === 'shi' || faith === 'ort';
  if (fort <= 0) { house(-9, -3, 7, 8); house(9, 0, 8, 9); }
  else if (fort <= 1) { house(-14, -2, 7, 8); tower(1, -3, 7, 22); house(15, 0, 7, 8); }
  else if (fort <= 2) { tower(0, -6, 9, 30); wall(0, 22, 13); tower(-23, 0, 6, 19, false); tower(23, 0, 6, 19, false); }
  else if (fort <= 3) { if (east) dome(-4, -10, 14); else tower(-5, -8, 10, 38); tower(13, -8, 6, 28); wall(0, 28, 15); tower(-29, 0, 7, 24); tower(29, 0, 7, 24); }
  else { if (east) dome(0, -13, 17); else tower(0, -10, 11, 42); tower(-19, -10, 6, 32); tower(19, -10, 6, 32); wall(0, 35, 17); tower(-36, 0, 8, 27); tower(36, 0, 8, 27); }
  if (capital) { g.translate(0, -74); poly([-10, 7, -13, -7, -5, 0, 0, -10, 5, 0, 13, -7, 10, 7], '#ffd45e'); }
  cache.set(key, c); return c;
}
