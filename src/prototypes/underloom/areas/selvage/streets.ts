/** The street, its houses, the toll gate in the west side, the drying house and the yard behind. */
import * as T from 'three';
import type { Coat, P } from '../mason';
import { half } from './hull';
import { oak, tint, trim, type Kit } from './kit';

const east = -Math.PI / 2, // houses on the east side face west, and the other way about
  west = Math.PI / 2;

export function streets(k: Kit) {
  paving(k);
  arch(k);
  eastRow(k);
  westRow(k);
  dryingHouse(k);
  yard(k);
  overhead(k);
  redLine(k);
}

/** What the town paints its walls with: whatever was left over from the dyeing, and a great deal of lime. */
export const wash = { cream: 0xead6b2, rose: 0xdc9682, sage: 0xaabf90, honey: 0xdcb880, plum: 0xa286b0 };

/** Rows of [z, left, right, worn]: the street wanders, because the houses were here first. `worn` is where feet go. */
const way: [number, number, number, number][] = [
  [39.4, -2.6, 7.2, 2.3],
  [34, 0.2, 7, 3],
  [29, 0.9, 7.1, 4],
  [25, 1.3, 6.4, 3.9],
  [19, 1.4, 6.2, 3.8],
  [14.4, 0.4, 6.6, 3.6],
  [10, -5.2, 7.2, 3.2],
  [4.6, -5.9, 7.7, 3],
  [-5, -5.9, 7.7, 2.8],
  [-9, -2.2, 7.4, 2.6],
  [-15, -2, 7, 2.5],
  [-21.5, -2, 7.2, 2.4],
  [-25, -3.6, 7.6, 2.2],
  [-29.4, -3.6, 7.6, 2],
];
/** What of the deck lies under the paving, from south to north: a good step in from both its edges. */
export function lane(s: number, n: number): [number, number] | null {
  let [l, r] = [-99, 99];
  if (s > way[0][0] || n < way.at(-1)![0]) return null;
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]];
    if (b[0] >= s || a[0] <= n) continue;
    for (const z of [Math.min(s, a[0]), Math.max(n, b[0])]) {
      const t = (a[0] - z) / (a[0] - b[0]);
      l = Math.max(l, a[1] + (b[1] - a[1]) * t);
      r = Math.min(r, a[2] + (b[2] - a[2]) * t);
    }
  }
  return [l + 0.5, r - 0.5];
}
function paving(k: Kit) {
  const { m } = k,
    y = 0.05,
    setts: Coat = { tex: 'sv-setts', tint: 0xc8b0b4, solid: 'stone', cell: 2 },
    slab: Coat = { tex: 'slab', tint: 0xd8c0b8, solid: 'stone', cell: 2 },
    kerb: Coat = { tex: 'stone', tint: tint.pale, solid: 'stone', cell: 9 };
  for (let i = 1; i < way.length; i++) {
    const [s, l0, r0, c0] = way[i - 1],
      [n, l1, r1, c1] = way[i],
      square = s <= 10 && n >= -9;
    // The picture is a whole street wide, worn smooth down its middle, and bends with the way.
    const uv = (x: number, c: number, z: number): [number, number] => [(x - c) / 6.4 + 0.5, -z / 3.2];
    if (square) m.quad([l0, y, s], [r0, y, s], [r1, y, n], [l1, y, n], slab);
    else m.quad(
      [l0, y, s], [r0, y, s], [r1, y, n], [l1, y, n], setts,
      [uv(l0, c0, s), uv(r0, c0, s), uv(r1, c1, n), uv(l1, c1, n)]
    );
    for (const [a, b] of [
      [l0, l1],
      [r0, r1],
    ]) {
      const len = Math.hypot(b - a, s - n),
        c = Math.max(1, Math.round(len / 1.5)),
        p = (t: number): P => [a + (b - a) * t, 0, s + (n - s) * t],
        // Kerbstones: one in seven has been borrowed for something.
        high = Array.from({ length: c }, () => (k.r() < 0.14 ? 0 : k.pick(0.1, 0.15)));
      // Laid end to end, so an end shows only above a lower neighbour.
      high.forEach((h, j) => {
        const skip = 'b' + (high[j - 1] >= h ? 'w' : '') + (high[j + 1] >= h ? 'e' : '');
        if (h) k.along(p(j / c), p((j + 1) / c), (l) => m.box(l / 2, 0, 0, l, h, 0.26, kerb, skip));
      });
    }
  }
}

/** The toll gate in her west side, where the road comes on board. You come in under it. The way in is at z 12.3. */
export const TOLL = { x: -21.9, z: 12.3 };
function arch(k: Kit) {
  const { m } = k,
    stone: Coat = { tex: 'stone', tint: 0x9c8a6e, foot: 0.5, cell: 1.8 },
    H = 5.4;
  // The wall the shutter hangs in, flush with the end of the road.
  m.at(-24, 0, TOLL.z, -Math.PI / 2, () => {
    k.wall(13, 7.2, 0.6, [{ x: 0, w: 2.6, y: 0, h: 3 }], { ...stone, cell: 9 }, stone, true);
    m.box(0, -0.2, -1.1, 6.6, 0.25, 2.2, { tex: 'slab', tint: tint.pale, cell: 1.6 }, 'b');
  });
  m.at(TOLL.x, 0, TOLL.z, -Math.PI / 2, () => {
    m.arch(0, 0, 0, 13, H, 6.4, 4.7, 3, stone, 8);
    for (const s of [-1, 1]) m.box(s * 3.18, 0, 0, 0.12, 1.52, 3.2, { ...stone, tint: 0xa89678, foot: 0.35, cell: 0.75 }, s > 0 ? 'be' : 'bw');
    // Ring stones, proud of the wall, on both faces.
    for (const [z, yaw] of [
      [1.5, 0],
      [-1.5, Math.PI],
    ])
      m.at(0, 0, z, yaw, () => {
        for (let i = 0; i < 11; i++) {
          const a = (Math.PI * (i + 0.5)) / 11;
          m.with(new T.Matrix4().makeRotationZ(a - Math.PI / 2).setPosition(Math.cos(a) * 3.2, 1.5 + Math.sin(a) * 3.2, 0), () =>
            m.box(
              0, 0, 0, 0.84, i === 5 ? 0.85 : k.pick(0.5, 0.62), i === 5 ? 0.4 : 0.22,
              { tex: 'slab', tint: i % 2 ? 0xb7a585 : 0xa39073, solid: false, cell: 9 }, 'nbew'
            ),
          );
        }
        for (const s of [-1, 1]) m.box(s * 3.72, 0, 0, 1.05, 1.5, 0.34, { ...stone, tint: 0xa39073, solid: 'stone' }, 'nb');
      });
    // The piers stand on broad feet, and between the feet lies a sill that the setts of the alley begin at.
    const foot: Coat = { tex: 'slab', tint: 0xa8987c, foot: 0.45, solid: 'stone', cell: 9 };
    for (const s of [-1, 1]) m.box(s * 4.84, 0, -0.02, 3.68, 0.2, 3.8, foot, 'b');
    m.box(0, 0, -0.68, 6, 0.075, 1.24, { ...foot, foot: 0, cell: 1.6, tint: 0xc4b292 }, 'bew');
    // Walk along the top.
    m.box(0, H, 0, 13.4, 0.24, 3.5, { tex: 'slab', tint: tint.pale, cell: 2.2 }, 'b');
    for (const z of [-1.55, 1.55])
      for (let i = 0; i < 8; i++) {
        const x = -5.9 + i * 1.69;
        if (z < 0 && (i === 0 || i === 7)) continue; // the ways on and off
        m.box(x, H + 0.24, z, 1.05, k.pick(0.5, 0.66), 0.34, stone, 'b');
      }
    // Toll hut. Nobody has paid since the shuttle stopped.
    k.house({
      x: -3.1, y: H + 0.24, z: 0.1, yaw: Math.PI, w: 2.3, d: 1.9, floors: [2], color: 0xa77b5c, tex: ['plank'], plinth: 0, lean: [1.5, -3],
      roof: { kind: 'z', rise: 1.25, eave: 0.35, sag: 0.05 },
      face: (_f, side) => {
        if (side === 's') k.window(0, 0.7, 0.75, 0.85, 'reader');
        if (side === 'e') k.door(0, 'door', { w: 0.9, h: 1.75, step: false });
        if (side === 'n') k.window(0.2, 0.7, 0.6, 0.7, 'home');
      },
    });
    m.at(0, 0, 1.5, 0, () => k.fascia(0, 4.98, 'town', 3.4));
    m.at(0, 0, -1.5, Math.PI, () => {
      k.fascia(0, 4.98, 'town', 3.4);
      k.banner(4.7, 4.9, 'comb', 1.05, 2.7);
      k.banner(-4.7, 4.9, 'bell', 1.05, 2.7);
      k.drip([-6.4, 5.4, 0.05], [-3.4, 5.4, 0.05], 0.9);
      k.drip([1.9, 5.4, 0.05], [5.6, 5.4, 0.05], 1.2);
    });
    m.at(0, 0, 1.5, 0, () => {
      k.drip([-6.4, 5.4, 0.05], [-2.4, 5.4, 0.05], 1.3);
      k.drip([3, 5.4, 0.05], [6.4, 5.4, 0.05], 0.8);
      k.wallLamp(-4.6, 2.9, { radius: 7, power: 0.9 });
      k.tufts([-6.4, 0, 0.1], [-3.4, 0, 0.1], 4, 0.45);
      k.tufts([3.4, 0, 0.1], [5.4, 0, 0.1], 3, 0.4);
    });
    k.lantern(0, 4.66, 0, { drop: 0.35, radius: 9, power: 1.25, size: 1.25 });
  });
  k.crate(-19.3, 0, 18.3, 0.95);
  k.crate(-18.4, 0, 18.7, 0.8);
  k.crate(-19.2, 0.76, 18.3, 0.7);
  k.barrel(-19.2, 0, 7.2, 1.05, 0.4);
  k.sack(-19.4, 0, 6.3, 0.6);
  k.sack(-18.8, 0, 5.7, 0.5);
}

function eastRow(k: Kit) {
  const { m } = k;
  // The tall one by the arch is being mended, slowly, by people who like the view from the scaffold.
  k.house({
    x: 11.1, z: 22.5, shutter: 0x5f9478, yaw: east, w: 6, d: 5.6, floors: [2.9, 2.8], jetty: 0.7, color: wash.plum, upper: wash.cream, lean: [1, -0.8], crook: [[-0.05, 0], [0.06, 0.05]], splay: true,
    roof: { kind: 'z', rise: 3.2, sag: 0.12, coat: { tex: 'shingle', tint: 0x7d9a86, solid: 'stone' } },
    face: (f, side, w) => {
      if (side === 's' && !f) {
        k.window(1.05, 0.95, 2.2, 1.25, 'shop');
        k.door(-1.55, 'door');
        k.sign(2.6, 2.05, 'lenses', 1.2);
      }
      if (side === 's' && f) for (const x of [-1.5, 1.2]) k.window(x, 0.75, 1, 1.35, x > 0 ? 'home' : 'dark', { shutters: true });
      if (side === 'n') {
        if (f) k.window(1.2, 0.8, 0.95, 1.3, 'lit', { shutters: true, box: true });
        else k.window(-1.2, 0.9, 0.95, 1.2, 'dark', { shutters: true });
        if (!f) k.pipe(w / 2 - 0.4, 5.4);
      }
      if (side === 'w' && f) k.window(0.6, 1.1, 0.8, 1.05, 'dark');
      // Its south end is what one meets coming up from the stern.
      if (side === 'e' && !f) {
        k.mural(-0.9, 0.8, 1.15, 'mflowers', wash.cream);
        k.window(1.4, 1, 0.9, 1.2, 'lit', { shutters: true, hood: true });
      }
      if (side === 'e' && f) k.quilt(0.4, 2.3, 1.5, 1.7, 0xa9b8c8);
    },
    gable: (side) => k.porthole(0, 1.15, side === 's' ? 0.55 : 0.42),
  });
  const pole: Coat = { ...oak, tint: 0x7d6a50, solid: 'wood', cell: 9 };
  for (const z of [19.8, 22.4, 25.2]) {
    // Outside the landings, so that whoever climbs the first one gets past them and can step off on to the upper.
    m.bar([6.1, 0, z], [6.08, 7.1, z], 0.075, pole, 5);
    if (z === 19.8) m.hold([6.1, 0.4, z], [6.08, 7.1, z], 'pole');
    if (z !== 22.4) k.beam([6.1, 2.2, z], [7.7, 2.15, z], 0.09, 0.09, trim);
  }
  k.deck(7, 2.3, 23.9, 1.45, 2.9, 0.1);
  k.deck(7.02, 4.35, 22.4, 1.45, 5.9, 0.1);
  k.rail([[6.36, 4.35, 19.6], [6.36, 4.35, 23.6]], 0.8, 'rope');
  k.crate(7, 2.3, 25, 0.8);
  k.bucket(6.7, 4.35, 23.6);
  k.bucket(7.4, 4.35, 21, 0.2);
  k.crate(7.1, 4.35, 24.9, 0.62);
  k.crate(7.35, 0, 24.9, 0.95);

  k.house({
    x: 11, z: 16.5, shutter: 0x6f9c98, yaw: east, w: 5.7, d: 5.4, floors: [3, 1.45], jetty: 0.5, color: wash.rose, upper: wash.cream, lean: [-0.8, 0.6], crook: [[0.05, 0.02], [-0.07, 0.06]],
    roof: { kind: 'x', rise: 2.3, coat: { tex: 'shingle', tint: 0x7fa894, solid: 'metal' } },
    face: (f, side) => {
      if (side === 's' && !f) {
        k.door(1.5, 'doorlit', { porch: true });
        k.window(-1.1, 0.95, 1.05, 1.35, 'home', { shutters: true, box: true, cast: 4 });
      }
      if (side === 's' && f) for (const x of [-1.8, 0, 1.8]) k.window(x, 0.35, 0.72, 0.8, x ? 'dark' : 'lit');
      if (side === 'n' && !f) {
        k.window(0.8, 1, 1, 1.3, 'reader', { shutters: true, hood: true });
        k.door(-1.4, 'doorround');
        k.wallLamp(-0.4, 2.5, { radius: 6, power: 0.8 });
      }
      if (side === 'w' && !f) {
        // All one sees of this side is the bit that sticks out past the stall.
        k.pipe(-2.5, 3.4);
      }
    },
    gable: () => k.window(0, 0.5, 0.6, 0.7, 'dark'),
  });
  k.pot(8, 0, 13.9, 0.5, 0.24);
  k.boots(8.02, 0.16, 15.8, -1.3);
  m.at(12.6, 6.1, 16.9, 0, () => chimney(k, 1.8));
  m.at(12.2, 6.2, 23.4, 0, () => chimney(k, 3.2));
  // Behind: bread oven, wood and a tub, all on the promenade side.
  k.barrel(14.6, 0, 18.8, 1, 0.42);
  // What is left of the way through, between two houses that lean at each other, is where everybody keeps their winter: full to over one's head.
  stack(k, [13.75, 19.3], [16.05, 19.3], [15.35, 24.7], [13.75, 24.7], 2.7);
  k.bench(14.35, 0, 16.4, 1.7, west);
  k.tufts([14.1, 0, 19.4], [14.1, 0, 25.4], 5, 0.4);
  k.washing([14.2, 3.6, 24.6], [17.2, 2.9, 20.4], 0.3, ['shirt', 'socks', '', 'combis', 'rustshirt']);
  m.bar([17.2, 0, 20.4], [17.2, 3, 20.4], 0.08, { ...oak, tint: 0x7d6a50 }, 5);
}
function chimney(k: Kit, h: number) {
  const { m } = k;
  m.box(0, -1.2, 0, 0.8, h + 0.4, 0.7, { tex: 'stone', tint: 0xa07a62, uv: 1.3, cell: 9, foot: 0.3 }, 'b');
  m.box(0, h - 0.8, 0, 0.96, 0.14, 0.86, { tex: 'slab', tint: tint.pale, cell: 9 });
  for (const x of [-0.2, 0.2]) m.lathe(
    x, h - 0.66, 0, [[0, 0.13], [0.42, 0.1], [0.46, 0.14]], 6, { tex: 'sv-wash', tint: tint.rust, solid: false, cell: 9 }
  );
  k.flues.push(m.world(0, h, 0));
}

function westRow(k: Kit) {
  const { m } = k;
  k.house({
    x: -3.4, z: 20.4, shutter: 0x8e6c94, yaw: west, w: 9.6, d: 6.6, floors: [3.1, 2.8], jetty: 0.8, color: wash.sage, upper: wash.cream, lean: [0.8, 0.4], crook: [[0.03, 0.01], [-0.06, 0.05]], splay: true,
    roof: { kind: 'x', rise: 2.9, sag: 0.4, coat: { tex: 'shingle', tint: 0xa8705c, solid: 'stone' } },
    face: (f, side) => {
      if (side === 's' && !f) {
        k.door(-3.4, 'door');
        k.window(-0.9, 0.95, 2.3, 1.25, 'shop');
        k.fascia(-0.9, 2.42, 'stove', 2.2);
        k.door(1.6, 'doorround', { porch: true });
        k.window(3.5, 1, 1, 1.35, 'home', { shutters: true, box: true });
        k.pipe(4.5, 5.6);
      }
      if (side === 's' && f) {
        for (const x of [-3.4, -0.5, 2.6]) k.window(
          x, 0.75, 1.05, 1.35, ['dark', 'lit', 'reader'][Math.round((x + 3.4) / 3)], { shutters: true, box: x < 0 }
        );
        k.banner(1.05, 2.7, 'nib', 0.95, 2.4, 0.4);
      }
      if (side === 'n') for (const x of [-3, 0.4, 3.4]) k.window(
        x, 0.95, 0.95, 1.25, f && x > 0 ? 'lit' : 'dark', { shutters: !f, box: !!f && x < 0 }
      );
      if (side === 'n' && !f) k.door(1.9, 'door');
      if (side === 'e' && !f) k.window(0.6, 1, 1, 1.3, 'home', { shutters: true });
      if (side === 'e' && !f) k.mural(-1.7, 0.78, 1, 'mflowers', wash.cream);
      if (side === 'e' && f) k.window(-1.2, 0.8, 0.9, 1.25, 'lit', { shutters: true });
      if (side === 'e' && f) k.quilt(1.5, 2.2, 1.5, 1.6, 0xc9b8d0);
      if (side === 'w' && !f) {
        k.mural(-0.5, 1, 1.1, 'mneedle', wash.cream);
        woodpile(k, 2, 1.8);
      }
      if (side === 'w' && f) k.window(0.4, 0.8, 1, 1.25, 'dark', { shutters: true });
    },
    gable: (side) => k.window(side === 'e' ? 0.3 : -0.2, 0.6, 0.8, 0.95, side === 'e' ? 'lit' : 'dark'),
  });
  m.at(-5, 7.8, 22.6, 0, () => chimney(k, 2));
  m.at(-5.1, 8, 17.4, 0, () => chimney(k, 1.7));
  // Dormer on the yard side that has always been open.
  k.house({ x: -5.6, y: 6.3, z: 20, yaw: -west, w: 1.6, d: 1.7, floors: [1.35], color: wash.rose, plinth: 0, lean: [0, 2], roof: { kind: 'z', rise: 0.8, eave: 0.3, sag: 0.02 }, face: (_f, s) => s === 's' && k.window(0, 0.25, 0.8, 0.9, 'reader') });
  // Street furniture on this side.
  k.bench(0.75, 0.05, 20.2, 1.9, west);
  k.barrel(0.7, 0, 24.9, 0.95, 0.38);
  k.pot(0.55, 0, 22.9, 0.55, 0.25);
  k.pot(0.6, 0, 18.2, 0.45, 0.22, 0x7a6a5a);
  k.boots(0.55, 0.05, 23.5, 1.4);
  k.tufts([0.3, 0, 15.8], [0.3, 0, 17.6], 3, 0.35);

  // The first house one meets. Its blind side is to the gate, so somebody has painted on it where to go; its long side is the alley.
  k.house({
    x: -13.3, z: 8.2, shutter: 0x5f9c94, yaw: west, w: 6.4, d: 8.4, floors: [3, 1.7], jetty: 0.5, color: wash.rose, upper: wash.cream, lean: [0.6, -0.5], crook: [[0.05, 0.02], [-0.11, 0.04]], splay: true,
    roof: { kind: 'z', rise: 2.9, sag: 0.34, eave: 0.75, coat: { tex: 'shingle', tint: 0x9a6a62, solid: 'metal' } },
    face: (f, side) => {
      if (side === 's' && !f) {
        k.door(-1.6, 'doorlit', { porch: true });
        k.window(1.3, 0.95, 1.7, 1.2, 'shop', { cast: 5 });
      }
      if (side === 's' && f) k.sign(-2.5, 0.2, 'three', 1.3);
      if (side === 'w' && !f) {
        // The passage from the street to the yard runs along this wall.
        woodpile(k, -3.05, 1.5);
        k.window(1.8, 1, 0.95, 1.25, 'reader', { shutters: true, box: true });
        k.door(-1.2, 'door', { porch: true });
        k.wallLamp(0.55, 2.35, { radius: 8, power: 1.1 });
        k.pipe(3.4, 4.2);
      }
      if (side === 'w' && f) {
        for (const x of [-2.7, -0.4]) k.window(x, 0.42, 0.8, 0.85, x < -1 ? 'lit' : 'home');
        k.quilt(2.2, 1.45, 1.9, 1.75, 0xb7a6cc);
      }
      if (side === 'e' && !f) {
        k.window(-1.6, 1, 0.95, 1.2, 'dark', { shutters: true });
        k.pipe(1.2, 4.1);
      }
      if (side === 'n' && !f) {
        k.mural(1.45, 0.82, 1.8, 'mkettle', wash.cream);
        k.window(-2, 1, 0.9, 1.2, 'lit', { shutters: true, box: true });
      }
      if (side === 'n' && f) for (const x of [-1.7, 0.9]) k.window(x, 0.42, 0.8, 0.85, x < 0 ? 'lit' : 'dark');
    },
    gable: (side) => (side === 's' ? k.porthole(0, 1.05, 0.62) : k.window(0, 0.7, 0.7, 0.8, 'home')),
  });
  m.at(-15, 5.9, 9.6, 0, () => chimney(k, 2.2));
  k.barrel(-8.1, 0, 11.6, 0.9, 0.36);
  k.sack(-8, 0, 5.3, 0.55);
}

/** Split logs filling a gap: four corners as seen from above, front pair first. Ends of logs in front and behind, boards and stones on top. */
function stack(k: Kit, a: [number, number], b: [number, number], c: [number, number], d: [number, number], h: number) {
  const { m } = k,
    dark: Coat = { ...trim, tint: 0x5a4238, cell: 9 },
    up = ([x, z]: [number, number], y: number): P => [x, y, z];
  for (const [p, q] of [[b, a], [d, c]] as const) {
    const w = Math.hypot(q[0] - p[0], q[1] - p[1]),
      out = Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
    m.quad(up(p, 0), up(q, 0), up(q, h), up(p, h), { ...dark, solid: 'wood' });
    m.at(p[0], 0, p[1], out, () => {
      const s = 0.36;
      for (let j = 0; j * s * 0.88 < h - s * 0.5; j++) for (let i = 0; (i + (j % 2) * 0.5 + 0.5) * s < w; i++) {
        const [x, y, r] = [(i + 0.5 + (j % 2) * 0.5) * s, s * 0.5 + j * s * 0.88, s * (0.46 + ((i * 5 + j * 3) % 4) * 0.02)];
        m.poly(Array.from({ length: 6 }, (_, n): P => [x + Math.cos(n * 1.047 + i) * r, y + Math.sin(n * 1.047 + i) * r, 0.04 + ((i * 3 + j) % 4) * 0.03]), { ...trim, cell: 9, solid: false, tint: [0xb08a68, 0xd0aa80, 0xa07a5c][(i + j * 2) % 3] });
      }
    });
  }
  // A lid that slopes, of whatever sheets there were.
  m.quad(up(a, h), up(b, h), up(c, h + 0.5), up(d, h + 0.5), { tex: 'shingle', tint: 0xa88474, solid: 'wood', cell: 4 });
  m.quad(up(c, h), up(d, h), up(d, h + 0.5), up(c, h + 0.5), dark);
}

/** Split logs under a bit of roof, against a wall: x along it, `w` long. */
function woodpile(k: Kit, x: number, w: number) {
  const { m } = k,
    c: Coat = { ...trim, tint: 0x8a6650, cell: 9 };
  // Only the ends show. Behind them it is dark.
  m.box(x, 0, 0.24, w - 0.06, 1.12, 0.44, { ...c, tint: 0x5a4238 }, 'nb');
  for (let j = 0; j < 4; j++) for (let i = 0; i < Math.round(w / 0.3) - (j % 2); i++) {
    const q = x - w / 2 + 0.17 + i * 0.3 + (j % 2) * 0.15,
      z = 0.49 + ((i * 3 + j) % 4) * 0.02;
    m.poly(Array.from({ length: 6 }, (_, n): P => [q + Math.cos(n * 1.047 + i) * 0.15, 0.15 + j * 0.27 + Math.sin(n * 1.047 + i) * 0.15, z]), { ...c, tint: (i + j) % 3 ? 0xb08a68 : 0xd0aa80 });
  }
  m.clip(x, 0, 0.3, w, 1.2, 0.56, 'wood');
  for (const s of [-1, 1]) k.beam([x + (s * w) / 2, 0, 0.62], [x + (s * w) / 2, 1.5, 0.62], 0.09, 0.09, trim, 'b');
  m.quad([x - w / 2 - 0.15, 1.42, 0.8], [x + w / 2 + 0.15, 1.42, 0.8], [x + w / 2 + 0.15, 1.85, 0], [x - w / 2 - 0.15, 1.85, 0], { tex: 'shingle', tint: 0xa88474, solid: 'wood', cell: 9 });
  m.quad([x + w / 2 + 0.15, 1.36, 0.8], [x - w / 2 - 0.15, 1.36, 0.8], [x - w / 2 - 0.15, 1.79, 0], [x + w / 2 + 0.15, 1.79, 0], trim);
}

/** Five storeys of other people's sheets. The tallest thing on this side, with a gallery all the way round. */
function dryingHouse(k: Kit) {
  const { m } = k,
    y = 4.7;
  k.house({
    x: 11.3, z: -14.4, yaw: east, w: 10.4, d: 6.4, floors: [
      4.6, 2.9, 2.6
    ], jetty: 0.55, shutter: 0x6f9c98, color: wash.honey, upper: wash.cream, tex: ['sv-wash', 'sv-wash', 'plank'], lean: [0.8, 1], crook: [[0, 0], [0.04, 0.02], [-0.05, 0.03]],
    roof: { kind: 'x', rise: 3, sag: 0.45 },
    face: (f, side, w) => {
      if (side === 's' && !f) {
        k.door(-0.4, 'door', { w: 2.4, h: 2.9, step: false });
        k.window(-3.2, 1, 1.5, 1.4, 'home', { cast: 4.5 });
        k.window(2.9, 1, 1.9, 1.3, 'shop');
        k.fascia(-0.4, 3.35, 'stove', 2.6);
        k.pipe(4.9, 4.4);
      }
      if (side === 's' && f === 1) {
        k.door(0, 'doorlit', { y: 0.1, h: 2.1, step: false });
        for (const x of [-3.2, 3]) k.window(x, 0.75, 1.1, 1.4, x < 0 ? 'lit' : 'dark', { shutters: true });
      }
      if (side === 's' && f === 2) for (const x of [-3.3, -1.1, 1.1, 3.3]) k.window(x, 0.7, 1.2, 1.3, x === 1.1 ? 'lit' : 'dark');
      if (side === 'e' && f) k.window(f === 1 ? -1.4 : 0.4, 0.8, 1, 1.2, f === 1 ? 'reader' : 'dark', { shutters: f === 1 });
      if (side === 'e' && !f) {
        k.window(0.8, 1.1, 1, 1.4, 'lit', { shutters: true, hood: true });
        k.wallLamp(-1.6, 2.9, { radius: 8, power: 1 });
      }
      if (side === 'w' && !f) k.window(0, 1.2, 1.2, 1.4, 'dark', { shutters: true });
      if (side === 'w' && f === 1) k.window(0.9, 0.8, 1, 1.3, 'home', { shutters: true });
      // What one sees first, coming in at the hatch: a needle with its thread, going the way one should.
      if (side === 'n' && !f) {
        k.mural(3.75, 0.95, 1.3, 'mneedle', 0xead6b2);
        k.wallLamp(4.6, 2.75, { radius: 7, power: 1.1 });
      }
      if (side === 'n' && f) for (const x of [-3, 0, 3]) k.window(
        x, 0.75, 1, 1.25, x && f === 1 ? 'dark' : f === 1 ? 'lit' : 'dark', { box: f === 1 }
      );
      if (side === 'n' && f === 2) k.pipe(w / 2 - 0.3, 2.4, 0.14, false);
    },
    gable: (side) => k.window(0, 0.9, 1.1, 1.1, side === 'e' ? 'lit' : 'dark'),
  });
  // Gallery at the town's second level.
  k.deck(6.75, y, -14.4, 1.65, 13.3);
  k.deck(11, y, -8.4, 6.9, 1.4);
  k.deck(11, y, -20.4, 6.9, 1.4);
  k.deck(15.2, y, -19, 1.5, 4.2);
  k.rail([[7.6, y, -7.72], [14.4, y, -7.72], [14.4, y, -9.1]]);
  k.rail([[5.95, y, -7.75], [5.95, y, -13.6]]);
  k.rail([[5.95, y, -16.5], [5.95, y, -21.05], [15.9, y, -21.05], [15.9, y, -17]]);
  for (const z of [-8, -11.4, -17.6, -20.8]) {
    m.at(7.95, y, z, east, () => k.knee(0, -0.2, 1.9, 1.5, 0.22));
  }
  for (const x of [8.4, 11, 13.6]) m.at(x, y, -9.15, 0, () => k.knee(0, -0.2, 1.4, 1.2, 0.2));
  k.pot(7.35, y, -10.6, 0.5, 0.22);
  k.pot(7.4, y, -19, 0.55, 0.24, 0x7a6a5a);
  k.stool(12.6, y, -8.6);
  k.bucket(13.2, y, -8.5);
  // Outside stair from the promenade.
  m.at(15.25, 0, -8.6, Math.PI, () => {
    k.steps(0, 0, 0, 1.3, 19, y / 19, 0.42, { tex: 'plank', tint: tint.board, solid: 'wood' }, 0);
    k.rail([[-0.68, 0.3, 0.3], [-0.68, y, 7.9]], 0.95);
  });
  // Up on the ridge, a bath. It fills itself, and somebody has left a hat in it.
  m.at(10.6, 13.05, -11.6, 0.2, () => {
    m.lathe(
      0, 0, 0, [[0, 0.55], [0.16, 0.66], [0.7, 0.86], [0.74, 0.92]], 9,
      { tex: 'verdigris', tint: 0x8aa08e, solid: 'metal', cell: 9 }, false
    );
    m.lathe(0, 0.5, 0, [[0, 0.74], [0.001, 0.01]], 9, { tex: 'iron', tint: 0x5d6656, solid: 'cloth', cell: 9 }, false);
    m.lathe(
      0.2, 0.5, 0.1, [[0, 0.32], [0.04, 0.3], [0.05, 0.17], [0.24, 0.13], [0.25, 0.02]], 8,
      { tex: 'cloth', tint: 0x4a3a30, solid: false, double: true, cell: 9 }
    );
  });
  k.beam([10.4, 12.7, -13.4], [10.4, 12.7, -10], 0.14, 0.14, trim);
  // Racks that swing out over the street. The line between is for washing, and for you.
  for (const z of [-10.4, -18.2]) {
    k.beam([6.6, 9.6, z], [2.6, 10.2, z], 0.16, 0.16, oak);
    k.beam([6.8, 7.9, z], [4.4, 9.9, z], 0.12, 0.12, trim);
  }
  k.washing([2.8, 10.1, -10.4], [2.8, 10.1, -18.2], 0.5, ['sheet', 'greensheet', '', 'sheet', 'apron', 'towel', 'greensheet']);
  k.washing(
    [4.6, 9.95, -10.4], [4.6, 9.95, -18.2], 0.35, ['shirt', '', 'combis', 'rustshirt', '', 'socks', 'shirt', 'sheet'],
    true
  );
}

/** Where the Nibs live, who come and go. */
export const hutch: P = [-18, 0, 21.4];
/** Behind the west houses: washing, beds of moss, the Eye. */
function yard(k: Kit) {
  const { m } = k;
  const setts: Coat = { tex: 'sv-setts', tint: 0xbea6ac, solid: 'stone', cell: 2 },
    // Laid along the alley, so the worn part runs from the street to the Eye.
    lay = (a: P, b: P, c: P, d: P) => m.quad(
      a, b, c, d, setts, [a, b, c, d].map(([x, , z]): [number, number] => [(z - 13.4) / 6.4 + 0.5, x / 3.2])
    );
  lay([-7.6, 0.04, 15.2], [0.5, 0.034, 15.2], [0.2, 0.034, 11.8], [-7.6, 0.04, 11.8]);
  lay([-20.62, 0.04, 15.3], [-7.6, 0.04, 15.2], [-7.6, 0.04, 11.8], [-20.62, 0.04, 9.3]);
  // Round the corner into the square, as far as its kerb.
  lay([-7.6, 0.04, 11.8], [-2.9, 0.036, 11.8], [-5.25, 0.036, 9.95], [-5.9, 0.036, 9.4]);
  k.washing([-7.2, 4, 23.6], [-14.2, 3.4, 25.2], 0.45, ['sheet', 'shirt', 'socks', '', 'greensheet', 'apron']);
  k.washing([-7.1, 3.7, 16.2], [-15.6, 3.3, 16.6], 0.5, ['combis', '', 'rustshirt', 'towel', 'sheet', '', 'socks']);
  for (const [x, z, h] of [
    [-14.2, 25.2, 3.5],
    [-15.6, 16.6, 3.4],
  ]) {
    m.bar([x, 0, z], [x, h, z], 0.09, { ...oak, tint: 0x7d6a50 }, 5);
    m.hold([x, 0.4, z], [x, h, z], 'pole');
    k.beam([x - 0.5, h - 0.1, z], [x + 0.5, h - 0.1, z], 0.08, 0.08, trim);
  }
  // Raised beds. Felt moss grows on anything here if you leave it cross.
  for (const [x, z, w, d] of [
    [-15.2, 19.6, 2.2, 1.1],
    [-15.4, 22.4, 1.8, 1.1],
    [-10.2, 25.1, 2.6, 1],
  ]) {
    m.box(
      x, 0, z, w, 0.45, d, { ...oak, tint: tint.board, foot: 0.4, cell: 9 }, 'b',
      { tex: 'cloth', double: true, tint: 0x74724e, solid: 'earth', cell: 1.4 }
    );
    k.tufts([x - w / 2 + 0.2, 0.44, z], [x + w / 2 - 0.2, 0.44, z], 5, 0.7, 0x858a5a);
  }
  // Hutch for Nibs, who come and go.
  m.at(...hutch, 0.9, () => m.small(() => {
    m.box(0, 0.12, 0, 2.2, 0.95, 1.3, { tex: 'plank', tint: tint.rust, solid: 'wood', foot: 0.4, cell: 9 }, 'b');
    m.at(
      0, 1.07, 0, 0,
      () => k.roof(2.2, 1.3, { kind: 'x', rise: 0.55, eave: 0.25, sag: 0.04 }, { tex: 'plank', tint: tint.rust })
    );
    for (const x of [-0.55, 0.55]) m.with(new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(
      x, 0.52, 0.66
    ), () => m.lathe(0, 0, 0, [[0, 0.3], [0.05, 0.27]], 9, { tex: 'iron', tint: 0x1c1512, solid: false, cell: 9 }));
  }));
  k.crate(-8.1, 0, 23.2, 0.95);
  k.crate(-8.2, 0.76, 23.1, 0.7);
  k.barrel(-7.4, 0, 18.4, 0.95);
  k.bench(-9.6, 0, 12.4, 1.6, 0);
  k.tufts([-half(24) + 0.6, 0, 24], [-half(14) + 0.7, 0, 14], 8, 0.5);
  k.tufts([-7, 0, 16], [-7, 0, 24.6], 6, 0.4);
  k.lampPost(-7.9, 0, 15.8, -2.2, { radius: 9 });
}

/** Everything strung across the gap between the rows. Whatever hangs up here hangs from something: a wall, a rail, or a mast with its foot on a roof. */
function overhead(k: Kit) {
  const { m } = k,
    mast = (x: number, y: number, z: number, h: number) => {
      m.bar([x, y - 0.6, z], [x, y + h, z], 0.08, { ...oak, tint: 0x7d6a50, cell: 9 }, 5, 0.06);
      for (const s of [-1, 1]) k.beam([x + s * 0.55, y - 0.35, z], [x, y + h * 0.45, z], 0.07, 0.07, trim, 'tb');
    };
  mast(8.8, 5.2, 17.6, 1.5);
  k.washing([0.8, 5.6, 18.4], [8.8, 6.6, 17.6], 0.6, ['shirt', 'sheet', '', 'socks', 'rustshirt', 'towel']);
  k.festoon([0.8, 5.3, 15.75], [7.85, 4.3, 13.8], 0.75, 9, 0.85);
  k.festoon([5.95, 5.6, -7.75], [-2.55, 5.9, -11.05], 0.9, 9, 0);
  // The long line for people with a crook: ridge to thimble, and a ring let down from each of its knots.
  mast(8.4, 8.8, 22.5, 3.6);
  const line: P[] = [[8.4, 12.3, 22.5], [3.6, 12, 20], [1.5, 14, 6], [-3.5, 15, -8.5], [-9.7, 15.7, -15.6]];
  for (let i = 1; i < line.length; i++) {
    k.cord(line[i - 1], line[i], 0.25, 0.035, { tex: 'rope', tint: tint.rope, cell: 9 });
    if (i < line.length - 1) m.bar(line[i], [line[i][0], line[i][1] - 0.4, line[i][2]], 0.03, { tex: 'rope', tint: tint.rope, solid: false, cell: 9 }, 4);
  }
}

/** The red line: from the gate, over the alley, past the post with the arms, to Oakum's. Anybody who comes in tired looks up and follows it, and nobody has to be asked. */
export const LINE: P[] = [[-20.3, 4.75, 12.3], [-9.3, 4.1, 12.7], [-0.9, 4.05, 11.6], [5.6, 3.35, 3.15]];
function redLine(k: Kit) {
  const [, b] = LINE;
  k.beam([-9.4, 3.6, 11.1], [b[0], b[1] + 0.1, b[2] + 0.1], 0.11, 0.11, trim);
  k.beam([-9.4, 2.7, 11.3], [-9.33, 3.8, 12.1], 0.08, 0.08, trim, 'tb');
  for (let i = 1; i < LINE.length; i++) k.pennants(LINE[i - 1], LINE[i], [0.7, 0.5, 0.8][i - 1], 0.7, i > 1 ? [LINE[i]] : undefined);
}
