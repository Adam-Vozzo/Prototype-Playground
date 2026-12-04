// STUB(foundation): replace this file
// Owner: render (assignment 6). `Pipeline`: texture sets, the four passes, views, tiers,
// context loss. The stub keeps up to five texture sets (albedo only), draws one pass: the
// visible room's albedo with the dynamic layer's INK pixels written over it as exact palette
// colours. It survives a lost context by re-uploading from the CPU bakes it was given.
import {
  DIRTY, H, PAL, W,
  type FrameInputs, type Pipeline, type RoomBake, type RoomId, type Tier,
} from '../contracts';

const MAX_SETS = 5;

const VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
uniform sampler2D u_alb;
uniform sampler2D u_dyn;
uniform sampler2D u_pal;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  p.y = ${H - 1} - p.y;                              // textures are top row first
  vec4 d = texelFetch(u_dyn, p, 0);
  int idx = int(d.r * 255.0 + 0.5);
  vec3 c = idx > 0 ? texelFetch(u_pal, ivec2(idx - 1, 0), 0).rgb : texelFetch(u_alb, p, 0).rgb;
  o = vec4(c, 1.0);
}`;

interface TexSet { room: RoomId; bake: RoomBake; tex: WebGLTexture | null; used: number }

export function createPipeline(canvas: HTMLCanvasElement, tier: Tier): Pipeline {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false });
  if (!gl) throw new Error('This browser cannot run WebGL2, which Ebblight needs.');
  let current: Tier = tier;
  let lost = false;
  let prog: WebGLProgram | null = null, vao: WebGLVertexArrayObject | null = null;
  let dynTex: WebGLTexture | null = null, palTex: WebGLTexture | null = null;
  const sets: TexSet[] = [];
  let visible: TexSet | null = null;
  let useCount = 0;

  const makeTex = (w: number, h: number, data: Uint8Array | null) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return t;
  };

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`Shader failed: ${gl.getShaderInfoLog(s)}`);
    return s;
  };

  const init = () => {
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const p = gl.createProgram()!;
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`Program failed: ${gl.getProgramInfoLog(p)}`);
    prog = p;
    gl.useProgram(p);
    gl.uniform1i(gl.getUniformLocation(p, 'u_alb'), 0);
    gl.uniform1i(gl.getUniformLocation(p, 'u_dyn'), 1);
    gl.uniform1i(gl.getUniformLocation(p, 'u_pal'), 2);
    vao = gl.createVertexArray();
    dynTex = makeTex(W, H, null);
    const pal = new Uint8Array(64 * 4);
    PAL.forEach((c, i) => { pal[i * 4] = c >> 16; pal[i * 4 + 1] = (c >> 8) & 255; pal[i * 4 + 2] = c & 255; pal[i * 4 + 3] = 255; });
    palTex = makeTex(64, 1, pal);
    for (const s of sets) s.tex = makeTex(W, H, s.bake.albedo);
  };

  const onLost = (e: Event) => { e.preventDefault(); lost = true; };
  const onRestored = () => { lost = false; init(); };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  init();

  const draw = (f: FrameInputs) => {
    gl.bindTexture(gl.TEXTURE_2D, dynTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, f.dyn.px);
    gl.viewport(0, 0, W, H);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, visible?.tex ?? null);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dynTex);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, palTex);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  };
  let lastFrame: FrameInputs | null = null;

  return {
    get tier() { return current; },
    setTier(t) { current = t; },
    hold(bake) {
      let s = sets.find((x) => x.room === bake.room);
      if (!s) {
        if (sets.length >= MAX_SETS) {
          // Evict the least recently used set that is not on screen.
          let worst = -1;
          for (let i = 0; i < sets.length; i++) if (sets[i] !== visible && (worst < 0 || sets[i].used < sets[worst].used)) worst = i;
          const [gone] = sets.splice(worst, 1);
          if (!lost) gl.deleteTexture(gone.tex);
        }
        s = { room: bake.room, bake, tex: null, used: ++useCount };
        sets.push(s);
        if (!lost) s.tex = makeTex(W, H, bake.albedo);
      } else {
        s.bake = bake;
        s.used = ++useCount;
        if (!lost) { gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, bake.albedo); }
      }
      bake.dirty = 0;
    },
    show(room) {
      const s = sets.find((x) => x.room === room);
      if (!s) throw new Error(`pipeline.show(${room}): that room was never held`);
      visible = s;
      s.used = ++useCount;
    },
    patch(bake) {
      bake.dirty &= ~(DIRTY.MARK | DIRTY.FOOD);
    },
    frame(f) {
      lastFrame = f;
      if (lost) return;
      draw(f);
    },
    read(out) {
      if (lost || !lastFrame) return;
      draw(lastFrame);
      const tmp = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, tmp);
      for (let y = 0; y < H; y++) out.set(tmp.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    },
    passTimes: () => null,
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (!lost) {
        for (const s of sets) gl.deleteTexture(s.tex);
        gl.deleteTexture(dynTex);
        gl.deleteTexture(palTex);
        gl.deleteVertexArray(vao);
        gl.deleteProgram(prog);
      }
      sets.length = 0;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
