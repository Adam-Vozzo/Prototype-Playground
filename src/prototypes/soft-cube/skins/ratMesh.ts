// One rat, modelled in "spine space" so a shader can drape it over a rag-doll:
//   position.x = u, 0 at the hip and 1 at the head (L units of length per unit of u)
//   position.y = up from the spine, position.z = out to the side, in room units.
// aLeg  = (joint u, joint y, leg number 1..4 or 0, 0): legs swing about their joint.
// aPart = (fur length 0..1, material: 0 fur, 1 bare skin, 2 eye, 3 tooth, 4 whisker, 0, 0)
import * as THREE from 'three';
import { SPINE } from './ratSim';

/** Hip to head. */
export const L = SPINE * 2;

interface Part { fur: number; mat: number; leg?: [number, number, number] }
interface Ring { c: [number, number, number]; a: number; b: number; fur?: number; mat?: number }

export function ratGeometry() {
  const pos: number[] = [], leg: number[] = [], part: number[] = [], index: number[] = [];
  const T = new THREE.Vector3(), N1 = new THREE.Vector3(), N2 = new THREE.Vector3(), P = new THREE.Vector3();
  const C = new THREE.Vector3(), D = new THREE.Vector3();

  const push = (x: number, y: number, z: number, o: Part, fur = o.fur, mat = o.mat) => {
    pos.push(x, y, z);
    leg.push(o.leg?.[0] ?? 0, o.leg?.[1] ?? 0, o.leg?.[2] ?? 0, 0);
    part.push(fur, mat, 0, 0);
    return pos.length / 3 - 1;
  };

  /** A tube through `rings`, closed at both ends. `side` is the direction of each ring's `a` radius. */
  function loft(rings: Ring[], segs: number, o: Part, side: THREE.Vector3) {
    const start = pos.length / 3;
    N1.copy(side);
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      C.fromArray(rings[Math.max(0, i - 1)].c);
      D.fromArray(rings[Math.min(rings.length - 1, i + 1)].c);
      T.subVectors(D, C).normalize();
      N1.addScaledVector(T, -N1.dot(T)).normalize();
      N2.crossVectors(T, N1);
      for (let j = 0; j < segs; j++) {
        const t = (j / segs) * Math.PI * 2;
        P.fromArray(r.c).addScaledVector(N1, Math.cos(t) * r.a).addScaledVector(N2, Math.sin(t) * r.b);
        push(P.x, P.y, P.z, o, r.fur ?? o.fur, r.mat ?? o.mat);
      }
    }
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < segs; j++) {
        const a = start + i * segs + j, b = start + i * segs + ((j + 1) % segs);
        index.push(a, b, a + segs, b, b + segs, a + segs);
      }
    }
    // Pinch the ends shut.
    const first = rings[0], last = rings[rings.length - 1];
    const c0 = push(first.c[0], first.c[1], first.c[2], o, first.fur ?? o.fur, first.mat ?? o.mat);
    const c1 = push(last.c[0], last.c[1], last.c[2], o, last.fur ?? o.fur, last.mat ?? o.mat);
    const end = start + (rings.length - 1) * segs;
    for (let j = 0; j < segs; j++) {
      index.push(c0, start + ((j + 1) % segs), start + j);
      index.push(c1, end + j, end + ((j + 1) % segs));
    }
  }

  /** Any three.js primitive, placed. */
  function add(geo: THREE.BufferGeometry, m: THREE.Matrix4, o: Part) {
    const start = pos.length / 3;
    const g = geo.index ? geo : geo.toNonIndexed();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      P.fromBufferAttribute(p, i).applyMatrix4(m);
      push(P.x, P.y, P.z, o);
    }
    if (g.index) for (const i of g.index.array) index.push(start + i);
    else for (let i = 0; i < p.count; i++) index.push(start + i);
    geo.dispose();
  }
  const place = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz),
    );

  // ---- the body: a heavy rump, a sagging belly, a narrow skull and a long snout ----
  const body: Ring[] = [
    { c: [-0.104, 0.014, 0], a: 0.006, b: 0.006, fur: 0.3 },
    { c: [-0.092, 0.009, 0], a: 0.03, b: 0.032, fur: 0.75 },
    { c: [-0.066, 0.002, 0], a: 0.052, b: 0.058 },
    { c: [-0.03, -0.004, 0], a: 0.066, b: 0.075 },
    { c: [0.012, -0.009, 0], a: 0.073, b: 0.081 },
    { c: [0.055, -0.012, 0], a: 0.072, b: 0.078 },
    { c: [0.095, -0.011, 0], a: 0.066, b: 0.07 },
    { c: [0.13, -0.008, 0], a: 0.059, b: 0.062 },
    { c: [0.16, -0.003, 0], a: 0.051, b: 0.053, fur: 0.9 },
    { c: [0.186, 0.003, 0], a: 0.045, b: 0.046, fur: 0.75 },
    { c: [0.21, 0.007, 0], a: 0.043, b: 0.045, fur: 0.6 },
    { c: [0.235, 0.007, 0], a: 0.04, b: 0.041, fur: 0.5 },
    { c: [0.258, 0.003, 0], a: 0.032, b: 0.033, fur: 0.38 },
    { c: [0.28, -0.002, 0], a: 0.023, b: 0.023, fur: 0.26 },
    { c: [0.298, -0.005, 0], a: 0.015, b: 0.015, fur: 0.16 },
    { c: [0.311, -0.006, 0], a: 0.009, b: 0.0095, fur: 0, mat: 1 },
    { c: [0.318, -0.006, 0], a: 0.004, b: 0.004, fur: 0, mat: 1 },
  ];
  loft(body, 16, { fur: 1, mat: 0 }, new THREE.Vector3(0, 1, 0));
  const furIndices = index.length;

  // ---- legs: fat haunches behind, thin arms in front, long bare feet ----
  for (const side of [-1, 1]) {
    const n = side < 0 ? 0 : 1;
    const front: Part = { fur: 0, mat: 0, leg: [0.148 / L, -0.03, 1 + n] };
    loft([
      { c: [0.146, -0.026, side * 0.04], a: 0.02, b: 0.02 },
      { c: [0.152, -0.052, side * 0.044], a: 0.013, b: 0.013 },
      { c: [0.16, -0.076, side * 0.045], a: 0.0085, b: 0.0085 },
      { c: [0.168, -0.09, side * 0.045], a: 0.007, b: 0.007, mat: 1 },
    ], 7, front, new THREE.Vector3(1, 0, 0));
    add(new THREE.SphereGeometry(1, 8, 6), place(0.181, -0.094, side * 0.046, 0.019, 0.0055, 0.011, 0, side * 0.25, -0.15), { ...front, mat: 1 });
    const rear: Part = { fur: 0, mat: 0, leg: [0.012 / L, -0.03, 3 + n] };
    loft([
      { c: [0.006, -0.022, side * 0.05], a: 0.036, b: 0.027 },
      { c: [0.0, -0.056, side * 0.058], a: 0.024, b: 0.019 },
      { c: [-0.012, -0.08, side * 0.06], a: 0.012, b: 0.011 },
      { c: [0.0, -0.096, side * 0.06], a: 0.008, b: 0.008 },
    ], 8, rear, new THREE.Vector3(1, 0, 0));
    add(new THREE.SphereGeometry(1, 8, 6), place(0.026, -0.101, side * 0.062, 0.034, 0.0055, 0.011, 0, side * 0.2, -0.08), { ...rear, mat: 1 });

    // Ear: a thin, cupped, half-bald disc.
    add(new THREE.SphereGeometry(1, 10, 8), place(0.208, 0.043, side * 0.034, 0.005, 0.024, 0.021, side * 0.5, side * -0.55, 0.25), { fur: 0, mat: 1 });
    // Eye: a wet black bead.
    add(new THREE.SphereGeometry(1, 10, 8), place(0.256, 0.021, side * 0.026, 0.0095, 0.0095, 0.0095), { fur: 0, mat: 2 });
    // Whiskers.
    for (let w = 0; w < 5; w++) {
      const y = -0.003 + (w - 2) * 0.004, tipY = y + (w - 2) * 0.016 - 0.004;
      const tipX = 0.262 + w * 0.006, reach = side * (0.062 + 0.012 * ((w * 7) % 3));
      const a = push(0.292, y + 0.0013, side * 0.012, { fur: 0, mat: 4 });
      const b = push(0.292, y - 0.0013, side * 0.012, { fur: 0, mat: 4 });
      const c = push(tipX, tipY, reach, { fur: 0, mat: 4 });
      index.push(a, b, c);
    }
  }
  // Two long orange incisors.
  add(new THREE.BoxGeometry(1, 1, 1), place(0.297, -0.021, 0, 0.004, 0.013, 0.0075, 0, 0, 0.2), { fur: 0, mat: 3 });

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.computeVertexNormals();
  const p = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) / L);
  geometry.setAttribute('aLeg', new THREE.Float32BufferAttribute(leg, 4));
  geometry.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 4));
  return { geometry, furIndices };
}

/** The tangle: tails wound round each other with whatever the gutter added to it. */
export function knotGeometry(radius: number, random: () => number) {
  const pos: number[] = [], normal: number[] = [], color: number[] = [], along: number[] = [], kind: number[] = [];
  const index: number[] = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Vector3();
  const tint = new THREE.Color();

  function loop(rho: number, wobble: number, tube: number, rings: number, k: number, hue: THREE.Color) {
    A.randomDirection();
    B.randomDirection().addScaledVector(A, -B.dot(A)).normalize();
    C.crossVectors(A, B);
    const f = 2 + Math.floor(random() * 3), ph = random() * 6.28, ph2 = random() * 6.28;
    const at = (t: number, out: THREE.Vector3) => {
      out.set(0, 0, 0).addScaledVector(A, Math.cos(t)).addScaledVector(B, Math.sin(t))
        .addScaledVector(C, 0.75 * Math.sin(f * t + ph)).normalize()
        .multiplyScalar(rho * (1 + wobble * Math.sin((f + 1) * t + ph2)));
      return out;
    };
    const start = pos.length / 3, sides = 6;
    for (let i = 0; i < rings; i++) {
      const t = (i / rings) * Math.PI * 2;
      at(t, P);
      T.subVectors(at(t + 0.02, Q), P).normalize();
      N.copy(P).addScaledVector(T, -P.dot(T)).normalize(); // outward, more or less
      M.crossVectors(T, N);
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * Math.PI * 2;
        Q.set(0, 0, 0).addScaledVector(N, Math.cos(a)).addScaledVector(M, Math.sin(a));
        pos.push(P.x + Q.x * tube, P.y + Q.y * tube, P.z + Q.z * tube);
        normal.push(Q.x, Q.y, Q.z);
        color.push(hue.r, hue.g, hue.b);
        along.push((i / rings) * rho * 6.28 * (1 + random() * 0.001));
        kind.push(k);
      }
    }
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < sides; j++) {
        const a = start + i * sides + j, b = start + i * sides + ((j + 1) % sides);
        const c = start + ((i + 1) % rings) * sides + j, d = start + ((i + 1) % rings) * sides + ((j + 1) % sides);
        index.push(a, b, c, b, d, c);
      }
    }
  }
  function lump(geo: THREE.BufferGeometry, m: THREE.Matrix4, hue: THREE.Color, k: number, bump = 0) {
    const start = pos.length / 3;
    const p = geo.attributes.position, n = geo.attributes.normal;
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      P.fromBufferAttribute(p, i);
      if (bump) P.multiplyScalar(1 + bump * Math.sin(P.x * 9 + P.y * 13) * Math.cos(P.z * 11 - P.y * 5));
      P.applyMatrix4(m);
      Q.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      pos.push(P.x, P.y, P.z);
      normal.push(Q.x, Q.y, Q.z);
      color.push(hue.r, hue.g, hue.b);
      along.push(0);
      kind.push(k);
    }
    for (const i of geo.index!.array) index.push(start + i);
    geo.dispose();
  }

  // A matted core of hair and filth, so no daylight shows through the tangle.
  lump(new THREE.SphereGeometry(radius * 0.62, 14, 10), new THREE.Matrix4(), tint.setRGB(0.07, 0.055, 0.045), 1, 0.16);
  // Tails, wound tight.
  for (let i = 0; i < 15; i++) {
    const shade = 0.75 + random() * 0.4;
    loop(radius * (0.55 + random() * 0.4), 0.16, 0.0085 + random() * 0.004, 44, 0,
      tint.setRGB(0.5 * shade, 0.37 * shade, 0.33 * shade));
  }
  // Twine and a strand of something synthetic that got wound in.
  for (let i = 0; i < 3; i++) loop(radius * (0.95 + random() * 0.12), 0.1, 0.0032, 40, 1, tint.setRGB(0.52, 0.45, 0.31));
  loop(radius * 1.04, 0.14, 0.0026, 40, 1, tint.setRGB(0.1, 0.28, 0.42));
  // A wad of gum.
  lump(new THREE.SphereGeometry(0.018, 8, 6),
    new THREE.Matrix4().makeScale(1.3, 0.7, 1).setPosition(radius * 0.52, radius * 0.5, radius * 0.5),
    tint.setRGB(0.62, 0.3, 0.42), 1, 0.25);
  // A cigarette end: paper, then filter.
  const butt = new THREE.Matrix4().compose(
    new THREE.Vector3(-radius * 0.72, radius * 0.25, radius * 0.6),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0.7, 0.3, 1.1)), new THREE.Vector3(1, 1, 1));
  lump(new THREE.CylinderGeometry(0.0075, 0.0075, 0.032, 8, 1), butt.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.022, 0)),
    tint.setRGB(0.66, 0.63, 0.56), 1);
  lump(new THREE.CylinderGeometry(0.0077, 0.0077, 0.022, 8, 1), butt, tint.setRGB(0.6, 0.36, 0.14), 1);

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 1));
  geometry.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  geometry.computeBoundingSphere();
  return geometry;
}
