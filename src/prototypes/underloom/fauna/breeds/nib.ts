import type { Breed } from '../breed';

const nib: Breed = {
  one: 'a Nib',
  many: 'Nibs',
  sort: 'PREY · LINT GRAZER',
  tone: 'alive',
  text: 'A thimble on two feet, with somebody worried inside. It eats lint, and will carry a tuft it cannot finish until it forgets which of them is the tuft. When one squeaks they all look the same way. The one who squeaked is usually right.',
  diet: ['lint'],
  dread: ['fire'],
  names: [
    'Pell', 'Tuppence', 'Dab', 'Hemlet', 'Ort', 'Purl', 'Tansy', 'Nubbin', 'Mote', 'Crumb', 'Selvy', 'Little Gather', 'Fennet', 'Pocket',
    'Thrum', 'Snood', 'Bias', 'Wick', 'Spare', 'Tack', 'Ruche', 'Odd', 'Gusset', 'Dibs', 'Placket', 'Mim', 'Tatters', 'Second Purl',
  ],
  histories: [
    'It was third in line for its hole, and is now first, and does not discuss it.',
    'It once hid inside a real thimble for two days and was very nearly happy.',
    'It has been counted twice this week, by different animals.',
    'It keeps a crumb of blue lint it will not eat.',
    'It was carried to a den once and put down again. Nobody has explained this to it.',
    'It believes the Heddle is weather.',
    'It is the oldest here. It is four months old.',
    'It can hear a jaw open through a wall, and wishes it could not.',
    'It once stood its ground. The ground was sold shortly after.',
  ],
  cares: { nib: 0.45, heddle: 0.8 },
  fights: false,
  slow: 14,
  spare: 4,
};
export default nib;
