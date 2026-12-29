/**
 * The Mixing Floor: three lengths of wet linen over a vat. The colours
 * come out of three painted doors, over your head, down three pipes and along the floor to one drain, and what goes down that is plum. The great vat has the
 * west end; its rim is the way down from the galleries.
 *
 * 56 x 32 x 48. Galleries at 24, 21, 18 and 14, the rim at 7, the drain at (14, 0, 2).
 */
import type { Shape } from '../../types';
import { bay, blind, colonnade, iron, pale, pilaster, seats, stone } from './bones';
import { b, beam, d, deck as floorOf, drained, eye, flight, floor, guard as guardOf, launder, piers, portal, rail, roof, shelf, shell, shade, steamMain, tap, tub, turned, type Coat, type Dye, type Mason, type P, type Q, type Side } from './cellar';
import { gutters, mixingDress, mouths, PLUM, RIBBON, vatLevel as LEVEL } from './dress';
import { arcade, blend, shapes, steam, type Tone } from './steam';
import { rollers } from './rollers';
import { skin, smooth } from './skin';

const RIM = 7,
  /** How high the nose of the gallery is. Three metres under the shutter: from higher up its own stones hide the vat. */
  NOSE = 21;
/** Three colours that lie side by side in it and won't be one. */
const bands = [['blue', -23.4, -7], ['yellow', -7, 9], ['red', 9, 23.4]] as const satisfies readonly (readonly [Dye, number, number])[];
const over = (z: number) => RIBBON[z < -7 ? 'blue' : z < 9 ? 'yellow' : 'red'],
  /** The same in the air above, where they do run into each other. */
  above = (z: number) => blend(blend(RIBBON.blue, RIBBON.yellow, (z + 8.6) / 3.2), RIBBON.red, (z - 7.4) / 3.2);

const FLOOR = 0xbba28f;
const course: P[] = [[15.3, 0, 23.4], [10, 0, 17], [5, 0, 8], [3.7, 0, 1], [0, 0, -4]];
/** Wet woad, carried from its own door to the foot of the stair, and so many times that the floor knows the way. */
const CARRIED: P[] = [[22.3, 0, -23.2], [19.4, 0, -17], [15.6, 0, -12.9], [11.4, 0, -11], [5.6, 0, -4], [1.4, 0, 4.4], [1, 0, 6.2]];
/** What the floor remembers: that, and how far each of the three got when the vat was let go, darkest where it stood last, and round the drain what they came to. */
function stained(m: Mason, low: boolean) {
  const S = 0.8,
    uv = 2.4,
    // The same every time, and never straight.
    rough = (x: number, z: number) => Math.sin(x * 0.9 + z * 0.37) * 0.5 + Math.sin(z * 1.3 - x * 0.6 + 2) * 0.35 + Math.sin((x + z) * 2.3) * 0.18,
    lines = !low ? [] : gutters.map(([dye, pts]) => ({ dye, pts: dye === 'red' ? [[2.2, 0, 15.6] as P, ...pts] : dye === 'yellow' ? [[22.4, 0, 11.4] as P, ...pts] : pts })),
    off = (x: number, z: number, pts: P[]) =>
      Math.min(...pts.slice(1).map((e, i) => {
        const a = pts[i],
          [dx, dz] = [e[0] - a[0], e[2] - a[2]],
          t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)));
        return Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t);
      })),
    at = (x: number, z: number): [tint: number, k: number, scoured: number] => {
      let tint = FLOOR,
        most = 0, scoured = 0;
      // From Murrey's door the flow swept sideways behind the pier. The
      // cleanest cobbles lead round its foot to the open sluice.
      if (low) {
        const bend = off(x, z, course);
        scoured = 1 - smooth(0.2, 1.7, bend + rough(x, z) * 0.36);
        const k = 1 - smooth(0.45, 2.4 + 0.9 * rough(x, z), bend);
        tint = blend(tint, 0xffceb3, k);
        most = k;
      }
      for (const { dye, pts } of lines) {
        const q = 1 - off(x, z, pts) / (4.6 + rough(x, z) * 1.5);
        if (q <= 0) continue;
        const k = Math.min(1, 0.4 + q * 0.95);
        tint = blend(tint, shade(RIBBON[dye], 0.94), k);
        most = Math.max(most, k);
      }
      const trod = 1 - off(x, z, CARRIED) / (1.5 + rough(x * 1.7, z * 1.7) * 0.7);
      if (trod > 0) {
        const k = Math.min(0.62, trod * 0.95) * (0.8 + rough(z * 1.9, x * 1.9) * 0.3);
        tint = blend(tint, shade(RIBBON.blue, 0.8), k);
        most = Math.max(most, k);
      }
      const q = low ? 1 - Math.hypot(x - 14, z - 2) / (6 + rough(z, x)) : 0;
      if (q > 0) (tint = blend(tint, PLUM, Math.min(1, 0.25 + q * 1.6))), (most = 1);
      // The latch opens towards the stall. Its iron foot rubbed a
      // quarter circle clean long before the last flood.
      if (x > 13.66 && z < 23.38) {
        const radius = Math.hypot(x - 13.66, z - 23.38);
        if (radius < 4.72) {
          const worn = 1 - smooth(0.18, 0.64, Math.abs(radius - 3.28));
          const edge = 1 - smooth(3.55, 4.72, radius);
          tint = blend(blend(tint, 0x782833, edge * 0.8), 0xffd18c, worn);
          scoured = Math.max(scoured, worn * 0.84);
          most = Math.max(most, edge);
        }
      }
      return [blend(tint, 0xffdda5, scoured * 0.76), most, scoured];
    };
  for (let x = -4; x < 27.3; x += S)
    for (let z = -23.2; z < 23.3; z += S) {
      const q = [[x, z + S], [x + S, z + S], [x + S, z], [x, z]] as const,
        c = q.map(([a, b]) => at(a, b));
      if (c.every(([, k]) => !k)) continue;
      m.quad(...(q.map(([a, b]) => [Math.min(a, 27.35), 0.012, Math.min(b, 23.35)]) as [P, P, P, P]), { ...floor, solid: false, cell: 99, tint: FLOOR }, q.map(([a, b]) => [a / uv, -b / uv] as [number, number]), { tint: c.map(([t]) => t), glow: c.map(([, , k]) => 0.08 + 0.46 * k) });
    }
}

/**
 * Dye on a wall that already stands: a skin over `a` to `b` (left to right as one looks at it), from y0 to y1, with the wall's own stones going on through it.
 * `how` says how much of what is on it at so many metres along and up.
 */
function soaked(m: Mason, a: readonly [x: number, z: number], b: readonly [x: number, z: number], y0: number, y1: number, coat: Coat, how: (s: number, y: number) => [tint: number, k: number]) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    [ux, uz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long],
    [nu, nv] = [Math.max(1, Math.round(long / 0.3)), Math.max(1, Math.round((y1 - y0) / 0.5))],
    at = (i: number, j: number): P => [a[0] + ux * ((long * i) / nu) - uz * 0.012, y0 + ((y1 - y0) * j) / nv, a[1] + uz * ((long * i) / nu) + ux * 0.012];
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const,
        c = q.map(([i, j]) => how((long * i) / nu, y0 + ((y1 - y0) * j) / nv));
      if (c.some(([, k]) => k > 0.01)) m.quad(...(q.map(([i, j]) => at(i, j)) as [P, P, P, P]), { ...coat, solid: false, foot: 0, cell: 99 }, undefined, { tint: c.map(([t, k]) => blend(coat.tint!, t, k)) });
    }
}
/** Runs down from an edge at y: [how far along, how long, how wide]. */
const runs = (y: number, tint: number, ...all: (readonly [at: number, long: number, wide: number])[]) => (s: number, h: number): [number, number] => [tint, Math.max(0, ...all.map(([at, long, wide]) => Math.max(0, 1 - Math.abs(s - at) / wide) * Math.max(0, 1 - (y - h) / long) ** 0.7)) * 0.62];
/** How high it has stood, a bit different every metre. */
const tide = (y: number, tint: number, p: number) => (s: number, h: number): [number, number] => [tint, Math.max(0, Math.min(1, (y + Math.sin(s * 2.1 + p) * 0.22 + Math.sin(s * 5.3 + p) * 0.1 - h) / 0.9)) * 0.6];

export const mixing: Shape = (m, r) => {
  const low = drained(r);
  /** Palest across from wherever one stands, slate in the corners and overhead; and over the vat the air has caught a little of what lies in it. */
  const tone: Tone = (x, y, z) => {
    const side = Math.min(1, Math.min(Math.abs(x) / 27.4, Math.abs(z) / 23.4)),
      up = Math.min(1, Math.max(0, y / 31)),
      air = blend(blend(low ? 0xb4a5a0 : 0xaa7970, 0x674956, side ** 3 * 0.85), 0x351c52, smooth(0.24, 1, up)),
      vat = smooth(0, -19, x) * (1 - smooth(LEVEL, 24, y)) * (low ? 0.12 : 0.82);
    // Where the dye stood it has stayed, as far as steam lets stone keep anything.
    if (low && x < -3 && y < LEVEL) return blend(over(z), 0x67505b, 0.36);
    return blend(air, above(z), vat);
  };
  const near: Coat = { ...stone, solid: false, foot: 0, cell: 99 };
  shell(m, r, { spring: 22, half: { ...stone, tint: 0x957471, glow: 0.14, foot: 0, cell: 4 }, wall: { ...stone, cell: 9 }, floor: { ...floor, tint: FLOOR, cell: 1.8 } });
  const far = {} as Record<Side, ReturnType<typeof shapes>>,
    E = 26.8,
    [N, S] = [23.4, 23.4];
  for (const s of ['n', 's', 'e', 'w'] as const) {
    const h = s === 'n' || s === 's' ? 27.4 : 23.4,
      // North and south walls belong to the vat west of its own, and there one looks down on them.
      [a, e] = s === 'n' ? [-0.6, h] : s === 's' ? [-h, 0.6] : [-h, h];
    if (s !== 'w') steam(m, r, s, tone, { smooth: true, x0: a, x1: e, y0: 0.02, y1: 4.4, w: 4.6, h: 2.2, on: near, glow: 0.4 });
    // In the vat. Empty, its stone has three colours, up to where the dye stood, and there is a line where each of them ends. Only air runs together.
    const w = s === 'w' ? 3 : 5,
      kept = low && s !== 'e',
      own: Tone = (x, y, z) => tone(x, Math.min(y, LEVEL - 0.01), z);
    if (s !== 'e') for (const [x0, x1] of s === 'n' ? [[-27.4, -0.6]] : s === 's' ? [[0.6, 27.4]] : [[-23.4, -9], [-9, 7], [7, 23.4]]) steam(m, r, s, tone, { smooth: !low, x0, x1, y0: 0.02, y1: 4.4, w: 5.4, h: 2.2, on: near, glow: low ? 0.7 : 0.42 });
    if (!low && s === 'w') steam(m, r, s, tone, { smooth: true, y0: 4.4, y1: LEVEL, w: 5.4, h: 2, on: near, glow: 0.42 });
    if (kept) {
      for (const [x0, x1] of s === 'n' ? [[-27.4, -3.3]] : s === 's' ? [[3.3, 27.4]] : [[-23.4, -9], [-9, 7], [7, 23.4]]) steam(m, r, s, own, { x0, x1, y0: 4.4, y1: LEVEL, w: 5.4, h: 2 });
      if (s !== 'w') steam(m, r, s, tone, { smooth: true, x0: s === 'n' ? -3.3 : -27.4, x1: s === 'n' ? 27.4 : 3.3, y0: 4.4, y1: LEVEL, w, h: 2 });
    }
    steam(m, r, s, tone, { smooth: true, y0: kept || s === 'w' ? LEVEL : 4.4, y1: 31.3, w, h: 2.4 });
    far[s] = shapes(m, r, s, 1, 0.03, true);
  }
  // The sluice slides in two iron guides, bolted into the tank beyond the timber lining.
  const plug = r.doors['dy-18'];
  for (const sign of [-1, 1]) {
    const z = plug.at[2] + sign * (plug.wide / 2 + 0.56);
    m.box(-27.21, 0, z, 0.4, LEVEL, 0.33, { ...iron, solid: false }, 'w');
    for (const h of [0.32, 2.7, LEVEL - 0.42]) {
      m.box(-27.15, h, z + sign * 0.53, 0.51, 0.23, 1.58, { ...iron, tint: 0x847468, solid: false }, 'w');
      for (const u of [0, 1.08]) m.bar([-26.91, h + 0.115, z + sign * u], [-26.8, h + 0.115, z + sign * u], 0.085, { ...iron, tint: 0xe0bc83, glow: 0.32, solid: false }, 6);
    }
  }
  const dim = (s: Side, k: number, top: number) => (u: number, y: number) => {
    const [x, z] = s === 'n' ? [u, -N] : s === 's' ? [-u, S] : s === 'e' ? [E, u] : [-E, -u];
    return blend(tone(x, y, z), 0x281e35, k * 1.67 * Math.min(1, Math.max(0, (top - y) / 2.4)));
  };
  const feet = (s: Side, at: [number, number, number][]) => at.map(([u, lo, hi]): [number, number, number] => [u, low && lo < LEVEL && (s === 'w' || (s === 'n' && u < -3) || (s === 's' && u > 3)) ? LEVEL : lo, hi]);
  // Hall behind hall behind hall, in every wall, and over its arches each of them is lost in the steam: none has an upper edge.
  for (const [s, at, wide] of [['e', [-20, -12, -4, 4, 12, 20], [-26, -9, 8, 25]], ['w', [-20, -12, -4, 4, 12, 20], [-26, -9, 8, 25]], ['n', [-25, -16, -7, 2, 11, 20, 29], [-30, -11, 8, 27]], ['s', [-29, -20, -11, -2, 7, 16, 25], [-27, -8, 11, 30]]] as const) {
    far[s].band(feet(s, arcade([...at], 1.1, 4.4, 9.4, 15.6)), dim(s, 0.14, 15.4), 2.4);
    far[s].band(feet(s, arcade([...wide], 2.3, 4.4, 15, 25.4)), dim(s, 0.3, 25.2), 2.6);
  }

  const vault = roof(m, r, 22, { holes: [[-14, -6, -5, 5]], coat: { ...stone, foot: 0, cell: 4.5 }, paint: (x, y, z) => ({ tint: blend(tone(x, y - 3, z), 0xa97ca6, 0.45), glow: 0.22 }) });
  eye(m, r, [-14, -6, -5, 5], { power: 2.4, color: 0xf6f2e6 });
  piers(m, r, 22, (x) => (x > -6 && x < 0 ? RIM : 0), { coat: { ...stone, tint: 0x9a7064, glow: 0.09, cell: 2.2 } });
  rollers(m, low, vault);

  /* The vat, and what it has in it. */
  const top: Coat = { ...pale, cell: 3 };
  tub(m, r, { in: [-27.4, -3.35, -23.4, 23.4], sides: 'e', thick: 2.7, rim: RIM, level: LEVEL, dye: 'red', bare: true, coat: { ...stone, cell: 4 }, over: top, gate: { side: 'e', at: -4, w: 5, h: 4.4 } });
  for (const [dye, a, e] of bands) {
    const soft = blend(RIBBON[dye], 0x8c5461, 0.31),
      sky = blend(RIBBON[dye], 0xffe2bc, 0.39);
    if (!low) r.water(-15.3, LEVEL, (a + e) / 2, 24.2, e - a, LEVEL, soft, { murk: 0.92, foam: true, dye, mirror: sky });
    else r.water(-17 + (dye === 'yellow' ? 5 : 0), 0.34, (a + e) / 2 + (dye === 'yellow' ? 1 : 0), 12, 8, 0.3, soft, { murk: 0.9, dye, mirror: sky });
    const z = (a + e) / 2;
    m.lamp(-15, low ? 3 : LEVEL + 2.4, z, sky, 19, low ? 1.3 : 5.2);
    if (!low) {
      const light = blend(RIBBON[dye], 0xffe0bf, 0.16);
      for (const x of [-21, -6]) m.lamp(x, 7.8, z, light, 18, 6);
      r.halo(-16, 6.5, z, light, 9, 0.2, 0.1);
    }
  }
  // Its own wall kept all three of them, side by side.
  if (low) for (const [a, e, lo] of [[-23.4, -7, 0], [-7, -6.5, 0], [-6.5, -1.5, 4.4], [-1.5, 9, 0], [9, 23.4, 0]] as const) m.quad([-3.37, lo + 0.01, a], [-3.37, lo + 0.01, e], [-3.37, LEVEL, e], [-3.37, LEVEL, a], { ...stone, solid: false, foot: 0, cell: 4, tint: tone(-4, 3, (a + e) / 2), glow: 0.6 });
  // Nobody has to look at forty-seven metres of wall.
  m.at(-0.65, 0, 0, Math.PI / 2, () => blind(m, [[21, 1.55, 3.6], [16.8, 1.55, 3.6], [12.6, 1.55, 3.6], [8.6, 1.35, 3.6], [-0.9, 1.35, 3.6], [-4.2, 1.2, 3.6]], 0));
  m.at(2.58, 0, 0, Math.PI / 2, () => blind(m, [[-9.6, 0.7, 0.6], [-12.4, 1, 1.6], [-15.6, 1.3, 2.7], [-20.6, 1.6, 4]], 0));

  /* What feeds it: one channel from each door, on its own legs. */
  const ribbon = (dye: Dye) => ({ w: 1.14, low, tint: low ? shade(RIBBON[dye], 0.35) : RIBBON[dye], coat: { ...stone, tint: 0xa47462, cell: 3 }, edge: { ...pale, tint: 0xc89c76, cell: 2 } });
  launder(m, [[6, 14.6, 24], [6, 14, 13.4], mouths.red], 'red', { ...ribbon('red'), foot: 0, legs: [], every: 10.6 });
  launder(m, [[28, 18.6, 6], mouths.yellow], 'yellow', ribbon('yellow'));
  launder(m, [[17, 8.3, -24], [17, 8.2, -21.4], mouths.blue], 'blue', { ...ribbon('blue'), foot: 0, every: 9 });

  /* Down from the vent: one landing for every painted door. */
  const o = { coat: { ...stone, tint: 0x946253, cell: 3 }, top: { ...pale, tint: 0xdbaf8c, cell: 2 } },
    out = { ...o, hold: 'l' as const, rail: 'r' as const };
  /* The gallery: out from the snow shutter between two piers, down a few steps, and to a nose over the middle of the floor. From there the vat lies
   * open in one bay of the works, all three colours side by side; round the nose, with the yellow channel at one's elbow, and down to its door. */
  const deck = (y: number, ...feet: Q[][]) => floorOf(m, y, feet, o),
    guard = (y: number, ...pts: Q[]) => guardOf(m, pts.map(([x, z]): P => [x, y, z]), { ...iron, tint: 0x6a6460, cell: 6 }),
    leg = (x: number, z: number, top: number, yaw = 0) => m.at(x, 0, z, yaw, () => d.pier(m, 0, 0, 0, 1.5, top, { coat: { ...stone, tint: 0xb0b6b0, glow: 0.15, cell: 3.6 } }));
  deck(24, [[14.3, -23.4], [16.6, -23.4], [16.6, -20.2], [14.3, -20.2]], [[16.6, -23.4], [20.2, -23.4], [20.2, -20.2], [16.6, -20.2]], [[20.2, -23.4], [22.6, -23.4], [22.6, -20.2], [20.2, -20.2]], [[16.6, -20.2], [20.2, -20.2], [20.2, -17.6], [16.6, -17.6]]);
  // The damp end of a swatch. Keep it on the stone, clear of the treads.
  for (const [z0, z1, y] of [[-23.39, -17.61, 24], [-11.19, -7.62, NOSE]]) {
    const selvedge = [-1, -0.92, -0.83, -0.76, 0, 0.76, 0.83, 0.92, 1];
    const rows = Array.from({ length: 16 }, (_, j) => selvedge.map((s): P => {
      const z = z0 + (z1 - z0) * j / 15;
      return [18.4 + 0.76 * s + 0.23 * Math.sin(z + 1), y + 0.022 + 0.014 * Math.cos(z * 3 + s), z];
    }));
    const gold = new Set(rows.flatMap(row => [row[2], row[6]]));
    skin(m, rows, { tex: 'dyed', double: true, solid: false }, p =>
      [gold.has(p) ? 0xffcc97 : blend(0x542081, 0x2750c6, smooth(-22, -10, p[2])), 0.83], { flip: true });
  }
  flight(m, [18.4, NOSE, -11.2], [18.4, 24, -17.6], 3.6, { ...o, rail: 'lr' });
  deck(NOSE, [[16.6, -11.2], [20.2, -11.2], [20.2, -7.6], [16.6, -7.6]], [[16.6, -7.6], [20.2, -7.6], [12.5, -0.9], [10.4, -5.1]], [[10.4, -5.1], [12.5, -0.9], [13.8, 1.8], [11.4, 1.7], [7, -2.1], [6.4, -3.2], [6.8, -4.2]]);
  flight(m, [20.6, 18, -2.9], [13.2, NOSE, 0.4], 3.2, { ...o, rail: 'lr' });
  deck(18, [[20, -4.4], [24.2, -7.2], [24.2, -1.6], [21.3, -1.4]]);
  guard(24, [14.4, -23.3], [14.4, -20.3], [16.7, -20.3], [16.7, -17.8]);
  guard(24, [20.1, -17.8], [20.1, -20.3], [22.5, -20.3], [22.5, -23.3]);
  guard(NOSE, [16.7, -11], [16.7, -7.6], [10.45, -5], [6.88, -4.1], [6.5, -3.2], [7.06, -2.2], [11.45, 1.6], [13.75, 1.7]);
  guard(NOSE, [20.1, -11], [20.1, -7.6], [12.65, -0.9]);
  guard(18, [20.05, -4.35], [24.2, -7.1], [27.3, -7.1]);
  guard(18, [21.35, -1.5], [24.1, -1.7]);
  // One leg of its own, by the drain, and one long arch to it from the wall of the snow; where that is highest another bears it up, from the works' own
  // pier over to the wall of the weld. So the way in from the blue door is under a gate and not round a post.
  leg(11.2, -2.2, NOSE - 0.7, Math.PI / 4);
  const under = (a: P, b: P, w: number, top: (t: number) => number, rise: number, how: 'whole' | 'up' | 'down' = 'whole') => {
    const n = 9,
      [dx, dz] = [b[0] - a[0], b[2] - a[2]],
      l = Math.hypot(dx, dz),
      at = (t: number, s: number, y: number): P => [a[0] + dx * t - (dz / l) * s * w, y, a[2] + dz * t + (dx / l) * s * w],
      low = (t: number) => Math.min(top(t) - 0.02, a[1] + (b[1] - a[1]) * t + rise * Math.sqrt(1 - (how === 'up' ? 1 - t : how === 'down' ? t : 2 * t - 1) ** 2)),
      c: Coat = { ...stone, foot: 0, cell: 4 };
    for (let i = 0; i < n; i++) {
      const [t, u] = [i / n, (i + 1) / n],
        side = (s: number): [P, P, P, P] => [at(t, s, low(t)), at(u, s, low(u)), at(u, s, top(u)), at(t, s, top(t))];
      m.quad(at(t, -0.5, low(t)), at(u, -0.5, low(u)), at(u, 0.5, low(u)), at(t, 0.5, low(t)), { ...c, tint: shade(stone.tint!, 0.85) });
      m.quad(...side(0.5), c);
      const [e, f, g, h] = side(-0.5);
      m.quad(f, e, h, g, c);
    }
  };
  const steps = (z: number) => Math.min(24, Math.max(NOSE, NOSE + ((-11.2 - z) / 6.4) * 3)) - 0.75;
  under([15.2, 13.4, -10], [27.4, 13.4, -10], 2.2, (t) => NOSE - 0.7 - Math.max(0, 15.2 + 12.2 * t - 20.2) * 0.2, 5.7);
  under([18.4, 14.4, -21.8], [18.4, 14.4, -10.2], 2.2, (t) => steps(-21.8 + 11.6 * t), 5, 'up');
  under([18.4, 14.4, -9.4], [11.7, 14.4, -2.7], 2.2, () => NOSE - 0.7, 5, 'down');
  under([11.8, 14, -2], [25.9, 13, -4], 2.2, (t) => Math.max(18, Math.min(NOSE, 18 + ((20.6 - (11.8 + 14.1 * t)) / 7.4) * 3)) - 0.75, 4.6);
  // Where an arch comes out of a wall there is a block in the wall for it, and stones under that.
  for (const [x, z, yaw, y, top] of [[18.4, -23.4, 0, 14.4, 23.28], [27.4, -4, -Math.PI / 2, 13, 17.28]] as const) m.at(x, 0, z, yaw, () => {
    m.box(0, y, 0.8, 2.2, top - y, 1.6, { ...stone, foot: 0, cell: 4 }, 'nt');
    b.corbel(m, 0, y, 0, 1.75, 2.5, { ...stone, tint: 0xb0b6b0 });
    pilaster(m, 0, 0, 0, { y0: 4.4, y1: y - 2.2, w: 2, deep: 0.45, tone: (_x, h) => tone(x, h, z), tint: 0x989e98 });
  });
  for (const [x, y, z, yaw] of [[15.2, 13.4, -10, Math.PI / 2], [27.4, 13.4, -10, -Math.PI / 2]] as const) m.at(x, 0, z, yaw, () => b.corbel(m, 0, y, 0, 0.9, 2.5, { ...stone, tint: 0xb0b6b0 }));
  m.lamp(14, 17.4, -9, 0x739fff, 15, 1.6);
  // The nose itself is held out, course over course.
  m.at(10.6, 0, -2.5, -Math.PI / 2 - 0.17, () => [3.8, 3, 2.1, 1.2].forEach((out, i) => m.box(0, NOSE - 1.25 - i * 0.55, out / 2, 2.4 - i * 0.2, 0.56, out, { ...stone, foot: 0, cell: 99 }, 'n')));
  // Round the foot of its leg goes a step, for whoever wheels a barrow to the drain, or waits there.
  turned(m, 11.2, 0, -2.2, [[0, 1.75], [0.3, 1.66], [0.34, 1.6], [0.34, 0.9]], 16, { tex: 'slab', tint: 0xc8ccc6, solid: 'stone', cell: 2, foot: 0 }, { caps: false });

  /* Where three colours have been carried about for as long as anybody can think of, stone has got some. Each only below where it is spilt. */
  const arch: Coat = { ...stone, foot: 0, cell: 4 },
    post: Coat = { ...stone, tint: 0x9a7064, glow: 0.09 },
    dull = { blue: shade(RIBBON.blue, 0.62), yellow: shade(RIBBON.yellow, 0.72), red: shade(RIBBON.red, 0.66), plum: shade(PLUM, 0.7) };
  // Blue under the landing, from what comes up out of the woad to be hung there.
  soaked(m, [19.5, -17.6], [19.5, -23.3], 17.6, 23.2, arch, (s, y) => (y > steps(-17.6 - s) ? [0, 0] : runs(23.2, dull.blue, [5, 5.4, 0.7], [4.1, 3.4, 0.5], [2.6, 4.2, 0.55])(s, y)));
  soaked(m, [17.3, -23.3], [17.3, -17.6], 16.6, 23.2, arch, (s, y) => (y > steps(s - 23.3) ? [0, 0] : runs(23.2, dull.blue, [1.3, 3.6, 0.5], [2.2, 6.4, 0.75], [3.9, 4, 0.5])(s, y)));
  // Yellow under the weld's.
  soaked(m, [21.6, -2.8], [25.8, -2.9], 14.6, 17.2, arch, runs(17.2, dull.yellow, [0.9, 1.6, 0.5], [2.1, 2.6, 0.7], [3.3, 2, 0.5]));
  // And at the drain all of it has stood.
  m.at(11.2, 0, -2.2, Math.PI / 4, () => {
    const h = 0.75;
    for (const [a, e, p] of [[[-h, h], [h, h], 0], [[h, h], [h, -h], 1.3], [[h, -h], [-h, -h], 2.9], [[-h, -h], [-h, h], 4.4]] as const) soaked(m, a, e, 0.85, 2.6, post, tide(1.9, dull.plum, p));
  });
  for (const [x, z, y, dye, f] of [[14, 6, 1.7, 'plum', 'nwe'], [14, -10, 1.3, 'blue', 'esn']] as const) {
    const h = 1.2,
      [n, s, e, w] = [[[x + h, z - h], [x - h, z - h]], [[x - h, z + h], [x + h, z + h]], [[x + h, z + h], [x + h, z - h]], [[x - h, z - h], [x - h, z + h]]] as const;
    for (const [i, k] of [...f].entries()) soaked(m, ...{ n, s, e, w }[k as Side], 0.71, 2.7, post, tide(y, dull[dye], i * 1.7));
  }
  // The yellow channel has never been tight where it goes past the pier.
  soaked(m, [15.2, 4.8], [12.8, 4.8], 9, 16.6, post, runs(16.6, dull.yellow, [0.5, 6.5, 0.45], [1.3, 4, 0.4], [2, 7.2, 0.35]));
  shelf(m, [25.8, 18, -7.4], [25.8, 18, -1.6], 3.2, { ...out, rail: '' });
  flight(m, [25.8, 14, 5.4], [25.8, 18, -1.6], 3.2, { ...o, rail: 'l' });
  shelf(m, [25.8, 14, 5.4], [25.8, 14, 23.5], 3.2, out);
  shelf(m, [24.2, 14, 21.8], [12, 14, 21.8], 3.2, out);
  seats(m, [25.8, 14, 5.4], [25.8, 14, 23.5], 3.2, 'l', 4.4, tone);
  seats(m, [24.2, 14, 21.8], [12, 14, 21.8], 3.2, 'l', 4.4, tone);
  flight(m, [-0.5, 7, 21.8], [12, 14, 21.8], 3.2, { ...o, rail: 'l' });
  flight(m, [0.98, 0, 6], [0.98, 7, 19], 3.2, { ...o, foot: 0, rail: 'l' });
  rail(m, [2.48, 7, 19.15], [2.48, 7, 20.05]);
  // What comes through a painted door on people's boots.
  for (const [a, e, x, z, dye] of [[[25.8, 18, -7.4], [25.8, 18, -1.6], 27.2, -3.7, 'yellow'], [[24.2, 14, 21.8], [12, 14, 21.8], 15.3, 23.2, 'red']] as const) {
    const yaw = Math.atan2(a[0] - e[0], a[2] - e[2]),
      long = Math.hypot(e[0] - a[0], e[2] - a[2]),
      n = Math.round(long / 0.55),
      at = (X: number, Z: number) => {
        const [p, q] = [a[0] + X * Math.cos(yaw) + Z * Math.sin(yaw) - x, a[2] - X * Math.sin(yaw) + Z * Math.cos(yaw) - z];
        return Math.max(0, 1 - Math.hypot(p, q) / (2.7 + Math.sin(p * 1.9 + q) * 0.35 + Math.sin(q * 2.7 - p) * 0.25)) * 0.6;
      };
    m.at(a[0], a[1], a[2], yaw, () => {
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < n; j++) {
          const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([i, j]): P => [-1.6 + (3.2 * i) / 6, 0.012, (-long * j) / n]) as [P, P, P, P],
            k = q.map(([X, , Z]) => at(X, Z));
          if (k.some((v) => v > 0.01)) m.quad(...q, { ...o.top, solid: false, cell: 99 }, undefined, { tint: k.map((v) => blend(o.top.tint!, shade(RIBBON[dye], 0.85), v)) });
        }
    });
  }
  // The woad goes up with whoever carries it, and gives out after eight steps.
  m.at(0.98, 0, 6, Math.PI, () => {
    const [h, deep, n] = [6.988 / 21, 13 / 21, 8],
      at = (i: number, x: number) => blend(o.top.tint!, RIBBON.blue, (1 - i / n) * Math.max(0, 1 - Math.abs(x) / 1.3));
    for (let i = 0; i < n; i++)
      for (const [a, e] of [[-1.3, -0.45], [-0.45, 0.45], [0.45, 1.3]] as const) {
        const [y, z, c] = [(i + 1) * h, -i * deep, { ...o.top, solid: false, cell: 99, glow: 0.12 } as Coat],
          tint = [at(i, a), at(i, e), at(i + 1, e), at(i + 1, a)];
        m.quad([a, y - h, z + 0.008], [e, y - h, z + 0.008], [e, y, z + 0.008], [a, y, z + 0.008], c, undefined, { tint: tint.map((t) => shade(t, 0.86)) });
        m.quad([a, y + 0.006, z], [e, y + 0.006, z], [e, y + 0.006, z - deep], [a, y + 0.006, z - deep], c, undefined, { tint });
      }
  });
  shelf(m, [0.98, 7, 19], [0.98, 7, 23.5], 3.2, { ...o, foot: 0 });
  colonnade(m, r, 'e', { at: [-1, 3.6, 8.2, 12.8, 17.4, 22], base: (u) => Math.min(18, Math.max(14, 14 + ((5.4 - u) / 7) * 4)), tone, far: far.e, high: 3.2 });
  colonnade(m, r, 's', { at: [-11.6, -7.5, -3.4, 0.7], base: (u) => Math.min(14, Math.max(7, 7 + ((-u + 0.5) / 12.5) * 7)), tone, far: far.s, high: 3.2 });

  // And on the landings, so that one never stands with one's nose to the steam.
  colonnade(m, r, 's', { at: [-26.8, -22.6, -18.4], base: () => 14, tone, far: far.s, high: 3.2 });

  // Where the brick stops goes a course of stone, and what holds the brackets up there stands on that.
  for (const [x, z, w, e] of [[27.21, 0, 0.38, 45.9], [13.2, 23.21, 27.5, 0.38], [13.2, -23.21, 27.5, 0.38]] as const) m.box(x, 4.2, z, w, 0.24, e, { ...pale, solid: false, cell: 4 });
  bay(m, r, 'dy-1', tone, { to: [14.2, 22.3], ends: 'lr' });
  bay(m, r, 'dy-3', tone, { to: [-18.7, -11.3], arch: false });
  // From one of the works' own piers to the next, and over the head of the stair in a slope to that one. The strip beside the first goes all the way down with it.
  bay(m, r, 'dy-4', tone, { to: [-8.95, -0.7], wing: { to: 4.95, low: (u) => Math.min(18, Math.max(14, 14 + ((5.4 - u) / 7) * 4)) + 3.1, high: 17.7 } });
  pilaster(m, 27.4, -8.15, -Math.PI / 2, { y0: 4.4, y1: 17.35, w: 1.6, deep: 0.1, tone });

  // The cast-iron drain crosses the vault at z -19.4. It leaves through
  // the corner pier, at the end of the same course as the gallery seats.
  pilaster(m, 27.4, -19.4, -Math.PI / 2, { y0: 4.4, y1: 31.4, w: 4.6, deep: 1.5, tone });
  m.box(26.58, 27.93, -19.4, 1.7, 0.68, 5, { ...pale, solid: false, cell: 4 }, 'e');

  stained(m, low);
  m.lamp(15.9, 1.2, 21.4, 0xffbf6a, 5.6, 3.6);
  // Reach across the angle between the high walks on a folded bolt.
  // From the stair beside Weld one lands on it and steps down to
  // Madder, above the people at the stall. Keep the iron below the cloth.
  for (const z of [12.6, 15.4]) {
    m.bar([27.4, 13.16, z], [17.98, 13.16, z], 0.21, iron, 12);
    beam(m, [27.4, 7.4, z], [19.3, 13.15, z], 0.31, 0.36, iron);
    for (const x of [18.24, 21.62, 24.32]) m.bar([x, 13.16, z], [x + 0.21, 13.16, z], 0.32, { ...iron, tint: 0xb57b4a }, 12);
  }
  for (let i = 0; i < 4; i++) {
    const height = 13.43 + i * 0.29;
    const cloth: Coat = { tex: 'dyed', uv: 3.75, double: true, solid: 'cloth', tint: i === 3 ? 0xdc4935 : 0xa6382b, glow: 0.62, cell: 1.6 };
    m.box(19.98, height, 14, 4.1, 0.29, 4.38 - 0.12 * i, cloth);
    for (const x of [17.93, 22.03]) m.bar([x, height + 0.145, 11.81 + 0.06 * i], [x, height + 0.145, 16.19 - 0.06 * i], 0.145, cloth, 9);
  }
  for (let i = 0; i < 14; i++) {
    const end = (k: number, top: boolean): P => [17.88 + 0.14 * Math.cos(k * 1.46), top ? 14.51 : 11.1 + 0.44 * Math.cos(k * 0.55), 12.43 + k * 0.22];
    m.quad(end(i, true), end(i, false), end(i + 1, false), end(i + 1, true), { tex: 'dyed', uv: 3.75, tint: 0xd4412f, glow: 0.56, solid: false, double: true });
  }
  m.lamp(19, 16.2, 14, 0xff8868, 8, 2);
  steamMain(m, r);
  for (const [id, dye] of [['dy-3', 'red'], ['dy-4', 'yellow'], ['dy-5', 'blue']] as const) portal(m, r, id, { dye });
  for (const id of ['dy-1', 'dy-6', 'dy-16', 'dy-18']) portal(m, r, id, { lamp: id !== 'dy-18', tint: 0xc8c8c0 });
  tap(m, r, 27.3, 0, -7, -Math.PI / 2);
  // A table, and the flat bit of floor where somebody sets up shop.
  mixingDress(m, r);
  d.nook(m, r, 9, 0, 2, 'tools', { yaw: 0.6 });
  r.mark('stall', 21, 0, 21, Math.PI);
  r.mark('salt', -20, 0.05, 18);

  /* Light: the day over the vat, the steam itself, and one warm breath of plum out of the floor. */
  d.light(m, r, 22, 8.1, 12, { drop: 3.6, reach: 14, power: 1.4 });
  m.lamp(12, 26, -2, 0xffd8ac, 35, 2.3);
  m.lamp(20, 10, -14, 0x93beff, 22, 2.2);
  m.lamp(12, 9, 16, 0xff8260, 22, low ? 0.6 : 2.6);
  for (const z of [-15, 1]) m.lamp(5, 3.4, z, 0x85baff, 13, 2);
  if (!low) {
    m.lamp(14, 1.4, 2, 0xff729a, 15, 8);
    r.halo(14, 0.8, 2, 0xff729a, 5.2, 0.58, 0.08);
    m.lamp(19.8, 16, 15, 0xff6337, 16, 6);
    r.mist(14, 0.1, 2, 6, 12, 6, 0xff6998, 0.057);
    r.mist(-15, LEVEL, 0, 24, 9, 44, 0xffc29e, 0.018);
  } else {
    // Light through the dry gate falls on the sluice and the first wet steps.
    for (const x of [-23, -8, -1]) m.lamp(x, 2.7, x === -23 ? -8.7 : -4, 0x96e6ff, 16, 5);
    for (const [x, z] of [[4, 5], [9, 14], [13, 19]]) {
      const lamp = d.light(m, null, x, 0, z, { kind: 'post', h: 2.2, reach: 11, power: 5 });
      r.halo(...lamp, 0xffbd69, 2.6, 0.6, 0.13);
    }
    r.halo(-2.4, 1.9, -4, 0x7dd4ff, 4.8, 0.45, 0.08);
    r.mist(-14, 0, 0, 26, 4, 44, 0x87b0c2, 0.019);
  }
  // Give the weathered brick four metres to the glazed sheet's 1.6.
  // Keep all cuts, including the stains on the very same joints, in register.
  m.dye((batch) => {
    if (batch.tex === 'dyed' && batch.double) batch.tex = 'loomlinen';
    if (batch.tex !== 'vatbrick') return;
    batch.tex = 'leached';
    for (let i = 0; i < batch.uv.length; i++) batch.uv[i] *= 0.4;
  });
  for (const [x, z] of [[18, -4], [9, 14], [6, -14]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[20, 4], [8, -4], [22, -18], [12, 9]] as const) r.mark('haunt', x, 0, z);
};
