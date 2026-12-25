import type { Breed } from '../breed';

const moth: Breed = {
  one: 'a Moth',
  many: 'Moths',
  sort: 'DRIFTER · LOVES LAMPS',
  tone: 'alive',
  text: 'An eiderdown with a face, and no mouth in it. It ate once, before it had wings, and has been in love since. It will go to any light in the room and hold it, and the light gets dimmer, and the Moth takes this for being loved back. The dust off its wings puts things to sleep. Nobody has told it. Three on one brazier will put the brazier out.',
  diet: ['nothing, it has no mouth'],
  dread: [],
  answer: 'carry a light and it is yours; frighten it and mind the dust',
  names: ['Eider', 'Pillow', 'Soft Wilfred', 'Counterpane', 'Hush', 'Bolster', 'Second Blanket', 'Dimity', 'Forty Winks', 'Tog', 'Cousin Quilt', 'Drowse', 'Lampkin', 'Nap'],
  histories: [
    'It has been in love with eleven lamps. One of them was a window.',
    'It was on a child\'s bed once and still tucks in its corners.',
    'It followed a Linkman for nine days. He walked slower towards the end, so as not to lose it.',
    'It cannot tell a lamp from somebody holding a lamp, and is fond of them both.',
    'It once put a Beadle to sleep by being hit by it.',
    'The rings on its wings are to frighten birds. It painted them on friendly by mistake.',
    'It met its own reflection in a kettle, and they were very happy.',
    'It has never been cold. It assumes that nobody is.',
  ],
  cares: { moth: 0.3, linkman: 0.6 },
  fights: false,
  slow: 18,
  spare: 4,
};
export default moth;
