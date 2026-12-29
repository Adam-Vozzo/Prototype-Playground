import { Batch, type Point } from './mesh.ts';

type Limb = {
  thigh: number;
  knee: number;
  shin: number;
  hock: number;
  ankle: number;
  paw: number;
  side: number;
  front: boolean;
  hip: Point;
  top: number;
  low: number;
  heel: number;
};
type Vertex = { p: Point; bone: number; other: number; weight: number };
const snow = 0xfff5e7,
  pearl = 0xe7ebef,
  silver = 0xb7c4cb;
const { PI, cos, sin } = Math;

// Four openings in the underside of the coat lead into the legs. The same
// ring of vertices, shading and skin weights forms both sides of each seam.
export function pupPelt(spine: number, height: number, limbs: Limb[], indices: number[], weights: number[]) {
  const g = new Batch(true);
  const vertex = (p: Point, bone: number, other = bone, weight = 1): Vertex => ({ p, bone, other, weight });
  function face(a: Vertex, b: Vertex, c: Vertex, d: Vertex, color: number, side: number) {
    if (side < 0) [b, d] = [d, b];
    g.smoothQuad(a.p, b.p, c.p, d.p, color);
    for (const v of [a, b, c, a, c, d]) {
      indices.push(v.bone, v.weight < 1 ? v.other : 0, 0, 0);
      weights.push(v.weight, 1 - v.weight, 0, 0);
    }
  }
  function end(loop: Vertex[], color: number, positive: boolean) {
    g.cap(
      loop.map((v) => v.p),
      color,
      positive,
    );
    for (let i = 0; i < (loop.length - 2) * 3; i++) {
      indices.push(loop[0].bone, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
  }
  // Along the spine, cross sections from chest through waist to rump.
  const rings = [
    [-0.358, 0.03, 0.072, 0.079],
    [-0.318, 0.018, 0.124, 0.139],
    [-0.255, 0.01, 0.169, 0.177],
    [-0.174, 0.005, 0.179, 0.186],
    [-0.105, 0.005, 0.175, 0.177],
    [-0.017, 0.004, 0.162, 0.157],
    [0.105, 0.003, 0.158, 0.143],
    [0.182, 0, 0.182, 0.167],
    [0.264, -0.006, 0.18, 0.165],
    [0.337, -0.012, 0.118, 0.116],
    [0.361, -0.009, 0.052, 0.058],
  ];
  const arc = [
    [0, 1],
    [0.5, 0.89],
    [0.86, 0.57],
    [1, 0.13],
    [0.93, -0.39],
    [0.65, -0.79],
    [0.155, -0.985],
    [0, -1],
  ];
  const contour = [
    ...arc,
    ...arc
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  ];
  const coat = rings.map(([z, y, w, h]) =>
    contour.map(([u, v]) => vertex([w * u, height + y + v * h, z], spine)),
  );
  end(coat[0], pearl, true);
  end(coat.at(-1)!, silver, false);
  for (const side of [-1, 1]) {
    const at = (i: number, j: number) => coat[i][(side * j + 14) % 14];
    for (let i = 0; i < coat.length - 1; i++) {
      const socket = (i >= 1 && i < 4) || (i >= 6 && i < 9);
      for (let j = 0; j < 7; j++) {
        if (socket && j >= 3 && j < 6) continue;
        const colour =
          j >= 5 && i < 8 ? snow : j === 4 && i < 6 ? pearl : j < 2 && i >= 2 && i <= 6 ? 0x9eacbc : silver;
        face(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), colour, side);
      }
    }
    for (const limb of limbs) {
      if (limb.side !== side) continue;
      const {
        thigh,
        shin,
        knee,
        hock,
        ankle,
        paw,
        front,
        top,
        low,
        heel,
        hip: [x, y, z],
      } = limb;
      const k = front ? 1 : 6;
      let loop = [
        at(k, 3),
        at(k + 1, 3),
        at(k + 2, 3),
        at(k + 3, 3),
        at(k + 3, 4),
        at(k + 3, 5),
        at(k + 3, 6),
        at(k + 2, 6),
        at(k + 1, 6),
        at(k, 6),
        at(k, 5),
        at(k, 4),
      ];
      // The outer haunch rises up the side, while the inner fold starts
      // under the belly. Ease the first two rings into the moving thigh.
      const join = (next: Vertex[], color: number) => {
        for (let i = 0; i < loop.length; i++) {
          const j = (i + 1) % loop.length;
          face(loop[i], loop[j], next[j], next[i], color, side);
        }
        loop = next;
      };
      function band(
        d: number,
        width: number,
        depth: number,
        colour: number,
        bone: number,
        other = bone,
        amount = 1,
        tilt = 0,
        shift = 0,
      ) {
        const next = loop.map((_, i) => {
          const a = ((i - 1.5) * PI) / 6;
          const u = cos(a),
            v = sin(a);
          return vertex([x + side * width * u, y - d + u * tilt, z + shift + depth * v], bone, other, amount);
        });
        join(next, colour);
      }
      const fur = front ? 0xcbd3db : silver;
      band(0.097, front ? 0.083 : 0.092, front ? 0.087 : 0.105, fur, thigh, spine, 0.48, 0.075);
      band(0.131, front ? 0.067 : 0.078, front ? 0.07 : 0.087, fur, thigh, spine, 0.78, 0.027);
      // The knee follows half the hinge angle to retain its volume even
      // at full flexion. The sock blends into a short, broad, rounded paw.
      band(top, 0.056, 0.056, front ? pearl : 0xc5cfd6, knee);
      band(top + 0.048, 0.049, 0.052, front ? pearl : 0xd3dbe0, shin, knee, 0.82);
      const joint = top + low,
        pad = joint + heel;
      band(joint - 0.037, 0.037, 0.04, pearl, shin, hock, 0.92);
      band(joint, 0.039, front ? 0.038 : 0.046, pearl, hock, hock, 1, 0, front ? 0 : 0.006);
      if (!front) band(joint + 0.036, 0.033, 0.034, snow, ankle, hock, 0.9);
      band(pad - 0.044, 0.035, 0.035, snow, ankle, paw, 0.95);
      band(pad - 0.026, 0.047, 0.055, snow, paw, ankle, 0.86, 0, -0.018);
      band(pad - 0.006, 0.061, 0.076, snow, paw, paw, 1, 0, -0.032);
      band(pad + 0.023, 0.059, 0.074, snow, paw, paw, 1, 0, -0.034);
      band(pad + 0.044, 0.045, 0.056, pearl, paw, paw, 1, 0, -0.031);
      end(loop, 0xaa9894, side > 0);
    }
  }
  const mesh = g.finish();
  mesh.material.dispose();
  return mesh.geometry;
}
