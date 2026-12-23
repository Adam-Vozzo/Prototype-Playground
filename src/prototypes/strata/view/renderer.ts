// WebGL2 host for the two passes. Owns textures and sizes; knows nothing about recipes.
import { LUT_H, LUT_W, toRgb, type Inks } from '../engine/colour.ts';
import { FH, FW } from '../engine/far.ts';
import type { Light } from '../engine/pieces.ts';
import { unit } from '../engine/rng.ts';
import { D, WH, WW, type Rect } from '../engine/world.ts';
import { BEAM, BLOCK, RESOLVE, SHADE, VERT } from './shaders.ts';

export const PERSP = 0.003;

export interface Air {
  water: number; // world y of the surface, 9999 for none
  cloud: number; // threshold, higher is darker
  gust: number;
  foggy: number;
  rain: number;
  dust: number;
  night: number;
  wet: number;
  beam: number; // how much the sun shows in the air
  flash: number; // distant lightning
  disc: readonly [number, number, number, number]; // sun or moon: x, y, radius (art px), strength
}

type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null };

export class Renderer {
  readonly gl: WebGL2RenderingContext;
  vw = 0;
  vh = 0;
  /** Device pixels per art pixel. */
  scale = 1;
  camX = 0;
  camY = 0;
  parX = 0;
  parY = 0;
  lx = 0.9;
  ly = 1.3;
  focus = -1;
  stale = true;
  /** What blocks the light has changed, or the sun has moved. */
  private dim = true;
  private rayX = 0;
  private rayY = -1;
  lost = false;
  resolves = 0;
  onRestore: () => void = () => {};
  private canvas: HTMLCanvasElement;
  private res!: Prog;
  private sh!: Prog;
  private vox!: WebGLTexture;
  private gbuf!: WebGLTexture;
  private fbo!: WebGLFramebuffer;
  private dyn!: WebGLTexture;
  private lut!: WebGLTexture;
  private far!: WebGLTexture;
  private noise!: WebGLTexture;
  private block!: WebGLTexture;
  private beams!: WebGLTexture;
  private blockP!: Prog;
  private beamP!: Prog;
  private fbBlock!: WebGLFramebuffer;
  private fbBeam!: WebGLFramebuffer;
  private inks: Inks | null = null;

  constructor(canvas: HTMLCanvasElement, signal: AbortSignal) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no-webgl2');
    this.gl = gl;
    this.init();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }, { signal });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); this.size(this.vw, this.vh, this.scale); this.onRestore(); }, { signal });
  }

  private program(fs: string): Prog {
    const { gl } = this;
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const seen = new Map<string, WebGLUniformLocation | null>();
    return { p, u: (n) => seen.has(n) ? seen.get(n)! : (seen.set(n, gl.getUniformLocation(p, n)), seen.get(n)!) };
  }

  private tex(unitNo: number, target: number, filter: number, wrap: number): WebGLTexture {
    const { gl } = this;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unitNo);
    gl.bindTexture(target, t);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap);
    return t;
  }

  private init(): void {
    const { gl } = this;
    this.res = this.program(RESOLVE);
    this.sh = this.program(SHADE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const E = gl.CLAMP_TO_EDGE;
    this.vox = this.tex(0, gl.TEXTURE_2D_ARRAY, gl.NEAREST, E);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RG8UI, WW, WH, D);
    this.gbuf = this.tex(1, gl.TEXTURE_2D, gl.NEAREST, E);
    this.fbo = gl.createFramebuffer();
    this.dyn = this.tex(2, gl.TEXTURE_2D, gl.NEAREST, E);
    this.lut = this.tex(3, gl.TEXTURE_2D, gl.NEAREST, E);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, LUT_W, LUT_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.far = this.tex(4, gl.TEXTURE_2D, gl.NEAREST, E);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, FW, FH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.noise = this.tex(5, gl.TEXTURE_2D, gl.LINEAR, gl.REPEAT);
    const n = new Uint8Array(64 * 64);
    for (let i = 0; i < n.length; i++) n[i] = unit(i, 4242) * 255;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 64, 64, 0, gl.RED, gl.UNSIGNED_BYTE, n);
    this.blockP = this.program(BLOCK);
    this.beamP = this.program(BEAM);
    const flat = (unitNo: number): [WebGLTexture, WebGLFramebuffer] => {
      const t = this.tex(unitNo, gl.TEXTURE_2D, gl.LINEAR, E);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, WW / 2, WH / 2, 0, gl.RG, gl.UNSIGNED_BYTE, null);
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return [t, f];
    };
    [this.beams, this.fbBeam] = flat(6);
    [this.block, this.fbBlock] = flat(7);
    this.dim = true;
    gl.useProgram(this.blockP.p);
    gl.uniform1i(this.blockP.u('V'), 0);
    gl.useProgram(this.beamP.p);
    gl.uniform1i(this.beamP.u('B'), 7);
    gl.useProgram(this.res.p);
    gl.uniform1i(this.res.u('V'), 0);
    gl.useProgram(this.sh.p);
    for (const [k, i] of [['V', 0], ['G', 1], ['Y', 2], ['P', 3], ['F', 4], ['N', 5], ['X', 6]] as const) gl.uniform1i(this.sh.u(k), i);
    this.stale = true;
  }

  size(vw: number, vh: number, scale: number): void {
    const { gl } = this;
    this.vw = vw;
    this.vh = vh;
    this.scale = scale;
    if (!vw || !vh) return;
    this.canvas.width = vw;
    this.canvas.height = vh;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.gbuf);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8UI, vw, vh, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.gbuf, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.dyn);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8UI, vw, vh, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, null);
    this.stale = true;
  }

  voxels(r: Rect, data: Uint8Array): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, r.x, r.y, 0, r.w, r.h, D, gl.RG_INTEGER, gl.UNSIGNED_BYTE, data);
    this.stale = true;
    this.dim = true;
  }
  /** Overwrite a few slices only: used to show a stroke in the same frame as the finger. */
  slices(r: Rect, z0: number, count: number, data: Uint8Array): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, r.x, r.y, z0, r.w, r.h, count, gl.RG_INTEGER, gl.UNSIGNED_BYTE, data);
    this.stale = true;
    this.dim = true;
  }
  strands(data: Uint8Array): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE2);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.vw, this.vh, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, data);
  }
  palette(lut: Uint8Array, inks: Inks): void {
    const { gl } = this;
    this.inks = inks;
    gl.activeTexture(gl.TEXTURE3);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, LUT_W, LUT_H, gl.RGBA, gl.UNSIGNED_BYTE, lut);
  }
  backdrop(data: Uint8Array): void {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE4);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FW, FH, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }

  /** World point to view pixel, at a given slice. */
  project(x: number, y: number, z: number): [number, number] {
    const k = 1 + (z - 5) * PERSP;
    const cx = this.vw * 0.5;
    const cy = this.vh * 0.33;
    return [cx + (x - this.camX - cx - (this.parX * (z - 5)) / 24) / k, cy + (y - this.camY - cy - (this.parY * (z - 5)) / 24) / k];
  }
  unproject(px: number, py: number, z: number): [number, number] {
    const k = 1 + (z - 5) * PERSP;
    const cx = this.vw * 0.5;
    const cy = this.vh * 0.33;
    return [this.camX + cx + (px - cx) * k + (this.parX * (z - 5)) / 24, this.camY + cy + (py - cy) * k + (this.parY * (z - 5)) / 24];
  }

  private common(q: Prog): void {
    const { gl } = this;
    gl.useProgram(q.p);
    gl.uniform2f(q.u('R'), this.vw, this.vh);
    gl.uniform2f(q.u('cam'), Math.round(this.camX), Math.round(this.camY));
    gl.uniform2f(q.u('par'), this.parX, this.parY);
    gl.uniform2f(q.u('L'), this.lx, this.ly);
  }

  /** Trace the light again. Only when the scene or the sun has changed. */
  private shafts(): void {
    const { gl } = this;
    const n = Math.hypot(this.lx, this.ly) || 1;
    const x = -this.lx / n;
    const y = -this.ly / n;
    if (!this.dim && Math.abs(x - this.rayX) + Math.abs(y - this.rayY) < 0.004) return;
    this.rayX = x;
    this.rayY = y;
    gl.viewport(0, 0, WW / 2, WH / 2);
    const pass = (q: Prog, f: WebGLFramebuffer, unitNo: number, t: WebGLTexture) => {
      gl.useProgram(q.p);
      gl.activeTexture(gl.TEXTURE0 + unitNo);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindTexture(gl.TEXTURE_2D, t);
    };
    if (this.dim) pass(this.blockP, this.fbBlock, 7, this.block);
    this.dim = false;
    gl.useProgram(this.beamP.p);
    gl.uniform2f(this.beamP.u('ray'), x, y);
    pass(this.beamP, this.fbBeam, 6, this.beams);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  draw(t: number, air: Air, lights: readonly Light[]): void {
    const { gl } = this;
    if (this.lost || !this.vw || !this.inks) return;
    if (air.beam > 0.01) this.shafts();
    gl.viewport(0, 0, this.vw, this.vh);
    if (this.stale) {
      this.stale = false;
      this.resolves++;
      this.common(this.res);
      gl.uniform1i(this.res.u('from'), this.focus > 0 ? this.focus * 10 : 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, this.gbuf);
    }
    const q = this.sh;
    this.common(q);
    for (const k of ['water', 'cloud', 'gust', 'foggy', 'rain', 'dust', 'night', 'wet', 'beam', 'flash'] as const) gl.uniform1f(q.u(k), air[k]);
    gl.uniform4f(q.u('disc'), ...(air.disc as [number, number, number, number]));
    gl.uniform1f(q.u('t'), t);
    gl.uniform2f(q.u('ray'), this.rayX, this.rayY);
    gl.uniform1i(q.u('focus'), this.focus);
    const i = this.inks;
    for (const [k, c] of [['sky', i.sky], ['haze', i.haze], ['sun', i.sun], ['pool', i.water], ['glow', i.glow], ['edge', i.glow]] as const) gl.uniform3f(q.u(k), ...toRgb(c));
    const near = lights
      .map((l) => ({ l, p: this.project(l.x, l.y, l.z) }))
      .filter(({ l, p }) => p[0] > -l.r && p[0] < this.vw + l.r && p[1] > -l.r && p[1] < this.vh + l.r)
      .slice(0, 16);
    near.forEach(({ l, p }, k) => {
      gl.uniform4f(q.u(`lamp[${k}]`), p[0], p[1], l.z, l.r);
      gl.uniform1f(q.u(`lampP[${k}]`), l.power);
    });
    gl.uniform1i(q.u('lamps'), near.length);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** What is at a view pixel: slice (255 for sky) and shape byte. Waits for the GPU, so only on a tap. */
  probe(px: number, py: number): { z: number; shape: number } {
    const { gl } = this;
    const out = new Uint8Array(4);
    if (px < 0 || py < 0 || px >= this.vw || py >= this.vh || this.lost) return { z: 255, shape: 0 };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.readPixels(Math.floor(px), this.vh - 1 - Math.floor(py), 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, out);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { z: out[2], shape: out[0] };
  }

  dispose(): void {
    const { gl } = this;
    for (const t of [this.vox, this.gbuf, this.dyn, this.lut, this.far, this.noise, this.block, this.beams]) gl.deleteTexture(t);
    for (const f of [this.fbo, this.fbBlock, this.fbBeam]) gl.deleteFramebuffer(f);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
