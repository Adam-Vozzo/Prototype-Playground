import type { Breed } from '../breed';

const scald: Breed = {
  one: 'a Scald',
  many: 'Scalds',
  sort: 'DRIFTER · FULL OF STEAM',
  tone: 'use',
  text: 'A held breath in a pudding cloth. Hot, it goes up. As it cools it comes down again, and is upset about it, and that is rain. Then it is a damp rag on two curtain weights until it finds a fire to sit by. It will bear your weight for two seconds and no longer. What comes out is scalding on the way past and wet by the time it lands, so fires underneath one go out.',
  diet: ['steam'],
  dread: ['pins', 'cold floors'],
  weak: 'anywhere; stand back',
  answer: 'two seconds on top, then be somewhere else',
  names: ['Mrs Dumpling', 'Suet', 'Kettleby', 'Phew', 'Bated', 'Plum', 'Duff', 'Huffkin', 'Wednesday Wash', 'Old Puffer', 'Hessop', 'Spotted Richard', 'Copper', 'Simmer'],
  histories: [
    'It has been up the Steam Lift two hundred times. It counts them out loud, which is how it comes down.',
    'It was tied off by a dyer called Flaunders, who used a knot he could not undo.',
    'It is holding its breath until somebody apologises. Nobody remembers what for, including it.',
    'It once held two Snips for a second and a half and has told everybody it was three seconds.',
    'It cried over a brazier in the Drying Loft and was thanked for it, and has never understood why.',
    'The patch is from a petticoat. It is the best cloth in it, and the first to be shown to visitors.',
    'It thinks clouds are very old Scalds who stayed calm.',
  ],
  cares: { scald: 0.4 },
  fights: false,
  slow: 30,
  spare: 2,
};
export default scald;
