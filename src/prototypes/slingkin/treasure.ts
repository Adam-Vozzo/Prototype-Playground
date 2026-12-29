import { polygon, shade, type Projected } from './raster';
import { rgb, surface } from './stack';
import { Volume } from './volume';

const ink = 0x090909, black = 0x151515, iron = 0x393939, steel = 0x555555;
const brass = 0xe38b10, gold = 0xffc21e, sunshine = 0xffec77, white = 0xffffff;
const hingeY = 10, hingeZ = -6.5;

// Two independent volumes meet at the rear edge of the rim. +Z faces
// the player. The inside of the lid is exposed as it swings back.
function coffer() {
  const base = new Volume();
  base.box(-11, 1, -6, 11, 9, 6, ink);
  base.box(-11, 2, -6, 11, 7, 6, black);
  base.box(-11, 3, -6, 11, 3, 6, iron);
  base.box(-11, 6, -6, 11, 6, 6, iron);
  base.box(-11, 1, -6, 11, 1, 6, brass);
  for (const sign of [-1, 1]) {
    for (const z of [-6, 4]) base.box(sign * 10 - 1, 0, z, sign * 10 + 1, 1, z + 2, ink);
    for (const x of [sign * 10, sign * 6]) {
      base.box(x - 1, 2, -6, x, 7, 6, gold);
      for (const y of [3, 6]) base.dot(x, y, 6, brass);
    }
    base.box(sign * 11, 2, -6, sign * 11, 7, 6, black);
    for (const z of [-6, 5]) base.box(sign * 11, 2, z, sign * 11, 7, z + 1, brass);
    base.box(sign * 12, 4, -2, sign * 12, 6, 2, iron);
    base.box(sign * 12, 5, -1, sign * 12, 5, 1, ink);
    base.box(sign * 11, 2, 6, sign * 11, 7, 6, sunshine);
    base.box(sign * 6 - 1, 8, -7, sign * 6 + 1, 9, -6, brass);
  }
  // Gold rim around a recessed bed of treasure.
  base.box(-11, 8, -6, 11, 8, 6, brass);
  base.box(-11, 9, -6, 11, 9, 6, sunshine);
  base.box(-10, 9, -5, 10, 9, 5, gold);
  base.box(-9, 9, -4, 9, 9, 4, white);
  for (const x of [-8, -4, 0, 5, 7]) base.dot(x, 9, x % 3, sunshine);
  // Raised diamond clasp with an inset cut stone.
  for (let y = 1; y <= 9; y++) {
    const r = 4 - Math.abs(5 - y);
    base.box(-r, y, 7, r, y, 7, ink);
    if (r >= 1) base.box(1 - r, y, 7, r - 1, y, 7, y >= 5 ? sunshine : gold);
    if (r >= 2) base.box(2 - r, y, 8, r - 2, y, 8, y >= 5 ? 0x45fffc : 0x009bff);
  }
  base.dot(-1, 6, 8, white);
  base.dot(-1, 5, 8, 0xb3ffff);
  return base;
}

function lid() {
  const v = new Volume();
  // Round the lid by stepping the depth of each row of voxels.
  for (const [i, r] of [6, 6, 6, 5, 4, 2].entries()) {
    const y = hingeY + i;
    v.box(-11, y, -r, 11, y, r, i === 0 ? ink : i < 3 ? iron : steel);
    for (const sign of [-1, 1]) {
      v.box(sign * 11, y, -r, sign * 11, y, r, i ? brass : ink);
      if (i > 0) {
        v.box(sign * 10, y, -r, sign * 10, y, r, i > 2 ? sunshine : gold);
        v.box(sign * 6 - 1, y, -r, sign * 6, y, r, i > 3 ? sunshine : gold);
      }
    }
    if (i === 1) v.box(-11, y, -6, 11, y, 6, gold);
  }
  v.box(-2, 11, 6, 2, 12, 6, sunshine);
  v.box(-1, 13, 5, 1, 13, 5, gold);
  v.box(-9, 10, -5, 9, 10, 5, gold);
  v.box(-8, 10, -4, 8, 10, 4, black);
  v.box(-7, 10, -3, 7, 10, 3, iron);
  for (let i = -3; i <= 3; i++) {
    v.dot(i, 10, 0, sunshine);
    v.dot(0, 10, i, sunshine);
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) v.dot(x, 10, z, gold);
  v.dot(0, 10, 0, white);
  return v;
}

type Point = [number, number, number];
type Face = { colour: number; axis: number; side: number; points: Point[] };

// Extract only exposed unit squares. The hinge can rotate around a different
// axis to the camera, so both parts share the character's depth rasterizer.
function faces(v: Volume) {
  const { w, top, bottom, data } = v.bake();
  const index = (x: number, y: number, z: number) => ((y - bottom) * w + z) * w + x;
  const out: Face[] = [];
  for (let x = 0; x < w; x++) for (let y = bottom; y < top; y++) for (let z = 0; z < w; z++) {
    const value = data[index(x, y, z)];
    if (!value) continue;
    for (const side of [1, -1]) for (let axis = 0; axis < 3; axis++) {
      const neighbour = [x, y, z];
      neighbour[axis] += side;
      const [a, b, c] = neighbour;
      if (a >= 0 && a < w && b >= bottom && b < top && c >= 0 && c < w && data[index(a, b, c)]) continue;
      const points: Point[] = [];
      for (const [u, k] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const p: Point = [x - w / 2, y, z - w / 2];
        if (side > 0) p[axis]++;
        p[(axis + 1) % 3] += u;
        p[(axis + 2) % 3] += k;
        points.push(p);
      }
      out.push({ colour: rgb(value & 0xffffff) & 0xffffff, axis, side, points });
    }
  }
  return out;
}

let parts: Face[][] | undefined;

export function treasure() {
  const plane = 180, half = plane / 2, floor = 132;
  const ctx = surface(plane, plane), image = ctx.createImageData(plane, plane);
  const buffer = new Uint32Array(image.data.buffer), depth = new Float32Array(buffer.length);
  const chest = parts ??= [faces(coffer()), faces(lid())];
  const tilt = .44, lift = Math.sqrt(1 - tilt * tilt);
  let previous = '';
  return (target: CanvasRenderingContext2D, x: number, y: number, size: number, yaw: number, open: number) => {
    const key = size + '/' + yaw + '/' + open;
    if (previous !== key) {
      previous = key;
      const c = Math.cos(yaw), s = Math.sin(yaw);
      buffer.fill(0);
      depth.fill(-Infinity);
      for (const [i, part] of chest.entries()) {
        const angle = i ? open * 1.86 : 0, a = Math.cos(angle), b = Math.sin(angle);
        const visual = [s * lift, a * tilt - b * c * lift, b * tilt + a * c * lift];
        function project([px, py, pz]: Point): Projected {
          const y = hingeY + a * (py - hingeY) + b * (pz - hingeZ);
          const z = hingeZ - b * (py - hingeY) + a * (pz - hingeZ);
          const forward = s * px + c * z;
          return { x: half + size * (c * px - s * z), y: floor + size * (tilt * forward - lift * y),
            depth: lift * forward + tilt * y };
        }
        for (const { points, side, axis, colour } of part) {
          if (visual[axis] * side <= 0) continue;
          const light = axis === 0 ? .67 : axis === 1 ? (side === 1 ? 1 : .9) : .95;
          polygon(points.map(project), shade(colour, light), buffer, depth, plane);
        }
      }
      ctx.putImageData(image, 0, 0);
    }
    target.drawImage(ctx.canvas, Math.round(x) - half, Math.round(y) - floor);
  };
}
