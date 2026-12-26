/** Running Stitch: moving over things, and things that move. Every distance here is painted on. */
import * as T from 'three';
import type { Coat } from '../mason';
import type { SurfaceName } from '../../game/types';
import { banner, curve, facing, floorRuler, floorWord, hang, hue, marked, seam, slab, thread, v3, wallRuler, wallWord, type Yard } from './kit';
import * as plan from './plan';

export function running(y: Yard) {
  apron(y);
  dashes(y);
  lane(y);
  slopes(y);
  highRoad(y);
}

const surfaces: [SurfaceName, Coat][] = [
  ['stone', { tex: 'stone', tint: 0xb6aebc, uv: 3 }],
  ['metal', { tex: 'iron', tint: 0x9a93a4, uv: 3 }],
  ['wood', { tex: 'plank', tint: 0xa58c78, uv: 3 }],
  ['cloth', { tex: 'cloth', tint: 0xb59a94, uv: 1.5 }],
  ['cork', { tex: 'cork', tint: 0xb39a80, uv: 1.5 }],
  ['earth', { tex: 'earth', tint: 0x8c8078, uv: 4 }],
  ['grate', { tex: 'grate', tint: 0x9a93a4, uv: 1 }],
  ['glass', { tex: 'verdigris', tint: 0xb4ccd0, uv: 2 }],
  ['web', { tex: 'web', tint: 0xe6e0da }],
  ['drum', { tex: 'bone', tint: 0xd8c4a8, uv: 2 }],
  ['spikes', { tex: 'iron', tint: 0x4c4454, uv: 3 }],
];

function apron(y: Yard) {
  const { m } = y,
    a = plan.apron,
    east = a.x + a.w / 2,
    west = a.x - a.w / 2,
    south = a.z + a.d / 2;
  slab(m, a.x, 0, a.z, a.w, a.d, { h: 6, open: '' });
  hang(m, [[west + 0.6, 0, south - 0.6], [east - 0.6, 0, south - 0.6], [west + 0.6, 0, 26.6]]);
  y.spawns.running = { pos: v3(east - 2.4, 0.1, 34), yaw: facing(east - 2.4, 34, -46, 27) };
  // Heights, half a metre at a time, against the west side.
  for (let i = 0; i < 8; i++) {
    const h = (i + 1) * 0.5,
      z = south - 1.5 - i * 2.9;
    slab(m, west + 1.6, h, z, 3.2, 2.9, { h, blind: true, cell: 3 });
    wallRuler(m, [west + 3.215, 0, z - 0.9], [0, -1], h);
    floorWord(m, `${h}`.replace('0.', '.'), west + 4.1, 0, z, 0.5, -Math.PI / 2);
  }
  // Surfaces, two rows, each let into the floor and named.
  surfaces.forEach(([name, coat], i) => {
    const row = i < 6 ? 0 : 1,
      x = -35 - (i - row * 6) * 2.5,
      z = 47.4 - row * 4;
    m.box(x, -0.2, z, 2.62, 0.215, 2.62, { tint: 0x4a4454, cell: 9, solid: false }, 'b');
    if (name === 'web' || name === 'grate') {
      m.quad([x - 1.2, 0.03, z + 1.2], [x + 1.2, 0.03, z + 1.2], [x + 1.2, 0.03, z - 1.2], [x - 1.2, 0.03, z - 1.2], { ...coat, solid: name, cell: 3 }, name === 'web' ? [[0, 0], [1, 0], [1, 1], [0, 1]] : undefined);
    } else if (name === 'spikes') {
      m.box(x, 0, z, 2.4, 0.04, 2.4, { ...coat, solid: 'spikes', cell: 3 }, 'b');
      for (let k = 0; k < 25; k++) m.lathe(x - 0.96 + (k % 5) * 0.48, 0.02, z - 0.96 + Math.floor(k / 5) * 0.48, [[0, 0.09], [0.34, 0.005]], 4, { tex: 'sm-steel', tint: 0xb9b4c2, uv: 2, solid: false, cell: 9 }, false);
    } else if (name === 'drum') {
      m.lathe(x, 0, z, [[0, 1.12], [0.35, 1.2], [0.7, 1.12]], 12, { tex: 'plank', tint: 0x8a4a44, uv: 2, cell: 3, solid: 'wood' }, false);
      m.poly(Array.from({ length: 12 }, (_, k) => [x + Math.sin((k / 12) * Math.PI * 2) * 1.14, 0.7, z + Math.cos((k / 12) * Math.PI * 2) * 1.14]), { ...coat, solid: 'drum', cell: 3 });
      for (let k = 0; k < 12; k++) m.box(x + Math.sin((k / 12) * Math.PI * 2) * 1.17, 0.18, z + Math.cos((k / 12) * Math.PI * 2) * 1.17, 0.07, 0.5, 0.07, { tex: 'sm-twist', tint: hue.bone, uv: 0.4, solid: false }, 'tb');
    } else m.box(x, 0, z, 2.4, 0.03, 2.4, { ...coat, solid: name, cell: 3 }, 'b');
    floorWord(m, name.toUpperCase(), x, 0.01, z - 1.62, 0.3, Math.PI);
  });
  // What practice leaves behind: arrows for the next in line, scuffs where they set off, ends of thread.
  marked(m, 0, [
    ['arrow', -45.4, 30.4, Math.PI, 1.7], ['rub', -46.2, 27.4, 0, 2.2], ['feet', -46.6, 29, Math.PI, 1.2],
    ['tally', -43.2, 28, Math.PI, 1.3], ['snips', -39.5, 33.4, 0.4], ['tail', -33, 27.6, 1.2, 1.3],
    ['boots', -34.6, 36.4, 2.2, 1.7], ['ring', -48.2, 41.2, 0.7, 1.5], ['cross', -37.8, 40.6, 0.2, 1.1],
    ['drag', -42.6, 37, 1.9, 1.9], ['curl', -50.2, 32.6, 2, 1.2], ['skid', -31.8, 31.6, 1.4, 1.6],
  ]);
  banner(m, 'running', -36, 5.5, 27.2, 7.5, facing(-36, 27, 0, 47), 5.5);
}

/** The dashes: eight gaps, two to nine metres, one line, and the thread that is meant to have made them. */
export function dashes(y: Yard) {
  const { m } = y,
    d = plan.dashes;
  let z = d.from;
  floorWord(m, 'M', d.x - 0.95, 0, z + 0.7, 0.6);
  d.gaps.forEach((gap, i) => {
    // The distance is written where you take off, and again as a ruler down the far face's edge.
    floorWord(m, String(gap), d.x, 0, z + 0.75, 0.95, Math.PI, gap > 7 ? hue.ox : hue.ink);
    const from = z;
    z -= gap;
    slab(m, d.x, 0, z - d.long / 2, d.w, d.long, { h: 2.6 - i * 0.12, cell: 3 });
    // Back of the stitch: the thread dives between dashes.
    const deep = 1.9 + gap * 0.26;
    thread(m, curve([[d.x, -1.5, from + 1.2], [d.x, -deep, from - gap * 0.22], [d.x, -deep - 0.5, (from + z) / 2], [d.x, -deep, z + gap * 0.22], [d.x, -1.5, z - 1.2]], 10), 0.5, { tint: hue.dye, solid: 'cloth', cell: 6 }, 6);
    z -= d.long;
  });
  // Where they end: a plate that leads on to the Ladder.
  slab(m, d.x + 0.8, 0, z - 2.2, 7, 4.4, { h: 4, open: 's' });
  hang(m, [[d.x - 2.2, 0, z - 3.9]]);
}

/** Sixty metres of nothing in the way. Then something in the way. */
function lane(y: Yard) {
  const { m } = y,
    l = plan.lane,
    long = l.from - l.to;
  slab(m, l.x, 0, (l.from + l.to) / 2, l.w, long, { h: 3.2, cell: 5 });
  // The corner that joins lane and apron.
  slab(m, -26.8, 0, 30.5, 7, 9, { h: 3.2 });
  floorRuler(m, [l.x - l.w / 2 + 0.75, 0.016, l.from], [0, -1], long);
  for (let k = 10; k <= 50; k += 10) floorWord(m, String(k), l.x + 0.4, 0, l.from - k, 1.5, Math.PI, 0x6a6076);
  m.quad([l.x - 2.4, 0.014, l.from + 0.2], [l.x + 2.4, 0.014, l.from + 0.2], [l.x + 2.4, 0.014, l.from - 0.05], [l.x - 2.4, 0.014, l.from - 0.05], { tint: hue.ox, solid: false, cell: 9 });
  // Slide tunnel: 0.95 m high, eight metres long, under a block that did not need to be this big.
  const [z0, z1] = [-20, -28],
    mid = (z0 + z1) / 2,
    c: Coat = { tex: 'sm-wall', tint: 0xb3acba, uv: 8, cell: 2.5, foot: 0.45 };
  for (const s of [-1, 1]) m.box(l.x + s * 1.875, 0, mid, 1.25, 0.95, z0 - z1, c, 'b');
  m.box(l.x, 0.95, mid, 5, 4.4, z0 - z1, { ...c, cell: 3, foot: 0.2 });
  for (const s of [-1, 1]) m.box(l.x, 5.35, mid + s * 3.4, 5.4, 0.4, 1.6, { ...c, tint: 0xcfc8d2 });
  wallWord(m, '95 CM', l.x, 1.15, z0 + 0.01, 0.5, 0, hue.ox);
  wallRuler(m, [l.x - 1.22, 0, z0 + 0.02], [1, 0], 0.95);
  m.zone('shelter', l.x, 0, mid, 2.5, 0.95, 7.2);
  hang(m, [[l.x - 2, 5.75, mid - 3.4], [l.x + 2, 5.75, mid + 3.4], [l.x + 2.2, 0, l.to + 0.5]]);
}

/** Five slopes to one shelf, and stairs down the back. */
function slopes(y: Yard) {
  const { m } = y,
    s = plan.slopes,
    top = 3,
    crest = s.crest;
  slab(m, s.x, 0, s.z, s.w, s.d, { h: 4 });
  seam(m, [s.x - 0.5, 0, s.z + s.d / 2 + 3], [s.x - 0.5, 0, s.z + s.d / 2], 3.4);
  const angles = [15, 30, 45, 52, 60];
  angles.forEach((deg, i) => {
    const w = 2.5,
      x = s.x - 5.2 + i * 2.6,
      run = top / Math.tan((deg * Math.PI) / 180),
      z = crest + run;
    const coat: Coat = { tex: 'sm-top', tint: 0xd0cad4, uv: 5, cell: 2 },
      side: Coat = { tex: 'sm-wall', tint: hue.slab, uv: 8, cell: 3 };
    m.quad([x - w / 2, 0, z], [x + w / 2, 0, z], [x + w / 2, top, crest], [x - w / 2, top, crest], coat);
    m.tri([x + w / 2, 0, z], [x + w / 2, 0, crest], [x + w / 2, top, crest], side);
    m.tri([x - w / 2, 0, crest], [x - w / 2, 0, z], [x - w / 2, top, crest], side);
    floorWord(m, `${deg}°`, x, 0, z + 0.55, 0.52);
  });
  slab(m, s.x, top, crest - 1.6, s.w, 3.2, { h: top, open: 's', blind: true });
  // Two flights: easy, and the way builders make them when nobody is paying.
  m.at(s.x + 3.4, 0, crest - 3.2 - 4, 0, () => m.stairs(0, 0, 0, 4, 0.25, 1 / 3, 12, { tex: 'sm-wall', tint: 0xc4bdca, uv: 8, cell: 3 }));
  m.at(s.x - 3.4, 0, crest - 3.2 - 3, 0, () => m.stairs(0, 0, 0, 4, 0.375, 0.375, 8, { tex: 'sm-wall', tint: 0xb4adba, uv: 8, cell: 3 }));
  wallRuler(m, [s.x + 0.22, 0, crest - 3.215], [-1, 0], top);
}

/** The high road: a lift, a turning arm, a slab on a pendulum, and a shelf you can only leave by jumping. */
function highRoad(y: Yard) {
  const { m, game } = y,
    x = -34.5;
  // Lift: eight metres, counterweight and all.
  slab(m, x, 0, -5.4, 9, 10, { h: 3.4 });
  seam(m, [x, 0, plan.slopes.z - plan.slopes.d / 2 + 0.2], [x, 0, -0.6], 3.4);
  const iron: Coat = { tex: 'iron', tint: 0x8d8696, uv: 3, cell: 5, solid: 'metal' };
  for (const s of [-1, 1]) {
    m.bar([x + s * 2.1, 0, -8], [x + s * 2.1, 13, -8], 0.16, iron, 5);
    wallRuler(m, [x + s * 2.1 + 0.2, 0, -7.82], [1, 0], 10);
  }
  m.box(x, 13, -8, 5.2, 0.5, 0.9, iron);
  m.bar([x - 1.2, 13.2, -7.5], [x - 1.2, 13.2, -8.5], 0.7, { tex: 'verdigris', tint: 0x8aa69c, uv: 2, solid: false }, 10);
  const plate = (w: number, d: number, top = hue.top) => {
    m.box(0, -0.4, 0, w, 0.4, d, { tex: 'rust', tint: 0x9b7a74, uv: 3, solid: 'metal' }, '', { tex: 'sm-top', tint: top, uv: 5, solid: 'stone' });
    for (const s of [-1, 1]) {
      m.quad([-w / 2, 0.012, s * (d / 2) + (s > 0 ? 0 : 0.1)], [w / 2, 0.012, s * (d / 2) + (s > 0 ? 0 : 0.1)], [w / 2, 0.012, s * (d / 2) - (s > 0 ? 0.1 : 0)], [-w / 2, 0.012, s * (d / 2) - (s > 0 ? 0.1 : 0)], { tint: hue.lip, solid: false });
    }
  };
  const lift = m.place(m.part(() => plate(3.2, 3.2), true), x, 0.42, -6),
    rope = m.place(m.part(() => m.bar([0, 0, 0], [0, 13, 0], 0.05, { tex: 'sm-twist', tint: hue.bone, solid: false }, 4)), x, 0.4, -7.7);
  y.every.push(() => {
    // Waits at each end long enough to step on.
    const t = (game.time % 12) / 12,
      k = t < 0.16 ? 0 : t < 0.5 ? (t - 0.16) / 0.34 : t < 0.66 ? 1 : 1 - (t - 0.66) / 0.34;
    const e = k * k * (3 - 2 * k);
    lift.node.position.y = 0.42 + e * 7.58;
    rope.node.position.y = lift.node.position.y;
    rope.node.scale.y = Math.max(0.01, (13 - lift.node.position.y) / 13);
  });
  // Shelf at eight.
  slab(m, x, 8, -12.6, 6, 7, { h: 2.4, cell: 3.5 });
  hang(m, [[x - 2.6, 8, -15.6], [x + 2.6, 8, -15.6], [x + 2.6, 8, -9.6]]);
  floorWord(m, '8', x, 8, -10.4, 0.9);
  // Turning arm.
  const hub = -23.5;
  m.bar([x, -9, hub], [x, 7.3, hub], 0.55, iron, 8, 0.4);
  m.bar([x, 8.3, hub], [x, 40, hub], 0.08, { tint: 0x4d4758, solid: false, cell: 20 }, 3);
  const arm = m.place(
    m.part(() => {
      m.box(0, -0.75, 0, 0.7, 0.35, 11, { tex: 'rust', tint: 0x8f6f6c, uv: 3, solid: 'metal' });
      m.lathe(0, -0.9, 0, [[0, 0.8], [0.7, 0.8], [1.2, 0.3]], 8, { tex: 'brass', tint: 0xb9a27a, uv: 1.5, solid: 'metal' });
      for (const s of [-1, 1]) m.with(new T.Matrix4().makeTranslation(0, 0, s * 5.2), () => plate(2.8, 2.8));
    }, true),
    x,
    8,
    hub,
  );
  // Arm and pendulum keep the same time: whenever a pad is nearest the slab, the slab is on its way through the middle.
  const beat = 0.55;
  y.every.push(() => {
    arm.node.rotation.y = game.time * beat;
  });
  // Pendulum: a slab on four cables, swinging across the way you want to go.
  const pz = -35,
    len = 26;
  const pend = m.place(
    m.part(() => {
      m.with(new T.Matrix4().makeTranslation(0, -len, 0), () => plate(3.6, 3.2));
      for (const a of [-1.6, 1.6]) for (const b of [-1.4, 1.4]) m.bar([a, -len, b], [a * 0.12, 0, b * 0.12], 0.04, { tint: 0x3a3444, solid: false }, 3);
    }, true),
    x,
    8 + len,
    pz,
  );
  m.box(x, 8 + len, pz, 1.2, 0.8, 1.2, iron);
  m.bar([x, 8 + len + 0.8, pz], [x, 95, pz], 0.08, { tint: 0x4d4758, solid: false, cell: 40 }, 3);
  y.every.push(() => {
    pend.node.rotation.z = Math.sin(game.time * beat - 0.42) * 0.15;
  });
  // The shelf it leads to, which is the Ladder's back door.
  slab(m, x, 8, -42.6, 7, 6.4, { h: 2.4, cell: 3.5 });
  hang(m, [[x - 3, 8, -45.2], [x + 3, 8, -45.2]]);
  floorWord(m, '8', x, 8, -40.2, 0.9);
}
