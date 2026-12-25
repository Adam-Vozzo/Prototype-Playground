import type { Breed } from '../breed';

const ermine: Breed = {
  one: 'an Ermine',
  many: 'Ermines',
  sort: 'PREDATOR · SWIMS IN LINT',
  tone: 'threat',
  text: 'It went into the lint after a Nib one winter and saw no reason to come out. Its eyes are sewn shut, neatly, and it does its hunting by feel: a running step carries twenty metres to it, a careful one five, and somebody standing still is furniture. On a bare floor it covers its face. Full, it may take you for wool and card you, and it does lovely work.',
  diet: ['whatever is walking about', 'anything dropped that wriggles'],
  dread: ['fire', 'bare boards'],
  weak: 'the pale palate, when it is up and has missed',
  answer: 'stand still when the lint moves, or get on something hard',
  names: [
    'Lady Carder', 'Drift', 'Counterpane', 'Miss Batting', 'Wadding', 'Bolster', 'Eiderdown', 'Quiet Ann', 'Tippet', 'Muff', 'The Curate',
    'Thistledown', 'Mrs Swansdown', 'Winceyette', 'Candlewick', 'Hush', 'Linsey', 'Second Winter', 'Cambric', 'Uncle Fluff', 'Whitework',
    'Collar', 'Noll', 'Powder',
  ],
  histories: [
    'It sewed its own eyes shut, and is said to have been pleased with the stitching.',
    'It carded a Fleece for a whole night. The Fleece still visits.',
    'It followed a dropped bobbin downhill for an hour.',
    'It came up under a party of nine and took a hat.',
    'It has been trodden on by everybody it has eaten.',
    'It was a fur collar for one season, and will not talk about it.',
    'It keeps every comb it has ever found, in order of size.',
    'It waited four days beside a coat stand.',
    'It crossed a kitchen floor once. Three people saw. It knows which three.',
  ],
  cares: { ermine: 0.3 },
  fights: true,
  slow: 110,
  spare: 0,
};
export default ermine;
