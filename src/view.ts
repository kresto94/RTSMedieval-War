// Mapa w WebGL2: morze, pergamin, barwy państw, rzeki, ozdoby i granice. Przerysowywana tylko po zmianie.
import earcut from 'earcut';
import { canvas, grad, soft } from './paint.ts';
import { brush } from './scenes.ts';
import { CELL, GRID, MAP, P, SEA, unpack, WILD } from './world.ts';
const NOISE = `float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.3);return fract((p.x+p.y)*p.x*19.);}
float ns(vec2 p);float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*9.1)*.08;}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const HEAD = '#version 300 es\nprecision highp float;\n', CAM = 'uniform vec4 cam;vec4 pr(vec2 p){return vec4((p-cam.xy)*cam.zw,0.,1.);}';
const SRC = {
  sea: [`in vec2 a;${CAM}out vec2 w;void main(){w=cam.xy+a/cam.zw;gl_Position=vec4(a,0.,1.);}`,
    `in vec2 w;uniform sampler2D d;uniform vec2 sz;uniform float z;out vec4 o;${NOISE}void main(){float c=texture(d,w/sz).r*255.*2.;vec3 k=mix(vec3(.27,.50,.56),vec3(.10,.27,.36),smoothstep(0.,230.,c+30.*ns(w*.012)));
    float wv=ns(vec2(w.x*.010,w.y*.055)+ns(w*.008)*3.);k+=.035*smoothstep(.62,.75,wv);for(float i=1.;i<4.;i++){float r=i*15.;k=mix(k,vec3(.62,.79,.78),(.42-.11*i)*(1.-smoothstep(1.2,2.6+.7/z,abs(c-r))));}
    vec2 e=min(w,sz-w);k*=smoothstep(-260.,60.,min(e.x,e.y))*.55+.45;o=vec4(k*(.96+.08*ns(w*.35)),1.);}`],
  land: [`in vec2 a;in float i;${CAM}out vec2 w;flat out float id;void main(){w=a;id=i;gl_Position=pr(a);}`,
    `in vec2 w;flat in float id;uniform sampler2D d,pal;uniform vec2 sz;uniform float sel;out vec4 o;${NOISE}void main(){vec4 t=texture(d,w/sz)*255.*2.;float n=ns(w*.02)*.5+ns(w*.09)*.3+ns(w*.5)*.2;float h0=fb(w*.011),h1=fb(w*.011+vec2(.045,.055)),rl=clamp((h0-h1)*5.2,-1.,1.);float ny=w.y/sz.y;vec3 bio=mix(mix(vec3(.70,.74,.56),vec3(.80,.77,.54),smoothstep(.15,.5,ny)),vec3(.93,.80,.55),smoothstep(.62,.86,ny));vec3 v=mix(vec3(.92,.85,.68),bio,.55)*(.86+.22*n)*(1.+.26*rl);
    vec4 p=texelFetch(pal,ivec2(int(id+.5),0),0);if(id>253.){o=vec4(v*vec3(.80,.79,.76),1.);return;}
    float edge=exp(-t.b/26.);float q=p.a*(.56+.40*edge);vec3 c=mix(v,p.rgb*(.76+.34*n)*(1.+.30*rl),q);c=mix(c,c*vec3(1.08,1.02,.90),.5);c*=1.-.16*exp(-t.g/9.);if(abs(id-sel)<.5)c=mix(c,vec3(1.,.96,.80),.38);o=vec4(c,1.);}`],
  line: [`in vec2 a;in vec2 n;in vec4 c;in float s;${CAM}uniform float z;out vec4 k;void main(){k=c;gl_Position=pr(a+n*s/z);}`, `in vec4 k;out vec4 o;void main(){o=vec4(k.rgb*k.a,k.a);}`],
  deco: [`in vec2 a;in vec4 p;${CAM}out vec2 u;void main(){u=(a*.5+.5+p.zw)/vec2(3.,7.);gl_Position=pr(p.xy+a*vec2(32.,32.));}`, `in vec2 u;uniform sampler2D t;uniform float al;out vec4 o;void main(){o=texture(t,u)*al;}`],
} as const;
type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null };
export interface Cam { x: number; y: number; z: number }
export const hex = (c: string): [number, number, number] => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number];

/** Odległość chamfer do najbliższej komórki, dla której edge() jest prawdą. */
function chamfer(edge: (k: number) => boolean) {
  const { w, h } = MAP.grid, d = new Float32Array(w * h); for (let k = 0; k < d.length; k++) d[k] = edge(k) ? 0 : 1e6;
  for (let j = 1; j < h - 1; j++) for (let k = j * w + 1, e = k + w - 2; k < e; k++) d[k] = Math.min(d[k], d[k - 1] + 1, d[k - w] + 1, d[k - w - 1] + 1.414, d[k - w + 1] + 1.414);
  for (let j = h - 2; j > 0; j--) for (let k = j * w + w - 2, e = j * w; k > e; k--) d[k] = Math.min(d[k], d[k + 1] + 1, d[k + w] + 1, d[k + w + 1] + 1.414, d[k + w - 1] + 1.414);
  return d;
}
export class View {
  gl: WebGL2RenderingContext; cv: HTMLCanvasElement; lost = false;
  private pr!: Record<keyof typeof SRC, Prog>; private quad!: WebGLBuffer; private vaos: Record<string, { v: WebGLVertexArrayObject; n: number; b: WebGLBuffer }> = {};
  private dTex!: WebGLTexture; private pal!: WebGLTexture; private atlas!: WebGLTexture;
  private pts = MAP.lines.map(l => unpack(l.p)); private coast: Float32Array; private prov: Float32Array; private last: { owner: string[]; colors: (string | null)[] } | null = null; private sel = -1;
  constructor(cv: HTMLCanvasElement, onRestore: () => void) {
    this.cv = cv; const gl = cv.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) throw new Error('webgl2'); this.gl = gl;
    const w = MAP.grid.w; this.coast = chamfer(k => GRID[k] !== SEA); this.prov = chamfer(k => GRID[k] !== GRID[k + 1] || GRID[k] !== GRID[k + w]);
    this.init();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.vaos = {}; this.init(); if (this.last) this.setOwners(this.last.owner, this.last.colors); this.select(this.sel); onRestore(); });
  }
  private init() {
    const gl = this.gl, mk = (vs: string, fs: string): Prog => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const o = gl.createShader(t)!; gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o) ?? ''); gl.attachShader(p, o); } gl.linkProgram(p); const c = new Map<string, WebGLUniformLocation | null>(); return { p, u: n => { if (!c.has(n)) c.set(n, gl.getUniformLocation(p, n)); return c.get(n)!; } }; };
    this.pr = Object.fromEntries(Object.entries(SRC).map(([k, [a, b]]) => [k, mk(a, b)])) as typeof this.pr;
    this.quad = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const v = gl.createVertexArray()!; gl.bindVertexArray(v); this.attr(this.pr.sea, 'a', 2, 8, 0); this.vaos.sea = { v, n: 4, b: this.quad };
    const tri: number[] = [], put = (shape: number[][][], id: number) => { for (const poly of shape) { const flat: number[] = [], holes: number[] = []; poly.forEach((r, i) => { if (i) holes.push(flat.length / 2); flat.push(...unpack(r)); }); for (const t of earcut(flat, holes)) tri.push(flat[t * 2], flat[t * 2 + 1], id); } };
    P.forEach((p, i) => put(p.shape, i)); put(MAP.wild, WILD);
    this.mesh('land', this.pr.land, new Float32Array(tri), [['a', 2], ['i', 1]]);
    const riv: number[] = []; for (const r of MAP.rivers) this.strip(riv, unpack(r.p), [.20, .43, .52, .85], [.9, 1.5, 2.3][r.w - 1]); this.mesh('rivers', this.pr.line, new Float32Array(riv), LINE);
    const d = new Float32Array(MAP.deco.flatMap(([x, y, t, k]) => [x, y, k, t])), dv = gl.createVertexArray()!, b = gl.createBuffer()!; gl.bindVertexArray(dv); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); this.attr(this.pr.deco, 'a', 2, 8, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); this.attr(this.pr.deco, 'p', 4, 16, 0); gl.vertexAttribDivisor(gl.getAttribLocation(this.pr.deco.p, 'p'), 1); this.vaos.deco = { v: dv, n: MAP.deco.length, b };
    this.atlas = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, decoAtlas()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.dTex = gl.createTexture()!; this.pal = gl.createTexture()!; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  private attr(p: Prog, n: string, size: number, stride: number, off: number) { const gl = this.gl, l = gl.getAttribLocation(p.p, n); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, off); }
  private mesh(name: string, p: Prog, data: Float32Array, at: [string, number][]) {
    const gl = this.gl, st = at.reduce((a, q) => a + q[1], 0); let m = this.vaos[name];
    if (!m) { m = this.vaos[name] = { v: gl.createVertexArray()!, n: 0, b: gl.createBuffer()! }; gl.bindVertexArray(m.v); gl.bindBuffer(gl.ARRAY_BUFFER, m.b); let o = 0; for (const [n, s] of at) { this.attr(p, n, s, st * 4, o * 4); o += s; } }
    gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); m.n = data.length / st;
  }
  /** Zamienia łamaną w pas trójkątów o stałej grubości ekranowej. */
  private strip(o: number[], p: Float32Array, c: number[], half: number) {
    const n = p.length / 2; if (n < 2) return; const loop = p[0] === p[n * 2 - 2] && p[1] === p[n * 2 - 1], N: number[] = [];
    const dir = (i: number, j: number) => { const x = p[j * 2] - p[i * 2], y = p[j * 2 + 1] - p[i * 2 + 1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    for (let i = 0; i < n; i++) { const a = i ? dir(i - 1, i) : loop ? dir(n - 2, n - 1) : dir(0, 1), b = i < n - 1 ? dir(i, i + 1) : loop ? dir(0, 1) : dir(n - 2, n - 1); let x = a[0] + b[0], y = a[1] + b[1]; const l = Math.hypot(x, y) || 1; x /= l; y /= l; const m = Math.min(1.6, 1 / Math.max(.4, x * a[0] + y * a[1])); N.push(-y * m, x * m); }
    const v = (i: number, s: number) => o.push(p[i * 2], p[i * 2 + 1], N[i * 2], N[i * 2 + 1], ...c, s * half);
    for (let i = 0; i + 1 < n; i++) { v(i, -1); v(i, 1); v(i + 1, -1); v(i + 1, -1); v(i, 1); v(i + 1, 1); }
  }
  /** colors: barwa prowincji w bieżącym trybie mapy albo null (brak barwy). */
  setOwners(owner: string[], colors: (string | null)[]) {
    const gl = this.gl, { w, h } = MAP.grid, own = !this.last || this.last.owner.join() !== owner.join() || !this.vaos.lines; this.last = { owner: [...owner], colors: [...colors] };
    const px = new Uint8Array(1024); colors.forEach((c, i) => { if (c) { const q = hex(c); px.set([q[0] * 255, q[1] * 255, q[2] * 255, 255], i * 4); } else px.set([150, 140, 120, 70], i * 4); });
    gl.bindTexture(gl.TEXTURE_2D, this.pal); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); this.tex(gl.NEAREST);
    if (!own) return;
    const key = (id: number) => id >= WILD ? id : owner[id] || 'n' + id, K = Array.from({ length: 256 }, (_, i) => i < P.length || i >= WILD ? key(i) : i), c = chamfer(k => K[GRID[k]] !== K[GRID[k + 1]] || K[GRID[k]] !== K[GRID[k + w]]);
    const t = new Uint8Array(w * h * 4), s = CELL / 2; for (let k = 0; k < w * h; k++) { t[k * 4] = Math.min(255, this.coast[k] * s); t[k * 4 + 1] = Math.min(255, this.prov[k] * s); t[k * 4 + 2] = Math.min(255, c[k] * s); t[k * 4 + 3] = 255; }
    gl.bindTexture(gl.TEXTURE_2D, this.dTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, t); this.tex(gl.LINEAR);
    const o: number[] = [], pass: [number, number[], number][] = [], tiny = (p: Float32Array) => p[0] === p[p.length - 2] && p[1] === p[p.length - 1] && Math.max(...p.filter((_, i) => i % 2 === 0)) - Math.min(...p.filter((_, i) => i % 2 === 0)) < 55;
    MAP.lines.forEach((l, i) => { const sea = l.l === SEA || l.r === SEA; pass.push(sea ? [i, [.13, .11, .09, 1], tiny(this.pts[i]) ? .55 : 1.15] : key(l.l) !== key(l.r) ? [i, [.13, .08, .06, .95], 1.35] : [i, [.20, .13, .09, .42], .6]); });
    pass.sort((a, b) => a[2] - b[2]); for (const [i, k, s2] of pass) this.strip(o, this.pts[i], k, s2); this.mesh('lines', this.pr.line, new Float32Array(o), LINE);
  }
  private tex(f: number) { const gl = this.gl; for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }
  select(id: number) { this.sel = id; const o: number[] = []; if (id >= 0) for (const [c, w] of [[[.13, .08, .06, 1], 3.6], [[1, .83, .37, 1], 2.2]] as [number[], number][]) MAP.lines.forEach((l, i) => { if (l.l === id || l.r === id) this.strip(o, this.pts[i], c, w); }); this.mesh('sel', this.pr.line, new Float32Array(o), LINE); }
  draw(cam: Cam, vw: number, vh: number) {
    if (this.lost) return; const gl = this.gl, c = [cam.x, cam.y, 2 * cam.z / vw, -2 * cam.z / vh] as const; gl.viewport(0, 0, this.cv.width, this.cv.height);
    const use = (k: keyof typeof SRC) => { const p = this.pr[k]; gl.useProgram(p.p); gl.uniform4f(p.u('cam'), ...c); return p; }, bind = (u: number, t: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); }, go = (n: string) => { const m = this.vaos[n]; if (m?.n) { gl.bindVertexArray(m.v); gl.drawArrays(gl.TRIANGLES, 0, m.n); } };
    bind(1, this.pal); bind(2, this.atlas); bind(0, this.dTex);
    let p = use('sea'); gl.uniform1i(p.u('d'), 0); gl.uniform2f(p.u('sz'), MAP.w, MAP.h); gl.uniform1f(p.u('z'), cam.z); gl.bindVertexArray(this.vaos.sea.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    p = use('land'); gl.uniform1i(p.u('d'), 0); gl.uniform1i(p.u('pal'), 1); gl.uniform2f(p.u('sz'), MAP.w, MAP.h); gl.uniform1f(p.u('sel'), this.sel); go('land');
    p = use('line'); gl.uniform1f(p.u('z'), cam.z * Math.max(.75, Math.min(1.9, .5 / cam.z))); go('rivers');
    p = use('deco'); gl.uniform1i(p.u('t'), 2); gl.uniform1f(p.u('al'), Math.max(.30, Math.min(.85, cam.z * 1.7))); gl.bindVertexArray(this.vaos.deco.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.vaos.deco.n);
    p = use('line'); gl.uniform1f(p.u('z'), cam.z * Math.max(.7, Math.min(1.5, .3 / cam.z))); go('lines'); go('sel');
  }
}
const LINE: [string, number][] = [['a', 2], ['n', 2], ['c', 4], ['s', 1]];

/** Malowane ozdoby mapy: góry, wzgórza, bór, las, wydmy, palmy, trawy. Po 3 warianty. */
export function decoAtlas() {
  const S = 128, c = canvas(3 * S, 7 * S), g = c.getContext('2d')!; g.lineCap = g.lineJoin = 'round';
  for (let t = 0; t < 7; t++) for (let v = 0; v < 3; v++) {
    const b = brush(g, t * 7 + v + 2), R = b.R; g.save(); g.beginPath(); g.rect(v * S, t * S, S, S); g.clip(); g.translate(v * S, t * S);
    if (t === 0) for (const [x, y, h, w] of [[[40, 104, 56, 36], [78, 108, 84, 44]], [[64, 108, 90, 48]], [[84, 104, 56, 34], [48, 108, 76, 42]]][v]) { soft(g, x + 8, y, w * 1.1, 9, '#1c0f06', .55); const jag = (s: number) => Array.from({ length: 7 }, (_, i) => { const k = (i + 1) / 7; return [x + s * w * k + (R() - .5) * 5, y - h * (1 - k) ** 1.150 + (R() - .5) * 4]; }), L = jag(-1), r = jag(1), m = jag(.16), face = (p: number[][], f: string | CanvasGradient) => { g.beginPath(); g.moveTo(x, y - h); for (const q of p) g.lineTo(q[0], q[1]); g.closePath(); g.fillStyle = f; g.fill(); };
      g.save(); g.shadowColor = 'rgba(28,14,6,.9)'; g.shadowBlur = 3; face([...L, [x + w, y], ...r.slice().reverse()], grad(g, 0, y - h, 0, y, [[0, '#d8ccb8'], [.5, '#b3a48e'], [1, '#93866a']])); g.restore(); face([...r, ...m.slice().reverse()], grad(g, 0, y - h, 0, y, [[0, '#6f6660'], [1, '#6c6350']])); face([[x - w * .34, y - h * .62], [x - w * .2, y - h * .66], [x - w * .1, y - h * .52], [x + w * .03, y - h * .66]], '#fffdf6'); face([[x + w * .03, y - h * .66], [x + w * .16, y - h * .58], [x + w * .3, y - h * .66]], '#bcc6d6');
      for (let i = 0; i < 26; i++) { const k = .3 + R() * .68, s = R() * 2 - 1, a = x + s * w * k * .85, q = y - h * (1 - k) ** 1.150 + 3; g.strokeStyle = s > .1 ? 'rgba(30,22,18,.45)' : 'rgba(96,78,58,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(a, q); g.lineTo(a + s * 5, Math.min(y, q + 6 + R() * 8)); g.stroke(); } }
    if (t === 1) for (const [x, y, w] of [[[44, 84, 30], [80, 98, 34]], [[64, 92, 40]], [[82, 82, 28], [46, 98, 34]]][v]) { const p = new Path2D(`M${x - w} ${y}C${x - w * .5} ${y - w * .5} ${x - w * .3} ${y - w * .72} ${x} ${y - w * .7}C${x + w * .4} ${y - w * .66} ${x + w * .6} ${y - w * .3} ${x + w} ${y}Z`); g.fillStyle = grad(g, x - w, y - w, x + w, y, [[0, 'rgba(255,246,214,.95)'], [.45, 'rgba(190,172,112,.75)'], [1, 'rgba(70,54,26,.85)']]); g.fill(p); g.lineWidth = 1.500; g.strokeStyle = 'rgba(48,30,14,.7)'; g.stroke(new Path2D(`M${x - w} ${y}C${x - w * .5} ${y - w * .5} ${x - w * .3} ${y - w * .72} ${x} ${y - w * .7}C${x + w * .4} ${y - w * .66} ${x + w * .6} ${y - w * .3} ${x + w} ${y}`)); }
    if (t === 2) for (const [x, y, h] of [[[46, 96, 56], [80, 106, 64]], [[60, 104, 70], [94, 96, 46]], [[34, 98, 50], [66, 106, 66], [98, 100, 48]]][v]) { soft(g, x + 5, y, h * .32, 5, '#160d06', .6); b.pine(x, y, h, '#4a6a48'); }
    if (t === 3) for (const [x, y, h] of [[[44, 100, 58], [84, 110, 66]], [[64, 110, 74]], [[42, 108, 62], [86, 98, 54]]][v]) { soft(g, x + 5, y, h * .36, 5, '#160d06', .6); b.oak(x, y, h, '#66823f'); }
    if (t === 4) { const m = v * 7; for (const [x, y, w] of [[36 + m, 84, 28], [84 - m, 78, 24], [66 + m, 104, 30]]) { const p = new Path2D(`M${x - w} ${y}C${x - w * .4} ${y - w * .2} ${x - w * .1} ${y - w * .6} ${x + w * .2} ${y - w * .55}C${x + w * .3} ${y - w * .2} ${x + w * .6} ${y - 2} ${x + w} ${y}Z`); g.fillStyle = grad(g, x - w, 0, x + w, 0, [[0, 'rgba(255,240,200,.1)'], [.55, 'rgba(255,240,200,.9)'], [.62, 'rgba(150,104,52,.75)'], [1, 'rgba(150,104,52,.05)']]); g.fill(p); } }
    if (t === 5) for (const [x, y, h] of [[[64, 108, 66]], [[48, 106, 54], [82, 108, 66]], [[70, 106, 60]]][v]) { soft(g, x + 5, y, h * .3, 5, '#160d06', .5); b.palm(x, y, h); }
    if (t === 6) for (const x of [38 + v * 4, 62, 88 - v * 5]) for (let k = 0; k < 9; k++) { const a = (k - 4) * 2.600; g.strokeStyle = k % 2 ? 'rgba(92,92,38,.95)' : 'rgba(214,196,110,.95)'; g.lineWidth = 1.700; g.beginPath(); g.moveTo(x + a * .3, 94); g.quadraticCurveTo(x + a * .5, 84, x + a, 74 + Math.abs(a) * .5); g.stroke(); }
    g.restore();
  }
  return c;
}
