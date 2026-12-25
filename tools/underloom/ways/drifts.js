/** Ways through the Drifts that aren't made of walking and jumping. See tools/underloom/drive.js. */
const DT = 1 / 30;
/** To a place on the ground, however deep the lint lies there today. */
const on = (x, z, how = '') => (d) => {
  const top = d.w.here.p(x, 14, z),
    hit = d.g.solids.ray(top, { x: 0, y: -1, z: 0 }, 20);
  return d.to(x, 14 - (hit?.distance ?? 10), z, how, null);
};
/** Up the lane against the wind, at a run, from one bale to the next. */
const bales = Array.from({ length: 9 }, (_, i) => -16.6 + i * 5).flatMap((z) => [on(-14.4, z - 2.2, 'sprint'), on(-12.8, z - 0.6, 'sprint'), on(-12.6, z + 1.6, 'sprint')]);
/** On to a slat of the drum that goes round, and off it at the top. */
const drum = async (d) => {
  const { g, w, p } = d,
    end = w.here.p(0, 0, -9).z;
  for (let t = 0; t < 14 && p.pos.z > end; t += DT) {
    g.rigging.yaw = Math.PI;
    g.input.virtual.y = p.grounded ? 0.35 : 0.6;
    await d.frame();
  }
  d.still();
  return p.pos.z <= end || d.fail('the drum did not carry him over');
};
/** The rest by a way of its own: to a door, or to a point of the room. */
const rest = (at) => (d) => (typeof at === 'string' ? d.walk(at, 'walk') : d.find([d.w.here.p(...at)], at.join(', ')));
const lane = [...bales, on(-12.5, 30, 'sprint'), on(-8, 33, 'sprint')],
  over = [[0.3, 8, 14.6], [0.3, 8, 6.2], [0.3, 8.9, 1.6], [0.3, 8, -2.6], [0.3, 10.5, -5.4], drum, [0.3, 14, -14.4], rest('dr-8'), 'dr-8'];
// To the attic: up the stair to the middle floor, round by the desks, and up the steep one.
const up = [rest([8.8, 9, -2.8]), [-11.2, 9, -17.8], [-12.2, 9.7, -17.6], [-12.4, 14, -12], rest('dr-6'), 'dr-6'];
export default {
  // By the steps, not over the rail.
  'drifts.field': { 'dr-1>dr-2': [[-41, 26, 2.6], [-37, 23.1, 2.6], rest('dr-2'), 'dr-2'] },
  'drifts.ermineden': { 'dr-5>dr-16': [[4, 2.2, 9.6], [11.2, 2.1, 8.8], [12.4, 2.8, 8.6], [18.4, 2.8, 4.8], [19.2, 3.7, 4.4], [19.2, 8.4, -8], [19.2, 8.4, -16.4], rest('dr-16'), 'dr-16'] },
  'drifts.walk': { 'dr-4>dr-6': [...lane, rest('dr-6'), 'dr-6'], 'dr-4>dr-5': [...lane, rest('dr-5'), 'dr-5'] },
  // Low, under the feeder, where the draught is.
  'drifts.mill': {
    '>dr-7': [[-3.7, 0.1, -9], [-3.7, 0, -13.9, 'sprint'], [-3.7, 0, -20, 'slide'], 'dr-7'],
    'dr-14>dr-6': up,
    'dr-7>dr-6': [[-3.7, 0, -18.6, 'sprint'], [-3.7, 0, -11, 'slide'], ...up],
    'dr-7>dr-14': [[-3.7, 0, -18.6, 'sprint'], [-3.7, 0, -11, 'slide'], rest('dr-14'), 'dr-14'],
  },
  'drifts.drums': { 'dr-7>dr-8': over, 'dr-warm>dr-8': over },
};
