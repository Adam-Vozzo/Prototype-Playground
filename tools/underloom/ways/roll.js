/** What tools/underloom/drive.js can't think of in the Roll: a long jump with a run at it, which of two climbs is a stair, and that a hem as high as one's knee is there to be followed. */
// The chart takes the second moving iron for a step. Read the glow from the clear patch before each iron.
const cool = (i) => (d) => {
  const irons = [];
  d.w.here.m.group.traverse((o) => { if (typeof o.userData.heat === 'number') irons.push(o); });
  d.still();
  return d.until(() => irons[i]?.userData.heat <= 0.02, 4, `iron ${i + 1} to cool`);
};

export default {
  'roll.presser': {
    'ro-4>ro-5': [
      [7.7, 0, -10], [7.5, 0, 8], [7, 0, 19], [6, 0, 22], [-7, 0, 22.4],
      [-7, 2.1, 17], [-7, 4.4, 3.2], cool(0), [-7, 7.4, -17.5],
      [1.4, 7.4, -17.5], [1.4, 9.8, -1.7], cool(1), [1.4, 13, 18],
      [-7, 13, 18], [-7, 14.8, 9.6], cool(2), [-7, 18, -4.4],
      [10, 18, -4.4], [10, 18, 4.3], [12.5, 18, 4.3], 'ro-5',
    ],
  },
  'roll.galleries': {
    '>ro-4': [(d) => d.find([d.w.here.p(-26, 16, -12.6)], 'the west end of the shelf'), [-26, 14, -2, 'jump sprint dash'], 'ro-4'],
  },
  'roll.core': {
    // All the way round on the cloth, as whoever only walks does it. (The robot would rather go over the side, and leans on the hem.)
    '>ro-10': [[-9.3, 15.2, 5.4], [-5.4, 14.2, 7.9], [0, 12.6, 10], [5.6, 10.8, 10.2], [9, 9.4, 7.2], [8.6, 7.7, 2.6], [4.4, 6.2, -1], [-1.4, 4.4, -1.8], [-7, 2.5, -2.4], [-10.4, 1, -5.4], [-9.6, 0.1, -9.6], 'ro-10'],
  },
  'roll.before': {
    // The street behind the street: up by the square's own steps, along the top of the beam, and round to her door.
    '>ro-6': [[6, 0, 9], [14.4, 5, 9], [16, 5, 8], [16, 10, -4.4], [20.6, 10, -5.6], [21, 15, 4.4], [25.4, 15, 6.6], [26, 20.4, -4.4], [30, 20.4, -6], [30, 20.4, -20.4], [16, 20.55, -20.4], [9, 24, -20.4], 'ro-6'],
  },
};
