/** Where the colours go when they are done with, and the street they went through. The street is built whole; before #dyer it is under water. */
import type { Shape } from '../../types';
import { sluiceWork } from './work';
import { streetDress } from './dress';
import { boards, brick, d, deco, drained, dry, eye, flight, floor, glow, piers, portal, roof, shade, shelf, shell, slab, tap, type Coat, type Mason, type P } from './cellar';

/* ---------- Sluice Head ---------- */
const sluicehead: Shape = (m, r) => {
  const quay = 7,
    level = 6.4;
  shell(m, r, { spring: 21 });
  roof(m, r, 21, { holes: [[9, 14, -7, -2]] });
  eye(m, r, [9, 14, -7, -2], { down: 15 });
  piers(m, r, 21, (x) => (x > 2 ? quay : 0), { stain: 'blue', high: 1.6 });
  // The quay, and the ramp that goes on down where the water begins. Its handrail doesn't stop either.
  m.box(13.75, 0, 0, 19.5, quay, 31, brick, 'be', { ...floor });
  m.quad([4, 0, 5], [4, 0, -5], [4, quay, -5], [4, quay, 5], brick);
  const ramp = (z: number, w: number) => {
    m.quad([-17, 0.02, z + w / 2], [4, quay, z + w / 2], [4, quay, z - w / 2], [-17, 0.02, z - w / 2], { ...floor, tint: 0x857c78 });
    for (const s of [-1, 1]) m.quad(...((s > 0 ? [[-17, 0, z + w / 2], [4, 0, z + w / 2], [4, quay, z + w / 2], [-17, 0.02, z + w / 2]] : [[4, 0, z - w / 2], [-17, 0, z - w / 2], [-17, 0.02, z - w / 2], [4, quay, z - w / 2]]) as [P, P, P, P]), brick);
  };
  ramp(4.4, 6);
  for (let x = -16; x <= 4; x += 2.5) m.bar([x, ((x + 17) / 21) * quay, 7.2], [x, ((x + 17) / 21) * quay + 1, 7.2], 0.05, deco({ tex: 'iron', tint: 0x8a7a5a }), 5);
  m.bar([-17, 1, 7.2], [4.4, quay + 1.1, 7.2], 0.07, { tex: 'iron', tint: 0xa08a5c, solid: 'metal', cell: 4 }, 6);
  // Red, blue, yellow, side by side, and they keep apart all the way out.
  for (const [dye, a, e] of [['red', -15.4, -5.2], ['blue', -5.2, 5.6], ['yellow', 5.6, 15.4]] as const) {
    r.water(-9.7, level, (a + e) / 2, 27.4, e - a, level, shade(d.dyes[dye].liquid, 0.62), { murk: 0.7, foam: true, flow: [-1.1, 0], dye, mirror: d.dyes[dye].glow });
    glow(m, r, [-23, 3, a, e], level, dye, 0.45);
  }
  // The three mouths in the north wall, and the wheel they used to turn.
  d.wheel(m, 0.6, level + 1.6, 9.6, 10, { yaw: 0, wide: 2.4 });
  r.mark('wheel', 0.6, level + 1.6, 9.6);
  d.sluice(m, 15, quay, -14.6, 3, 3.2, { open: drained(r) ? 1 : 0.1 });
  // Two ways in from above.
  shelf(m, [21.8, 14, 11.8], [21.8, 14, 6.8], 3.2, { hold: 'r', rail: 'l' });
  flight(m, [21.8, quay, -5.4], [21.8, 14, 6.8], 3.2, { rail: 'r', foot: quay });
  shelf(m, [-17, 18, -13.8], [-11, 18, -13.8], 3.2, { hold: 'l', rail: 'r' });
  flight(m, [9.4, quay, -13.8], [-11, 18, -13.8], 3.2, { rail: 'l' });
  portal(m, r, 'dy-17');
  portal(m, r, 'dy-19');
  portal(m, r, 'dy-sluice', { lamp: 12 });
  tap(m, r, 23.3, quay, 13, -Math.PI / 2);
  m.lamp(-20, 3, 0.3, 0xffc27a, 10, 1.4);
  r.mark('lint', -20, 0.1, 12.6);
  r.mark('red', 13, quay + 0.02, 5.6);
  r.mark('yellow', 8, quay + 0.02, -4);
  r.mark('blue', 17, quay + 0.02, -5);
  r.mark('embers', 13.6, quay + 5, 6);
  r.mark('wire', 17.4, quay + 2.1, -5.4);
  d.light(m, r, 13, 13, 6, { drop: 2, reach: 16, power: 2 });
  for (const [x, z] of [[8, 9], [18, -10]] as const) r.mark('den', x, quay, z);
  r.mark('eel', -10, 2, -8);
  for (const [x, z] of [[10, 0], [16, 8]] as const) r.mark('haunt', x, quay, z);
  sluiceWork(m, r, quay);
};

/* ---------- Tidemark Street ---------- */
/** Height of the paving along the street: up from the sluice to the good end. */
const steps: [z: number, y: number][] = [[35.4, 0], [25, 0], [20, 2], [9, 2], [4, 4], [-9, 4], [-14, 6], [-22, 6], [-26, 7.6], [-35.4, 7.6]];
const TIDE = 10;
const paving = (z: number) => {
  for (let i = 1; i < steps.length; i++) if (z >= steps[i][0]) {
    const [a, e] = [steps[i - 1], steps[i]];
    return a[1] + ((e[1] - a[1]) * (a[0] - z)) / (a[0] - e[0]);
  }
  return 7.6;
};
interface House {
  /** Which side of the street, and from where to where along it. */
  side: 1 | -1;
  z0: number;
  z1: number;
  h: number;
  no: number;
  door: number;
  tint?: number;
}
const houses: House[] = [
  { side: 1, z0: 5, z1: 19, h: 9.4, no: 4, door: 0.24 },
  { side: 1, z0: -8, z1: 4.8, h: 8.2, no: 6, door: 0.6 },
  { side: 1, z0: -20.6, z1: -8.2, h: 9.6, no: 8, door: 0.4 },
  { side: 1, z0: -29.6, z1: -20.8, h: 7.4, no: 10, door: 0.5 },
  { side: -1, z0: 11, z1: 26, h: 8.6, no: 1, door: 0.36 },
  { side: -1, z0: -13.4, z1: -3, h: 8.4, no: 5, door: 0.6 },
  { side: -1, z0: -29.6, z1: -13.6, h: 9.2, no: 7, door: 0.3 },
];
/** Everything up to the tide is the same blue. */
const wash = (m: Mason, a: P, e: P, y0: number, y1: number, coat: Coat) => {
  // a -> e along the foot, seen from the front left to right.
  if (y0 < TIDE) m.quad([a[0], y0, a[2]], [e[0], y0, e[2]], [e[0], Math.min(TIDE, y1), e[2]], [a[0], Math.min(TIDE, y1), a[2]], { ...coat, tint: 0x5f7d9c });
  if (y1 > TIDE) m.quad([a[0], Math.max(TIDE, y0), a[2]], [e[0], Math.max(TIDE, y0), e[2]], [e[0], y1, e[2]], [a[0], y1, a[2]], { ...coat, foot: 0 });
};
const tidemark: Shape = (m, r) => {
  const dryNow = drained(r);
  r.floor({ ...brick, tint: 0x5f6f86 });
  shell(m, r, { spring: 15, floor: false, wall: { ...d.wall, tint: 0x8f949c, cell: 3 } });
  roof(m, r, 15, { holes: [[-3, 1, -20, -14], [2, 5, 6, 12], [-4, 0, -33, -29]] });
  for (const q of [[-3, 1, -20, -14], [2, 5, 6, 12], [-4, 0, -33, -29]] as const) eye(m, r, [q[0], q[1], q[2], q[3]], { down: 15 });
  // The paving, in flats and flights, from house to house.
  const blue: Coat = { ...floor, tint: 0x7390ae };
  for (let i = 1; i < steps.length; i++) {
    const [[z0, y0], [z1, y1]] = [steps[i - 1], steps[i]];
    if (y0 === y1) {
      if (y0 > 0) m.box(0, 0, (z0 + z1) / 2, 26.8, y0, z0 - z1, blue, 'ew');
    } else flight(m, [0, y0, z0], [0, y1, z1], 26.8, { foot: 0, top: { ...slab, tint: 0x7f98b2 } });
  }
  for (const q of houses) {
    const x = q.side * 8.2,
      back = q.side * 13.4,
      low = Math.min(paving(q.z0), paving(q.z1)),
      high = Math.max(paving(q.z0), paving(q.z1)),
      top = high + q.h,
      coat: Coat = { ...brick, tint: q.tint ?? 0xa08e86, foot: 0.2 },
      face = (z: number): P => [x, 0, z];
    if (q.side > 0) wash(m, face(q.z0), face(q.z1), low, top, coat);
    else wash(m, face(q.z1), face(q.z0), low, top, coat);
    wash(m, q.side > 0 ? [x, 0, q.z1] : [back, 0, q.z1], q.side > 0 ? [back, 0, q.z1] : [x, 0, q.z1], low, top, coat);
    wash(m, q.side > 0 ? [back, 0, q.z0] : [x, 0, q.z0], q.side > 0 ? [x, 0, q.z0] : [back, 0, q.z0], low, top, coat);
    // A roof of slates, pitched to the street.
    const [lo, hi] = [Math.min(x - q.side * 0.5, back), Math.max(x - q.side * 0.5, back)];
    const y = (v: number) => top + Math.abs(v - (x - q.side * 0.5)) * 0.42;
    m.quad([lo, y(lo), q.z1 + 0.05], [hi, y(hi), q.z1 + 0.05], [hi, y(hi), q.z0 - 0.05], [lo, y(lo), q.z0 - 0.05], { tex: 'shingle', tint: 0x8a8490, solid: 'stone', cell: 3 });
    m.quad([lo, y(lo) - 0.2, q.z0 - 0.05], [hi, y(hi) - 0.2, q.z0 - 0.05], [hi, y(hi) - 0.2, q.z1 + 0.05], [lo, y(lo) - 0.2, q.z1 + 0.05], deco({ tint: 0x4a4650 }));
    // Its door, its number, its windows.
    const dz = q.z0 + (q.z1 - q.z0) * q.door,
      gy = paving(dz + 0.8),
      f = q.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    m.at(x - q.side * 0.02, gy, dz, f, () => {
      m.box(0, 0, 0.06, 1.5, 2.6, 0.12, deco({ tex: 'plank', tint: 0x4f6f94 }), 'nb');
      m.box(0, 2.6, 0.12, 1.9, 0.24, 0.3, deco(slab), 'n');
      m.box(0, 0, 0.35, 1.9, 0.18, 0.7, { ...slab, cell: 99 }, 'nb');
    });
    for (let z = q.z0 + 1.6; z < q.z1 - 1; z += 3) for (const v of [1.2, 4.9]) {
      if (v < 3 && Math.abs(z - dz) < 1.8) continue;
      const y1 = gy + v;
      if (y1 + 1.7 > top - 0.2) continue;
      m.at(x - q.side * 0.02, y1, z, f, () => {
        m.box(0, 0, 0.04, 1.2, 1.6, 0.08, deco({ tint: 0x20262e }));
        for (const s of [-0.62, 0, 0.62]) m.box(s, 0, 0.1, 0.08, 1.6, 0.08, deco({ tex: 'plank', tint: 0x7f95aa }));
        m.box(0, -0.14, 0.16, 1.5, 0.14, 0.3, deco(slab));
      });
    }
  }
  // No. 9, across the top end. The tide stopped at its door handle.
  const [Z, y] = [-29.8, 7.6],
    [w, h] = [1.7, 2.7];
  for (const s of [-1, 1]) wash(m, [s < 0 ? -13.4 : w / 2, 0, Z], [s < 0 ? -w / 2 : 13.4, 0, Z], y, y + 6.4, { ...brick, tint: 0xb29c90, foot: 0.2 });
  m.quad([-w / 2, y + h, Z], [w / 2, y + h, Z], [w / 2, y + 6.4, Z], [-w / 2, y + 6.4, Z], { ...brick, tint: 0xb29c90, foot: 0 });
  m.quad([13.4, y, Z - 0.5], [w / 2, y, Z - 0.5], [w / 2, y + 6.4, Z - 0.5], [13.4, y + 6.4, Z - 0.5], { tex: 'plaster', tint: 0xb8aa98, solid: 'stone', cell: 3 });
  m.quad([-w / 2, y, Z - 0.5], [-13.4, y, Z - 0.5], [-13.4, y + 6.4, Z - 0.5], [-w / 2, y + 6.4, Z - 0.5], { tex: 'plaster', tint: 0xb8aa98, solid: 'stone', cell: 3 });
  for (const s of [-1, 1]) m.quad(...((s < 0 ? [[-w / 2, y, Z], [-w / 2, y, Z - 0.5], [-w / 2, y + h, Z - 0.5], [-w / 2, y + h, Z]] : [[w / 2, y, Z - 0.5], [w / 2, y, Z], [w / 2, y + h, Z], [w / 2, y + h, Z - 0.5]]) as [P, P, P, P]), slab);
  m.quad([-w / 2, y + h, Z - 0.5], [w / 2, y + h, Z - 0.5], [w / 2, y + h, Z], [-w / 2, y + h, Z], slab);
  m.box(0, y + 6.4, -32.6, 26.8, 0.3, 5.6, { ...boards, tint: 0x7a6e66 });
  r.mark('nine', 0, y, Z, 0);
  m.box(-3.6, y, -33.4, 2.2, 0.85, 1.2, { ...boards, cell: 99 }, 'b');
  r.mark('page', -3.6, y + 0.9, -33.4);
  r.mark('kettle', 4, y + 0.9, -34);
  m.box(4, y, -34.2, 1.6, 0.9, 1.2, { ...d.iron, cell: 99 }, 'b');
  m.lamp(1, y + 3, -32.6, 0xffc27a, 9, 1.7);
  // A door with the water still behind it, and what is behind that.
  r.mark('patch', -10.6, paving(6) + 0.05, 10.4);
  // The way in from the bottom of the vat: an alley a storey up, and stairs down the front of No. 4.
  shelf(m, [13.5, 8, 21.3], [4.4, 8, 21.3], 3.6, { foot: 0, coat: { ...brick, tint: 0x6e8298 } });
  flight(m, [5.9, 2, 10.4], [5.9, 8, 19.5], 3, { foot: 2, coat: { ...brick, tint: 0x6e8298 }, rail: 'l' });
  // The lock: while the street is full, a wall across it and steps up behind.
  const lock = 27.4;
  for (const [a, e, y0] of [[-13.4, 3.6, 0], [7, 13.4, 0], [3.6, 7, 3.6]] as const) m.box((a + e) / 2, y0, lock, e - a, TIDE + 0.7 - y0, 1.6, { ...brick, tint: 0x6e8298 }, y0 ? 'ew' : 'bew', slab);
  for (const [x, f] of [[3.6, 1], [7, -1]] as const) m.quad(...((f > 0 ? [[x, 0, lock + 0.8], [x, 0, lock - 0.8], [x, 3.6, lock - 0.8], [x, 3.6, lock + 0.8]] : [[x, 0, lock - 0.8], [x, 0, lock + 0.8], [x, 3.6, lock + 0.8], [x, 3.6, lock - 0.8]]) as [P, P, P, P]), dry);
  d.sluice(m, 5.3, 0, lock + 1.1, 3.4, 3.6, { open: dryNow ? 1 : 0, dye: 'blue' });
  flight(m, [3.6, 0, 33.7], [-10.2, TIDE + 0.7, 33.7], 3.2, { foot: 0, rail: 'r' });
  shelf(m, [-11.8, TIDE + 0.7, 35.4], [-11.8, TIDE + 0.7, lock + 0.8], 3.2, { foot: 0 });
  if (!dryNow) {
    r.water(0, TIDE, (lock - 0.8 - 35.4) / 2, 26.8, lock - 0.8 + 35.4, TIDE, d.dyes.blue.liquid, { murk: 0.55, dye: 'blue', mirror: 0x9fc4ec });
    glow(m, r, [-13, 13, -29, 26], TIDE, 'blue', 0.55, 12);
  } else {
    for (const [x, z, w0, d0, y0] of [[2, 14, 8, 6, 2], [-1, -4, 7, 6, 4], [1, -18, 8, 5, 6]] as const) r.water(x, y0 + 0.06, z, w0, d0, 0.06, d.dyes.blue.liquid, { shallow: true, murk: 0.8, mirror: d.dyes.blue.glow });
    for (const [z, y0] of [[14, 2], [-4, 4], [-18, 6], [30, 0]] as const) d.light(m, r, z > 0 ? 6.4 : -6.4, y0, z, { kind: 'post', h: 3.4, reach: 13, power: 1.9, yaw: z > 0 ? -1.57 : 1.57 });
  }
  streetDress(m, r, TIDE, paving);
  portal(m, r, 'dy-18', { lamp: dryNow });
  portal(m, r, 'dy-19');
  tap(m, r, 7.8, paving(-18), -26.6, Math.PI);
  for (const [x, z] of [[3, 12], [-4, -6], [4, -18]] as const) r.mark('den', x, paving(z), z);
  for (const [x, z] of [[-2, 16], [2, 0], [0, -20]] as const) r.mark('haunt', x, paving(z), z);
};

export default { sluicehead, tidemark };
