/**
 * Rock: a block of dark basalt, pre-fractured when it is made into a solid core and a set of
 * removable corner and edge pieces. It does not squash; it thuds. A hard enough hit knocks
 * the piece nearest the contact clean off: that exact mesh leaves the cube (showing the pale
 * fresh stone of the cavity under it), tumbles as a rigid body and settles on one of its faces
 * on the floor. Left alone for a while, the pieces grow back one at a time.
 */
import * as THREE from 'three';
import { SURFACES } from './types';
import type { SoftBody } from '../physics';
import type { Hit, SkinDef, SkinFrame } from './types';

const CHIP_POOL = [32, 64, 96] as const;
const MAX_PIECES = 20;
const MAX_DUST = 64;
const FLOOR_DECALS = 3;
const MAX_DECALS = 8;
const GRAVITY = 11;
const SURFACE_GAP = 0.004;
const REGEN_IDLE = 24; // seconds without a real impact before pieces start to grow back
const REGEN_CROWD = 13; // … or once this many pieces are off the cube

// Chip states.
const DEAD = 0;
const FLYING = 1;
const RESTING = 2;
const FADING = 3;
const FADE_TIME = 0.7;

// Piece states.
const P_ATTACHED = 0;
const P_FLYING = 1;
const P_SETTLING = 2;
const P_RESTING = 3;
const P_SHRINKING = 4;
const P_GROWING = 5;
const SETTLE_TIME = 0.22;
const SHRINK_TIME = 0.3;
const GROW_TIME = 0.5;

function makeRnd(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function hash3(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------------------------------------------------------- fracture geometry
// Everything is a convex polyhedron: a list of flat faces. Cutting one with a plane gives two
// more, so "the piece" is exactly what the cut removes and "the cavity" is exactly the cut face
// left on the core. No booleans, and no cracks: the two cut faces are the same polygon.

type P3 = [number, number, number];
interface Face {
  pts: P3[]; // counter-clockwise seen from outside
  n: P3;
  tag: number; // which plane made it (faces of one plane share a tone)
  fresh: boolean; // a fracture face (pale new stone) rather than weathered outside
}
type Poly = Face[];
interface Plane { n: P3; d: number }

const dot3 = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function boxPoly(h: number): Poly {
  const out: Poly = [];
  for (let a = 0; a < 3; a++) {
    for (let s = 1; s >= -1; s -= 2) {
      const b = (a + 1) % 3, c = (a + 2) % 3;
      const n: P3 = [0, 0, 0];
      n[a] = s;
      const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      if (s < 0) ring.reverse();
      const pts = ring.map((r) => {
        const p: P3 = [0, 0, 0];
        p[a] = s * h; p[b] = r[0] * h; p[c] = r[1] * h;
        return p;
      });
      out.push({ pts, n, tag: out.length, fresh: false });
    }
  }
  return out;
}

/** Cut a convex polyhedron with the plane n·x = d. `inside` is the n·x <= d part. */
function split(poly: Poly, n: P3, d: number, tag: number, fresh: boolean): { inside: Poly; outside: Poly } {
  const EPS = 1e-7;
  const inside: Poly = [], outside: Poly = [];
  const cut: P3[] = [];
  for (const f of poly) {
    const a: P3[] = [], b: P3[] = [];
    const m = f.pts.length;
    for (let i = 0; i < m; i++) {
      const p = f.pts[i], q = f.pts[(i + 1) % m];
      const sp = dot3(n, p) - d, sq = dot3(n, q) - d;
      const pin = sp <= EPS, qin = sq <= EPS;
      (pin ? a : b).push(p);
      if (pin !== qin) {
        const t = sp / (sp - sq);
        const x: P3 = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
        a.push(x); b.push(x); cut.push(x);
      }
    }
    if (a.length >= 3) inside.push({ pts: a, n: f.n, tag: f.tag, fresh: f.fresh });
    if (b.length >= 3) outside.push({ pts: b, n: f.n, tag: f.tag, fresh: f.fresh });
  }
  // The cap: the cut points, in order round their middle.
  const ring: P3[] = [];
  for (const p of cut) {
    if (!ring.some((q) => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) + Math.abs(q[2] - p[2]) < 1e-6)) ring.push(p);
  }
  if (ring.length < 3 || outside.length === 0) return { inside: poly, outside: [] };
  const c: P3 = [0, 0, 0];
  for (const p of ring) { c[0] += p[0] / ring.length; c[1] += p[1] / ring.length; c[2] += p[2] / ring.length; }
  const ref: P3 = Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
  const u: P3 = [n[1] * ref[2] - n[2] * ref[1], n[2] * ref[0] - n[0] * ref[2], n[0] * ref[1] - n[1] * ref[0]];
  const v: P3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const ang = (p: P3) => {
    const r: P3 = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    return Math.atan2(dot3(r, v), dot3(r, u));
  };
  ring.sort((p, q) => ang(p) - ang(q)); // counter-clockwise about +n
  inside.push({ pts: ring, n, tag, fresh });
  outside.push({ pts: ring.slice().reverse(), n: [-n[0], -n[1], -n[2]], tag, fresh });
  return { inside, outside };
}

function measure(poly: Poly): { vol: number; c: P3 } {
  let vol = 0;
  const c: P3 = [0, 0, 0];
  for (const f of poly) {
    const p = f.pts[0];
    for (let i = 1; i < f.pts.length - 1; i++) {
      const q = f.pts[i], r = f.pts[i + 1];
      const v =
        (p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0])) / 6;
      vol += v;
      for (let a = 0; a < 3; a++) c[a] += (v * (p[a] + q[a] + r[a])) / 4;
    }
  }
  if (Math.abs(vol) > 1e-12) { c[0] /= vol; c[1] /= vol; c[2] /= vol; }
  return { vol, c };
}

// A fragment can only balance on a face if the projection of its centre of
// mass falls inside that face. Test the projection against the convex hull.
function stableFace(f: Face, shape: PieceShape): boolean {
  const d = dot3(f.n, f.pts[0]) - dot3(f.n, shape.c);
  const projected: P3 = [shape.c[0] + d * f.n[0], shape.c[1] + d * f.n[1], shape.c[2] + d * f.n[2]];
  return shape.poly.every(g => dot3(g.n, projected) <= dot3(g.n, g.pts[0]) + 1e-7);
}

function faceArea(f: Face): number {
  let x = 0, y = 0, z = 0;
  const p = f.pts[0];
  for (let i = 1; i < f.pts.length - 1; i++) {
    const q = f.pts[i], r = f.pts[i + 1];
    const ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2];
    const bx = r[0] - p[0], by = r[1] - p[1], bz = r[2] - p[2];
    x += ay * bz - az * by; y += az * bx - ax * bz; z += ax * by - ay * bx;
  }
  return Math.hypot(x, y, z) / 2;
}

/**
 * Flat-faced geometry for one polyhedron, centred on `o`. Everything the shader used to work
 * out per pixel is baked here: the facet normal, the position in the rock (aRock, so the stone's
 * grain stays put on a piece that has left), aInfo = (fresh fracture face 0/1, the facet's tone)
 * and the two nearest ridges as planes (two dot products per pixel instead of a loop over every plane).
 */
function polyGeometry(poly: Poly, o: P3, size: number, ridges: Plane[], tone: number[]): THREE.BufferGeometry {
  const pos: number[] = [], nrm: number[] = [], rock: number[] = [], info: number[] = [];
  const r1: number[] = [], r2: number[] = [];
  // The two ridges of the WHOLE rock nearest a triangle, as planes scaled so that
  // dot(xyz, p) + w is the distance to the ridge within the face, in cube widths. (Seams between
  // a piece and the core are not ridges, so an unbroken rock shows no fracture lines.)
  const nearestRidges = (tri: P3[], f: Face): number[] => {
    const out = [0, 0, 0, 1, 0, 0, 0, 1];
    if (f.fresh) return out;
    let b1 = Infinity, b2 = Infinity;
    for (let k = 0; k < ridges.length; k++) {
      if (k === f.tag) continue;
      const cs = dot3(ridges[k].n, f.n);
      const sn = Math.sqrt(Math.max(0, 1 - cs * cs));
      if (sn < 0.06) continue;
      const sc = 1 / (sn * size);
      let e = Infinity;
      for (const p of tri) e = Math.min(e, (ridges[k].d - dot3(ridges[k].n, p)) * sc);
      const v = [-ridges[k].n[0] * sc, -ridges[k].n[1] * sc, -ridges[k].n[2] * sc, ridges[k].d * sc];
      if (e < b1) { b2 = b1; out.copyWithin(4, 0, 4); b1 = e; for (let a = 0; a < 4; a++) out[a] = v[a]; }
      else if (e < b2) { b2 = e; for (let a = 0; a < 4; a++) out[4 + a] = v[a]; }
    }
    return out;
  };
  for (const f of poly) {
    const m = f.pts.length;
    const c: P3 = [0, 0, 0];
    for (const p of f.pts) { c[0] += p[0] / m; c[1] += p[1] / m; c[2] += p[2] / m; }
    for (let i = 0; i < m; i++) {
      const tri = [c, f.pts[i], f.pts[(i + 1) % m]];
      const rr = nearestRidges(tri, f);
      for (const p of tri) {
        pos.push(p[0] - o[0], p[1] - o[1], p[2] - o[2]);
        nrm.push(f.n[0], f.n[1], f.n[2]);
        rock.push(p[0], p[1], p[2]);
        info.push(f.fresh ? 1 : 0, tone[f.tag] ?? 1);
        r1.push(rr[0], rr[1], rr[2], rr[3]);
        r2.push(rr[4], rr[5], rr[6], rr[7]);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('aRock', new THREE.Float32BufferAttribute(rock, 3));
  geo.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 2));
  geo.setAttribute('aRidge1', new THREE.Float32BufferAttribute(r1, 4));
  geo.setAttribute('aRidge2', new THREE.Float32BufferAttribute(r2, 4));
  geo.computeBoundingSphere();
  return geo;
}

interface PieceShape {
  poly: Poly;
  c: P3; // centre of mass, cube space
  vol: number;
  big: boolean;
  anchor: P3; // middle of the cut face it grows back from, cube space
}

/** The whole rock, already broken into a core and its removable pieces. */
function fracture(size: number): { core: Poly; pieces: PieceShape[]; ridges: Plane[]; tone: number[] } {
  const h = size / 2;
  const rnd = makeRnd(41);
  const j = (a: number) => (rnd() - 0.5) * 2 * a;
  const ridges: Plane[] = [];
  const tone: number[] = [];
  const add = (nx: number, ny: number, nz: number, px: number, py: number, pz: number, depth: number) => {
    const len = Math.hypot(nx, ny, nz) || 1;
    const n: P3 = [nx / len, ny / len, nz / len];
    ridges.push({ n, d: n[0] * px + n[1] * py + n[2] * pz - depth });
  };
  // The six square faces of the block the physics collides …
  for (let a = 0; a < 3; a++) {
    for (let s = 1; s >= -1; s -= 2) add(a === 0 ? s : 0, a === 1 ? s : 0, a === 2 ? s : 0, 0, 0, 0, -h);
  }
  // … each broken by a slanted plane, so no face is dead square.
  for (let a = 0; a < 3; a++) {
    for (let s = -1; s <= 1; s += 2) {
      const n = [j(0.13), j(0.13), j(0.13)];
      n[a] = s;
      const p = [j(h * 0.6), j(h * 0.6), j(h * 0.6)];
      p[a] = s * h;
      add(n[0], n[1], n[2], p[0], p[1], p[2], 0);
    }
  }
  // Edges: knocked off at uneven angles and depths (they must stay inside the rounded body).
  for (let axis = 0; axis < 3; axis++) {
    for (let sa = -1; sa <= 1; sa += 2) {
      for (let sb = -1; sb <= 1; sb += 2) {
        const n = [0, 0, 0], p = [0, 0, 0];
        const a = (axis + 1) % 3, b = (axis + 2) % 3;
        n[a] = sa * (0.55 + rnd() * 0.9);
        n[b] = sb * (0.55 + rnd() * 0.9);
        n[axis] = j(0.32);
        p[a] = sa * h; p[b] = sb * h; p[axis] = j(h * 0.4);
        add(n[0], n[1], n[2], p[0], p[1], p[2], size * (0.05 + rnd() * 0.07));
      }
    }
  }
  // Corners.
  for (let i = 0; i < 8; i++) {
    const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, sz = i & 4 ? 1 : -1;
    add(sx + j(0.45), sy + j(0.45), sz + j(0.45), sx * h, sy * h, sz * h, size * (0.12 + rnd() * 0.08));
  }
  // Five big old breaks, each a different size and lean.
  const breaks = [
    [1, 0.42, 0.7, 0.2],
    [-1, 0.9, 0.15, 0.17],
    [-0.5, -1, 0.95, 0.25],
    [0.95, -0.4, -0.75, 0.21],
    [-0.3, 0.7, -1, 0.28],
  ];
  for (const f of breaks) {
    add(f[0] + j(0.08), f[1] + j(0.08), f[2] + j(0.08), Math.sign(f[0]) * h, Math.sign(f[1]) * h, Math.sign(f[2]) * h, size * (f[3] + j(0.02)));
  }
  // Facets differ in tone by about a fifth either way.
  for (let k = 0; k < ridges.length; k++) tone.push(0.78 + 0.44 * rnd());

  let core = boxPoly(h);
  for (let k = 6; k < ridges.length; k++) core = split(core, ridges[k].n, ridges[k].d, k, false).inside;

  // The removable pieces: a deep cap at every corner, then a wedge along every edge.
  const pieces: PieceShape[] = [];
  const take = (nx: number, ny: number, nz: number, depth: number, big: boolean) => {
    const len = Math.hypot(nx, ny, nz) || 1;
    const n: P3 = [nx / len, ny / len, nz / len];
    let top = -Infinity;
    for (const f of core) for (const p of f.pts) top = Math.max(top, dot3(n, p));
    const tag = 100 + pieces.length;
    const { inside, outside } = split(core, n, top - depth, tag, true);
    if (outside.length < 4) return;
    const { vol, c } = measure(outside);
    if (vol < size * size * size * 0.0007) return;
    const cap = outside[outside.length - 1];
    const anchor: P3 = [0, 0, 0];
    for (const p of cap.pts) for (let a = 0; a < 3; a++) anchor[a] += p[a] / cap.pts.length;
    core = inside;
    pieces.push({ poly: outside, c, vol, big, anchor });
  };
  for (let i = 0; i < 8; i++) {
    const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, sz = i & 4 ? 1 : -1;
    take(sx + j(0.3), sy + j(0.3), sz + j(0.3), size * (0.17 + rnd() * 0.085), true);
  }
  for (let axis = 0; axis < 3; axis++) {
    for (let sa = -1; sa <= 1; sa += 2) {
      for (let sb = -1; sb <= 1; sb += 2) {
        const n = [0, 0, 0];
        n[(axis + 1) % 3] = sa * (0.7 + rnd() * 0.6);
        n[(axis + 2) % 3] = sb * (0.7 + rnd() * 0.6);
        n[axis] = j(0.3);
        take(n[0], n[1], n[2], size * (0.06 + rnd() * 0.05), false);
      }
    }
  }
  return { core, pieces, ridges, tone };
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
attribute vec3 aRock;
attribute vec2 aInfo;
attribute vec4 aRidge1;
attribute vec4 aRidge2;
varying vec3 vRock;
varying vec2 vInfo;
varying vec4 vRidge1;
varying vec4 vRidge2;
`;

const ROCK_FRAG_PARS = /* glsl */ `
uniform float uInv;
uniform vec4 uSplit[4];
uniform vec4 uStress[4];
varying vec3 vRock;
varying vec2 vInfo;
varying vec4 vRidge1;
varying vec4 vRidge2;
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
  for (int i = 0; i < 3; i++) {
    s += a * rNoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return s / 0.875;
}
`;

// Dark basalt. The facet, its ridge distance and its tone arrive as vertex data; nothing here
// loops over the rock's planes.
const ROCK_FRAG_BODY = /* glsl */ `
{
  vec3 q = vRock * uInv;
  float fresh = step(0.5, vInfo.x);
  float big = rFbm(q * 2.6 + 4.0);
  float fine = rFbm(q * 13.0 + 1.3);
  float grain = rNoise(q * 70.0);
  // Vesicles: gas pits at three scales, the mark of basalt.
  float p1 = smoothstep(0.80, 0.85, rNoise(q * 15.0 + 7.1));
  float p2 = smoothstep(0.79, 0.84, rNoise(q * 31.0 + 2.3));
  float p3 = smoothstep(0.78, 0.84, rNoise(q * 64.0 + 5.9));
  float pit = max(p1, max(p2 * 0.9, p3 * 0.75));
  // Warm mineral inclusions (olivine going to rust) and a broad iron stain.
  float incl = smoothstep(0.83, 0.87, rNoise(q * 36.0 + 3.0)) * (1.0 - pit);
  float stain = smoothstep(0.5, 0.72, rFbm(q * 1.7 + 11.0));
  // One thin pale vein on a skewed plane.
  float vein = 1.0 - smoothstep(0.0, 0.008, abs(dot(q, vec3(0.62, 0.35, -0.70)) + (big - 0.5) * 0.3 - 0.06));

  // Weathered outside: near black, each facet its own tone, ridges rubbed pale.
  vec3 wcol = vec3(0.058, 0.060, 0.068) * (0.68 + 0.64 * big) * vInfo.y * (0.75 + 0.5 * fine) * (0.88 + 0.24 * grain);
  wcol = mix(wcol, wcol * vec3(1.5, 1.1, 0.78), stain * 0.6);
  wcol = mix(wcol, vec3(0.17, 0.16, 0.145), vein * 0.4);
  float ridge = min(dot(vRidge1.xyz, vRock) + vRidge1.w, dot(vRidge2.xyz, vRock) + vRidge2.w);
  float wear = 1.0 - smoothstep(0.002, 0.022, ridge + (fine - 0.5) * 0.02);
  wcol = mix(wcol, wcol * 1.8 + 0.012, wear * 0.7);
  wcol *= 1.0 - 0.72 * pit;
  wcol = mix(wcol, vec3(0.26, 0.13, 0.05), incl * 0.23);

  // Fresh fracture: pale, gritty, glinting.
  vec3 fcol = vec3(0.195, 0.188, 0.18) * (0.72 + 0.56 * fine) * (0.78 + 0.44 * grain);
  // Pale, subparallel cleavage steps exposed inside the cut.
  float strata = dot(q,vec3(5.,18.,-3.)) + 2.*big + .43*fine;
  float stepEdge = smoothstep(.44,.50,abs(fract(strata)-.5));
  fcol *= (1.0 - .4 * pit) * (1. - .36 * stepEdge);
  fcol += smoothstep(0.84, 0.92, rNoise(q * 110.0 + 1.0)) * 0.1;
  fcol = mix(fcol, vec3(0.30, 0.16, 0.06), incl * 0.6);

  // Fissures trace the actual cutting planes of stressed caps. Their length
  // grows from the blow across the outside until the two surfaces separate.
  float fissure = 0.;
  float lip = 0.;
  for (int i=0; i<4; ++i) {
    vec4 stress = uStress[i];
    if (stress.w <= 0.) continue;
    float d = dot(uSplit[i].xyz, q) + uSplit[i].w;
    d += .025*(fine-.5) + .005*(grain-.5);
    float reach = stress.w * .29 + .17;
    float width = .002 + stress.w*.005;
    float mask = 1.-smoothstep(.6*reach, reach, length(q-stress.xyz));
    fissure = max(fissure, mask*(1.-smoothstep(.0, width, abs(d))));
    lip = max(lip, mask*(1.-smoothstep(.0, width, abs(d-width))));
  }
  wcol = wcol*(1.-fissure*.93) + lip*.057;
  // Relief from the same fields, so the pits and grain take the light.
  float hgt = (0.22 * fine + grain * mix(0.16, 0.5, fresh) - pit * 0.8 - fissure) * 0.0035;
  vec3 sx = dFdx(-vViewPosition);
  vec3 sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal);
  vec3 r2 = cross(normal, sx);
  float det = dot(sx, r1);
  vec3 grad = sign(det) * (dFdx(hgt) * r1 + dFdy(hgt) * r2);
  normal = normalize(abs(det) * normal - grad);

  diffuseColor.rgb = mix(wcol, fcol, fresh);
  roughnessFactor = clamp(mix(0.93, 0.98, fresh) - incl * 0.25, 0.6, 1.0);
}
`;

interface Piece {
  mesh: THREE.Mesh;
  volume: number;
  splitPlane: THREE.Vector4;
  stress: THREE.Vector4;
  geo: THREE.BufferGeometry;
  /** Hull vertices and face normals, centred on the centre of mass. */
  verts: Float32Array;
  normals: Float32Array;
  areas: Float32Array;
  c: THREE.Vector3;
  anchor: THREE.Vector3; // cut-face middle relative to c
  rad: number;
  invI: number;
  big: boolean;
  state: number;
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  target: THREE.Quaternion;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  timer: number;
  age: number;
  calm: number;
  landed: boolean;
  restY: number;
}

export default {
  id: 'rock',
  label: 'Rock',
  order: 4,
  create(ctx) {
    const { scene, size, half, feel } = ctx;

    // Hard and heavy: no squash, a dead thud, slow to start and slow to stop. The mass divides
    // the grab, the phone's push and every source of spin; grabResponse then brings the pull of
    // a drag back to about 60% of the soft cube's (1.5 / 2.5), or it could not be thrown at all.
    feel.squash = 0;
    feel.stretch = 0;
    feel.maxStrain = 0.0001;
    feel.restitution = 0.2;
    feel.posFreq = 2.0;
    feel.posDamp = 0.4;
    feel.rotFreq = 1.7;
    feel.rotDamp = 0.7;
    feel.wallFriction = 0.95;
    feel.sink = 0;
    feel.mass = 2.5;
    feel.grabResponse = 1.5;

    const color = new THREE.Color(0x34363c);
    const rnd = makeRnd(977);
    const tmpM = new THREE.Matrix4();
    const tmpP = new THREE.Vector3();
    const tmpS = new THREE.Vector3();
    const tmpQ = new THREE.Quaternion();
    const tmpQ2 = new THREE.Quaternion();
    const tmpV = new THREE.Vector3();
    const tmpV2 = new THREE.Vector3();
    const down = new THREE.Vector3(0, -1, 0);

    // ---------------------------------------------------------------- the rock
    const shape = fracture(size);
    const material = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
    const splitPlanes = Array.from({ length: 4 }, () => new THREE.Vector4());
    const stressPoints = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0));
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uSplit = { value: splitPlanes };
      shader.uniforms.uStress = { value: stressPoints };
      shader.uniforms.uInv = { value: 1 / size };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${ROCK_VERT_PARS}`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = aRock;\nvInfo = aInfo;\nvRidge1 = aRidge1;\nvRidge2 = aRidge2;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${ROCK_FRAG_PARS}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${ROCK_FRAG_BODY}`);
    };
    material.customProgramCacheKey = () => 'soft-cube-rock-basalt';

    const object = new THREE.Group();
    const coreGeo = polyGeometry(shape.core, [0, 0, 0], size, shape.ridges, shape.tone);
    const core = new THREE.Mesh(coreGeo, material);
    object.add(core);

    const pieces: Piece[] = [];
    let maxVerts = 0;
    for (const s of shape.pieces.slice(0, MAX_PIECES)) {
      const geo = polyGeometry(s.poly, s.c, size, shape.ridges, shape.tone);
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(s.c[0], s.c[1], s.c[2]);
      object.add(mesh);
      const seen = new Set<string>();
      const verts: number[] = [];
      let rad = 0;
      for (const f of s.poly) {
        for (const p of f.pts) {
          const k = `${Math.round(p[0] * 1e4)},${Math.round(p[1] * 1e4)},${Math.round(p[2] * 1e4)}`;
          if (seen.has(k)) continue;
          seen.add(k);
          verts.push(p[0] - s.c[0], p[1] - s.c[1], p[2] - s.c[2]);
          rad = Math.max(rad, Math.hypot(p[0] - s.c[0], p[1] - s.c[1], p[2] - s.c[2]));
        }
      }
      maxVerts = Math.max(maxVerts, verts.length / 3);
      const cap = s.poly[s.poly.length - 1];
      pieces.push({
        volume: s.vol,
        splitPlane: new THREE.Vector4(...cap.n, -dot3(cap.n, cap.pts[0])/size),
        stress: new THREE.Vector4(0, 0, 0, 0),
        mesh,
        geo,
        verts: new Float32Array(verts),
        normals: new Float32Array(s.poly.flatMap((f) => f.n)),
        areas: new Float32Array(s.poly.map(f => stableFace(f, s) ? faceArea(f) : 0)),
        c: new THREE.Vector3(s.c[0], s.c[1], s.c[2]),
        anchor: new THREE.Vector3(s.anchor[0] - s.c[0], s.anchor[1] - s.c[1], s.anchor[2] - s.c[2]),
        rad,
        invI: 1 / (0.22 * rad * rad),
        big: s.big,
        state: P_ATTACHED,
        pos: new THREE.Vector3(),
        quat: new THREE.Quaternion(),
        target: new THREE.Quaternion(),
        vel: new THREE.Vector3(),
        spin: new THREE.Vector3(),
        timer: 0,
        age: 0,
        calm: 0,
        landed: false,
        restY: 0,
      });
    }
    const initialVolume = pieces.reduce((v, pc) => v + pc.volume, measure(shape.core).vol);
    let remainingMass = feel.mass;
    const updateFractures = () => {
      let detachedVolume = 0;
      for (const stress of stressPoints) stress.w = 0;
      for (const pc of pieces) {
        if (pc.state !== P_ATTACHED) {
          detachedVolume += pc.volume * (pc.state === P_GROWING ? 1 - pc.mesh.scale.x ** 3 : 1);
          continue;
        }
        if (!pc.stress.w) continue;
        let weakest = 0;
        for (let i=1; i<stressPoints.length; ++i) {
          if (stressPoints[i].w < stressPoints[weakest].w) weakest = i;
        }
        if (pc.stress.w > stressPoints[weakest].w) {
          stressPoints[weakest].copy(pc.stress);
          splitPlanes[weakest].copy(pc.splitPlane);
        }
      }
      // Lost volume changes the response to the next tilt and drag.
      remainingMass = 2.5 * (1 - detachedVolume / initialVolume);
    };
    const wv = new Float32Array(Math.max(1, maxVerts) * 3); // a piece's vertices, turned into the room
    let piecesOff = 0;
    let sinceHit = 0;
    let regenBusy = false;

    // A plane only needs a support point, even for a rock with cavities.
    // Cache core and attached vertices contiguously, rebuilding only when a
    // fragment leaves or grows. No face scans or allocations per physics step.
    const corePoints = new Map<string, P3>();
    for (const f of shape.core) for (const p of f.pts) corePoints.set(p.join(','), p);
    const hull = new Float32Array(corePoints.size * 3 + pieces.reduce((n, pc) => n + pc.verts.length, 0));
    let coreEnd = 0;
    for (const p of corePoints.values()) {
      hull.set(p, coreEnd);
      coreEnd += 3;
    }
    let hullEnd = coreEnd;
    let hullDirty = true;
    const shapeSupport = (direction: THREE.Vector3, local: THREE.Vector3) => {
      if (hullDirty) {
        hullEnd = coreEnd;
        for (const pc of pieces) {
          if (pc.state !== P_ATTACHED && pc.state !== P_GROWING) continue;
          const { position, scale } = pc.mesh;
          for (let i = 0; i < pc.verts.length; i += 3) {
            hull[hullEnd++] = position.x + scale.x * pc.verts[i];
            hull[hullEnd++] = position.y + scale.y * pc.verts[i + 1];
            hull[hullEnd++] = position.z + scale.z * pc.verts[i + 2];
          }
        }
        hullDirty = false;
      }
      const { x, y, z } = direction;
      let best = -Infinity, index = 0;
      for (let i = 0; i < hullEnd; i += 3) {
        const d = x * hull[i] + y * hull[i + 1] + z * hull[i + 2];
        if (d > best) { best = d; index = i; }
      }
      local.fromArray(hull, index);
    };

    // ---------------------------------------------------------------- chips and grit
    const POOL = CHIP_POOL[ctx.quality];
    let chipCap: number = POOL;
    const chipGeo = shardGeometry(11);
    const chipMaterial = new THREE.MeshStandardMaterial({ color: 0x3b3c40, roughness: 0.92, metalness: 0, flatShading: true });
    const chips = new THREE.InstancedMesh(chipGeo, chipMaterial, POOL);
    chips.frustumCulled = false;
    chips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    chips.count = 0;
    scene.add(chips);
    const cState = new Uint8Array(POOL);
    const cPos = new Float32Array(POOL * 3);
    const cVel = new Float32Array(POOL * 3);
    const cSpin = new Float32Array(POOL * 3);
    const cQuat = new Float32Array(POOL * 4);
    const cRad = new Float32Array(POOL);
    const cFlat = new Float32Array(POOL).fill(1);
    const cTimer = new Float32Array(POOL);
    const cAge = new Float32Array(POOL);
    let chipCursor = 0;
    let debrisLive = false; // anything off the cube at all
    let debrisDirty = false; // … and its instances need writing even though nothing is moving

    // Blob shadows that ground the pieces and chips.
    const MAX_SHADOWS = POOL + MAX_PIECES;
    const shadowGeo = new THREE.PlaneGeometry(1, 1);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowAlpha = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SHADOWS), 1);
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
    const shadows = new THREE.InstancedMesh(shadowGeo, shadowMaterial, MAX_SHADOWS);
    shadows.frustumCulled = false;
    shadows.renderOrder = 1;
    shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    shadows.count = 0;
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
    const spawnChip = (
      px: number, py: number, pz: number, vx: number, vy: number, vz: number, r: number, flat: number,
    ) => {
      let i = -1;
      for (let k = 0; k < chipCap; k++) {
        const c = (chipCursor + k) % chipCap;
        if (cState[c] === DEAD) { i = c; break; }
      }
      if (i < 0) {
        // Full: take one already on its way out, else the one lying still longest. Never one in flight.
        let best = Infinity;
        for (let c = 0; c < chipCap; c++) {
          if (cState[c] === FADING) { i = c; break; }
          if (cState[c] === RESTING && cTimer[c] < best) { best = cTimer[c]; i = c; }
        }
      }
      if (i < 0) return;
      chipCursor = (i + 1) % chipCap;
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
      debrisLive = true;
    };

    /** Break piece `pc` off the cube: the same mesh, from exactly where it is, now on its own. */
    const detach = (pc: Piece, body: SoftBody, hit: Hit) => {
      const n = hit.normal;
      pc.state = P_FLYING;
      pc.stress.w = 0;
      hullDirty = true;
      pc.pos.copy(pc.c).applyQuaternion(body.quat).add(body.pos);
      pc.quat.copy(body.quat);
      pc.mesh.scale.setScalar(1);
      scene.add(pc.mesh); // re-parents it out of the cube
      pc.mesh.position.copy(pc.pos);
      pc.mesh.quaternion.copy(pc.quat);
      // It leaves along the wall, away from the cube's middle, carried by the slide of the hit.
      tmpV.copy(pc.pos).sub(body.pos);
      tmpV.addScaledVector(n, -tmpV.dot(n));
      if (tmpV.lengthSq() < 1e-5) tmpV.copy(hit.tangent);
      if (tmpV.lengthSq() < 1e-5) tmpV.set(n.y, n.z, n.x);
      tmpV.normalize();
      const sp = Math.min(hit.speed, 8);
      const heavy = pc.big ? 0.8 : 1.15;
      pc.vel.copy(hit.tangent).multiplyScalar(0.5)
        .addScaledVector(n, (0.35 + 0.14 * sp) * heavy)
        .addScaledVector(tmpV, (0.55 + 0.2 * sp) * heavy);
      pc.vel.y += 0.45 + 0.4 * rnd();
      // … rolling the way it is going.
      pc.spin.copy(n).cross(tmpV).multiplyScalar((1.5 + sp * 0.9) * heavy);
      pc.spin.x += (rnd() - 0.5) * 2; pc.spin.y += (rnd() - 0.5) * 2; pc.spin.z += (rnd() - 0.5) * 2;
      pc.age = 0;
      pc.calm = 0;
      pc.landed = false;
      piecesOff++;
      debrisLive = true;
    };

    // Use the actual triangle surface in unbroken cube space. A thin wedge can
    // touch the wall even when its centre is farther away than another piece.
    const triangle = new THREE.Triangle();
    const nearestPiece = (lp: THREE.Vector3, tier: number): Piece | null => {
      let best: Piece | null = null;
      const radius = size * (tier === 4 ? .44 : tier === 3 ? .32 : .24);
      let bestScore = Infinity;
      for (const pc of pieces) {
        if (pc.state !== P_ATTACHED) continue;
        if (pc.c.distanceToSquared(lp) > (pc.rad + radius) ** 2) continue;
        const positions = pc.geo.getAttribute('aRock');
        let dist2 = Infinity;
        for (let i = 0; i < positions.count; i += 3) {
          triangle.a.fromBufferAttribute(positions, i);
          triangle.b.fromBufferAttribute(positions, i + 1);
          triangle.c.fromBufferAttribute(positions, i + 2);
          triangle.closestPointToPoint(lp, tmpV);
          dist2 = Math.min(dist2, tmpV.distanceToSquared(lp));
          if (dist2 < 1e-12) break;
        }
        if (dist2 > radius * radius) continue;
        const score = Math.sqrt(dist2) + (tier >= 3 && !pc.big ? size * .09 : 0) - pc.stress.w * size * .06;
        if (score < bestScore) { bestScore = score; best = pc; }
      }
      return best;
    };

    const cooldown = new Float32Array(6); // per surface, in SURFACES order

    const impact = (frame: SkinFrame, hit: Hit) => {
      const { normal: n, point: p, speed } = hit;
      if (speed < 0.3) return;
      const si = SURFACES.indexOf(hit.surface);
      if (si < 0 || hit.surface === 'z+') return; // the open front makes no marks
      // One wall cannot be hit twice in the same breath (the opposite wall still can).
      if (cooldown[si] > 0) return;
      cooldown[si] = 0.15;
      // 0 thud · 1 dust and a couple of chips · 2 a small fracture · 3 a real piece · 4 several.
      // Damage follows the speed into the wall. The steps sit lower than they would for a light
      // cube: at mass 2.5 a quick drag lands at about 1.5-2.5 and only a real fling passes 4.
      const tier = speed < 0.7 ? 0 : speed < 1.25 ? 1 : speed < 2 ? 2 : speed < 3.8 ? 3 : 4;
      const power = Math.min(1, speed / 4.4);
      if (tier > 0) sinceHit = 0;
      // Two tangents of the (axis-aligned) wall.
      const t1x = n.y, t1y = n.z, t1z = n.x;
      const t2x = n.y * t1z - n.z * t1y, t2y = n.z * t1x - n.x * t1z, t2z = n.x * t1y - n.y * t1x;
      const slide = hit.tangent;

      // Powder shears off in two uneven fans along the sliding direction.
      {
        const count = [2, 5, 8, 12, 18][tier];
        const start = Math.atan2(slide.x*t2x+slide.y*t2y+slide.z*t2z,
          slide.x*t1x+slide.y*t1y+slide.z*t1z) + rnd()*.6;
        const strong = tier === 4 ? 1.5 : 1;
        for (let k = 0; k < count; k++) {
          const i = dustCursor;
          dustCursor = (dustCursor + 1) % MAX_DUST;
          const a = start + (k % 3 === 0 ? Math.PI : 0) + (rnd()-.5)*2.1;
          const ca = Math.cos(a), sa = Math.sin(a);
          const dx = t1x * ca + t2x * sa, dy = t1y * ca + t2y * sa, dz = t1z * ca + t2z * sa;
          const off = size * (.03 + .17 * rnd());
          const out = (0.3 + speed * 0.32) * (0.7 + rnd() * 0.6) * strong;
          const away = (0.05 + rnd() * 0.12) * strong;
          dPos[i * 3] = p.x + n.x * 0.05 + dx * off;
          dPos[i * 3 + 1] = p.y + n.y * 0.05 + dy * off;
          dPos[i * 3 + 2] = p.z + n.z * 0.05 + dz * off;
          dVel[i * 3] = dx * out + n.x * away + slide.x * 0.12;
          dVel[i * 3 + 1] = dy * out + n.y * away + slide.y * 0.12;
          dVel[i * 3 + 2] = dz * out + n.z * away + slide.z * 0.12;
          dScale[i] = (0.8 + rnd() * 0.4) * (0.45 + 0.75 * power) * strong;
          dAlpha0[i] = (0.4 + rnd() * 0.14) * (0.35 + 0.65 * power);
          dParam[i * 3 + 2] = Math.pow(0.3 + rnd() * 0.2, 1.5);
          dAge[i] = 0;
          dLife[i] = 0.55 + rnd() * 0.25 + 0.2 * (strong - 1);
        }
        dustLive = true;
        dust.visible = true;
      }
      if (tier === 0) return;

      // Garnish: small chips and grit from the point of contact.
      const nChips = [0, 2 + (rnd() < 0.5 ? 1 : 0), 5 + Math.floor(rnd() * 3), 8 + Math.floor(rnd() * 3), 12 + Math.floor(rnd() * 3)][tier];
      const nGrit = [0, 2, 4, 6, 8][tier];
      for (let k = 0; k < nChips + nGrit; k++) {
        const grit = k >= nChips;
        const r = size * (grit ? 0.006 + rnd() * 0.006 : 0.013 + rnd() * 0.016);
        const flat = 0.55 + rnd() * 0.45;
        const a = rnd() * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const off = size * (0.03 + 0.14 * rnd());
        const out = (0.4 + speed * 0.4) * (k<3 ? 1.78 : 0.35 + rnd() * 0.9);
        const away = 0.3 + speed * (0.15 + rnd() * 0.35);
        const dx = t1x * ca + t2x * sa, dy = t1y * ca + t2y * sa, dz = t1z * ca + t2z * sa;
        spawnChip(
          p.x + n.x * (r + 0.012) + dx * off,
          p.y + n.y * (r + 0.012) + dy * off,
          p.z + n.z * (r + 0.012) + dz * off,
          dx * out + n.x * away + slide.x * 0.35,
          dy * out + n.y * away + slide.y * 0.35 + 0.4 + 0.7 * rnd(),
          dz * out + n.z * away + slide.z * 0.35,
          r,
          flat,
        );
      }

      // The real damage: the piece (or pieces) of the cube nearest the corner that struck.
      let bigOff = false;
      if (tier >= 2) {
        const want = tier === 4 ? 2 + (rnd() < 0.5 ? 1 : 0) : 1;
        for (let k = 0; k < want; k++) {
          const pc = nearestPiece(hit.localPoint, tier);
          if (!pc) break;
          detach(pc, frame.body, hit);
          bigOff = bigOff || pc.big;
        }
      }

      // Lighter knocks pre-crack the nearest joint. A heavy blow propagates
      // pressure into a surviving neighbour, priming it for the next impact.
      const joint = nearestPiece(hit.localPoint, tier);
      if (joint) {
        const strength = joint.stress.w + Math.min(.76, speed * .33);
        const p = hit.localPoint;
        joint.stress.set(p.x/size, p.y/size, p.z/size, strength);
        if (strength >= 1 && tier < 3) {
          detach(joint, frame.body, hit);
          bigOff ||= joint.big;
        } else joint.stress.w = Math.min(.99, strength);
      }

      // The room feels a substantial hit, and a little more when a big piece lets go.
      if (tier >= 2) ctx.shake(Math.min(1, (speed - 1.2) / 6 + (bigOff ? 0.12 : 0)));

      // A chip on the wall.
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
      const s = size * (0.3 + 0.3 * power) * (0.92 + rnd() * 0.16);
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
      decalStrength[di] = (onFloor ? 0.3 : 0.4) + 0.5 * power;
      d.scale.set(s * 1.25 * decalFlip[di], s * 1.25, 1);
      d.material.opacity = 1;
      d.visible = true;
    };

    // ---------------------------------------------------------------- pieces as rigid bodies
    /** Turn a piece's vertices into the room (relative to its centre); returns the lowest y. */
    const turnVerts = (pc: Piece, q: THREE.Quaternion): number => {
      let low = Infinity;
      const v = pc.verts;
      for (let i = 0; i < v.length; i += 3) {
        tmpV2.set(v[i], v[i + 1], v[i + 2]).applyQuaternion(q);
        wv[i] = tmpV2.x; wv[i + 1] = tmpV2.y; wv[i + 2] = tmpV2.z;
        if (tmpV2.y < low) low = tmpV2.y;
      }
      return low;
    };

    /** One step of a convex piece against the room's six planes: impulses at its deepest corner. */
    const stepPiece = (pc: Piece, h: number): boolean => {
      const { pos, vel, spin, quat } = pc;
      vel.y -= GRAVITY * h;
      pos.addScaledVector(vel, h);
      const w = spin.length();
      if (w > 1e-4) {
        tmpV.copy(spin).multiplyScalar(1 / w);
        tmpQ2.setFromAxisAngle(tmpV, Math.min(w, 30) * h);
        quat.premultiply(tmpQ2).normalize();
      }
      turnVerts(pc, quat);
      const count = pc.verts.length;
      let grounded = false;
      for (let pl = 0; pl < 6; pl++) {
        const a = pl >> 1;
        const s = pl & 1 ? -1 : 1;
        const lim = a === 0 ? half.x : a === 1 ? half.y : half.z;
        const c = a === 0 ? pos.x : a === 1 ? pos.y : pos.z;
        let pen = 0, at = -1;
        for (let i = 0; i < count; i += 3) {
          const d = s * (c + wv[i + a]) - lim;
          if (d > pen) { pen = d; at = i; }
        }
        if (at < 0) continue;
        const rx = wv[at], ry = wv[at + 1], rz = wv[at + 2];
        const nx = a === 0 ? -s : 0, ny = a === 1 ? -s : 0, nz = a === 2 ? -s : 0;
        // Velocity of that corner.
        let px = vel.x + spin.y * rz - spin.z * ry;
        let py = vel.y + spin.z * rx - spin.x * rz;
        let pz = vel.z + spin.x * ry - spin.y * rx;
        const vn = px * nx + py * ny + pz * nz;
        const floor = pl === 3;
        if (vn < 0) {
          const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx; // r × n
          const e = vn < -1.2 ? 0.22 : 0;
          const jn = (-(1 + e) * vn) / (1 + pc.invI * (cx * cx + cy * cy + cz * cz));
          vel.x += nx * jn; vel.y += ny * jn; vel.z += nz * jn;
          spin.x += pc.invI * cx * jn; spin.y += pc.invI * cy * jn; spin.z += pc.invI * cz * jn;
          if (floor && !pc.landed) {
            pc.landed = true;
            if (vn < -.6) ctx.cue?.('stoneFall',pc.pos.x,Math.min(1,-vn*(pc.big ? .22 : .13)));
            if (pc.big && vn < -1.5) ctx.shake(0.1);
          }
          // Friction at the same corner.
          px = vel.x + spin.y * rz - spin.z * ry;
          py = vel.y + spin.z * rx - spin.x * rz;
          pz = vel.z + spin.x * ry - spin.y * rx;
          const pn = px * nx + py * ny + pz * nz;
          px -= nx * pn; py -= ny * pn; pz -= nz * pn;
          const vt = Math.hypot(px, py, pz);
          if (vt > 1e-5) {
            px /= vt; py /= vt; pz /= vt;
            const tx = ry * pz - rz * py, ty = rz * px - rx * pz, tz = rx * py - ry * px; // r × t
            const jt = Math.min(0.6 * jn, vt / (1 + pc.invI * (tx * tx + ty * ty + tz * tz)));
            vel.x -= px * jt; vel.y -= py * jt; vel.z -= pz * jt;
            spin.x -= pc.invI * tx * jt; spin.y -= pc.invI * ty * jt; spin.z -= pc.invI * tz * jt;
          }
        }
        if (a === 0) pos.x -= s * pen; else if (a === 1) pos.y -= s * pen; else pos.z -= s * pen;
        if (floor) grounded = true;
      }
      if (grounded) {
        const k = Math.exp(-2.2 * h);
        vel.x *= k; vel.z *= k;
        spin.multiplyScalar(Math.exp(-3 * h));
      }
      return grounded;
    };

    /** Choose the face it will lie on: the broadest one already facing the floor. */
    const beginSettle = (pc: Piece) => {
      let best = -Infinity, bi = 0, maxArea = 0;
      for (let k = 0; k < pc.areas.length; k++) maxArea = Math.max(maxArea, pc.areas[k]);
      for (let k = 0; k < pc.areas.length; k++) {
        if (pc.areas[k] === 0) continue;
        tmpV.set(pc.normals[k * 3], pc.normals[k * 3 + 1], pc.normals[k * 3 + 2]).applyQuaternion(pc.quat);
        const score = -tmpV.y * (0.55 + 0.45 * (pc.areas[k] / maxArea));
        if (score > best) { best = score; bi = k; }
      }
      tmpV.set(pc.normals[bi * 3], pc.normals[bi * 3 + 1], pc.normals[bi * 3 + 2]).applyQuaternion(pc.quat);
      pc.target.setFromUnitVectors(tmpV, down).multiply(pc.quat).normalize();
      pc.state = P_SETTLING;
      pc.timer = 0;
      pc.vel.y = 0;
      pc.spin.set(0, 0, 0);
    };

    const seatPiece = (pc: Piece) => {
      pc.restY = -half.y - turnVerts(pc, pc.quat) + 0.001;
      const scale = pc.mesh.scale.x;
      pc.pos.y = -half.y + (pc.restY + half.y) * scale;
      // Long, thin wedges can reach well past the centre of their shadow.
      for (let i = 0; i < pc.verts.length; i += 3) {
        const x = wv[i] * scale, z = wv[i + 2] * scale;
        pc.pos.x = Math.max(-half.x - x, Math.min(half.x - x, pc.pos.x));
        pc.pos.z = Math.max(-half.z - z, Math.min(half.z - z, pc.pos.z));
      }
    };

    /** Returns true while the piece is still moving. */
    const updatePiece = (pc: Piece, dt: number, body: SoftBody): boolean => {
      const st = pc.state;
      if (st === P_ATTACHED) return false;
      pc.age += dt;
      if (st === P_FLYING) {
        const steps = Math.max(1, Math.min(10, Math.ceil(dt * 120)));
        const h = dt / steps;
        let grounded = false;
        for (let k = 0; k < steps; k++) grounded = stepPiece(pc, h);
        if (grounded && pc.vel.lengthSq() < 0.16 && pc.spin.lengthSq() < 7) pc.calm += dt;
        else pc.calm = 0;
        if (pc.calm > 0.1 || pc.age > 6) beginSettle(pc);
      } else if (st === P_SETTLING) {
        // Ease onto the chosen face, sliding to a stop, always flush: its lowest corner is on the floor.
        pc.timer += dt;
        const t = Math.min(1, pc.timer / SETTLE_TIME);
        pc.quat.slerp(pc.target, Math.min(1, (dt / SETTLE_TIME) * 2.5 + (t >= 1 ? 1 : 0)));
        const k = Math.exp(-7 * dt);
        pc.vel.x *= k; pc.vel.z *= k;
        pc.pos.x += pc.vel.x * dt; pc.pos.z += pc.vel.z * dt;
        seatPiece(pc);
        if (t >= 1) { pc.state = P_RESTING; debrisDirty = true; }
      } else if (st === P_RESTING) {
        return false;
      } else if (st === P_SHRINKING) {
        // Sinks away where it lies …
        pc.timer += dt;
        const t = Math.min(1, pc.timer / SHRINK_TIME);
        const s = 1 - t * t;
        pc.mesh.scale.setScalar(Math.max(s, 1e-3));
        pc.pos.y = -half.y + (pc.restY + half.y) * s;
        if (t >= 1) {
          pc.state = P_GROWING;
          hullDirty = true;
          pc.timer = 0;
          object.add(pc.mesh);
          pc.mesh.quaternion.identity();
          pc.mesh.scale.setScalar(1e-3);
          pc.mesh.position.copy(pc.c).add(pc.anchor);
          piecesOff--;
          return true;
        }
      } else {
        // … and grows back out of its cavity on the cube.
        hullDirty = true;
        pc.timer += dt;
        const t = Math.min(1, pc.timer / GROW_TIME);
        const s = t * t * (3 - 2 * t);
        pc.mesh.scale.setScalar(Math.max(s, 1e-3));
        pc.mesh.position.copy(pc.c).addScaledVector(pc.anchor, 1 - s);
        if (t >= 1) {
          pc.state = P_ATTACHED;
          pc.mesh.position.copy(pc.c);
          pc.mesh.scale.setScalar(1);
          regenBusy = false;
        }
        return true;
      }
      pc.mesh.position.copy(pc.pos);
      pc.mesh.quaternion.copy(pc.quat);
      void body;
      return true;
    };

    /** Left alone (or once the floor is crowded), the oldest fallen piece goes back. */
    const regenerate = () => {
      if (regenBusy || piecesOff === 0) return;
      if (sinceHit < REGEN_IDLE && piecesOff <= REGEN_CROWD) return;
      let oldest: Piece | null = null;
      for (const pc of pieces) {
        if (pc.state !== P_RESTING) continue;
        if (!oldest || pc.age > oldest.age) oldest = pc;
      }
      if (!oldest) return;
      oldest.state = P_SHRINKING;
      oldest.timer = 0;
      regenBusy = true;
    };

    const writeShadow = (n: number, x: number, z: number, s: number, alpha: number) => {
      tmpP.set(x, -half.y + SURFACE_GAP, z);
      tmpQ.identity();
      tmpS.set(s, 1, s);
      shadows.setMatrixAt(n, tmpM.compose(tmpP, tmpQ, tmpS));
      shadowAlpha.array[n] = alpha;
    };

    const updateDebris = (dt: number, body: SoftBody) => {
      const floor = -half.y;
      let moving = debrisDirty;
      let live = 0; // chip instances
      let sh = 0; // shadow instances
      debrisDirty = false;
      for (let i = 0; i < POOL; i++) {
        const st = cState[i];
        if (st === DEAD) continue;
        const i3 = i * 3, i4 = i * 4;
        const r = cRad[i];
        const seat = r * 0.5 * (0.5 + 0.5 * cFlat[i]); // how high its centre sits when lying on the floor
        let scale = 1;
        cAge[i] += dt;
        if (st === FLYING) {
          moving = true;
          let vx = cVel[i3], vy = cVel[i3 + 1], vz = cVel[i3 + 2];
          vy -= GRAVITY * dt;
          let x = cPos[i3] + vx * dt, y = cPos[i3 + 1] + vy * dt, z = cPos[i3 + 2] + vz * dt;
          let grounded = false;
          if (y < floor + seat) {
            y = floor + seat;
            if (vy < -0.7) {
              if (vy < -1.35) ctx.cue?.('gravel',x,Math.min(.68,-vy*.12));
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
              cTimer[i] = 4 + (i % 7) * 0.5;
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
            tmpV.set(wx / w, wy / w, wz / w);
            tmpQ2.setFromAxisAngle(tmpV, Math.min(w, 40) * dt);
            tmpQ.set(cQuat[i4], cQuat[i4 + 1], cQuat[i4 + 2], cQuat[i4 + 3]).premultiply(tmpQ2).normalize();
            cQuat[i4] = tmpQ.x; cQuat[i4 + 1] = tmpQ.y; cQuat[i4 + 2] = tmpQ.z; cQuat[i4 + 3] = tmpQ.w;
          }
        } else if (st === RESTING) {
          cTimer[i] -= dt;
          if (cTimer[i] <= 0) { cState[i] = FADING; cTimer[i] = FADE_TIME; }
        } else {
          moving = true;
          cTimer[i] -= dt;
          const t = Math.max(0, cTimer[i] / FADE_TIME);
          scale = t * t * (3 - 2 * t);
          if (cTimer[i] <= 0) { cState[i] = DEAD; continue; }
        }
        const height = Math.max(0, cPos[i3 + 1] - (floor + seat));
        tmpP.set(cPos[i3], cPos[i3 + 1] - (1 - scale) * seat, cPos[i3 + 2]);
        tmpQ.set(cQuat[i4], cQuat[i4 + 1], cQuat[i4 + 2], cQuat[i4 + 3]);
        tmpS.set(r * scale, r * scale * cFlat[i], r * scale);
        chips.setMatrixAt(live++, tmpM.compose(tmpP, tmpQ, tmpS));
        // Shadow: tight and dark when it lies on the floor, wide and faint in the air.
        writeShadow(sh++, cPos[i3], cPos[i3 + 2], r * (4.6 + height * 6) * scale, 0.4 * scale * Math.max(0, 1 - height / 0.7));
      }
      for (const pc of pieces) {
        if (pc.state === P_ATTACHED) continue;
        if (updatePiece(pc, dt, body)) moving = true;
        if (pc.state === P_GROWING || pc.state === P_ATTACHED) continue;
        const height = Math.max(0, pc.pos.y - pc.rad * 0.5 - floor);
        const s = pc.mesh.scale.x;
        writeShadow(sh++, pc.pos.x, pc.pos.z, pc.rad * (2.9 + height * 2.5) * s, 0.5 * s * Math.max(0, 1 - height / 0.9));
      }
      // Dead instances cost nothing: only the live ones are drawn, and a floor of debris lying
      // still is not uploaded again.
      if (moving || chips.count !== live || shadows.count !== sh) {
        chips.count = live;
        shadows.count = sh;
        chips.instanceMatrix.needsUpdate = true;
        shadows.instanceMatrix.needsUpdate = true;
        shadowAlpha.needsUpdate = true;
      }
      debrisLive = live > 0 || piecesOff > 0 || regenBusy;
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
        dVel[i3] *= drag; dVel[i3 + 1] = dVel[i3 + 1] * drag - dt*.68; dVel[i3 + 2] *= drag;
        dPos[i3] += dVel[i3] * dt; dPos[i3 + 1] += dVel[i3 + 1] * dt; dPos[i3 + 2] += dVel[i3 + 2] * dt;
        const g = 1 - Math.min(1, dAge[i] / 0.6);
        dParam[i3] = dScale[i] * (0.08 + 0.2 * (1 - g * g));
        dParam[i3 + 1] = dAlpha0[i] * (1 - t);
      }
      dPosAttr.needsUpdate = true;
      dParamAttr.needsUpdate = true;
      dustLive = any;
      dust.visible = any;
    };

    return {
      object,
      color,
      fixedUpdate({ body }) {
        body.shapeSupport = shapeSupport;
        feel.mass = remainingMass;
      },
      update(frame) {
        const dt = frame.dt;
        const body = frame.body;
        chipCap = Math.min(POOL, CHIP_POOL[frame.quality]);
        sinceHit += dt;
        for (let a = 0; a < 6; a++) cooldown[a] = Math.max(0, cooldown[a] - dt);
        for (let h = 0; h < body.hits.length; h++) impact(frame, body.hits[h]);
        regenerate();
        if (debrisLive) updateDebris(dt, body);
        if (dustLive) updateDust(dt);
        updateFractures();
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
      },
      resize(room) {
        // Marks belong to walls that have just moved: drop them. Whatever lies on the floor is
        // put back on the new floor, inside the new walls.
        for (let i = 0; i < MAX_DECALS; i++) {
          decalLife[i] = 0;
          decals[i].visible = false;
        }
        for (let i = 0; i < POOL; i++) {
          if (cState[i] !== RESTING && cState[i] !== FADING) continue;
          const r = cRad[i];
          cPos[i * 3] = Math.max(-room.x + r, Math.min(room.x - r, cPos[i * 3]));
          cPos[i * 3 + 2] = Math.max(-room.z + r, Math.min(room.z - r, cPos[i * 3 + 2]));
          cPos[i * 3 + 1] = -room.y + r * 0.5 * (0.5 + 0.5 * cFlat[i]);
        }
        for (const pc of pieces) {
          if (pc.state !== P_RESTING && pc.state !== P_SETTLING && pc.state !== P_SHRINKING) continue;
          seatPiece(pc);
          pc.mesh.position.copy(pc.pos);
        }
        debrisDirty = true;
      },
      dispose() {
        for (const pc of pieces) {
          pc.mesh.removeFromParent();
          pc.geo.dispose();
        }
        coreGeo.dispose();
        material.dispose();
        scene.remove(chips);
        chips.dispose();
        chipGeo.dispose();
        chipMaterial.dispose();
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
      },
    };
  },
} satisfies SkinDef;
