/**
 * The visible coat: a stack of shells carrying the undercoat, plus tens of thousands of separate
 * guard hairs that give real silhouettes. Both bend with the same `hair()` curve and the same
 * groom texture, so a finger moves every layer together.
 */
import {
  BufferAttribute, BufferGeometry, DataTexture, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh,
  Matrix4, RawShaderMaterial, RepeatWrapping, RGBAFormat, UnsignedByteType, Vector4, type IUniform, type Texture,
} from 'three';
import type { Breed } from './breeds';
import type { CatData } from './data';
import { FUR_LIGHT, HAIR, LIGHT } from './glsl';
import type { Skin } from './skin';

export type Uniforms = Record<string, IUniform>;

const HEAD_VERT = /* glsl */ `
  precision highp float; precision highp int; precision highp sampler2DShadow;
  uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
`;

const SHELL_VERT = HEAD_VERT + HAIR + /* glsl */ `
  in vec2 uv; in float weld; in vec2 aLen; in vec4 aKind;
  uniform float uShells, uUnder;
  out vec2 vUv; out vec3 vWorld, vN, vT, vB; out float vH, vAo, vL, vEar;
  void main() {
    vEar = aKind.w;
    ivec2 c = cell(int(weld + 0.5));
    vec4 P = texelFetch(uPos, c, 0), F = texelFetch(uFrame, c, 0);
    vec3 n = oct(F.xy), t = oct(F.zw);
    float h = 1.0 - float(gl_InstanceID) / max(uShells - 1.0, 1.0);
    vec3 g = textureLod(uGroom, uv, 0.0).xyz;
    // in a long coat the shells are only the woolly undercoat; the ribbons carry the length
    float len = furLength(aLen) * uUnder;
    vec3 dir;
    vec3 p = hair(P.xyz, n, t, g, len, h, 0.0, dir);
    vec4 w = modelMatrix * vec4(p, 1.0);
    mat3 m = mat3(modelMatrix);
    vWorld = w.xyz; vN = m * n; vT = m * t; vB = m * cross(n, t);
    vH = h; vAo = P.w; vUv = uv; vL = len;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const SHELL_FRAG = /* glsl */ `
  precision highp float; precision highp int; precision highp sampler2DShadow;
  in vec2 vUv; in vec3 vWorld, vN, vT, vB; in float vH, vAo, vL, vEar;
  uniform sampler2D uTip, uRoot, uStrand, uGroom;
  uniform vec3 cameraPosition;
  uniform vec4 uGrain;     // strand tiling, tick, tipping, waviness
  uniform vec4 uLen;
  uniform float uAspect, uNaked, uUnder;
  out vec4 o;
  ${LIGHT}
  ${FUR_LIGHT}
  void main() {
    vec4 tip = texture(uTip, vUv);
    vec3 n = normalize(vN), v = normalize(cameraPosition - vWorld);
    if (vH > 0.0 && (tip.a < 0.5 || vL < 0.03)) discard;
    vec3 g = texture(uGroom, vUv).xyz;
    vec2 suv = vUv * vec2(uGrain.x, uGrain.x / uAspect);
    // hairs thinner than a few pixels would only sparkle, so from further off they gather into tufts
    vec2 su = dFdx(suv), sv = dFdy(suv);
    float fine = log2(max(1.0, sqrt(abs(su.x * sv.y - su.y * sv.x)) * 64.0 * 2.7)), k0 = exp2(-floor(fine)), kf = fract(fine);
    vec4 s = mix(textureGrad(uStrand, suv * k0, su * k0, sv * k0), textureGrad(uStrand, suv * k0 * 0.5 + 0.37, su * k0 * 0.5, sv * k0 * 0.5), kf);
    s.r = clamp(s.r + (s.r - 0.45) * 0.9 * kf * (1.0 - kf), 0.0, 1.0);
    // pressed fur loses its height; ruffled fur opens up
    float ruffle = smoothstep(0.25, 1.3, length(g.xy) + max(0.0, -g.z) * 0.8);
    float alpha = 1.0;
    float reach = s.r * (1.0 - 0.22 * ruffle * (0.3 + s.b));
    if (vH > 0.0) {
      // hairs thinner than a pixel melt into a soft surface instead of sparkling
      float tiny = length(fwidth(suv)) * 45.0 * k0;
      float w = max(fwidth(s.r) * 0.9, mix(0.07, 0.62, smoothstep(0.35, 1.25, tiny)));
      alpha = clamp((reach - vH) / w + 0.5, 0.0, 1.0);
      if (alpha < 0.12) discard;
    }
    vec4 root = texture(uRoot, vUv);
    vec3 cTip = tip.rgb * tip.rgb, cRoot = root.rgb * root.rgb;
    // an ear is a deep cup: very little light finds its way to the bottom
    float inEar = smoothstep(0.4, 0.8, vEar), depths = mix(1.0, smoothstep(-0.30, 0.60, vAo), inEar);
    float ao = mix(0.30, 1.0, vAo) * mix(1.0, depths, 0.45);
    float sun = windowSun(vWorld);
    if (sun > 0.0) sun *= catShadow(vWorld + n * (0.25 + vL * max(0.0, 0.42 / uUnder - vH)), 0.0022);
    vec3 col;
    float bare = max(uNaked, max(1.0 - tip.a, 1.0 - smoothstep(0.03, 0.16, vL)));
    if (vH == 0.0 && bare > 0.02) {
      // nose, lids, pads, and hairless cats
      // relief from the textures: wrinkles on a hairless cat, a fine grain on noses and pads
      float grain = root.a > 0.3 && root.a < 0.6 ? 0.011 : 0.005;
      vec2 ux = dFdx(vUv), uy = dFdy(vUv), k = vec2(uGrain.x, uGrain.x / uAspect);
      float b0 = tip.a * uNaked * 0.07 + texture(uStrand, vUv * k).r * grain;
      float bx = texture(uTip, vUv + ux).a * uNaked * 0.07 + texture(uStrand, (vUv + ux) * k).r * grain;
      float by = texture(uTip, vUv + uy).a * uNaked * 0.07 + texture(uStrand, (vUv + uy) * k).r * grain;
      vec3 dx = dFdx(vWorld), dy = dFdy(vWorld);
      vec3 r1 = cross(dy, n), r2 = cross(n, dx);
      float det = dot(dx, r1);
      vec3 grad = sign(det) * ((bx - b0) * r1 + (by - b0) * r2);
      vec3 nb = normalize(abs(det) * n - grad);
      vec3 skin = cRoot * mix(vec3(1.0), mix(vec3(0.80, 0.68, 0.64), vec3(1.0), tip.a), uNaked);
      col = skinLight(vWorld, nb, v, skin, smoothstep(0.05, 0.9, root.a) + 0.05, ao, sun);
      if (bare < 1.0) col = mix(hairLight(vWorld, n, normalize(vT + n), v, cRoot, 0.0, ao, sun), col, bare);
    } else {
      vec2 c = vec2(1.0, 0.0) + g.xy;
      c.y += (s.g - 0.5) * uGrain.w;
      float cl = length(c);
      float lean = clamp(uLen.w * clamp(cl, 0.0, 1.35) + g.z * 0.75, 0.12, 1.42) * (0.72 + 0.62 * vH);
      vec3 along = normalize(vT) * c.x + normalize(vB) * c.y;
      vec3 t = normalize(n * cos(lean) + along / max(cl, 0.25) * sin(lean) + (s.g - 0.5) * 0.22 * n);
      // further off, the shade between hairs blurs away
      float hh = mix(vH, 0.62, 0.45 * smoothstep(0.0, 1.5, fine) * (1.0 - ruffle)) * (1.0 - 0.10 * ruffle);
      vec3 a = mix(cRoot, cTip, smoothstep(0.05, 0.62, hh));
      // agouti: a pale band under a dark tip on every hair
      float bandK = smoothstep(0.42, 0.55, vH) * (1.0 - smoothstep(0.70, 0.84, vH + (s.g - 0.5) * 0.25));
      a = mix(a, a * 1.55 + 0.035, bandK * uGrain.y);
      a = mix(a, a * 0.55, smoothstep(0.80, 0.95, vH) * uGrain.y * step(0.35, s.g));
      a = mix(a, vec3(0.80, 0.83, 0.88), smoothstep(0.66, 0.98, vH) * uGrain.z * (0.35 + 0.65 * s.g));
      a *= (0.86 + 0.28 * s.g) * (0.92 + 0.16 * s.b);
      a = mix(a, mix(a, cRoot, 0.5) * 1.32, ruffle * (1.0 - 0.6 * vH));
      // the trough a finger leaves, and the ridge beside it, catch the light like folds in velvet
      float dent = vL * (cos(clamp(uLen.w * clamp(length(vec2(1.0, 0.0) + g.xy), 0.0, 1.35) + g.z * 0.75, 0.12, 1.42)) - cos(uLen.w));
      vec3 dx = dFdx(vWorld), dy = dFdy(vWorld), r1 = cross(dy, n), r2 = cross(n, dx);
      float det = dot(dx, r1);
      vec3 slope = sign(det) * (dFdx(dent) * r1 + dFdy(dent) * r2) / max(abs(det), 1e-9);
      vec3 nb = normalize(n - slope * min(1.0, 0.9 / max(length(slope), 1e-4)) * 1.2);
      col = hairLight(vWorld, nb, t, v, a, hh, ao * (1.0 - 0.12 * clamp(g.z, 0.0, 1.0)), sun);
    }
    // sunlight glowing through the thin skin of the ears
    if (vEar > 0.4) {
      col += vec3(1.0, 0.50, 0.38) * cRoot * windowSun(vWorld) * max(0.0, -dot(n, SUN)) * 0.85 * inEar * depths * depths * (1.0 - vH);
      col *= mix(vec3(0.50, 0.34, 0.31), vec3(1.0), depths);
    }
    o = vec4(grade(col), alpha);
  }`;

const GUARD_VERT = HEAD_VERT + HAIR + /* glsl */ `
  in vec3 position;                 // x: side, y: along
  in vec3 iTri; in vec2 iBary; in vec4 iRnd; in vec2 iLen; in vec3 iUv;
  uniform vec3 cameraPosition;
  uniform vec4 uGuard;              // extra length, width, pixel size at 1 cm, stray
  out vec2 vUv; out vec3 vWorld, vN, vT; out float vH, vAo, vA, vId, vIn, vRuffle, vClear;
  void main() {
    ivec2 a = cell(int(iTri.x)), b = cell(int(iTri.y)), c = cell(int(iTri.z));
    vec3 k = vec3(1.0 - iBary.x - iBary.y, iBary);
    vec4 P = texelFetch(uPos, a, 0) * k.x + texelFetch(uPos, b, 0) * k.y + texelFetch(uPos, c, 0) * k.z;
    vec4 A = texelFetch(uFrame, a, 0), B = texelFetch(uFrame, b, 0), C = texelFetch(uFrame, c, 0);
    vec3 n = normalize(oct(A.xy) * k.x + oct(B.xy) * k.y + oct(C.xy) * k.z);
    vec3 t = oct(A.zw) * k.x + oct(B.zw) * k.y + oct(C.zw) * k.z;
    t = normalize(t - n * dot(t, n));
    vec3 g = textureLod(uGroom, iUv.xy, 0.0).xyz;
    float inner = iUv.z;
    float len = furLength(iLen) * (0.82 + uGuard.x * iRnd.x) * (1.0 - inner) + inner * (0.7 + 1.3 * iRnd.x);
    float h = position.y;
    vec3 dir;
    vec3 p = hair(P.xyz, n, t, g, len, h, (iRnd.y - 0.5) * uGuard.w, dir);
    vec4 w = modelMatrix * vec4(p, 1.0);
    mat3 m = mat3(modelMatrix);
    vec3 wd = normalize(m * dir), v = cameraPosition - w.xyz;
    float dist = length(v); v /= dist;
    vec3 side = normalize(cross(wd, v));
    float width = mix(uGuard.y, 0.018, inner) * (0.6 + 0.8 * iRnd.z) * (1.0 - 0.85 * h * h);
    float px = width / (dist * uGuard.z);
    vA = clamp(px / 1.3, 0.0, 1.0);
    w.xyz += side * position.x * 0.5 * max(width, 1.3 * dist * uGuard.z);
    vWorld = w.xyz; vN = normalize(m * n); vT = wd; vH = h; vAo = mix(P.w, 1.0, inner); vUv = iUv.xy; vId = iRnd.w; vIn = inner; vRuffle = length(g.xy) + max(0.0, -g.z) * 0.8;
    vClear = 0.25 + len * max(0.0, 0.42 - h) * (1.0 - inner);   // out from under the coat's own shadow
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const GUARD_FRAG = /* glsl */ `
  precision highp float; precision highp int; precision highp sampler2DShadow;
  in vec2 vUv; in vec3 vWorld, vN, vT; in float vH, vAo, vA, vId, vIn, vRuffle, vClear;
  uniform sampler2D uTip, uRoot;
  uniform vec3 cameraPosition;
  uniform vec4 uGrain;
  out vec4 o;
  ${LIGHT}
  ${FUR_LIGHT}
  void main() {
    vec4 tip = texture(uTip, vUv);
    if (tip.a < 0.5) discard;
    vec3 v = normalize(cameraPosition - vWorld), n = normalize(vN);
    vec3 cTip = tip.rgb * tip.rgb, cRoot = texture(uRoot, vUv).rgb; cRoot *= cRoot;
    float ruffle = smoothstep(0.25, 1.3, vRuffle);
    vec3 a = mix(cRoot, cTip, smoothstep(0.0, 0.5 + 0.5 * ruffle, vH)) * (0.86 + 0.28 * vId);
    a = mix(a, a * 1.5 + 0.03, smoothstep(0.42, 0.55, vH) * (1.0 - smoothstep(0.70, 0.84, vH)) * uGrain.y);
    a = mix(a, a * 0.55, smoothstep(0.80, 0.95, vH) * uGrain.y * step(0.35, vId));
    a = mix(a, vec3(0.80, 0.83, 0.88), smoothstep(0.6, 0.95, vH) * uGrain.z * (0.35 + 0.65 * vId));
    a = mix(a, mix(vec3(0.84, 0.80, 0.75), cTip, 0.2), vIn);
    float sun = windowSun(vWorld);
    if (sun > 0.0) sun *= catShadow(vWorld + n * vClear, 0.0022);
    vec3 col = hairLight(vWorld, n, normalize(vT), v, a, (0.35 + 0.65 * vH) * (1.0 - 0.10 * ruffle), mix(0.30, 1.0, vAo), sun);
    o = vec4(grade(col), vA * (1.0 - smoothstep(0.75, 1.0, vH) * 0.6));
  }`;

const SHADOW_VERT = HEAD_VERT + HAIR + /* glsl */ `
  in vec2 uv; in float weld; in vec2 aLen;
  uniform mat4 uShadowMat;
  void main() {
    ivec2 c = cell(int(weld + 0.5));
    vec4 P = texelFetch(uPos, c, 0), F = texelFetch(uFrame, c, 0);
    vec3 d;
    vec3 p = hair(P.xyz, oct(F.xy), oct(F.zw), textureLod(uGroom, uv, 0.0).xyz, furLength(aLen), 0.42, 0.0, d);
    gl_Position = uShadowMat * modelMatrix * vec4(p, 1.0);
  }`;

/** A tile of hair cross-sections: height reached, id, clump. */
function strandTexture(): DataTexture {
  const N = 512, C = 64, cell = N / C;
  const d = new Uint8Array(N * N * 4);
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pts = Array.from({ length: C * C }, () => ({ x: rnd(), y: rnd(), h: 0.62 + 0.38 * Math.sqrt(rnd()), id: rnd(), r: 0.78 + 0.3 * rnd() }));
  const low = Array.from({ length: 64 }, rnd);
  const clump = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    const at = (a: number, b: number) => low[(a & 7) + (b & 7) * 8];
    const s = (t: number) => t * t * (3 - 2 * t);
    return (at(i, j) * (1 - s(u)) + at(i + 1, j) * s(u)) * (1 - s(v)) + (at(i, j + 1) * (1 - s(u)) + at(i + 1, j + 1) * s(u)) * s(v);
  };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      let best = 0, id = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const p = pts[((cx + i + C) % C) + ((cy + j + C) % C) * C];
          const q = Math.hypot((x + 0.5) / cell - (cx + i + 0.15 + p.x * 0.7), (y + 0.5) / cell - (cy + j + 0.15 + p.y * 0.7)) / p.r;
          const h = p.h * (1 - q ** 1.35);
          if (h > best) { best = h; id = p.id; }
        }
      const o = (y * N + x) * 4;
      d[o] = best * 255;
      d[o + 1] = id * 255;
      d[o + 2] = clump((x / N) * 8, (y / N) * 8) * 255;
      d[o + 3] = 255;
    }
  const t = new DataTexture(d, N, N, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export class Fur {
  /** Unwrapped mesh used by the coat painter and the groom simulation. */
  readonly geometry: BufferGeometry;
  readonly shells: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  readonly guards: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  readonly caster: Mesh<BufferGeometry, RawShaderMaterial>;
  readonly maxGuards: number;
  private strand: DataTexture;
  private uvPerCm: number;
  private guardLevel = 1;
  private guardBreed = 1;

  constructor(data: CatData, skin: Skin, shared: Uniforms, coat: { tip: Texture; root: Texture }, guards: number) {
    const n = data.weld.length;
    const pos = new Float32Array(n * 3), len = new Uint8Array(n * 2), kind = new Uint8Array(n * 4), weld = new Float32Array(n), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const w = data.weld[i];
      weld[i] = w;
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = data.position[w * 3 + k];
      len[i * 2] = data.lenShort[w];
      len[i * 2 + 1] = data.lenLong[w];
      for (let k = 0; k < 4; k++) kind[i * 4 + k] = data.kind[w * 4 + k];
      uv[i * 2] = data.uv[i * 2] / 65535;
      uv[i * 2 + 1] = data.uv[i * 2 + 1] / 65535;
    }
    const g = (this.geometry = new BufferGeometry());
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setAttribute('weld', new BufferAttribute(weld, 1));
    g.setAttribute('aLen', new BufferAttribute(len, 2, true));
    g.setAttribute('aKind', new BufferAttribute(kind, 4, true));
    g.setIndex(new BufferAttribute(data.index, 1));
    g.computeVertexNormals();

    this.strand = strandTexture();
    const u: Uniforms = {
      ...shared,
      uPos: { value: skin.posTex }, uFrame: { value: skin.frameTex },
      uTip: { value: coat.tip }, uRoot: { value: coat.root }, uStrand: { value: this.strand },
      uLen: { value: new Vector4(1, 0, 1, 1) }, uLag: { value: new Vector4() }, uGrain: { value: new Vector4(10, 0, 0, 0.3) },
      uSheen: { value: new Vector4(1, 24, 0.35, 0.5) }, uShells: { value: 24 }, uUnder: { value: 1 }, uNaked: { value: 0 }, uAspect: { value: data.uvAspect },
      uGuard: { value: new Vector4(0.6, 0.03, 0.001, 0.8) },
    };
    this.uniforms = u;

    const sg = new InstancedBufferGeometry();
    for (const k of ['uv', 'weld', 'aLen', 'aKind']) sg.setAttribute(k, g.getAttribute(k));
    sg.setIndex(g.index);
    sg.instanceCount = 24;
    const shellMat = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: SHELL_VERT, fragmentShader: SHELL_FRAG, uniforms: u, alphaToCoverage: true });
    this.shells = new Mesh(sg, shellMat);

    // ---- guard hairs: tapered ribbons rooted at random points on the skin
    const area = new Float64Array(data.index.length / 3);
    let total = 0, area3 = 0, areaUv = 0;
    const P = data.position;
    for (let f = 0; f < area.length; f++) {
      const [a, b, c] = [0, 1, 2].map((k) => data.index[f * 3 + k]);
      const [A, B, C] = [a, b, c].map((i) => data.weld[i] * 3);
      const ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2];
      const s = 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      const z = P[A + 2], y = P[A + 1];
      const onHead = z > data.head[2] - 5 && y > data.head[1] - 4.5;
      if (!onHead) {
        area3 += s;
        areaUv += 0.5 * Math.abs((uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) - (uv[b * 2 + 1] - uv[a * 2 + 1]) * (uv[c * 2] - uv[a * 2])) / data.uvAspect;
      }
      const inEar = kind[a * 4 + 3] > 150;
      const bare = kind[a * 4] + kind[b * 4] + kind[c * 4] > 200;
      total += area[f] = bare ? 0 : s * (inEar ? 3.2 : onHead ? 2.6 : y < 5 ? 1.4 : 1);
    }
    this.uvPerCm = Math.sqrt(areaUv / area3);
    this.maxGuards = guards;
    const tri = new Uint16Array(guards * 3), bary = new Float32Array(guards * 2), rnd = new Uint8Array(guards * 4), gl = new Uint8Array(guards * 2), guv = new Float32Array(guards * 3);
    // Shuffled strata, so drawing fewer of them still covers the whole cat evenly.
    const order = Uint32Array.from({ length: guards }, (_, i) => i);
    let seed = 1234567;
    const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = guards - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let f = 0, sum = area[0];
    for (let i = 0; i < guards; i++) {
      const at = ((i + r()) / guards) * total;
      while (sum < at && f < area.length - 1) sum += area[++f];
      const o = order[i];
      let p = r(), q = r();
      if (p + q > 1) { p = 1 - p; q = 1 - q; }
      const w = [1 - p - q, p, q];
      bary[o * 2] = p; bary[o * 2 + 1] = q;
      let inside = 0;
      for (let k = 0; k < 3; k++) {
        const v = data.index[f * 3 + k];
        tri[o * 3 + k] = data.weld[v];
        gl[o * 2] += len[v * 2] * w[k];
        gl[o * 2 + 1] += len[v * 2 + 1] * w[k];
        guv[o * 3] += uv[v * 2] * w[k];
        guv[o * 3 + 1] += uv[v * 2 + 1] * w[k];
        inside += (kind[v * 4 + 3] / 255) * w[k];
      }
      // long pale wisps guard the inner front edge of the ears
      guv[o * 3 + 2] = inside > 0.55 && r() < 0.8 ? 1 : 0;
      for (let k = 0; k < 4; k++) rnd[o * 4 + k] = r() * 256;
    }
    const seg = 4;
    const rib: number[] = [], idx: number[] = [];
    for (let i = 0; i <= seg; i++) {
      rib.push(-1, i / seg, 0, 1, i / seg, 0);
      if (i < seg) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const gg = new InstancedBufferGeometry();
    gg.setAttribute('position', new BufferAttribute(new Float32Array(rib), 3));
    gg.setIndex(idx);
    gg.setAttribute('iTri', new InstancedBufferAttribute(tri, 3));
    gg.setAttribute('iBary', new InstancedBufferAttribute(bary, 2));
    gg.setAttribute('iRnd', new InstancedBufferAttribute(rnd, 4, true));
    gg.setAttribute('iLen', new InstancedBufferAttribute(gl, 2, true));
    gg.setAttribute('iUv', new InstancedBufferAttribute(guv, 3));
    gg.instanceCount = guards;
    this.guards = new Mesh(gg, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: GUARD_VERT, fragmentShader: GUARD_FRAG, uniforms: u, transparent: true, depthWrite: false, side: 2 }));

    this.caster = new Mesh(
      g,
      new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: SHADOW_VERT, fragmentShader: 'precision highp float; out vec4 o; void main() { o = vec4(1.0); }', uniforms: { ...u, uShadowMat: shared.uShadowMat }, side: 2 }),
    );
    for (const m of [this.shells, this.guards, this.caster]) m.frustumCulled = false;
    this.shells.renderOrder = 10;
    this.guards.renderOrder = 11;
  }

  readonly uniforms: Uniforms;

  breed(b: Breed) {
    const f = b.fur, u = this.uniforms;
    (u.uLen.value as Vector4).set(f.short, f.long, 1, f.lean);
    (u.uGrain.value as Vector4).set(1 / (f.spacing * 64) / this.uvPerCm, b.coat.tick, b.coat.tipping ?? 0, f.long > 0.2 ? 0.7 : 0.35);
    (u.uSheen.value as Vector4).set(f.sheen[0], f.sheen[1], f.under, f.long > 0.2 ? 0.42 : 0.26);
    (u.uGuard.value as Vector4).setX(f.long > 0.2 ? 0.55 : 0.62).setY(f.long > 0.2 ? 0.055 : 0.022).setW(f.long > 0.2 ? 1.1 : 0.7);
    u.uUnder.value = f.long > 0.2 ? 0.58 : 1;
    u.uNaked.value = b.coat.pattern === 'skin' ? 1 : 0;
    this.guardBreed = f.guard;
    this.droop = f.droop;
    this.count();
  }
  droop = 0;

  quality(shells: number, guards: number) {
    this.shells.geometry.instanceCount = shells;
    this.uniforms.uShells.value = shells;
    this.guardLevel = guards;
    this.count();
  }

  private count() {
    this.guards.geometry.instanceCount = Math.floor(this.maxGuards * Math.min(1, this.guardLevel * this.guardBreed));
    this.guards.visible = this.guards.geometry.instanceCount > 0;
  }

  place(m: Matrix4) {
    for (const o of [this.shells, this.guards, this.caster]) {
      o.matrixAutoUpdate = false;
      o.matrix.copy(m);
      o.matrixWorldNeedsUpdate = true;
    }
  }

  dispose() {
    this.strand.dispose();
    this.geometry.dispose();
    for (const m of [this.shells, this.guards, this.caster]) {
      m.geometry.dispose();
      m.material.dispose();
    }
  }
}
