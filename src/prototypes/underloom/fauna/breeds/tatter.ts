import type { Breed } from '../breed';

const tatter: Breed = {
  one: 'a Tatter',
  many: 'Tatters',
  sort: 'FOLK · TRADES',
  tone: 'use',
  text: 'A small person in rags of a better cloth than yours, looking at you through a coat button. The button has four holes and there are two eyes, and which holes they are in is a matter of opinion. It grows mushrooms, minds Grubs, and has a price for everything in some other thing. What one of them saw you do, it will walk half a mile to tell another. Watch the ends of the knot.',
  diet: ['mushrooms'],
  dread: ['the dark between the lights'],
  answer: 'what one saw, it has to tell; until then it is only one Tatter',
  names: [
    'Brocatelle', 'Little Damask', 'Pilling', 'Remnant', 'Mrs Selvedge', 'Half-Yard', 'Bombazine', 'Frieze', 'Old Fustian', 'Dimity', 'Grogram', 'Offcut',
    'Paduasoy', 'Second Hand', 'Swansdown', 'Tiffany Ends', 'Linsey', 'Woolsey', 'Shoddy', 'Baize', 'Mister Mungo', 'Cretonne', 'Nankeen', 'Ticking',
    'Holland', 'Sarsenet', 'Drugget', 'Calico Joe',
  ],
  histories: [
    'It swapped a spoon for a button, the button for a coat, and the coat for a spoon. It regards this as the best week of its life.',
    'Its left shoe is older than its right by a generation.',
    'It has been owed a mushroom since the spring and brings it up.',
    'It wears a cuff from a coronation. It was not asked to the coronation.',
    'It followed a light once and came back, and will not say how far it got.',
    'It has sold the same thimble four times. The thimble keeps walking back.',
    'It has two names, and has been offered a good price for one of them.',
    'It taught a Grub to come when called. The Grub comes when it likes, but it likes to.',
    'It looks out of the bottom two holes on Sundays. Nobody has told it which day is Sunday.',
    'It keeps its needle very clean and has never used it. It would like you to know both of these things.',
  ],
  cares: { tatter: 1, grub: 0.5 },
  fights: true,
  tells: true,
  slow: 90,
  spare: 1,
};
export default tatter;
