// Geometry for the dust bunny, all grown in code: a lopsided felted lump (drawn as shells),
// thousands of loose fibres round it (drawn as lines), and the things that got caught in it.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** Half extents of the felted core, room units. */
export const RADII = new THREE.Vector3(0.35, 0.26, 0.3);
/** Depth of the fuzz the shells are spread through. */
export const FUZZ = 0.15;
export const MAX_SHELLS = 16;
/** Line segments in one fibre. */
export const SEG = 8;

export function rng(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x: number, y: number, z: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(
    l(l(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx), l(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx), fy),
    l(l(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx), l(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx), fy),
    fz,
  );
}

const BULGE = new THREE.Vector3(0.8, -0.42, 0.3).normalize();
const DIMPLE = new THREE.Vector3(-0.5, 0.7, 0.45).normalize();
/** How far the felted core reaches along unit direction d: an ellipsoid nobody tidied up. */
export function lump(d: THREE.Vector3): number {
  const e = 1 / Math.sqrt((d.x / RADII.x) ** 2 + (d.y / RADII.y) ** 2 + (d.z / RADII.z) ** 2);
  const b = Math.max(0, d.dot(BULGE)), c = Math.max(0, d.dot(DIMPLE));
  return e * (0.94 + 0.7 * (noise(d.x * 1.5 + 4, d.y * 1.5, d.z * 1.5) - 0.5) + 0.3 * (noise(d.x * 3.9, d.y * 3.9 + 9, d.z * 3.9) - 0.5)
    + 0.36 * b * b * b - 0.2 * c * c);
}

/** The core, instanced once per shell (attribute aShell, 0 at the felt, 1 at the tips of the fuzz). */
export function coreGeometry(): THREE.InstancedBufferGeometry {
  const ico = new THREE.IcosahedronGeometry(1, 9);
  ico.deleteAttribute('uv');
  ico.deleteAttribute('normal');
  const base = mergeVertices(ico, 1e-4);
  ico.dispose();
  const pos = base.getAttribute('position') as THREE.BufferAttribute;
  const d = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    d.multiplyScalar(lump(d) * 0.8);
    pos.setXYZ(i, d.x, d.y, d.z);
  }
  base.computeVertexNormals();
  const geo = new THREE.InstancedBufferGeometry();
  geo.setIndex(base.getIndex());
  geo.setAttribute('position', pos);
  geo.setAttribute('normal', base.getAttribute('normal'));
  const shell = new Float32Array(MAX_SHELLS);
  geo.setAttribute('aShell', new THREE.InstancedBufferAttribute(shell, 1).setUsage(THREE.DynamicDrawUsage));
  geo.instanceCount = MAX_SHELLS;
  return geo;
}

// Colours are sRGB, as you would pick them; the shaders linearise.
const LINT: [number, number, number, number, number][] = [
  // r, g, b, alpha, share
  [0.47, 0.47, 0.48, 0.44, 0.5], // grey lint
  [0.58, 0.56, 0.53, 0.4, 0.17], // warmer, paler
  [0.9, 0.89, 0.87, 0.5, 0.12], // white cotton
  [0.1, 0.09, 0.08, 0.7, 0.05], // dark hair
  [0.22, 0.3, 0.52, 0.55, 0.06], // denim
  [0.64, 0.45, 0.26, 0.55, 0.06], // the dog
  [0.66, 0.22, 0.28, 0.55, 0.025], // a red jumper
  [0.27, 0.44, 0.32, 0.5, 0.015], // a green one
];

/**
 * `count` loose fibres as one indexed LineSegments geometry. Built in a shuffled order with the
 * long trailing hairs first, so drawing a prefix (setDrawRange) thins it evenly.
 * position: rest shape. color: rgba. aInfo: distance along the hair from its root (room units),
 * a per-hair seed, and 0..1 along the whole hair.
 */
export function fibreGeometry(count: number, random: () => number): THREE.BufferGeometry {
  const per = SEG + 1;
  const position = new Float32Array(count * per * 3);
  const color = new Float32Array(count * per * 4);
  const info = new Float32Array(count * per * 3);
  const index = new Uint32Array(count * SEG * 2);
  const d = new THREE.Vector3(), p = new THREE.Vector3(), dir = new THREE.Vector3(), axis = new THREE.Vector3(), out = new THREE.Vector3();
  let strand = 0;
  const rd = (v: THREE.Vector3) => {
    const u = random() * 2 - 1, a = random() * 6.2832, s = Math.sqrt(1 - u * u);
    return v.set(s * Math.cos(a), u, s * Math.sin(a));
  };

  /** One run of SEG segments. Returns where it ended so a long hair can carry on. */
  function run(len: number, from: number, whole: number, curl: number, lift: number, rgb: number[], alpha: number, seed: number) {
    const step = len / SEG;
    for (let s = 0; s <= SEG; s++) {
      const v = strand * per + s;
      position.set([p.x, p.y, p.z], v * 3);
      const along = from + s * step;
      info.set([along, seed, along / whole], v * 3);
      color.set([rgb[0], rgb[1], rgb[2], alpha], v * 4);
      if (s < SEG) index.set([v, v + 1], (strand * SEG + s) * 2);
      p.addScaledVector(dir, step);
      dir.applyAxisAngle(axis, curl * step);
      // Fibres wander, but the tangle as a whole pushes outward.
      dir.addScaledVector(out.copy(p).normalize(), lift * step).addScaledVector(rd(d), 5 * step).normalize();
    }
    p.addScaledVector(dir, -step); // back to the last vertex written
    strand++;
  }

  // A couple of long hairs that trail off it: three runs each, end to end.
  const hairs = Math.min(4, Math.floor(count / 400));
  for (let h = 0; h < hairs && strand + 3 <= count; h++) {
    d.set(random() - 0.5, -0.25 - random() * 0.5, random() - 0.3).normalize();
    p.copy(d).multiplyScalar(lump(d) * 0.75);
    dir.copy(d).addScaledVector(rd(axis), 0.5).normalize();
    rd(axis);
    const whole = 0.6 + random() * 0.45, seed = random();
    const rgb = h % 2 ? [0.5, 0.36, 0.2] : [0.05, 0.04, 0.04];
    for (let part = 0; part < 3; part++) run(whole / 3, (part * whole) / 3, whole, 3 + random() * 5, 2, rgb, 0.95, seed);
  }

  while (strand < count) {
    rd(d);
    const r = lump(d);
    let pick = random(), tint = LINT[0];
    for (const t of LINT) { if (pick < t[4]) { tint = t; break; } pick -= t[4]; }
    const dark = tint === LINT[3], wispy = random() < 0.15;
    // Most of it is short and matted into the surface; some stands off as a halo.
    const len = (wispy ? 0.18 + 0.3 * random() : 0.06 + 0.18 * random() * random()) * (dark ? 1.4 : 1);
    p.copy(d).multiplyScalar(r * (wispy ? 0.75 + 0.3 * random() : 0.7 + 0.46 * random()));
    rd(dir).addScaledVector(d, wispy ? 0.35 : 0.1).normalize();
    rd(axis);
    const tight = random() < 0.18;
    const curl = (tight ? 40 + 60 * random() : 7 + 22 * random()) * (random() < 0.5 ? -1 : 1);
    const shade = 0.75 + 0.5 * random();
    run(len, 0, len, curl, wispy ? 2.6 : 1.2, [tint[0] * shade, tint[1] * shade, tint[2] * shade], tint[3] * (0.6 + 0.6 * random()), random());
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(color, 4));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 3));
  return geo;
}

/**
 * What got caught in it: a red thread wound through, a scrap of blue, a curl of hair, crumbs,
 * a sequin and a strand of tinsel. One geometry; attribute aMat: 0 fibre, 1 crumb, 2 foil.
 */
export function caughtGeometry(random: () => number): THREE.BufferGeometry {
  const position: number[] = [], normal: number[] = [], color: number[] = [], mat: number[] = [], index: number[] = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  function add(geo: THREE.BufferGeometry, m: THREE.Matrix4 | null, rgb: number[], kind: number) {
    const base = position.length / 3;
    const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal');
    if (m) nm.getNormalMatrix(m);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      n.fromBufferAttribute(nor, i);
      if (m) { v.applyMatrix4(m); n.applyMatrix3(nm).normalize(); }
      position.push(v.x, v.y, v.z);
      normal.push(n.x, n.y, n.z);
      const s = kind === 1 ? 0.7 + 0.5 * random() : 1;
      color.push(rgb[0] * s, rgb[1] * s, rgb[2] * s);
      mat.push(kind);
    }
    const idx = geo.getIndex();
    if (idx) for (let i = 0; i < idx.count; i++) index.push(base + idx.getX(i));
    else for (let i = 0; i < pos.count; i++) index.push(base + i);
    geo.dispose();
  }
  const d = new THREE.Vector3();
  const onLump = (yaw: number, pitch: number, lift: number) => {
    d.set(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));
    return d.clone().multiplyScalar(lump(d) * lift);
  };

  // The red thread: wound round, dives in, and leaves one loop standing proud.
  const red: THREE.Vector3[] = [];
  for (let i = 0; i < 11; i++) {
    const loop = i === 6 || i === 7;
    red.push(onLump(0.4 + i * 1.33, 0.75 * Math.sin(i * 1.9 + 0.6), i === 0 || i === 10 ? 0.6 : loop ? 1.22 + 0.1 * random() : 0.97 + 0.12 * random()));
  }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(red, false, 'catmullrom', 0.6), 170, 0.0036, 5), null, [0.66, 0.1, 0.12], 0);
  const blue: THREE.Vector3[] = [];
  for (let i = 0; i < 5; i++) blue.push(onLump(3.6 + i * 0.5, -0.5 + i * 0.32, i === 0 ? 0.7 : 1 + 0.09 * i * i * 0.3));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(blue), 60, 0.003, 5), null, [0.16, 0.3, 0.62], 0);

  // A curl of somebody's hair: a slack spring coming out of the top.
  const curl: THREE.Vector3[] = [];
  const root = onLump(1.9, 0.75, 0.92), up = root.clone().normalize();
  const side = new THREE.Vector3(1, 0, 0).cross(up).normalize(), fwd = up.clone().cross(side);
  for (let i = 0; i <= 44; i++) {
    const a = i * 0.52, grow = 0.006 + 0.02 * Math.min(1, i / 10), rise = i * 0.0042 + 0.00004 * i * i;
    curl.push(root.clone().addScaledVector(up, rise).addScaledVector(side, Math.cos(a) * grow + i * 0.0012).addScaledVector(fwd, Math.sin(a) * grow));
  }
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curl), 150, 0.0021, 4), null, [0.11, 0.07, 0.05], 0);

  // Crumbs.
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
  for (let i = 0; i < 6; i++) {
    const at = onLump(random() * 6.28, (random() - 0.35) * 1.6, 1.0 + 0.2 * random());
    const crumb = new THREE.IcosahedronGeometry(1, 1);
    const cp = crumb.getAttribute('position') as THREE.BufferAttribute;
    for (let k = 0; k < cp.count; k++) {
      v.fromBufferAttribute(cp, k);
      v.multiplyScalar(0.6 + 0.8 * noise(v.x * 2.1 + i * 7, v.y * 2.1, v.z * 2.1));
      cp.setXYZ(k, v.x, v.y, v.z);
    }
    crumb.computeVertexNormals();
    const size = 0.011 + 0.013 * random();
    m.compose(at, q.setFromEuler(e.set(random() * 6, random() * 6, random() * 6)), s.set(size, size * (0.6 + 0.4 * random()), size));
    add(crumb, m, i % 3 === 2 ? [0.36, 0.22, 0.1] : [0.78, 0.6, 0.34], 1);
  }

  // A sequin, half buried, and a kinked strand of tinsel.
  const sequinAt = onLump(5.5, 0.22, 1.12);
  m.compose(sequinAt, q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), sequinAt.clone().normalize().add(new THREE.Vector3(0.25, 0.3, 0.5)).normalize()), s.set(1, 1, 1));
  add(new THREE.RingGeometry(0.0045, 0.024, 14), m, [0.95, 0.3, 0.62], 2);
  const tinsel = new THREE.BufferGeometry();
  const tp: number[] = [], tn: number[] = [], ti: number[] = [];
  const t0 = onLump(0.9, -0.35, 0.9), tdir = t0.clone().normalize().add(new THREE.Vector3(0.5, -0.5, 0.7)).normalize();
  const tside = new THREE.Vector3(0, 1, 0).cross(tdir).normalize(), tup = tdir.clone().cross(tside);
  const at = t0.clone();
  for (let i = 0; i <= 26; i++) {
    const tw = i * 0.55 + (i > 12 ? 1.2 : 0); // it was creased once
    const w = tside.clone().multiplyScalar(Math.cos(tw)).addScaledVector(tup, Math.sin(tw));
    const nn = tside.clone().multiplyScalar(-Math.sin(tw)).addScaledVector(tup, Math.cos(tw));
    for (const sgn of [-1, 1]) { tp.push(at.x + w.x * 0.0045 * sgn, at.y + w.y * 0.0045 * sgn, at.z + w.z * 0.0045 * sgn); tn.push(nn.x, nn.y, nn.z); }
    if (i < 26) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    at.addScaledVector(tdir, 0.011).addScaledVector(tup, i > 12 ? -0.004 : 0.0015).addScaledVector(tside, 0.002 * Math.sin(i * 0.7));
  }
  tinsel.setIndex(ti);
  tinsel.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
  tinsel.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3));
  add(tinsel, null, [0.8, 0.84, 0.9], 2);

  const geo = new THREE.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 1));
  return geo;
}
