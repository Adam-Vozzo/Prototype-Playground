import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The same note again. You turn over in the dark.',
  notes: [
    {
      name: 'The trumpet',
      upright: 'One long note. You know at once whether it’s meant for you.',
      reversed: 'You’ve been telling everybody that it’s a ringing in your ears.',
      spots: [{ at: [0, -120, 8], r: [16, 14], on: 'trump' }, { at: [0, -55, 2], r: [10, 34], on: 'trump' }, { at: [0, -95, 4], r: [12, 26], on: 'trump' }],
    },
    {
      name: 'The flag',
      upright: 'A red cross on white: the old banner of the resurrection. What’s over can begin again.',
      reversed: 'A sign the size of a tablecloth, and here you are, still asking for a sign.',
      spots: [{ at: [-44, -26, 0], r: [40, 38], on: 'trump.flag' }],
    },
    {
      name: 'The flames in his curls',
      upright: 'Fire is this card’s element. A new idea sets light to the head first.',
      reversed: 'You smelt burning and put it out. It was an idea.',
      spots: [{ at: [18, 304, 12], r: [14, 14] }, { at: [-28, 300, 12], r: [12, 12] }, { at: [24, 284, 12], r: [10, 10] }],
    },
    {
      name: 'The angel',
      upright: 'Gabriel, most people say. He wakes them all at once, and he isn’t reading from a list.',
      reversed: 'He came to wake you, and you’ve started preparing your defence.',
      spots: [{ at: [0, 7, 6], r: [9, 10], on: 'a.face' }, { at: [-6, 290, 15], r: [30, 24] }, { at: [40, 212, 35], r: [40, 30] }, { at: [-40, 235, 25], r: [20, 16] }, { at: [-96, 280, -66], r: [52, 44] }, { at: [92, 290, -66], r: [52, 50] }],
    },
    {
      name: 'The woman',
      upright: 'Arms out to the sound, as you would greet somebody off a train.',
      reversed: 'She reaches, then stops to ask if she has earned it. Nobody had raised the question.',
      spots: [{ at: [1, 7, 4], r: [9, 10], on: 'w.face' }, { at: [84, 80, 15], r: [26, 56] }, { at: [44, 112, 15], r: [34, 14] }],
    },
    {
      name: 'The man',
      upright: 'Head back, hands lifted. It may be a prayer, or a very good stretch after all this time.',
      reversed: 'Going over the old charges again, from the top. They were dropped years ago.',
      spots: [{ at: [0, 8, 1], r: [9, 10], on: 'm.face' }, { at: [-72, 62, 22], r: [26, 44] }, { at: [-44, 88, 20], r: [22, 24] }],
    },
    {
      name: 'The family far off',
      upright: 'Three more of them, waking in just the same way. This isn’t happening only to you.',
      reversed: 'Others are up already. Not one of them has managed it gracefully.',
      spots: [{ at: [57, 66, -326], r: [18, 26] }, { at: [33, 58, -326], r: [12, 20] }, { at: [-34, 72, -326], r: [20, 26] }, { at: [72, 30, -326], r: [24, 16] }, { at: [-64, 30, -326], r: [24, 16] }],
    },
    {
      name: 'The child',
      upright: 'Seen from the back, both arms up. The newest part of you never doubted it would be called.',
      reversed: 'The youngest you, still waiting to hear that it wasn’t their fault. You could say so.',
      spots: [{ at: [-4, 69, 34], r: [22, 20] }, { at: [-3, 40, 32], r: [28, 16] }, { at: [-30, 57, 14], r: [14, 24] }, { at: [28, 57, 14], r: [14, 24] }],
    },
    {
      name: 'The coffins',
      upright: 'Stone boxes, afloat. The thing that held you down turns out to be a boat.',
      reversed: 'It fits you perfectly by now. That’s no reason to go on lying in it.',
      spots: [{ at: [-2, 10, 66], r: [70, 18] }, { at: [-80, 8, 40], r: [50, 24] }, { at: [80, 8, 40], r: [50, 24] }],
    },
    {
      name: 'The ice',
      upright: 'It has been a very long winter. If you listen, you’ll hear it drip.',
      reversed: 'You put something on ice, back then. It hasn’t gone off.',
      spots: [{ at: [178, 40, -1097], r: [90, 50] }, { at: [362, 42, -990], r: [70, 70] }],
    },
    {
      name: 'The clouds',
      upright: 'The call comes out of a grey cloud. It often does.',
      reversed: 'You’re waiting for it to clear before you answer. The trumpet works in any weather.',
      spots: [{ at: [-104, 184, 5], r: [50, 34] }, { at: [104, 195, -5], r: [46, 40] }, { at: [12, 585, -272], r: [150, 80] }, { at: [-155, 465, -305], r: [80, 90] }, { at: [210, 460, -300], r: [70, 50] }],
    },
    {
      name: 'The sea',
      upright: '“And the sea gave up the dead which were in it.” Nothing was lost, only under.',
      reversed: 'Flat and cold, and it does rock you nicely. That is how the years go by.',
      spots: [{ at: [-4, 0, 160], r: [160, 44] }, { at: [-6, 0, 240], r: [160, 50] }, { at: [0, 0, -300], r: [300, 30] }],
    },
  ],
};
export default notes;
