/** Follow the galleries to their ends. Looking for the nearest floor from above tends to find a rail. */
const foot = (x, y, z) => (d) => d.find([d.w.here.p(x, y, z)], 'the foot of the stair');

export default {
  'dye.ventfoot': {
    'dy-2>dy-1': [[7, 22, 13.8], [-7.4, 15, 13.8], [-13.8, 15, 13.8], [-13.8, 15, 3], [-13.8, 7, -13.8], [-2.6, 7, -13.8], [11, 0, -13.8], [-5.7, 0, 14.2]],
  },
  'dye.mixing': {
    // The blue door is directly under the gallery. Clear the lip before turning back.
    'dy-1>dy-5': [[22, 24, -21.6], [22, 0, -14, 'jump'], [22.3, 0, -22.4]],
  },
  'dye.waxworks': {
    'dy-12>dy-13': [[15.8, 8, 2.8], [15.8, 0, 15.6], [12, 0, 12], [12, 0, -4.7], [16, 0, -4.7]],
  },
  'dye.kermeswall': {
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
