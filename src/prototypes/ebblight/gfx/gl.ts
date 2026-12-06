// GL plumbing for the render pipeline (ENGINE.md 1; after pixel-room/gfx.ts): programs with
// readable errors, textures, render targets with one or two colour attachments, a uniform
// location cache, and one list of every object made so dispose and context loss free them all.
// Browser only. Nothing outside gfx/ imports this file.

export interface Prog {
  readonly p: WebGLProgram;
  /** Uniform location by name, cached; null for a name the compiler removed. */
  u(name: string): WebGLUniformLocation | null;
}

export interface Target {
  readonly fb: WebGLFramebuffer;
  readonly tex: WebGLTexture[];
  readonly w: number;
  readonly h: number;
}

export interface TexFormat { internal: number; format: number; type: number }

/** PF8: a program whose compile and link were started but not waited for. */
export interface PendingProg {
  readonly name: string;
  /** True once the driver has finished (KHR_parallel_shader_compile), or when it cannot say. */
  ready(): boolean;
  /** Check the link (this waits for the driver if it is not done) and give the program; throws
   *  with the log, as `program` does. */
  finish(): Prog;
}

export interface Gl {
  readonly gl: WebGL2RenderingContext;
  /** Compile and link a fragment shader with the full-screen triangle; throws with the log. */
  program(name: string, fs: string): Prog;
  /** PF8: start the compile and link and return at once; `finish()` later. */
  programAsync(name: string, fs: string): PendingProg;
  /** PF8: KHR_parallel_shader_compile is there (`ready()` can poll without blocking). */
  readonly parallel: boolean;
  /** PF5: texture bytes sent by `texture` (with data) and `upload`, a running total. */
  readonly uploadBytes: number;
  /** A 2D texture, nearest or linear, edge-clamped, with optional initial data. */
  texture(w: number, h: number, f: TexFormat, data: ArrayBufferView | null, linear?: boolean): WebGLTexture;
  upload(t: WebGLTexture, w: number, h: number, f: TexFormat, data: ArrayBufferView, y?: number): void;
  /** A framebuffer over new textures of the given formats (draw buffers set). Null if incomplete. */
  target(w: number, h: number, formats: readonly TexFormat[], linear?: boolean): Target | null;
  free(obj: WebGLTexture | WebGLFramebuffer | WebGLProgram | WebGLVertexArrayObject | WebGLQuery | null): void;
  /** Free everything this helper made. */
  freeAll(): void;
  /** Forget everything without GL calls (after a lost context). */
  forget(): void;
  readonly vao: WebGLVertexArrayObject;
}

export const VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export function fmt(gl: WebGL2RenderingContext) {
  return {
    RGBA8: { internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE },
    R8: { internal: gl.R8, format: gl.RED, type: gl.UNSIGNED_BYTE },
    RGBA16F: { internal: gl.RGBA16F, format: gl.RGBA, type: gl.HALF_FLOAT },
    RGBA32F: { internal: gl.RGBA32F, format: gl.RGBA, type: gl.FLOAT },
  };
}

/** The numbered source, for compile errors that name a line. */
function numbered(src: string): string {
  return src.split('\n').map((l, i) => `${String(i + 1).padStart(4)} ${l}`).join('\n');
}

export function createGl(gl: WebGL2RenderingContext): Gl {
  const made = new Set<WebGLTexture | WebGLFramebuffer | WebGLProgram | WebGLVertexArrayObject | WebGLQuery>();
  let vs: WebGLShader | null = null;
  let vsChecked = false;

  const checkShader = (s: WebGLShader, src: string, name: string): void => {
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      const log = gl.getShaderInfoLog(s) ?? '';
      console.error(`[ebblight] ${name} shader:\n${log}\n${numbered(src)}`);
      throw new Error(`The ${name} shader did not compile: ${log.split('\n')[0]}`);
    }
  };
  const startShader = (type: number, src: string): WebGLShader => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const shader = (type: number, src: string, name: string): WebGLShader => {
    const s = startShader(type, src);
    checkShader(s, src, name);
    return s;
  };
  const parallelExt = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
  let sent = 0;
  const bytesOf = (w: number, h: number, f: TexFormat): number =>
    w * h * (f.format === gl.RED ? 1 : 4) * (f.type === gl.HALF_FLOAT ? 2 : f.type === gl.FLOAT ? 4 : 1);

  const vao = gl.createVertexArray()!;
  made.add(vao);
  const progOf = (p: WebGLProgram): Prog => {
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      p,
      u(n) {
        let l = cache.get(n);
        if (l === undefined) { l = gl.getUniformLocation(p, n); cache.set(n, l); }
        return l;
      },
    };
  };

  const helper: Gl = {
    gl,
    vao,
    parallel: parallelExt !== null,
    get uploadBytes() { return sent; },
    programAsync(name, fs) {
      // the vertex shader is shared: started once, checked with the first program that finishes
      let vsrc: WebGLShader | null = vs;
      if (!vsrc) { vsrc = startShader(gl.VERTEX_SHADER, VS); vs = vsrc; vsChecked = false; }
      const f = startShader(gl.FRAGMENT_SHADER, fs);
      const p = gl.createProgram()!;
      gl.attachShader(p, vsrc);
      gl.attachShader(p, f);
      gl.linkProgram(p);
      made.add(p);
      let done: Prog | null = null;
      return {
        name,
        ready() {
          if (done || !parallelExt || gl.isContextLost()) return true;
          return !!gl.getProgramParameter(p, parallelExt.COMPLETION_STATUS_KHR);
        },
        finish() {
          if (done) return done;
          if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
            if (!vsChecked && vs) checkShader(vs, VS, 'vertex');
            checkShader(f, fs, name);
            const log = gl.getProgramInfoLog(p) ?? '';
            console.error(`[ebblight] ${name} program link:\n${log}`);
            throw new Error(`The ${name} program did not link: ${log.split('\n')[0]}`);
          }
          vsChecked = true;
          gl.deleteShader(f);
          done = progOf(p);
          return done;
        },
      };
    },
    program(name, fs) {
      if (!vs) { vs = shader(gl.VERTEX_SHADER, VS, 'vertex'); vsChecked = true; }
      const f = shader(gl.FRAGMENT_SHADER, fs, name);
      const p = gl.createProgram()!;
      gl.attachShader(p, vs);
      gl.attachShader(p, f);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
        const log = gl.getProgramInfoLog(p) ?? '';
        console.error(`[ebblight] ${name} program link:\n${log}`);
        throw new Error(`The ${name} program did not link: ${log.split('\n')[0]}`);
      }
      gl.deleteShader(f);
      made.add(p);
      return progOf(p);
    },
    texture(w, h, f, data, linear = false) {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      const filt = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, f.internal, w, h, 0, f.format, f.type, data);
      if (data) sent += bytesOf(w, h, f);
      made.add(t);
      return t;
    },
    upload(t, w, h, f, data, y = 0) {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, h, f.format, f.type, data);
      sent += bytesOf(w, h, f);
    },
    target(w, h, formats, linear = false) {
      const fb = gl.createFramebuffer()!;
      made.add(fb);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      const tex: WebGLTexture[] = [];
      const bufs: number[] = [];
      formats.forEach((f, i) => {
        const t = helper.texture(w, h, f, null, linear);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
        tex.push(t);
        bufs.push(gl.COLOR_ATTACHMENT0 + i);
      });
      gl.drawBuffers(bufs);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) {
        for (const t of tex) helper.free(t);
        helper.free(fb);
        return null;
      }
      return { fb, tex, w, h };
    },
    free(obj) {
      if (!obj || !made.has(obj)) return;
      made.delete(obj);
      if (gl.isContextLost()) return;
      if (obj instanceof WebGLTexture) gl.deleteTexture(obj);
      else if (obj instanceof WebGLFramebuffer) gl.deleteFramebuffer(obj);
      else if (obj instanceof WebGLProgram) gl.deleteProgram(obj);
      else if (obj instanceof WebGLVertexArrayObject) gl.deleteVertexArray(obj);
      else if (obj instanceof WebGLQuery) gl.deleteQuery(obj);
    },
    freeAll() {
      for (const o of [...made]) helper.free(o);
      if (vs && !gl.isContextLost()) gl.deleteShader(vs);
      vs = null;
    },
    forget() {
      made.clear();
      vs = null;
    },
  };
  return helper;
}
