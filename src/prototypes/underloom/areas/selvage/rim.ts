/**
 * The tall houses round the rim, their backs to the town and their best windows to the view, and the two towers over the toll gate. They are
 * what one sees of the town from anywhere else, and what makes the square a square. Three places are left open to look out by: south-west to
 * the Toll Road, east to the mill, south to the Roll.
 */
import type { Coat, P } from '../mason';
import { TOP } from './heights';
import { half } from './hull';
import { oak, tint, trim, type Kit } from './kit';
import { TOLL } from './streets';

interface Rim {
  side: -1 | 1;
  /** Where along the rim its middle is. */
  z: number;
  w: number;
  d: number;
  /** What it stands on: the deck, or the terrace. */
  y?: number;
  floors: number[];
  rise: number;
  /** Gable to the view; else its long side. */
  gable: boolean;
  /** Its lowest storey is posts, to walk through under. */
  open?: boolean;
  color: number;
  upper: number;
  framed: boolean;
}
const rows: Rim[] = [
  // On the terrace, behind Quillon's.
  { side: -1, z: -20.4, w: 6, d: 4.3, y: TOP, floors: [2.9, 2.8, 2.8], rise: 4.2, gable: true, color: 0x9db49a, upper: 0xc4cfa4, framed: true },
  { side: -1, z: -13.2, w: 7.4, d: 4.4, y: TOP, floors: [3, 2.9, 2.9, 2.8], rise: 4.6, gable: true, color: 0xa9c0a0, upper: 0xd8dcb4, framed: true },
  { side: -1, z: -5.6, w: 6.6, d: 4.3, y: TOP, floors: [2.9, 2.9, 2.7], rise: 4.4, gable: false, color: 0x8fb0a4, upper: 0xc2d2b4, framed: false },
  // South of the gate, past the gap.
  { side: -1, z: 32.6, w: 7, d: 5, floors: [3.2, 3, 2.9], rise: 4.4, gable: true, open: true, color: 0xe0b066, upper: 0xecca90, framed: true },
  // Down the east side. The second is on legs: under it one goes from the gate to the yard with the hatch in it, and sees out over her side.
  { side: 1, z: -38, w: 6.6, d: 5, floors: [3.2, 2.9, 2.8], rise: 4, gable: true, color: 0xd4b07c, upper: 0xe0c898, framed: false },
  { side: 1, z: -26.4, w: 7.4, d: 5.4, floors: [3.7, 3, 2.9, 2.8], rise: 4.6, gable: true, open: true, color: 0xd8b888, upper: 0xe6d2a8, framed: true },
  { side: 1, z: -12.2, w: 5.4, d: 5.2, floors: [3.2, 3, 3, 2.9, 2.8], rise: 4.6, gable: true, color: 0xa094b8, upper: 0xd0c4d0, framed: true },
  { side: 1, z: 14.1, w: 7.4, d: 5.4, floors: [3.3, 3, 3, 2.9, 2.9], rise: 5, gable: true, open: true, color: 0xdc9c88, upper: 0xecc0a4, framed: true },
  { side: 1, z: 21.9, w: 7, d: 5, floors: [3.2, 3, 2.9, 2.8], rise: 4.4, gable: false, color: 0xd88e7c, upper: 0xe8b094, framed: false },
];

export function rim(k: Kit) {
  rows.forEach((q) => tall(k, q));
  gate(k);
}

/** A window as one sees it from a street away: the glass, a sill and a lintel. */
function pane(k: Kit, x: number, y: number, lit: boolean, w = 0.95, h = 1.35) {
  const kind = lit ? (k.r() < 0.3 ? 'home' : k.r() < 0.3 ? 'reader' : 'lit') : 'dark';
  k.panel(x, y, w, h, kind, 0.03, lit ? { glow: 0.88 } : {});
  k.m.box(x, y - 0.11, 0.07, w + 0.24, 0.11, 0.2, { ...trim, tint: tint.board, cell: 9 }, 'nbtew');
  k.m.box(x, y + h, 0.05, w + 0.2, 0.12, 0.14, { ...trim, cell: 9 }, 'nbtew');
}

/** The middle of a house's floor, and which way its best windows look. */
function stands(q: Rim) {
  const yaw = q.side * (Math.PI / 2 + Math.atan2(half(q.z + 3) - half(q.z - 3), 6)),
    [nx, nz] = [Math.sin(yaw), Math.cos(yaw)];
  return { x: q.side * (half(q.z) - 0.55) - (nx * q.d) / 2, y: q.y ?? 0, z: q.z - (nz * q.d) / 2, yaw };
}
/** The back of the i-th house, where its door is: the middle of the wall at the floor, z towards the town. `door` and `pane` are along x. */
export function doorstep(i: number) {
  const q = rows[i],
    { x, y, z, yaw } = stands(q);
  return { x: x - (Math.sin(yaw) * q.d) / 2, y, z: z - (Math.cos(yaw) * q.d) / 2, yaw: yaw + Math.PI, door: -q.w * 0.24, pane: q.w * 0.2 };
}

function tall(k: Kit, q: Rim) {
  const { m } = k,
    { x, y, z, yaw } = stands(q),
    tex = q.framed ? 'timbered' : 'sv-wash',
    floors = q.open ? q.floors.slice(1) : q.floors,
    foot = q.open ? q.floors[0] : 0;
  k.house({
    x, y: y + foot, z, yaw, w: q.w, d: q.d, floors, jetty: q.open ? 0.12 : 0.16, color: q.color, upper: q.upper, tex: floors.map((_, i) => (i || q.open ? tex : 'sv-wash')),
    plinth: q.open ? 0 : q.gable && q.w > 7 ? 0.42 : 0.5, lean: [0, 0], broad: true, crook: floors.map((_, i): [number, number] => [(i % 2 ? 0.035 : -0.03) * q.side, i % 2 ? 0.02 : -0.01]), roof: { kind: q.gable ? 'z' : 'x', rise: q.rise, eave: 0.5, sag: 0.3, far: true },
    face: (i, side, w, h) => {
      const back = side === 'n',
        view = side === 's';
      if (back && !i && !q.open) {
        // Shut. Whoever lives here is out looking at the view.
        k.panel(-w * 0.24, 0, 1.15, 2.2, k.r() < 0.5 ? 'door' : 'doorlit', 0.04);
        m.box(-w * 0.24, 0, 0.24, 1.6, 0.14, 0.44, { ...trim, tint: tint.pale, tex: 'slab', cell: 9 }, 'nb');
        return pane(k, w * 0.2, 0.95, k.r() < 0.34, 0.9, 1.2);
      }
      // At the height of one's eyes, along the side: something somebody painted there.
      if (!i && !q.open && !view && !back && !(q.z === -12.2 && side === 'e')) k.mural(0, 0.7, 1.25, w > 4.8 ? 'mneedle' : 'mflowers', 0xead6b2);
      const n = view || back ? Math.max(1, Math.floor(w / 2.4)) : i % 2 ? 1 : 0;
      for (let j = 0; j < n; j++) {
        if (k.r() < 0.12) continue;
        pane(k, n > 1 ? ((j + 0.5) / n - 0.5) * (w - 0.7) : w * 0.12, h * 0.27, k.r() < (view ? 0.5 : 0.34));
      }
    },
    gable: (_side, w, h) => w > 4 && pane(k, 0, h * 0.16, true, 0.75, 1),
  });
  const top = floors.reduce((a, b) => a + b, foot);
  m.at(x, y, z, yaw, () => {
    // A chimney, and the pot on it.
    const cx = q.w * (k.r() < 0.5 ? -0.27 : 0.27);
    m.box(cx, top, -q.d * 0.18, 0.85, q.rise + 0.9, 0.7, { tex: 'stone', tint: 0xa07a64, cell: 4 }, 'b');
    m.lathe(cx, top + q.rise + 0.9, -q.d * 0.18, [[0, 0.2], [0.7, 0.15]], 7, { tex: 'iron', tint: 0xb8754e, solid: false, cell: 9 }, false);
    if (!q.open) return;
    // Posts to walk between, and the boards overhead.
    const c: Coat = { ...oak, cell: 4 };
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const [px, pz] = [a * (q.w / 2 - 0.24), b * (q.d / 2 - 0.24)];
      m.box(px, 0, pz, 0.44, foot, 0.44, c, 'tb');
      k.beam([px - a * 0.05, foot - 1.1, pz], [px - a * 1.1, foot - 0.1, pz], 0.18, 0.18, trim, 'tb');
    }
    m.box(0, foot - 0.26, 0, q.w + 0.06, 0.25, q.d + 0.06, { ...c, tint: tint.board }, '');
    k.lantern(0, foot - 0.27, 0, { drop: 0.3, radius: foot > 3.5 ? 9 : 7, power: foot > 3.5 ? 1.8 : 0.9, lone: q.z !== 14.1 });
  });
}

/** Two stout towers on legs over the ends of the arch, and the sky between them. */
function gate(k: Kit) {
  const { m } = k,
    stone: Coat = { tex: 'stone', tint: 0xb0a084, uv: 3, cell: 4 },
    slab: Coat = { tex: 'slab', tint: 0xc4b698, cell: 9 },
    [x, w, y0, y1] = [-20.9, 6, 9.25, 20];
  for (const s of [-1, 1]) {
    const z = TOLL.z + s * 4.9,
      d = 3.9;
    m.box(x, y0, z, w, y1 - y0, d, stone, 't');
    m.box(x, y1, z, w + 0.8, 0.8, d + 0.8, slab, '');
    m.at(x, y1 + 0.8, z, 0, () => k.roof(w, d, { kind: 'x', rise: 4.6, eave: 0.6, sag: 0.06, far: true, coat: { tex: 'verdigris', tint: 0x9fb8a4, uv: 2, solid: 'metal' } }, stone));
    // On four legs, so that the walk along the top of the arch goes on under them.
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const p: P = [x + a * (w / 2 - 0.34), 0, z + b * (d / 2 - 0.34)];
      m.box(p[0], 0, p[2], 0.66, y0, 0.66, { ...stone, foot: 0.4, cell: 3 }, 'tb');
      k.beam([p[0] - a * 0.2, y0 - 1.5, p[2]], [p[0] - a * 1.5, y0 - 0.1, p[2]], 0.24, 0.26, trim, 'tb');
    }
    for (const [yaw, reach] of [[-Math.PI / 2, w / 2], [Math.PI / 2, w / 2], [s > 0 ? 0 : Math.PI, d / 2]] as const)
      m.at(x + Math.sin(yaw) * reach, 0, z + Math.cos(yaw) * reach, yaw, () => {
        for (const y of [10.6, 13.8, 17]) pane(k, 0, y, yaw < 0 || y > 15, 0.9, 1.6);
      });
  }
  // Nothing between them but a beam with a lamp on it, and the wood, a long way behind.
  k.beam([x, y0 + 3.4, TOLL.z - 3], [x, y0 + 3.4, TOLL.z + 3], 0.4, 0.46, { ...oak, cell: 4 });
  k.lantern(x, y0 + 3.2, TOLL.z, { drop: 0.7, radius: 12, power: 1.4, size: 1.6 });
}
