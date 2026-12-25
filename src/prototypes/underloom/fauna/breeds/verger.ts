import type { Breed } from '../breed';

const verger: Breed = {
  one: 'a Verger',
  many: 'Vergers',
  sort: 'OFFICER · WITH A LAMP',
  tone: 'threat',
  text: 'A junior Beadle. It has been given a lamp, and nobody will take it back.',
  diet: [],
  dread: ['noise'],
  weak: 'the back',
  answer: 'it sees; it does not listen',
  names: ['Somebody'],
  histories: ['Nothing is known about it yet.'],
  cares: { verger: 0.8, beadle: 0.9, people: 0.6 },
  fights: true,
  slow: 80,
  spare: 0,
};
export default verger;
