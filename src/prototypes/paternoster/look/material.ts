/**
 * One material for the world, one for rigs, both in the lo-fi manner: corners snap to a coarse grid, textures warp a
 * little, light falls in steps and everything far from the Fitter sinks into fog. Light is per pixel, but pixels are big.
 *
 * The Fitter's head is a lamp. `uBeam` is a 1D shadow map around it (see Stage.castShadows), so walls and foes throw
 * long shadows that sweep as you walk.
 */
import * as THREE from 'three';
import { ATLAS_COLS, tileIndex } from './tiles';

export const MAX_LAMPS = 10;
export const MAX_PARTS = 26;
export const BEAM_N = 360;

const v4s = (n: number) => Array.from({ length: n }, () => new THREE.Vector4());

/** Shared by reference by every material, so setting a value here changes the whole world. */
export function makeWorldUniforms(atlas: THREE.Texture, beam: THREE.DataTexture) {
  return {
    uAtlas: { value: atlas },
    uBeam: { value: beam },
    uTime: { value: 0 },
    /** Half the render target in pixels; corners snap to it. */
    uSnap: { value: new THREE.Vector2(240, 135) },
    /** 0–1 corner snapping and texture warp. */
    uWobble: { value: 1 },
    uWind: { value: 0.12 },
    uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.45).normalize() },
    uSun: { value: new THREE.Vector3(0.2, 0.26, 0.34) },
    uSky: { value: new THREE.Vector3(0.2, 0.26, 0.3) },
    uGround: { value: new THREE.Vector3(0.1, 0.09, 0.08) },
    uFog: { value: new THREE.Vector3(0.11, 0.075, 0.09) },
    /** Fog start and end, metres from the focus. */
    uFogR: { value: new THREE.Vector2(9, 24) },
    /** Where the Fitter's lamp is, and how far it reaches. */
    uHead: { value: new THREE.Vector4(0, 1.6, 0, 9) },
    uHeadCol: { value: new THREE.Vector3(1, 0.86, 0.6) },
    /** Fog and cut-outs are centred here. */
    uFocus: { value: new THREE.Vector3() },
    uLamps: { value: v4s(MAX_LAMPS) },
    uLampCols: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector3()) },
    /** Pixel position of the focus, radius in pixels of the see-through hole, focus depth. */
    uHole: { value: new THREE.Vector4(0, 0, 40, 1) },
    /** How wet everything looks, 0–1. */
    uWet: { value: 0 },
  };
}
export type WorldUniforms = ReturnType<typeof makeWorldUniforms>;

const VERT = /* glsl */ `
attribute vec4 dat;
varying vec3 vCol;
varying vec3 vWorld;
varying vec3 vNor;
varying vec3 vUv;
varying vec3 vDat;
uniform float uTime, uWobble, uWind;
uniform vec2 uSnap;
#ifdef RIG
uniform vec4 uParts[${MAX_PARTS * 3}];
#endif
void main() {
  vec4 p = vec4(position, 1.0);
  vec3 n = normal;
#ifdef RIG
  int k = int(dat.w + 0.5) * 3;
  vec4 a = uParts[k], b = uParts[k + 1], c = uParts[k + 2];
  p = vec4(dot(a, p), dot(b, p), dot(c, p), 1.0);
  n = vec3(dot(a.xyz, n), dot(b.xyz, n), dot(c.xyz, n));
#endif
  vec4 w = modelMatrix * p;
  if (dat.y > 0.0) {
    float s = sin(uTime * 1.7 + w.x * 0.7 + w.z * 0.9) + 0.5 * sin(uTime * 3.9 + w.x * 1.9);
    w.x += s * dat.y * uWind;
    w.z += s * dat.y * uWind * 0.6;
  }
  vWorld = w.xyz;
  vNor = mat3(modelMatrix) * n;
  vCol = color;
  vDat = dat.xyz;
  vec4 c4 = projectionMatrix * viewMatrix * w;
#ifdef SNAP
  // things that move snap to the pixel grid; buildings don't, or the floors would boil
  vec2 ndc = c4.xy / c4.w;
  c4.xy = mix(ndc, (floor(ndc * uSnap) + 0.5) / uSnap, uWobble) * c4.w;
#endif
  // perspective-correct uv divided out again by hand: half of the old hardware's warp
  float q = mix(1.0, c4.w, 0.5 * uWobble);
  vUv = vec3(uv * q, q);
  gl_Position = c4;
}`;

export const LIGHT_GLSL = /* glsl */ `
uniform sampler2D uAtlas, uBeam;
uniform float uTime, uWet;
uniform vec3 uSunDir, uSun, uSky, uGround, uFog, uHeadCol, uFocus;
uniform vec2 uFogR;
uniform vec4 uHead, uHole;
uniform vec4 uLamps[${MAX_LAMPS}];
uniform vec3 uLampCols[${MAX_LAMPS}];

float bayer(vec2 p) {
  ivec2 i = ivec2(p) & 3;
  int x = i.x ^ i.y;
  int v = ((x & 1) << 3) | ((i.y & 1) << 2) | (x & 2) | ((i.y & 2) >> 1);
  return (float(v) + 0.5) / 16.0;
}
/** Light in flat steps with a narrow stipple where one meets the next. */
float steps(float v) { return floor(v * 12.0 + 0.25 + bayer(gl_FragCoord.xy) * 0.5) / 12.0; }

/** 1 = lit by the head lamp, 0 = in somebody's shadow. */
float beam(vec3 w) {
  vec2 d = w.xz - uHead.xz;
  float r = length(d);
  // a dithered nudge of a degree or two turns the hard edge into a soft one
  float a = atan(d.x, d.y) / 6.2831853 + 0.5 + (bayer(gl_FragCoord.yx + 1.0) - 0.5) * (2.2 / ${BEAM_N}.0);
  vec4 s = texture2D(uBeam, vec2(a, 0.5));
  float lit = r > s.r + 0.35 ? 0.0 : 1.0;
  // s.g is where the shadow starts; the light grazes the top of whatever is in the way and comes down behind it
  if (r > s.g) lit *= 1.0 - s.a * clamp((uHead.y - s.b * r - w.y) * 3.0 + 0.3, 0.0, 1.0);
  return lit;
}

vec3 lightAt(vec3 w, vec3 n) {
  vec3 l = mix(uGround, uSky, n.y * 0.5 + 0.5) + uSun * max(0.0, dot(n, uSunDir));
  vec3 h = uHead.xyz - w;
  float hr = length(h);
  float hf = max(0.0, 1.0 - hr / uHead.w);
  if (hf > 0.0) {
    // close to the lamp everything gets some: the Fitter's own coat hangs straight below it
    float wrap = mix(0.62, 0.22, clamp(hr - 0.7, 0.0, 1.0));
    l += uHeadCol * steps(hf * hf * 1.15 * max(0.0, wrap + (1.0 - wrap) * dot(n, h / hr)) * beam(w));
  }
  for (int i = 0; i < ${MAX_LAMPS}; i++) {
    float R = uLamps[i].w;
    if (R <= 0.0) continue;
    vec3 d = uLamps[i].xyz - w;
    float r = length(d);
    float f = max(0.0, 1.0 - r / R);
    if (f > 0.0) l += uLampCols[i] * steps(f * f * (0.35 + 0.65 * max(0.0, dot(n, d / r))) * 1.15);
  }
  return l;
}
/** Lamps stack without burning out: past \`from\` more light adds little, so paint and coats keep their own colour. */
vec3 knee(vec3 l, float from, float k) {
  float top = max(l.r, max(l.g, l.b));
  return top > from ? l * ((from + (top - from) * k) / top) : l;
}
/** What a wet floor mirrors: lamps, smeared towards the camera as they are on any wet pavement. */
vec3 glossAt(vec3 w) {
  vec3 v = normalize(w - cameraPosition);
  v.x += sin(w.z * 7.0 + uTime * 2.0) * 0.012;
  vec3 l = vec3(0.0);
  vec3 h = uHead.xyz - w;
  float hr = length(h);
  vec2 q = vec2(h.x / hr - v.x, h.y / hr + v.y);
  l += uHeadCol * steps(max(0.0, 1.0 - q.x * q.x * 70.0 - q.y * q.y * 7.0) * 0.55 * step(hr, uHead.w));
  for (int i = 0; i < ${MAX_LAMPS}; i++) {
    float R = uLamps[i].w;
    if (R <= 0.0) continue;
    vec3 d = uLamps[i].xyz - w;
    float r = length(d);
    q = vec2(d.x / r - v.x, d.y / r + v.y);
    l += uLampCols[i] * steps(max(0.0, 1.0 - q.x * q.x * 70.0 - q.y * q.y * 7.0) * max(0.0, 1.0 - r / (R * 1.4)));
  }
  return l;
}
/** 0 dry – 1 standing water. The same puddles every time you come back. */
float puddle(vec2 p) {
  float v = sin(p.x * 0.83 + 1.7 * sin(p.y * 0.51 + 0.4)) * sin(p.y * 0.97 + 1.4 * sin(p.x * 0.43 + 2.0)) + 0.35 * sin(p.x * 2.9 + p.y * 1.3) * sin(p.y * 3.1);
  return smoothstep(0.42, 0.56, v);
}
float fogAt(vec3 w) {
  float d = distance(w.xz, uFocus.xz) + max(0.0, uFocus.y - w.y - 1.0) * 1.4;
  return clamp((d - uFogR.x) / (uFogR.y - uFogR.x), 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `
varying vec3 vCol;
varying vec3 vWorld;
varying vec3 vNor;
varying vec3 vUv;
varying vec3 vDat;
uniform vec4 uFlash;
uniform vec4 uTint;
uniform float uGone;
${LIGHT_GLSL}
/** One texel of one tile, at a whole mip level. Tiles are 64 px squares on a 64 px grid, so levels 0–5 never bleed. */
vec4 texel(vec2 cell, vec2 uv, float lod, float n) {
  uv = (floor(fract(uv) * n) + 0.5) / n;
  return textureLod(uAtlas, (cell + vec2(uv.x, 1.0 - uv.y)) / ${ATLAS_COLS}.0, lod);
}
void main() {
  // before anything is discarded: derivatives are undefined after that
  vec2 uv = vUv.xy / vUv.z;
  vec2 dx = dFdx(uv);
  vec2 dy = dFdy(uv);
  float by = bayer(gl_FragCoord.xy);
#ifdef PEEK
  // tall scenery between the camera and the Fitter turns into a screen door
  float hd = distance(gl_FragCoord.xy, uHole.xy) / uHole.z;
  if (hd < 1.0 && gl_FragCoord.z < uHole.w && vWorld.y > uFocus.y + 0.5 && by > smoothstep(0.35, 1.0, hd)) discard;
#endif
  if (uGone > by) discard;
  float tile = floor(vDat.x + 0.5);
  vec3 n = normalize(vNor);
  if (!gl_FrontFacing) n = -n;
  // the top of a two-tone wall is a dark cut edge, not a barber's pole
  float cap = 1.0;
  if (tile == ${tileIndex('halfwall')}.0 && n.y > 0.6) {
    uv.y = 0.68 + 0.28 * fract(uv.y);
    cap = 0.62;
  }
  vec2 cell = vec2(mod(tile, ${ATLAS_COLS}.0), floor(tile / ${ATLAS_COLS}.0));
  // four taps across the pixel's footprint, one level finer than the footprint: far lines stay lines, never dashes
  float lod = clamp(floor(log2(max(length(dx), length(dy)) * 64.0) - 0.4), 0.0, 5.0);
  float tn = exp2(6.0 - lod);
  vec2 gx = dx * 0.25;
  vec2 gy = dy * 0.25;
  vec4 tx = (texel(cell, uv + gx + gy, lod, tn) + texel(cell, uv - gx + gy, lod, tn) + texel(cell, uv + gx - gy, lod, tn) + texel(cell, uv - gx - gy, lod, tn)) * 0.25;
  // wire, lace and glass thin out into a screen door
  if (tx.a < 0.2 + 0.6 * by) discard;
  vec3 c = vCol * tx.rgb * (cap / tx.a);
  vec3 l = lightAt(vWorld, n);
#ifdef SNAP
  // whatever moves stands a little out of the gloom, so bodies never melt into the floor
  l = l * 1.12 + 0.07;
  l = knee(l, 1.02, 0.22);
#else
  l = knee(l, 0.72, 0.28);
#endif
  float glow = vDat.z;
  vec3 o;
  if (uWet > 0.0 && n.y > 0.8 && glow < 0.5) {
    float pud = vWorld.y < uFocus.y + 0.7 ? puddle(vWorld.xz) : 0.0;
    float wet = uWet * (0.3 + 0.7 * pud);
    o = c * l * (1.0 - 0.42 * wet) + (glossAt(vWorld) + uSky * 0.16) * wet * 0.8;
  } else o = c * mix(l, vec3(1.15), glow);
  o = mix(o, uTint.rgb * dot(o, vec3(0.5)) * 1.6, uTint.a);
  o = mix(o, uFog, fogAt(vWorld) * (1.0 - glow * 0.75));
  o = mix(o, uFlash.rgb, uFlash.a);
  gl_FragColor = vec4(o, 1.0);
}`;

export interface LofiOpts {
  rig?: boolean;
  /** Turns see-through where it would hide the Fitter. */
  peek?: boolean;
  /** Corners snap to pixels. Always on for rigs. */
  snap?: boolean;
  /** Draw both sides. */
  both?: boolean;
}

/**
 * A screen-door silhouette of a rig, drawn only where something stands in front of it, so you never lose yourself in a
 * crowd. Draw it after everybody else and before the rig itself, sharing the rig's `uParts`.
 */
export function makeGhost(world: WorldUniforms, uParts: THREE.IUniform): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
varying vec3 vCol, vWorld, vNor, vUv, vDat;
void main() {
  if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) > 0.5) discard;
  gl_FragColor = vec4(vDat.z > 0.4 ? vec3(1.0, 0.94, 0.66) : mix(vCol, vec3(1.0, 0.5, 0.16), 0.75), 1.0);
}`,
    uniforms: { ...world, uParts },
    defines: { RIG: '1', SNAP: '1' },
    vertexColors: true,
    depthFunc: THREE.GreaterDepth,
    depthWrite: false,
  });
}

export function makeLofi(world: WorldUniforms, o: LofiOpts = {}): THREE.ShaderMaterial {
  const uniforms: Record<string, THREE.IUniform> = {
    ...world,
    uFlash: { value: new THREE.Vector4(1, 1, 1, 0) },
    uTint: { value: new THREE.Vector4(1, 1, 1, 0) },
    uGone: { value: 0 },
  };
  if (o.rig) uniforms.uParts = { value: v4s(MAX_PARTS * 3) };
  const defines: Record<string, string> = {};
  if (o.rig) defines.RIG = '1';
  if (o.rig || o.snap) defines.SNAP = '1';
  if (o.peek) defines.PEEK = '1';
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms,
    defines,
    vertexColors: true,
    side: o.both ? THREE.DoubleSide : THREE.FrontSide,
  });
}
