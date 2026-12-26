import type { Breed } from '../breed';

const beadle: Breed = {
  one: 'a Beadle',
  many: 'Beadles',
  sort: 'OFFICER · OF NOTHING',
  tone: 'threat',
  text: 'A bell that learned to disapprove. It walks its round and minds nobody, so long as nobody makes a sound. Then it minds that one person very much. It rings its own head for assistance. When it strikes the floor, the floor passes it on to everybody standing there; the blow has never learned to jump. The bylaws it enforces were repealed, loudly, which it also objected to.',
  diet: [],
  dread: ['noise'],
  weak: 'the back; and three good drops on the bell, though not all at once',
  answer: 'the slam runs along the floor. Be off the floor',
  names: [
    'Constable Hush', 'Ambrose Mute', 'Warden Pock', 'Brother Clapper', 'Mister Quietly', 'Sergeant Lull', 'Verger Doom', 'Deputy Shh',
  ],
  histories: [
    'It was cast for a church that was never built, and has been looking for the congregation.',
    'It once silenced a whole market. The market apologised.',
    'It wrote itself up for snoring.',
    'It rang on the wrong floor, years ago, and four hundred people went home early.',
    'It keeps a list of noises. The hero of the list is a door.',
    'It was struck by lightning and found it unnecessarily loud.',
  ],
  cares: { beadle: 0.7, people: 0.7 },
  fights: true,
  slow: 90,
  spare: 0,
};
export default beadle;
