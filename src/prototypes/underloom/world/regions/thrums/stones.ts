/**
 * The Loom Weights: everybody who ever held a thread straight, hung in a ring about the one who isn't there. Hundreds of clay rings, each on its cord, low in
 * the middle and higher the further out, like people on the steps of a theatre; and what they are looking at is a cord with nothing on it, as tight as the rest.
 * Behind them, all along the west, the last of the day. It is blue in here otherwise, and the clay keeps the warmth.
 */
import { brokenBeam } from './offcuts';
import { flat, silhouettes } from './air';
import { blend } from './dress';
import { hidden, hung, ramp, runCloth, skin, steps, type Look } from './cloth';
import { c, fold, k, marks, onWall, shelf, type Coat, type Mason, type P, type ShapeKit } from './bits';

const wood: Coat = { tex: 'plank', tint: 0xf8cfa0, solid: 'wood', cell: 2.4, glow: 0.16 },
  oak: Coat = { tex: 'plank', tint: 0x8c6c84, solid: 'wood', cell: 3, glow: 0.08 },
  CLAY = [0xe8703c, 0xd85c38, 0xf08c54, 0xc84c38, 0xf4a06c],
  /** Whom they stand about. */
  MID: [number, number] = [-2, 0.5],
  /** Where the walls begin to come over. */
  EAVES = 16,
  dusk = ramp([[0, 0x3c3c78], [5, 0x4c54a0], [12, 0x6474c0], [18, 0x8c90d4], [24, 0xd8b4d0], [27, 0xffd8b0]], blend),
  look = (x: number, y: number): Look => {
    // It hangs in folds, and lies paler on the turn of each.
    const f = 0.5 + 0.5 * Math.cos((x / 1.74) * Math.PI);
    return [c.shade(dusk(y), 0.84 + f * 0.3), 0.26 + (y / 27) ** 2 * 0.6 + f * 0.05];
  },
  folded = (x: number, y: number) => (0.5 + 0.5 * Math.cos((x / 1.74) * Math.PI)) * 0.34 * Math.min(1, (16 - y) / 4);

/** One of them. */
function stone(m: Mason, x: number, y: number, z: number, s: number, tint: number, turn: number) {
  m.quad([x - 0.025, y + s * 0.4, z], [x + 0.025, y + s * 0.4, z], [x + 0.025, 26.6, z], [x - 0.025, 26.6, z], { ...flat(0xa38389, 0.2), double: true });
  m.at(x, y, z, turn, () => {
    const clay = { tex: 'clay', tint, solid: false, cell: 99, glow: 0.38 } as const;
    const point = (a: number): P => [Math.cos(a) * s * 0.36, Math.sin(a) * s * 0.36, 0];
    c.tube(m, Array.from({ length: 15 }, (_, i) => point(i * Math.PI / 7)), (t) => s * (0.17 + 0.022 * Math.sin(t * 18 + turn)), clay, { n: 6, caps: false });
    // A loop through the hole, with the polished clay showing beneath it.
    for (const side of [-1, 1]) m.bar([0, s * 0.2, s * side * 0.165], [0, s * 0.68, 0], 0.033, { ...clay, tex: 'twist', tint: 0xffcd92, glow: 0.56 }, 5);
    m.bar([-s * 0.09, s * 0.61, 0], [s * 0.09, s * 0.61, 0], 0.058, { ...clay, tint: 0xffb65c, glow: 0.72 }, 6);
  });
}

function gathered(m: Mason) {
  const rnd = c.chance(m, 2, 1, 2);
  for (const [j, q] of [4.3, 6.1, 8.1, 10.3, 12.7, 15.3, 18.2].entries()) {
    const n = Math.round((Math.PI * 2 * q) / 1.75);
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) * 0.5 + rnd() * 0.3) / n) * Math.PI * 2,
        [x, z] = [MID[0] + Math.cos(a) * q, MID[1] + Math.sin(a) * q],
        y = 2.9 + ((q - 4.3) / 13) ** 1.35 * 11 + Math.sin(a * 3 + j) * 0.5 + rnd() * 0.7,
        s = 0.75 + j * 0.09 + rnd() * 0.35;
      // Not over the staging, nor in front of a way.
      if (Math.abs(x) > 16.4 || Math.abs(z) > 16.4 || x > 9.6 || z < -10.8 || (x > -1.9 && Math.abs(z - 0.5) < 2.7) || (x > -3 && z > 12.6)) continue;
      stone(m, x, y, z, s, c.shade(c.pick(rnd, CLAY), 0.86 + rnd() * 0.24), Math.PI / 2 - a + (rnd() - 0.5) * 0.9);
    }
  }
}

function walls(m: Mason, r: ShapeKit) {
  const hid = hidden(0x3c3c68),
    gap: [number, number, number, number] = [-12.4, 12.4, 4.6, 14.4];
  for (const s of ['n', 'e', 's'] as const) {
    r.wall(s, hid, { reveal: oak });
    hung(m, r, s, steps(-17.4, 17.4, 20), [0, 2.4, 6, 10, 13, EAVES], look, { out: folded });
  }
  r.wall('w', hid, { to: gap[2] });
  r.wall('w', hid, { from: gap[3] });
  hung(m, r, 'w', steps(-17.4, 17.4, 20), [0, 2.4, 6, 10, 13, EAVES], look, { hole: gap, out: folded });
  onWall(r, m, 'w', () => {
    for (const [a, b] of [[-18, gap[0]], [gap[1], 18]]) m.quad([a, gap[2], 0], [b, gap[2], 0], [b, gap[3], 0], [a, gap[3], 0], hid);
    // The last of the day: gold where it touches, then rose, then the blue that is in here already.
    const sky = ramp([[4.4, 0xffd070], [6.4, 0xffb468], [9, 0xf88c78], [12, 0xc47ca8], [14.6, 0x8c7cc0]], blend);
    for (let i = 0; i < 8; i++) {
      const [p, q] = [c.mix(4.4, 14.6, i / 8), c.mix(4.4, 14.6, (i + 1) / 8)];
      m.quad([-13, p, -0.32], [13, p, -0.32], [13, q, -0.32], [-13, q, -0.32], { tex: 'plain', solid: false, cell: 99 }, undefined, { tint: [sky(p), sky(p), sky(q), sky(q)], glow: [1.1, 1.1, 1.05, 1.05] });
    }
    for (const s of [-1, 1]) m.box(s * 12.5, gap[2] - 0.4, 0, 0.7, gap[3] - gap[2] + 0.8, 0.9, { ...oak, solid: false }, 'n');
    for (const y of [gap[2] - 0.3, gap[3]]) m.box(0, y, 0, 25, 0.5, 1, { ...oak, solid: false }, 'new');
    for (const x of [-6.2, 0, 6.2]) m.bar([x, gap[2], 0.1], [x + 0.1, gap[3], 0.1], 0.12, { ...oak, solid: false }, 5);
    m.clip(0, gap[2], -0.3, 25, gap[3] - gap[2], 0.4, 'stone');
  });
  const far = silhouettes(m, r, 1.05, -0.26);
  far.round('w', 3.4, 6.2, 1.7, 1.7, 0xfff0b8, 18);
  far.band('w', [[-12.4, 4.6, 6], [-8, 4.6, 7.2], [-4, 4.6, 6.1], [1, 4.6, 5.4], [6, 4.6, 6.4], [9, 4.6, 7.6], [12.4, 4.6, 6.8]], 0xd87c74);
  far.band('w', [[-12.4, 4.6, 5.4], [-6, 4.6, 5.8], [0, 4.6, 5], [7, 4.6, 5.6], [12.4, 4.6, 5.2]], 0xa85c78);
  // And over: the four of them lean together, up to where the light comes in and the cords go out.
  const rim = (u: number): [number, number] => {
    const s = Math.min(3, Math.floor(u * 4)),
      t = (u * 4 - s) * 2 - 1,
      [x, z] = [[t, -1], [1, t], [-t, 1], [-1, -t]][s];
    return [x * 17.36, z * 17.36];
  };
  skin(m, 24, 5, (u, v) => {
    const [x, z] = rim(u),
      k0 = 1 - 0.7 * (1 - Math.cos((v * Math.PI) / 2));
    return [x * k0 + MID[0] * v * 0.8, EAVES + 10.8 * Math.sin((v * Math.PI) / 2), z * k0];
  }, (_, v) => look(0, EAVES + 10.8 * Math.sin((v * Math.PI) / 2)));
  m.quad([-7.4, 26.7, -5.6], [4.2, 26.7, -5.6], [4.2, 26.7, 5.6], [-7.4, 26.7, 5.6], flat(0xffe8c0, 1.15));
  r.ceiling({ ...flat(0x6c6cac, 0.4), solid: 'stone' });
}

/** Two ranks of slate rise away from the missing weight. Leave the boards over
 * the drop, the foot of the stair, the broken ramp and the bed on level ground. */
function rise(x: number, z: number) {
  const d = Math.hypot(x - MID[0], z - MID[1]),
    // A whole stone clear of the cut edge and the plaited mat.
    drop = Math.max(x + 1.5, -6.6 - z),
    stair = Math.max(-1.8 - x, 13 - z),
    bed = Math.hypot(x + 10.6, z - 13.4) - 4,
    side = z < 0 ? Math.min(drop, z + 11.8) : Math.min(stair, bed);
  return 1.2 * Math.max(0, Math.min(1, (d - 4.6) / 5, (15.1 - d) / 4,
    (Math.abs(z - MID[1]) - 3) / 3, (x + 9) / 3, (10 - x) / 3, side / 2.7));
}

/** Round after round of slate about the place, paler the nearer. */
function floor(m: Mason, r: ShapeKit) {
  r.floor({ tex: 'quaystone', tint: 0x7078b0, solid: 'stone', cell: 4, glow: 0.12 });
  const rnd = c.chance(m, 5, 3, 5),
    hole = (x: number, z: number) => x > -8.4 && x < -3.6 && z > -4.4 && z < 0.4;
  for (let j = 0; j < 9; j++) {
    // Common spokes across the two slopes so that the stones meet edge to edge.
    const p = 1.1 + j * 1.75, q = p + 1.75,
      n = j < 2 ? Math.round((p * Math.PI * 2) / 1.5) : 48;
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2],
        at = (a: number, q: number): P => {
          const x = MID[0] + Math.cos(a) * q, z = MID[1] + Math.sin(a) * q;
          return [x, 0.03 + rise(x, z), z];
        },
        four: [P, P, P, P] = [at(a, p), at(b, p), at(b, q), at(a, q)];
      if (four.some(([x, , z]) => Math.abs(x) > 17.3 || Math.abs(z) > 17.3 || hole(x, z))) continue;
      const [nw, ne, se, sw] = four,
        raised = four.some(([, y]) => y > 0.031),
        slate: Coat = { tex: 'roving', tint: c.shade(blend(0xf4dcd0, 0x747cb8, Math.min(1, 0.12 + j * 0.16)), 0.88 + rnd() * 0.2), solid: raised ? 'stone' : false, cell: 99, glow: 0.42 - j * 0.03 },
        joint: Coat = { ...slate, tint: 0x535c94, glow: 0.12 },
        inset = (u: P, v: P): P => [c.mix(u[0], v[0], 0.95), c.mix(u[1], v[1], 0.95), c.mix(u[2], v[2], 0.95)],
        e = inset(nw, ne), f = inset(nw, sw), g = inset(ne, se), h = inset(f, g);
      m.quad(nw, e, h, f, slate, [[i, j], [i + 0.5, j], [i + 0.5, j + 0.5], [i, j + 0.5]]);
      if (raised) {
        m.quad(e, ne, g, h, joint);
        m.quad(f, g, se, sw, joint);
      }
    }
  }
  c.turned(m, MID[0], 0, MID[1], [[0, 0.95], [0.07, 0.9]], 20, { tex: 'plain', tint: 0xffecc8, glow: 0.8, solid: false, cell: 99 }, { caps: 'top' });
}

/** 36 x 28 x 36. In at the east on a gallery, y 10; on at the north, y 12; from the lift at the east, y 0. */
export function weights(m: Mason, r: ShapeKit) {
  r.daylight();
  walls(m, r);
  floor(m, r);
  gathered(m);
  brokenBeam(m, r);
  // Nobody: a cord from the light down to a hand over the floor, and it doesn't stir.
  m.bar([MID[0], 0.3, MID[1]], [MID[0], 26.7, MID[1]], 0.06, flat(0xfff4d4, 1.25), 5);
  c.tube(m, c.ring(MID[0], 0.42, MID[1], 0.2, { up: true, n: 10 }), 0.045, flat(0xfff4d4, 1.25), { n: 4, caps: false });
  m.lamp(MID[0], 2.6, MID[1], 0xffe0b0, 11, 4);
  m.lamp(MID[0], 20, MID[1], 0xffd8b4, 26, 2.4);
  r.halo(MID[0], 1.2, MID[1], 0xffe4b4, 5, 0.6, 0.06);
  r.halo(MID[0], 25.6, MID[1], 0xffe0b8, 12, 0.6, 0.02);

  const board = (x: number, top: number, z: number, w: number, d: number, open: string, along: 'x' | 'z') => {
    m.box(x, top - 0.62, z, w, 0.62, d, { ...oak, foot: 0.3 }, open);
    const long = along === 'x' ? w : d,
      wide = along === 'x' ? d : w,
      n = Math.round(long / 1.3);
    for (let i = 0; i < n; i++) {
      const at = -long / 2 + ((i + 0.5) * long) / n,
        e = ((i * 5) % 4) * 0.06,
        coat: Coat = { ...wood, tint: c.shade(wood.tint!, 0.86 + ((i * 7) % 5) * 0.045), solid: false, cell: 99 };
      if (along === 'x') m.box(x + at, top - 0.1, z, long / n - 0.07, 0.115, wide + 0.2 + e, coat, 'b');
      else m.box(x - e / 2 - 0.05, top - 0.1, z + at, wide + 0.1 + e, 0.115, long / n - 0.07, coat, 'be');
    }
  };
  // Gallery along the east wall, down to the floor by the south, and a tongue out into the middle.
  board(14.4, 10, 0, 6, 34.8, 'nse', 'z');
  for (const z of [-15, -8, 7, 15]) m.box(12, 0, z, 0.7, 9.6, 0.7, oak, 'bt');
  board(5.4, 10, 0.5, 12, 3, 'e', 'x');
  for (const x of [0.4, 6]) m.box(x, 0, 0.5, 0.6, 9.6, 0.6, oak, 'bt');
  m.at(-1, 0, 15.6, -Math.PI / 2, () => c.stair(m, 0, 0, 0, 3.2, 10, 12.4, wood, { side: { ...oak } }));
  // The way north is a door in the wall with nothing before it but the rings.
  shelf(m, r, 'n', r.doors['th-14'].at[0] - 0.2, 12, 5, 3, { coat: wood, felt: false });
  k.teacup(m, -7.6, 12, -16.2, 1.1, { yaw: 2, fill: 'earth', saucer: true });

  // From here to the cork every measure is as it was: a long shelf down from the gallery, what broke off it, and a strip of cork between two folds.
  shelf(m, r, 'n', 4.15, 7.4, 13.1, 4.7, { coat: wood, felt: false });
  m.box(9.45, 8.67, -17.27, 15.9, 0.66, 0.28, { ...oak, solid: 'metal' }, 'e');
  // The hanging bellies over the timber in the wall. A facing piece
  // and the pins that hold it catch the light all the way to the fold.
  const rail: Coat = { ...wood, tint: 0xa37052, solid: false, glow: 0.25 };
  m.box(9.45, 8.66, -16.96, 15.9, 0.68, 0.4, rail);
  m.box(9.45, 9.25, -16.75, 15.9, 0.11, 0.15, { ...rail, tint: 0xf4c18b });
  for (const x of [1.78, 4.85, 8.24, 11.6, 14.9, 17.05]) {
    m.box(x, 8.59, -16.73, 0.18, 0.8, 0.14, { ...rail, tex: 'iron', tint: 0x553944 });
    for (const y of [8.73, 9.18]) m.bar([x, y, -16.74], [x, y, -16.6], 0.065, { ...rail, tint: 0xffcf92 }, 7);
  }
  // Something is missing between them, by the wall.
  shelf(m, r, 'n', -14.73, 9.35, 5.46, 4.85, { coat: wood, felt: false });
  m.box(-11.275, 8.79, -14.15, 1.45, 0.56, 3.2, oak, 'w', wood);
  c.beam(m, [-13.1, 8.27, -13.2], [-10.65, 8.65, -13.2], 0.35, 0.33, { ...oak, solid: false });
  c.beam(m, [-10.68, 8.72, -13.2], [-9.9, 6.6, -13.4], 0.28, 0.27, { ...oak, solid: false });
  // The broken length is still fixed at the lip. Walk back up it after a miss.
  c.beam(m, [-14.17, -0.035, -14], [-2.4, 7.4, -14], 3.7, 0.48, wood);
  for (const z of [-15.5, -12.6]) c.beam(m, [-13.5, 0.02, z], [-2.18, 7.07, z], 0.36, 0.46, { ...oak, solid: false });
  for (const [x, y, sign] of [[-2.4, 7.4, -1], [-10.55, 9.35, 1]])
    for (const [z, reach] of [[-15.1, 0.74], [-14.6, 0.42], [-13.3, 0.68], [-12.95, 0.35]]) c.beam(m, [x, y - 0.12, z], [x + sign * reach, y - reach * 1.1, z + 0.07], 0.28, 0.14, { ...wood, solid: false });
  c.tube(m, [[-11.95, 9.35, -12.67], [-11.93, 9.19, -12.42], [-11.35, 7.6, -12.38], [-10, 7.17, -13.34], [-9.76, 6.22, -13.18]], 0.08, c.deco({ tex: 'twist', tint: 0xe7a34a }), { n: 5 });
  fold(m, r, 'n', -0.9, 7.4, 12, { deep: 2, tall: 1, tex: 'roving', tint: 0x9c84c4, stitch: false });
  onWall(r, m, 'n', () => m.box(-0.9, 7.4, 0.2, 3, 5.6, 0.4, { tex: 'cork', tint: 0xf4b878, solid: 'cork', cell: 2 }, 'b'));

  // A length of the hangings, let down over the ledge at the way north, with the cup to keep it there. It comes down on the broken length, and after
  // `#caught` a stitch has run in it, from there to the ledge.
  {
    const on = (x: number) => 0.26 + (x + 14.17) * 0.632,
      [x0, x1, X, top] = [-8.25, -3.9, -6.5, 12.03];
    runCloth(m, r, X, on(X) - 0.5, -13.96, { x0, x1, top, w: 1.4, ran: r.flag('#caught'), tint: (y) => c.shade(dusk(y + 5), 1.02), glow: 0.34, deep: 0.95, out: (x) => 0.12 * Math.cos((x - X) * 3.6), foot: (x) => on(x) + 0.02 });
    for (let i = 0; i < 6; i++) {
      const [p, q] = [c.mix(x0, x1, i / 6), c.mix(x0, x1, (i + 1) / 6)];
      for (const [[y, z], [v, g]] of [[[12.03, -13.84], [12.07, -14.3]], [[12.07, -14.3], [12.035, -16.2 - (i % 2) * 0.2]]] as const) m.quad([p, y, z], [q, y, z], [q, v, g], [p, v, g], { tex: 'roving', tint: c.shade(dusk(17), i % 2 ? 0.94 : 1.04), glow: 0.34, solid: false, cell: 99 });
    }
  }
  r.mark('ring', -3.4, 17, -13.6);
  const gone = r.doors['tr-hole']?.at;
  if (gone) r.mark('boards', ...gone);
  r.mark('bed', -13.6, 0, 14, Math.PI / 2);
  r.mark('cord212', MID[0], 0.2, MID[1]);
  r.mark('page', -4.4, 0, 1.6);
  r.mark('heddle', -4, rise(-4, -8), -8);
  marks(r, 'nib', [[-10, 0, 1], [0, rise(0, 8), 8], [6, rise(6, -8), -8]]);
  for (const [x, y, z] of [[-12.6, 9.35, -13], [-11.4, 0, 15.8], [13, 10, 3.4]]) k.light(m, r, x, y, z, { kind: 'post', tint: 0x4c4468, color: 0xffb868, power: 2.6, reach: 11 });
  // Somebody comes and sets out lights along the foot of the wall, one for each they can remember.
  const lit = c.chance(m, 8, 8, 8);
  for (let i = 0; i < 46; i++) {
    const south = i < 26,
      t = lit(),
      [x, z] = south ? [-16.4 + t * 13.6, 16.5 - lit() * 1.1] : [-16.6 + lit() * 1.1, -10 + t * 24],
      h = 0.14 + lit() * 0.3;
    if (Math.hypot(x + 13.6, z - 14) < 3) continue;
    c.turned(m, x, 0, z, [[0, 0.1], [h, 0.08]], 5, { tex: 'plain', tint: 0xffe4c0, solid: false, cell: 99, glow: 0.6 }, { caps: 'top' });
    c.turned(m, x, h, z, [[0, 0.02], [0.07, 0.05], [0.2, 0.005]], 4, flat(0xffb048, 1.3), { caps: false });
    if (i % 3 === 0) r.halo(x, h + 0.1, z, 0xffa040, 1.7, 0.5, 0.16);
  }
  for (const [x, z] of [[-6, 15.6], [-15.8, 4], [-15.8, -6]]) m.lamp(x, 0.9, z, 0xff9c48, 7, 2.2);
  // Whoever sleeps here has hung up a few of their own, small ones, across the corner over the bed, with a light at each end; and there is something to put one's feet on.
  {
    const line = (t: number): P => [c.mix(-16.5, -9.6, t), 5 - Math.sin(t * Math.PI) * 1.05, c.mix(9.4, 16.5, t)];
    c.tube(m, steps(0, 1, 14).map(line), 0.035, { tex: 'twist', tint: 0xffd8a8, solid: false, cell: 99, glow: 0.4 }, { n: 4 });
    for (const [i, tint] of [0xffa468, 0xf4c458, 0xff7c54, 0x8cc8d8, 0xffb87c, 0xf46c5c, 0xf4d490].entries()) {
      const [x, y, z] = line((i + 1) / 8),
        l = 0.34 + ((i * 3) % 4) * 0.13,
        s = 0.42 + ((i * 5) % 3) * 0.08;
      m.bar([x, y, z], [x, y - l, z], 0.018, flat(0xffd8a8, 0.4), 3);
      m.at(x, y - l - s * 0.5, z, -Math.PI / 4, () => c.tube(m, c.ring(0, 0, 0, s * 0.36, { up: true, n: 9 }), s * 0.17, { tex: 'clay', tint, solid: false, cell: 99, glow: 0.42 }, { n: 5, caps: false }));
    }
    // Either end is a post against the wall, with a peg through it: the line is wound on the peg, and further out on it hangs the lamp by its own loop.
    const iron: Coat = { ...flat(0x3c3450, 0.2), solid: false };
    for (const [x, z, nx, nz] of [[-17.05, 9.4, 1, 0], [-9.6, 17.05, 0, -1]] as const) {
      const y = 5,
        at = (out: number, up: number, side = 0): P => [x + nx * out + nz * side, y + up, z + nz * out + nx * side];
      m.box(x, 0, z, 0.46, 5.5, 0.46, { ...wood, tint: 0xc8906c, cell: 2, foot: 0.4 }, 'b');
      m.box(x, 5.5, z, 0.62, 0.16, 0.62, { ...wood, solid: false }, '');
      m.box(x, 0, z, 0.66, 0.34, 0.66, { ...wood, tint: 0xa87460, solid: false }, 'b');
      m.bar(at(-0.1, -0.03), at(1.25, 0.1), 0.085, { ...wood, solid: false, cell: 99, glow: 0.3 }, 6);
      c.turned(m, ...at(1.25, -0.03), [[0, 0.06], [0.12, 0.15], [0.26, 0.06]], 6, { ...wood, solid: false, cell: 99, glow: 0.3 }, { caps: true });
      for (let i = 0; i < 4; i++) {
        const o = 0.42 + i * 0.075;
        c.tube(m, Array.from({ length: 8 }, (_, j): P => at(o + j * 0.01, 0.02 + Math.cos((j / 7) * Math.PI * 2) * 0.12, Math.sin((j / 7) * Math.PI * 2) * 0.12)), 0.042, { tex: 'twist', tint: 0xffd8a8, solid: false, cell: 99, glow: 0.4 }, { n: 4, caps: false });
      }
      // Its loop: over the peg, and down either side to the bail.
      c.tube(m, [at(0.98, -0.42), at(0.98, -0.2, 0.09), at(0.98, 0.08, 0.13), at(0.98, 0.2, 0), at(0.98, 0.08, -0.13), at(0.98, -0.2, -0.09), at(0.98, -0.42)], 0.034, { tex: 'twist', tint: 0xffe0b0, solid: false, cell: 99, glow: 0.5 }, { n: 4, caps: false });
      c.tube(m, [at(0.98, -0.74, 0.17), at(0.98, -0.5, 0.13), at(0.98, -0.4), at(0.98, -0.5, -0.13), at(0.98, -0.74, -0.17)], 0.026, iron, { n: 4, caps: false });
      const [lx, ly, lz] = at(0.98, -1.26);
      c.turned(m, lx, ly, lz, [[0, 0.1], [0.08, 0.2], [0.4, 0.2], [0.5, 0.1]], 7, flat(0xffc868, 1.1), { caps: 'top' });
      c.turned(m, lx, ly + 0.46, lz, [[0, 0.24], [0.08, 0.2], [0.18, 0.06]], 7, iron, { caps: true });
      c.turned(m, lx, ly - 0.06, lz, [[0, 0.16], [0.08, 0.24]], 7, iron, { caps: true });
      r.halo(lx, ly + 0.25, lz, 0xffb050, 3, 0.6, 0.06);
      m.lamp(lx + nx * 0.4, ly + 0.2, lz + nz * 0.4, 0xffa858, 7, 2.6);
    }
    // A plaited mat, round after round.
    for (const [q0, q1, tint] of [[0, 0.5, 0xf47c5c], [0.5, 0.95, 0xffd8a0], [0.95, 1.4, 0xd8586c], [1.4, 1.8, 0xf4b078]] as const)
      for (let i = 0; i < 16; i++) {
        const v = (n: number, q: number): P => [-10.6 + Math.cos((n / 8) * Math.PI) * q, 0.07, 13.4 - Math.sin((n / 8) * Math.PI) * q];
        m.quad(v(i, q0), v(i, q1), v(i + 1, q1), v(i + 1, q0), { tex: 'roving', tint: c.shade(tint, i % 2 ? 1 : 0.9), solid: false, cell: 99, glow: 0.42 }, [[0, q0], [0, q1], [0.4, q1], [0.4, q0]]);
      }
  }
  // Under the gallery, where the lift comes up.
  k.light(m, r, 14, 9, 5.4, { drop: 3, size: 1.3, color: 0xffb868, power: 3.6, reach: 12, tint: 0x4c4468 });
  m.lamp(-14, 8.6, 0, 0xffa468, 22, 5);
  m.lamp(4, 6, 8, 0x8c90e0, 20, 1.6);
}
