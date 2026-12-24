import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The dancing goes on. No one has said your name.',
  notes: [
    {
      name: 'The bouquets',
      upright: 'Held up as high as they’ll go, so that you can spot them from the road.',
      reversed: 'Their arms are getting tired. They’ve been waiting for you to believe it.',
      spots: [{ at: [8, 129, -120], r: [14, 11] }, { at: [0.2, -15.2, -9.1], r: [14, 16], on: 'posy0' }],
    },
    {
      name: 'The woman in blue',
      upright: 'A bouquet in each hand. She hasn’t kept a flower for herself, and hasn’t noticed.',
      reversed: 'She has been waving for some time. You looked behind you to see who it was for.',
      spots: [{ at: [-3.9, 0, 9.4], r: [15, 17], on: 'b.crown' }, { at: [3.8, -1, 13.8], r: [26, 45], on: 'b.wrap' }],
    },
    {
      name: 'The woman in red',
      upright: 'Crowned with flowers, like her friend. At this party there’s no head of the table.',
      reversed: 'One hand is up for the crowd. Ask her later what the other one was saying.',
      spots: [{ at: [3.9, 8.3, 3.8], r: [15, 16], on: 'r.skull' }, { at: [3.7, -8, 15], r: [24, 43], on: 'r.wrap' }],
    },
    {
      name: 'The red bows',
      upright: 'Somebody tied these by hand. It takes ten minutes and it means you’re expected.',
      reversed: 'Tied for a day that went by without a word. They’re still tied.',
      spots: [{ at: [-72, 300, 14], r: [14, 18] }, { at: [75, 297, 14], r: [16, 18] }, { at: [84, 270, 13], r: [9, 16] }, { at: [-68, 274, 8], r: [9, 16] }],
    },
    {
      name: 'The garland',
      upright: 'Grapes, roses and vine leaves: the good of the whole year, hung where you walk in.',
      reversed: 'It’s up already. Nobody will ask what you did to deserve it.',
      spots: [{ at: [3, 251, -37], r: [51, 28] }, { at: [55, 270, -24], r: [23, 25] }, { at: [-55, 270, -23], r: [20, 29] }, { at: [70, 282, -9], r: [15, 19] }],
    },
    {
      name: 'The bridge',
      upright: 'A small bridge over the moat. Whoever built it wanted people to come across.',
      reversed: 'It’s a very short bridge. You’ve spent the evening at this end of it.',
      spots: [{ at: [91, 24, -223], r: [14, 12] }, { at: [117, 28, -173], r: [13, 15] }],
    },
    {
      name: 'The dancers',
      upright: 'They started without you, which is how good parties work. Late is fine.',
      reversed: 'From out here they all seem to know the steps. Half of them don’t.',
      spots: [
        { at: [111, 23, -430], r: [20, 24] },
        { at: [140, 66, -236], r: [17, 22] },
        { at: [-62, 55, -36], r: [20, 11] },
        { at: [50, 38, -237], r: [13, 19] },
        { at: [-44, 25, -201], r: 14 },
      ],
    },
    {
      name: 'The four staves',
      upright: 'Four posts make a room, and this one has no door to knock at.',
      reversed: 'There’s no rope across it and no list of names. You stopped at the edge by yourself.',
      spots: [
        { at: [-74, 187, 10], r: [8, 65] },
        { at: [-49, 186, -23], r: [8, 69] },
        { at: [51, 186, -22], r: [8, 69] },
        { at: [77, 187, 10], r: [8, 65] },
        { at: [-74, 77, 10], r: [10, 55] },
        { at: [-49, 70, -23], r: [9, 49] },
        { at: [51, 70, -21], r: [9, 49] },
        { at: [78, 77, 10], r: [10, 55] },
        { at: [-73, 322, 11], r: [13, 27] },
        { at: [0.133, 0.228, -0.965], r: [0.024, 0.044], on: 'sky' },
        { at: [51, 307, -26], r: [12, 25] },
        { at: [-49, 307, -22], r: [10, 25] },
      ],
    },
    {
      name: 'The castle',
      upright: 'Thick walls, red roofs: somewhere to go home to when the flowers are down.',
      reversed: 'You know which window is yours, and you still call it “their house”.',
      spots: [{ at: [18, 138, -446], r: [40, 50] }, { at: [0, -0.167, -0.986], r: [0.33, 0.077], on: 'sky' }],
    },
    {
      name: 'The open terrace',
      upright: 'This space at the front has been left free. It’s for whoever arrives next.',
      reversed: 'Petals on the stones, and one set of footprints going back and forth.',
      spots: [{ at: [2, 22, 88], r: [90, 38] }, { at: [0, -0.603, -0.798], r: [1.38, 0.405], on: 'sky' }],
    },
    {
      name: 'The yellow sky',
      upright: 'Yellow from edge to edge, like the inside of a good day.',
      reversed: 'The light is going. It would be a pity to spend all of it making up your mind.',
      spots: [{ at: [0.005, 0.248, -0.969], r: [0.129, 0.089], on: 'sky' }, { at: [0, 0.283, -0.959], r: [1.6, 0.367], on: 'sky' }],
    },
  ],
};
export default notes;
