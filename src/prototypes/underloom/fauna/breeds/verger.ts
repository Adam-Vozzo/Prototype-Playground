import type { Breed } from '../breed';

const verger: Breed = {
  one: 'a Verger',
  many: 'Vergers',
  sort: 'OFFICER · WITH A LAMP',
  tone: 'threat',
  text: 'A junior Beadle. It was issued a lamp instead of ears, and sees what the lamp falls on and nothing else at all: you may shout behind it. The slippers are forty sizes too big on purpose. Without the lamp it goes about patting the air where its head was, and apologising to furniture.',
  diet: [],
  dread: ['the dark'],
  weak: 'the back, which it cannot light',
  answer: 'it sees; it does not hear. Stay out of the light, get behind it, or walk off',
  names: ['Under-Verger Tansy', 'Master Glimmer', 'Little Tuttle', 'Sidesman Bodge', 'Young Snuffle', 'Brother Wick', 'Miss Peer', 'Acolyte Blinks'],
  histories: [
    'It has been on probation since before the roof went.',
    'It once arrested its own shadow and held it for a fortnight.',
    'It was promoted and then quietly demoted when nobody could find the form.',
    'It reads the same notice every round, in case it has changed.',
    'It dropped the lamp once and stood still until somebody brought it back, which took a season.',
    'It hums, very badly, when it is sure no Beadle is near.',
  ],
  cares: { verger: 0.8, beadle: 0.9, people: 0.6 },
  fights: true,
  slow: 80,
  spare: 0,
};
export default verger;
