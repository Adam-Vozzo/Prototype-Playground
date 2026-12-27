import cards from './cards.js';
import creel from './creel.js';
import treadles, { adrift, heavy } from './treadles.js';

/**
 * Ways only for the Thread of Fate, looked at before the others (which are for getting through a room quickly, by any means): the way one would show
 * somebody who has just learnt to walk. `calm`: the walker's own way to the door, though a quick one is written down.
 */
const calm = (id) => async (d) => {
  const q = d.w.here.doors[id];
  return d.find([d.w.here.p(q.at[0] + Math.sin(q.yaw) * 0.6, q.at[1], q.at[2] + Math.cos(q.yaw) * 0.6)], id);
};
/** Up to a thing that can be used, at arm's length. */
const upTo = (id) => async (d) => {
  const e = [...d.g.things.all].filter((k) => !k.gone && (k.name === id || (k.kind === 'prop' && k.scan?.().id === id))).sort((a, b) => a.pos.distanceTo(d.p.pos) - b.pos.distanceTo(d.p.pos))[0];
  if (!e) return d.fail(`no ${id} here`);
  for (let i = 0; i < 80 && Math.hypot(e.pos.x - d.p.pos.x, e.pos.z - d.p.pos.z) > e.radius + 1.2; i++) d.lean(e.pos, 0.6), await d.wait(0.1);
  d.still();
  return Math.hypot(e.pos.x - d.p.pos.x, e.pos.z - d.p.pos.z) < e.radius + 1.5 || d.fail(`not up to ${id}`);
};
const bubbles = (d) => d.find([d.w.here.p(-6.7, 0, -32)], 'the bubbles');

export default {
  // Stay on the stitched road round the coat. Cutting inside it leads to a scramble up a sleeve.
  'moth.hem': { 'mo-1>mo-road': [[-10, 0.1, 9.5], [-4, 0.35, 9], [3.2, 0.9, 8.8], [6.8, 1.8, 4.8], [3.2, 3.2, 1.4], [-3.2, 5, 0.4], [-7.6, 7.4, -3.6], [-3.6, 9.8, -8.8], [4, 12.4, -7.6], [9.5, 13.9, -1], [14.7, 14, 0.2]] },
  // Down the shelves one after another, and not off the top of the rack.
  'creel.highracks': { 'cr-6>cr-8': [calm('cr-8')], 'cr-6>cr-13': [calm('cr-13')] },
  // Over the gap before the door by the boards that fell, and not at a run and a jump.
  'creel.lowracks': { 'cr-waiter>cr-3': [...creel['creel.lowracks']['cr-waiter>cr-2'].slice(0, -2), 'cr-3'] },
  // The ring over the shaft, which is the first thing the hook is for.
  'creel.run': { 'catch>cr-12': creel['creel.run']['cr-11>cr-12'] },
  // Out of the cage as well: the written way ends in it.
  'creel.hoist': { 'cr-12>cr-hoist': [...creel['creel.hoist']['cr-12>cr-hoist'].slice(0, -1), [7.6, 58, 0.4]] },
  // By the landings, and not over the rail.
  'harness.crownstair': { 'ha-18>ha-19': [calm('ha-19')] },
  'cards.press': { 'ca-6>ca-4': [calm('ca-4')] },
  // Down on the links; whoever has the hooks for walls hangs on the one beside the foot of it for a moment, which is no fault.
  'cards.chain': {
    'ca-15>ca-10': [
      async (d) => {
        await cards['cards.chain']['ca-15>ca-10'][0](d);
        d.still();
        await d.until(() => d.p.grounded, 4);
        d.failed.length = 0;
        return d.at.y < 8 || d.fail('the chain did not carry one down');
      },
      calm('ca-10'),
    ],
  },
  // Inside the bell still, with the soles just put on.
  'treadles.divingbell': { 'plumb>tr-4': treadles['treadles.divingbell']['tr-3>tr-4'] },
  // By the column of bubbles on the way: straight across takes as long as the air in a hat lasts, and that is no road to show anybody.
  'treadles.crankhall': { 'tr-7>tr-8': [bubbles, calm('tr-8')], 'tr-8>tr-7': [bubbles, calm('tr-7')] },
  // Over from the ledge afloat, and down on to the low end of the pedal: that moves, so the walker finds no floor on it.
  'treadles.left': { 'tr-6>tr-rope': [heavy, adrift(-12, -5), heavy, upTo('tr-rope')] },
  // From the foot of the spindle, and not from the top of it.
  'roll.core': { 'ro-core-thread>ro-10': [calm('ro-10')] },
  // The cork is the way in, not the way out.
  'thrums.weights': { 'th-14>th-8': [calm('th-8')] },
  // Off the end of the long board on to the next, all the way round; the walker jumps where one only has to step off.
  'thrums.longdrop': { 'th-11>th-18': [(d) => d.find([d.w.here.p(-15.2, 17.6, -8.4)], 'the boards under the shelf'), [-15.2, 15.4, -12, 'drop'], calm('th-18')] },
};
