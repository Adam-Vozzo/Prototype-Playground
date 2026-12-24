import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Snow has filled in the footprints that led up here.',
  notes: [
    {
      name: 'The star in the lantern',
      upright: 'Six points, the seal of Solomon: what’s above and what’s below, in one small light.',
      reversed: 'Still burning, and you’ve turned it so that nobody but you can see.',
      spots: [{ at: [0.2, -21.4, 8.3], r: [5.5, 5], on: 'lantern' }],
    },
    {
      name: 'The lantern',
      upright: 'Held out for whoever climbs up after him. It says: where I am, you can be too.',
      reversed: 'From below it looks like a light in a house where nobody comes to the door.',
      spots: [{ at: [0.4, -10.5, 8], r: [10, 3.5], on: 'lantern' }, { at: [0, -21, 8], r: [12, 15], on: 'lantern' }, { at: [1, -4, 0], r: [8, 7], on: 'h.handR.s' }],
    },
    {
      name: 'The bowed head',
      upright: 'Eyes lowered. He came all this way up for the view, and it turned out to be inside.',
      reversed: 'Eyes shut, so that he needn’t notice who has come to fetch him.',
      spots: [{ at: [1.9, 11, 6], r: [7, 7], on: 'h.face' }],
    },
    {
      name: 'The white beard',
      upright: 'White as the ground. An answer like his takes years, and he let it.',
      reversed: 'It grew while he waited for someone to ask. Nobody knew that he was up here.',
      spots: [{ at: [2, 3, 6], r: [7.5, 7], on: 'h.beard' }],
    },
    {
      name: 'The staff',
      upright: 'Gold, plain, and taller than he is. What he has learned is there to be leaned on.',
      reversed: 'He leans on it because there’s nobody else up here to lean on.',
      spots: [{ at: [-0.5, 28, 3.6], r: [9, 17], on: 'staff' }, { at: [1, -4, 0], r: [7, 7], on: 'h.handL.s' }, { at: [-1, -60, 2], r: [10, 48], on: 'staff' }, { at: [-1, -140, 2], r: [9, 50], on: 'staff' }, { at: [-1, -215, 2], r: [9, 40], on: 'staff' }],
    },
    {
      name: 'His feet',
      upright: 'Side by side, in the snow. He has stopped, which is harder than climbing.',
      reversed: 'Cold feet. He’d tell you it was the snow.',
      spots: [{ at: [-6, 15, 28], r: [15, 8] }, { at: [-32, 16, 8], r: [14, 8] }],
    },
    {
      name: 'The grey cloak',
      upright: 'Grey, for going unnoticed. Being quiet takes some protection.',
      reversed: 'It used to be for the cold. Now it’s for the people.',
      spots: [{ at: [32, 180, 37], r: [28, 80] }, { at: [4, 285, 28], r: [28, 26] }, { at: [-6, 225, 37], r: [30, 32] }, { at: [-54, 262, -6], r: [22, 24] }, { at: [2, 90, 20], r: [32, 75] }, { at: [38, 75, 35], r: [22, 60] }],
    },
    {
      name: 'The summit',
      upright: 'The top, at last. It’s a good place to think, and nobody has ever lived here.',
      reversed: 'He came up to get away from the noise. Now it is very, very quiet.',
      spots: [{ at: [-5, -14, 55], r: [55, 26] }, { at: [0, -30, 60], r: [85, 34] }, { at: [-60, -35, 5], r: [50, 35] }],
    },
    {
      name: 'The other peaks',
      upright: 'Others have climbed those. At night, one summit can see the light on the next.',
      reversed: 'Neighbours, near enough to wave at, and not a “good evening” between them.',
      spots: [{ at: [185, -66, -307], r: [60, 50] }, { at: [-162, -110, -582], r: [90, 60] }, { at: [30, -95, -582], r: [1200, 75] }],
    },
    {
      name: 'The empty dusk',
      upright: 'Not much to look at up here. At last you can hear what you think.',
      reversed: 'Empty in every direction. Space does you good, until it starts to echo.',
      spots: [{ at: [0.25, 0.238, -0.94], r: [0.07, 0.07], on: 'sky' }, { at: [0.22, 0.33, -0.917], r: [0.12, 0.1], on: 'sky' }, { at: [0.107, 0.36, -0.93], r: [0.24, 0.14], on: 'sky' }, { at: [0.107, 0.08, -0.99], r: [0.26, 0.22], on: 'sky' }, { at: [0.1, 0.25, -0.95], r: [1.5, 0.4], on: 'sky' }],
    },
  ],
};
export default notes;
