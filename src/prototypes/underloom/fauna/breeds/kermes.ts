import type { Breed } from '../breed';

const kermes: Breed = {
  one: 'a Kermes',
  many: 'Kermes',
  sort: 'PREY · SITS STILL',
  tone: 'use',
  text: 'Red, round and in no hurry. It sits on the wall and hopes to be taken for a pincushion, which has worked so well that two of them have pins in. Knock one and it swells up and pops. What is left is good to eat, the rest is the best red in the Dye Works, and the smell brings Mordants from the far end of the building. It moves when nobody is looking. It has never been seen to arrive.',
  diet: ['the wall'],
  dread: ['Mordants', 'being mistaken for a pincushion'],
  answer: 'pick it up, and throw it where you want the Mordants to be',
  names: ['Pim', 'Cherry', 'Button', 'Mrs Grain', 'Bobble', 'Quarter Past', 'Dot', 'Carmine', 'Plum', 'The Other One', 'Ruddle', 'Pudding'],
  histories: [
    'It has been in the same place for a year, as far as anybody can prove.',
    'It takes six hundred Kermes to dye one coat. This one was number six hundred and one.',
    'The pin was put in by a seamstress who sat down with her mending and did not look closely.',
    'It was carried right through the Dye Works in a hat. It speaks of it as its travels.',
    'It is not shy. It thinks that you are.',
    'It smells of jam and pennies. It cannot smell itself, and wonders why people come.',
    'Eight of them live on the wall. They have never all been counted twice in the same place.',
  ],
  cares: { kermes: 0.5 },
  fights: false,
  slow: 25,
  spare: 4,
};
export default kermes;
