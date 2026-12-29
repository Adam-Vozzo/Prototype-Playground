/**
 * Under the shuttle's flank, on the side the sun has left: three rafts hung in the air by the town's mooring ropes, and between them a long way down.
 * They are three things: the end of a reel, with the hole in its middle for a well; a raft of logs under the rail; and a hatch cover at the foot of the stair.
 * One comes in at the hatch, 22 m up, on a plank with air on both sides of it. Beside it her first mooring rope goes out, as thick as a house, and one can walk
 * on it: down to the rail and a jump into the net. Or down the stair. What is blue is the winch's line, and it goes where one is going, on foot: off the drum,
 * over the head of the stair, down along its rail, flight by flight, over the planks to the reel, and along to the wheel over the bucket's door. (It once went
 * over the edge and straight down into the well. People who were told to follow it did.)
 */
import type { Shape } from '../../types';
import { bearer, cable, hanger, joistFloor, net } from '../../kits/bearers';
import { beam, clutter, deco, lamp, railing, ring, sag, shade, tube, turned, type Coat, type P } from './kit';
import { at as wool, woolLift } from './woollift';
import { boards as plank, green, iron as grey, portal, steps, timber as dark, skirt } from './bits';

/** Nobody has painted anything down here, and it has rained on it for eleven generations: silver. */
const boards = { ...plank, tex: 'washedoak', tint: 0xc6cec6 },
  timber = { ...dark, tint: 0xb4bab0 },
  iron = { ...grey, tint: 0x8c9a98 };
/** What bears the floors in here is as grey as they are. */
const silver = { ...bearer, wood: { ...bearer.wood, tint: 0xa8b0a6 } };
/** The winch's line, and nothing else in here. */
const blue = 0x2f86d6;
/** The reel's end: its middle, how far across it is from there, and how far the hole. */
const reel = { x: -11.9, z: 1.6, out: 8, well: 3.4 };
/** The logs under the rail: their middle, how long they are, and how far they have swung round. */
const logs = { x: 15, z: -9, long: 24, yaw: -0.14 };

/** Where the big rope lies over the rail. The lint is in its eye. */
export const eye: P = [14, 13.5, -6];
const hawser = { tex: 'twist', tint: 0xe2c594, solid: 'cloth', cell: 4 } as const;

/** Rope as thick as a house, laid up out of four strands. One walks on its heart, which stops just short of where the strands bulge. */
function great(m: Parameters<Shape>[0], pts: P[], r: number, pitch: number) {
  tube(m, pts, r * 0.9, { ...hawser, tint: 0xb4946c }, { n: 10 });
  const at: { p: P; s: number }[] = [];
  let long = 0;
  pts.forEach((p, i) => (i && (long += Math.hypot(...p.map((v, k) => v - pts[i - 1][k]))), at.push({ p, s: long })));
  const n = Math.max(12, Math.round((long / pitch) * 9)),
    [a, b] = [pts[0], pts[pts.length - 1]],
    l = Math.hypot(b[0] - a[0], b[2] - a[2]),
    side: P = [-(b[2] - a[2]) / l, 0, (b[0] - a[0]) / l];
  for (let k = 0; k < 4; k++) {
    const path: P[] = [];
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * long,
        j = Math.max(1, at.findIndex((q) => q.s >= s - 1e-6)),
        t = (s - at[j - 1].s) / (at[j].s - at[j - 1].s),
        w = (s / pitch) * Math.PI * 2 + (k * Math.PI) / 2,
        [c, u] = [Math.cos(w) * r * 0.57, Math.sin(w) * r * 0.57];
      path.push([0, 1, 2].map((q) => at[j - 1].p[q] + (at[j].p[q] - at[j - 1].p[q]) * t + side[q] * c + (q === 1 ? u : 0)) as P);
    }
    tube(m, path, r * 0.48, { ...hawser, solid: false, tint: k % 2 ? 0xeed8b0 : 0xe0c69a }, { n: 6, caps: false });
  }
}
/** A wheel for a line to go over, standing on edge along x or z, blue as far as the line has rubbed off on it. */
function wheel(m: Parameters<Shape>[0], x: number, y: number, z: number, r: number, yaw: number) {
  m.at(x, y, z, yaw, () => {
    tube(m, ring(0, 0, 0, r, { up: true, n: 16 }), r * 0.13, { tex: 'twist', tint: blue, glow: 0.3, solid: false }, { n: 6, caps: false });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI + 0.3;
      m.bar([Math.cos(a) * r, Math.sin(a) * r, 0], [-Math.cos(a) * r, -Math.sin(a) * r, 0], r * 0.06, deco(iron), 5);
    }
    m.bar([0, 0, -r * 0.34], [0, 0, r * 0.34], r * 0.15, deco(iron), 7);
  });
}

/** A turn of rope round the rail, which is square, and 8 m to a side: it lies on it flat, and bites at the corners. */
function bind(m: Parameters<Shape>[0], z: number, r: number) {
  // On top, where one walks, it has bitten in until what is left of it is a thing to step over.
  const [q, c, top] = [4 + r * 0.8, 3.48, 4 - r * 0.35];
  tube(m, [[-c, top], [c, top], [q, c], [q, -c], [c, -q], [-c, -q], [-q, -c], [-q, c], [-c, top]].map(([x, y]): P => [14 + x, 8 + y, z]), r, { ...hawser, solid: false }, { n: 7, caps: false });
  m.clip(14, 12, z, 7.7, r * 0.52, r * 1.7, 'cloth');
}
/** Boards on two stringers from a to b, hanging a little; with `rope`, a hand-rope on either side. */
function gang(m: Parameters<Shape>[0], a: P, b: P, w: number, o: { drop?: number; rope?: boolean } = {}) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]),
    [ux, uz] = [(b[0] - a[0]) / long, (b[2] - a[2]) / long],
    n = Math.max(3, Math.round(long / 1.15)),
    line = sag(a, b, o.drop ?? 0, n),
    off = ([x, y, z]: P, s: number, up: number): P => [x - uz * s, y + up, z + ux * s];
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    beam(m, [p[0] + ux * 0.03, p[1] - 0.05, p[2] + uz * 0.03], [q[0] - ux * 0.03, q[1] - 0.05, q[2] - uz * 0.03], w, 0.1, { ...boards, tint: [0xc6cec6, 0xb4bdb4, 0xd2d8ce][(i * 5) % 3], cell: 9 });
  }
  for (const s of [-w * 0.36, w * 0.36]) tube(m, line.map((p) => off(p, s, -0.2)), 0.1, deco({ ...hawser, solid: false }), { n: 5, caps: false });
  if (!o.rope) return;
  for (const s of [-w / 2, w / 2]) {
    for (const p of [a, b]) {
      const [x, y, z] = off(p, s, 0);
      m.box(x, y - 0.5, z, 0.3, 1.6, 0.3, { ...timber, solid: false });
    }
    tube(m, line.map((p, i) => off(p, s, i && i < n ? 0.85 : 0.95)), 0.055, deco({ ...hawser, solid: false }), { n: 4, caps: false });
    for (let i = 1; i < n; i += 2) m.bar(off(line[i], s, -0.1), off(line[i], s, 0.85), 0.03, deco({ ...hawser, solid: false }), 3);
    m.at(...line[n >> 1], Math.atan2(ux, uz), () => m.clip(s, -0.2, 0, 0.06, 1.4, long, 'cloth'));
  }
}

export const undercroft: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const d = r.doors,
    oak = { ...timber, solid: false as const },
    shoe = { ...iron, solid: false as const },
    rail = { style: 'wood', tint: 0x9aa298 } as const;

  // Her flank: strakes and ribs, going away under her where one can't follow. It ends at her own rail: over that is the town, and the sky.
  for (let i = 0; i < 3; i++) {
    const y = 18.2 + i * 2;
    for (const [z0, z1] of i > 1 ? [[-24, -1.2], [1.8, 24]] : [[-24, 24]])
      beam(m, [-23.72 + (i ? 0 : -0.1), y + (i > 1 ? 0.46 : 0.98), z0], [-23.72 + (i ? 0 : -0.1), y + (i > 1 ? 0.46 : 0.98), z1], 0.4 + (i % 2) * 0.06, i > 1 ? 0.94 : 1.94, { ...boards, tint: [0x7e8478, 0x8a9084, 0x70786e][i % 3], uv: 4 });
  }
  for (const z of [-21, -13, -7.6, 7.6, 14.6, 21]) {
    beam(m, [-23.1, 23.4, z], [-23.1, 19, z], 0.5, 0.7, timber);
    beam(m, [-23.1, 19.2, z], [-24, 16.4, z], 0.5, 0.6, timber);
  }
  portal(m, d['se-hatch'], timber, { side: 0.35, over: 0.6 });

  // A plank out of the hatch, as wide as the hatch, with nothing to the left of it but the rope. To the right the winch's deck, and the stair.
  joistFloor(m, -21.6, 22, 0.35, 3.7, 2.5, { b: silver, top: boards });
  joistFloor(m, -21.1, 22, 4.3, 4.6, 5.4, { b: silver, top: boards });
  gang(m, [-21.9, 22, -0.7], [-21.9, 22.5, -2.9], 1, {});
  skirt(m, -21.1, 22, 4.3, 4.6, 5.4, { skip: 'wn', coat: { ...timber, cell: 5 } });
  skirt(m, -21.6, 22, 0.35, 3.7, 2.5, { skip: 'wsn', coat: { ...timber, cell: 5 } });
  // A rail wherever one could walk on without a thought. Who wants to leap climbs over it; beside the plank to the rope there is none.
  railing(m, [[-21.2, 22, -0.82], [-19.9, 22, -0.82], [-19.9, 22, 1.68], [-19, 22, 1.8], [-19, 22, 6.8]], rail);
  for (const [z, x] of [[6, -19.4], [2.4, -19.4], [0.2, -20.4]]) beam(m, [-23.4, 18.6, z], [x, 21.4, z], 0.3, 0.36, { ...timber, cell: 5 });
  // The winch, painted in the town's green as far as the paint went, back against her side: from the hatch to the stair nothing is in the way.
  const drum = [-22.72, 23.5, 5.6] as const;
  for (const s of [-1, 1]) m.at(drum[0], 22, drum[2] + s * 1.05, 0, () => {
    beam(m, [-0.6, 0, 0], [0, 1.9, 0], 0.2, 0.2, { ...timber, tint: green });
    beam(m, [0.6, 0, 0], [0, 1.9, 0], 0.2, 0.2, { ...timber, tint: green });
  });
  m.at(...drum, 0, () => {
    m.bar([0, 0, -1.4], [0, 0, 1.4], 0.08, iron, 6);
    m.bar([0, 0, -0.84], [0, 0, 0.84], 0.36, { ...timber, solid: 'wood' }, 9);
    for (let i = 0; i < 9; i++) tube(m, ring(0, 0, (i - 4) * 0.17, 0.43, { up: true, n: 10 }), 0.085, { tex: 'twist', tint: blue, glow: 0.3, solid: false }, { n: 5, caps: false });
    m.bar([0, 0, 1.4], [0.4, -0.5, 1.4], 0.05, deco(iron), 5);
    m.bar([0.4, -0.5, 1.4], [0.4, -0.5, 1.75], 0.05, deco(iron), 5);
  });
  // Its line. It comes in from the town over the hatch, lies on the rail one is looking at, and turns with it to the drum. From there it goes the way one walks: through a gallows over the head of the stair, down on the
  // rail to the half-way floor, over whoever comes off that stair to the rail across from them, round with the rail where the floor ends, down on the next stair, down to the hatch cover, along the planks' hand-rope, up to the wheel under the
  // shears, and to the door the bucket hangs behind.
  const foot: P = [reel.x, 4.7, reel.z],
    over: P = [-22.7, 4.75, -1],
    line = { tex: 'twist', tint: blue, glow: 0.3, solid: false } as const,
    laid = (...pts: P[]) => {
      for (let i = 1; i < pts.length; i++) tube(m, [pts[i - 1], pts[i]], 0.085, line, { n: 5 });
    },
    pale = 0xe8ece0,
    gallows = (a: P, b: P, h: number, lampAt: P | null) => {
      for (const [x, y, z] of [a, b]) m.box(x, y - 0.3, z, 0.24, h + 0.5, 0.24, { ...timber, tint: pale }, 'b');
      beam(m, [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.22, 0.26, { ...timber, tint: pale, solid: false });
      if (lampAt) lamp(m, r, ...lampAt, { drop: 0.5, reach: 10, power: 1.9 });
    };
  gallows([-21.98, 22, 7], [-19.2, 22, 7], 2.7, [-20.6, 24.6, 7]);
  wheel(m, -19.35, 24.2, 7.02, 0.34, Math.PI / 2);
  laid([-23.5, 25, 1.5], [-19.95, 23.3, 1.66], [-19.05, 22.86, 1.82], [-19.05, 22.84, 6.72], [-19.2, 24.62, 6.72], [-21.98, 24.6, 6.72], [drum[0] - 0.1, drum[1] + 0.5, drum[2] - 0.5]);
  m.box(-19.95, 22, 1.66, 0.16, 1.36, 0.16, { ...timber, solid: false }, 'b');
  laid([drum[0], drum[1] + 0.5, drum[2] + 0.5], [-21.98, 24.5, 6.86], [-19.35, 24.55, 6.86], [-19.35, 23.25, 7.1], [-19.35, 15.2, 18.05], [-16.8, 15.12, 18.1], [-14.25, 15.22, 18.15], [-3.2, 7.22, 18.15], [-3.14, 8.62, 18.06], [0.74, 8.62, 18.06], [0.78, 7.1, 17.9], [0.78, 7.1, 14.36], [-3.2, 7.1, 14.28], [-11.4, 1.18, 14.15], [-11.45, 0.98, 13.9]);
  laid(...sag([-11.45, 0.98, 13.9], [-11.45, 0.98, reel.z + reel.out - 0.3], 0.1, 4), [foot[0] + 0.3, foot[1] + 0.55, foot[2] + 0.3]);
  // Two at the half-way floor: the line goes over the one, and the lamp in the other is over the head of the stair down.
  gallows([-3.14, 6, 18.1], [0.74, 6, 18.1], 2.7, null);
  gallows([-3.14, 6, 14.02], [-3.14, 6, 16.78], 2.75, [-3.14, 8.7, 15.4]);
  for (const x of [-16.8, -14.3]) m.box(x, 14, 18.12, 0.14, 1.16, 0.14, { ...timber, solid: false }, 'b');
  m.clip(-16.9, 14, 18.12, 4.9, 1.1, 0.08, 'cloth');
  // The shears: three legs astride the hole.
  for (const w of [0.5, 0.5 + 2.1, 0.5 + 4.2]) beam(m, [reel.x + Math.sin(w) * 4.5, 0, reel.z + Math.cos(w) * 4.5], [foot[0] + Math.sin(w) * 0.12, 6, foot[2] + Math.cos(w) * 0.12], 0.28, 0.32, timber);
  m.box(foot[0], 5.4, foot[2], 0.5, 0.4, 0.5, shoe);
  wheel(m, foot[0], foot[1], foot[2], 0.62, 0.3);
  tube(m, sag([foot[0] - 0.3, foot[1] + 0.55, foot[2]], [over[0] + 0.3, over[1] + 0.6, over[2]], 0.22, 7), 0.07, line, { n: 5 });

  // The stair, switching back twice, hung off the ribs and the toll beam.
  steps(m, -20.6, 14, 18, 0, 2.4, 8, 11, { coat: boards, frame: timber });
  joistFloor(m, -18.8, 14, 19.4, 9, 2.8, { b: silver, top: boards });
  skirt(m, -18.8, 14, 19.4, 9, 2.8, { skip: 'w', coat: { ...timber, cell: 5 } });
  steps(m, -3.2, 6, 19.4, Math.PI / 2, 2.4, 8, 11, { coat: boards, frame: timber });
  joistFloor(m, -1.12, 5.95, 17.5, 4, 6.6, { b: silver, top: boards });
  skirt(m, -1.12, 5.95, 17.5, 4, 6.6, { coat: { ...timber, cell: 5 } });
  // Its rail goes round where the stair does: along the edge, across the end, and on down the steps.
  railing(m, [[0.78, 6, 20.6], [0.78, 6, 14.36], [-3, 6, 14.36]], { ...rail, h: 1.25 });
  steps(m, -11.4, 0, 15.4, -Math.PI / 2, 2.4, 6, 8.3, { coat: boards, frame: timber });
  for (const x of [-22.4, -15]) hanger(m, [x, 16.2, 20.95], [x, 13.7, 20.4]);
  for (const x of [-2.6, 0.4]) hanger(m, [x, 8.2, 21.2], [x, 5.7, 20.4], { hold: false });
  for (const x of [0.6]) cable(m, [x, 16, 21], [x, 5.8, 14.4], { r: 0.07, sag: 0, hold: false });
  // Its hangers pick up two spars at the stern. Stays run back to the last rib.
  for (const [y, z, end] of [[16.2, 20.95, -14.7], [8.2, 21.2, 0.66]]) {
    beam(m, [-23.43, y, z], [end, y, z], 0.54, 0.62, oak);
    beam(m, [-23.24, 19.66, 21], [end - 0.34, y, z], 0.37, 0.41, oak);
  }

  // The first raft: the end of a reel that a year of rope was wound on, laid flat. Staves from the middle outward, a hoop round it, and rope round that.
  const around = (q: number, w: number, y = 0): P => [reel.x + Math.sin(w) * q, y, reel.z + Math.cos(w) * q],
    n = 32;
  for (let i = 0; i < n; i++) {
    const [w0, w1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2],
      tint = [0xc6cec6, 0xbcc5bd, 0xced5cc, 0xc2cac2][(i * 7) % 4],
      uv: [number, number][] = [[reel.out / 3, 0], [reel.out / 3, 0.52], [reel.well / 3, 0.36], [reel.well / 3, 0.14]].map(([u, v]) => [u, v + i * 0.52]);
    m.quad(around(reel.out, w0), around(reel.out, w1), around(reel.well, w1), around(reel.well, w0), { ...boards, tint, cell: 1.6 }, uv);
    m.quad(around(reel.well, w0, -0.7), around(reel.well, w1, -0.7), around(reel.out, w1, -0.7), around(reel.out, w0, -0.7), { ...boards, tint: 0x9aa498, cell: 3 }, [uv[3], uv[2], uv[1], uv[0]]);
    m.quad(around(reel.out, w0, -0.7), around(reel.out, w1, -0.7), around(reel.out, w1), around(reel.out, w0), { ...iron, uv: 1.6, cell: 9 });
    m.quad(around(reel.well, w1, -0.7), around(reel.well, w0, -0.7), around(reel.well, w0), around(reel.well, w1), { ...iron, uv: 1.6, cell: 9 });
  }
  tube(m, ring(reel.x, -0.36, reel.z, reel.out + 0.3, { n: 36 }), 0.42, hawser, { n: 8, caps: false });
  tube(m, ring(reel.x, 0.012, reel.z, reel.out - 0.5, { n: 36 }), 0.05, { ...iron, solid: false }, { n: 4, caps: false });
  // The well's edge: one turn and a half of old mooring rope, on pegs. Under it is the light that everything here is seen by.
  tube(m, ring(reel.x, 0.2, reel.z, reel.well + 0.26, { n: 30 }), 0.24, hawser, { n: 7, caps: false });
  tube(m, ring(reel.x, 0.56, reel.z, reel.well + 0.36, { n: 14, turns: 0.45, from: 2.2 }), 0.2, hawser, { n: 7 });
  for (let i = 0; i < 9; i++) {
    const w = (i / 9) * Math.PI * 2 + 0.2;
    m.bar(around(reel.well + 0.56, w), around(reel.well + 0.62, w, 0.62), 0.07, { ...timber, solid: false }, 5);
  }
  r.halo(reel.x, -1.2, reel.z, 0xffd08a, 9, 0.9, 0);
  m.lamp(reel.x, -1.4, reel.z, 0xffd29a, 11, 2);
  // It hangs from her ribs on one side and from the rail on the other.
  for (const [a, w] of [[[-22.8, 19.2, -7.6], -2.5], [[-22.8, 19.2, 7.6], -0.75], [[10.2, 10.6, 12], 0.75], [[10.2, 10.6, -0.4], 1.9]] as const) {
    cable(m, [...a], around(reel.out - 0.3, w, 0.05), { r: 0.16, sag: 0 });
  }

  // The second: logs, a bobbin's length each and no two alike, under the rail, where the wind has turned them.
  m.at(logs.x, 0, logs.z, logs.yaw, () => {
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 1.06,
        [a, b] = [-logs.long / 2 + ((i * 5) % 7) * 0.22 - 0.6, logs.long / 2 + ((i * 3) % 5) * 0.3 - 0.8],
        tint = [0xc8cec0, 0xb0b8ac, 0xd2d4c4, 0xa6b0a6][(i * 3) % 4];
      tube(m, [[x, -0.6, a], [x, -0.6, (a + b) / 2], [x, -0.6, b]], (t) => 0.62 - 0.05 * Math.abs(t - 0.4), { tex: 'beech', tint, solid: false, cell: 2 }, { n: 11, caps: false });
      // Sawn off: a pale face with the bark round it, two of its years, and a check from the middle out.
      for (const [e, s] of [[a, -1], [b, 1]] as const) {
        const R = 0.62 - 0.05 * (e === a ? 0.4 : 0.6),
          face = (q: number, k: number): P[] => Array.from({ length: 11 }, (_, j): P => [x + Math.cos((j / 11) * Math.PI * 2) * q, -0.6 + Math.sin((j / 11) * Math.PI * 2) * q, e + s * k]);
        for (const [q, k, c] of [[R, 0, 0x8a8068], [R * 0.9, 0.006, 0xe0d4b4], [R * 0.58, 0.012, 0xc4b48e], [R * 0.52, 0.018, 0xe6dabc], [R * 0.2, 0.024, 0xb09c74]] as const) m.poly(s > 0 ? face(q, k) : face(q, k).reverse(), deco({ tex: 'plain', tint: shade(c, 0.86 + ((i * 5) % 4) * 0.05), cell: 99 }));
        beam(m, [x, -0.6, e + s * 0.026], [x + Math.cos(i * 1.9) * R * 0.86, -0.6 + Math.sin(i * 1.9) * R * 0.86, e + s * 0.026], 0.03, 0.012, deco({ tex: 'plain', tint: 0x5a4c38, cell: 99 }));
      }
      m.clip(x, -0.5, (a + b) / 2, 1.06, 0.5, b - a, 'wood');
    }
    // Lashed across, over and under.
    for (const z of [-9.4, -2.6, 4.6, 10]) for (const s of [-0.16, 0.16]) tube(m, [[-4.5, -0.5, z + s], [-4.3, 0.07, z + s], [0, 0.07, z + s], [4.3, 0.07, z + s], [4.5, -0.5, z + s], [4.3, -1.14, z + s], [-4.3, -1.14, z + s], [-4.5, -0.5, z + s]], 0.09, { ...hawser, solid: false }, { n: 5, caps: false });
  });
  // Somebody has been at one of them with an adze: at the far end, where nobody comes by, a boat. It is fresh wood, and the only thing in here that is new.
  m.at(14.1, 0, -16.9, logs.yaw - 0.22, () => {
    const long = 6.4,
      fresh: Coat = { tex: 'limewood', tint: 0xffdca4, solid: 'wood', uv: 2, cell: 2 },
      bark: Coat = { tex: 'beech', tint: 0xd8c49c, solid: 'wood', uv: 2, cell: 2 },
      // Half its width, its keel and its edge, from the stern to the bow. Up to the last station it is hollow.
      at = [[0, 0.5, 0.5, 0.98], [0.07, 0.56, 0.2, 0.92], [0.25, 0.8, 0.04, 0.84], [0.5, 0.86, 0, 0.82], [0.72, 0.7, 0.06, 0.88], [0.88, 0.4, 0.26, 1.02], [1, 0.05, 0.72, 1.26]],
      cut = (i: number, thin: number): P[] => {
        const [t, w, keel, edge] = at[i],
          z = (t - 0.5) * -long;
        return [[-1, 0], [-0.86, 0.45], [-0.45, 0.86], [0, 1], [0.45, 0.86], [0.86, 0.45], [1, 0]].map(([u, v]): P => [u * Math.max(0.02, w - thin), edge - (edge - keel - thin) * v, z]);
      };
    for (let i = 0; i + 1 < at.length; i++) {
      const [a, b, c, e] = [cut(i, 0), cut(i + 1, 0), cut(i, 0.1), cut(i + 1, 0.1)];
      for (let k = 0; k < 6; k++) {
        m.quad(b[k], a[k], a[k + 1], b[k + 1], i < 2 ? { ...bark, tint: 0xa89c80 } : bark);
        m.quad(c[k], e[k], e[k + 1], c[k + 1], { ...fresh, tint: k % 2 ? 0xffdca4 : 0xf4c88c });
      }
      for (const k of [0, 6]) m.quad(...((k ? [a[k], b[k], e[k], c[k]] : [b[k], a[k], c[k], e[k]]) as [P, P, P, P]), { ...fresh, tint: 0xfff0cc });
    }
    // The stern is still tree.
    m.poly(cut(0, 0).reverse(), { ...bark, tint: 0xf4d8a4 });
    m.poly(cut(0, 0.1), fresh);
    // One seat in, and the adze where it was put down.
    m.box(0, 0.5, 0.5, 1.46, 0.07, 0.4, { ...fresh, tint: 0xf4c88c });
    m.bar([0.96, 0.06, 0.9], [0.8, 1.5, 0.5], 0.045, { ...timber, solid: false }, 5);
    beam(m, [0.62, 1.44, 0.56], [1.02, 1.5, 0.46], 0.09, 0.14, { ...iron, solid: false });
    // Chips, all round it.
    m.small(() => {
      for (const [x, z, s] of [[1.25, 1.5, 0.75], [-1.15, -0.4, 0.6], [1.15, -1.6, 0.5], [-0.9, 2.5, 0.45]] as const) turned(m, x, -0.04, z, [[0, s], [s * 0.24, s * 0.55], [s * 0.34, 0.02]], 8, { ...fresh, tint: 0xffe8bc, solid: false }, { caps: false });
    });
  });
  const across = (z: number) => logs.x - (z - logs.z) * Math.tan(-logs.yaw);
  // The third pair hangs from the wool lift's own timber (woollift.ts), beside the way to its door and not before it.
  for (const z of [-20, -9, wool.z + wool.side]) {
    const own = z < 0;
    // At the Treadles door the beam overhangs the raft. Take the load outside the jamb.
    const door = z === -20;
    if (own) m.box(door ? 15.55 : 14, 3.56, z, door ? 12.5 : 9.4, 0.46, 0.62, oak);
    for (const [top, low] of [[10.4, across(z) - 3.7], door ? [21.3, 21.16] : [17.8, across(z) + 3.7]]) {
      hanger(m, [top, own ? 3.8 : 3.5, z], [low, 0, z], { r: 0.09, clamp: 0.61, hold: false });
      m.box(low, -0.03, z, 0.62, 0.3, 0.56, { ...shoe, solid: 'metal' }, 'b');
      m.box(top, own ? 3.28 : 3.0, z, 0.62, own ? 0.34 : 0.3, 0.59, shoe);
    }
  }

  // The third: a hatch cover off some bigger ship, with its battens and its two ring-bolts, slung at the corners.
  const lid = { x0: -17, x1: -7.6, z0: 13.9, z1: 23.96 };
  for (let i = 0; i < 9; i++) {
    const w = (lid.x1 - lid.x0) / 9;
    m.box(lid.x0 + (i + 0.5) * w, -0.3, (lid.z0 + lid.z1) / 2, w, 0.3, lid.z1 - lid.z0, { ...boards, tint: [0xbec7be, 0xc8d0c8, 0xb2bbb2, 0xced5cc][(i * 7) % 4], uv: 3 });
  }
  for (const z of [14.6, 19, 23.3]) m.box(-12.3, -0.72, z, 9.8, 0.42, 0.46, oak);
  for (const x of [lid.x0 - 0.14, lid.x1 + 0.14]) m.box(x, -0.7, 18.93, 0.28, 0.86, 10.06, { ...timber, tint: green });
  m.box(-12.3, -0.7, lid.z0 - 0.14, 9.96, 0.7, 0.28, { ...timber, tint: green });
  for (const x of [-16.4, -8.2]) {
    beam(m, [x, 8.12, 21.2], [x, 8, 22.58], 0.4, 0.42, oak);
    hanger(m, [x, 8, 22.4], [x, 0, 23.3], { hold: false });
  }
  cable(m, [-23, 14.4, 14.6], [-16.6, 0.1, 14.3], { r: 0.13, sag: 0 });
  cable(m, [-2.6, 5.3, 14.3], [-8, 0.1, 14.3], { r: 0.1, sag: 0 });
  // Where the first of those comes down to the cover, one walks round it.
  m.clip(-16.82, 0, 14.31, 0.42, 0.9, 0.3, 'cloth');
  m.clip(-17.15, 0.7, 14.33, 0.36, 0.9, 0.3, 'cloth');

  // Planks from one to the other and to the doors. There is no other way across.
  gang(m, [-12.6, 0, 13.9], [-12.6, 0, reel.z + reel.out - 0.3], 2.3, { drop: 0.16, rope: true });
  gang(m, [reel.x + reel.out - 0.3, 0.02, 1], [across(-1) - 4.1, 0.02, -1.4], 2.3, { drop: 0.85, rope: true });
  gang(m, [-23.94, 0.01, -1], [reel.x - reel.out + 1.4, 0.01, -1], 3.4, {});
  gang(m, [19.3, 0.02, -20.2], [19.3, 0.02, -23.94], 3, {});

  // The west hatch: a shed's front, a cloth over it with a lamp behind, and the wheel that the bucket's line comes home to.
  for (const s of [-1, 1]) {
    m.box(-23.74, 0, -1 + s * 3.25, 0.44, 3.65, 2.5, { ...boards, solid: false }, 'b');
    m.box(-23.43, -0.9, -1 + s * 4.6, 0.7, 6.5, 0.57, oak, 'b');
    beam(m, [-23.4, -0.7, -1 + s * 4.6], [-20.4, -0.4, -1 + s * 1.5], 0.3, 0.36, oak);
  }
  for (const z of [-5.6, 3.6]) m.box(-23.41, 5.8, z, 0.5, 12.6, 0.6, oak, 'b');
  m.box(-23.5, 5.3, -1, 0.8, 0.5, 11.4, oak);
  const cloth = { tex: 'cloth', double: true, solid: false, cell: 1.2 } as const;
  for (let i = 0; i < 6; i++) {
    const [z0, z1] = [-4.6 + i * 1.2, -3.4 + i * 1.2],
      dip = (z: number) => 3.3 - 0.16 * Math.sin(((z + 4.6) / 7.2) * Math.PI);
    m.quad([-20.6, dip(z0), z0], [-20.6, dip(z1), z1], [-23.5, 4.3, z1], [-23.5, 4.3, z0], { ...cloth, solid: 'cloth', tint: i % 2 ? 0xf6e8cc : 0xe8d0a4, glow: 0.4 });
    m.quad([-20.56, dip(z0) - 0.5, z0], [-20.56, dip(z1) - 0.5, z1], [-20.6, dip(z1), z1], [-20.6, dip(z0), z0], { ...cloth, tint: i % 2 ? 0xf6e8cc : 0xe8d0a4, glow: 0.4, sway: false });
  }
  for (const s of [-3.6, 3.6]) m.bar([-23.3, 2, -1 + s], [-20.6, 3.2, -1 + s], 0.07, { ...timber, solid: false }, 5);
  wheel(m, ...over, 0.78, 0.3);
  m.box(over[0] - 0.4, over[1] - 0.14, over[2], 0.9, 0.24, 0.2, oak);
  lamp(m, r, -23.41, 2.9, -2.75, { kind: 'wall', yaw: Math.PI / 2, reach: 9, power: 2.4 });
  portal(m, d['th-hatch'], timber, { side: 0.8, over: 0.8 });
  portal(m, d['cr-waiter'], timber, { side: 0.8, over: 0.8 });
  woolLift(m, r);
  portal(m, d['tr-climb'], iron, { side: 0.8, over: 0.6 });

  // Mooring ropes as thick as houses. The first is a way down: out of her side by the hatch, over the rail, and there it ends in an eye.
  const first = sag([-23.9, 22, -3.7], [eye[0] + 1, eye[1] - 0.2, eye[2]], 0.5, 14);
  great(m, first, 1.25, 9);
  tube(m, ring(-23.4, 22, -3.7, 1.6, { up: true, n: 14 }).map(([x, y, z]): P => [-23.36, y, z + x + 23.4]), 0.34, { ...iron, solid: 'metal' }, { n: 6, caps: false });
  tube(m, ring(eye[0] + 3.4, eye[1] - 0.6, eye[2], 1.9, { n: 14 }), 0.62, hawser, { n: 8, caps: false });
  for (const k of [-1, 0, 1]) bind(m, eye[2] + k * 0.92, 0.46);
  great(m, sag([-23.4, 21.6, 17], [9, 19.4, 21], 1.6, 14), 1.5, 11);
  tube(m, sag([-23.4, 21.6, -19.6], [9.6, 9.5, -21.6], 1.6, 14), 0.9, hawser, { n: 9 });
  for (const k of [-1, 0, 1]) bind(m, -21.6 + k * 0.74, 0.37);
  // What catches people. It has a good record. It is tied to the rail and to the rope they fell off, low enough to walk out of under the rail.
  net(m, 5.2, 2.6, eye[2], 8.8, 9, { sag: 0.7, to: [[-1.4, 14.4, -5.6], [10.1, 6.4, eye[2] - 4.2], [10.1, 6.4, eye[2] + 4.2], [-1.4, 14.4, -4.4]] });

  // What the neighbours have left here: a coil, sacks, a lamp of the treaders'.
  tube(m, ring(19.2, 0.13, -14.6, 0.92, { n: 40, turns: 3, rise: 0.56 }), 0.115, { ...hawser, solid: false }, { n: 6 });
  clutter(m, -15.9, 0, 23.45, 0.1, ['basket', 'sack', 'jar'], {});
  clutter(m, -22.9, 22, 2.5, 0.4, ['bucket', 'jar'], {});
  lamp(m, r, -16.2, 0, 14.6, { kind: 'post', h: 3, yaw: 0.6, reach: 12, power: 1.8 });
  lamp(m, r, 10.6, 4, 1.4, { drop: 1, reach: 14, power: 3 });
  lamp(m, r, 16.4, 4, -17.6, { drop: 1, reach: 14, power: 3, color: 0xffb878 });

  r.mark('se-lint-moor', eye[0] + 3.4, eye[1] + 0.3, eye[2]);
  r.mark('down', -20.5, 22, 0.3, Math.PI / 2);
  r.mark('spawn.quay', -17.6, 0.1, 1.6, Math.PI / 2);
};
