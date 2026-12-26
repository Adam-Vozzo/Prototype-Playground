/**
 * Under the shuttle's flank: decks slung on her mooring ropes over nothing, and the first look straight down. In at the hatch, 22 m up.
 * Two ways to the bottom: the stair, or the big rope down to the east rail and a jump into the net.
 */
import type { Shape } from '../../types';
import { cable, hanger, joistFloor, lashing, net } from '../../kits/bearers';
import { beam, clutter, deco, lamp, railing, ring, sag, strands, tube, type P } from './kit';
import { boards, green, iron, portal, steps, timber, washing, skirt } from './bits';

/** Where the big rope lies over the rail. The lint is in its eye. */
export const eye: P = [14, 13.5, -13];
const hawser = { tex: 'twist', tint: 0xb09a74, solid: 'cloth', cell: 4 } as const;

export const undercroft: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const d = r.doors;

  // Her flank: strakes and ribs, going away under her where one can't follow. It ends at her own rail: over that is the town, and the sky.
  for (let i = 0; i < 3; i++) {
    const y = 18.2 + i * 2;
    for (const [z0, z1] of i > 1 ? [[-24, -1.2], [1.8, 24]] : [[-24, 24]])
      beam(m, [-23.72 + (i ? 0 : -0.1), y + (i > 1 ? 0.46 : 0.98), z0], [-23.72 + (i ? 0 : -0.1), y + (i > 1 ? 0.46 : 0.98), z1], 0.4 + (i % 2) * 0.06, i > 1 ? 0.94 : 1.94, { ...boards, tint: [0x8a7054, 0x947a5c, 0x7e684e][i % 3], uv: 4 });
  }
  for (const z of [-21, -13, -6.4, 7.6, 14.6, 21]) {
    beam(m, [-23.1, 23.4, z], [-23.1, 19, z], 0.5, 0.7, timber);
    beam(m, [-23.1, 19.2, z], [-24, 16.4, z], 0.5, 0.6, timber);
  }
  portal(m, d['se-hatch'], timber, { side: 0.35, over: 0.6 });

  // The landing. It stops where the look down starts.
  joistFloor(m, -18.8, 22, 0.4, 9.2, 13.2, { top: boards });
  skirt(m, -18.8, 22, 0.4, 9.2, 13.2, { skip: 'wn' });
  railing(m, [[-23.2, 22, -6], [-20.6, 22, -6]], { style: 'wood', tint: 0x8a7458 });
  railing(m, [[-14.4, 22, 6.8], [-14.4, 22, 3]], { style: 'wood', tint: 0x8a7458 });
  railing(m, [[-19, 22, 6.8], [-14.4, 22, 6.8]], { style: 'wood', tint: 0x8a7458 });
  for (const z of [6, 0.4, -5.2]) beam(m, [-23.4, 18.4, z], [-15.4, 21.4, z], 0.3, 0.36, { ...timber, cell: 5 });
  // The winch, painted in the town's green as far as the paint went, and its cable all the way down to the bucket.
  for (const s of [-1, 1]) m.at(-15.6, 22, 0.2 + s * 1.05, 0, () => {
    beam(m, [-0.9, 0, 0], [0, 2.3, 0], 0.2, 0.2, { ...timber, tint: green });
    beam(m, [0.9, 0, 0], [0, 2.3, 0], 0.2, 0.2, { ...timber, tint: green });
  });
  m.at(-15.6, 23.9, 0.2, 0, () => {
    m.bar([0, 0, -1.4], [0, 0, 1.4], 0.08, iron, 6);
    m.bar([0, 0, -0.8], [0, 0, 0.8], 0.42, { ...hawser, solid: 'wood' }, 9);
  });
  m.bar([-15.2, 23.9, -0.5], [-13.9, 23.6, -0.5], 0.03, deco(iron), 4);
  m.bar([-13.9, 23.6, -0.5], [-22.9, 4.1, -1], 0.03, deco(iron), 4);

  // The stair, switching back twice, hung off the ribs and the toll beam.
  steps(m, -20.6, 14, 18, 0, 2.4, 8, 11);
  joistFloor(m, -18.8, 14, 19.4, 9, 2.8, { top: boards });
  skirt(m, -18.8, 14, 19.4, 9, 2.8, { skip: 'w' });
  steps(m, -3.2, 6, 19.4, Math.PI / 2, 2.4, 8, 11);
  joistFloor(m, -1.12, 5.95, 17.5, 4, 6.6, { top: boards });
  skirt(m, -1.12, 5.95, 17.5, 4, 6.6);
  railing(m, [[0.7, 6, 14.4], [0.7, 6, 20.6]], { style: 'wood', tint: 0x8a7458 });
  steps(m, -11.4, 0, 15.4, -Math.PI / 2, 2.4, 6, 8.3);
  for (const x of [-22.4, -15]) hanger(m, [x, 16.2, 20.95], [x, 13.7, 20.4]);
  for (const x of [-2.6, 0.4]) hanger(m, [x, 8.2, 21.2], [x, 5.7, 20.4]);
  for (const x of [-3, 0.6]) cable(m, [x, 16, 21], [x, 5.8, 14.4], { r: 0.07, sag: 0 });

  // The west quay, let down like a drawbridge on stays from her ribs; the east one hangs under the rail.
  joistFloor(m, -15, 0, 5.5, 18, 37, { top: boards });
  for (const z of [-12.6, -6, 9.4]) for (const x of [-6.4]) cable(m, [-22.8, 19.2, z], [x, 0, z], { r: 0.13, sag: 0 });
  for (const x of [-21, -14.5, -6.6]) hanger(m, [x, 8, 22.4], [x, 0, 23.4]);
  for (const z of [-12.6, 5]) hanger(m, [-23.4, 16.6, z], [-23.4, 0, z]);
  joistFloor(m, 15.5, 0, -2, 17, 44, { top: { ...boards, tint: 0x98866a } });
  // The rail bears on four transverse timbers. Each pair of rods picks up one floor beam.
  const oak = { ...timber, solid: false as const }, shoe = { ...iron, solid: false as const };
  // The stair hangers pick up two spars at the stern. Stays run back to the last rib.
  for (const [y, z, end] of [[16.2, 20.95, -14.7], [8.2, 21.2, 0.66]]) {
    beam(m, [-23.43, y, z], [end, y, z], 0.54, 0.62, oak);
    beam(m, [-23.24, 19.66, 21], [end - 0.34, y, z], 0.37, 0.41, oak);
  }
  for (const x of [-21, -14.5, -6.6]) beam(m, [x, 8.12, 21.2], [x, 8, 22.58], 0.4, 0.42, oak);
  for (const z of [-12.6, 5]) {
    m.box(-23.41, 0, z, 0.58, 19.3, 0.66, oak, 'b');
    beam(m, [-23.4, 4.35, z], [-21.6, 0, z], 0.37, 0.46, oak);
  }
  for (const z of [-20, -9, 4, 15]) {
    m.box(14, 3.56, z, 9.4, 0.46, 0.62, oak);
    m.box(15.5, -0.634, z, 17.34, 0.5, 0.64, oak);
    for (const x of [10.6, 17.4]) {
      hanger(m, [x, 4, z], [x, 0, z], { r: 0.105, clamp: 0.61 });
      for (const y of [-0.03, 3.28]) m.box(x, y, z, 0.68, 0.34, 0.59, shoe, 'b');
      for (const sign of [-1, 1]) beam(m, [x, 2.58, z], [x + sign * 1.14, 3.68, z], 0.28, 0.32, oak);
    }
  }
  // Tarred gunwales and heavy rope fenders. Leave the bridge, the broken bridge and every door open.
  for (const [x, a, b] of [[7, -24, 20], [-6, -13, 24]]) {
    m.box(x, -0.62, (a + b) / 2, 0.35, 0.57, b - a, oak);
    for (const z of [a + 0.7, -3, 1, 8.2, 11, b - 0.7]) {
      m.box(x, -0.634, z, 0.45, 1.28, 0.51, oak);
      m.box(x, 0.37, z, 0.51, 0.14, 0.56, shoe);
      tube(m, ring(x, 0.09, z, 0.4, { n: 20, turns: 2, rise: 0.22 }), 0.085, { ...hawser, solid: false }, { n: 5 });
    }
    for (const [lo, hi] of [[a + 0.7, -3], [1, 8.2], [11, b - 0.7]]) {
      tube(m, sag([x, 0.41, lo], [x, 0.41, hi], 0.24, 10), 0.083, { ...hawser, solid: false }, { n: 5 });
    }
  }
  for (const [x, z, w] of [[15.5, 19.94, 17], [-15, -12.94, 18]]) {
    m.box(x, -0.65, z, w, 0.73, 0.46, oak);
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * (w / 2 - 1);
      m.box(xx, -0.59, z, 0.54, 1.41, 0.52, oak);
      m.box(xx, 0.52, z, 0.63, 0.2, 0.61, shoe);
      if (i < 1) tube(m, sag([xx, 0.59, z], [xx + w / 2 - 1, 0.59, z], 0.32, 8), 0.115, { ...hawser, solid: false }, { n: 6 });
    }
  }
  // The west hatch is the end of a covered passage.
  for (const s of [-1, 1]) {
    m.box(-23.74, 0, -1 + s * 4.65, 0.44, 3.65, 5.3, { ...boards, solid: false }, 'b');
    m.box(-23.43, 0, -1 + s * 7.15, 0.7, 4.02, 0.57, oak, 'b');
  }
  m.box(-23.62, 3.59, -1, 1.03, 0.53, 15.3, oak);
  lamp(m, r, -23.41, 2.67, -2.75, { kind: 'wall', yaw: Math.PI / 2, reach: 9, power: 1.2 });
  // The spare hawsers are laid flat between the pairs of rods.
  for (const [x, z] of [[16.2, 15], [18.7, -9], [9.4, -20], [-8, -11.8]]) {
    tube(m, ring(x, 0.11, z, 0.92, { n: 40, turns: 3, rise: 0.56 }), 0.115, { ...hawser, solid: false }, { n: 6 });
  }
  portal(m, d['th-hatch'], timber, { side: 0.8, over: 0.8 });
  portal(m, d['cr-waiter'], timber, { side: 0.8, over: 0.8 });
  portal(m, d['dr-wool'], timber, { side: 0.8, over: 0.8 });
  portal(m, d['tr-climb'], iron, { side: 0.8, over: 0.6 });

  // Across: one good bridge, slack in the middle, and one that has gone for the middle.
  const slack = sag([-6.1, 0.05, -1], [7.1, 0.05, -1], 0.38, 11);
  for (let i = 1; i < slack.length; i++) {
    const [a, b] = [slack[i - 1], slack[i]];
    beam(m, [a[0] + 0.04, a[1] - 0.05, a[2]], [b[0] - 0.04, b[1] - 0.05, b[2]], 2.2, 0.1, { ...boards, tint: i % 3 ? boards.tint : 0x8e7a5e, cell: 9 });
  }
  for (const s of [-1.1, 1.1]) {
    for (const x of [-6.1, 7.1]) {
      m.box(x, -0.37, -1 + s, 0.3, 1.54, 0.3, oak);
      m.box(x, 0.88, -1 + s, 0.38, 0.2, 0.38, shoe);
    }
    tube(m, slack.map(([x, y, z]): P => [x, y - 0.12, z + s]), 0.09, deco({ ...hawser, solid: false }), { n: 5, caps: false });
    tube(m, slack.map(([x, y, z]): P => [x, y + 0.95 - (Math.abs(x) < 4 ? 0.12 : 0), z + s]), 0.05, deco({ ...hawser, solid: false }), { n: 4, caps: false });
    for (let i = 1; i < slack.length - 1; i += 2) m.bar([slack[i][0], slack[i][1], slack[i][2] + s], [slack[i][0], slack[i][1] + 0.85, slack[i][2] + s], 0.03, deco({ ...hawser, solid: false }), 3);
    m.clip(0.5, -0.5, -1 + s, 13, 1.4, 0.06, 'cloth');
  }
  for (const [x, w] of [[-4.8, 2.6], [5.8, 2.6]]) beam(m, [x - w / 2, x < 0 ? -0.05 : 0.02, 9.6], [x + w / 2, x < 0 ? 0.02 : -0.05, 9.6], 1.6, 0.1, boards);
  for (const s of [-0.7, 0.7]) tube(m, sag([-6.1, -0.05, 9.6 + s], [7.1, -0.05, 9.6 + s], 0.5, 8), 0.08, deco({ ...hawser, solid: false }), { n: 5, hold: 'cable' });

  // Mooring ropes as thick as houses. The first is a way down: off the landing, over the rail, and there it ends in an eye.
  tube(m, sag([-23.4, 21.2, -8.8], [eye[0] + 1, eye[1] - 0.2, eye[2]], 1.1, 14), 1.25, hawser, { n: 10 });
  tube(m, ring(eye[0] + 3.4, eye[1] - 0.6, eye[2], 1.9, { n: 14 }), 0.62, hawser, { n: 8, caps: false });
  lashing(m, [14, 8, -13], 9.4, 0.5, [0, 0, 1], { turns: 3 });
  for (const s of [-1, 1]) m.box(-22.9, 20.2, -8.8 + s * 1.7, 1, 2.4, 0.5, iron);
  tube(m, sag([-23.4, 21.6, 17], [9, 19.4, 21], 1.6, 14), 1.5, hawser, { n: 10 });
  tube(m, sag([-23.4, 21.6, -19.6], [9.6, 9.5, -21.6], 1.6, 14), 0.9, hawser, { n: 9 });
  lashing(m, [14, 8, -21.6], 9.2, 0.4, [0, 0, 1], { turns: 3 });
  joistFloor(m, -16.8, 21.98, -7.2, 2.2, 1.96, { top: boards, lip: false });
  // What catches people. It has a good record.
  net(m, 5, 4.6, -13, 8.6, 9, { sag: 0.9, to: [[10, 9, -17], [10, 9, -9], [-6.4, 10, -9], [-6.4, 10, -17]] });

  // What the neighbours have left here: Wray's lint, dried footprints, bobbins, a lamp of the treaders'.
  strands(m, [23.3, 3.6, 1.2], [23.3, 3.6, -3.2], 2.6, { tex: 'cloth', tint: 0xe8e0cc, sway: true });
  clutter(m, 21.4, 0, 3.6, 0.3, ['sack', 'sack', 'basket'], {});
  clutter(m, -8.4, 0, 21.6, 2.8, ['basket', 'sack', 'jar'], {});
  clutter(m, -20, 0, 3.4, 1.4, ['crate', 'bucket', 'jar'], {});
  washing(m, [-14.6, 24.3, 6.6], [-23, 23.2, 14.2], [0xd8caa8, 0x9a5a44, 0xc9b387, 0x7f8f82, 0xd8caa8]);
  lamp(m, r, -20.8, 22, -5.4, { kind: 'post', h: 2.8, yaw: 0.6, reach: 13, power: 2 });
  lamp(m, r, -14.6, 22, 6.6, { kind: 'post', h: 2.6, yaw: Math.PI, reach: 10, power: 1.4 });
  lamp(m, r, -22, 0, 3, { kind: 'post', h: 3, yaw: 1.6, reach: 12, power: 1.8 });
  lamp(m, r, -7, 0, 12.6, { kind: 'post', h: 3, yaw: -1.6, reach: 12, power: 1.6 });
  lamp(m, r, 9.4, 4, 2.4, { drop: 1, reach: 11, power: 1.6 });
  lamp(m, r, 17.6, 4, -18.4, { drop: 1, reach: 11, power: 1.5, color: 0xffb878 });

  r.mark('se-lint-moor', eye[0] + 3.4, eye[1] + 0.3, eye[2]);
  r.mark('down', -14.6, 22, -2.4, Math.PI / 2);
  r.mark('spawn.quay', -14, 0.1, 2, Math.PI / 2);
};
