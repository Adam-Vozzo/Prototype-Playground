import type { Breed } from '../breed';

const fleece: Breed = {
  one: 'a Fleece',
  many: 'Fleeces',
  sort: 'GRAZER · WARM',
  tone: 'alive',
  text: 'Three and a half metres of wool with a face at one end. It lies in the drift until the drift gets up. Nobody has worked out whether the Fleeces make the snow here or the snow makes the Fleeces, and the Fleeces were asked. Before the Beat they stand in a ring with their faces inward, and there is always room in the middle.',
  diet: ['lint'],
  dread: ['fire', 'a fright in the herd'],
  weak: 'fire',
  answer: 'When it rears it is only going to push. Step to the side, or stop bothering the small one.',
  names: [
    'Marjoram', 'Big Tuesday', 'Aunt Bolster', 'Plenty', 'Mrs Overleaf', 'Old Dumpling', 'Quiet Hester', 'Settee', 'Agnes Two', 'Barrow',
    'Muffle', 'Goodnight', 'Lady Eiderdown', 'Porridge', 'Tilly Heap', 'Soft Harriet', 'Dunnock', 'Blanchette', 'Somebody Else', 'The Landing',
  ],
  histories: [
    'It has been skied down twice, once with permission.',
    'It was mapped, some years ago, as a hill. The hill is still on the map.',
    'It is afraid of nothing except the noise a door makes when it has made up its mind.',
    'A Nib spent a winter behind its left ear and still sends lint.',
    'It was combed once by someone in a hurry, and stood up, and left with the comb.',
    'It walks in its sleep, and the others go with it to be polite.',
    'It knows three people. It met them all on the same afternoon and has been thinking about it since.',
    'It has had eleven calves and lost none of them for longer than an hour.',
    'It lay down in a doorway one evening. They moved the door.',
    'It hums. Somebody wrote the tune down and it is now a hymn.',
  ],
  cares: { fleece: 1, nib: 0.4, teasel: 0.2, people: 0.4 },
  fights: true,
  slow: 240,
  spare: 0,
};
export default fleece;
