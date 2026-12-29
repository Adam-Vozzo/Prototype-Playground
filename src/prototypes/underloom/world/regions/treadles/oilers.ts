/** The street under the last throw. Each lead sole worked a pump. Let just one up and the water
 * runs through the gratings to the other. Let both up and it runs out to the chapel. */
import type { Room } from '../../types';
import { beam, bubbles, deco, HUE, iron, level, tilted, turned, type Coat, type Kit, type Mason, type P } from './bed';

// The pattern on the cobbler's last. Widths taken at the two edges separately:
// almost straight down the outside, hollow under the instep. The heel is pegged on.
const fore = [[-20, -7, 12], [-13, -6, 12], [-6, -9, 13], [8, -20, 16], [19, -23, 15], [29, -23, 12], [39, -21, 7], [45, -17, 1], [48, -13, -5]],
  heel = [[-49, -4, 8], [-46, -9, 13], [-41, -11, 15], [-27, -11, 15], [-23, -9, 13]];
export const amber: Coat = { tint: 0xf4a454, glow: 0.52, solid: false };
export function sole(m: Mason, x: number, y: number, z: number, yaw: number, length: number, side: 1 | -1, coat: Coat, up = false) {
  const scale = length / 100, skin = deco(coat),
    welt = deco({ tint: 0x874025, glow: 0.18 });
  tilted(m, x, y, z, up ? yaw : yaw + Math.PI, up ? Math.PI / 2 : 0, 0, () => {
    for (const rows of [fore, heel]) {
      const point = (i: number, edge: number, inset = 0): P => {
        const [t, a, b] = rows[i];
        return [scale * ((a + b) * side / 2 + edge * ((b - a) / 2 - inset)), inset ? 0.004 : 0, -scale * t];
      };
      for (let i = 1; i < rows.length; i++) {
        m.quad(point(i - 1, -1), point(i - 1, 1), point(i, 1), point(i, -1), skin);
        if (!up || coat !== amber) continue;
        for (const e of [-1, 1]) {
          // Dark running stitch in the leather. Leave daylight between each pair of holes.
          const stitch = (t: number, k: number): P => {
            const a = point(i - 1, e, k), b = point(i, e, k);
            return [a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t];
          };
          m.quad(stitch(0.2, 2.4 + e * 0.75), stitch(0.2, 2.4 - e * 0.75), stitch(0.8, 2.4 - e * 0.75), stitch(0.8, 2.4 + e * 0.75), welt);
        }
      }
    }
  });
}

type Point = [number, number];
const cross: Point[] = [[19, 26.3], [11.3, 26.3], [4, 34.3], [-6, 39.5], [-13.6, 41.6], [-17.4, 45.5], [-18.7, 49.4]],
  north: Point[] = [[-6, 37.5], [-6, 16], [-6, -29.5]];
const bronze: Coat = { ...iron, tint: 0xcc9054, glow: 0.26, solid: false, cell: 99 },
  plate: Coat = { ...iron, tint: 0x5c6f6c, solid: false, cell: 99 },
  violet: Coat = { tint: 0xe4acff, glow: 1, solid: false };

const street = (x: number) => x > -8.5 && x < 0.5 ? 0.12 : 0;
function along(path: Point[], visit: (x: number, z: number, yaw: number, step: number, i: number) => void) {
  let n = 0;
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1], dx = path[i][0] - x, dz = path[i][1] - z,
      length = Math.hypot(dx, dz), count = Math.round(length / 1.9);
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count;
      visit(x + dx * t, z + dz * t, Math.atan2(dx, dz), length / count, n++);
    }
  }
}

// The two hinged leaves stow upright along the side of the walk. The silt underneath will bear you too.
const leaves = [
  { x: 15.45, z: 25.32, yaw: -Math.PI / 2, flag: '#left' },
  { x: -18.98, z: 46.16, yaw: -0.32, flag: '#right' },
];
export function gutters(m: Mason, r: Kit) {
  housings(m);
  const high = level(r), wet = !r.flag('#treadler');
  for (const { x, z, yaw } of leaves) m.at(x, 0, z, yaw, () => {
    m.bar([0, 0.1, -1.65], [0, 0.1, 1.65], 0.1, bronze, 10);
    for (const s of [-1, 1]) {
      m.box(0, -0.05, s * 1.46, 0.43, 0.3, 0.33, plate, 'b');
      m.bar([0, 0.1, 1.42 * s], [0, 0.1, 1.59 * s], 0.16, bronze, 10);
    }
  });
  for (const path of [cross, north]) along(path, (x, z, yaw, step) => {
    const across = path === cross, h = street(x);
    // Short enough for two people to lift one to clean out the run.
    if (across && x < 13.5 && x > -17.2) m.at(x, h, z, yaw, () => {
      const cut = (s: number) => cross.some(([u, v]) => Math.hypot(u - x - s * step * 0.5 * Math.sin(yaw), v - z - s * step * 0.5 * Math.cos(yaw)) < 0.01) ? 0.5 : 0.02,
        start = cut(-1), end = cut(1), middle = (start - end) / 2;
      for (const s of [-1, 1]) {
        m.box(s * 0.81, -0.035, middle, 0.14, 0.088, step - start - end, plate, 'b');
        m.box(s * 0.81, 0.053, start - step * 0.5 + 0.17, 0.15, 0.018, 0.18, bronze, 'b');
      }
      m.box(0, -0.04, 0, 0.83, 0.086, step - 0.05, { ...plate, tint: 0x465457 }, 'b');
      for (let i = -2; i <= 2; i++) m.box(0, -0.025, i * step / 5, 1.52, 0.06, 0.12, plate, 'b');
    });
    if (!across) turned(m, x, h - 0.02, z, [[0, 0.26], [0.09, 0.21]], 10, bronze);
    // The water lookup takes the first box. These strips precede the lake, at its own level,
    // with still water left either side to walk against the wash. All four air cups lie outside them.
    if (across && wet) m.zone('water', x, 0, z, 3.2, high, 3.2, {
      id: 'cross', color: HUE.crank, on: false, way: [3 * Math.sin(yaw), 0, 3 * Math.cos(yaw)],
    });
  });
  if (wet) m.zone('water', -6, 0, 4, 3.2, high, 67, { id: 'north', color: HUE.crank, on: false, way: [0, 0, -3] });
  // Air reaches past the current, to the quiet edge walked on the way back.
  bubbles(m, r, -6, 0.12, 16, 6, 5);
}

// Two enamel repeaters where the long flight and the tram pier hide the other light.
// One is hung off the stair stringer. Its mate is bolted to the inside of the Race landing.
const faces = [
  { x: 10.36, z: 28.86, yaw: 1.87, side: 1 },
  { x: -16.72, z: 42.3, yaw: -0.46, side: -1 },
] as const;
function housings(m: Mason) {
  beam(m, [10.48, 9.83, 28.86], [10.36, 4.12, 28.86], 0.18, 0.19, plate);
  beam(m, [-18.12, 7.41, 42.3], [-16.72, 7.41, 42.3], 0.24, 0.22, plate);
  beam(m, [-16.72, 7.53, 42.3], [-16.72, 4.12, 42.3], 0.18, 0.19, plate);
  beam(m, [-18.16, 7.32, 42.3], [-16.72, 6.1, 42.3], 0.14, 0.16, plate);
  for (const q of faces) m.at(q.x, 3, q.z, q.yaw, () => {
    m.box(0, -1.18, 0, 1.28, 2.36, 0.24, { ...plate, tint: 0x763332 });
    for (const s of [-1, 1]) {
      m.bar([-0.64, 1.18 * s, 0], [0.64, 1.18 * s, 0], 0.123, bronze, 10);
      for (const k of [-1, 1]) m.bar([s * 0.53, k * 1.04, 0.11], [s * 0.53, k * 1.04, 0.16], 0.055, bronze, 6);
    }
    sole(m, 0, 0, 0.142, 0, 2.16, q.side === 1 ? -1 : 1, plate, true);
  });
}

/** The flap of each inspection walk falls as its own treadle rises. The sole stamped in it
 * is the mate of the one mounted over the door, looking along the run. */
function leaf(r: Room, q: typeof leaves[number]) {
  const { m } = r, left = q.flag === '#left',
    panel = m.part(() => {
      const metal: Coat = { ...plate, solid: 'metal' };
      for (const s of [-1, 1]) {
        m.box(0.96, -0.08, 1.21 * s, 1.88, 0.13, 0.16, metal);
        m.box(0.96 + s * 0.86, -0.08, 0, 0.12, 0.13, 2.28, metal);
      }
      for (let i = 0; i < 9; i++) m.box(0.96, -0.066, (i - 4) * 0.253, 1.68, 0.095, 0.2, metal);
      for (const v of [-1.02, 1.02, 0]) m.bar([0, 0, v - 0.2], [0, 0, v + 0.2], 0.12, bronze, 10);
      m.box(0.97, 0, 0, 1.12, 0.085, 2.17, { ...bronze, solid: 'metal' });
      sole(m, 0.97, 0.087, 0, 0, 2.02, left ? -1 : 1, plate);
    }, true);
  m.place(panel, q.x, 0.1, q.z, q.yaw);
  let up = r.flag(q.flag) ? 0 : 1;
  panel.node.rotation.z = up * Math.PI / 2;
  if (up) r.every((dt) => {
    if (!up || !r.flag(q.flag)) return;
    up = Math.max(0, up - dt / 1.1);
    panel.node.rotation.z = up * (2 - up) * Math.PI / 2;
  });
}

export function pumps(r: Room) {
  const { m, game } = r;
  for (const q of leaves) leaf(r, q);
  if (r.flag('#treadler')) return;
  const runs = game.solids.zones.filter(z => z.id === 'cross' || z.id === 'north'),
    base = r.p(0, 0, 0).y,
    lights = ([1, -1, 0] as const).map(side => {
      const path = side === 0 ? north : cross;
      const lights = m.part(() => {
        const colour = side ? amber : violet;
        along(path, (x, z, yaw, _step, i) => {
          const h = street(x);
          m.at(x, h + (side ? x > 13.5 ? 0.01 : 0.052 : 0.085), z, yaw + (side < 0 ? Math.PI : 0), () => {
            if (side) {
              if ((x > 13.5 && x < 17.3) || x < -17.2) return;
              sole(m, 0.15 * (i % 2 ? 1 : -1), 0, 0, 0, 0.84, i % 2 ? 1 : -1, colour);
            } else turned(m, 0, -0.02, 0, [[0, 0.18], [0.03, 0.17]], 8, colour);
          });
        });
        if (side) {
          const q = faces[side > 0 ? 0 : 1];
          sole(m, q.x + Math.sin(q.yaw) * 0.16, 3, q.z + Math.cos(q.yaw) * 0.16, q.yaw, 2.16, side === 1 ? -1 : 1, amber, true);
        } else {
          along(cross.slice(3), (x, z, yaw) => {
            if (x > -17.2) sole(m, x, street(x) + 0.052, z, yaw + Math.PI, 0.84, 1, violet);
          });
          for (const mark of r.marks('leftLamp').slice(5)) {
            const { x, y, z } = mark.at.clone().sub(r.p(0, 0, 0));
            turned(m, x, y, z, [[0, 0.17], [0.02, 0.16]], 8, violet);
          }
        }
      });
      m.place(lights, 0, 0, 0);
      return { side, node: lights.node };
    });

  const lamps = faces.map(q => m.lamp(q.x + 0.65 * Math.sin(q.yaw), 2.9, q.z + 0.65 * Math.cos(q.yaw), 0xffbd6b, 8, 3));
  let was = '', low = false;
  r.every(() => {
    const left = r.flag('#left'), right = r.flag('#right'), drained = r.flag('#treadler'),
      state = drained || (!left && !right) ? 'idle' : left && right ? 'north' : left ? 'left' : 'right',
      near = game.area.room === r.id && game.player.pos.y < base + 3;
    if (state === was && near === low) return;
    const side = state === 'left' ? 1 : state === 'right' ? -1 : 0;
    for (const light of lights) light.node.visible = state !== 'idle' && light.side === side;
    for (const [i, q] of faces.entries()) lamps[i].on = side === q.side ? 1 : 0;
    // Only the wash along the floor moves. At the level of the tram there is still water.
    for (const z of runs) {
      z.on = near && state !== 'idle' && (z.id === 'north' ? state === 'north' : !!side);
      if (drained) z.way = undefined;
      if (z.id === 'cross' && z.way && (state === 'right') !== (was === 'right')) {
        z.way[0] *= -1;
        z.way[2] *= -1;
      }
    }
    was = state;
    low = near;
  });
}
