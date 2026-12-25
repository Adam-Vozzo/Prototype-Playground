import type { Breed } from '../breed';

const shears: Breed = {
  one: 'a Shears',
  many: 'Shears',
  sort: 'HUNTER · FROM ABOVE',
  tone: 'threat',
  text: "One of the Dowager's daughters, in full mourning since before anybody died. It circles, then it stops circling. What stands on its feet it takes by whatever comes first; what is already dangling it takes by the scarf, quite gently, and lets go of higher up. Ring a bell, or let something die, and it will come down, bow, and put its wings up until the thing has been done properly.",
  diet: ['what it has dropped'],
  dread: ['fire'],
  weak: 'the pivot, while its head is down',
  answer: 'its shadow gets there first',
  names: [
    'Bereft', 'Miss Crape', 'Second Thursday', 'Condolence', 'Aunt Veil', 'Bombazine', 'Not-At-All', 'The Younger Miss', 'Lily', 'Kindly Omit', 'Jet',
    'Widow-To-Be', 'Sincerely', 'Dearly',
  ],
  histories: [
    'It has been to four hundred funerals and caused sixty.',
    'It wears white cuffs for the crying. They have never been washed and have never needed it.',
    'It once carried a Quill for an hour, because neither of them knew how to end it.',
    'It keeps a black-edged card for each thing it has dropped. The cards say "with regret".',
    'It can stand on one leg for a day. It has never said what is wrong with the other.',
    'Nibs have asked it to do them again. It has pretended not to hear.',
    'It was engaged to a pair of pinking shears. It does not discuss the edge he left.',
  ],
  cares: { shears: 0.8, snips: 0.2 },
  fights: true,
  slow: 120,
  spare: 0,
};
export default shears;
