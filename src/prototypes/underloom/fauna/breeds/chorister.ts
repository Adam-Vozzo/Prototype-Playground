import type { Breed } from '../breed';

const chorister: Breed = {
  one: 'a Chorister',
  many: 'Choristers',
  sort: 'BIRD · ONE NOTE',
  tone: 'alive',
  text: 'It has one note and has been told not to. Five of them make the whole scale, and they sit in order without being asked, the big low ones at one end. Startle one and it goes round, then rounder, and then it says it. Any string or door that is tuned to that note takes this as an instruction. Afterwards the bird puts both cuffs over its beak and looks at somebody else.',
  diet: ['dust'],
  dread: ['being asked who that was'],
  answer: 'run at one, or pick it up and let go',
  names: ['Ambrose', 'Low Edith', 'Tuppence', 'Ut', 'Pipkin', 'Canon Small', 'Breve', 'Dorcas', 'Second Treble', 'Mim', 'Hollis', 'The Late Alto', 'Fa', 'Gusset'],
  histories: [
    'It has held the same breath since the Rule came in. It has had others, but this is the one it thinks about.',
    'It was told off once by a Heddle, who had not noticed the difference between it and a hinge.',
    'It knows the whole tune. It can only prove one twenty-fourth of it.',
    'It once sang in its sleep and brought down a flight of stairs. Nobody was on them. It checks.',
    'It has a cousin who is a semitone. They do not sit together.',
    'It was a sleigh bell in its last life, or would like to have been.',
    'It has been blamed for a note that was not even in its range.',
    'It pulls its loose end when it is nervous. There used to be a good deal more of it.',
  ],
  cares: { chorister: 0.7, heddle: 0.3 },
  fights: false,
  slow: 20,
  spare: 3,
};
export default chorister;
