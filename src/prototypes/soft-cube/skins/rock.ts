/**
 * Rock: a hand-chiselled boulder-cube. It does not squash; it thuds, and every hard
 * hit knocks real chips off it that tumble, roll and come to rest on the floor, with
 * a puff of dust and a crack left on the wall.
 */
import * as THREE from 'three';
import type { SkinDef, SkinFrame } from './types';

const VARIANTS = 3;
const PER_VARIANT = 32;
const MAX_CHUNKS = VARIANTS * PER_VARIANT;
const MAX_DUST = 48;
const FLOOR_DECALS = 3;
const MAX_DECALS = 8;
const SCARS = 6;
const PLANES = 36;
const GRAVITY = 11;
const SURFACE_GAP = 0.004;

// Chunk states.
const DEAD = 0;
const FLYING = 1;
const RESTING = 2;
const FADING = 3;
const FADE_TIME = 0.7;

function makeRnd(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function hash3(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  fz = fz * fz * (3 - 2 * fz);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(
    l(l(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), fx), l(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), fx), fy),
    l(
      l(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), fx),
      l(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), fx),
      fy,
    ),
    fz,
  );
}

/**
 * A box hewn into a boulder. Every chisel plane is one flat facet: a vertex takes the
 * normal of the plane that last cut it, so the shading never shows the triangles.
 * The result stays inside the rounded box the physics collides with.
 */
function rockGeometry(size: number, radius: number): { geo: THREE.BufferGeometry; planes: THREE.Vector4[] } {
  const N = 10;
  const h = size / 2;
  const inner = Math.max(0, h - radius);
  const cell = size / N;
  const rnd = makeRnd(41);
  const box = new THREE.BoxGeometry(size, size, size, N, N, N);
  const pos = box.attributes.position as THREE.BufferAttribute;
  const nrm = box.attributes.normal as THREE.BufferAttribute;
  const cav = new Float32Array(pos.count);
  const edge = new Float32Array(pos.count);
  const cutBy = new Int16Array(pos.count);

  // Chisel planes: everything outside one is pushed back onto it. Later planes win.
  const planes: number[] = [];
  const addPlane = (nx: number, ny: number, nz: number, px: number, py: number, pz: number, depth: number) => {
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    planes.push(nx, ny, nz, nx * px + ny * py + nz * pz - depth);
  };
  const j = (a: number) => (rnd() - 0.5) * 2 * a;
  // Faces: one gently slanted plane each, so no face is dead square.
  for (let axis = 0; axis < 3; axis++) {
    for (let s = -1; s <= 1; s += 2) {
      const n = [j(0.09), j(0.09), j(0.09)];
      n[axis] = s;
      const p = [j(h * 0.5), j(h * 0.5), j(h * 0.5)];
      p[axis] = s * h;
      addPlane(n[0], n[1], n[2], p[0], p[1], p[2], 0);
    }
  }
  // Edges.
  for (let axis = 0; axis < 3; axis++) {
    for (let sa = -1; sa <= 1; sa += 2) {
      for (let sb = -1; sb <= 1; sb += 2) {
        const n = [0, 0, 0];
        const p = [0, 0, 0];
        const a = (axis + 1) % 3, b = (axis + 2) % 3;
        n[a] = sa * (0.75 + rnd() * 0.5);
        n[b] = sb * (0.75 + rnd() * 0.5);
        n[axis] = j(0.2);
        p[a] = sa * h;
        p[b] = sb * h;
        p[axis] = j(h * 0.4);
        addPlane(n[0], n[1], n[2], p[0], p[1], p[2], size * (0.07 + rnd() * 0.05));
      }
    }
  }
  // Corners.
  for (let i = 0; i < 8; i++) {
    const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, sz = i & 4 ? 1 : -1;
    addPlane(sx + j(0.35), sy + j(0.35), sz + j(0.35), sx * h, sy * h, sz * h, size * (0.13 + rnd() * 0.1));
  }
  // Fractures: four big breaks across corners and edges, measured from the corner they take off.
  const fractures = [
    [1, 0.5, 0.75],
    [-1, 0.85, 0.18],
    [-0.55, -1, 0.9],
    [0.9, -0.45, -0.8],
  ];
  for (const f of fractures) {
    addPlane(
      f[0] + j(0.08), f[1] + j(0.08), f[2] + j(0.08),
      Math.sign(f[0]) * h, Math.sign(f[1]) * h, Math.sign(f[2]) * h,
      size * (0.15 + rnd() * 0.1),
    );
  }
  // Gouges: a few shallow dents that read as old damage.
  const gouges: number[] = [];
  for (let i = 0; i < 4; i++) {
    const axis = Math.floor(rnd() * 3);
    const p = [j(h * 0.7), j(h * 0.7), j(h * 0.7)];
    p[axis] = (rnd() < 0.5 ? -1 : 1) * h;
    gouges.push(p[0], p[1], p[2], size * (0.16 + rnd() * 0.14), size * (0.02 + rnd() * 0.02));
  }

  const v = [0, 0, 0];
  const nv = [0, 0, 0];
  for (let i = 0; i < pos.count; i++) {
    v[0] = pos.getX(i); v[1] = pos.getY(i); v[2] = pos.getZ(i);
    nv[0] = nrm.getX(i); nv[1] = nrm.getY(i); nv[2] = nrm.getZ(i);
    cutBy[i] = -1 - (Math.abs(nv[0]) > 0.5 ? 0 : Math.abs(nv[1]) > 0.5 ? 2 : 4) - (nv[0] + nv[1] + nv[2] > 0 ? 1 : 0);
    const kx = Math.round(v[0] / cell * 2), ky = Math.round(v[1] / cell * 2), kz = Math.round(v[2] / cell * 2);
    // Break the grid a little: slide vertices around within their face.
    for (let a = 0; a < 3; a++) {
      if (Math.abs(v[a]) < h - 1e-5) v[a] += (hash3(kx + a * 13.1, ky - a * 7.3, kz + a * 3.7) - 0.5) * cell * 0.2;
    }
    for (let p = 0; p < planes.length; p += 4) {
      const d = v[0] * planes[p] + v[1] * planes[p + 1] + v[2] * planes[p + 2] - planes[p + 3];
      if (d > 1e-6) {
        v[0] -= planes[p] * d; v[1] -= planes[p + 1] * d; v[2] -= planes[p + 2] * d;
        nv[0] = planes[p]; nv[1] = planes[p + 1]; nv[2] = planes[p + 2];
        cutBy[i] = p / 4;
      }
    }
    let c = 0;
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    for (let g = 0; g < gouges.length; g += 5) {
      const d = Math.hypot(v[0] - gouges[g], v[1] - gouges[g + 1], v[2] - gouges[g + 2]);
      const t = 1 - d / gouges[g + 3];
      if (t > 0) {
        const push = t * t * gouges[g + 4];
        v[0] -= (v[0] / len) * push; v[1] -= (v[1] / len) * push; v[2] -= (v[2] / len) * push;
        c += t * t * 0.8;
      }
    }
    const f = 2.2 / size;
    const n = noise3(v[0] * f + 5.3, v[1] * f + 1.7, v[2] * f + 9.1);
    const push = size * 0.012 * n;
    v[0] -= (v[0] / len) * push; v[1] -= (v[1] / len) * push; v[2] -= (v[2] / len) * push;
    c += n * 0.3;
    // Stay inside the cube, and inside the rounded box the physics collides with.
    for (let a = 0; a < 3; a++) v[a] = Math.max(-h, Math.min(h, v[a]));
    const ox = Math.max(0, Math.abs(v[0]) - inner), oy = Math.max(0, Math.abs(v[1]) - inner), oz = Math.max(0, Math.abs(v[2]) - inner);
    const over = Math.hypot(ox, oy, oz);
    if (over > radius) {
      const k = radius / over;
      if (ox > 0) v[0] = Math.sign(v[0]) * (inner + ox * k);
      if (oy > 0) v[1] = Math.sign(v[1]) * (inner + oy * k);
      if (oz > 0) v[2] = Math.sign(v[2]) * (inner + oz * k);
    }
    pos.setXYZ(i, v[0], v[1], v[2]);
    nrm.setXYZ(i, nv[0], nv[1], nv[2]);
    cav[i] = Math.min(1, c);
  }
  // Mark the vertices that sit on a break between two facets, for edge wear.
  const index = box.index!;
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    if (cutBy[a] !== cutBy[b] || cutBy[b] !== cutBy[c]) edge[a] = edge[b] = edge[c] = 1;
  }
  const seam = new Map<string, number>();
  const keyOf = (i: number) => `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = keyOf(i);
    seam.set(k, Math.max(seam.get(k) ?? 0, edge[i]));
  }
  for (let i = 0; i < pos.count; i++) edge[i] = seam.get(keyOf(i)) ?? 0;
  box.setAttribute('aCav', new THREE.BufferAttribute(cav, 1));
  box.setAttribute('aEdge', new THREE.BufferAttribute(edge, 1));
  const geo = box.toNonIndexed();
  box.dispose();
  geo.deleteAttribute('uv');
  // The shader finds each fragment's facet from these, so the breaks are straight and crisp
  // whatever the triangles do. The cube's own faces count too.
  const out: THREE.Vector4[] = [];
  for (let p = 0; p < planes.length; p += 4) out.push(new THREE.Vector4(planes[p], planes[p + 1], planes[p + 2], planes[p + 3]));
  for (let a = 0; a < 3; a++) {
    for (let sg = -1; sg <= 1; sg += 2) out.push(new THREE.Vector4(a === 0 ? sg : 0, a === 1 ? sg : 0, a === 2 ? sg : 0, h));
  }
  if (out.length !== PLANES) throw new Error('rock: plane count');
  return { geo, planes: out };
}

/** A small faceted shard. */
function shardGeometry(seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const rnd = makeRnd(seed);
  const sx = 0.75 + rnd() * 0.45, sy = 0.5 + rnd() * 0.3, sz = 0.7 + rnd() * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    // Keyed on the position, so the duplicated corner vertices move together.
    const k = 0.62 + 0.55 * hash3(Math.round(x * 50) + seed, Math.round(y * 50), Math.round(z * 50));
    pos.setXYZ(i, x * k * sx, y * k * sy, z * k * sz);
  }
  geo.deleteAttribute('uv');
  geo.computeVertexNormals();
  return geo;
}

/** A pale chip with thin cracks running out of it, drawn once and reused for every mark. */
function crackTexture(): THREE.CanvasTexture {
  const n = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const g = canvas.getContext('2d')!;
  const rnd = makeRnd(1234);
  const c = n / 2;
  // The faintest scuff.
  const scuff = g.createRadialGradient(c, c, 0, c, c, n * 0.3);
  scuff.addColorStop(0, 'rgba(70,66,62,0.12)');
  scuff.addColorStop(0.5, 'rgba(80,76,72,0.05)');
  scuff.addColorStop(1, 'rgba(80,76,72,0)');
  g.fillStyle = scuff;
  g.fillRect(0, 0, n, n);
  // Thin cracks first, so the chip sits over their roots.
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const crack = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
    const steps = 6;
    for (let s = 0; s < steps; s++) {
      const seg = (len / steps) * (0.7 + rnd() * 0.6);
      a += (rnd() - 0.5) * 0.8;
      const nx = x + Math.cos(a) * seg, ny = y + Math.sin(a) * seg;
      const t = 1 - s / steps;
      g.strokeStyle = `rgba(50,46,43,${(0.15 + 0.3 * t).toFixed(3)})`;
      g.lineWidth = Math.max(0.7, w * (0.4 + 0.6 * t));
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(nx, ny);
      g.stroke();
      if (depth > 0 && rnd() < 0.3) crack(nx, ny, a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.5), len * 0.4, w * 0.7, depth - 1);
      x = nx; y = ny;
    }
  };
  const arms = 8;
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * Math.PI * 2 + rnd() * 0.6;
    crack(c + Math.cos(a) * n * 0.07, c + Math.sin(a) * n * 0.07, a, n * (0.18 + rnd() * 0.2), 2.2, 1);
  }
  // The chip: a pale broken pit, shadowed under its upper lip and lit on its lower one.
  const pts: number[] = [];
  const sides = 11;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + rnd() * 0.35;
    const r = n * (0.07 + rnd() * 0.05);
    pts.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  const chip = (dx: number, dy: number, k: number, fill: string) => {
    g.beginPath();
    for (let i = 0; i < sides; i++) g[i ? 'lineTo' : 'moveTo'](c + pts[i * 2] * k + dx, c + pts[i * 2 + 1] * k + dy);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };
  chip(0, -5, 1, 'rgba(48,44,41,0.8)');
  chip(0, 3.5, 1, 'rgba(255,255,255,0.9)');
  chip(0, 0, 1, 'rgba(235,232,226,0.9)');
  chip(-2, -5, 0.6, 'rgba(206,201,193,0.55)');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}


const ROCK_VERT_PARS = /* glsl */ `
attribute float aCav;
attribute float aEdge;
varying vec3 vRockPos;
varying vec3 vRockN;
varying float vCav;
varying float vEdge;
varying mat3 vRockNM;
`;

const ROCK_FRAG_PARS = /* glsl */ `
uniform vec4 uScars[${SCARS}];
uniform float uInv;
uniform float uFacet;
uniform vec4 uPlanes[${PLANES}];
varying mat3 vRockNM;
varying vec3 vRockPos;
varying vec3 vRockN;
varying float vCav;
varying float vEdge;
float rHash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float rNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(rHash(i), rHash(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(rHash(i + vec3(0.0, 1.0, 0.0)), rHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(rHash(i + vec3(0.0, 0.0, 1.0)), rHash(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(rHash(i + vec3(0.0, 1.0, 1.0)), rHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}
float rFbm(vec3 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * rNoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return s;
}
`;

const ROCK_FRAG_BODY = /* glsl */ `
{
  vec3 q = vRockPos * uInv;
  // Which chisel plane is this fragment on, and how far is the next one?
  vec3 fn = normalize(vRockN);
  float wear = 0.0;
  if (uFacet > 0.5) {
    float d1 = 1000.0;
    float d2 = 1000.0;
    for (int i = 0; i < ${PLANES}; i++) {
      float d = uPlanes[i].w - dot(uPlanes[i].xyz, vRockPos);
      if (d < d1) { d2 = d1; d1 = d; fn = uPlanes[i].xyz; }
      else if (d < d2) { d2 = d; }
    }
    normal = normalize(vRockNM * fn);
    wear = 1.0 - smoothstep(0.004, 0.03, (d2 - d1) * uInv);
  }
  vec3 wn = inverseTransformDirection(normal, viewMatrix);
  float big = rFbm(q * 3.2 + 4.0);
  float fine = rFbm(q * 14.0);
  // Strata: warped beds running slightly off level, with a few pale veins.
  float sy = dot(q, normalize(vec3(0.22, 1.0, 0.12))) + (big - 0.5) * 0.16;
  float band = smoothstep(0.3, 0.7, sin(sy * 24.0) * 0.5 + 0.5);
  float vein = smoothstep(0.9, 0.99, sin(sy * 57.0 + big * 5.0) * 0.5 + 0.5);
  vec3 col = diffuseColor.rgb;
  col *= 0.82 + 0.36 * big;
  col = mix(col, col * vec3(0.9, 0.82, 0.7), band * 0.35);
  col = mix(col, col * 1.2 + 0.02, vein * 0.25);
  // Each chiselled plane takes the light a little differently.
  col *= 0.86 + 0.28 * rHash(floor(fn * 6.0 + 0.5) + 3.0);
  col *= 0.92 + 0.16 * fine;
  // The odd bright fleck.
  col += smoothstep(0.93, 0.97, rNoise(q * 30.0)) * 0.15;
  // Crevices.
  float cav = clamp(vCav + (0.5 - fine) * 0.3, 0.0, 1.0);
  col *= mix(1.0, 0.18, smoothstep(0.22, 0.9, cav));
  // Worn edges: the breaks between facets are rubbed pale.
  col *= 1.0 + 0.28 * wear * (0.5 + fine);
  // Fresh scars where it has been hit: pale and hard-edged.
  float scar = 0.0;
  for (int i = 0; i < ${SCARS}; i++) {
    float d = distance(q, uScars[i].xyz) + (fine - 0.5) * 0.08;
    scar = max(scar, uScars[i].w * (1.0 - smoothstep(0.14, 0.17, d)));
  }
  col = mix(col, vec3(0.78, 0.75, 0.70) * (0.9 + 0.2 * fine), scar);
  // Dust settled on whatever faces up.
  float up = smoothstep(0.35, 0.95, wn.y);
  col = mix(col, vec3(0.36, 0.36, 0.38), up * 0.12 * (0.5 + fine));
  // The room is lit from its ceiling: lean the facets toward that.
  col *= mix(0.3, 0.46, wn.y * 0.5 + 0.5);
  diffuseColor.rgb = col;
  roughnessFactor = clamp(roughnessFactor - 0.1 * scar + 0.06 * band, 0.6, 1.0);
}
`;

export default {
  id: 'rock',
  label: 'Rock',
  order: 4,
  create(ctx) {
    const { scene, size, half, feel } = ctx;

    // Hard and heavy: no squash, a short crisp bounce, a slow return.
    feel.squash = 0;
    feel.stretch = 0;
    feel.maxStrain = 0.0001;
    feel.restitution = 0.35;
    feel.posFreq = 2.05;
    feel.posDamp = 0.36;
    feel.rotFreq = 1.7;
    feel.rotDamp = 0.46;
    feel.wallFriction = 0.95;
    feel.sink = 0;

    const color = new THREE.Color(0x70737a);
    const rnd = makeRnd(977);

    // ---------------------------------------------------------------- the rock
    const scars: THREE.Vector4[] = [];
    for (let i = 0; i < SCARS; i++) scars.push(new THREE.Vector4(9, 9, 9, 0));
    let scarCursor = 0;
    const noScars: THREE.Vector4[] = [];
    for (let i = 0; i < SCARS; i++) noScars.push(new THREE.Vector4(9, 9, 9, 0));
    const { geo: geometry, planes: rockPlanes } = rockGeometry(size, ctx.radius);
    // The rock and the bits knocked off it share one shader, so they are the same stone.
    const rockMaterial = (uScars: THREE.Vector4[], inv: number, facet: number, key: string) => {
      const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
      m.color.setRGB(0.27, 0.28, 0.31);
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uScars = { value: uScars };
        shader.uniforms.uInv = { value: inv };
        shader.uniforms.uFacet = { value: facet };
        shader.uniforms.uPlanes = { value: rockPlanes };
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>\n${ROCK_VERT_PARS}`)
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvRockPos = position;\nvRockN = normal;\nvRockNM = normalMatrix;\nvCav = aCav;\nvEdge = aEdge;',
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\n${ROCK_FRAG_PARS}`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${ROCK_FRAG_BODY}`);
      };
      m.customProgramCacheKey = () => key;
      return m;
    };
    const material = rockMaterial(scars, 1 / size, 1, 'soft-cube-rock');
    const object = new THREE.Mesh(geometry, material);

    // ---------------------------------------------------------------- chunks
    const chunkMaterial = rockMaterial(noScars, 0.42, 0, 'soft-cube-rock-chunk');
    const chunkGeos: THREE.BufferGeometry[] = [];
    const chunkMeshes: THREE.InstancedMesh[] = [];
    const tmpM = new THREE.Matrix4();
    const tmpP = new THREE.Vector3();
    const tmpS = new THREE.Vector3();
    const tmpQ = new THREE.Quaternion();
    const tmpQ2 = new THREE.Quaternion();
    const tmpV = new THREE.Vector3();
    const tmpC = new THREE.Color();
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let v = 0; v < VARIANTS; v++) {
      const geo = shardGeometry(11 + v * 17);
      const count = geo.attributes.position.count;
      geo.setAttribute('aCav', new THREE.BufferAttribute(new Float32Array(count), 1));
      geo.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(count), 1));
      const mesh = new THREE.InstancedMesh(geo, chunkMaterial, PER_VARIANT);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < PER_VARIANT; i++) {
        mesh.setMatrixAt(i, zero);
        mesh.setColorAt(i, tmpC.setRGB(1, 1, 1));
      }
      scene.add(mesh);
      chunkGeos.push(geo);
      chunkMeshes.push(mesh);
    }
    const cState = new Uint8Array(MAX_CHUNKS);
    const cPos = new Float32Array(MAX_CHUNKS * 3);
    const cVel = new Float32Array(MAX_CHUNKS * 3);
    const cSpin = new Float32Array(MAX_CHUNKS * 3);
    const cQuat = new Float32Array(MAX_CHUNKS * 4);
    const cRad = new Float32Array(MAX_CHUNKS);
    const cFlat = new Float32Array(MAX_CHUNKS).fill(1);
    const cTimer = new Float32Array(MAX_CHUNKS);
    const cAge = new Float32Array(MAX_CHUNKS);
    let chunkCursor = 0;
    let chunksLive = false;

    // Blob shadows that ground the chunks.
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowAlpha = new THREE.InstancedBufferAttribute(new Float32Array(MAX_CHUNKS), 1);
    shadowAlpha.setUsage(THREE.DynamicDrawUsage);
    shadowGeo.setAttribute('aAlpha', shadowAlpha);
    const shadowMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aAlpha;
        varying vec2 vUv;
        varying float vAlpha;
        void main() {
          vUv = uv;
          vAlpha = aAlpha;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying float vAlpha;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float a = 1.0 - smoothstep(0.1, 1.0, d);
          gl_FragColor = vec4(vec3(0.05, 0.05, 0.055), a * sqrt(a) * vAlpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const shadows = new THREE.InstancedMesh(shadowGeo, shadowMaterial, MAX_CHUNKS);
    shadows.frustumCulled = false;
    shadows.renderOrder = 1;
    shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < MAX_CHUNKS; i++) shadows.setMatrixAt(i, zero);
    scene.add(shadows);

    // ---------------------------------------------------------------- dust
    // A handful of soft billboards per hit, spreading as a ring along the wall.
    const dPos = new Float32Array(MAX_DUST * 3);
    const dVel = new Float32Array(MAX_DUST * 3);
    const dParam = new Float32Array(MAX_DUST * 3); // radius, alpha, shade
    const dScale = new Float32Array(MAX_DUST);
    const dAlpha0 = new Float32Array(MAX_DUST);
    const dAge = new Float32Array(MAX_DUST);
    const dLife = new Float32Array(MAX_DUST);
    let dustCursor = 0;
    let dustLive = false;
    const dustQuad = new THREE.PlaneGeometry(1, 1);
    const dustGeo = new THREE.InstancedBufferGeometry();
    dustGeo.index = dustQuad.index;
    dustGeo.setAttribute('position', dustQuad.attributes.position);
    dustGeo.setAttribute('uv', dustQuad.attributes.uv);
    dustGeo.instanceCount = MAX_DUST;
    const dPosAttr = new THREE.InstancedBufferAttribute(dPos, 3);
    dPosAttr.setUsage(THREE.DynamicDrawUsage);
    const dParamAttr = new THREE.InstancedBufferAttribute(dParam, 3);
    dParamAttr.setUsage(THREE.DynamicDrawUsage);
    dustGeo.setAttribute('aCenter', dPosAttr);
    dustGeo.setAttribute('aParam', dParamAttr);
    const dustMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: /* glsl */ `
        attribute vec3 aCenter;
        attribute vec3 aParam;
        varying vec2 vUv;
        varying vec2 vLook;
        void main() {
          vUv = uv;
          vLook = aParam.yz;
          vec4 mv = modelViewMatrix * vec4(aCenter, 1.0);
          mv.xy += position.xy * aParam.x * 2.0;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying vec2 vLook;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float a = 1.0 - smoothstep(0.2, 1.0, d);
          gl_FragColor = vec4(vec3(vLook.y, vLook.y * 0.93, vLook.y * 0.84), a * vLook.x);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const dust = new THREE.Mesh(dustGeo, dustMaterial);
    dust.frustumCulled = false;
    dust.renderOrder = 3;
    scene.add(dust);

    // ---------------------------------------------------------------- wall marks
    // The first few slots are the floor's: it only ever keeps that many scuffs.
    const crackTex = crackTexture();
    const decalGeo = new THREE.PlaneGeometry(1, 1);
    const decals: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
    const decalLife = new Float32Array(MAX_DECALS);
    const decalSpan = new Float32Array(MAX_DECALS);
    const decalStrength = new Float32Array(MAX_DECALS);
    const decalAge = new Float32Array(MAX_DECALS);
    const decalSize = new Float32Array(MAX_DECALS);
    const decalFlip = new Float32Array(MAX_DECALS).fill(1);
    let floorCursor = 0;
    let wallCursor = 0;
    for (let i = 0; i < MAX_DECALS; i++) {
      const m = new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, opacity: 0 });
      const mesh = new THREE.Mesh(decalGeo, m);
      mesh.visible = false;
      mesh.renderOrder = 2;
      scene.add(mesh);
      decals.push(mesh);
    }
    const zAxis = new THREE.Vector3(0, 0, 1);

    // ---------------------------------------------------------------- impacts
    /** Returns the slot used, or -1 if every chunk is still in the air. */
    const spawnChunk = (
      px: number, py: number, pz: number, vx: number, vy: number, vz: number, r: number, flat: number,
    ): number => {
      let i = -1;
      for (let k = 0; k < MAX_CHUNKS; k++) {
        const c = (chunkCursor + k) % MAX_CHUNKS;
        if (cState[c] === DEAD) { i = c; break; }
      }
      if (i < 0) {
        // Full: take one already on its way out, else the one lying still longest. Never one in flight.
        let best = Infinity;
        for (let c = 0; c < MAX_CHUNKS; c++) {
          if (cState[c] === FADING) { i = c; break; }
          if (cState[c] === RESTING && cTimer[c] < best) { best = cTimer[c]; i = c; }
        }
      }
      if (i < 0) return -1;
      chunkCursor = (i + 1) % MAX_CHUNKS;
      cState[i] = FLYING;
      cPos[i * 3] = px; cPos[i * 3 + 1] = py; cPos[i * 3 + 2] = pz;
      cVel[i * 3] = vx; cVel[i * 3 + 1] = vy; cVel[i * 3 + 2] = vz;
      cSpin[i * 3] = (rnd() - 0.5) * 24; cSpin[i * 3 + 1] = (rnd() - 0.5) * 24; cSpin[i * 3 + 2] = (rnd() - 0.5) * 24;
      tmpQ.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
      cQuat[i * 4] = tmpQ.x; cQuat[i * 4 + 1] = tmpQ.y; cQuat[i * 4 + 2] = tmpQ.z; cQuat[i * 4 + 3] = tmpQ.w;
      cRad[i] = r;
      cFlat[i] = flat;
      cAge[i] = 0;
      cTimer[i] = 0;
      const l = 0.62 + rnd() * 0.28; // same stone as the rock, give or take
      chunkMeshes[i % VARIANTS].setColorAt(Math.floor(i / VARIANTS), tmpC.setRGB(l, l, l));
      chunkMeshes[i % VARIANTS].instanceColor!.needsUpdate = true;
      chunksLive = true;
      return i;
    };

    const cooldown = [0, 0, 0];

    const impact = (frame: SkinFrame, h: number) => {
      const hit = frame.body.hits[h];
      const { normal: n, point: p, speed } = hit;
      if (speed < 0.2) return;
      // One wall cannot be hit twice in the same breath.
      const axis = Math.abs(n.x) > 0.5 ? 0 : Math.abs(n.y) > 0.5 ? 1 : 2;
      if (cooldown[axis] > 0) return;
      cooldown[axis] = 0.15;
      const power = Math.min(1, speed / 2.5);
      const open = n.z < -0.5; // the open front has no wall to mark
      // Two tangents of the (axis-aligned) wall.
      const t1x = n.y, t1y = n.z, t1z = n.x;
      const t2x = n.y * t1z - n.z * t1y, t2y = n.z * t1x - n.x * t1z, t2z = n.x * t1y - n.y * t1x;
      // Incoming velocity along the wall carries the debris with it.
      const vn = hit.velocity.x * n.x + hit.velocity.y * n.y + hit.velocity.z * n.z;
      const slideX = hit.velocity.x - n.x * vn, slideY = hit.velocity.y - n.y * vn, slideZ = hit.velocity.z - n.z * vn;

      // Dust: a ring that spreads along the wall and is gone in well under a second.
      if (speed > 0.3 && !open) {
        const count = Math.min(12, Math.round(4 + speed * 4));
        const start = rnd() * Math.PI * 2;
        for (let k = 0; k < count; k++) {
          const i = dustCursor;
          dustCursor = (dustCursor + 1) % MAX_DUST;
          const a = start + ((k + rnd() * 0.7) / count) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          const dx = t1x * ca + t2x * sa, dy = t1y * ca + t2y * sa, dz = t1z * ca + t2z * sa;
          const off = size * (0.2 + 0.14 * rnd());
          const out = (0.5 + speed * 0.45) * (0.7 + rnd() * 0.6);
          const away = 0.05 + rnd() * 0.12;
          dPos[i * 3] = p.x + n.x * 0.06 + dx * off;
          dPos[i * 3 + 1] = p.y + n.y * 0.06 + dy * off;
          dPos[i * 3 + 2] = p.z + n.z * 0.06 + dz * off;
          dVel[i * 3] = dx * out + n.x * away + slideX * 0.12;
          dVel[i * 3 + 1] = dy * out + n.y * away + slideY * 0.12;
          dVel[i * 3 + 2] = dz * out + n.z * away + slideZ * 0.12;
          dScale[i] = (0.8 + rnd() * 0.4) * (0.75 + 0.25 * power);
          dAlpha0[i] = (0.42 + rnd() * 0.14) * (0.7 + 0.3 * power);
          dParam[i * 3 + 2] = Math.pow(0.34 + rnd() * 0.21, 1.5);
          dAge[i] = 0;
          dLife[i] = 0.6 + rnd() * 0.25;
        }
        dustLive = true;
      }

      if (speed < 0.3) return;

      // Bits of the rock: a couple of slabs, a scatter of chips, then grit.
      const hard = speed > 0.8;
      const slabs = hard ? 2 + (rnd() < 0.5 ? 1 : 0) : 0;
      const chips = hard ? 12 + Math.floor(rnd() * 5) : 3 + Math.floor(speed * 7);
      const grit = hard ? 8 : 3;
      const total = slabs + chips + grit;
      for (let k = 0; k < total; k++) {
        const kind = k < slabs ? 0 : k < slabs + chips ? 1 : 2;
        let r = size * (kind === 0 ? 0.07 + rnd() * 0.035 : kind === 1 ? 0.02 + rnd() * 0.022 : 0.008 + rnd() * 0.007);
        const flat = kind === 0 ? 0.4 + rnd() * 0.2 : 0.6 + rnd() * 0.4;
        // A hard enough hit always knocks one proper lump off.
        const lump = k === 0 && slabs > 0 && speed > 1.0;
        if (lump) r *= 1.8;
        const heavy = kind === 0 ? 0.7 : 1;
        const a = rnd() * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const off = size * (0.1 + 0.28 * rnd());
        const out = (0.5 + speed * 0.6) * (0.35 + rnd() * 0.9) * heavy;
        const away = (0.5 + speed * (0.35 + rnd() * 0.7)) * heavy;
        const dx = t1x * ca + t2x * sa, dy = t1y * ca + t2y * sa, dz = t1z * ca + t2z * sa;
        const i = spawnChunk(
          p.x + n.x * (r + 0.012) + dx * off,
          p.y + n.y * (r + 0.012) + dy * off,
          p.z + n.z * (r + 0.012) + dz * off,
          dx * out + n.x * away + slideX * 0.35,
          dy * out + n.y * away + slideY * 0.35 + 0.5 + 0.8 * rnd(),
          dz * out + n.z * away + slideZ * 0.35,
          r,
          flat,
        );
        if (lump && i >= 0) {
          cSpin[i * 3] *= 0.5; cSpin[i * 3 + 1] *= 0.5; cSpin[i * 3 + 2] *= 0.5;
        }
      }

      if (speed < 0.45) return;

      // The hit kicks the rock into a spin about the contact.
      if (speed > 0.8 && !ctx.reducedMotion) {
        tmpV.copy(p).sub(frame.body.pos).cross(n);
        if (tmpV.lengthSq() < 1e-4) {
          const a = rnd() * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          tmpV.set(t1x * ca + t2x * sa, t1y * ca + t2y * sa, t1z * ca + t2z * sa);
        }
        frame.body.spin.addScaledVector(tmpV.normalize(), speed * 1.5);
      }

      // A fresh scar on the cube, in its own space.
      tmpV.copy(p).sub(frame.body.pos);
      tmpQ.copy(frame.body.quat).invert();
      tmpV.applyQuaternion(tmpQ).divideScalar(size);
      tmpV.set(
        Math.max(-0.5, Math.min(0.5, tmpV.x)) + (rnd() - 0.5) * 0.2,
        Math.max(-0.5, Math.min(0.5, tmpV.y)) + (rnd() - 0.5) * 0.2,
        Math.max(-0.5, Math.min(0.5, tmpV.z)) + (rnd() - 0.5) * 0.2,
      );
      scars[scarCursor].set(tmpV.x, tmpV.y, tmpV.z, 1);
      scarCursor = (scarCursor + 1) % SCARS;

      // A chip on the wall.
      if (open) return;
      const onFloor = n.y > 0.5;
      let di: number;
      if (onFloor) {
        di = floorCursor;
        floorCursor = (floorCursor + 1) % FLOOR_DECALS;
      } else {
        di = FLOOR_DECALS + wallCursor;
        wallCursor = (wallCursor + 1) % (MAX_DECALS - FLOOR_DECALS);
      }
      const d = decals[di];
      const s = size * (0.5 + 0.12 * power) * (0.92 + rnd() * 0.16);
      d.position.set(p.x + n.x * SURFACE_GAP, p.y + n.y * SURFACE_GAP, p.z + n.z * SURFACE_GAP);
      // Keep the mark on its wall.
      const m = s * 0.3;
      if (Math.abs(n.x) < 0.5) d.position.x = Math.max(-half.x + m, Math.min(half.x - m, d.position.x));
      if (Math.abs(n.y) < 0.5) d.position.y = Math.max(-half.y + m, Math.min(half.y - m, d.position.y));
      if (Math.abs(n.z) < 0.5) d.position.z = Math.max(-half.z + m, Math.min(half.z - m, d.position.z));
      // Walls keep the chip upright so its lips catch the ceiling light; floors can turn it.
      d.quaternion.setFromUnitVectors(zAxis, n);
      if (Math.abs(n.y) > 0.5) {
        tmpQ2.setFromAxisAngle(zAxis, rnd() * Math.PI * 2);
        d.quaternion.multiply(tmpQ2);
      }
      decalSize[di] = s;
      decalFlip[di] = rnd() < 0.5 ? -1 : 1;
      decalAge[di] = 0;
      decalSpan[di] = decalLife[di] = onFloor ? 6 : 9 + rnd() * 3;
      decalStrength[di] = onFloor ? 0.5 + 0.2 * power : 0.6 + 0.4 * power;
      d.scale.set(s * 1.25 * decalFlip[di], s * 1.25, 1);
      d.material.opacity = 1;
      d.visible = true;
    };

    const updateChunks = (dt: number) => {
      const floor = -half.y;
      let any = false;
      for (let i = 0; i < MAX_CHUNKS; i++) {
        const st = cState[i];
        const mesh = chunkMeshes[i % VARIANTS];
        const inst = Math.floor(i / VARIANTS);
        if (st === DEAD) {
          mesh.setMatrixAt(inst, zero);
          shadows.setMatrixAt(i, zero);
          shadowAlpha.array[i] = 0;
          continue;
        }
        any = true;
        const i3 = i * 3, i4 = i * 4;
        const r = cRad[i];
        const seat = r * 0.5 * (0.5 + 0.5 * cFlat[i]); // how high its centre sits when lying on the floor
        let scale = 1;
        cAge[i] += dt;
        if (st === FLYING) {
          let vx = cVel[i3], vy = cVel[i3 + 1], vz = cVel[i3 + 2];
          vy -= GRAVITY * dt;
          let x = cPos[i3] + vx * dt, y = cPos[i3 + 1] + vy * dt, z = cPos[i3 + 2] + vz * dt;
          let grounded = false;
          if (y < floor + seat) {
            y = floor + seat;
            if (vy < -0.7) {
              vy = -vy * 0.3;
              vx *= 0.72; vz *= 0.72;
            } else {
              vy = 0;
              grounded = true;
            }
            // Touching the floor turns travel into roll.
            const k = Math.min(1, dt * 30);
            cSpin[i3] += (vz / r - cSpin[i3]) * k;
            cSpin[i3 + 1] *= 1 - k;
            cSpin[i3 + 2] += (-vx / r - cSpin[i3 + 2]) * k;
          } else if (y > half.y - r) {
            y = half.y - r;
            if (vy > 0) vy = -vy * 0.3;
          }
          const lx = half.x - r * 0.6, lz = half.z - r * 0.6;
          if (x > lx) { x = lx; if (vx > 0) vx = -vx * 0.35; }
          else if (x < -lx) { x = -lx; if (vx < 0) vx = -vx * 0.35; }
          if (z > lz) { z = lz; if (vz > 0) vz = -vz * 0.35; }
          else if (z < -lz) { z = -lz; if (vz < 0) vz = -vz * 0.35; }
          if (grounded) {
            const f = Math.exp(-3.2 * dt);
            vx *= f; vz *= f;
            if (vx * vx + vz * vz < 0.004) {
              cState[i] = RESTING;
              cTimer[i] = 3.5 + (i % 7) * 0.4;
              vx = vz = 0;
            }
          }
          if (cAge[i] > 12) { cState[i] = FADING; cTimer[i] = FADE_TIME; }
          cVel[i3] = vx; cVel[i3 + 1] = vy; cVel[i3 + 2] = vz;
          cPos[i3] = x; cPos[i3 + 1] = y; cPos[i3 + 2] = z;
          // Tumble.
          const wx = cSpin[i3], wy = cSpin[i3 + 1], wz = cSpin[i3 + 2];
          const w = Math.hypot(wx, wy, wz);
          if (w > 1e-4) {
            const ang = Math.min(w, 40) * dt;
            tmpV.set(wx / w, wy / w, wz / w);
            tmpQ2.setFromAxisAngle(tmpV, ang);
            tmpQ.set(cQuat[i4], cQuat[i4 + 1], cQuat[i4 + 2], cQuat[i4 + 3]).premultiply(tmpQ2).normalize();
            cQuat[i4] = tmpQ.x; cQuat[i4 + 1] = tmpQ.y; cQuat[i4 + 2] = tmpQ.z; cQuat[i4 + 3] = tmpQ.w;
          }
        } else if (st === RESTING) {
          cTimer[i] -= dt;
          if (cTimer[i] <= 0) { cState[i] = FADING; cTimer[i] = FADE_TIME; }
        } else {
          cTimer[i] -= dt;
          const t = Math.max(0, cTimer[i] / FADE_TIME);
          scale = t * t * (3 - 2 * t);
          if (cTimer[i] <= 0) cState[i] = DEAD;
        }
        const height = Math.max(0, cPos[i3 + 1] - (floor + seat));
        tmpP.set(cPos[i3], cPos[i3 + 1] - (1 - scale) * seat, cPos[i3 + 2]);
        tmpQ.set(cQuat[i4], cQuat[i4 + 1], cQuat[i4 + 2], cQuat[i4 + 3]);
        tmpS.set(r * scale, r * scale * cFlat[i], r * scale);
        mesh.setMatrixAt(inst, tmpM.compose(tmpP, tmpQ, tmpS));
        // Shadow: tight and dark when it lies on the floor, wide and faint in the air.
        const s = r * (4.6 + height * 6) * scale;
        tmpP.set(cPos[i3], floor + SURFACE_GAP, cPos[i3 + 2]);
        tmpQ.identity();
        tmpS.set(s, 1, s);
        shadows.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS));
        shadowAlpha.array[i] = 0.4 * scale * Math.max(0, 1 - height / 0.7);
      }
      for (let v = 0; v < VARIANTS; v++) chunkMeshes[v].instanceMatrix.needsUpdate = true;
      shadows.instanceMatrix.needsUpdate = true;
      shadowAlpha.needsUpdate = true;
      chunksLive = any;
    };

    const updateDust = (dt: number) => {
      let any = false;
      const drag = Math.exp(-3.5 * dt);
      for (let i = 0; i < MAX_DUST; i++) {
        if (dLife[i] <= 0) continue;
        const i3 = i * 3;
        dAge[i] += dt;
        const t = dAge[i] / dLife[i];
        if (t >= 1) {
          dLife[i] = 0;
          dParam[i3] = 0;
          dParam[i3 + 1] = 0;
          continue;
        }
        any = true;
        dVel[i3] *= drag; dVel[i3 + 1] *= drag; dVel[i3 + 2] *= drag;
        dPos[i3] += dVel[i3] * dt; dPos[i3 + 1] += dVel[i3 + 1] * dt; dPos[i3 + 2] += dVel[i3 + 2] * dt;
        const g = 1 - Math.min(1, dAge[i] / 0.6);
        dParam[i3] = dScale[i] * (0.08 + 0.2 * (1 - g * g));
        dParam[i3 + 1] = dAlpha0[i] * (1 - t);
      }
      dPosAttr.needsUpdate = true;
      dParamAttr.needsUpdate = true;
      dustLive = any;
    };

    return {
      object,
      color,
      update(frame) {
        const dt = Math.min(frame.dt, 0.05);
        for (let a = 0; a < 3; a++) cooldown[a] = Math.max(0, cooldown[a] - frame.dt);
        for (let h = 0; h < frame.body.hits.length; h++) impact(frame, h);
        if (chunksLive) updateChunks(dt);
        if (dustLive) updateDust(dt);
        for (let i = 0; i < MAX_DECALS; i++) {
          if (decalLife[i] <= 0) continue;
          decalLife[i] -= dt;
          decalAge[i] += dt;
          const d = decals[i];
          if (decalLife[i] <= 0) {
            d.visible = false;
            continue;
          }
          const t = decalLife[i] / decalSpan[i];
          // Floor scuffs fade steadily; wall chips hold, then go.
          const base = decalStrength[i] * (i < FLOOR_DECALS ? t : Math.min(1, t * 1.6));
          // A 60 ms pop on contact, then it settles.
          const pop = decalAge[i] < 0.06 ? 1 : Math.max(0, 1 - (decalAge[i] - 0.06) / 0.12);
          d.material.opacity = base + (1 - base) * pop;
          const sc = decalSize[i] * (1 + 0.25 * pop);
          d.scale.set(sc * decalFlip[i], sc, 1);
        }
        // Scars weather back in very slowly.
        for (let i = 0; i < SCARS; i++) {
          if (scars[i].w > 0) scars[i].w = Math.max(0, scars[i].w - dt / 40);
        }
      },
      dispose() {
        for (const mesh of chunkMeshes) {
          scene.remove(mesh);
          mesh.dispose();
        }
        for (const geo of chunkGeos) geo.dispose();
        chunkMaterial.dispose();
        scene.remove(shadows);
        shadows.dispose();
        shadowGeo.dispose();
        shadowMaterial.dispose();
        scene.remove(dust);
        dustGeo.dispose();
        dustQuad.dispose();
        dustMaterial.dispose();
        for (const d of decals) {
          scene.remove(d);
          d.material.dispose();
        }
        decalGeo.dispose();
        crackTex.dispose();
        geometry.dispose();
        material.dispose();
      },
    };
  },
} satisfies SkinDef;
