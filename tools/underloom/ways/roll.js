/** What tools/underloom/drive.js can't think of in the Roll: a long jump with a run at it, and which of two climbs is a stair. */
export default {
  'roll.galleries': {
    '>ro-4': [(d) => d.find([d.w.here.p(-26, 16, -12.6)], 'the west end of the shelf'), [-26, 14, -2, 'jump sprint dash'], 'ro-4'],
  },
  'roll.before': {
    // The street behind the street: up by the square's own steps, along the top of the beam, and round to her door.
    '>ro-6': [[6, 0, 9], [14.4, 5, 9], [16, 5, 8], [16, 10, -4.4], [20.6, 10, -5.6], [21, 15, 4.4], [25.4, 15, 6.6], [26, 20.4, -4.4], [30, 20.4, -6], [30, 20.4, -20.4], [16, 20.55, -20.4], [9, 24, -20.4], 'ro-6'],
  },
};
