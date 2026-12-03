// WebGL2 lighting pipeline, all at the game's native 384×216:
//
//   scene      G-buffer → "what emits and what blocks" (+ last frame's light, for one bounce)
//   jfa        jump flood: nearest emitter/occluder per pixel = a distance field
//   cascades   radiance cascades: 5 probe grids, each with 4× the rays over 4× the reach,
//              traced through the distance field and merged far → near
//   resolve    cascade 0 averaged per probe = irradiance, blended with last frame's
//   composite  albedo × (cascade light + lamps) + emission. Lamps are the moving
//              lights: per pixel, stepped falloff, shadow marched through the walls
//   bloom      quarter-res blur of the glowing pixels only, kept subtle
//   grade      tonemap → ordered dither → snap to the palette (or a debug view) → canvas

import { W, H } from './room';

const SPACING = 2; // px between cascade-0 probes
const RANGE0 = 2; // px reach of cascade-0 rays
const CASCADES = 5; // reaches 2, 10, 42, 170, ∞ px
const LUT_N = 32;

export const VIEWS = ['final', 'albedo', 'normals', 'emitters', 'distance', 'radiance'] as const;
export type View = (typeof VIEWS)[number];

export interface FrameOpts {
  time: number;
  view: View;
  snap: boolean;
  bounce: boolean;
  bloom: boolean;
  flicker: number; // 0..1 amplitude (reduced motion turns it down)
  lamps: Lamp[];
}

/** A moving light, lit analytically per pixel with a marched shadow (not through the cascades). */
export interface Lamp {
  x: number;
  y: number;
  radius: number;
  color: [number, number, number]; // linear, × intensity
}
export const MAX_LAMPS = 8;

export interface StaticLayers {
  albedo: Uint8Array;
  emis: Uint8Array;
  aux: Uint8Array;
  lut: Uint8Array;
  palette: Uint8Array;
}

export interface Pipeline {
  upload(dynAlb: Uint8Array, dynEmis: Uint8Array): void;
  render(o: FrameOpts): void;
  dispose(): void;
}

const VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp isampler2D;
precision highp sampler3D;
const float PI = 3.14159265;
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
`;

// Emission shared by the scene and composite passes. Static a = flicker group << 6 | strength.
// Dynamic a = mode << 6 | strength, mode 0 = seen and casts light, 1 = seen only
// (sparks, fireflies, the fast flame: tiny or twitchy sources make the cascades
// crawl), 2 = casts light only.
const EMISSION = `
uniform sampler2D u_emis;
uniform sampler2D u_dEmis;
uniform float u_time;
uniform float u_flick;
float flicker(int g, vec2 p) {
  float t = u_time;
  if (g == 1) return 1.0 - u_flick * (0.12 + 0.12 * sin(t * 1.1 + p.x * 0.13));
  if (g == 2) return 1.0 - u_flick * (0.15 + 0.15 * sin(t * 0.7 + p.y * 0.21 + p.x * 0.05));
  if (g == 3) return 1.0 - u_flick * (0.12 + 0.12 * sin(t * 2.3 + p.x * 1.7) * sin(t * 1.4 + p.x * 0.9));
  return 1.0;
}
// rgb = colour (linear), a = strength in radiance units
vec4 emission(ivec2 p, bool forLight) {
  vec4 e = texelFetch(u_emis, p, 0);
  int packed = int(e.a * 255.0 + 0.5);
  float s = float(packed & 63) * flicker(packed >> 6, vec2(p));
  vec4 d = texelFetch(u_dEmis, p, 0);
  int dp = int(d.a * 255.0 + 0.5), mode = dp >> 6;
  float ds = (forLight ? mode != 1 : mode != 2) ? float(dp & 63) : 0.0;
  vec3 col = lin(e.rgb) * s + lin(d.rgb) * ds;
  float str = s + ds;
  return vec4(str > 0.0 ? col / str : vec3(0.0), str);
}
`;

const SCENE_FS = `${HEAD}${EMISSION}
uniform sampler2D u_alb;
uniform sampler2D u_aux;
uniform sampler2D u_irr;
uniform float u_bounce;
uniform float u_sky;
uniform vec2 u_res;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 aux = texelFetch(u_aux, p, 0);
  int layer = int(aux.a * 255.0 + 0.5);
  vec4 e = emission(p, true);
  vec3 rad = e.rgb * e.a;
  vec3 alb = lin(texelFetch(u_alb, p, 0).rgb);
  if (layer == 0) rad += alb * u_sky;                    // the sky is a big, dim emitter
  if (layer == 2 && u_bounce > 0.0) {                    // one bounce: lit rock re-emits
    vec2 n = (aux.rg * 255.0 - 128.0) / 127.0;
    float depth = aux.b * 255.0;
    if (depth < 2.5) rad += alb * texture(u_irr, (vec2(p) + 0.5 + n * 2.5) / u_res).rgb * u_bounce;
  }
  bool seed = layer == 0 || layer == 2 || e.a > 0.01;
  o = vec4(rad, seed ? 1.0 : 0.0);
}`;

const JFA_INIT_FS = `${HEAD}
uniform sampler2D u_scene;
layout(location = 0) out ivec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  o = texelFetch(u_scene, p, 0).a > 0.5 ? ivec4(p, 0, 0) : ivec4(-1, -1, 0, 0);
}`;

const JFA_FS = `${HEAD}
uniform isampler2D u_jfa;
uniform int u_step;
uniform ivec2 u_size;
layout(location = 0) out ivec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 best = ivec2(-1);
  float bd = 1e9;
  for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
    ivec2 q = p + ivec2(dx, dy) * u_step;
    if (q.x < 0 || q.y < 0 || q.x >= u_size.x || q.y >= u_size.y) continue;
    ivec2 s = texelFetch(u_jfa, q, 0).xy;
    if (s.x < 0) continue;
    vec2 v = vec2(s - p);
    float d = dot(v, v);
    if (d < bd) { bd = d; best = s; }
  }
  o = ivec4(best, 0, 0);
}`;

const CASCADE_FS = `${HEAD}
uniform sampler2D u_scene;
uniform isampler2D u_jfa;
uniform sampler2D u_up;
uniform int u_c;
uniform int u_top;
uniform ivec2 u_size;
uniform ivec2 u_upProbes;
out vec4 o;

// March one ray through the distance field. rgb = radiance found, a = 1 if it got
// through its whole interval without hitting anything (so farther light can pass).
vec4 trace(vec2 org, vec2 dir, float t0, float t1) {
  float t = t0;
  for (int i = 0; i < 40; i++) {
    vec2 pos = org + dir * t;
    ivec2 ip = ivec2(floor(pos));
    if (ip.x < 0 || ip.y < 0 || ip.x >= u_size.x || ip.y >= u_size.y) return vec4(0.0);
    vec4 sc = texelFetch(u_scene, ip, 0);
    if (sc.a > 0.5) return vec4(sc.rgb, 0.0);
    ivec2 s = texelFetch(u_jfa, ip, 0).xy;
    float d = s.x < 0 ? 64.0 : length(vec2(s) + 0.5 - pos) - 0.75;
    t += max(d, 0.5);
    if (t >= t1) return vec4(0.0, 0.0, 0.0, 1.0);
  }
  return vec4(0.0, 0.0, 0.0, 1.0);
}

void main() {
  ivec2 tx = ivec2(gl_FragCoord.xy);
  int bs = 2 << u_c;                    // each probe owns a bs × bs block of directions
  ivec2 probe = tx / bs;
  ivec2 sub = tx - probe * bs;
  int idx = sub.y * bs + sub.x;
  int n = bs * bs;
  float s = ${SPACING.toFixed(1)} * float(1 << u_c);
  vec2 org = (vec2(probe) + 0.5) * s;
  float ang = (float(idx) + 0.5) / float(n) * 2.0 * PI;
  vec2 dir = vec2(cos(ang), sin(ang));
  float p4 = float(1 << (2 * u_c));
  float t0 = ${RANGE0.toFixed(1)} * (p4 - 1.0) / 3.0;
  float t1 = u_top == 1 ? 1e4 : ${RANGE0.toFixed(1)} * (p4 * 4.0 - 1.0) / 3.0;
  vec4 r = trace(org, dir, t0, t1);
  if (u_top == 0 && r.a > 0.0) {
    // Merge: the 4 child rays of this direction in the 4 nearest upper probes.
    int ubs = bs * 2;
    vec2 up = org / (2.0 * s) - 0.5;
    ivec2 b = ivec2(floor(up));
    vec2 f = up - vec2(b);
    vec4 acc = vec4(0.0);
    for (int j = 0; j < 4; j++) {
      ivec2 o2 = ivec2(j & 1, j >> 1);
      ivec2 pp = clamp(b + o2, ivec2(0), u_upProbes - 1);
      float w = (o2.x == 1 ? f.x : 1.0 - f.x) * (o2.y == 1 ? f.y : 1.0 - f.y);
      vec4 sum = vec4(0.0);
      for (int k = 0; k < 4; k++) {
        int ci = idx * 4 + k;
        sum += texelFetch(u_up, pp * ubs + ivec2(ci % ubs, ci / ubs), 0);
      }
      acc += w * sum * 0.25;
    }
    r.rgb += r.a * acc.rgb;
    r.a *= acc.a;
  }
  o = r;
}`;

// Average cascade 0's four rays per probe, and blend with last frame's result so
// what's left of the probe-grid crawl is smoothed out over a few frames.
const RESOLVE_FS = `${HEAD}
uniform sampler2D u_c0;
uniform sampler2D u_prev;
uniform float u_keep;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 s = vec3(0.0);
  for (int k = 0; k < 4; k++) s += texelFetch(u_c0, p * 2 + ivec2(k & 1, k >> 1), 0).rgb;
  o = vec4(mix(s * 0.25, texelFetch(u_prev, p, 0).rgb, u_keep), 1.0);
}`;

const COMPOSITE_FS = `${HEAD}${EMISSION}
uniform sampler2D u_alb;
uniform sampler2D u_aux;
uniform sampler2D u_dAlb;
uniform sampler2D u_irr;
uniform vec2 u_res;
uniform vec3 u_amb;
uniform float u_gi;
uniform float u_haze;
uniform float u_halo;
uniform int u_lightView;
uniform int u_lampCount;
uniform vec4 u_lampPos[${MAX_LAMPS}];   // xy = px, z = radius
uniform vec3 u_lampCol[${MAX_LAMPS}];
out vec4 o;
const int BAYER[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
vec3 irr(vec2 pos) { return texture(u_irr, pos / u_res).rgb; }
bool solidAt(vec2 q) { return int(texelFetch(u_aux, clamp(ivec2(q), ivec2(0), ivec2(u_res) - 1), 0).a * 255.0 + 0.5) == 2; }

// March from the pixel to the lamp through the solid mask. A rock pixel may sit up
// to a few px inside its own wall (light soaks in at the edge); any other rock on
// the way casts a shadow.
float lampVis(vec2 p, vec2 lp, bool solid) {
  vec2 d = lp - p;
  float n = clamp(ceil(length(d) / 1.5), 1.0, 72.0);
  vec2 st = d / n;
  float own = 0.0, other = 0.0;
  bool inOwn = solid;
  for (int i = 1; i < 72; i++) {
    if (float(i) >= n) break;
    if (solidAt(p + st * float(i))) {
      if (inOwn) own += 1.0;
      else { other += 1.0; if (other > 2.0) return 0.0; }
    } else inOwn = false;
  }
  return exp(-own * length(st) / 2.5) * exp(-other * 1.5);
}

// Lamp light with a stepped falloff (the pixel-art "rings"), dithered at each step
// on a Bayer pattern anchored to the pixel grid, so it doesn't swim.
vec3 g_halo = vec3(0.0);   // glow in the air close to a lamp (not shadowed)
vec3 lamps(ivec2 ip, vec2 p, vec2 n, bool solid, bool sprite) {
  vec3 L = vec3(0.0);
  float b = (float(BAYER[(ip.y & 3) * 4 + (ip.x & 3)]) + 0.5) / 16.0;
  for (int i = 0; i < ${MAX_LAMPS}; i++) {
    if (i >= u_lampCount) break;
    vec4 lp = u_lampPos[i];
    vec2 d = lp.xy - p;
    float dist = length(d);
    float u = 1.0 - dist / lp.z;
    if (u <= 0.0) continue;
    float hu = max(0.0, 1.0 - dist / (lp.z * 0.2));
    g_halo += u_lampCol[i] * floor(hu * hu * 4.0 + b) * 0.25;
    float v = u * u * (0.35 + 0.65 * u);
    v = floor(v * 6.0 + (b - 0.5) * 0.7 + 0.5) / 6.0;
    if (v <= 0.0) continue;
    float ndl = solid ? clamp(dot(n, d / max(dist, 1e-3)) * 0.6 + 0.4, 0.0, 1.0) : 1.0;
    float vis = sprite ? 1.0 : lampVis(p, lp.xy, solid);
    L += u_lampCol[i] * v * ndl * vis;
  }
  return L;
}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 pc = vec2(p) + 0.5;
  vec4 aux = texelFetch(u_aux, p, 0);
  int layer = int(aux.a * 255.0 + 0.5);
  vec4 da = texelFetch(u_dAlb, p, 0);
  vec3 col, light, albedo;
  bool air = true;
  if (da.a > 0.5) {
    albedo = lin(da.rgb);
    light = u_amb + irr(pc) * u_gi + lamps(p, pc, vec2(0.0), false, true);
  } else if (layer == 0) {
    albedo = lin(texelFetch(u_alb, p, 0).rgb);
    light = vec3(0.9);
  } else if (layer == 2) {
    // Rock is lit from the open air next to it: sample the light a little way out
    // along the baked normal, and let it fade a few pixels into the wall.
    vec2 n = (aux.rg * 255.0 - 128.0) / 127.0;
    float depth = aux.b * 255.0;
    vec3 L = irr(pc + n * (1.5 + min(depth, 4.0))) * exp(-depth * 0.22);
    albedo = lin(texelFetch(u_alb, p, 0).rgb);
    light = u_amb + L * u_gi + lamps(p, pc, n, true, false);
    air = false;
  } else {
    float k = layer == 1 ? 0.5 : 1.0;   // the back wall sits behind the light, so it catches less
    albedo = lin(texelFetch(u_alb, p, 0).rgb);
    light = u_amb + (irr(pc) * u_gi + lamps(p, pc, vec2(0.0), false, false)) * k;
  }
  col = albedo * light;
  vec4 e = emission(p, false);
  if (e.a > 0.0) col = max(col, e.rgb * (0.7 + 0.28 * log2(1.0 + e.a)));
  if (air) col += irr(pc) * u_haze + g_halo * u_halo;   // a little light in the air: cheap volumetric glow
  if (u_lightView == 1) col = layer == 0 ? vec3(0.0) : light * 0.25 + (e.a > 0.0 ? e.rgb : vec3(0.0));
  o = vec4(col, e.a > 0.0 ? 1.0 : 0.0);
}`;

const EXTRACT_FS = `${HEAD}
uniform sampler2D u_hdr;
uniform vec2 u_px;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * u_px;
  vec3 c = vec3(0.0);
  // hdr.a marks pixels that glow themselves: only those bloom, never a lit wall
  for (int k = 0; k < 4; k++) {
    vec4 h = texture(u_hdr, uv + (vec2(k & 1, k >> 1) - 0.5) * u_px * 0.5);
    c += h.rgb * h.a;
  }
  c *= 0.25;
  o = vec4(max(c - vec3(0.35), 0.0), 1.0);
}`;

const BLUR_FS = `${HEAD}
uniform sampler2D u_src;
uniform vec2 u_dir;
uniform vec2 u_px;
out vec4 o;
void main() {
  vec2 uv = gl_FragCoord.xy * u_px;
  const float w[5] = float[5](0.227, 0.195, 0.122, 0.054, 0.016);
  vec3 c = texture(u_src, uv).rgb * w[0];
  for (int i = 1; i < 5; i++) {
    vec2 d = u_dir * u_px * float(i);
    c += (texture(u_src, uv + d).rgb + texture(u_src, uv - d).rgb) * w[i];
  }
  o = vec4(c, 1.0);
}`;

const GRADE_FS = `${HEAD}
uniform sampler2D u_hdr;
uniform sampler2D u_bloom;
uniform sampler3D u_lut;
uniform sampler2D u_pal;
uniform sampler2D u_alb;
uniform sampler2D u_dAlb;
uniform sampler2D u_aux;
uniform sampler2D u_scene;
uniform isampler2D u_jfa;
uniform sampler2D u_irr;
uniform int u_view;
uniform int u_snap;
uniform float u_bloomK;
uniform float u_exposure;
uniform float u_dither;
uniform vec2 u_res;
out vec4 o;
const int BAYER[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
// Tonemap on luminance so a bright fire stays orange instead of bleaching to white;
// only what's left over past 1.0 spills a little towards white.
vec3 tone(vec3 h) {
  h *= u_exposure;
  float L = dot(h, vec3(0.2126, 0.7152, 0.0722));
  vec3 c = h * ((1.0 - exp(-L)) / max(L, 1e-5));
  float over = max(max(c.r, c.g), c.b) - 1.0;
  c = min(c, vec3(1.0)) + max(over, 0.0) * 0.18;
  return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}
vec3 snap(vec3 c, ivec2 p) {
  float thr = (float(BAYER[(p.y & 3) * 4 + (p.x & 3)]) + 0.5) / 16.0;
  vec4 e = texelFetch(u_lut, min(ivec3(c * ${(LUT_N - 1).toFixed(1)} + 0.5), ivec3(${LUT_N - 1})), 0);
  int i1 = int(e.r * 255.0 + 0.5), i2 = int(e.g * 255.0 + 0.5);
  float t = e.b < 0.09 ? 0.0 : e.b;        // dead zone: no lone speckles on near-flat colour
  return texelFetch(u_pal, ivec2(t * u_dither > thr ? i2 : i1, 0), 0).rgb;
}
void main() {
  // offscreen buffers are stored top row first; the canvas is bottom row first
  ivec2 p = ivec2(int(gl_FragCoord.x), int(u_res.y) - 1 - int(gl_FragCoord.y));
  vec2 pc = vec2(p) + 0.5;
  vec3 c;
  if (u_view == 0) {
    // glow hangs in the air; on solid rock it's mostly held back so it can't leak through floors
    bool rock = int(texelFetch(u_aux, p, 0).a * 255.0 + 0.5) == 2;
    vec3 h = texelFetch(u_hdr, p, 0).rgb + texture(u_bloom, pc / u_res).rgb * u_bloomK * (rock ? 0.3 : 1.0);
    c = tone(h);
    if (u_snap == 1) c = snap(c, p);
  } else if (u_view == 1) {
    vec4 d = texelFetch(u_dAlb, p, 0);
    c = d.a > 0.5 ? d.rgb : texelFetch(u_alb, p, 0).rgb;
  } else if (u_view == 2) {
    vec4 aux = texelFetch(u_aux, p, 0);
    int layer = int(aux.a * 255.0 + 0.5);
    vec2 n = (aux.rg * 255.0 - 128.0) / 127.0;
    float depth = aux.b * 255.0;
    c = layer == 2 ? vec3(n * 0.5 + 0.5, 0.6) * exp(-depth * 0.12) : vec3(0.08, 0.08, 0.1);
    if (texelFetch(u_dAlb, p, 0).a > 0.5) c = vec3(0.5, 0.5, 0.75);
  } else if (u_view == 3) {
    vec4 s = texelFetch(u_scene, p, 0);
    c = s.a > 0.5 ? vec3(0.12, 0.13, 0.18) : vec3(0.0);
    if (dot(s.rgb, vec3(1.0)) > 0.02) c = tone(s.rgb * 0.15);
  } else if (u_view == 4) {
    ivec2 s = texelFetch(u_jfa, p, 0).xy;
    float d = s.x < 0 ? 999.0 : length(vec2(s - p));
    float band = fract(d / 6.0) < 0.5 ? 1.0 : 0.8;
    c = d < 0.5 ? vec3(0.95) : mix(vec3(0.95, 0.55, 0.25), vec3(0.08, 0.1, 0.3), clamp(d / 40.0, 0.0, 1.0)) * band;
  } else {
    c = tone(texelFetch(u_hdr, p, 0).rgb);
  }
  o = vec4(c, 1.0);
}`;

// ---------- small GL helpers ----------
interface Prog {
  p: WebGLProgram;
  u(name: string): WebGLUniformLocation | null;
}
interface Target {
  tex: WebGLTexture;
  fbo: WebGLFramebuffer;
  w: number;
  h: number;
}

export function createPipeline(canvas: HTMLCanvasElement, layers: StaticLayers): Pipeline {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('This demo needs WebGL2, which this browser does not offer.');
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) {
    throw new Error('This demo needs floating-point render targets (EXT_color_buffer_float), which this GPU does not offer.');
  }

  const shaders: WebGLShader[] = [];
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader failed to compile: ' + gl.getShaderInfoLog(s));
    shaders.push(s);
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, VS);
  const progs: WebGLProgram[] = [];
  const program = (fs: string): Prog => {
    const p = gl.createProgram()!;
    gl.attachShader(p, vs);
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Shader failed to link: ' + gl.getProgramInfoLog(p));
    progs.push(p);
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      p,
      u(name) {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(p, name));
        return cache.get(name)!;
      },
    };
  };

  const textures: WebGLTexture[] = [];
  const fbos: WebGLFramebuffer[] = [];
  const texture = (w: number, h: number, internal: number, format: number, type: number, filter: number, data: ArrayBufferView | null = null) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    textures.push(t);
    return t;
  };
  const target = (w: number, h: number, kind: 'f16' | 'i16', filter: number = gl.NEAREST): Target => {
    const tex = kind === 'f16'
      ? texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, filter)
      : texture(w, h, gl.RG16I, gl.RG_INTEGER, gl.SHORT, gl.NEAREST);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('This GPU cannot render to the light buffers this demo needs.');
    }
    fbos.push(fbo);
    return { tex, fbo, w, h };
  };
  const rgba8 = (data: Uint8Array) => texture(W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST, data);

  // static G-buffer
  const tAlb = rgba8(layers.albedo);
  const tEmis = rgba8(layers.emis);
  const tAux = rgba8(layers.aux);
  const tDAlb = rgba8(new Uint8Array(W * H * 4));
  const tDEmis = rgba8(new Uint8Array(W * H * 4));
  const tLut = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_3D, tLut);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, LUT_N, LUT_N, LUT_N, 0, gl.RGBA, gl.UNSIGNED_BYTE, layers.lut);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  textures.push(tLut);
  const tPal = texture(64, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST, layers.palette);

  const scene = target(W, H, 'f16');
  const jfa = [target(W, H, 'i16'), target(W, H, 'i16')];
  const probes = (c: number) => {
    const s = SPACING << c;
    return [Math.ceil(W / s), Math.ceil(H / s)];
  };
  const cascades: Target[] = [];
  for (let c = 0; c < CASCADES; c++) {
    const [px, py] = probes(c);
    const bs = 2 << c;
    cascades.push(target(px * bs, py * bs, 'f16'));
  }
  const [irrW, irrH] = probes(0);
  const irrs = [target(irrW, irrH, 'f16', gl.LINEAR), target(irrW, irrH, 'f16', gl.LINEAR)];
  let cur = 0;
  const hdr = target(W, H, 'f16', gl.LINEAR);
  const bw = W / 4, bh = H / 4;
  const bloomA = target(bw, bh, 'f16', gl.LINEAR);
  const bloomB = target(bw, bh, 'f16', gl.LINEAR);

  const pScene = program(SCENE_FS);
  const pJfaInit = program(JFA_INIT_FS);
  const pJfa = program(JFA_FS);
  const pCascade = program(CASCADE_FS);
  const pResolve = program(RESOLVE_FS);
  const pComposite = program(COMPOSITE_FS);
  const pExtract = program(EXTRACT_FS);
  const pBlur = program(BLUR_FS);
  const pGrade = program(GRADE_FS);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  // the light buffers start black, so the first frame's bounce reads nothing
  for (const t of irrs) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  const lampPos = new Float32Array(MAX_LAMPS * 4);
  const lampCol = new Float32Array(MAX_LAMPS * 3);

  let unit = 0;
  const use = (p: Prog, t: Target | null, w = W, h = H) => {
    gl.useProgram(p.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
    gl.viewport(0, 0, t ? t.w : w, t ? t.h : h);
    unit = 0;
  };
  const tex = (p: Prog, name: string, t: WebGLTexture, kind: number = gl.TEXTURE_2D) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(kind, t);
    gl.uniform1i(p.u(name), unit++);
  };
  const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const emissionUniforms = (p: Prog, o: FrameOpts) => {
    tex(p, 'u_emis', tEmis);
    tex(p, 'u_dEmis', tDEmis);
    gl.uniform1f(p.u('u_time'), o.time);
    gl.uniform1f(p.u('u_flick'), o.flicker);
  };

  const JFA_STEPS = [256, 128, 64, 32, 16, 8, 4, 2, 1, 1];

  return {
    upload(dynAlb, dynEmis) {
      gl.bindTexture(gl.TEXTURE_2D, tDAlb);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, dynAlb);
      gl.bindTexture(gl.TEXTURE_2D, tDEmis);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, dynEmis);
    },

    render(o) {
      const prev = irrs[cur], irr = irrs[1 - cur];
      cur = 1 - cur;
      // 1. scene: radiance + "is a surface"
      use(pScene, scene);
      emissionUniforms(pScene, o);
      tex(pScene, 'u_alb', tAlb);
      tex(pScene, 'u_aux', tAux);
      tex(pScene, 'u_irr', prev.tex);
      gl.uniform1f(pScene.u('u_bounce'), o.bounce ? 0.9 : 0);
      gl.uniform1f(pScene.u('u_sky'), 2.2);
      gl.uniform2f(pScene.u('u_res'), W, H);
      draw();

      // 2. jump flood → nearest surface per pixel
      use(pJfaInit, jfa[0]);
      tex(pJfaInit, 'u_scene', scene.tex);
      draw();
      let src = 0;
      for (const step of JFA_STEPS) {
        use(pJfa, jfa[1 - src]);
        tex(pJfa, 'u_jfa', jfa[src].tex);
        gl.uniform1i(pJfa.u('u_step'), step);
        gl.uniform2i(pJfa.u('u_size'), W, H);
        draw();
        src = 1 - src;
      }
      const field = jfa[src];

      // 3. radiance cascades, top (far, many rays) down to 0 (near, 4 rays)
      for (let c = CASCADES - 1; c >= 0; c--) {
        const t = cascades[c];
        use(pCascade, t);
        tex(pCascade, 'u_scene', scene.tex);
        tex(pCascade, 'u_jfa', field.tex);
        tex(pCascade, 'u_up', c < CASCADES - 1 ? cascades[c + 1].tex : scene.tex);
        gl.uniform1i(pCascade.u('u_c'), c);
        gl.uniform1i(pCascade.u('u_top'), c === CASCADES - 1 ? 1 : 0);
        gl.uniform2i(pCascade.u('u_size'), W, H);
        const up = probes(Math.min(c + 1, CASCADES - 1));
        gl.uniform2i(pCascade.u('u_upProbes'), up[0], up[1]);
        draw();
      }

      // 4. irradiance per probe
      use(pResolve, irr);
      tex(pResolve, 'u_c0', cascades[0].tex);
      tex(pResolve, 'u_prev', prev.tex);
      gl.uniform1f(pResolve.u('u_keep'), 0.6);
      draw();

      // 5. composite
      use(pComposite, hdr);
      emissionUniforms(pComposite, o);
      tex(pComposite, 'u_alb', tAlb);
      tex(pComposite, 'u_aux', tAux);
      tex(pComposite, 'u_dAlb', tDAlb);
      tex(pComposite, 'u_irr', irr.tex);
      gl.uniform2f(pComposite.u('u_res'), W, H);
      gl.uniform3f(pComposite.u('u_amb'), 0.02, 0.022, 0.036);
      gl.uniform1f(pComposite.u('u_gi'), 2.2);
      gl.uniform1f(pComposite.u('u_haze'), 0.014);
      gl.uniform1f(pComposite.u('u_halo'), 0.012);
      gl.uniform1i(pComposite.u('u_lightView'), o.view === 'radiance' ? 1 : 0);
      const n = Math.min(MAX_LAMPS, o.lamps.length);
      for (let i = 0; i < n; i++) {
        const l = o.lamps[i];
        lampPos.set([l.x, l.y, l.radius, 0], i * 4);
        lampCol.set(l.color, i * 3);
      }
      gl.uniform1i(pComposite.u('u_lampCount'), n);
      gl.uniform4fv(pComposite.u('u_lampPos'), lampPos);
      gl.uniform3fv(pComposite.u('u_lampCol'), lampCol);
      draw();

      // 6. bloom
      if (o.bloom) {
        use(pExtract, bloomA);
        tex(pExtract, 'u_hdr', hdr.tex);
        gl.uniform2f(pExtract.u('u_px'), 1 / bw, 1 / bh);
        draw();
        for (const [from, to, dx, dy] of [[bloomA, bloomB, 1, 0], [bloomB, bloomA, 0, 1]] as const) {
          use(pBlur, to);
          tex(pBlur, 'u_src', from.tex);
          gl.uniform2f(pBlur.u('u_dir'), dx, dy);
          gl.uniform2f(pBlur.u('u_px'), 1 / bw, 1 / bh);
          draw();
        }
      }

      // 7. grade → canvas
      use(pGrade, null, W, H);
      tex(pGrade, 'u_hdr', hdr.tex);
      tex(pGrade, 'u_bloom', bloomA.tex);
      tex(pGrade, 'u_lut', tLut, gl.TEXTURE_3D);
      tex(pGrade, 'u_pal', tPal);
      tex(pGrade, 'u_alb', tAlb);
      tex(pGrade, 'u_dAlb', tDAlb);
      tex(pGrade, 'u_aux', tAux);
      tex(pGrade, 'u_scene', scene.tex);
      tex(pGrade, 'u_jfa', field.tex);
      tex(pGrade, 'u_irr', irr.tex);
      gl.uniform1i(pGrade.u('u_view'), VIEWS.indexOf(o.view));
      gl.uniform1i(pGrade.u('u_snap'), o.snap ? 1 : 0);
      gl.uniform1f(pGrade.u('u_bloomK'), o.bloom ? 0.12 : 0);
      gl.uniform1f(pGrade.u('u_exposure'), 1.5);
      gl.uniform1f(pGrade.u('u_dither'), 1.0);
      gl.uniform2f(pGrade.u('u_res'), W, H);
      draw();
    },

    dispose() {
      for (const t of textures) gl.deleteTexture(t);
      for (const f of fbos) gl.deleteFramebuffer(f);
      for (const p of progs) gl.deleteProgram(p);
      for (const s of shaders) gl.deleteShader(s);
      gl.deleteVertexArray(vao);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
