import type { Breed } from '../breed';

const linkman: Breed = {
  one: 'a Linkman',
  many: 'Linkmen',
  sort: 'HUNTER · CARRIES A LAMP FOR YOU',
  tone: 'threat',
  text: 'It lights you, very civilly, to where the others are. It keeps five paces ahead, stops when you stop, and holds the lamp low so that you can see your feet. Nobody has ever complained. In the dark it is a wig, a pair of gloves and good stockings, and you supply the rest yourself. By a second light there is no rest: it is a clothes-horse with somebody\'s livery hung on it, and it falls down.',
  diet: ['whoever follows'],
  dread: ['a second light, even another Linkman\'s'],
  weak: 'the hand that holds the lamp',
  answer: 'if the light walks at your speed, stop; then bring a light of your own',
  names: ['This Way', 'After You', 'Not Far Now', 'Mind the Step', 'Allow Me', 'Nearly There', 'Your Servant', 'No Trouble', 'Just Round Here', 'The Other James', 'Good Evening', 'Kindly', 'Obliged'],
  histories: [
    'It has never lost a guest. It can tell you where each of them is.',
    'It was left out one night to air. It is still waiting to be brought in.',
    'It has bowed to a coat on a nail, waited for the coat to go first, and waited until morning.',
    'It met another Linkman once on a narrow path. Each held up its lamp to be polite, and that was the end of both of them until it got dark.',
    'It trims the wick with its fingers. The gloves have nobody in them, so it does not mind.',
    'A moth followed it for nine days. It still leaves the glass open a little.',
    'Its stockings are not a pair. It turns the good one to the light.',
    'It once walked somebody all the way home by mistake.',
  ],
  cares: { moth: 0.4 },
  fights: true,
  slow: 160,
  spare: 0,
};
export default linkman;
