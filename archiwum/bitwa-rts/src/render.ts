// WebGL2: grunt jako wypieczona tekstura, żołnierze, drzewa i strzały jako instancje.
import { FACTIONS, H, KINDS, W, type KindId } from './data.ts';
import { ALIVE, DEAD, type Sim } from './sim.ts';
import { inside, WOOD } from './terrain.ts';

const VS = `#version 300 es
in vec2 q; in vec4 a; in vec3 b; uniform vec4 cam; out vec2 uv; out float al;
void main(){ float c=cos(a.z),s=sin(a.z); vec2 p=q*a.w; p=vec2(c*p.x-s*p.y,s*p.x+c*p.y)+a.xy;
 gl_Position=vec4((p-cam.xy)*cam.zw,0.,1.); uv=(b.xy+q+.5)/vec2(8.,6.); al=b.z; }`;
const FS = `#version 300 es
precision mediump float; in vec2 uv; in float al; uniform sampler2D t; out vec4 o; void main(){ o=texture(t,uv)*al; if(o.a<.01) discard; }`;
const GVS = `#version 300 es
in vec2 q; uniform vec4 cam; out vec2 w; void main(){ w=(q+.5)*vec2(${W}.,${H}.); gl_Position=vec4((w-cam.xy)*cam.zw,0.,1.); }`;
const GFS = `#version 300 es
precision highp float; in vec2 w; uniform sampler2D t; out vec4 o;
float h(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.3); return fract((p.x+p.y)*p.x*19.); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 c=texture(t,w/vec2(${W}.,${H}.)).rgb; c*=.93+.09*n(w*vec2(1.1,2.6))+.06*n(w*5.); o=vec4(c,1.); }`;

const CELL = 96, KIDS = Object.keys(KINDS) as KindId[];
const MAXI = 6000;

export class Renderer {
  gl: WebGL2RenderingContext; data = new Float32Array(MAXI * 7); n = 0;
  private prog!: WebGLProgram; private gprog!: WebGLProgram; private vao!: WebGLVertexArrayObject; private gvao!: WebGLVertexArrayObject;
  private buf!: WebGLBuffer; private atlas!: WebGLTexture; private ground!: WebGLTexture;
  private trees: number[] = []; private sim: Sim | null = null; canvas: HTMLCanvasElement; lost = false;
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.gl = gl; this.init();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.init(); if (this.sim) this.load(this.sim); this.lost = false; });
  }
  private program(v: string, f: string) {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader'); gl.attachShader(p, sh); }
    gl.bindAttribLocation(p, 0, 'q'); gl.bindAttribLocation(p, 1, 'a'); gl.bindAttribLocation(p, 2, 'b'); gl.linkProgram(p); return p;
  }
  private init() {
    const gl = this.gl;
    this.prog = this.program(VS, FS); this.gprog = this.program(GVS, GFS);
    const quad = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW);
    this.gvao = gl.createVertexArray()!; gl.bindVertexArray(this.gvao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 28, 16); gl.vertexAttribDivisor(2, 1);
    this.atlas = gl.createTexture()!; this.ground = gl.createTexture()!;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  private upload(tex: WebGLTexture, c: HTMLCanvasElement) {
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  load(sim: Sim) {
    this.sim = sim; this.upload(this.ground, bakeGround(sim)); this.upload(this.atlas, bakeAtlas(sim));
    this.trees = [];
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const b of sim.ter.def.woods) for (let i = 0, n = b[2] * b[3] / 28; i < n; i++) {
      const x = b[0] + (r() * 2 - 1) * b[2] * 1.2, y = b[1] + (r() * 2 - 1) * b[3] * 1.2;
      if (inside(b, x, y) < 1 && x > 3 && y > 3 && x < W - 3 && y < H - 3) this.trees.push(x, y, r() * 6.28, 8 + r() * 6, (r() * 3) | 0);
    }
  }
  private put(x: number, y: number, ang: number, size: number, col: number, row: number, al: number) {
    if (this.n >= MAXI) return;
    const d = this.data; let k = this.n++ * 7;
    d[k++] = x; d[k++] = y; d[k++] = ang; d[k++] = size; d[k++] = col; d[k++] = row; d[k] = al;
  }
  draw(a: number, cx: number, cy: number, zx: number, zy: number) {
    const s = this.sim, gl = this.gl;
    if (!s || this.lost) return;
    this.n = 0;
    for (let i = 0; i < s.n; i++) if (s.st[i] === DEAD) { const u = s.units[s.own[i]]; this.put(s.x[i], s.y[i], s.ang[i] + i, u.k.mounted ? 5.4 : 3.2, KIDS.indexOf(u.kid), 2 + u.side, .85); }
    for (const pass of [0, 1]) for (let i = 0; i < s.n; i++) if (s.st[i] === ALIVE) {
      const u = s.units[s.own[i]], x = s.px[i] + (s.x[i] - s.px[i]) * a, y = s.py[i] + (s.y[i] - s.py[i]) * a, z = u.k.mounted ? 5.4 : 3.3, w = s.swing[i] * .6;
      if (!pass) this.put(x + .5, y + .7, s.ang[i], z * .95, u.k.mounted ? 4 : 3, 4, .32);
      else this.put(x + Math.cos(s.ang[i]) * w, y + Math.sin(s.ang[i]) * w, s.ang[i], z, KIDS.indexOf(u.kid), u.side, 1);
    }
    for (let i = 0; i < this.trees.length; i += 5) { const t = this.trees; this.put(t[i] + 1.6, t[i + 1] + 2.2, t[i + 2], t[i + 3], 3, 4, .3); }
    for (let i = 0; i < this.trees.length; i += 5) { const t = this.trees; this.put(t[i], t[i + 1], t[i + 2], t[i + 3], t[i + 4], 4, .8); }
    for (const p of s.arrows) {
      const f = Math.min(1, (p.t + a * .05) / p.T), dx = p.tx - p.x, dy = p.ty - p.y, up = Math.sin(f * Math.PI) * Math.hypot(dx, dy) * .13, ang = Math.atan2(dy - Math.cos(f * Math.PI) * Math.hypot(dx, dy) * .4, dx);
      this.put(p.x + dx * f, p.y + dy * f - up, ang, 3.4, 5, 4, 1);
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(.09, .075, .055, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.gprog); gl.uniform4f(gl.getUniformLocation(this.gprog, 'cam'), cx, cy, zx, -zy); gl.bindTexture(gl.TEXTURE_2D, this.ground); gl.bindVertexArray(this.gvao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.useProgram(this.prog); gl.uniform4f(gl.getUniformLocation(this.prog, 'cam'), cx, cy, zx, -zy); gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * 7); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
  }
}

function bakeGround(sim: Sim) {
  const S = 2, w = W * S, h = H * S, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!, im = g.createImageData(w, h), d = im.data, t = sim.ter, [R, G, B] = t.def.tone;
  const patch = (x: number, y: number) => Math.sin(x * .031 + Math.sin(y * .023) * 2) * Math.sin(y * .037 + Math.sin(x * .019) * 2);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i / S, y = j / S, e = t.height(x, y), gx = t.height(x + 2, y) - t.height(x - 2, y), gy = t.height(x, y + 2) - t.height(x, y - 2);
    let l = 1 - (gx + gy) * .20 + e * .012 + patch(x, y) * .05;
    const f = Math.abs(e / 3 - Math.round(e / 3)) * 3, sl = Math.hypot(gx, gy) / 4;
    if (e > 2 && f < .5 * sl + .02) l *= .87; // poziomice co 3 m
    let r = R * l, q = G * l, b = B * l;
    let m = 2, o = 2;
    for (const k of t.def.mud) m = Math.min(m, inside(k, x, y));
    for (const k of t.def.woods) o = Math.min(o, inside(k, x, y));
    if (m < 1.08) { const a = Math.min(1, (1.08 - m) * 6) * .9, wet = Math.sin(x * .35 + Math.sin(y * .5) * 2) * Math.sin(y * .7) > .45 ? 1.45 : 1; r += (.27 * wet - r) * a; q += (.235 * wet - q) * a; b += (.17 * wet * (wet > 1 ? 1.35 : 1) - b) * a; }
    if (o < 1.05) { const a = Math.min(1, (1.05 - o) * 5) * .55; r += (.18 - r) * a; q += (.24 - q) * a; b += (.13 - b) * a; }
    const z = (j * w + i) * 4; d[z] = r * 255; d[z + 1] = q * 255; d[z + 2] = b * 255; d[z + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}

function bakeAtlas(sim: Sim) {
  const c = document.createElement('canvas'); c.width = 8 * CELL; c.height = 6 * CELL;
  const g = c.getContext('2d')!;
  const at = (col: number, row: number, fn: () => void) => { g.save(); g.beginPath(); g.rect(col * CELL, row * CELL, CELL, CELL); g.clip(); g.translate((col + .5) * CELL, (row + .5) * CELL); g.lineCap = g.lineJoin = 'round'; fn(); g.restore(); };
  const el = (x: number, y: number, a: number, b: number, f: string, st?: string) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = f; g.fill(); if (st) { g.strokeStyle = st; g.lineWidth = 3; g.stroke(); } };
  const ln = (x: number, y: number, X: number, Y: number, wd: number, s: string) => { g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.lineWidth = wd; g.strokeStyle = s; g.stroke(); };
  for (const side of [0, 1] as const) {
    const f = FACTIONS[sim.factions[side]], col = f.color, dk = f.dark, trim = f.id === 'pol' ? '#fff4e6' : '#1b1a19';
    KIDS.forEach((kid, q) => {
      const k = KINDS[kid], steel = '#aeb4b8';
      const horse = (body: string, cloth: string | null) => {
        ln(-34, 0, -44, 5, 6, '#2a1c12'); el(-4, 0, 31, 13, body, '#1d130c');
        if (cloth) { el(-7, 0, 27, 14.5, cloth, dk); if (kid !== 'light') { ln(-22, -10, -22, 10, 4, trim); ln(12, -9, 12, 9, 4, trim); } }
        g.beginPath(); g.moveTo(22, -7); g.lineTo(42, -4); g.lineTo(46, 0); g.lineTo(42, 4); g.lineTo(22, 7); g.closePath(); g.fillStyle = body; g.fill(); g.lineWidth = 3; g.strokeStyle = '#1d130c'; g.stroke();
      };
      at(q, side, () => {
        if (k.mounted) {
          const heavy = kid === 'knight' || kid === 'general';
          horse(['#6b4526', '#4a2f1c'][side], heavy || kid === 'light' ? col : null);
          el(-3, 0, 9, 14, heavy ? steel : col, '#17110d');
          if (heavy) { ln(-14, 14, 46, 11, 3.5, '#5b3c1f'); el(2, -13, 9, 4.5, col, '#17110d'); }
          else if (kid === 'light') { ln(-10, 14, 34, 13, 3, '#5b3c1f'); el(2, -13, 6, 6, trim, '#17110d'); }
          else { g.beginPath(); g.arc(4, 0, 17, -1.2, 1.2); g.lineWidth = 3; g.strokeStyle = '#3b2412'; g.stroke(); }
          el(-2, 0, 7, 7, kid === 'general' ? '#e8bd4a' : heavy ? '#d5dadd' : '#7a6a58', '#17110d');
          if (kid === 'general') ln(-8, 0, -26, 0, 7, trim);
        } else {
          el(-2, 0, 14, 24, col, '#17110d'); ln(-2, -8, -2, 8, 6, trim);
          if (kid === 'spear') { ln(-22, 19, 46, 17, 4, '#6d4a27'); ln(38, 17, 47, 17, 6, '#e2e6e8'); g.beginPath(); g.moveTo(12, -24); g.quadraticCurveTo(26, -10, 12, 6); g.lineTo(8, 4); g.lineTo(8, -22); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = '#17110d'; g.stroke(); ln(16, -14, 16, -4, 3, trim); }
          if (kid === 'axe') { ln(-6, 20, 32, 14, 4, '#6d4a27'); g.beginPath(); g.moveTo(26, 13); g.lineTo(24, 28); g.lineTo(38, 25); g.lineTo(34, 11); g.closePath(); g.fillStyle = '#d6dadd'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#17110d'; g.stroke(); }
          if (kid === 'bow') { g.beginPath(); g.arc(4, 0, 25, -1.1, 1.1); g.lineWidth = 4; g.strokeStyle = '#4b2d14'; g.stroke(); ln(2, 0, 34, 0, 2.5, '#e8dcc0'); }
          if (kid === 'xbow') { ln(4, 6, 34, 6, 6, '#4b2d14'); g.beginPath(); g.arc(14, 6, 18, -1.2, 1.2); g.lineWidth = 4; g.strokeStyle = '#8d9296'; g.stroke(); }
          el(-3, 0, 9.5, 9.5, kid === 'bow' ? '#7a5a38' : steel, '#17110d'); el(-1, -3, 3, 3, 'rgba(255,255,255,.5)');
        }
      });
      at(q, 2 + side, () => {
        if (k.mounted) { el(-3, 6, 34, 20, 'rgba(70,12,10,.4)'); horse('#4a3220', dk); el(8, 20, 13, 8, col, '#17110d'); }
        else { el(2, 3, 26, 17, 'rgba(70,12,10,.4)'); el(-6, 0, 19, 10, side ? '#a8a297' : '#7c1c22', '#17110d'); el(15, -2, 8, 8, '#8b8f92', '#17110d'); ln(-10, 16, 22, 20, 3, '#5b3c1f'); }
      });
    });
  }
  const T = [['#26391c', '#3b5427', '#587437'], ['#2c3a19', '#4a5a24', '#6b7a35'], ['#1f3420', '#30502d', '#477040']];
  T.forEach((p, q) => at(q, 4, () => { for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r * 2; i++) { const a = i / (9 - r * 2) * 6.28 + q, R = (26 - r * 10); el(Math.cos(a) * R - r * 3, Math.sin(a) * R - r * 3, 17 - r * 3, 17 - r * 3, p[r]); } }));
  at(3, 4, () => el(0, 0, 34, 30, '#000')); at(4, 4, () => el(0, 0, 42, 17, '#000'));
  at(5, 4, () => { ln(-40, 0, 40, 0, 7, '#2a1b0d'); ln(26, 0, 42, 0, 9, '#f0ead8'); ln(-42, 0, -30, 0, 13, '#e7dcc4'); });
  return c;
}
export { WOOD };
