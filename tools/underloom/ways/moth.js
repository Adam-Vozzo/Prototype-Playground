/** What tools/underloom/drive.js can't think of in Mothwood: going up between two sheets, and the way down through the shaft for whoever hasn't learnt to. */
import { fold } from './thrums.js';
import { leap, smash } from './hands.js';

/** Down the Gully from the south door to where the bones are. */
const down = [[0.3, 20, 26.6], [6.6, 18, 19], [2.4, 16, 10], [-4.6, 14.4, 2]],
  on = [[2.6, 11.4, -5], [8.6, 8, -11.4], [1, 4.6, -16.4], [-7.6, 1.8, -20.4], [-7, 0.2, -26.4]],
  // Over the lip of the pocket to the other door.
  lip = [[-3.5, 14.1, -1.6], [-2.9, 14, -5], [-2.9, 14, -8.8], [-4.8, 14, -11.8], [-8.8, 14, -12.2], [-12, 14, -9.6]],
  // One sheet across the end: up beside it with the ladder, or on the breath with a bell.
  over = [[0.6, 0, -25], [3.9, 0, -29.2], fold([2.85, -29.4], [4.95, -29.4], 9.4, [5.4, -29.4]), [7.2, 0, -27, 'drop'], 'mo-16'],
  back = [[12, 0, -25], [7.2, 0, -29.2], fold([8.45, -29.4], [5.85, -29.4], 9.4, [5.4, -29.4]), [1, 0, -26, 'drop'], ...[...on].reverse()];
/** A chain of swaps: [what you give, to whom, which way their table looks]. The first is picked up where it grows, the rest are what the one before gave. */
const swaps = (list) => async (d) => {
  const { g, p } = d;
  for (const [ware, name, yaw] of list) {
    const who = g.things.all.find((e) => e.name === name && !e.gone),
      has = () => g.things.all.filter((e) => e.kind === ware && !e.gone && (e.carriedBy ? e.carriedBy === p : d.w.here.box.containsPoint(e.pos))).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0];
    if (!who) return d.fail(`${name} isn't there`);
    if (!(await d.until(has, 4, `a ${ware}`))) return false;
    const it = has();
    if (p.carrying !== it) {
      if (!(await d.find([it.pos.clone()], ware))) return false;
      d.aim(it.pos);
      await d.wait(0.2);
      await d.tap('use');
      if (!(await d.until(() => p.carrying === it, 2, `${ware} in hand`))) return false;
    }
    const front = who.pos.clone();
    front.x += Math.sin(yaw) * 1.4;
    front.z += Math.cos(yaw) * 1.4;
    if (!(await d.find([front], name))) return false;
    d.still();
    if (!(await d.until(() => who.interact?.ready?.(g) !== false && who.interact?.label.startsWith('Swap'), 14, `${name} to offer (${who.interact?.label})`))) return false;
    who.interact.use(g);
    await d.wait(2.4);
  }
};
/** The four chimneys of the Silk Shaft. Each ends on top of a pillar, and a ledge goes round the corner to the next. */
const up = [
  [10, 16, 9.8],
  [9.9, 16, 5.8],
  fold([8.95, 5.8], [11.15, 5.8], 28, [6.2, 5.8]),
  [6.2, 28, 5.4],
  [9.9, 28, 1.4],
  [9.9, 28, -9.9],
  [5.8, 28, -9.9],
  fold([5.8, -8.95], [5.8, -11.15], 44, [5.8, -6.2]),
  [5.4, 44, -6.2],
  [1.4, 44, -9.9],
  [-9.9, 44, -9.9],
  [-9.9, 44, -5.8],
  fold([-8.95, -5.8], [-11.15, -5.8], 62, [-6.2, -5.8]),
  [-6.2, 62, -5.4],
  [-9.9, 62, -1.4],
  [-9.9, 62, 9.9],
  [-5.8, 62, 9.9],
  fold([-5.8, 8.95], [-5.8, 11.15], 78, [-5.8, 6.2]),
  [-5.4, 78, 6.2],
];
const eave = [[-6.6, 78, 5], [-4.6, 79.8, 6.6], [-4.6, 82, 9.8], [-1.7, 82, 10], 'mo-8'],
  // Off the balcony, into the web, and up the thread to the door.
  fall = [[0, 8.6, 0, 'drop'], [1.4, 8.7, 5.4], [1.4, 16.4, 6.8, 'climb'], [1, 16, 9.6], 'mo-6'];

const DT = 1 / 30;
/** On the Bias: off the edge, fall that many metres, and turn all of it towards the far side. The hat, for whoever has one, makes up what is missing. */
const bias = (from, off, fall) => async (d) => {
  if (!(await d.to(...from))) return false;
  const { g, w, p } = d,
    goal = w.here.p(...off),
    y0 = p.pos.y,
    was = d.tilt;
  let turned = 0,
    low = y0,
    high = -99;
  for (let t = 0; t < 14 && !(p.grounded && y0 - low > 1) && !(p.pos.y > low + 25); t += DT) {
    const left = d.lean(goal, turned ? 1 : 0.45, !!turned);
    g.rigging.pitch = 0.24;
    low = Math.min(low, p.pos.y);
    if (!turned && y0 - p.pos.y > fall) turned = t;
    if (turned) high = Math.max(high, p.pos.y);
    // Pressed once for the turn; then held, coming down, if there is some way still to go.
    d.press('jump', turned ? t - turned < 0.1 || (p.vel.y < 0 && left > 1.5) : false);
    await d.frame();
  }
  d.press('jump', false);
  d.still();
  d.tilt = was;
  d.log.push(`    bias: fell ${(y0 - low).toFixed(1)}, came up to ${(high - y0).toFixed(1)}`);
// A button gives, and throws one up again: over it is on it.
  return Math.hypot(p.pos.x - goal.x, p.pos.z - goal.z) < 1.6 && p.pos.y > goal.y - 1 || d.fail(`fell short of ${off}, at ${d.at.toArray().map((v) => v.toFixed(1))}`);
};

/** Off the edge towards a hole in a floor, down past it, and on the bias straight up through it. */
export const upThrough = (hole, fall) => async (d) => {
  const { g, w, p } = d,
    goal = w.here.p(...hole),
    y0 = p.pos.y;
  let turned = 0;
  for (let t = 0; t < 9 && !(turned && p.grounded); t += DT) {
    const over = p.pos.y > goal.y + 0.3;
    if (!turned) d.lean(goal, Math.min(1, Math.hypot(goal.x - p.pos.x, goal.z - p.pos.z)), false);
    else if (over) d.lean(goal.clone().add({ x: 3, y: 0, z: 0 }), 1, false);
    else d.still();
    if (!turned && y0 - p.pos.y > fall && !p.grounded) {
      d.still();
      await d.frame();
      turned = t;
    }
    d.press('jump', !!turned && t - turned < 0.1);
    await d.frame();
  }
  d.press('jump', false);
  d.still();
  return p.pos.y > goal.y - 0.5 || d.fail(`not up through the hole at ${hole}, at ${d.at.toArray().map((v) => v.toFixed(1))}`);
};

const lap = [[15.6, 23.6, 9.7], [11, 22.2, 12], [4, 20, 12.8], [-5, 17.6, 11.8], [-11.6, 15, 6.4], [-9, 12.6, 0]];
const darn = [
  [-5.4, 12, -4],
  [-5.4, 12, -6.3],
  fold([-6.65, -6.3], [-4.15, -6.3], 18.2, [-5.4, -8.2]),
  [-5.7, 13.7, -13, 'drop'],
  [0.1, 10.3, -13, 'drop'],
  [5.9, 6.9, -13, 'drop'],
  [11.7, 3.4, -11.4, 'drop'],
  [8, 0, -15, 'drop'],
  'mo-6',
];

export default {
  'moth.firstfold': {
    'mo-2>mo-1': [[-31, 20, -15.4], [-25, 20, -15.4], [-14.6, 21, -15.5], [-10, 21.6, -15.4], [-1, 22.8, -15.5], [4, 23.4, -15.4], [13.6, 24.6, -15.4], [24, 26, -15.4], [27, 26, -12.4], 'mo-1'],
    // Off the ledge the thread goes up to, down nearly to the ground, and all of it across to the button on the trunk.
    '>two-lights': [[-10, 21.6, -15.2], bias([-10, 21.6, -14.2], [-13, 11.9, -0.6], 9)],
  },
  'moth.lantern': {
    // Off the loose end of the pocket, clear of the climbing thread.
    'mo-13>mo-2': [[-7.25, 10, -0.45], [-5.35, 0.6, 0.55, 'drop'], [-4.4, 0.3, 2.6], [0, 0, 4.9], [5.6, 0, 5], 'mo-2'],
    // Round the bell and not through it: its glass isn't on the map. Then up the front of the pocket: the ledge catches
    // the hero before the thread's end, so the climb is aimed just under it.
    'mo-2>mo-13': [[5.6, 0, 5], [0, 0.3, 4.9], [-4.4, 0.3, 2.6], [-5.2, 0.2, -1], [-5.2, 0.2, -2.7], [-5.5, 8.6, -2.7, 'climb'], [-7.6, 10, -2.7], 'mo-13'],
  },
  'moth.casemakers': {
    '>ladder': [...lap, [-3, 12, 0.6], [-1.4, 12, -5.2]],
    'ladder>mo-6': darn,
    'mo-5>mo-6': [(d) => d.at.y > 18 ? d.go(lap) : d.find([d.w.here.p(-5.4, 12, -4)], 'the lap'), ...darn],
  },
  'moth.silkshaft': {
    'mo-6>mo-7': [...up, [-1.4, 78, 9.6], [9.9, 78, 9.6], [9.25, 78, 3.3], [10.25, 78, 3.3], 'mo-7'],
    'mo-6>mo-8': [...up, ...eave],
    'mo-7>mo-8': [[9.9, 78, 9.6], [-2, 78, 9.6], ...eave],
    'mo-7>mo-6': [[9.9, 78, 6], ...fall],
    'mo-8>mo-6': [[-1.7, 82, 10], ...fall],
  },
  'moth.hall': {
    // Up between the two folds at the end of the lower gallery, off the top and in by the open casement, on to the plate.
    '>mo-14': [[1.4, 0, 1], [0, 0, 7], [-12, 0, 6], [-13.2, 14.4, 6, 'climb'], [-15.4, 14, 4], [-15.2, 14, -14], [-13.7, 14, -18.6], fold([-14.9, -19], [-12.6, -19], 28.4, [-11.8, -19]), [-11.8, 28.4, -20.8], leap(-11.8, 22.1, -24.7, 3.6), [-9.7, 22, -25.6], 'mo-14'],
    // Out through the plate, with the Weight.
    'mo-14>mo-8': [[-9.7, 22, -26.4], smash(-11.9, 22.1, -24.75), [-9, 0, -20], 'mo-8'],
    'mo-14>mo-9': [[-9.7, 22, -26.4], smash(-11.9, 22.1, -24.75), [-9, 0, -20], 'mo-9'],
  },
  'moth.moonroom': {
    'mo-7>mo-13': [[-9, 0, -5], [0, 0, 1], [9, 0, 9], [16, 0, 11.3], 'mo-13'],
    // Between the two sheets under the button that looks back at you.
    '>mo-notion-eye': [[7.1, 0, -10], [7.1, 0, -13.4], fold([5.9, -13.6], [8.4, -13.6], 8.5, [5.3, -13.6]), [5.3, 8.6, -13.6], [9.5, 9.6, -13.6, 'jump']],
  },
  'moth.farthing': {
    // The news that Farthing is free can arrive while the cup itself is still down.
    '>mo-pocket-cup': [[0, 0, 2.4], async (d) => {
      for (let i = 0; i < 4 && d.things('cup').length; i++) {
        if (!(await d.use('cup'))) return false;
        await d.wait(0.85);
      }
    }, [-0.4, 0.1, -2]],
  },
  'moth.market': { '>mo-pin-market': [[-6.4, 6.2, 9.4], [-11.2, 4, 7], [-10.8, 2.2, 3.4], [-6.6, 0.4, 0.4], [-2.6, 0, -2.6], swaps([['mushroom', 'Thumb', 0.3], ['oil', 'Selvedge Jack', 0.12], ['spark', 'The Weigher', -0.4]]), [6.2, 0, -7.2]] },
  'moth.gully': {
    'mo-10>mo-16': [...down, ...on, ...over],
    'mo-11>mo-16': [...[...lip].reverse(), [-4.6, 14.4, 2], ...on, ...over],
    'mo-16>mo-10': [...back, ...[...down].reverse(), 'mo-10'],
    'mo-16>mo-11': [...back, [-4.6, 14.4, 2], ...lip, 'mo-11'],
  },
};
