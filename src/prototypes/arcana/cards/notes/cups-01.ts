import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The cup is lighter. The water hasn’t noticed.',
  notes: [
    {
      name: 'The wafer',
      upright: 'Communion bread, marked with a cross. Something holy, made small enough to swallow.',
      reversed: 'It has been held out for a while now. You’d have to stop pouring to receive it.',
      spots: [{ at: [-0.7, 0.2, 0.9], r: [10, 10], on: 'dove.wafer' }],
    },
    {
      name: 'The letter on the cup',
      upright: 'An M upside down, or a W: Mary’s letter, or the Hebrew Mem for water, or plain Waite’s.',
      reversed: 'Look at it long enough and it turns over. Feelings do that too, when you try to pin them down.',
      spots: [{ at: [-0.4, 85.9, 23.9], r: [12, 11], on: 'cup' }],
    },
    {
      name: 'The cup',
      upright: 'The Grail, or your own heart on a good day. It holds more by running over.',
      reversed: 'Filled to the brim, and given to everyone else first. Drink some before you pass it on.',
      spots: [{ at: [-0.2, 38.2, 6.1], r: [9, 27], on: 'cup' }, { at: [-0.5, 90.2, 25], r: [26, 24], on: 'cup' }, { at: [-1.5, 5.8, 19.7], r: [23, 12], on: 'cup' }],
    },
    {
      name: 'The dove',
      upright: 'The Holy Spirit, coming in head first. Grace, it turns out, dives.',
      reversed: 'It goes back up and tries again. Kindness keeps calling at a door you’ve stopped opening.',
      spots: [{ at: [-0.4, 20.2, 4.9], r: [9, 16], on: 'dove.body' }, { at: [-14.9, 18.7, 0.2], r: [14, 19], on: 'dove.wingr' }, { at: [16.3, 18.9, 0.2], r: [15, 19], on: 'dove.wingl' }],
    },
    {
      name: 'The drops',
      upright: 'Dew, falling on every side of the cup. Nobody checks who deserves it.',
      reversed: 'Feelings that missed the cup. They come out as tears over something small.',
      spots: [{ at: [-1.1, 0.6, 1.1], r: [7, 7], on: 'd0' }, { at: [-1.3, -0.7, 1.1], r: [8, 8], on: 'd9' }, { at: [-0.7, 1.2, 1.1], r: [8, 8], on: 'd13' }],
    },
    {
      name: 'The five streams',
      upright: 'Waite’s book says four. Smith drew five, and readers count the senses in them.',
      reversed: 'Five ways of giving it all away. The cup would like one of them to run in.',
      spots: [
        { at: [-34.7, 173.3, 33.5], r: [7, 68], on: 's0.body' }, { at: [-34.2, 240.5, 33.4], r: [7, 62], on: 's0.body' }, { at: [-35.3, 82.5, 33.4], r: [7, 58], on: 's0.body' },
        { at: [-24.3, 113.2, 48.9], r: [6, 87], on: 's1.body' }, { at: [-23.6, 245.2, 48.9], r: [7, 45], on: 's1.body' }, { at: [37.6, 174, 41.2], r: [7, 67], on: 's4.body' },
        { at: [37, 240.4, 41.2], r: [7, 46], on: 's4.body' }, { at: [38.3, 84.3, 41.3], r: [7, 58], on: 's4.body' }, { at: [14.5, 81.8, -31.2], r: [7, 51], on: 's2.run2' },
        { at: [30.3, 82.6, -27.5], r: [7, 50], on: 's3.run3' }, { at: [12.5, 275.9, -0.5], r: [6, 16.3], on: 's2.body' }, { at: [-26.3, 289.1, 31.5], r: [12, 8], on: 's0.body' },
        { at: [27.2, 288.1, -16.3], r: [10, 9], on: 's3.body' },
      ],
    },
    {
      name: 'The open hand',
      upright: 'The cup just stands there on a flat palm. Grip a feeling like this and it stops pouring.',
      reversed: 'Flat palm, nothing kept back. A hand can be so open that things simply slide off.',
      spots: [{ at: [4.5, 120.3, 7.7], r: [20, 19], on: 'hand.skin' }, { at: [-3.7, -2, 15.7], r: [22, 18], on: 'hand.skin' }, { at: [-29.3, 56.7, 4.7], r: [58, 12], on: 'hand.skin' }],
    },
    {
      name: 'The cloud',
      upright: 'The hand comes out of nowhere you could point to. New feelings have no sender’s address.',
      reversed: 'Grey, and curled in on itself. The feeling hasn’t dried up; it has gone back behind this.',
      spots: [{ at: [78, 165, 14], r: [26, 28] }, { at: [77, 219, 0], r: [26, 26] }, { at: [78, 122, 20], r: [37, 28] }],
    },
    {
      name: 'The water lilies',
      upright: 'Rooted in mud, open on top and quite clean. Tenderness comes up the same way.',
      reversed: 'A few are still shut. Staying closed feels safe, and it’s very dark in there.',
      spots: [
        { at: [-58, 27, 128], r: [13, 11] }, { at: [-37, 25, 56], r: [12, 8] }, { at: [-17, 24, 3], r: [10, 8] }, { at: [-70, 20, 52], r: [17, 7] },
        { at: [82, 20, 24], r: [25, 12] }, { at: [68, 27, 176], r: [12, 9] }, { at: [-60, 20, -2], r: [26, 10] },
      ],
    },
    {
      name: 'The green shore',
      upright: 'A bit of firm ground, low and a long way off. Even this much water has an edge.',
      reversed: 'Dry land, if you need it. You’re allowed to get out of the water for an hour.',
      spots: [{ at: [111, -19, -209], r: [55, 9] }, { at: [6, 17, -92], r: [46, 7] }, { at: [-85, 24, -74], r: [45, 7] }],
    },
    {
      name: 'The pond',
      upright: 'Deep water under everything, the old picture of feeling. It was here before the cup.',
      reversed: 'All that pouring, and it hasn’t risen by an inch. Some places can’t be filled by you.',
      spots: [{ at: [0, 20, 112], r: [415, 42] }, { at: [3, 20, 0], r: [514, 29] }],
    },
    {
      name: 'The pale sky',
      upright: 'No sun, no moon, no weather. Nothing here to go by except what you feel.',
      reversed: 'Blank, and waiting for you to say how you are. “Fine” won’t do.',
      spots: [
        { at: [-0.1, 0.06, -0.99], r: [0.08, 0.16], on: 'sky' }, { at: [0.15, 0.12, -0.98], r: [0.09, 0.11], on: 'sky' }, { at: [0.03, 0.23, -0.97], r: [0.2, 0.06], on: 'sky' },
        { at: [-0.11, -0.25, -0.96], r: [0.07, 0.06], on: 'sky' }, { at: [0.15, -0.28, -0.95], r: [0.07, 0.03], on: 'sky' }, { at: [0.02, -0.26, -0.96], r: [0.06, 0.05], on: 'sky' },
        { at: [-0.5, 0.01, -0.87], r: [0.36, 0.27], on: 'sky' }, { at: [0.54, 0.01, -0.84], r: [0.36, 0.27], on: 'sky' },
      ],
    },
  ],
};
export default notes;
