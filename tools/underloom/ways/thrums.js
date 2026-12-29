/**
 * What tools/underloom/drive.js can't think of in the Thrums: rings, folds, things to pull, and a few places where it would sooner climb the bed.
 * `fold` and `rings` are for any region's file: import { fold, rings } from './thrums.js'.
 */
import { ashore, fling, glide, land, leap, pins, ring, smash } from './hands.js';

const DEG = Math.PI / 180;
/** Up between two walls that face each other, `a` and `b` ([x, z] at their feet), to a height, then off towards `out` ([x, z]). */
export const fold = (a, b, top, out) => async (d) => {
  const { p, w } = d;
  let to = b,
    from = a,
    high = 0;
  const aim = (q) => d.lean(w.here.p(q[0], 0, q[1]), 1, false),
    again = async () => {
      d.press('jump', false);
      await d.frame();
      d.press('jump');
    };
  d.press('jump');
  for (let t = 0, n = 0; t < 60 && high < top; t += 1 / 30, n++) {
    high = Math.max(high, d.at.y);
    aim(to);
    if (p.move === 'cling') {
      [to, from] = [from, to];
      aim(to);
      await again();
    } else if (p.grounded && n && !(n % 12)) await again();
    await d.frame();
  }
  aim(out);
  if (p.move === 'cling') await again();
  for (let i = 0; i < 24 && !(i > 6 && p.grounded); i++) {
    aim(out);
    await d.frame();
  }
  d.still();
  return high > top - 0.5 || d.fail(`no higher than ${high.toFixed(1)} in the fold; ${top} is the top of it`);
};
/** From ring to ring by a tap of the line, then down at `out`. Points of the room. */
export const rings = (list, out) => async (d) => {
  const { p, w, g } = d;
  for (const q of list) {
    const at = w.here.p(...q);
    let near = 99;
    for (let i = 0; i < 70; i++) {
      const eye = g.camera.position;
      g.rigging.yaw = Math.atan2(at.x - eye.x, at.z - eye.z);
      g.rigging.pitch = Math.atan2(eye.y - at.y, Math.hypot(at.x - eye.x, at.z - eye.z));
      if (i === 4) d.press('line');
      if (i === 6) d.press('line', false);
      await d.frame();
      near = Math.min(near, p.pos.distanceTo(at));
      if (i > 8 && near < 2.6 && !p.line) break;
    }
    if (near > 3) return d.fail(`ring at ${q} not reached: ${near.toFixed(1)} m, thread ${p.thread}`);
  }
  const to = w.here.p(...out);
  for (let i = 0; i < 60 && !(i > 6 && p.grounded); i++) {
    d.lean(to);
    await d.frame();
  }
  d.still();
};
/** One way with the ladder, another with the line, a third with whatever there is. */
const either = (by) => async (d) => d.go(by[Object.keys(by).find((k) => k === 'else' || d.p.has(k))]);

/** The Ropewalk's rope: height by angle, as in world/regions/thrums/walk.ts. */
const turnY = (a) => (a <= 400 ? ((a - 212) / 188) * 22 : a <= 531 ? 22 + ((a - 400) / 131) * 12 : 34 + ((a - 531) / 179) * 8),
  at = (a, y = Math.max(0, turnY(a)), how) => [Math.cos(a * DEG) * 18.8, y, -Math.sin(a * DEG) * 18.8, how],
  // Start the sprint well back from the first break, so the initial dash ends before take-off.
  up1 = [...[216, 236, 249].map((a) => at(a)), at(270, undefined, 'sprint'), at(295), at(320), at(329, 14.2), at(337, 15.3), ...[347, 370, 392].map((a) => at(a)), [20, 22, -19.7]],
  up2 = [...[402, 425, 453].map((a) => at(a)), at(462, 27.9), ...[472, 500, 528].map((a) => at(a)), [-20.6, 34, -3.7]],
  up3 = [...[534, 580, 626, 642, 670, 705].map((a) => at(a)), [20.6, 42, 3.3]],
  hatch = [[18.4, 0, 12.4], [4, 0, 10.4], [-10, 0, 9], [-16.8, 0, 7.4]];
/** Over the rope that keeps the bobbins out of the hole under the bob. */
const hole = [
  (d) => d.find([d.w.here.p(8.3, 0, 13)], 'the rope round the hole'),
  either({ ladder: [[8.3, 0, 12.6], fold([6.7, 18.4], [9.9, 18.4], 5.6, [8.3, 20])], catch: [[8.3, 0, 11], rings([[8.3, 7.4, 19.8]], [8.3, 0, 21.6])] }),
];
/** From the second storey to the top, and off the top again: it is a long way, and nothing happens to you. */
const higher = either({
    ladder: [[19, 42, -1.4], fold([21.4, -3], [21.4, 0.2], 75.4, [20, -7])],
    catch: [[17.6, 42, 1], rings([[14.6, 50.4, 4], [13.4, 58.8, -4], [14.6, 67, 3], [15.4, 76.8, -7]], [21, 74, -8])],
  }),
  down = [[20.4, 74, -3], [17, 42, -3, 'drop']],
  out = either({ ladder: [fold([6.7, 21.5], [9.9, 21.5], 5.6, [8.3, 12]), [8.3, 0, 12.6]], catch: [[8.3, 0, 21.6], rings([[8.3, 7.4, 19.8]], [8.3, 0, 11])] });
/** At a run off the gate in the fold, for the wall across. */
const offGate = async (d) => {
  const to = d.w.here.p(-11, 0, -15.8);
  await d.until(() => (d.lean(to, 1, false), d.at.x < -7.8), 1.5);
  d.press('jump');
  await d.until(() => (d.lean(to, 1, false), d.at.x < -8.6), 0.6);
};
/** The Long Drop: from its shelf to the top, and out of the pipe's rope. */
const up = [
    either({
      // There is a gate in it halfway, with something behind.
      ladder: [[-9.6, 22, -13], fold([-11, -16], [-8.2, -16], 34, [-5, -16]), [-5.4, 33, -15.8], offGate, fold([-8.2, -15.8], [-11, -15.8], 47.2, [-5, -14.6])],
      catch: [[-4, 22, -13], rings([[2, 33, -4], [-4, 44, 3], [-1, 55, -6.6]], [-4.4, 46, -12])],
    }),
    [-4.8, 46, -14.4],
  ],
  outOfPipe = either({ catch: [[16, 0, 6.3], rings([[13.8, 7.6, 6.3]], [7, 0, 6.3])], ladder: [fold([15.6, 4.6], [15.6, 8], 5.6, [8, 6.3])] });

/** Up the long boards round the drop to the shelf in it: the last but one is a leap. */
const shelf = async (d) => {
  if (d.at.y < 19 && !((await d.find([d.w.here.p(-15.2, 17.6, -8.4)], 'the boards under the shelf')) && (await d.go([leap(-15.2, 19.8, -11.6, 2.2)])))) return false;
  return d.find([d.w.here.p(-5.4, 22, -13)], 'the shelf');
};
/** The garden's cups: up on to the rim of the next, and on from there. */
const hop = (i) => async (d) => {
  const { cup } = await import('/src/prototypes/underloom/world/regions/thrums/pot.ts'),
    [x, y, z, w] = cup(i),
    { p } = d,
    to = d.w.here.p(x, y + w * 0.72, z);
  let high = -99;
  d.press('jump', false);
  await d.frame();
  // To the near rim first: a jump from the middle comes up short.
  let off = 0;
  await d.until(() => (d.lean(to, 1, false), (off = p.grounded ? 0 : off + 1) > 12 || (p.grounded && Math.hypot(to.x - p.pos.x, to.z - p.pos.z) < 4.3)), 1);
  d.press('jump');
  for (let t = 0; t < 2.2; t += 1 / 30) {
    d.lean(to, 1, false);
    if (p.move === 'ledge') d.press('jump', d.time % 0.2 < 0.1);
    else if (t > 0.2 && p.vel.y < 0) d.press('jump', false);
    await d.frame();
    high = Math.max(high, d.at.y);
    if (p.grounded && t > 0.2 && p.pos.y > to.y - (i === 10 ? 3 : 1)) return d.log.push(`  on cup ${i} after ${t.toFixed(1)} s, at ${d.at.toArray().map((n) => n.toFixed(1))}`), true;
  }
  return d.fail(`no foothold on cup ${i}, feet no higher than ${high.toFixed(1)}`);
};
/** Down through the dish in the net. */
const net = [(d) => d.find([d.w.here.p(12.4, 0, 0)], 'the coils by the bucket'), [8, -1.7, 0], smash(5, -1.4, 0, true)];
/** Round the lake by the shelves: a jump missed ends in the water, where the driver doesn't know the ground. */
const quay = [[14, 12, 11], [17, 14, 4.6], [17, 16, -2.4], [17, 18, -9.6], [11, 20, -13], [4.4, 22, -13], [-2.4, 24, -13], [-10.6, 25.4, -13], [-13, 25.4, -12.4], [-17, 26, -10.6], [-17, 26, -5], [-17, 26, 0.3]];

export default {
  'thrums.combings': {
    // Up the broken teeth and the blankets, by the rope to the back of the comb, and along that. By itself it would climb the folds of the blankets.
    'th-1>th-2': [
      [-9.2, 0, 1.5], [-10.4, 0, -2.4], [-12.2, 1.1, -5], [-10.5, 2.3, -5], [-8.6, 3.6, -5], [-4.9, 4.9, -5], [0.2, 4.9, -3], [3.6, 4.9, -3.4], [5.5, 6.35, -3.4], [9.2, 7.6, -1.8],
      [10, 12.6, -1.4, 'climb'], [10.75, 11.85, 0.7], [12.1, 13.2, 3.4], [12.1, 13.2, 16.6],
    ],
  },
  'thrums.stair': {
    // Along the glass, round the back of the hall, over the board where a tread is gone, behind the folds, up the bare flight and across the window again.
    'th-2>th-3': [
      [-5, 0, -5], [6.4, 0, 6.6], [10, 0, 6.2], [10.2, 5.1, -2.3], [7.3, 8.5, -7.5], [4.7, 8.5, -8.9], [1.4, 10.2, -8.4], [-1.2, 11.9, -8.2], [-5.4, 15.3, -6], [-8, 17, -4.7],
      [-11.4, 17, -2.4], [-11.2, 17, 2.4], [-7.5, 18.7, 6.2], [-3.1, 22.1, 9.6], [4.2, 25.5, 10.2], [8.2, 25.5, 9.9], [10.2, 30.6, 1], [9.6, 34, -6],
    ],
  },
  'thrums.knot': {
    // Up one cord the Snarl has let go of, and over to the other. Until then they are part of the Snarl.
    'th-3>th-4': [
      (d) => {
        if (!d.p.has('#snarl')) return d.fail('the cords come down when the Snarl is caught: add &events=arrived,snarl');
      },
      [-9, 0, 13], [-8.6, 9, 16.8, 'climb'], [-9.6, 6.4, 19.6], [-15.3, 19.4, 17.2, 'climb'], [-19, 18, 17.3],
    ],
  },
  'thrums.ropewalk': {
    'th-hatch>th-6': [...hatch, ...up1],
    'th-8>th-9': [...up1, ...up2],
    'th-hatch>th-9': [...hatch, ...up1, ...up2],
    'th-9>th-7': up3,
    'th-hatch>th-7': [...hatch, ...up1, ...up2, ...up3],
    // Two storeys up.
    ...Object.fromEntries(
      [['th-7', []], ['th-9', up3], ['th-6', [...up2, ...up3]], ['th-8', [...up1, ...up2, ...up3]], ['th-hatch', [...hatch, ...up1, ...up2, ...up3]], ['th-16', [...up1, ...up2, ...up3]]].map(([from, way]) => [
        `${from}>th-10`,
        [
          ...way,
          higher,
          [20.6, 74, -7.7],
        ],
      ]),
    ),
    '>th-11': hole,
    // Through the dish in the net. The bob hangs over the middle: round it, not under.
    '>th-net': net,
    'th-10>th-net': [...down, ...net],
    // On to the bob, off the rope road where that passes over it.
    '>th-patch-bob': [
      (d) => (d.at.y > 60 ? d.go(down) : d.at.y > 40 ? d.go([[17, 42, 3.3, 'drop']]) : true),
      (d) => (d.at.y > 33 && d.at.x < -19 ? true : d.walk('th-9', 'walk')),
      at(545), at(553), ring(-4.2, 31, 4.4), land(-2, 25.6, 5, 2.4), [0, 25.6, 6.4],
    ],
    // Back out from behind the bobbins.
    ...Object.fromEntries(['th-hatch', 'th-8', 'th-16'].map((id) => [`th-11>${id}`, [out, (d) => d.walk(id, 'walk')]])),
    'th-11>th-6': [out, ...hatch.slice(1), ...up1],
    'th-11>th-9': [out, ...hatch.slice(1), ...up1, ...up2],
    'th-11>th-7': [out, ...hatch.slice(1), ...up1, ...up2, ...up3],
    'th-11>th-10': [out, ...hatch.slice(1), ...up1, ...up2, ...up3, higher, [20.6, 74, -7.7]],
    'th-10>th-11': [...down, ...hole],
    ...Object.fromEntries(['th-hatch', 'th-6', 'th-7', 'th-8', 'th-9', 'th-16'].map((id) => [`th-10>${id}`, [...down, (d) => d.walk(id, 'walk')]])),
  },
  'thrums.weights': {
    '>th-14': [
      (d) => d.find([d.w.here.p(12.4, 10, 0.5)], 'the gallery'),
      either({
        ladder: [[13, 10, 0.5], [13, 10, -12], [8, 7.4, -15.6], [3, 7.4, -14.6], [-0.9, 7.4, -14.6], fold([-2.4, -16.4], [0.6, -16.4], 13.2, [-6, -16])],
        catch: [[2, 10, 0.5], rings([[-3.4, 17, -13.6]], [-5.9, 12, -16])],
        else: [(d) => d.find([d.w.here.p(-0.9, 7.4, -14.6)], 'the shelf under the cork'), [-0.9, 7.4, -16.6], pins([-0.9, 7.4, -17.6], 13), [-3, 13, -17]],
      }),
      [-5.9, 12, -16],
    ],
  },
  'thrums.gallery': {
    'th-10>cr-thrums': [
      either({
        ladder: [[14, 0, -8], fold([21.4, -9.6], [21.4, -6.5], 19.3, [20, -13])],
        catch: [[-14, 0, 6], (d) => d.find([d.w.here.p(-14.9, 2.2, 14.7)], 'the first balcony'), [-7, 4.4, 15], [-0.4, 6.6, 15], [7, 8.8, 14], rings([[5, 17.8, 4], [12.6, 23, -7.4]], [15, 18, -13])],
      }),
      [14.3, 18, -13],
    ],
    '>th-pin-gallery': [(d) => d.at.y > 14 ? d.find([d.w.here.p(21, 15, 5)], 'the hoard') : d.go([[-14, 0, 6], (d) => d.find([d.w.here.p(-14.9, 2.2, 14.7)], 'the first balcony'), [-7, 4.4, 15], [-0.4, 6.6, 15], [7, 8.8, 14], ring(5, 17.8, 4), ring(18, 24, 5), land(21, 15, 5, 2.4)])],
  },
  'thrums.longdrop': {
    'th-17>th-11': up,
    '>th-18': [
      (d) => d.find([d.w.here.p(7, 0, 6.3)], 'the rope round the pipe'),
      either({ catch: [[7, 0, 6.3], rings([[13.8, 7.6, 6.3]], [16, 0, 6.3])], ladder: [[9, 0, 6.3], fold([12.6, 4.7], [12.6, 7.9], 5.6, [16, 6.3])] }),
      [16, 0, 6.3, 'drop'],
    ],
    // Down past the niche under one's hat, and in.
    '>th-notion-button': [
      (d) => (d.p.has('bell') && d.at.y < 40 ? d.walk('th-11', d.at.y > 10 ? 'th-17' : 'th-18') : true),
      (d) => (d.p.has('bell') ? d.go([[-4.6, 46, -13.4], glide([-4.6, 46, -7], -3.8, 33, -15.6)]) : d.go([(d) => d.find([d.w.here.p(-9.6, 22, -13)], 'the foot of the fold'), fold([-11, -16], [-8.2, -16], 34, [-5, -16])])),
      [-3.8, 33, -15.6],
    ],
    // Out of the pipe again.
    'th-18>th-17': [outOfPipe, shelf],
    'th-18>th-11': [outOfPipe, shelf, ...up],
  },
  'thrums.westfray': {
    // Up the last hem before the end, off it, and thrown at the hammock on the way down.
    '>th-patch-rag': [(d) => d.find([d.w.here.p(-16.2, 0.1, -3.3)], 'the foot of the hem'), [-17.45, 31.5, -3.1, 'climb'], fling([-17, 13.8, 12], 5), land(-17, 13.8, 12, 1.8)],
  },
  'thrums.heap': {
    // From where one woke, straight up.
    '>th-spool-garden': [[-3.6, 3.3, 2.8], ring(-5.7, 12.4, 3.8)],
  },
  'thrums.garden': {
    // From cup to cup, each before it tips.
    '>th-page-garden': [[3.2, 0, 9.6], ring(3.2, 7.4, 5.8), land(3.2, 3.4, 5.8, 2.4), ...Array.from({ length: 10 }, (_, i) => hop(i + 1))],
  },
  'thrums.warrens': {
    // On your belly.
    '>th-pocket-warren': [(d) => d.find([d.w.here.p(5.9, 0.5, -14.8)], 'the back of the den'), [13.6, 0.4, -14, 'slide']],
    // After the pocket, slide back out before looking for the path over the den.
    'th-6>th-12': [
      (d) => d.at.x > 9 && d.at.y < 1 && d.at.z < -11 ? d.to(5.8, 0, -14, 'slide') : true,
      (d) => d.walk('th-12', 'walk'),
    ],
  },
  'thrums.landing': {
    // Out of the water, wherever the net let one down.
    ...Object.fromEntries(['th-17', 'tr-door', 'th-20'].map((id) => [`th-net>${id}`, [[13.4, 11.3, 5.6, 'swim'], ashore(14, 12, 9), [14, 12, 11], ...(id === 'th-20' ? quay : []), id]])),
    // Over the lake: a jump it misses ends in the water, where it doesn't know the ground.
    // Take the lead off after diving for the lint, and come up clear of the first shelf.
    '>th-20': [
      async (d) => {
        if (d.p.deep) {
          if (!(await d.to(14, 0, 4))) return false;
          await d.tap('crouch');
          if (!(await d.until(() => d.at.y > 10.5, 6, 'the surface'))) return false;
          return d.to(14, 12, 8.2, 'swim');
        }
        if (d.at.z < 7) return d.to(-14, 12, 10);
      },
      ...quay,
    ],
  },
};
