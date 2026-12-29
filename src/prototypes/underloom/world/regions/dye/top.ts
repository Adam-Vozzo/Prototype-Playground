/** The part of the works that sees the day: the foot of the vent, the drying loft with its broken wall, the book room on its side, and the wall at the back. */
import type { Shape } from '../../types';
import { bookWork } from './work';
import { skin, smooth } from './skin';
import { blend, steam, type Tone } from './steam';
import { loftDress, soak } from './dress';
import { along, beam, boards, brick as rawBrick, c, chance, d, deck, deco, dry, flight, guard, mix, portal, shade, shelf, shell, slab, spar, steamMain, tap, WALL, type Coat, type Kit, type Mason, type P } from './cellar';

/** A wall with tall arches in it from `y` up, open to the west; bars in them, which stop people and let the sun by. `at` in the wall's own x. */
export function arches(m: Mason, r: Kit, side: 'w' | 'e' | 'n' | 's', from: number, y: number, to: number, holes: { at: number; w: number; h: number }[], coat: Coat, stones?: number) {
  r.wall(side, coat, { to: from, reveal: dry });
  along(m, r, side, (half) => {
    let x = -half - WALL;
    const end = half + WALL,
      cut = holes.map((q, i) => (i < holes.length - 1 ? (q.at + q.w / 2 + holes[i + 1].at - holes[i + 1].w / 2) / 2 : end));
    holes.forEach((q, i) => {
      const W = cut[i] - x;
      // The arch sits off centre in its bay: fill up to it first.
      const side0 = q.at - q.w / 2 - x,
        side1 = cut[i] - (q.at + q.w / 2),
        t = Math.min(side0, side1);
      if (side0 > t + 0.01) m.box(x + (side0 - t) / 2, from, -WALL / 2, side0 - t, to - from, WALL, coat, 'btew');
      if (side1 > t + 0.01) m.box(cut[i] - (side1 - t) / 2, from, -WALL / 2, side1 - t, to - from, WALL, coat, 'btew');
      if (y > from) m.box(q.at, from, -WALL / 2, q.w + 2 * t, y - from, WALL, coat, 'bew', { ...slab, cell: 3 });
      c.archway(m, q.at, y, -WALL / 2, q.w + 2 * t, to - y, q.w, q.h, WALL, coat, { stones });
      for (let u = -q.w / 2 + 0.9; u < q.w / 2 - 0.3; u += 1.3) m.bar([q.at + u, y, -0.3], [q.at + u, y + q.h - 0.3, -0.3], 0.05, deco({ tex: 'iron', tint: 0x5a5350 }), 4);
      m.clip(q.at, y, -0.3, q.w, q.h, 0.14, 'grate');
      x += W;
    });
  });
}

/* ---------- The Drying Loft ---------- */
const LOFT: Coat = { ...boards, tint: 0xdba880, cell: 1.8, glow: 0.12 };
/** Linen with the day behind it: cream on a crest, the blue of milk in a fold, and wet along its hem. */
const LINEN: [number, number] = [0x88636a, 0xffe5ba];
const bolt: Coat = { tex: 'loomlinen', solid: 'cloth', cell: 99, double: true };
const hem: Coat = { tex: 'twist', tint: 0xffdc9b, solid: false, glow: 0.45, cell: 99 };
/** A sail: hung from a pole at `y`, with the wind from the broken side in it. x, z: the middle of its pole. `tied`: drawn to that end of its pole, -1 or 1, with a cord round it, like a curtain. */
function sail(m: Mason, x: number, y: number, z: number, w: number, long: number, belly: number, tied = 0) {
  const nu = tied ? 24 : 18,
    edge = [0, 0.11, 0.28, 0.39, 0.61, 1.2, 2.3, 3.4],
    heights = [...edge, ...Array.from({ length: 10 }, (_, j) => mix(3.4, long, (j + 1) / 10))],
    rows = heights.map((h) =>
      Array.from({ length: nu + 1 }, (_, i): P => {
        const [u, v] = [i / nu - 0.5, 1 - h / long],
          full = Math.sin(Math.min(1, v * 1.12) * 2.6) * belly;
        if (tied) {
          const drawn = smooth(0, 0.45, v),
            wide = w * mix(1, 0.3 - 0.17 * Math.exp(-(((v - 0.6) / 0.12) ** 2)), drawn);
          return [x + tied * w * 0.4 * drawn + u * wide, y - v * long + 0.3 * Math.cos(u * 5 + x) * v, z - full * 0.2 + Math.sin(u * 22 + x) * (0.12 + 0.34 * drawn) * (wide / w + 0.35)];
        }
        return [x + u * w * (1 - 0.1 * v) + full * 0.35, y - v * long + 0.35 * Math.cos(u * 5 + x) * v, z - full * (1 - 2.4 * u * u) + Math.sin(u * 19 + x) * 0.24 * (0.3 + v)];
      }),
    );
  const dip = blend(0x317577, 0xb46651, 0.5 + 0.5 * Math.cos(x + z));
  skin(m, rows, bolt, ([a, h], n) => {
    const v = (y - h) / long,
      up = h - y + long - 0.35 * Math.cos(((a - x - belly * 0.18) / (w * 0.9)) * 5 + x),
      daylight = smooth(14, -12, x) * (1 - smooth(14, 30, h)),
      cloth = blend(LINEN[0], LINEN[1], 0.36 - n[0] * 0.63 + daylight * 0.55 + v * 0.1),
      wet = 1 - smooth(0.55, 3.7, up + 0.28 * Math.sin(a * 3 + z));
    return [blend(cloth, dip, wet * (up > 0.18 && up < 0.36 ? 0.12 : 0.72)), 0.27 + 0.54 * daylight];
  }, { uv: (i, j) => [w * i / nu / 3, heights[j] / 3] });
  for (let i = 1; i <= nu; i++) m.bar(rows[0][i - 1], rows[0][i], 0.042, hem, 5);
  // A pair of iron clips takes the strain.
  for (const s of [-1, 1]) {
    const a = x + s * w * 0.39;
    m.bar([a - 0.11, y + 0.1, z], [a + 0.11, y + 0.1, z], 0.18, deco({ tex: 'iron', tint: 0xb4825e }), 9);
  }
}
/** Where the green one goes: from the stair to the high shelf in the far corner. */
const FROM: P = [-0.3, 10, 19],
  TO: P = [-11.6, 14, -17.2];
const green = (m: Mason) => {
  const n = 24,
    [dx, dz] = [TO[0] - FROM[0], TO[2] - FROM[2]],
    l = Math.hypot(dx, dz),
    [ux, uz] = [dx / l, dz / l],
    // It lies on the boards at either end before it dips.
    at = (s: number, k: number): P => {
      const q = Math.max(0, Math.min(1, s / l)),
        e = Math.abs(k) > 2 ? (1.1 + 0.22 * Math.sin(s * 0.55 + k)) * smooth(0, 0.07, q) : 0,
        a = Math.sign(k) * Math.min(1.72, Math.abs(k) * 0.86) * (1 + (e ? 0.06 : 0)) * (s < 0 ? 0.8 : 1);
      return [FROM[0] + ux * s - uz * a, mix(FROM[1], TO[1], q) + 0.035 - 2.7 * Math.sin(q * Math.PI) - 0.1 * (1 - (a / 1.7) ** 2) * Math.sin(q * Math.PI) - (q > 0 && q < 1 ? e : e * 0.02), FROM[2] + uz * s + ux * a];
    };
  const across = [-2.5, -2, -1.91, -1.78, -1.68, -1, 0, 1, 1.68, 1.78, 1.91, 2, 2.5],
    along = (j: number) => j ? ((j - 1) / (n - 1)) * (l + 2.5) : -1.15,
    cloth = Array.from({ length: n + 1 }, (_, j) => across.map((k) => at(along(j) + (j ? 0 : 0.15 * Math.sin(k * 4)), k)));
  skin(m, cloth, bolt, ([x, , z], nor) => {
    const t = ((x - FROM[0]) * ux + (z - FROM[2]) * uz) / l,
      side = Math.abs((x - FROM[0]) * -uz + (z - FROM[2]) * ux) / 1.8;
    // Yellow vat first, blue vat after; it shows at which end somebody held it.
    const colour = blend(blend(0x91be47, 0x00af79, smooth(0.05, 0.55, t)), 0x005758, 0.6 * smooth(0.6, 1.05, t) + 0.3 * smooth(0.75, 1, side) + 0.25 * (1 - Math.abs(nor[1])) + 0.1 * Math.sin(t * 42));
    return [blend(colour, 0xffe8af, side > 0.83 && side < 0.9 ? 0.85 : 0), 0.68];
  }, { uv: (i, j) => [across[i] * 0.86 / 3, along(j) / 3] });
  for (const i of [1, across.length - 2]) for (let j = 1; j <= n; j++) m.bar(cloth[j - 1][i], cloth[j][i], 0.044, hem, 6);
  // How it is made fast: over a round timber between two posts, which stand on the floor and carry the landing too, and nailed down behind under a batten.
  m.at(FROM[0], FROM[1], FROM[2], Math.atan2(-dx, -dz), () => {
    m.bar([-2.1, -0.18, 0.02], [2.1, -0.18, 0.02], 0.18, { ...boards, tint: 0xc8b08a, cell: 99, glow: 0.3 }, 10);
    for (const x of [-2.1, 2.1]) {
      m.box(x, -FROM[1], 0.02, 0.42, FROM[1] + 1.15, 0.42, { tex: 'plank', solid: 'wood', tint: 0xf0dcb4, cell: 4, glow: 0.5 }, 'b');
      m.box(x, 1.15, 0.02, 0.52, 0.1, 0.52, { tex: 'plank', solid: 'wood', tint: 0xfff0cc, cell: 4, glow: 0.5 });
    }
    m.box(-0.1, 0.03, 0.7, 3, 0.05, 0.16, deco({ ...boards, tint: 0xe0c8a0, glow: 0.3 }));
    for (let x = -1.5; x < 1.4; x += 0.45) m.box(x, 0.08, 0.7, 0.06, 0.02, 0.06, deco({ tex: 'iron', tint: 0x3a3430 }));
  });
  // Three ropes up to the poles, or nobody would believe it.
  for (const t of [0.26, 0.5, 0.74]) for (const k of [-2, 2]) {
    const p = at(-1.5 + t * (l + 4), k);
    const z = t === 0.26 ? 5 : t === 0.5 ? 1 : -13;
    m.bar(p, [p[0] + uz * k * 0.7, 30.5, z], 0.035, deco({ tex: 'twist', tint: 0xb8a888 }), 4);
  }
};
/**
 * What is left over of it hangs down in front of the high shelf to where one can nearly reach it. The two doors down here look along the wall at each other, and
 * it is what stands at the end of either look; the rest of the green goes up from there.
 */
const tail = (m: Mason) => {
  const [x, z, top, w] = [-10.8, -19.2, 14.05, 4.6],
    rows = Array.from({ length: 11 }, (_, j) =>
      Array.from({ length: 9 }, (_, i): P => {
        const u = i / 8 - 0.5;
        if (j === 0) return [x - 1.5, top, z + u * w];
        const v = (j - 1) / 9,
          wind = Math.sin(v * 2.7) * 1.1;
        return [x + 0.06 + wind + 0.26 * Math.sin(u * 17 + v * 2) * (0.25 + v), top - v * (12.2 + 0.5 * Math.sin(u * 4 + 1)), z + u * w * (1 - 0.24 * Math.sin(v * 2.4)) + 0.5 * v * v];
      }),
    );
  skin(m, rows, bolt, ([, y, a], n) => {
    const v = (top - y) / 12;
    // Its end has been in the yellow for longer than in the blue.
    return [blend(blend(blend(0x005a68, 0x008c50, smooth(0, 0.4, v)), 0x62ac18, smooth(0.45, 1, v)), 0x063c40, 0.45 * Math.abs(n[2]) + 0.12 * Math.sin(a * 6)), 0.85];
  }, { uv: (i, j) => [i * w / 24, -j * 0.46] });
  for (let i = 1; i <= 8; i++) m.bar(rows[10][i - 1], rows[10][i], 0.048, hem, 6);
  // It has been dripping since before anybody can remember.
  soak(m, LOFT, [[x + 0.4, z + 0.5, 0x6fd07c, 2.3]]);
};
/** What the air is like in there: milk, and over by the broken wall the sun in it. */
const milk: Tone = (x, y, z) => blend(blend(0x764d4c, 0x47374b, smooth(0, 28, y)), 0xffce94, smooth(14, -18, x) * (1 - 0.62 * smooth(15, 34, y)) + 0.05 * Math.sin(z * 0.5));

/** How much of the steam lies on the boards. More the higher, little round the door. */
const END = -17.4,
  away: Tone = (x, y, z) => Math.min(1, Math.max(0.12 + 0.62 * smooth(5, 30, y), 0.95 * (z < -20 ? 0.78 * smooth(17, -17, x) : smooth(15, END, x))) - 0.34 * smooth(11, 3, Math.hypot(y - 25, z - 10)));

/** How high the corner of the upper way is. */
const TIP = 18,
  /** And the landing where the stair down from it turns. */
  TURN = 13.4;
/** A shutter bank above the Sample Book. The sill is where you stand to oil
 * the fan. Beyond the first post the leaves are gone with the broken wall. */
function vents(m: Mason, wood: Coat) {
  const oak = { ...wood, tint: 0x814933, glow: 0.21, cell: 3 };
  const ash = { ...boards, tint: 0xbd7953, glow: 0.27, cell: 4 };
  const metal: Coat = { tex: 'iron', tint: 0x513d38, solid: 'metal', cell: 99, glow: 0.19 };
  const bays = [0, 10, 17, 24];
  for (const z of bays) {
    m.box(-17.69, 14.04, z, 0.5, 20.96, 0.54, oak, 'bt');
    for (const h of [14.24, 23.71, 33.95]) m.box(-17.69, h, z, 0.59, 0.22, 0.63, metal);
  }
  for (let i = 1; i < bays.length; i++) {
    const a = bays[i - 1], b = bays[i], z = (a + b) / 2;
    for (const y of [14.04, 23.98, 34.34]) m.box(-17.74, y, z, 0.4, 0.46, b - a, oak, 'ns');
    // Each board slopes down and out. The air and the sun come through together.
    for (let j = 0; j < 20; j++) {
      // The fan takes the place of the lower shutter in the first bay.
      if (i === 1 && j >= 1 && j <= 9) continue;
      const y = 14.56 + j * 1.015;
      beam(m, [-17.93, y, z], [-17.62, y + 0.61, z], b - a - 0.46, 0.12, ash, 'ew');
    }
    for (const t of [a + 0.58, b - 0.58]) m.box(-17.54, 14.4, t, 0.16, 20.1, 0.17, oak, 'bt');
  }
  // An iron hoop, four stays behind it, and six pitched vanes on the spindle.
  // A spindle seat across the daylight and a grille outside the moving parts.
  beam(m, [-17.45, 14.45, 5], [-17.45, 24.18, 5], 0.32, 0.34, oak);
  for (let i = -6; i <= 6; i++) if (i) {
    const z = 5 + i * 0.72;
    m.bar([-17.84, 14.44, z], [-17.84, 24.15, z], 0.042, metal, 5);
  }
  const at = (a: number, r: number, x: number): P => [x, 19.96 + Math.sin(a) * r, 5 + Math.cos(a) * r];
  const step = Math.PI / 16;
  for (let i = 0; i < 32; i++)
    m.bar(at(i * step, 3.81, -16.79), at((i + 1) * step, 3.81, -16.79), 0.17, metal, 8);
  for (const s of [-1, 1]) {
    for (const y of [17.36, 22.56]) {
      beam(m, [-17.62, y, 5 + s * 4.85], [-16.78, y, 5 + s * 2.8], 0.22, 0.24, metal);
    }
  }
  m.bar([-17.6, 19.96, 5], [-16.36, 19.96, 5], 0.38, metal, 12);
  m.bar([-16.86, 19.96, 5], [-16.48, 19.96, 5], 0.71, oak, 12);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.17;
    m.bar(at(a, 0.53, -16.75), at(a, 3.46, -16.75), 0.08, metal, 5);
    m.quad(at(a, 0.8, -16.75), at(a, 3.45, -16.75), at(a + 0.54, 3.32, -17.11), at(a + 0.38, 0.97, -17.02), { ...ash, tint: 0x27474a, glow: 0.14, double: true });
    m.bar(at(a, 3.45, -16.75), at(a + 0.54, 3.32, -17.11), 0.066, metal, 6);
  }
  // The boards run the length of the first bay, under the fan.
  m.box(-16.12, 13.74, 5.81, 1.47, 0.3, 6.42, wood, 'w', ash);
  for (const z of [2.85, 5.81, 8.74]) {
    m.box(-16.48, 13.46, z, 2.06, 0.28, 0.22, oak, 'wt');
    beam(m, [-17.45, 11.6, z], [-15.62, 13.5, z], 0.18, 0.2, oak);
  }
  m.lamp(-15.6, 17, 5, 0xffdfab, 10, 2.6);
}

const dryingloft: Shape = (m, r) => {
  r.outlook();
  r.daylight();
  const wall: Coat = { tex: 'roving', solid: 'stone', tint: 0xf0d2a4, foot: 0.3, cell: 6, glow: 0.35 },
    wood: Coat = { ...d.bears.wood, tint: 0xb49c84, cell: 4, glow: 0.12 };
  r.floor(LOFT);
  // The mill's boarding wraps round three sides. The light comes through the fourth.
  for (const s of ['n', 's', 'e'] as const) {
    r.wall(s, { ...wall, tex: 'plaster', cell: 14 });
    steam(m, r, s, (x, y, z) => blend(blend(0x875550, 0xcb926c, smooth(0, 5, y)), milk(x, y, z), away(x, y, z)), { y0: 0.02, y1: 35, w: 2.6, h: 2.2, glow: (x, y, z) => 0.12 + 0.32 * away(x, y, z), on: { tex: 'plank' }, smooth: true });
  }
  // Its posts, from the floor to the roof, and three rails from one to the next.
  const old = (x: number, y: number, z: number): Coat => ({ ...wood, tint: blend(0x956049, milk(x, y, z), 0.54 * away(x, y, z)), glow: 0.1 + 0.25 * away(x, y, z) });
  const up = (x: number, z: number, w: number, e: number, skip: string) => {
    for (let y = 0; y < 35; y += 7) m.box(x, y, z, w, 7, e, old(x, y + 3.5, z), 'bt' + skip);
  };
  const EAST = [-25.1, -15.6, -9.8, 0, 8.3, 11.96, 18.4, 25.1];
  for (const z of EAST) if (z !== 8.3 && z !== 11.96) up(17.1, z, 0.6, 0.8, 'e');
  const SIDES = [[-1, 16.8, 8.7, 0.4, -8.4, END], [1, 16.8, 8.7, 0.4, -8.4, END]];
  for (const [s, , ...at] of SIDES) for (const x of at) if (x > -17) up(x, s * 25.1, 0.8, 0.6, s < 0 ? 'n' : 's');
  for (const y of [8.7, 17.6, 30]) {
    for (let i = 1; i < EAST.length; i++) m.box(17.2, y, (EAST[i - 1] + EAST[i]) / 2, 0.4, 0.5, EAST[i] - EAST[i - 1], old(17, y, (EAST[i - 1] + EAST[i]) / 2), 'ens');
    for (const [s, ...at] of SIDES) for (let k = 1; k < at.length; k++) {
      const [a, e] = [at[k - 1], at[k]];
      m.box((a + e) / 2, y, s * 25.2, a - e, 0.5, 0.4, old((a + e) / 2, y, s * 25), s < 0 ? 'new' : 'sew');
    }
  }
  // The west wall came down one night and took its windows with it. The piers are still there, and two ends, and what you can lean on; and where the book room stands
  // against it from outside, all of it as high as that is, with its eaves on it.
  const T = r.h,
    bricks: Coat = { ...rawBrick, tint: 0xe2c8a6, glow: 0.38, foot: 0, cell: 4 },
    tops: [number, number, number][] = [[-26, -17.4, T], [0, 24, 14], [24, 26, T]],
    door = [r.doors['dy-15'], r.doors['dy-2']];
  for (const [a, e, h] of tops) {
    const holes = door.filter((q) => q.at[2] > a && q.at[2] < e);
    let z = a;
    for (const q of holes) {
      m.box(-17.7, 0, (z + q.at[2] - q.wide / 2) / 2, 0.6, h, q.at[2] - q.wide / 2 - z, wall, 'b', slab);
      m.box(-17.7, q.high, q.at[2], 0.6, h - q.high, q.wide, wall, '', slab);
      m.quad([-18, 0.012, q.at[2] + q.wide / 2], [-17.4, 0.012, q.at[2] + q.wide / 2], [-17.4, 0.012, q.at[2] - q.wide / 2], [-18, 0.012, q.at[2] - q.wide / 2], slab);
      z = q.at[2] + q.wide / 2;
    }
    m.box(-17.7, 0, (z + e) / 2, 0.6, h, e - z, wall, 'b', slab);
  }
  m.box(-17.43, 13.7, 12.1, 1.16, 0.34, 25, wood);
  vents(m, wood);
  for (let z = 0.6; z < 24.4; z += 2.36) m.box(-17, 13.45, z, 0.9, 0.26, 0.3, wood, 'wt');
  /* The rest gave way where it was weakest: brick two hands thick under its plaster, down in courses and not along a line, and the plaster has come off further than that.
   * In front of the high end stands what held it up, in two heights: a stair for somebody with one more jump in them than you have. */
  type Line = [z: number, y: number][];
  const fell: Line = [[-17.4, 15.4], [-16.4, 12.9], [-15.2, 11.6], [-14.3, 10.4], [-13.4, 7.9], [-12, 6.9], [-11.1, 5], [-10, 3], [-8.4, 2], [-4.6, 2.3], [-3.2, 1.4], [-2, 1.6], [-1, 3.6], [-0.3, 7.4], [0, 9.6]],
    stay: Line = [[-17.4, 10.1], [-14.8, 10.1], [-14.3, 8.9], [-13.7, 6.2], [-11.7, 6.1], [-11.2, 4.6], [-10.6, 2.4], [-10, 0.9]],
    course = 0.42,
    odd = chance(m, 3, 1, 4, 1),
    edge = (of: Line, z: number) => {
      const i = Math.max(1, of.findIndex((q) => q[0] >= z));
      return mix(of[i - 1][1], of[i][1], (z - of[i - 1][0]) / (of[i][0] - of[i - 1][0]));
    },
    laidUp = (of: Line, x: number, thick: number, least: number, rough: number) => {
      const end = of[of.length - 1][0];
      for (let z = of[0][0]; z < end - 0.01; ) {
        const left = end - z,
          long = left < 0.9 ? left : 0.4 + odd() * 0.5,
          y = Math.max(least, Math.round((edge(of, z + long / 2) + (odd() - 0.5) * rough) / course) * course);
        m.box(x, 0, z + long / 2, thick, y, long, { ...bricks, tint: shade(bricks.tint!, 0.93 + odd() * 0.14) }, 'b');
        z += long;
      }
    };
  laidUp(fell, -17.64, 0.7, 1.26, 0.9);
  laidUp(stay, -16.75, 1.1, 0.42, 0.5);
  for (let z = -10.4, y = 2; z < -0.01; ) {
    const e = Math.min(0, z + 0.25 + odd() * 0.45),
      h = Math.min(edge(fell, e) - 0.75, Math.max(0.35, edge(fell, e) - 1.1 - odd() * 1.1)),
      q: Coat = { ...wall, solid: false, foot: 0 };
    m.quad([-17.2, 0, e], [-17.2, 0, z], [-17.2, y, z], [-17.2, h, e], q);
    m.quad([-17.2, h, e], [-17.2, y, z], [-17.29, y, z], [-17.29, h, e], { ...q, tint: 0xfff0d0 });
    [z, y] = [e, h];
  }
  // And up the two ends of what still stands: every few courses a brick or three that held on.
  for (const [z0, s, from, to] of [[-17.4, 1, 16.4, 34.4], [24, -1, 14.4, 34.4]] as const)
    for (let y = from; y < to; ) {
      const h = course * (1 + Math.floor(odd() * 3)),
        out = (0.1 + odd() * 0.5) * mix(2.3, 0.7, (y - from) / (to - from)) + (odd() < 0.15 ? 0.5 : 0);
      m.box(-17.64, y, z0 + (s * out) / 2, 0.7, Math.min(h, to - y), out, bricks, s > 0 ? 'n' : 's');
      y += h;
    }
  // Two of its window heads are timber. One hangs on by its end.
  spar(m, [-17.6, 13.1, -17], [-17.5, 12.5, -13.6], 0.34, 0.42, { ...wood, solid: false }, '');
  spar(m, [-17.6, 22.6, -17.2], [-17.6, 22.6, -15], 0.34, 0.42, { ...wood, solid: false }, '');
  // The steam comes in over what is left, and lies thickest there.
  r.mist(-17.4, 0, -8.6, 6, 3.4, 16, 0xfaf0da, 0.075);
  r.mist(-18.5, 0, -8.6, 5, 9, 18, 0xfaf0da, 0.04);
  for (const z of [-6, 10]) {
    m.box(-16.6, 0, z, 1.6, 33.6, 2.4, wall, 'bt');
    m.box(-16.6, 33.6, z, 1.78, 0.26, 2.84, bricks, 'b');
    for (const s of [-1, 1]) beam(m, [-16.6, 29.6, z + s], [-16.6, 33.96, z + s * 5.62], 0.44, 0.47, wood);
  }
  m.box(-16.65, 33.86, 0, 0.85, 1.14, 50.8, wood, 'nst');
  for (const [z, y] of [[-15, 0.4], [-9, 0.3], [2, 0.3]] as const) c.rubble(m, -14.6, 0, z, 2.2 + y, { ...wall, cell: 99 }, { n: 7, big: 0.9 });
  // Its roof is the mill's floor, and the drums stand on it.
  r.ceiling({ ...boards, tint: 0xd0c4b0, cell: 12, glow: 0.35 }, { y: 35 });
  for (const z of [-22, -14, -6, 2, 10, 18]) beam(m, [-16.65, 34.3, z], [17.4, 34.3, z], 0.6, 1.4, { ...wood, tint: 0xa8988a }, 'ns');
  for (const z of [-17, 1, 19]) d.poles(m, 0, 30.5, z, 31.2, 8, { every: 4, up: 4.55 });
  // The two short poles fit the gap between the sets. Their outer ends
  // are hung independently, like the far ends of the full-width ones.
  for (const [a, b, z] of [[-16.85, -11.95, -10], [11.25, 16.75, -7]]) {
    m.bar([a, 30.5, z], [b, 30.5, z], 0.11, { ...d.bears.wood, cell: 4 }, 7);
    for (const x of [a + 0.28, b - 0.28]) m.bar([x, 30.5, z], [x, 35, z], 0.04, deco({ tex: 'iron', tint: 0x635843 }), 5);
  }
  // What hangs there. All of it was going to be a colour by Friday.
  for (const [x, z, w, long, belly, tied] of [
    // Short trials either side of the stair. From the mill one is level
    // with their dipped ends, with the fan between them.
    [10.6, 15, 5.7, 8.6, 1.2], [9.4, 5, 6.4, 10.7, 0.7],
    [5.4, -21, 6, 25.6, 1.6], [11, -13, 6, 26.8, 1.4], [2, -13, 5.4, 26.3, 2], [8.4, -3, 7, 26.8, 1.8, 1], [-14.4, -10, 4.4, 20, 1.2], [12.6, 1, 5, 17, 1.2],
    [14, -7, 5, 24, 2], [-13, -3, 5, 26, 1.4], [-11.6, 1, 5.5, 26.5, 1.8], [-11, 15, 6.4, 24, 1.5], [-6.2, 23, 5.4, 19.4, 1.5],
  ] as const) sail(m, x, 30.4, z, w, long, belly, tied);
  green(m);
  tail(m);
  // From the warm door down, all of it timber.
  const way = { coat: { ...boards, tint: 0x905948 }, top: { ...boards, tint: 0xf4bf89, glow: 0.23 }, thick: 0.42 };
  const ash: Coat = { tex: 'plank', solid: 'wood', tint: 0xe7a972, cell: 4, glow: 0.27 },
    timber: Coat = { ...wood, tint: 0xac7557, glow: 0.22 },
    band = deco({ tex: 'iron', tint: 0x6a6058 });
  /* Out of the mill and down between two sails to a corner in the air. It points along the green one, to where that goes up into the white, and from it the stair
   * folds back to where the green one starts. Six metres under the door: from any higher its own boards hide the cloth. */
  const [T0, N, S, D, X]: [number, number][] = [[0.6, 5.4], [5.61, 10.13], [6.19, 13.07], [3.44, 14.27], [1.3, 11.4]];
  /** Steps between two boards on edge, and those stand on what is below and lean on what is above. */
  const steps = (a: P, e: P, w: number) => {
    flight(m, a, e, w, way);
    const [x, y, z] = [e[0] - a[0], e[1] - a[1], e[2] - a[2]],
      l = Math.hypot(x, z),
      [o, q] = [0.16 / l, 1 - 0.42 / l];
    for (const k of [-w / 2, w / 2]) {
      const [u, v] = [(-z / l) * k, (x / l) * k];
      spar(m, [a[0] + x * o + u, a[1] + y * o + 0.02, a[2] + z * o + v], [a[0] + x * q + u, a[1] + y * q + 0.02, a[2] + z * q + v], 0.13, 0.66, deco(timber), '');
    }
  };
  deck(m, 24, [[[13.61, 8.53], [13.57, 8.2], [17.4, 8.06], [17.4, 12.4], [14.4, 12.4], [14.19, 11.47]]], way);
  steps([5.9, TIP, 11.6], [13.9, 24, 10], 3);
  deck(m, TIP, [[T0, N, S, X], [X, S, D]], way);
  steps([8.4, TURN, 21.9], [4.815, TIP, 13.67], 3);
  deck(m, TURN, [[[7.02, 22.5], [9.78, 21.3], [10.2, 21.3], [10.2, 25.4], [7.02, 25.4]]], way);
  steps([1.4, 10, 23.8], [7.02, TURN, 23.8], 3.1);
  shelf(m, [1.4, 10, 23.8], [-2, 10, 23.8], 3.1, way);
  deck(m, 10, [[[-2, 19.54], [1.4, 18.47], [1.4, 22.25], [-2, 22.25]]], way);
  steps([12.6, 3, 20.5], [1.4, 10, 20.5], 3);
  const [MX, MZ] = [6.55, 13.4];
  for (const line of [
    [[16.9, 24, 8.1], [13.6, 24, 8.26], [5.63, TIP, 10.15]],
    [[1.3, TIP, 11.4], [3.44, TIP, 14.27], [7.02, TURN, 22.5], [1.4, 10, 22.25]],
    [[16.9, 24, 12.27], [14.41, 24, 12.38], [14.19, 24, 11.47], [MX, TIP + 0.2, MZ - 0.36]],
    [[MX + 0.1, TIP - 0.2, MZ + 0.2], [9.95, TURN, 21.34], [10.16, TURN, 25]],
    [[15.66, 3, 19.02], [12.6, 3, 19.02], [1.8, 9.75, 19.02]],
  ] as P[][]) guard(m, line, ash, { thick: 1.4, newel: 0.2 });
  // At the corner itself there is one line, and that is thin.
  guard(m, [[5.63, TIP, 10.15], [0.6, TIP, 5.4], [1.3, TIP, 11.4]], ash, { open: true, newel: 0.12 });
  /* What carries it is one mast, that stands on the floor on its own stone. The stair folds round it. It has three arms with a knee under each: out to the corner, across
   * under the foot of the upper stair, and back under the head of the lower. It ends as the corner post of the rail: further up it would hold nothing, and stand in the
   * picture of whoever looks out from here. */
  m.box(MX, 0, MZ, 2, 0.3, 2, { ...wall, foot: 0 }, 'b', slab);
  m.box(MX, 0.3, MZ, 1.5, 0.45, 1.5, { ...wall, foot: 0 }, 'b', slab);
  m.box(MX, 0.75, MZ, 0.86, TIP + 0.3, 0.86, timber, 'b');
  m.box(MX, TIP + 1.05, MZ, 1, 0.14, 1, ash);
  const arm = (x: number, z: number, from: number, reach: number, down = 0) => {
    // Each a hair lower than the last, or where they cross in the mast's head their tops are one plane.
    const y = TIP - 0.72 - down;
    spar(m, [MX, y, MZ], [x, y, z], 0.5, 0.6, timber, '');
    spar(m, [MX, from, MZ], [mix(MX, x, reach), y - 0.1, mix(MZ, z, reach)], 0.46, 0.5, timber, '');
  };
  arm(0.95, 5.95, 11.4, 0.62);
  arm(5.55, 9.75, 13.9, 0.85, 0.015);
  arm(3.15, 14.55, 13.9, 0.85, 0.03);
  for (const [y, w] of [[0.9, 0.94], [11.1, 0.94], [13.4, 0.94], [TIP - 0.3, 0.94]]) m.box(MX, y, MZ, w, 0.16, w, band);
  // The two landings by the walls are bolted to posts of the mill, two and two, and those go all the way down as well.
  const held = (x: number, z: number, yaw: number, y: number, out: number) => m.at(x, 0, z, yaw, () => {
    m.box(0, 0, 0.3, 0.8, 0.5, 0.8, { ...wall, foot: 0 }, 'b', slab);
    // Without its back: that is on the wall, in one plane with the end of the landing.
    m.box(0, 0.5, 0.27, 0.56, 34.5, 0.54, timber, 'btn');
    m.box(0, y - 0.86, out / 2 + 0.2, 0.42, 0.44, out - 0.3, timber, '');
    spar(m, [0, y - 0.55 - out, 0.4], [0, y - 0.8, out - 0.5], 0.38, 0.42, timber, '');
    m.box(0, y - 0.72 - out, 0.27, 0.64, 0.16, 0.62, band);
  });
  for (const z of [8.3, 11.96]) held(17.4, z, -Math.PI / 2, 24, 3);
  for (const x of [7.4, 9.9]) held(x, 25.4, Math.PI, TURN, 3.4);
  // The one the green starts from has four legs, and two of them are the posts it is made fast between.
  for (const x of [-1.6, 1]) m.box(x, 0, 25.1, 0.42, 9.58, 0.42, timber, 'bt');
  for (const x of [-1.6, 1]) spar(m, [x, 9.36, 25.3], [x, 9.36, 19.6], 0.34, 0.4, timber, '');
  shelf(m, [12.6, 3, 20.5], [15.8, 3, 20.5], 3, { ...way, foot: 0 });
  flight(m, [14.2, 0, 14.4], [14.2, 3, 19], 3, { foot: 0 });
  // The mordant bath, smoking, and behind it the porch of the book room.
  const [bx0, bx1, bz0, bz1] = [-14.4, -5, 5.4, 18.6];
  for (const [x, z, w, e] of [[(bx0 + bx1) / 2 + 0.3, bz0 - 0.3, bx1 - bx0 + 0.6, 0.6], [(bx0 + bx1) / 2 + 0.3, bz1 + 0.3, bx1 - bx0 + 0.6, 0.6], [bx1 + 0.3, (bz0 + bz1) / 2, 0.6, bz1 - bz0], [bx0 - 0.3, (bz0 + bz1) / 2, 0.6, bz1 - bz0]] as const) m.box(x, 0, z, w, 0.8, e, wall, 'b', { ...slab, tint: 0xd8ccba });
  // The bath has an iron jacket, in short lengths bolted together over the joints.
  const jacket = deco({ tex: 'iron', tint: 0x475353, glow: 0.32 });
  for (const s of [-1, 1]) {
    const z = 12 + s * 7.2, x = -9.7 + s * 5.3;
    for (const y of [0.09, 0.61]) {
      m.box(-9.7, y, z, 10.65, 0.15, 0.09, jacket);
      m.box(x, y, 12, 0.09, 0.15, 14.32, jacket);
    }
    for (let j = 0; j <= 6; j++) {
      const a = -14.86 + j * 1.72, u = 5 + j * 7 / 3;
      m.box(a, 0, z, 0.18, 0.825, 0.13, jacket);
      m.box(x, 0, u, 0.13, 0.825, 0.18, jacket);
      for (const h of [0.16, 0.68]) m.bar([a, h, z], [a, h, z + s * 0.11], 0.059, deco({ tint: 0xcda576, glow: 0.46 }), 6);
    }
  }
  // Wax has been taken through the porch so often it has sealed the end grain red.
  for (const z of [5.02, 18.98]) {
    m.box(-14.54, 0, z, 0.24, 5.36, 0.68, { ...wood, solid: false, tint: 0x874538 });
    for (const h of [0.76, 4.68]) m.box(-14.5, h, z, 0.29, 0.2, 0.74, jacket);
  }
  m.box(-14.44, 5.12, 12, 0.24, 0.31, 14.42, { ...wood, solid: false, tint: 0x713d35 });
  d.light(m, r, -14.42, 3.34, 5.04, { kind: 'wall', yaw: Math.PI / 2, size: 1.6, color: 0xffae67, power: 6, reach: 8 });
  // Alum and tin and something from a cow: it turns over once an hour, by itself.
  skin(m, Array.from({ length: 13 }, (_, j) => Array.from({ length: 11 }, (_, i): P => [mix(bx0, bx1, i / 10), 0.62, mix(bz1, bz0, j / 12)])), { tex: 'plain', solid: false, cell: 99 }, ([x, , z]) => {
    const l = Math.hypot(x + 9.6, z - 12),
      turn = 0.5 + 0.5 * Math.sin(Math.atan2(x + 9.6, z - 12) * 2 + l * 1.5);
    const edge = smooth(0, 2.1, Math.min(x - bx0, bx1 - x, z - bz0, bz1 - z));
    return [blend(0x526660, blend(blend(0xb8a27c, 0xfff4d8, turn), 0xfffbee, Math.exp(-l / 2)), edge), 0.24 + edge * 0.32];
  });
  m.zone('hurt', (bx0 + bx1) / 2, 0, (bz0 + bz1) / 2, bx1 - bx0, 0.7, bz1 - bz0, { id: 'bath' });
  for (const z of [bz0 - 0.3, bz1 + 0.3]) m.box(-16, 0, z, 2.8, 5.4, 0.6, wall, 'b');
  m.box(-16, 5.4, 12, 3, 0.5, 14.4, wood);
  r.mark('ring', -9.6, 6.6, 12);
  m.lamp(-9.6, 2.4, 12, 0xffbf71, 15, 4);
  r.mist(-9.6, 0.62, 12, 9, 4, 12.8, 0xffd595, 0.045);
  r.halo(-9.6, 1.1, 12, 0xffce87, 7, 0.28, 0.12);
  steamMain(m, r, { tex: 'roving', tint: 0xc0a690, glow: 0.3 }, true);
  for (const id of ['dy-2', 'dy-8', 'dr-warm']) portal(m, r, id);
  portal(m, r, 'dy-15', { lamp: 8 });
  tap(m, r, 17.3, 0, -8, -Math.PI / 2);
  // His bench, by the warm pipe's foot, looking out.
  m.box(3.2, 0, -22.6, 2.4, 0.5, 0.8, { ...boards, cell: 99 }, 'b');
  r.mark('snell', 3.2, 0.5, -22.6, 0.3);
  // And a roof over it, though there is one. It is for when the reed comes down; so is the place under the stair.
  const lean = { ...boards, tint: 0x82725f };
  m.quad([-0.6, 3.15, -20.9], [7, 3.15, -20.9], [7, 3.9, -25.4], [-0.6, 3.9, -25.4], { ...lean, solid: 'wood', cell: 3 });
  m.quad([-0.6, 3.78, -25.4], [7, 3.78, -25.4], [7, 3.03, -20.9], [-0.6, 3.03, -20.9], { ...lean, tint: 0x5e5248, solid: false, cell: 3 });
  m.box(3.2, 2.98, -20.9, 7.7, 0.2, 0.12, { ...d.bears.wood, cell: 4 });
  for (const x of [-0.4, 6.8]) m.box(x, 0, -21.05, 0.2, 3, 0.2, { ...d.bears.wood, cell: 4 }, 'b');
  m.zone('shelter', 3.2, 0, -23.2, 7.6, 3.3, 4.8);
  m.zone('shelter', 3.4, 0, 21.6, 7.6, 3.4, 5);
  m.box(-13.4, 13.6, -19.6, 5, 0.4, 5, way.coat, '', way.top);
  // It stands on four legs, on the floor, with a cross between them on the two sides one passes.
  const [x0, x1, z0, z1] = [-15.5, -11.3, -20.9, -17.5];
  for (const x of [x0, x1]) for (const z of [z0, z1]) m.box(x, 0, z, 0.28, 13.6, 0.28, { ...wood, cell: 4 }, 'bt');
  for (const y of [4.4, 9]) {
    for (const z of [z0, z1]) m.box((x0 + x1) / 2, y, z, x1 - x0, 0.26, 0.2, wood, 'ew');
    for (const x of [x0, x1]) m.box(x, y, (z0 + z1) / 2, 0.2, 0.26, z1 - z0, wood, 'ns');
  }
  for (const z of [z0, z1]) for (const [a, b] of [[4.6, 9], [9.2, 13.5]] as const) (beam(m, [x0, a, z], [x1, b, z], 0.14, 0.2, deco(wood)), beam(m, [x1, a, z + 0.02], [x0, b, z + 0.02], 0.14, 0.2, deco(wood)));
  r.mark('lint', 14.2, 3.08, 20.5);
  // The two last lengths dry across the end of the green. A cord
  // led back to the trestle draws them clear of the keeper's bench.
  m.bar([-8.4, 17.89, -25], [-8.4, 17.89, -15.4], 0.096, deco(wood), 7);
  m.bar([-8.4, 17.9, -15.6], [-8.4, 30.46, -15.6], 0.052, hem, 5);
  m.bar([-8.4, 17.9, -21.64], [-11.54, 14.32, -21.64], 0.048, hem, 5);
  m.bar([-11.54, 14, -21.64], [-11.54, 14.56, -21.64], 0.11, deco(wood), 6);
  // Under three wet ones, three pools; and over one of them something that spits, and over another a wire.
  soak(m, LOFT, [[1, 1, 'red', 2.1], [-2.2, 8.6, 'yellow', 2.5], [4.4, -15.6, 'blue', 2.2]]);
  r.mark('red', 1, 0.02, 1);
  r.mark('yellow', -2.2, 0.02, 8.6);
  r.mark('blue', 4.4, 0.02, -15.6);
  r.mark('embers', 2, 6, 1.6);
  r.mark('wire', 4.9, 2.1, -16.4);
  for (const [x, z] of [[8, 9], [-11, -8], [10, -19]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[2, -8], [-6, -16], [6, 0]] as const) r.mark('haunt', x, 0, z);
  loftDress(m, r);
  // From the break in the wall, across the cloth, to the foot of the stair.
  m.lamp(-14, 13, -6, 0xffdf9a, 31, 5);
  m.lamp(-11, 5, -12, 0xffd190, 19, 3.2);
  d.light(m, r, 6.4, 3.12, -20.95, { drop: 1.1, reach: 12, power: 3.4 });
  d.light(m, r, 12.6, 3, 19.4, { kind: 'post', h: 2, reach: 12, power: 3.2 });
  d.light(m, r, 1.7, 11.06, 18.56, { kind: 'wall', reach: 9, power: 2.8 });
};

/* ---------- The Sample Book ---------- */
const samplebook: Shape = (m, r) => {
  r.outlook();
  r.daylight();
  const wall: Coat = { tex: 'plaster', tint: 0xb9ad9e, solid: 'stone', foot: 0.3 };
  shell(m, r, { open: 'w', wall, floor: { ...boards, tint: 0xa8937c } });
  r.ceiling({ ...boards, tint: 0x7a6a5c }, { y: 15 });
  // From the loft one looks down on it, and along its side through what is left of the wall: so it has an outside there.
  m.quad([-10, 15.9, 12], [10, 15.9, 12], [10, 15.9, -12], [-10, 15.9, -12], { ...boards, tint: 0xc8b496, cell: 5, glow: 0.3, solid: false });
  m.quad([10, 0, -11.98], [-10, 0, -11.98], [-10, 15.9, -11.98], [10, 15.9, -11.98], { ...boards, tint: 0xc8b496, cell: 5, glow: 0.3, solid: false });
  for (const z of [-8, -4, 0, 4, 8]) beam(m, [-9.4, 14.6, z], [9.4, 14.6, z], 0.5, 0.8, { ...d.bears.wood, cell: 4 }, 'ns');
  // One window. It is a swatch too.
  along(m, r, 'w', (half) => {
    const [w, y, h] = [3.4, 3.2, 4.4];
    m.box(0, 0, -0.3, 2 * half, y, 0.6, wall, 'b', slab);
    m.box(0, y + h, -0.3, 2 * half, r.h - y - h, 0.6, wall);
    for (const s of [-1, 1]) m.box(s * (half / 2 + w / 4), y, -0.3, half - w / 2, h, 0.6, wall, 'bt');
    m.clip(0, y, -0.3, w, h, 0.1, 'glass');
    for (const x of [-w / 6, w / 6]) m.box(x, y, -0.3, 0.1, h, 0.1, deco(d.bears.wood));
    m.box(0, y + h * 0.55, -0.3, w, 0.1, 0.1, deco(d.bears.wood));
  });
  shelf(m, [9.4, 2, 0.3], [6.6, 2, 0.3], 4.4, { foot: 0, coat: { ...boards, tint: 0x8c7a68 }, top: boards });
  flight(m, [2.8, 0, 0.3], [6.6, 2, 0.3], 3, { foot: 0, top: boards });
  // Every colour ever made, pinned up to where the ladder goes.
  for (const [side, from, to] of [['n', -9, 9], ['s', -9, 9]] as const) along(m, r, side, () => {
    for (let x = from + 1.5; x < to; x += 3) for (let y = 1; y < 11; y += 3) m.quad([x - 1.35, y, 0.06], [x + 1.35, y, 0.06], [x + 1.35, y + 2.7, 0.06], [x - 1.35, y + 2.7, 0.06], { tex: 'swatches', tint: 0xffffff, solid: false, cell: 3 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  });
  // And the first page of it is on the floor, where whoever comes in can't help reading it: across by kind, and towards the window by how light. One is missing.
  const hues = [0x8c2430, 0xc0402c, 0xd8762c, 0xdca83a, 0x9aa03c, 0x4c8a4c, 0x2c7c78, 0x34669c, 0x504c90, 0x84467c],
    q = chance(m, 2, 4, 6, 8);
  // All on one length of linen, which is nailed down along its hem.
  const [lx0, lx1, lz0, lz1] = [-8.15, 2.25, -3.85, 2.85];
  m.quad([lx0, 0.012, lz1], [lx1, 0.012, lz1], [lx1, 0.012, lz0], [lx0, 0.012, lz0], { tex: 'rag', tint: 0xcabb9c, solid: 'cloth', cell: 2, foot: 0, glow: 0.12 });
  for (const z of [lz0 + 0.07, lz1 - 0.07]) m.quad([lx0, 0.018, z + 0.07], [lx1, 0.018, z + 0.07], [lx1, 0.018, z - 0.07], [lx0, 0.018, z - 0.07], deco({ tex: 'rag', tint: 0x9c8c70, cell: 3 }));
  for (let i = 0; i <= 13; i++) for (const z of [lz0 + 0.07, lz1 - 0.07]) m.box(mix(lx0 + 0.1, lx1 - 0.1, i / 13), 0.018, z, 0.05, 0.015, 0.05, deco({ tex: 'iron', tint: 0x4a4440 }), 'b');
  for (let i = 0; i < 16; i++) for (let k = 0; k < hues.length; k++) {
    const [x, z, a, s] = [1.7 - i * 0.62, -3.3 + k * 0.62, (q() - 0.5) * 0.16, 0.25],
      none = i === 5 && k === 4,
      // Five of them have come loose at a corner.
      loose = [23, 58, 71, 104, 139].indexOf(i * 10 + k),
      p = (u: number, v: number, n = -1): P => [x + (u * Math.cos(a) - v * Math.sin(a)) * s * (loose >= 0 && n === loose % 4 ? 0.62 : 1), loose >= 0 && n === loose % 4 ? 0.15 : 0.026, z + (u * Math.sin(a) + v * Math.cos(a)) * s * (loose >= 0 && n === loose % 4 ? 0.62 : 1)],
      t = i / 15;
    m.quad(p(-1, 1, 0), p(1, 1, 1), p(1, -1, 2), p(-1, -1, 3), deco({ double: loose >= 0, tint: none ? 0xffffff : t < 0.4 ? blend(shade(hues[k], 0.42), hues[k], t / 0.4) : blend(hues[k], 0xf6ecdc, ((t - 0.4) / 0.6) * 0.86), glow: none ? 0.95 : 0.5 }));
  }
  m.box(-2, 0, -4.6, 5, 1, 1.6, { ...boards, cell: 99 }, 'b');
  // A leaf an armful thick. The lower half curls out to take a
  // pair of feet, just beyond the swing from the top step.
  const rail = deco({ tex: 'iron', tint: 0xdbaa62, glow: 0.5 }), red = 0xae3b2a;
  for (const x of [-5.36, -1.24]) {
    m.bar([x, 3.03, -5.38], [x, 14.8, -4], 0.063, rail, 8);
    m.bar([x, 2.94, -8], [x, 14.8, -8], 0.066, rail, 8);
  }
  for (let i = 0; i < 4; i++) {
    const cloth: Coat = { tex: 'rag', tint: [0x672841, 0x33798a, 0xe39839, 0xe7ca93][i], solid: 'cloth', glow: 0.5 };
    m.box(-3.3, 2.61 + i * 0.12, -6.52, 4.24, 0.12, 3.4 - i * 0.1, cloth, i ? 'b' : '');
    m.bar([-5.42, 2.67 + i * 0.12, -4.82 - i * 0.05], [-1.18, 2.67 + i * 0.12, -4.82 - i * 0.05], 0.069, cloth, 10);
  }
  const folio = { tex: 'rag', tint: 0xe5c896, solid: 'cloth' as const, glow: 0.57, cell: 2 };
  m.box(-3.3, 3.09, -8, 4.24, 6.8, 0.19, folio, 'b');
  m.box(-3.3, 3.09, -7.88, 3.7, 6.3, 0.09, { ...folio, tint: red }, 'b');
  for (const x of [-4.38, -2.22]) {
    m.box(x, 3.09, -7.48, 0.19, 1.72, 0.95, folio, 'b');
    m.bar([x, 8.92, -8.14], [x, 8.92, -7.65], 0.13, rail, 12);
  }
  m.box(-3.3, 4.81, -7.43, 2.38, 0.16, 1.12, folio);
  r.mark('sampleSeal', -3.3, 3.09, -6.96);
  r.mark('spool', -3.3, 3.14, -7.4);
  r.mark('ring', 0.72, 7.38, -3.44);
  m.bar([0.72, 7.53, -3.44], [0.72, 14.68, -4], 0.042, rail, 7);
  m.lamp(-3.1, 4.6, -5.9, 0xffb557, 7, 3.7);
  // The other leaves open out in a fan above the wall of swatches.
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = -7.4 + 2.95 * i, z = side * 11.25, h = 8.9 + 1.4 * Math.cos(i * 1.41 + side);
    const face = (t: number, u: number): P => [x + u, h + (14.6 - h) * t + 0.14 * u, z - side * ((1 - t) ** 2 * 1.2 + 0.13 * Math.cos(u * 6 + t))];
    skin(m, Array.from({ length: 9 }, (_, j) => Array.from({ length: 15 }, (_, k) => face(j / 8, (k - 7) * 0.18))),
      { tex: 'rag', solid: false, double: true }, ([, y], n) => [blend(hues[(i + (side > 0 ? 4 : 0)) % 10], 0xffdb99, 0.14 + n[0] * 0.12 + (y < h + 0.35 ? 0.53 : 0)), 0.6]);
    m.bar([x, 14.2, z], [x, 14.2, side * 11.48], 0.11, rail, 8);
  }
  m.bar([-9.16, 3.21, 1.96], [-9.16, 3.21, 4.7], 0.068, rail, 8);
  m.lamp(-8.6, 3.74, 3.4, 0xffe0a7, 6.4, 3.4);
  r.mark('page', -0.6, 1.05, -4.6);
  // What is missing has a label too. The pin holds only the paper.
  m.at(-9.4, 2.4, 3.4, Math.PI / 2, () => {
    const paper = deco({ tint: 0xffebbe, glow: 0.34 }),
      brass = deco({ tint: 0xe2ac50, glow: 0.42 });
    m.quad([-0.46, -0.34, 0.04], [0.48, -0.29, 0.04], [0.46, 0.1, 0.02], [-0.48, 0.05, 0.02], paper);
    m.quad([-0.43, -0.49, 0.11], [0.51, -0.44, 0.11], [0.48, -0.29, 0.04], [-0.46, -0.34, 0.04], paper);
    for (const [x, y, w] of [[-0.34, -0.12, 0.59], [-0.23, -0.22, 0.55]] as const) {
      const point = (u: number, v: number): P => [x + u, y + v + 0.05 * u, 0.046];
      m.quad(point(0, 0), point(w, 0), point(w, 0.032), point(0, 0.032), deco({ tint: 0x674c39 }));
    }
    m.bar([0, 0, 0], [0, 0.08, 0.27], 0.026, brass, 6);
    m.bar([0, 0.07, 0.24], [0, 0.1, 0.32], 0.074, brass, 8);
  });
  r.mark('pin', -9.1, 2.4, 3.4, Math.PI / 2);
  portal(m, r, 'dy-15');
  d.light(m, r, 2, 8, 3, { drop: 2.4, reach: 15, power: 2 });
  m.lamp(-6, 6, 0, 0xffe2ba, 14, 1.9);
  bookWork(m, r);
};

export default { dryingloft, samplebook };
