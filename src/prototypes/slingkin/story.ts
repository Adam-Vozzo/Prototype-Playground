import type { Course, Goal, Pad, Waypoint } from './course';

// Plot the routes in plan view. A tile gives distance right, distance up
// the map, elevation and an optional device. A negative gem index puts
// that gem above the outgoing arc, at the top of the jump.
type Tile = [right: number, forward: number, elevation?: number, device?: Pad];
type Layout = {
  name: string;
  goal: Goal;
  lesson: string;
  line: Tile[];
  gems: [number, number, number];
  // Branch from this tile and meet the next one via the rescue clearing.
  friend: [from: number, offset: number];
  // Include both ends of a precision route, each on the main line.
  cut: [from: number, to: number, entry: Tile, ...via: Tile[]];
  thorns?: [right: number, forward: number, elevation?: number][];
};

function build(id: number, layout: Layout): Course {
  const { name, goal, lesson, line, cut, thorns = [] } = layout;
  const zone = Math.floor(id / 16);
  const landing = (size: number) => ([x, forward, y = 0, kind]: Tile): Waypoint =>
    ({ x, z: -forward, y, size: kind ? size : 4, kind });
  const stops = line.map(landing(4 - Math.max(0, zone - 3) * .08));
  stops[0].size = 4.7;
  const path = stops.map((_, i) => i);
  const flag = stops.pop()!;
  flag.size = 4.65;
  const [from, to, ...via] = cut;
  const detour = via.map(landing(3.4 - .06 * zone));
  const indices = detour.map((_, i) => stops.length + i);
  stops.push(...detour, ...thorns.map(([x, v, y = 0]) => ({ x, z: -v, y, kind: 'thorn' as const, size: 3.7 })));
  path[path.length - 1] = stops.length;
  stops.push(flag);
  // A launcher at the end of either route must address the actual
  // landing even when the other branch occupies the next array slot.
  for (const [pad, target] of [[stops[path.at(-2)!], path.at(-1)!], [detour.at(-1)!, path[to]]] as const) {
    if (pad.kind === 'fan' || pad.kind === 'bank' || pad.kind === 'portal') pad.to = target;
  }
  const shortcut = [...path.slice(0, from + 1), ...indices, ...path.slice(to)];
  const [edge, offset] = layout.friend, a = stops[path[edge]], b = stops[path[edge + 1]];
  const side = offset / Math.hypot(b.x - a.x, b.z - a.z);
  const cache = {
    x: (a.x + b.x) / 2 - side * (b.z - a.z),
    z: (a.z + b.z) / 2 + side * (b.x - a.x),
    y: (a.y + b.y + 1) / 2,
  };
  const gems = layout.gems.map(i => {
    const p = stops[path[Math.abs(i)]];
    if (i >= 0) return { x: p.x, z: p.z, y: p.y + 1.05 };
    const q = stops[path[1 - i]];
    const rise = p.kind === 'spring' ? 6.55 : p.kind === 'fan' ? 9.06 : 3.45;
    return { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, y: (p.y + q.y) / 2 + rise };
  });
  // Each free landing costs a stroke. A pad chain is a single pull.
  const par = path.slice(1).filter(i => !stops[i].kind || stops[i].kind === 'brake').length +
    Number(goal === 'all' || goal === 'friend');
  return { name, world: Math.floor(id / 4), par, goal, lesson, stops, trails: [path, shortcut], cache, gems };
}

const stages: Record<number, Layout> = {
  // Shardwood. A low bank cuts across the brook. The outer path climbs
  // around the pocket so you can see the whole clearing on the way down.
  4: {
    name: 'Brook Pocket', goal: 'friend', lesson: 'Cross at the low bank after the rescue or climb round the pool for the gems.',
    line: [[0, 0], [0, 7.8], [-4, 14, .5], [0, 20, 1.8], [7, 21, 2.9], [12, 15, 2.1], [10, 8, .8], [16, 5]],
    gems: [2, 4, 6], friend: [1, -5.7], cut: [2, 6, [3, 12, -.6]],
  },
  8: {
    name: 'Vixen Trail', goal: 'gems', lesson: 'The shorter path through the saddle leaves a keeper on the high ridge.',
    line: [[0, 0], [0, 8, .4], [6, 12, 1], [6, 20, 2.5], [12, 24, 4], [18, 20, 2.6],
      [18, 12, 1], [24, 8], [30, 12, 1], [31, 20, 2]],
    gems: [1, 6, 8], friend: [3, -5.4], cut: [2, 6, [12, 12, -.4]],
  },

  // The Kilns. Pick a gap between the teeth or spring clear of them.
  36: {
    name: 'First Briar', goal: 'flag', lesson: 'Two teeth mark the entrance to the crucible. Vault the bowl or follow its lip.',
    line: [[0, 0], [0, 8], [-5, 13], [-5, 21, .5], [1, 26, 1.7], [8, 26, 2],
      [14, 21], [14, 13, -.5], [16, 6, -1]],
    gems: [1, 4, 7], friend: [4, -5.5], cut: [2, 6, [.73, 15.41, 0, 'spring']],
    thorns: [[-3.5, 8], [3.5, 8], [-2, 19], [4, 13]],
  },
  37: {
    name: 'Red Teeth', goal: 'gems', lesson: 'The centre spring threads the teeth in one leap. The two outer bays are safer.',
    line: [[0, 0], [0, 7], [5, 12], [5, 18.5, 1], [12, 22, 2.5], [18, 18, 1.5],
      [18, 10], [18, 2, -.8], [26, 2, -1], [26, 10], [33, 14, 1.5]],
    gems: [1, 2, 9], friend: [3, -5.8], cut: [2, 9, [11.67, 11.36, 0, 'spring']],
    thorns: [[12, 7.7], [12, 15], [21.6, 8], [21.6, 13], [1, 16]],
  },
  41: {
    name: 'Stokehold', goal: 'friend', lesson: 'Run the twin furnaces in opposite directions, then swing out for the rescue.',
    line: [[0, 0], [0, 7.5, 0, 'spring'], [0, 21.9], [0, 29.4, .5], [7, 32, 2], [14, 29, 1.1],
      [14, 21.5, 0, 'spring'], [14, 7.1], [21, 3, -1], [27, 8, -.5], [27, 16, 1]],
    gems: [-1, 4, -6], friend: [8, 5.4], cut: [2, 7, [4.1, 17.57, 0, 'spring']],
    thorns: [[3.4, 7.5], [10.6, 21.5], [17.4, 21.5], [7.4, 17.7], [24.2, 12.5]],
  },

  // Rimewater. Run parallel chutes, then a curling rink and a ski jump
  // with an icy runout. The short routes require precise leave angles.
  49: {
    name: 'Glacier Tongue', goal: 'all', lesson: 'Turn across the glacier from the first gem to cut out the head of the canal.',
    line: [[0, 0], [0, 7.5, 0, 'ice'], [0, 12.9], [0, 20.5, 1], [7.5, 20.5, 1.7, 'ice'],
      [12.9, 20.5, 1.7], [12.9, 12.9], [12.9, 5.5, -1.5], [20.5, 5.5, -2], [24, 12, -1.5], [24, 20, -1]],
    gems: [2, 7, 9], friend: [7, 5.4], cut: [2, 6, [7.5, 12.9, 0, 'ice']],
  },
  53: {
    name: 'Curling Club', goal: 'friend', lesson: 'Curl round both ends of the rink or skim the goal line towards your friend.',
    line: [[0, 0], [0, 7.6, 0, 'ice'], [0, 13], [7, 16.5], [7, 24.1, 0, 'ice'], [7, 29.5],
      [0, 33, 1], [-7, 29.5], [-7, 21.9, 0, 'ice'], [-7, 16.5], [-14, 13.5, 1], [-20, 18, 2.5]],
    gems: [2, 6, 10], friend: [9, -5], cut: [3, 9, [1, 21, 1.2], [-3.4, 20.7]],
    thorns: [[3.5, 24.1], [-3.5, 25.5]],
  },
  57: {
    name: 'Frozen Spring', goal: 'gems', lesson: 'A spring over the ravine drops you onto a strip of ice above another launch.',
    line: [[0, 0], [0, 7.6, 0, 'spring'], [0, 22, 0, 'ice'], [0, 26.8], [7.6, 26.8, 0, 'spring'],
      [22, 26.8], [28, 24, 1.5], [33, 19], [33, 11.4, 0, 'ice'], [33, 6], [26, 5], [20, 10, -1]],
    gems: [-1, -4, 10], friend: [5, -5.8], cut: [5, 10, [23.4, 19.2, 0, 'spring']],
    thorns: [[20, 19.2], [26.8, 19.2]],
  },

  // Kite Cliffs. The slow path over the lookout doubles back above the
  // plain. Paper Kite draws a diamond, with a dive down the centre spar.
  66: {
    name: 'The Lookout', goal: 'friend', lesson: 'The lookout drops you back onto the rescue ledge. A small crosswind goes straight there.',
    line: [[0, 0], [0, 7], [0, 14, 1, 'fan'], [10, 27, 6], [17, 30, 7], [24, 27, 8],
      [25, 20, 7, 'fan'], [13, 10, 3], [20, 6, 2], [27, 7, 1]],
    gems: [-2, 5, 8], friend: [7, 6], cut: [1, 7, [6, 9, 1, 'fan']],
  },
  68: {
    name: 'Paper Kite', goal: 'gems', lesson: 'Trace the kite to its tip, then drop down either side of the spine.',
    line: [[0, 0], [0, 7], [-7, 11, 1], [-12, 17, 2, 'fan'], [0, 31, 6], [6, 27, 5],
      [12, 22, 4], [12, 15, 3], [7, 10, 2], [0, 14.5, 3], [0, 22, 5]],
    gems: [2, -3, 9], friend: [5, -5.6], cut: [4, 9, [-5, 26, 5, 'fan']],
  },
  69: {
    name: 'Cloud Ladder', goal: 'relay', lesson: 'Ride the double lift, collect the second gem on the landing, then change sides.',
    line: [[0, 0], [0, 7.5, 0, 'fan'], [16, 12, 4, 'fan'], [0, 20, 8], [0, 27, 9],
      [7, 29, 10], [14, 27, 11], [20, 32, 12, 'fan'], [6, 40, 16], [0, 36, 15], [-7, 40, 16]],
    gems: [-2, 4, 8], friend: [8, 5.4], cut: [4, 8, [-6, 31, 10, 'fan']],
  },

  // Bellfoundry. Bounce off two facing bells on the same pull. On the
  // last course, the return chime feeds a spring over the furnace.
  82: {
    name: 'Copper Lining', goal: 'friend', lesson: 'The outside bend rings two bells before you meet the friend at the lower landing.',
    line: [[0, 0], [0, 8], [-6, 13, .5, 'bank'], [-6, 23, 2, 'bank'], [4, 23, 4],
      [11, 27, 5], [18, 23, 4], [18, 15, 3], [12, 10, 1], [16, 4, .5], [24, 4, 0, 'bank'], [30, 13, 2]],
    gems: [-3, 5, 8], friend: [8, 5.3], cut: [1, 8, [6, 11, .5, 'bank']],
  },
  84: {
    name: 'Double Tongue', goal: 'gems', lesson: 'Three angled bells volley you up the left wall. A second pair brings you back down.',
    line: [[0, 0], [0, 7, 1], [-5, 11, 1, 'bank'], [4, 17, 2, 'bank'], [-5, 23, 3, 'bank'],
      [4, 29, 5], [11, 33, 6], [18, 29, 5], [23, 24, 4, 'bank'], [14, 18, 2, 'bank'],
      [23, 12, 1], [18, 7], [13, 2, -1]],
    gems: [1, -4, 10], friend: [6, -5.4], cut: [5, 10, [10, 25, 4, 'bank'], [14, 11, 1, 'bank']],
    thorns: [[-1.4, 11], [-8.6, 11], [19.5, 24]],
  },
  87: {
    name: 'The Chime', goal: 'all', lesson: 'Run the high and low notes in one flight before picking up the keeper on the return.',
    line: [[0, 0], [0, 7.5, 0, 'bank'], [11, 7.5, 1, 'spring'], [25.4, 7.5, 1], [31, 13, 2],
      [31, 21, 3, 'bank'], [22, 26, 4, 'fan'], [4, 23, 7], [-3, 26, 8], [-9, 21, 7],
      [-9, 14, 6, 'bank'], [-16, 6, 3], [-23, 10, 3]],
    gems: [-2, 7, -10], friend: [8, 5.7], cut: [3, 7, [22, 14, 1, 'bank'], [16, 21, 3, 'fan']],
    thorns: [[26, 12], [18.7, 14], [34.5, 21]],
  },

  // Starwell. The two sides of a folded letter share a crease. Then
  // weave the points of a star and disappear through a string of doors.
  101: {
    name: 'Folded Letter', goal: 'friend', lesson: 'The two seals open on opposite banks. Bring a keeper along the crease between them.',
    line: [[0, 0], [0, 8], [0, 16, 1, 'portal'], [22, 16, 2], [16, 20, 2.5], [11, 24, 3],
      [6, 20, 2.5], [1, 26, 2, 'portal'], [22, 27, 1], [28, 22], [28, 14, -1]],
    gems: [1, 3, 8], friend: [5, 6.4], cut: [1, 5, [5, 13, 1, 'portal']],
  },
  102: {
    name: 'Star Shoot', goal: 'relay', lesson: 'Jump from point to point around the star. The central well leads to the final ray.',
    line: [[-11, 3], [-14, 8, 0, 'portal'], [-17, 23, 2], [-11, 23.5, 3], [-5, 24, 4, 'fan'],
      [0, 35, 8, 'bank'], [5, 24, 4], [11, 23.5, 3], [17, 23, 2, 'portal'], [8.5, 14, 4, 'bank'],
      [11, 3], [5, 5, 1], [0, 8, 2]],
    gems: [2, -4, 10], friend: [2, -5.8], cut: [6, 10, [0, 19, 5, 'portal']],
  },
  107: {
    name: 'Lantern Chain', goal: 'relay', lesson: 'Light three distant lanterns. The centre portal folds a long return into one shot.',
    line: [[0, 0], [0, 7.5, 0, 'portal'], [15, 7.5, 2, 'fan'], [21, 23, 6], [29, 23, 7],
      [30, 16, 6, 'portal'], [14, 21, 1, 'bank'], [5, 29, 4], [-2, 33, 5], [-9, 29, 4],
      [-7, 22, 3, 'portal'], [10, 40, 6], [16, 35, 7], [23, 39, 8]],
    gems: [-2, -6, 11], friend: [7, -5.5], cut: [7, 11, [10, 34, 5, 'portal']],
    thorns: [[6, 36], [13.4, 31], [33.3, 16]],
  },

  // Honeyfen. The first two drops are caught in wax cups. The cradle
  // swaps ends on a long pendulum flight, with a sticky catch at its foot.
  113: {
    name: 'Gold Drops', goal: 'gems', lesson: 'Drop into each cup. The next launch is short enough to reach from the wax.',
    line: [[0, 0, 6], [0, 8, 4, 'brake'], [4, 10, 4, 'fan'], [19, 10, 9],
      [25, 6, 7, 'brake'], [28, 10, 7, 'bank'], [28, 22, 4], [21, 25, 3],
      [14, 22, 2], [8, 27, 1, 'bank'], [-2, 23, -1, 'brake'], [-6, 20, -1], [-13, 23, 0]],
    gems: [1, 4, 10], friend: [6, 5.8], cut: [6, 10, [22, 18, 3, 'fan'], [10, 21, 1, 'bank']],
  },
  122: {
    name: 'Cradle', goal: 'friend', lesson: 'Catch the long swing on wax and pop up the other side to meet a friend.',
    line: [[0, 0], [0, 7.5, 0, 'spring'], [0, 21.9, 0, 'fan'], [14, 31, 7, 'bank'],
      [27, 22, -1, 'brake'], [31.5, 22, -1, 'fan'], [43, 32, 6], [50, 29, 7],
      [53, 22, 6], [47, 17, 5, 'bank'], [34, 12, 1, 'brake'], [30, 9, 1], [25, 3, 2]],
    gems: [-1, -3, 7], friend: [11, -5.5],
    cut: [4, 10, [27, 17.5, -1, 'bank']],
  },
  127: {
    name: 'Royal Jelly', goal: 'all', lesson: 'Circle the queen cell or thread the small wax gate in the heart of the hive.',
    line: [[0, 0], [0, 8, 1], [7, 12, 1, 'bank'], [17, 6, 2, 'brake'], [21, 8, 2, 'fan'],
      [36, 15, 6], [36, 23, 6, 'bank'], [26, 29, 4, 'fan'], [16, 23, 2, 'brake'],
      [12, 25, 2, 'fan'], [-2, 32, 6], [-9, 28, 5], [-9, 20, 4, 'portal'],
      [10, 40, 9, 'brake'], [14, 42, 9], [21, 38, 10]],
    gems: [3, 8, 13], friend: [10, -5.6],
    cut: [3, 8, [16, 10.5, 2, 'bank']],
    thorns: [[12.7, 11], [19.4, 11.5], [24, 32.5], [24, 25.5]],
  },

  // Tidegarden. Skipping stones in a chain of coves, lily petals around
  // a central pool, then four locks that can be shot from either bank.
  134: {
    name: 'Stepping Out', goal: 'friend', lesson: 'Skate the shallows then use the high stepping stones to get across the flooded channel.',
    line: [[0, 0], [0, 7, 0, 'ice'], [0, 12.4], [6.5, 16.5, 1], [13, 12.4, 0, 'fan'],
      [21, 26, 3], [28, 22, 2], [35, 26, 1, 'fan'], [43, 12.4, 4], [49.5, 16.5, 3],
      [56, 12.4, 2], [56, 5, 2, 'ice'], [56, -.4, 2], [49, -4, 1], [42, 0, 2]],
    gems: [2, -4, 10], friend: [9, -6.3], cut: [3, 8, [9, 22, 1, 'bank'], [20, 15, 2, 'fan']],
  },
  141: {
    name: 'Lily Lanterns', goal: 'relay', lesson: 'Light the petals in order. The narrow middle launch skips a whole petal.',
    line: [[0, 0], [0, 7.6, 0, 'bank'], [-10, 12, 3, 'fan'], [0, 26, 6], [7, 22, 5],
      [12, 28, 4, 'bank'], [7, 40, 5, 'fan'], [24, 40, 9], [29, 34, 8], [24, 28, 7],
      [29, 22, 6, 'bank'], [41, 26, 4, 'fan'], [43, 10, 7], [36, 6, 6], [30, 10, 5, 'bank'], [18, 16, 3]],
    gems: [-2, 7, 13], friend: [3, 6], cut: [7, 13, [21, 34, 7, 'fan'], [22, 16, 3, 'bank']],
    thorns: [[15, 23], [24, 19]],
  },
  143: {
    name: 'Rising Tide', goal: 'all', lesson: 'The lower ice sluice takes the long return. A cross-current delivers you to the last lock.',
    line: [[0, 0], [0, 7, 1, 'fan'], [16, 7, 5, 'ice'], [21.4, 7, 5], [29, 7, 6],
      [34, 13, 6, 'bank'], [27, 23, 4, 'fan'], [11, 23, 8, 'ice'], [5.6, 23, 8],
      [-2, 23, 7], [-7, 29, 7, 'bank'], [0, 39, 5, 'fan'], [17, 39, 9],
      [24, 42, 10], [30, 37, 11, 'fan'], [43, 27, 15, 'bank'], [53, 35, 17]],
    gems: [3, 8, -14], friend: [12, -6.2], cut: [8, 12, [10, 29, 8, 'fan']],
  },

  // Night Market. Climb the lantern from tassel to cap. Three blocks
  // share an alley in the middle, then the last stalls open at once.
  147: {
    name: 'Paper Lanterns', goal: 'relay', lesson: 'Light the hanging lantern from the bottom up. The third gem floats in the cap.',
    line: [[0, 0], [0, 7.5, 1], [-7, 11, 2, 'bank'], [-14, 21, 4], [-14, 29, 5],
      [-8, 34, 6, 'portal'], [8, 11, 2, 'fan'], [15, 26, 6], [10, 32, 7],
      [3, 35, 8, 'fan'], [-13, 43, 12, 'bank'], [0, 50, 14], [7, 46, 13]],
    gems: [1, 7, -9], friend: [3, -5.8], cut: [1, 7, [2, 15, 1, 'fan']],
    thorns: [[5.6, 15], [-1.6, 15]],
  },
  152: {
    name: 'Round the Block', goal: 'relay', lesson: 'Turn square corners or take a portal through the back of the market.',
    line: [[0, 0], [0, 8], [0, 16, 1, 'bank'], [12, 16, 2], [12, 8, 3], [12, 0, 4, 'portal'],
      [24, 0, 1, 'bank'], [36, 0, 3], [36, 8, 4], [36, 16, 5, 'bank'], [24, 16, 6, 'portal'],
      [24, 30, 2, 'bank'], [24, 42, 4], [16, 42, 5], [8, 42, 6, 'bank'], [8, 30, 7], [16, 30, 8]],
    gems: [3, 8, 15], friend: [12, -6], cut: [8, 13, [29, 8, 5, 'portal']],
    thorns: [[29, 4.4], [29, 11.6], [20, 30]],
  },
  159: {
    name: 'Last Orders', goal: 'relay', lesson: 'Skip the shutters and reach the rooftop run before the stalls close.',
    line: [[0, 0], [0, 7, 1, 'bank'], [10, 10, 2, 'portal'], [21, 4, 1, 'fan'],
      [35, 13, 6], [41, 9, 7], [47, 13, 8, 'bank'], [47, 25, 6, 'spring'], [47, 39.4, 6],
      [40, 43, 7], [33, 39, 8, 'portal'], [22, 28, 7, 'bank'], [13, 36, 8],
      [6, 39, 9], [-1, 36, 10, 'fan'], [-7, 21, 14, 'bank'], [5, 21, 15], [11, 26, 16]],
    gems: [4, -7, -14], friend: [12, -5.8], cut: [8, 13, [41, 35, 7, 'portal'], [14, 44, 9, 'bank']],
    thorns: [[37, 35], [44.6, 35], [-4.4, 36]],
  },

  // Ash Crater. The teeth give a narrow line over the ash. The garden
  // erupts in three lobes before the climb around the caldera.
  165: {
    name: 'Stone Teeth', goal: 'flag', lesson: 'Skim over the first teeth or ride the crosswind through the jaws.',
    line: [[0, 0], [0, 7.5, 0, 'spring'], [0, 21.9], [7, 26, 1, 'fan'], [20, 14, 5],
      [26, 10, 6], [32, 14, 7, 'fan'], [20, 27, 10, 'bank'], [28, 36, 11],
      [35, 32, 12], [41, 36, 13, 'fan'], [53, 24, 16], [60, 28, 17], [65, 22, 18]],
    gems: [-1, 5, -10], friend: [8, -6.3], cut: [2, 8, [3, 16, 0, 'fan'], [17, 32, 6, 'bank']],
    thorns: [[-3.5, 7.5], [3.5, 7.5], [3.5, 26], [10.5, 26], [28.5, 14], [35.5, 14],
      [37.5, 36], [44.5, 36], [6.5, 16], [-.5, 16]],
  },
  168: {
    name: 'Flame Garden', goal: 'all', lesson: 'Sweep the three tongues of flame to gather the gems. The keeper waits at the cooled edge.',
    line: [[0, 0], [0, 7, 1, 'fan'], [-7, 23, 5, 'bank'], [2, 32, 7], [8, 27, 6],
      [8, 19, 5, 'bank'], [16, 12, 3], [22, 17, 4, 'fan'], [22, 35, 8, 'bank'],
      [30, 43, 10], [36, 38, 9], [36, 30, 8, 'fan'], [44, 15, 4, 'bank'], [55, 21, 5],
      [55, 29, 6, 'fan'], [48, 43, 10], [54, 49, 11], [62, 46, 12]],
    gems: [-1, -7, 15], friend: [15, -5.5], cut: [9, 15, [34, 49, 11, 'bank']],
    thorns: [[-.5, 24], [11.5, 19], [25.5, 17], [18.5, 17], [30, 49], [37.5, 49], [51.5, 29]],
  },
  175: {
    name: 'On the Rim', goal: 'all', lesson: 'Circle the crater or cross the inner rim. Both routes climb the double chimney.',
    line: [[0, 0], [-7, 3, 1], [-12, 9, 2, 'fan'], [-17, 24, 6], [-15, 32, 7, 'bank'],
      [-7, 42, 8, 'fan'], [9, 48, 12], [17, 48, 13], [24, 45, 14, 'fan'], [36, 32, 19],
      [38, 24, 18, 'bank'], [34, 13, 15], [29, 7, 13], [22, 3, 11, 'portal'],
      [17, 22, 7, 'fan'], [2, 29, 11, 'fan'], [16, 38, 16], [22, 34, 17]],
    gems: [-2, 9, -15], friend: [6, -6], cut: [9, 14, [29, 29, 16, 'bank']],
    thorns: [[-18.5, 32], [-11.5, 32], [27.5, 45], [20.5, 45], [32, 27], [26, 31], [39.5, 27]],
  },

  // The Last Orchard. Wings mirror one another around the bell tower.
  // Windfall spirals from the canopy down to a low catch, then climbs
  // back through the branches before the finale at the mother tree.
  180: {
    name: 'Birdsong', goal: 'all', lesson: 'Trace both wings. The last feather rises above the tower on a long spring arc.',
    line: [[0, 0], [0, 7, 1], [-6, 11, 2, 'bank'], [-16, 5, 1, 'fan'], [-31, 14, 6],
      [-26, 20, 7], [-20, 25, 8, 'portal'], [-8, 17, 3, 'fan'], [8, 17, 7, 'brake'],
      [12, 15, 7, 'bank'], [22, 9, 6, 'fan'], [37, 18, 10], [32, 24, 11],
      [26, 29, 12, 'portal'], [13, 24, 6], [13, 31.5, 6, 'spring'], [13, 45.9, 6], [6, 49, 7]],
    gems: [4, 11, -15], friend: [11, -6], cut: [4, 8, [-24, 11, 5, 'portal'], [0, 23, 4, 'bank']],
    thorns: [[-24, 7.5], [-24, 14.6], [9.5, 31.5], [16.5, 31.5]],
  },
  184: {
    name: 'Windfall', goal: 'relay', lesson: 'Descend the spiral, catch on wax and follow the rising branches back out.',
    line: [[0, 0, 12], [0, 7.5, 10, 'ice'], [0, 12.9, 10], [0, 20.5, 8, 'bank'],
      [6, 31, 6, 'fan'], [22, 36, 10], [30, 34, 8, 'portal'], [38, 18, 3, 'bank'],
      [32, 7, 1, 'brake'], [27.5, 5, 1], [20, 6, 0, 'fan'], [10, 19, 5],
      [15, 25, 6], [22, 22, 7, 'fan'], [35, 42, 12, 'bank'], [47, 42, 13, 'spring'],
      [61.4, 42, 13], [65, 35, 14, 'fan'], [52, 24, 18], [47, 18, 19]],
    gems: [-4, 11, -15], friend: [11, -5.5], cut: [5, 11, [22, 29, 8, 'fan']],
    thorns: [[18.5, 29], [25.5, 29], [28.5, 8.5], [28.5, 1.5], [46.5, 38.5], [46.5, 45.5]],
  },
};

export function designStory(courses: Course[], campaign: number[]) {
  for (const id of campaign) {
    const stage = stages[id];
    if (stage) courses[id] = build(id, stage);
  }
}
