/**
 * Lava: a heavy cube of molten rock under a cooled basalt crust. The crust dominates: broad
 * irregular plates in real relief, a few glowing seams and the odd open pool. A wall hit
 * cracks the struck spot open (remembered in the cube's own space, so it turns with the cube),
 * flashes, flows, then cools through red back to black. It throws quick sparks and heavier
 * molten blobs that splat, cool and crust over, and it burns a footprint into the wall.
 *
 * The static crust (plate distance, plate id, noise, fine fractures) is baked once on the CPU
 * into a tiling 64^3 texture; the shader only animates heat, seam width, flow and emission.
 */
import * as THREE from 'three';
import type { Hit, Quality, SkinDef, SurfaceId } from './types';

const MAX_EMBERS: readonly number[] = [72, 110, 150]; // by quality tier
const MAX_SCORCH = 6;
const GRAVITY = 6.5;
const CRUST_N = 64;
const IMPACTS = 4; // remembered strikes
const HEAT_SLOTS = 6; // + 2 standing contacts

const NOISE = /* glsl */ `
float hash1(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
vec3 hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash1(i), hash1(i + vec3(1, 0, 0)), f.x), mix(hash1(i + vec3(0, 1, 0)), hash1(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash1(i + vec3(0, 0, 1)), hash1(i + vec3(1, 0, 1)), f.x), mix(hash1(i + vec3(0, 1, 1)), hash1(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
// Incandescent ramp: dull red, orange, yellow, and white only at the very top.
vec3 fire(float t) {
  float c = clamp(t, 0.0, 1.0);
  return vec3(min(c * 3.0, 1.0), pow(c, 2.2) * 1.5, pow(c, 6.0) * 0.45);
}
`;


// ---- the baked crust ----
// R: distance to the nearest plate boundary (0 on the crack), G: a random number per plate,
// B: tiling noise, A: distance to the nearest fine fracture. Tiles in all three axes.
let crustCache: Uint8Array | null = null;
function bakeCrust(): Uint8Array {
  if (crustCache) return crustCache;
  const N = CRUST_N;
  const data = new Uint8Array(N * N * N * 4);
  let s = 0x2f6e2b1;
  const rnd = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const lattice = (P: number): Float32Array => {
    const a = new Float32Array(P * P * P);
    for (let i = 0; i < a.length; i++) a[i] = rnd();
    return a;
  };
  const l4 = lattice(4);
  const l8 = lattice(8);
  const l16 = lattice(16);
  const noise = (a: Float32Array, P: number, x: number, y: number, z: number): number => {
    x *= P;
    y *= P;
    z *= P;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    let fx = x - xi;
    let fy = y - yi;
    let fz = z - zi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    fz = fz * fz * (3 - 2 * fz);
    const x0 = ((xi % P) + P) % P;
    const y0 = ((yi % P) + P) % P;
    const z0 = ((zi % P) + P) % P;
    const x1 = (x0 + 1) % P;
    const y1 = ((y0 + 1) % P) * P;
    const z1 = ((z0 + 1) % P) * P * P;
    const yy = y0 * P;
    const zz = z0 * P * P;
    const a00 = a[x0 + yy + zz] + (a[x1 + yy + zz] - a[x0 + yy + zz]) * fx;
    const a10 = a[x0 + y1 + zz] + (a[x1 + y1 + zz] - a[x0 + y1 + zz]) * fx;
    const a01 = a[x0 + yy + z1] + (a[x1 + yy + z1] - a[x0 + yy + z1]) * fx;
    const a11 = a[x0 + y1 + z1] + (a[x1 + y1 + z1] - a[x0 + y1 + z1]) * fx;
    const b0 = a00 + (a10 - a00) * fy;
    const b1 = a01 + (a11 - a01) * fy;
    return b0 + (b1 - b0) * fz;
  };
  // Broad plates: scattered (not gridded) points with unequal weights, so plates differ
  // in size and their boundaries curve.
  const NP = 15;
  const px = new Float32Array(NP);
  const py = new Float32Array(NP);
  const pz = new Float32Array(NP);
  const pw = new Float32Array(NP);
  const pid = new Float32Array(NP);
  for (let i = 0; i < NP; i++) {
    px[i] = rnd();
    py[i] = rnd();
    pz[i] = rnd();
    pw[i] = 0.65 + rnd() * 0.9;
    pid[i] = (i + rnd() * 0.5) / NP;
  }
  // Fine fractures: a jittered 7^3 grid.
  const K = 7;
  const fx3 = new Float32Array(K * K * K * 3);
  for (let i = 0; i < fx3.length; i++) fx3[i] = 0.25 + rnd() * 0.5;
  let o = 0;
  for (let z = 0; z < N; z++) {
    const w = (z + 0.5) / N;
    for (let y = 0; y < N; y++) {
      const v = (y + 0.5) / N;
      for (let x = 0; x < N; x++) {
        const u = (x + 0.5) / N;
        const b4 = noise(l4, 4, u, v, w);
        const b8 = noise(l8, 8, u, v, w);
        const b16 = noise(l16, 16, u, v, w);
        // Warp the space the plates live in so their edges wander and chip.
        const wx = u + 0.1 * (noise(l4, 4, u + 0.31, v + 0.17, w + 0.59) - 0.5) + 0.035 * (b8 - 0.5) + 0.012 * (b16 - 0.5);
        const wy = v + 0.1 * (noise(l4, 4, u + 0.73, v + 0.41, w + 0.07) - 0.5) + 0.035 * (noise(l8, 8, u + 0.5, v + 0.23, w + 0.81) - 0.5);
        const wz = w + 0.1 * (b4 - 0.5) + 0.035 * (b16 - 0.5) + 0.012 * (b8 - 0.5);
        let f1 = 1e9;
        let f2 = 1e9;
        let id = 0;
        for (let i = 0; i < NP; i++) {
          let dx = wx - px[i];
          let dy = wy - py[i];
          let dz = wz - pz[i];
          dx -= Math.round(dx);
          dy -= Math.round(dy);
          dz -= Math.round(dz);
          const d = (dx * dx + dy * dy + dz * dz) * pw[i];
          if (d < f1) {
            f2 = f1;
            f1 = d;
            id = pid[i];
          } else if (d < f2) f2 = d;
        }
        const e = Math.sqrt(f2) - Math.sqrt(f1);
        // Fine fractures (2x2x2 neighbourhood: the jitter keeps points away from cell edges).
        const gx = wx * K;
        const gy = wy * K;
        const gz = wz * K;
        const ix = Math.floor(gx - 0.5);
        const iy = Math.floor(gy - 0.5);
        const iz = Math.floor(gz - 0.5);
        let g1 = 1e9;
        let g2 = 1e9;
        for (let c = 0; c < 8; c++) {
          const cx = ix + (c & 1);
          const cy = iy + ((c >> 1) & 1);
          const cz = iz + (c >> 2);
          const q = ((((cx % K) + K) % K) + (((cy % K) + K) % K) * K + (((cz % K) + K) % K) * K * K) * 3;
          const dx = cx + fx3[q] - gx;
          const dy = cy + fx3[q + 1] - gy;
          const dz = cz + fx3[q + 2] - gz;
          const d = dx * dx + dy * dy + dz * dz;
          if (d < g1) {
            g2 = g1;
            g1 = d;
          } else if (d < g2) g2 = d;
        }
        const e2 = (Math.sqrt(g2) - Math.sqrt(g1)) / K;
        const n = 0.5 + (b4 * 0.3 + b8 * 0.4 + b16 * 0.3 - 0.5) * 1.9;
        data[o++] = Math.max(0, Math.min(255, e * 4 * 255));
        data[o++] = id * 255;
        data[o++] = Math.max(0, Math.min(255, n * 255));
        data[o++] = Math.max(0, Math.min(255, e2 * 10 * 255));
      }
    }
  }
  crustCache = data;
  return data;
}

/** A rounded box with an even grid of vertices on its faces (RoundedBoxGeometry puts them
 * all in the corners), so the crust can be displaced into real relief. */
function roundedBox(size: number, radius: number, seg: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(size, size, size, seg, seg, seg);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  const inner = size / 2 - radius;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const cx = Math.max(-inner, Math.min(inner, x));
    const cy = Math.max(-inner, Math.min(inner, y));
    const cz = Math.max(-inner, Math.min(inner, z));
    const dx = x - cx;
    const dy = y - cy;
    const dz = z - cz;
    const l = Math.hypot(dx, dy, dz);
    if (l < 1e-6) continue;
    pos.setXYZ(i, cx + (dx / l) * radius, cy + (dy / l) * radius, cz + (dz / l) * radius);
    nrm.setXYZ(i, dx / l, dy / l, dz / l);
  }
  return g;
}

// Shared by the vertex shader (relief) and the fragment shader (everything else).
const CRUST = /* glsl */ `
uniform highp sampler3D uCrust;
uniform float uSize;
uniform float uHeat;
uniform vec4 uHit[${HEAT_SLOTS}];  // xyz: where it was struck, in the cube's own space; w: seed
uniform vec4 uHitT[${HEAT_SLOTS}]; // x: flash, y: flowing heat, z: red afterglow, w: fracture opening

// Impact heat lives on the material: it turns with the cube.
vec3 hitHeat(vec3 obj) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < ${HEAT_SLOTS}; i++) {
    vec3 d = (obj - uHit[i].xyz) / uSize;
    acc += uHitT[i].xyz * exp(-dot(d, d) * 6.0);
  }
  return acc;
}

struct Crust {
  float e;      // distance to the plate boundary
  float id;     // per plate
  float n;      // noise
  float e2;     // distance to the nearest fine fracture
  float w;      // how wide the molten seam is here (0 = sealed)
  float w2;     // the same for fine fractures
  float pool;   // open melt
  float height; // 0 in a crack .. ~1 on top of a tall plate
};

Crust crustAt(vec3 p, vec3 hh) {
  Crust c;
  // A small wander hides the texel grid and chips the plate edges.
  vec4 W = texture(uCrust, p * 2.7 + vec3(0.19, 0.53, 0.31));
  vec4 T = texture(uCrust, p + 0.5 + (vec3(W.b, W.a, 1.0 - W.b) - 0.5) * 0.035);
  vec4 M = texture(uCrust, p * 0.29 + vec3(0.37, 0.11, 0.73));
  c.e = T.r;
  // The plate id jumps at a boundary; fade it out there so nothing steps along the texels.
  c.id = mix(0.5, T.g, smoothstep(0.04, 0.22, T.r));
  c.n = T.b;
  c.e2 = T.a;
  // Most seams are sealed; stretches of them gape, so the glowing network has dead ends.
  float openS = smoothstep(0.42, 0.6, M.b + (T.b - 0.5) * 0.25);
  c.w = openS * (0.06 + 0.09 * T.b + 0.05 * uHeat) + hh.y * (0.2 + 0.3 * T.b) + hh.z * 0.04;
  // Only some plates are shattered.
  float fineM = smoothstep(0.6, 0.74, c.id * 0.65 + (1.0 - M.b) * 0.5);
  c.w2 = fineM * 0.22 + hh.y * 0.3;
  c.pool = smoothstep(0.0, 0.035, M.b - 0.72 + hh.y * 0.3 - c.e * 0.3 + (T.b - 0.5) * 0.12 + (W.b - 0.5) * 0.08);
  float g1 = smoothstep(0.0, c.w + 0.22, c.e);
  float g2 = smoothstep(0.0, c.w2 * 0.6 + 0.36, c.e2);
  c.height = g1 * (0.55 + 0.9 * (c.id - 0.5)) * mix(1.0, g2, 0.3 + 0.55 * fineM) * (1.0 - 0.8 * c.pool);
  return c;
}
`;

const cubeVertex = /* glsl */ `
uniform vec3 uHalf;
uniform vec3 uPen;
uniform vec3 uCenter;
uniform mat3 uNormalMat;
${CRUST}
varying vec3 vObj;
varying vec3 vNo;
varying vec3 vWorld;
varying vec3 vN;
// Object space to the room, including the bulge and flattening where it is pressed into a wall.
vec3 toWorld(vec3 o) {
  vec3 w = (modelMatrix * vec4(o, 1.0)).xyz;
  vec3 rel = w - uCenter;
  vec3 side = sign(uPen);
  vec3 d = max(uHalf - side * w, 0.0);
  vec3 fall = exp(-d / (uSize * 0.3)) * abs(uPen) / uSize * 1.7;
  w.yz += rel.yz * fall.x;
  w.xz += rel.xz * fall.y;
  w.xy += rel.xy * fall.z;
  return clamp(w, -uHalf + 0.003, uHalf - 0.003);
}
void main() {
  vObj = position;
  vNo = normal;
  // Relief: plates stand at different heights, cracks and pools are recessed.
  Crust c = crustAt(position / uSize, hitHeat(position));
  vec3 displaced = position + normal * (uSize * (0.079 * (c.height - 0.57) - .052*c.pool));
  vWorld = toWorld(displaced);
  // The normal of the deformed surface: push two tangents through the same mapping. For the
  // linear part this is exactly the inverse-transpose; it also follows the bulge and the clamp.
  vec3 t1 = normalize(cross(normal, abs(normal.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 t2 = cross(normal, t1);
  float eps = uSize * 0.012;
  vec3 p0 = toWorld(position);
  vec3 n = cross(toWorld(position + t1 * eps) - p0, toWorld(position + t2 * eps) - p0);
  float nl = length(n);
  vN = nl > eps * eps * 1e-3 ? n / nl : normalize(uNormalMat * normal);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;

const cubeFragment = /* glsl */ `
uniform float uFlow;
uniform float uDetail;
uniform vec3 uLightPos;
${CRUST}
varying vec3 vObj;
varying vec3 vNo;
varying vec3 vWorld;
varying vec3 vN;
${NOISE}

void main() {
  vec3 p = vObj / uSize;
  vec3 hh = hitHeat(vObj);
  Crust c = crustAt(p, hh);
  hh *= 0.55 + 0.9 * c.n; // a ragged edge to the heated region
  float hw = min(uHeat + hh.y, 1.0);

  float core = pow(1.0 - smoothstep(0.0, max(c.w, 1e-4), c.e), 1.5) * smoothstep(0.0, 0.04, c.w);
  float core2 = pow(1.0 - smoothstep(0.0, max(c.w2, 1e-4), c.e2), 2.0) * smoothstep(0.0, 0.08, c.w2);

  // The melt: baked noise scrolled slowly in two directions.
  vec3 fd = vec3(0.13, 0.31, 0.2);
  float m = texture(uCrust, p * 1.3 + 0.5 + fd * uFlow).b;
  if (uDetail > 0.5) m = 0.5 * (m + texture(uCrust, p * 2.3 + 0.2 - fd.zxy * uFlow * 1.3).b);

  // New fractures torn open at each strike: a few jagged half-lines from the struck spot,
  // which narrow and seal unevenly as it cools.
  float frac = 0.0;
  vec3 no = normalize(vNo);
  vec3 pj = p + (vec3(c.n, m, 1.0 - c.n) - 0.5) * 0.05;
  for (int i = 0; i < ${IMPACTS}; i++) {
    float op = uHitT[i].w;
    if (op < 0.02) continue;
    vec3 d = pj - uHit[i].xyz / uSize;
    float r = length(d);
    float s = uHit[i].w;
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      vec3 nk = sin(vec3(s * 1.3 + fk * 2.1, s * 2.7 + fk * 4.3, s * 0.7 + fk * 1.7));
      nk = normalize(nk - no * dot(nk, no) + 1e-4);
      vec3 mk = sin(vec3(s * 3.1 + fk * 1.1, s * 0.9 + fk * 3.7, s * 1.9 + fk * 2.9));
      float len = 0.24 + 0.26 * fract(s * 0.37 + fk * 0.61);
      float taper = clamp(1.0 - r / len, 0.0, 1.0);
      float wf = 0.024 * taper * smoothstep(0.0, 0.35, op - c.n * 0.5);
      float ln = abs(dot(d, nk));
      float line = (1.0 - smoothstep(wf * 0.3, wf + 1e-4, ln)) * step(0.0, dot(d, mk)) * step(1e-4, wf);
      frac = max(frac, line * min(1.0, op * 2.0));
    }
  }

  float mm = smoothstep(0.3, 0.7, m);
  // Open melt is not a flat glow: a cooler skin forms on it and tears into bright veins.
  float skin = smoothstep(0.42, 0.62, m + (c.n - 0.5) * 0.3) * (1.0 - 0.6 * hh.y);

  float open = max(max(core, core2 * 0.85), max(c.pool, frac));
  float temp = max(
    max(core * (0.36 + 0.2 * mm + 0.12 * hw), core2 * (0.27 + 0.12 * mm)),
    max(c.pool * (0.56 + 0.14 * mm + 0.1 * hw - 0.3 * skin), frac * (0.42 + 0.3 * hh.y)));
  temp += open * hh.y * (0.22 - 0.12 * skin);
  temp += (1.0 - open) * hh.z * (0.09 + 0.15 * c.n); // the crust itself, cooling through red
  float under = exp(-c.e / (c.w * 1.2 + 0.03)) * smoothstep(0.0, 0.05, c.w) * (1.0 - c.pool);
  temp += (1.0 - open) * under * 0.07 * (1.0 + hw);
  temp += hh.x * (0.45 + 0.5 * open); // the flash
  vec3 emissive = fire(temp);

  // Crust: rough, pitted, ash-grey on the high plates.
  float grain = vnoise(p * 27.0);
  float grain2 = uDetail > 0.5 ? vnoise(p * 63.0 + 7.0) : 0.5;
  float h = c.height + (grain - 0.5) * 0.2 + (grain2 - 0.5) * 0.1;
  vec3 Ns = normalize(vN);
  vec3 dpx = dFdx(vWorld);
  vec3 dpy = dFdy(vWorld);
  vec3 r1 = cross(dpy, Ns);
  vec3 r2 = cross(Ns, dpx);
  float det = dot(dpx, r1);
  vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  vec3 N = normalize(abs(det) * Ns - 0.034 * uSize * grad);

  vec3 V = normalize(cameraPosition - vWorld);
  vec3 L = normalize(uLightPos - vWorld);
  vec3 H = normalize(L + V);
  float nl = max(dot(N, L), 0.0);
  vec3 rock = mix(vec3(0.045, 0.04, 0.04), vec3(0.15, 0.135, 0.125), clamp(c.id * 0.55 + grain * 0.3 + grain2 * 0.25 - 0.1, 0.0, 1.0));
  rock *= 0.45 + 0.55 * smoothstep(0.1, 0.7, c.height); // soot in the grooves
  // Soft bounce from the white walls keeps unlit crust legible, especially
  // on the underside. The melt stays emissive and the grooves stay darker.
  vec3 lit = rock * (vec3(0.5, 0.52, 0.56) * (0.89 + 0.3 * N.y) + nl * 1.4);
  lit += pow(max(dot(N, H), 0.0), 7.0) * 0.012; // rough: a broad, faint sheen only
  lit += rock * fire(0.5) * under * (3.0 + 4.0 * hw);
  // The exposed melt is smooth and wet: a tight highlight off the undisturbed surface.
  float specM = pow(max(dot(Ns, H), 0.0), 60.0) * 0.55 * smoothstep(0.5, 1.0, open);

  vec3 col = lit * (1.0 - open) + emissive + specM;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const billboardVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Not additive: the room is white, so the halo has to tint it rather than add to it.
const haloFragment = /* glsl */ `
uniform float uI;
uniform float uTime;
uniform float uWob;
uniform vec3 uHalf;
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float ang = atan(p.y, p.x);
  float a = pow(max(1.0 - r, 0.0), 2.3);
  a *= 1.0 + uWob * 0.14 * sin(ang * 5.0 + uTime * 1.3 + r * 7.0) * sin(ang * 3.0 - uTime * 0.9);
  vec3 c = mix(vec3(1.0, 0.3, 0.04), vec3(1.0, 0.7, 0.28), a);
  // Fade out before a wall or the floor so the quad never cuts one with a hard edge.
  vec2 dw = uHalf.xy - abs(vWorld.xy);
  a *= smoothstep(0.0, 0.2, min(dw.x, dw.y));
  a = clamp(a * uI, 0.0, 1.0);
  gl_FragColor = vec4(c * a, a * 0.72);
}
`;

const emberVertex = /* glsl */ `
varying vec3 vC;
varying vec3 vNv;
void main() {
  vC = vec3(1.0);
  #ifdef USE_INSTANCING_COLOR
  vC = instanceColor;
  #endif
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  // Instances have rotation and nonuniform scale, including very flat crust.
  mat3 basis = mat3(instanceMatrix);
  vec3 scale2 = vec3(dot(basis[0], basis[0]), dot(basis[1], basis[1]), dot(basis[2], basis[2]));
  vNv = normalize(normalMatrix * basis * (normal / max(scale2, vec3(1e-12))));
  gl_Position = projectionMatrix * mv;
}
`;

// Hot face-on, dark at the rim: a lump of clinker, not a glossy bead.
const emberFragment = /* glsl */ `
varying vec3 vC;
varying vec3 vNv;
void main() {
  float f = max(normalize(vNv).z, 0.0);
  // Incandescent while hot; once it has cooled it is a lit lump of clinker.
  float hot = clamp(max(vC.r, vC.g) - 0.6, 0.0, 1.0);
  vec3 col = vC * mix(mix(0.3, 1.0, f * f), mix(0.5, 1.15, f), hot);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// A burned footprint: lobed and off-centre (dragged along the slide), carbon-dark in the middle,
// a broken glowing rim that cools, and soot drawn upward on vertical walls.
const scorchFragment = /* glsl */ `
uniform float uHeat;
uniform float uFade;
uniform float uSeed;
uniform float uPow;
uniform vec2 uUp;
uniform vec2 uSlide;
varying vec2 vUv;
${NOISE}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  vec2 q = p - uSlide * 0.12;
  float sl = length(uSlide);
  vec2 sd = sl > 1e-3 ? uSlide / sl : vec2(1.0, 0.0);
  float along = dot(q, sd);
  q = (q - sd * along) + sd * along / (1.0 + sl * 1.3);
  float n1 = vnoise(vec3(q * 2.3, uSeed));
  float n2 = vnoise(vec3(q * 7.0, uSeed + 9.0));
  float n3 = vnoise(vec3(p * 21.0, uSeed + 3.0));
  float r = length(q) / (0.26 + 0.24 * n1 + 0.05 * uPow) + (n2 - 0.5) * 0.4;
  float foot = 1.0 - smoothstep(0.72, 1.0, r);
  float carbon = 1.0 - smoothstep(0.0, 0.85, r);
  float broken = smoothstep(0.4, 0.6, vnoise(vec3(q * 4.5 + 3.0, uSeed * 1.7)));
  float ring = (1.0 - smoothstep(0.0, 0.11, abs(r - 0.86))) * broken;
  // Soot rises: a ragged streak above the footprint on a vertical wall.
  float up = dot(q, uUp);
  float across = dot(q, vec2(-uUp.y, uUp.x));
  float sn = vnoise(vec3(across * 9.0, up * 1.4, uSeed));
  float streak = step(0.5, dot(uUp, uUp)) * smoothstep(0.0, 0.3, up)
    * (1.0 - smoothstep(0.4, 0.95, up + (sn - 0.5) * 0.5))
    * (1.0 - smoothstep(0.1, 0.4, abs(across) + (n1 - 0.5) * 0.25)) * (0.3 + 0.7 * sn);
  float soot = max(foot * (0.55 + 0.6 * carbon), streak * 0.42) * (0.8 + 0.2 * n3);
  float hotA = clamp(uHeat * ring * 1.3 + pow(uHeat, 5.0) * foot * carbon * 0.8, 0.0, 1.0);
  vec3 col = mix(vec3(0.03, 0.022, 0.018), fire(0.16 + 0.5 * uHeat * (0.5 + 0.5 * n2)), hotA);
  float edge = 1.0 - smoothstep(0.85, 1.0, max(abs(p.x), abs(p.y)));
  float a = max(min(soot * (0.62 + 0.4 * uPow), 0.94), hotA * 0.95) * uFade * edge;
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const EMBER_STOPS: [number, number, number, number][] = [
  [0.05, 0.05, 0.043, 0.04], // black crust
  [0.18, 0.5, 0.05, 0.0],
  [0.45, 1.0, 0.45, 0.05],
  [0.85, 1.0, 0.92, 0.5],
];
/** Ember colour for a temperature: straw yellow, orange, dull red, then charcoal. */
function emberColor(t: number, out: THREE.Color): THREE.Color {
  const S = EMBER_STOPS;
  if (t <= S[0][0]) return out.setRGB(S[0][1], S[0][2], S[0][3]);
  for (let i = 1; i < S.length; i++) {
    if (t <= S[i][0]) {
      const k = (t - S[i - 1][0]) / (S[i][0] - S[i - 1][0]);
      return out.setRGB(
        S[i - 1][1] + (S[i][1] - S[i - 1][1]) * k,
        S[i - 1][2] + (S[i][2] - S[i - 1][2]) * k,
        S[i - 1][3] + (S[i][3] - S[i - 1][3]) * k,
      );
    }
  }
  const L = S[S.length - 1];
  return out.setRGB(L[1], L[2], L[3]);
}

const SURFACE_INDEX: Record<SurfaceId, number> = { 'x+': 0, 'x-': 1, 'y+': 2, 'y-': 3, 'z+': 4, 'z-': 5 };

export default {
  id: 'lava',
  label: 'Lava',
  order: 3,
  create({ scene, size, radius, half, feel, reducedMotion, quality, shake }) {
    // A heavy mass with a yielding shell: hard to start, thuds, gives a little, barely wobbles.
    feel.mass = 1.6;
    feel.grabResponse = 0.75;
    feel.restitution = 0.15;
    feel.jellyFreq = 8;
    feel.jellyDamp = 0.55;
    feel.squash = 1.1;
    feel.stretch = 0.03;
    feel.maxStrain = 0.4;
    feel.sink = 0.05; // driven by speed in fixedUpdate: a fast hit yields, then oozes back out
    feel.posDamp = 0.5;
    feel.rotDamp = 0.55;
    feel.wallFriction = 0.9;

    const color = new THREE.Color(0.13, 0.05, 0.025);
    const glow = new THREE.Vector3();

    // ---- the cube ----
    const crust = new THREE.Data3DTexture(bakeCrust(), CRUST_N, CRUST_N, CRUST_N);
    crust.format = THREE.RGBAFormat;
    crust.type = THREE.UnsignedByteType;
    crust.minFilter = crust.magFilter = THREE.LinearFilter;
    crust.wrapS = crust.wrapT = crust.wrapR = THREE.RepeatWrapping;
    crust.unpackAlignment = 1;
    crust.needsUpdate = true;

    const hitUniform: THREE.Vector4[] = [];
    const hitTime: THREE.Vector4[] = [];
    for (let i = 0; i < HEAT_SLOTS; i++) {
      hitUniform.push(new THREE.Vector4());
      hitTime.push(new THREE.Vector4());
    }
    const hitAge = new Float32Array(IMPACTS).fill(1e3);
    const hitPower = new Float32Array(IMPACTS);
    // Two standing contacts (a face pressed against a wall stays hot).
    const pressSurface: (SurfaceId | null)[] = [null, null];
    const pressLevel = [0, 0];

    const geometry = roundedBox(size, radius, [36, 48, 60][quality]);
    const normalMat = new THREE.Matrix3();
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uCrust: { value: crust },
        uSize: { value: size },
        uFlow: { value: 0 },
        uHeat: { value: 0 },
        uDetail: { value: quality > 0 ? 1 : 0 },
        uCenter: { value: new THREE.Vector3() },
        uLightPos: { value: new THREE.Vector3(0, 1, 0) },
        uHalf: { value: new THREE.Vector3(1, 1, 1) },
        uPen: { value: new THREE.Vector3() },
        uNormalMat: { value: normalMat },
        uHit: { value: hitUniform },
        uHitT: { value: hitTime },
      },
      vertexShader: cubeVertex,
      fragmentShader: cubeFragment,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;

    // ---- halo: a soft warm bloom behind the cube ----
    const plane = new THREE.PlaneGeometry(1, 1);
    const haloMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uI: { value: 0.3 },
        uTime: { value: 0 },
        uWob: { value: reducedMotion ? 0 : 1 },
        uHalf: { value: new THREE.Vector3(1, 1, 1) },
      },
      vertexShader: billboardVertex,
      fragmentShader: haloFragment,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      toneMapped: false,
    });
    const halo = new THREE.Mesh(plane, haloMaterial);
    halo.frustumCulled = false;
    halo.renderOrder = 2;
    scene.add(halo);

    // ---- burned footprints ----
    interface Scorch {
      mesh: THREE.Mesh;
      mat: THREE.ShaderMaterial;
      age: number;
      life: number;
      axis: 0 | 1 | 2;
      side: number;
      lift: number;
    }
    const scorches: Scorch[] = [];
    for (let i = 0; i < MAX_SCORCH; i++) {
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uHeat: { value: 0 },
          uFade: { value: 0 },
          uSeed: { value: i * 1.7 },
          uPow: { value: 1 },
          uUp: { value: new THREE.Vector2() },
          uSlide: { value: new THREE.Vector2() },
        },
        vertexShader: billboardVertex,
        fragmentShader: scorchFragment,
        transparent: true,
        depthWrite: false,
      });
      const m = new THREE.Mesh(plane, mat);
      m.visible = false;
      m.renderOrder = 1;
      scene.add(m);
      scorches.push({ mesh: m, mat, age: 0, life: 0, axis: 0, side: 1, lift: 0.004 + i * 0.0005 });
    }
    let nextScorch = 0;

    // ---- ejecta: quick sparks and heavier molten blobs ----
    const POOL = MAX_EMBERS[quality];
    const emberGeometry = new THREE.IcosahedronGeometry(1, 1);
    const emberMaterial = new THREE.ShaderMaterial({ vertexShader: emberVertex, fragmentShader: emberFragment });
    const embers = new THREE.InstancedMesh(emberGeometry, emberMaterial, POOL);
    embers.frustumCulled = false;
    embers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const ePos = new Float32Array(POOL * 3);
    const eVel = new Float32Array(POOL * 3);
    const eNrm = new Float32Array(POOL * 3); // the surface a blob landed on
    const eAge = new Float32Array(POOL);
    const eLife = new Float32Array(POOL); // 0 = dead
    const eSize = new Float32Array(POOL);
    const eSeed = new Float32Array(POOL);
    const eRest = new Float32Array(POOL); // seconds since it landed
    const eSpark = new Uint8Array(POOL); // 1 = spark, 0 = molten blob
    const eLanded = new Uint8Array(POOL);
    const tmpColor = new THREE.Color(0, 0, 0);
    for (let i = 0; i < POOL; i++) embers.setColorAt(i, tmpColor);
    embers.count = 0; // only live instances are ever submitted
    scene.add(embers);
    let nextEmber = 0;
    let liveEmbers = 0;

    const tA = new THREE.Vector3();
    const tB = new THREE.Vector3();
    const tV = new THREE.Vector3();
    const tS = new THREE.Vector3();
    const tQ = new THREE.Quaternion();
    const tQ2 = new THREE.Quaternion();
    const tM = new THREE.Matrix4();
    const Z = new THREE.Vector3(0, 0, 1);

    let heat = 0;
    let churn = 0; // the melt keeps moving for a while after the cube has stopped
    let flash = 0; // overall impact heat, for the room light
    let flow = 0;
    let nextHit = 0;
    let sinkEnv = 0;
    const wallCool = new Float32Array(6);

    function allocEmber(): number {
      for (let n = 0; n < POOL; n++) {
        const i = (nextEmber + n) % POOL;
        if (eLife[i] === 0) {
          nextEmber = (i + 1) % POOL;
          return i;
        }
      }
      // Full: take a spark or the oldest-looking slot in the ring.
      const i = nextEmber;
      nextEmber = (nextEmber + 1) % POOL;
      return i;
    }

    function spawnEjecta(hit: Hit, q: Quality, calm: boolean): void {
      const speed = hit.speed;
      if (speed < 0.5) return;
      const p = Math.min(1, speed / 4);
      const qs = q === 0 ? 0.6 : q === 1 ? 0.85 : 1;
      const sparks = Math.round((speed < 1 ? 4 : 8 + 12 * p) * qs * (calm ? 0.5 : 1));
      const blobs = speed < 1 ? 0 : Math.round((3 + 5 * p) * qs);
      const n = hit.normal;
      const k = 0.6 + speed / 5;
      tA.set(n.y, n.z, n.x);
      tB.crossVectors(n, tA);
      for (let c = 0; c < sparks + blobs; c++) {
        const i = allocEmber();
        const j = i * 3;
        const spark = c < sparks;
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(Math.random()) * size * (spark ? 0.4 : 0.3);
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const out = spark ? 1.5 + Math.random() * 3 : (0.5 + Math.random() * 1.4) * k;
        const side = spark ? 2.5 + Math.random() * 4.5 : (0.5 + Math.random() * 1.7) * k;
        for (let a = 0; a < 3; a++) {
          const nn = n.getComponent(a);
          const dir = tA.getComponent(a) * ca + tB.getComponent(a) * sa;
          ePos[j + a] = hit.point.getComponent(a) + nn * 0.03 + dir * rad;
          eVel[j + a] = nn * out + dir * side + hit.tangent.getComponent(a) * 0.4;
          eNrm[j + a] = 0;
        }
        eVel[j + 1] += (spark ? 0.6 : 0.9) * k;
        eAge[i] = 0;
        eRest[i] = 0;
        eLanded[i] = 0;
        eSeed[i] = Math.random();
        eSpark[i] = spark ? 1 : 0;
        if (spark) {
          eLife[i] = 0.1 + Math.random() * 0.25;
          eSize[i] = size * (0.005 + Math.random() * 0.004);
        } else {
          const r = Math.random();
          eLife[i] = 9 + Math.random() * 5;
          eSize[i] = size * (0.016 + r * r * 0.025);
        }
      }
      liveEmbers = 1;
    }

    function spawnScorch(hit: Hit): void {
      if (hit.speed < 0.8) return;
      const s = scorches[nextScorch];
      nextScorch = (nextScorch + 1) % MAX_SCORCH;
      const n = hit.normal;
      s.age = 0;
      s.life = 7 + 0.6 * hit.speed;
      s.axis = Math.abs(n.x) > 0.5 ? 0 : Math.abs(n.y) > 0.5 ? 1 : 2;
      s.side = -n.getComponent(s.axis);
      const d = size * 1.9;
      s.mesh.scale.set(d, d, 1);
      s.mesh.position.copy(hit.point).addScaledVector(n, s.lift);
      s.mesh.quaternion.setFromUnitVectors(Z, n);
      // World up and the slide direction, in the quad's own plane.
      tQ.copy(s.mesh.quaternion).invert();
      const up = s.mat.uniforms.uUp.value as THREE.Vector2;
      if (Math.abs(n.y) > 0.5) up.set(0, 0);
      else {
        tV.set(0, 1, 0).applyQuaternion(tQ);
        up.set(tV.x, tV.y).normalize();
      }
      tV.copy(hit.tangent).applyQuaternion(tQ);
      const slide = s.mat.uniforms.uSlide.value as THREE.Vector2;
      slide.set(tV.x, tV.y).multiplyScalar(1 / 4);
      if (slide.length() > 0.6) slide.setLength(0.6);
      s.mat.uniforms.uSeed.value = Math.random() * 40;
      s.mat.uniforms.uPow.value = Math.min(1, hit.speed / 3.5);
      s.mesh.visible = true;
    }

    function landBlob(i: number, nx: number, ny: number, nz: number): void {
      const j = i * 3;
      eLanded[i] = 1;
      eRest[i] = 0;
      eNrm[j] = nx;
      eNrm[j + 1] = ny;
      eNrm[j + 2] = nz;
      eVel[j] = eVel[j + 1] = eVel[j + 2] = 0;
    }

    function updateEmbers(dt: number): void {
      if (liveEmbers === 0) return;
      let w = 0;
      for (let i = 0; i < POOL; i++) {
        if (eLife[i] === 0) continue;
        eAge[i] += dt;
        if (eAge[i] >= eLife[i]) {
          eLife[i] = 0;
          continue;
        }
        const j = i * 3;
        const r = eSize[i];
        const spark = eSpark[i] === 1;
        const u = eAge[i] / eLife[i];
        if (eLanded[i] === 1) {
          eRest[i] += dt;
          // On a wall it sags a little while it is still soft.
          if (eNrm[j + 1] === 0) ePos[j + 1] = Math.max(-half.y + r, ePos[j + 1] - dt * 0.09 * Math.exp(-eRest[i] * 2.2));
        } else {
          const drag = Math.exp(-(spark ? 3 : 0.6) * dt);
          eVel[j] *= drag;
          eVel[j + 1] = eVel[j + 1] * drag - (spark ? 2 : GRAVITY) * dt;
          eVel[j + 2] *= drag;
          ePos[j] += eVel[j] * dt;
          ePos[j + 1] += eVel[j + 1] * dt;
          ePos[j + 2] += eVel[j + 2] * dt;
          const lx = half.x - r * 0.3;
          const ly = half.y - r * 0.3;
          const lz = half.z - r * 0.3;
          if (spark) {
            // A spark that reaches a surface (or the glass at the front) is simply spent.
            if (Math.abs(ePos[j]) > lx || Math.abs(ePos[j + 1]) > ly || Math.abs(ePos[j + 2]) > lz) {
              eLife[i] = 0;
              continue;
            }
          } else if (ePos[j + 1] < -ly) {
            ePos[j + 1] = -ly;
            landBlob(i, 0, 1, 0);
          } else if (Math.abs(ePos[j]) > lx) {
            ePos[j] = Math.sign(ePos[j]) * lx;
            landBlob(i, -Math.sign(ePos[j]), 0, 0);
          } else if (ePos[j + 2] < -lz) {
            ePos[j + 2] = -lz;
            landBlob(i, 0, 0, 1);
          } else {
            // Contained at the open front, and nothing sticks to the ceiling.
            if (ePos[j + 2] > half.z - r) {
              ePos[j + 2] = half.z - r;
              eVel[j + 2] *= -0.3;
            }
            if (ePos[j + 1] > half.y - r) {
              ePos[j + 1] = half.y - r;
              eVel[j + 1] *= -0.2;
            }
          }
        }
        tA.set(ePos[j], ePos[j + 1], ePos[j + 2]);
        if (spark) {
          // White-yellow, gone in a blink; drawn as a streak along its path.
          tmpColor.setRGB(1, 0.92 - 0.45 * u, 0.6 - 0.55 * u).multiplyScalar(3.2 * (1 - u * u));
          tV.set(eVel[j], eVel[j + 1], eVel[j + 2]);
          const sp = tV.length();
          if (sp > 1e-3) tQ.setFromUnitVectors(Z, tV.multiplyScalar(1 / sp));
          else tQ.identity();
          tS.set(r, r, r * (1 + Math.min(sp * 2.2, 14)));
        } else {
          const fade = Math.min(1, (1 - u) / 0.1);
          const seed = eSeed[i];
          const ax = 0.75 + 0.6 * ((seed * 7.3) % 1);
          const ay = 0.75 + 0.6 * ((seed * 13.7) % 1);
          let temp: number;
          if (eLanded[i] === 1) {
            // Flattens where it lands, cools and crusts over: an irregular black scab.
            const k = Math.min(1, eRest[i] / 0.09);
            temp = 0.8 * Math.exp(-(eAge[i] - eRest[i]) * 0.5 - eRest[i] * 0.95);
            tV.set(eNrm[j], eNrm[j + 1], eNrm[j + 2]);
            tQ.setFromUnitVectors(Z, tV);
            const wall = eNrm[j + 1] === 0;
            if (!wall) tQ.multiply(tQ2.setFromAxisAngle(Z, seed * 6.283));
            const lat = r * (1 + 0.7 * k) * fade;
            tS.set(lat * ax, lat * ay * (wall ? 1 + 0.35 * k : 1), r * (1 - 0.74 * k) * fade);
          } else {
            // In flight it wobbles and stretches along its path.
            temp = 0.8 * Math.exp(-eAge[i] * 0.5);
            tV.set(eVel[j], eVel[j + 1], eVel[j + 2]);
            const sp = tV.length();
            if (sp > 1e-3) tQ.setFromUnitVectors(Z, tV.multiplyScalar(1 / sp));
            else tQ.identity();
            const wob = Math.sin(eAge[i] * 34 + seed * 40) * 0.24 * Math.exp(-eAge[i] * 2.5);
            tS.set(r * ax * (1 - wob), r * ay * (1 + wob * 0.5), r * (1 + wob + Math.min(0.22 * sp, 1.1)));
          }
          emberColor(temp, tmpColor).multiplyScalar(1 + 1.1 * temp);
        }
        embers.setColorAt(w, tmpColor);
        embers.setMatrixAt(w, tM.compose(tA, tQ, tS));
        w++;
      }
      liveEmbers = w;
      embers.count = w;
      embers.instanceMatrix.needsUpdate = true;
      if (embers.instanceColor) embers.instanceColor.needsUpdate = true;
    }

    const u = material.uniforms;
    return {
      object: mesh,
      shadowRound: 0.25, // fixed: its sink changes with speed, and the shadow should not change shape with it
      color,
      glow,
      shadow: 0.5,
      fixedUpdate({ dt, body }) {
        // How far the shell yields into a wall follows its speed and eases back as it slows.
        sinkEnv = Math.max(Math.min(1, body.vel.length() / 3.5), sinkEnv * Math.exp(-dt * 3));
        feel.sink = 0.05 + 0.17 * sinkEnv;
      },
      update({ dt, time, body, reducedMotion: calm, quality: q }) {
        // ---- heat from motion: quick to rise, slow to cool ----
        const motion = Math.min(1, body.vel.length() / 5 + body.spin.length() / 11);
        heat += (motion - heat) * (1 - Math.exp(-dt * (motion > heat ? 7 : 1.3)));
        churn += (motion - churn) * (1 - Math.exp(-dt * (motion > churn ? 3 : 0.35)));
        for (let i = 0; i < 6; i++) wallCool[i] = Math.max(0, wallCool[i] - dt);

        // ---- strikes: remembered where they landed on the cube itself ----
        for (const hit of body.hits) {
          const wall = SURFACE_INDEX[hit.surface];
          if (wallCool[wall] > 0 || hit.speed < 0.3) continue;
          wallCool[wall] = 0.25;
          const power = Math.min(1.1, Math.max(0.12, hit.speed / 4));
          const slot = nextHit;
          nextHit = (nextHit + 1) % IMPACTS;
          hitUniform[slot].set(hit.localPoint.x, hit.localPoint.y, hit.localPoint.z, Math.random() * 50);
          hitAge[slot] = 0;
          hitPower[slot] = power;
          flash = Math.max(flash, power);
          spawnEjecta(hit, q, calm);
          spawnScorch(hit);
          if (power > 0.45) shake(Math.min(1, (power - 0.3) * 0.8));
        }
        for (let i = 0; i < IMPACTS; i++) {
          hitAge[i] += dt;
          const a = hitAge[i];
          const pw = hitPower[i];
          hitTime[i].set(
            pw * (a < 0.05 ? 1 : Math.exp(-(a - 0.05) / 0.02)), // white-yellow flash, ~60 ms
            pw * Math.exp(-a / 0.5), // flowing, open: ~1.5 s
            pw * Math.exp(-a / 1.6), // red, darkening: ~5 s
            pw * Math.min(1, a / 0.03) * Math.exp(-a / 2.4), // the new fracture, sealing
          );
        }
        flash *= Math.exp(-dt * 4.5);

        // ---- a face held against a wall stays hot ----
        let pressMax = 0;
        for (const c of body.contactList) {
          if (c.front || !c.touching) continue;
          if (pressSurface[0] === c.surface || pressSurface[1] === c.surface) continue;
          if (pressSurface[0] !== null && pressSurface[1] !== null) continue;
          const free = pressSurface[0] !== null ? 1 : pressSurface[1] !== null ? 0 :
            pressLevel[0] <= pressLevel[1] ? 0 : 1;
          pressSurface[free] = c.surface;
          // Never smear residual heat across the cube when a slot changes walls.
          pressLevel[free] = 0;
          hitUniform[IMPACTS + free].set(c.localPoint.x, c.localPoint.y, c.localPoint.z, 0);
        }
        for (let s = 0; s < 2; s++) {
          const id = pressSurface[s];
          const hu = hitUniform[IMPACTS + s];
          if (id !== null && body.contacts[id].touching) {
            const lp = body.contacts[id].localPoint;
            const k = 1 - Math.exp(-dt * 6);
            hu.x += (lp.x - hu.x) * k;
            hu.y += (lp.y - hu.y) * k;
            hu.z += (lp.z - hu.z) * k;
            pressLevel[s] += (1 - pressLevel[s]) * (1 - Math.exp(-dt * 2.2));
          } else {
            pressSurface[s] = null;
            pressLevel[s] *= Math.exp(-dt * 0.6); // left on the material as it pulls away
          }
          // Sustained pressure pries the plates apart after the first flash.
          const pressure = pressLevel[s];
          hitTime[IMPACTS + s].set(0, pressure * (0.42 + 0.38 * pressure), 0.8 * pressure, 0);
          pressMax = Math.max(pressMax, pressLevel[s]);
        }

        const ambient = calm ? 0.3 : 1;
        flow += dt * (0.05 * ambient + 0.22 * churn + 0.3 * flash);
        u.uFlow.value = flow;
        u.uHeat.value = heat * 0.6;
        u.uDetail.value = q > 0 ? 1 : 0;
        (u.uCenter.value as THREE.Vector3).copy(body.pos);
        (u.uLightPos.value as THREE.Vector3).set(0, half.y, 0);
        (u.uHalf.value as THREE.Vector3).copy(half);
        normalMat.getNormalMatrix(mesh.matrix);
        // How far the body pokes through each wall, straight from the body.
        const lim = size * 0.3;
        const bp = body.penetration;
        (u.uPen.value as THREE.Vector3).set(
          Math.max(-lim, Math.min(lim, bp.x)),
          Math.max(-lim, Math.min(lim, bp.y)),
          Math.max(-lim, Math.min(lim, bp.z)),
        );
        (haloMaterial.uniforms.uHalf.value as THREE.Vector3).copy(half);
        haloMaterial.uniforms.uWob.value = calm ? 0 : 1;

        // The room light is local now: a low simmer at rest, a real kick on impact.
        const pulse = calm ? 1 : 1 + 0.07 * Math.sin(time * 1.7) + 0.04 * Math.sin(time * 4.1 + 1.3);
        const level = (0.3 + 0.3 * heat + 2.2 * flash + 0.45 * pressMax) * pulse;
        glow.set(2.2 * level, 0.7 * level, 0.15 * level);

        halo.position.copy(body.pos);
        halo.position.z = Math.max(halo.position.z, -half.z + 0.02);
        const hs = size * (2.0 + 0.7 * flash + 0.2 * heat);
        halo.scale.set(hs, hs, 1);
        haloMaterial.uniforms.uI.value = (0.26 + 0.25 * heat + 0.8 * flash + 0.2 * pressMax) * pulse;
        haloMaterial.uniforms.uTime.value = time;

        for (const s of scorches) {
          if (!s.mesh.visible) continue;
          s.age += dt;
          if (s.age >= s.life) {
            s.mesh.visible = false;
            continue;
          }
          s.mat.uniforms.uHeat.value = Math.exp(-s.age * 0.8);
          const left = 1 - s.age / s.life;
          s.mat.uniforms.uFade.value = Math.min(1, left * 3) * Math.min(1, s.age * 30);
        }

        updateEmbers(dt);
      },
      resize(room) {
        // Footprints follow their wall; one that no longer fits on it is dropped.
        for (const s of scorches) {
          if (!s.mesh.visible) continue;
          const p = s.mesh.position;
          p.setComponent(s.axis, s.side * (room.getComponent(s.axis) - s.lift));
          for (let a = 0; a < 3; a++) {
            if (a !== s.axis && Math.abs(p.getComponent(a)) > room.getComponent(a) - size * 0.2) s.mesh.visible = false;
          }
        }
        // Landed blobs go back onto their surface; anything in flight stays inside the room.
        for (let i = 0; i < POOL; i++) {
          if (eLife[i] === 0) continue;
          const j = i * 3;
          const r = eSize[i] * 0.3;
          for (let a = 0; a < 3; a++) {
            const lim = room.getComponent(a) - r;
            const n = eNrm[j + a];
            if (eLanded[i] === 1 && n !== 0) ePos[j + a] = -n * lim;
            else ePos[j + a] = Math.max(-lim, Math.min(lim, ePos[j + a]));
          }
        }
        liveEmbers = Math.max(liveEmbers, 1);
      },
      dispose() {
        scene.remove(halo, embers);
        for (const s of scorches) {
          scene.remove(s.mesh);
          s.mat.dispose();
        }
        geometry.dispose();
        material.dispose();
        crust.dispose();
        plane.dispose();
        haloMaterial.dispose();
        emberGeometry.dispose();
        emberMaterial.dispose();
        embers.dispose();
      },
    };
  },
} satisfies SkinDef;
