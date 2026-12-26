// Mapa w WebGL2: morze, pergamin, barwy państw, rzeki, ozdoby i granice. Przerysowywana tylko po zmianie.
import earcut from 'earcut';
import { drop, load, pic } from './art.ts';
import { CELL, GRID, MAP, P, SEA, unpack, WILD } from './world.ts';
const NOISE = `float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.3);return fract((p.x+p.y)*p.x*19.);}
float ns(vec2 p);float fb(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*9.1)*.08;}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const HEAD = '#version 300 es\nprecision highp float;\n', CAM = 'uniform vec4 cam;vec4 pr(vec2 p){return vec4((p-cam.xy)*cam.zw,0.,1.);}';
const SRC = {
  sea: [`in vec2 a;${CAM}out vec2 w;void main(){w=cam.xy+a/cam.zw;gl_Position=vec4(a,0.,1.);}`,
    `in vec2 w;uniform sampler2D d,t;uniform vec2 sz;uniform float z;out vec4 o;${NOISE}void main(){float c=texture(d,w/sz).r*255.*2.;vec3 k=texture(t,clamp(w/sz,.002,.998)).rgb;
    float a=ns(w*vec2(.05,.11)+ns(w*.02)*4.),b=ns(w*vec2(.05,.11)+ns(w*.02)*4.+vec2(.18,.28));k*=1.+(a-b)*.22;float m=smoothstep(.25,1.,z);k*=1.+m*(ns(w*vec2(.22,.5)+a*3.)-.5)*.16;
    float s1=abs(c-9.-5.*ns(w*.05)),s2=abs(c-22.-8.*ns(w*.04+9.));k=mix(k,vec3(.80,.90,.88),.34*(1.-smoothstep(.6,2.2+.8/z,s1))+.16*(1.-smoothstep(.6,2.+.8/z,s2)));
    vec2 e=min(w,sz-w);k*=smoothstep(-260.,60.,min(e.x,e.y))*.55+.45;o=vec4(k,1.);}`],
  land: [`in vec2 a;in float i;${CAM}out vec2 w;flat out float id;void main(){w=a;id=i;gl_Position=pr(a);}`,
    `in vec2 w;flat in float id;uniform sampler2D d,pal,t;uniform vec2 sz;uniform float sel,z;out vec4 o;${NOISE}void main(){vec4 q=texture(d,w/sz)*255.*2.;vec3 v=texture(t,w/sz).rgb;float m=smoothstep(.45,1.5,z);
    v*=1.+m*((ns(w*.9)-.5)*.20+(ns(w*2.7)-.5)*.16);v*=1.06;vec4 p=texelFetch(pal,ivec2(int(id+.5),0),0);if(id>253.){float l=dot(v,vec3(.3,.6,.1));o=vec4(mix(v,vec3(l),.35)*.80,1.);return;}
    float l=dot(v,vec3(.30,.59,.11)),far=1.-smoothstep(.22,.75,z),a=p.a*(.30+.20*far+(.34-.06*far)*exp(-q.b/(16.+16.*far)));vec3 c=mix(v,p.rgb*(.34+l*1.35),a);
    c*=1.-.20*exp(-q.g/6.)*(1.-far*.6);c*=1.-.28*exp(-q.r/5.);if(abs(id-sel)<.5)c=mix(c,vec3(1.,.95,.78),.30);o=vec4(c,1.);}`],
  line: [`in vec2 a;in vec2 n;in vec4 c;in float s;${CAM}uniform float z;out vec4 k;void main(){k=c;gl_Position=pr(a+n*s/z);}`, `in vec4 k;out vec4 o;void main(){o=vec4(k.rgb*k.a,k.a);}`],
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
  private dTex!: WebGLTexture; private pal!: WebGLTexture; private tLand!: WebGLTexture; private tSea!: WebGLTexture; private onReady: () => void;
  private pts = MAP.lines.map(l => unpack(l.p)); private coast: Float32Array; private prov: Float32Array; private last: { owner: string[]; colors: (string | null)[] } | null = null; private sel = -1;
  constructor(cv: HTMLCanvasElement, onRestore: () => void) {
    this.cv = cv; this.onReady = onRestore; const gl = cv.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) throw new Error('webgl2'); this.gl = gl;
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
    const riv: number[] = []; for (const r of MAP.rivers) this.strip(riv, unpack(r.p), [.17, .36, .44, .92], [.9, 1.5, 2.3][r.w - 1]); this.mesh('rivers', this.pr.line, new Float32Array(riv), LINE);
    const up = (n: string, unit: 'tLand' | 'tSea', c: number[]) => { const t = this[unit] = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(c)); this.tex(gl.LINEAR); void load(n).then(() => { const im = pic(n); if (!im || this.lost || this[unit] !== t) return; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); drop(n); this.onReady(); }); };
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); up('land', 'tLand', [168, 160, 112, 255]); up('sea', 'tSea', [44, 92, 112, 255]);
    this.dTex = gl.createTexture()!; this.pal = gl.createTexture()!;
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
    bind(1, this.pal); bind(2, this.tLand); bind(3, this.tSea); bind(0, this.dTex);
    let p = use('sea'); gl.uniform1i(p.u('d'), 0); gl.uniform1i(p.u('t'), 3); gl.uniform2f(p.u('sz'), MAP.w, MAP.h); gl.uniform1f(p.u('z'), cam.z); gl.bindVertexArray(this.vaos.sea.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    p = use('land'); gl.uniform1i(p.u('d'), 0); gl.uniform1i(p.u('t'), 2); gl.uniform1f(p.u('z'), cam.z); gl.uniform1i(p.u('pal'), 1); gl.uniform2f(p.u('sz'), MAP.w, MAP.h); gl.uniform1f(p.u('sel'), this.sel); go('land');
    p = use('line'); gl.uniform1f(p.u('z'), cam.z * Math.max(.75, Math.min(1.9, .5 / cam.z))); go('rivers');
    p = use('line'); gl.uniform1f(p.u('z'), cam.z * Math.max(.7, Math.min(1.5, .3 / cam.z))); go('lines'); go('sel');
  }
}
const LINE: [string, number][] = [['a', 2], ['n', 2], ['c', 4], ['s', 1]];

