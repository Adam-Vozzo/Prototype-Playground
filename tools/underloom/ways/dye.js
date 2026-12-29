/** Follow the galleries to their ends. Looking for the nearest floor from above tends to find a rail. */
const foot = (x, y, z) => (d) => d.find([d.w.here.p(x, y, z)], 'the foot of the stair');

// Vent Foot's old hall stands 39 metres south of the middle of the new room.
const vent = (...end) => [
  [7, 22, 13.8], [-7.4, 15, 13.8], [-13.8, 15, 13.8], [-13.8, 15, 3], [-13.8, 7, -13.8], [-2.6, 7, -13.8], [11, 0, -13.8], ...end,
].map(([x, y, z]) => [x, y, z + 39]);

// The loft's stair: from the floor by the south wall to where the green cloth starts, round the mast, and to the mill.
const LOFT = [[14.2, 0, 12.8], [14.2, 3, 20.5], [0.4, 10, 20.8], [-0.2, 10, 23.8], [8.4, 13.4, 23], [4.8, 18, 12.6], [10, 21, 10.8]];
const NOSE = [[18.4, 24, -17.8], [18.4, 21, -10.8], [18.4, 21, -8.6], [11, 21, -2.6], [12.6, 21, 0.6], [20.8, 18, -3], [25.2, 18, -3.4]];
export default {
  'dye.ventfoot': {
    'dy-2>dy-1': vent([-5.7, 0, 14.2]),
    // The same stair, then round the grate on the cold side. Left to itself it tries to jump the rail.
    'dy-2>dy-vent': vent([9, 0, -9.6], [-9, 0, -9.6], [-12.4, 0, -1], [-15, 0, -1]),
  },
  'dye.mixing': {
    // Out along the gallery, round its nose and down past the yellow door; then by the landings, the rim and the big stair to everything on the floor.
    // (Or over the rail in front of the snow shutter: [22, 24, -21.6], [22, 0, -14, 'jump'], for whoever has seen the blue door from up there.)
    ...Object.fromEntries([['dy-1', [...NOSE, [25.8, 18, -1.6], [25.8, 14, 5.4], [25.8, 14, 21.8]]], ['dy-3', []], ['dy-4', [[25.8, 18, -1.6], [25.8, 14, 5.4], [25.8, 14, 21.8]]]].flatMap(([a, first]) =>
      [['dy-5', [[16, 0, -14], [22.3, 0, -22.4]]], ['dy-6', [[16, 0, -13], [26.2, 0, -13.7]]], ['dy-16', [[9, 0, 10], [15.3, 0, 22.4]]]].map(([b, last]) =>
        [`${a}>${b}`, [...first, [12.4, 14, 21.8], [-0.4, 7, 21.8], [0.98, 7, 19], [0.98, 0, 5.4], ...last]]))),
    'dy-1>dy-4': NOSE,
    'dy-4>dy-1': [...NOSE].reverse(),
    // From the plug, get through the dry gate before turning south.
    // Otherwise the walker climbs the gallery and tries to jump its rail.
    'dy-18>dy-16': [foot(1.2, 0, -4), [9, 0, 10], [15.3, 0, 22.4]],
  },
  'dye.dryingloft': Object.fromEntries(['dy-2', 'dy-8', 'dy-15'].map((a) => [`${a}>dr-warm`, [foot(...LOFT[0]), ...LOFT.slice(1)]])),
  'dye.tidemark': {
    // Annie's note hangs on the door. Stand on the paving, then step up to the paper.
    'dy-18>dy-page-tide': [[5.9, 8, 21.3], [5.9, 2, 9.6], [1, 2, 10.1], [-3, 2, 16.4], [-6.9, 2, 16.4]],
    'dy-page-tide>dy-19': [[-3, 2, 16.4], [2.6, 2, 16.4], [2.6, 0, 25.4], [5.3, 0, 26.4], [5.3, 0, 34.2]],
    // Down the stair in front of No. 4, and back under it to the lock.
    'dy-18>dy-19': [[5.9, 8, 21.3], [5.9, 2, 9.6], [2.6, 2, 9.6], [2.6, 0, 25.4], [5.3, 0, 26.4], [5.3, 0, 34.2]],
  },
  'dye.redroom': {
    'dy-13>dy-17': [[-19.8, 18, -4], [-19.8, 12, -15.6], [-19.8, 12, -19.8], [-4.4, 12, -19.8], [17.8, 0, -19.8], [18.6, 0, -14.7], [-20.1, 0, -14.7]],
    'dy-16>dy-17': [[-8.7, 12, -19.8], [-4.4, 12, -19.8], [17.8, 0, -19.8], [18.6, 0, -14.7], [-20.1, 0, -14.7]],
  },
  'dye.waxworks': {
    'dy-12>dy-13': [[15.8, 8, 2.8], [15.8, 0, 15.6], [12, 0, 12], [12, 0, -4.7], [16, 0, -4.7]],
  },
  'dye.kermeswall': {
    // Where the rail is gone, on the side of the hill, into what they swept up.
    'dy-8>dy-7': [[-8.7, 24, 6.3], [-8.7, 1.3, 4.2, 'jump'], [-8.7, 0, 9.6]],
    'dy-7>dy-8': [
      foot(8, 0, 10), [11.4, 1.7, 9.8], [12, 3.5, 5], [12, 5.3, 0.4], [12, 7.1, -4.4], [12, 8.9, -10.4],
      [12, 10.7, -5], [12, 12.5, 0], [12, 14.3, 5], [12, 16.1, 10.6],
      [12, 17.9, 5.2], [12, 19.7, 0.4], [12, 21.5, -4.6], [12, 23.4, 1], [12, 23.4, 7.3], [-14, 24, 7.3],
    ],
  },
  'dye.sluicehead': {
    // Whoever comes in at the bottom floats up, and the slope is there to swim to.
    'dy-sluice>dy-17': [[-3, 4.7, 3, 'swim'], [4.6, 7, 3], [7.4, 7, 9.3], [20.6, 14, 9.3]],
    'dy-sluice>dy-19': [[-3, 4.7, 3, 'swim'], [4.6, 7, 2.4], [6.6, 7.2, 0.6], [6.6, 7.2, -10.6], [10.6, 7, -13.8], [-11.4, 18, -13.8], [-14.7, 18, -13.8]],
  },
  'dye.boiler': {
    'dy-10>dy-11': [foot(-15.9, 0, -13.6), [-15.9, 7.2, 0], [-15.9, 14.2, 16], [-5.6, 18.4, 16], [-5.6, 18.4, 13], [-15.4, 22, 13], [-15.4, 22, 10.3]],
  },
};
