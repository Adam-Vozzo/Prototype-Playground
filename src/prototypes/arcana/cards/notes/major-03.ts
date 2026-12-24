import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The wheat leans closer. She can’t see her own feet.',
  notes: [
    {
      name: 'The hand on her knee',
      upright: 'She opens it, and waits, and a butterfly comes. Lovely things can’t be fetched.',
      reversed: 'Close it round a butterfly to keep it safe, and all you’ll have is dust on your fingers.',
      spots: [{ at: [0.2, -5, 3], r: [8, 7], on: 'e.handL.s' }],
    },
    {
      name: 'The crown of stars',
      upright: 'Twelve stars for the twelve signs. Her year has room for every kind of weather.',
      reversed: 'Twelve of them to keep lit, and one pair of hands.',
      spots: [{ at: [-0.5, 7, 9], r: [13, 9], on: 'crown.stars1' }],
    },
    {
      name: 'The sceptre',
      upright: 'The round world on a handle, carried like a wooden spoon. She rules by feeding things.',
      reversed: 'Help, held out like a sceptre. After a while it begins to feel like being managed.',
      spots: [{ at: [-0.6, 15, 4.5], r: [5.5, 7], on: 'rod' }, { at: [-0.5, -2, 3], r: [6, 9], on: 'rod' }],
    },
    {
      name: 'The pearls',
      upright: 'An oyster makes one by being patient with a bit of grit. She has a whole row.',
      reversed: 'Beautiful, and each one began as a sore point that nobody mentioned.',
      spots: [{ at: [-18, 248, -44], r: [21, 7] }],
    },
    {
      name: 'The Empress',
      upright: 'She looks straight at you and she isn’t in a hurry. You may sit down too.',
      reversed: 'Everybody’s mother, and nobody has asked her how she slept.',
      spots: [{ at: [0.1, 7.5, 6.8], r: [12, 10], on: 'e.face' }],
    },
    {
      name: 'The heart of Venus',
      upright: 'A shield in the shape of a heart, with the sign of Venus. Love is how she defends things.',
      reversed: 'Love, used as a shield. Nobody can complain while you’re being so very kind.',
      spots: [{ at: [-76, 96, 38], r: [31, 34] }],
    },
    {
      name: 'The pomegranate gown',
      upright: 'The High Priestess hangs these fruits on a curtain. Here they’re worn, and in season.',
      reversed: 'Every fruit on it was grown for somebody else. Pick one, and eat it yourself.',
      spots: [{ at: [0, 122, 36], r: [56, 52] }, { at: [-17, 215, -35], r: [34, 30] }, { at: [3.5, -5, -4], r: [12, 12], on: 'e.sleeveR' }, { at: [40, 205, -15], r: [26, 24] }],
    },
    {
      name: 'The cushions',
      upright: 'Upholstery, out of doors, on purpose. Comfort is part of how she works.',
      reversed: 'Plumped for everybody who visits. When did you last lean back on them?',
      spots: [{ at: [-98, 180, -36], r: [28, 34] }, { at: [-85, 225, -42], r: [34, 26] }, { at: [-118, 160, -25], r: [26, 42] }, { at: [-70, 145, 5], r: [48, 18] }, { at: [-36, 105, 25], r: [16, 40] }, { at: [-45, 170, 0], r: [26, 30] }],
    },
    {
      name: 'The stream',
      upright: 'It gives itself away over the edge all day long, and there is always more.',
      reversed: 'It can give like this because something upstream fills it. What fills you?',
      spots: [{ at: [112, 125, -115], r: [17, 58] }],
    },
    {
      name: 'The wheat',
      upright: 'Sown, weeded, watered and waited for. Plenty is mostly a matter of turning up.',
      reversed: 'Water it every hour and it rots from the bottom. Even wheat wants leaving alone.',
      spots: [{ at: [0, 40, 80], r: [130, 30] }, { at: [0, 5, 150], r: [120, 36] }, { at: [0, 15, 230], r: [120, 50] }, { at: [0, 42, 70], r: [420, 34] }],
    },
    {
      name: 'The wood',
      upright: 'Nobody planted it. Some growing gets done behind your back, in the dark, without a plan.',
      reversed: 'Very little grows in deep shade. Even love can stand in somebody’s light.',
      spots: [{ at: [132, 275, -255], r: [36, 80] }, { at: [66, 255, -166], r: [42, 40] }, { at: [175, 235, -240], r: [34, 60] }, { at: [-172, 300, -297], r: [28, 40] }, { at: [-105, 300, -240], r: [20, 40] }, { at: [130, 135, -160], r: [70, 50] }, { at: [0, 235, -280], r: [520, 75] }, { at: [0, 130, -200], r: [420, 48] }],
    },
    {
      name: 'The ripe sky',
      upright: 'Late summer, late afternoon. There’s time to enjoy this before you have to bring it in.',
      reversed: 'Not a drop of rain in it. A dry spell is weather, and weather moves on.',
      spots: [{ at: [230, 578, -811], r: [110, 36] }, { at: [24, 730, -834], r: [150, 60] }, { at: [0, 0.36, -0.93], r: [0.26, 0.14], on: 'sky' }, { at: [0, 0.2, -0.97], r: [0.26, 0.14], on: 'sky' }, { at: [0, 0.35, -0.95], r: [1.5, 0.35], on: 'sky' }],
    },
  ],
};
export default notes;
