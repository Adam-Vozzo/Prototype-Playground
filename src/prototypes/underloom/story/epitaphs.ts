/**
 * One line on waking after coming undone, and one after a night's sleep. What killed you is remembered by whatever it was, so the line can
 * be exact. In turn, so that nobody reads the same one twice running.
 */
import type { Game } from '../game/types';
import { now } from './now';

/** By who did it: animals by species, bosses by name. */
const by: Record<string, string[]> = {
  nib: ['A Nib did that. We shan’t tell anyone'],
  shuttlejaw: ['You were eaten, mostly', 'It took you home first. That is manners', 'You have seen the pale place now. From the wrong side'],
  snips: ['Cut along the dotted line. You have a dotted line now', 'It started at the scarf'],
  heddle: ['It stepped over you with three of its feet', 'It has said sorry. It has no way of saying it, but it stood there'],
  beadle: ['You were asked to be quiet', 'Hush, it said, and then you did'],
  tangle: ['It only wanted to hold on to somebody', 'You were a very good knot, for a moment'],
  fleece: ['You were leaned on, by somebody asleep', 'It never knew you were there. It was quite warm'],
  teasel: ['You will be finding burrs for a week'],
  ermine: ['It was the bit of white that moved', 'It heard your feet. You had been so careful of your hat'],
  quill: ['Run over, by a house'],
  spinner: ['You were put by for later', 'She plucked, and you answered'],
  shears: ['Cut on the slant. You won’t hang straight for a day or two', 'It opened first. They always open first'],
  mordant: ['You have been fixed, as they say in the trade'],
  kermes: ['That is a very good red. People pay for that'],
  scald: ['Nobody took it off the heat'],
  grub: ['You are mostly wool. It was mostly hungry'],
  moth: ['It wanted your light. You were on the end of it'],
  tatter: ['You did something rude. You may never know what', 'They are very sorry it came to that. They bowed'],
  linkman: ['It was civil of him to show you the way'],
  verger: ['You were out after lights'],
  chorister: ['You were flat. All eight of them said so'],
  glim: ['Nibbled, by lamplight'],
  eel: ['You were shaken by the hand, by something that hasn’t any'],
  pike: ['You were the shiny thing', 'It had been wondering what was above the water. You were'],
  deckle: ['It was a paper cut. It was quite a lot of paper'],
  punch: ['There is a hole in you, and it is perfectly round'],
  kite: ['It thought that you had hold of the string'],
  filament: ['You completed the circuit. It is nice to finish something'],
  bristletail: ['It only came for the paste. You had some on you'],
  rubbing: ['You trod on a hem, in the middle of a dance'],
  snarl: ['It had hold of all your ends but one', 'You were tied to everything in the room, and then everything in the room moved'],
  carder: ['You have been combed. There isn’t a knot left in you', 'It thought you were tangled. It was only trying to help'],
  dowager: ['She has taken an end for the cloak. It was a good end', 'She stepped to the left. You stepped to the left'],
  tinea: ['She turned over'],
  murrey: ['That’s red. It doesn’t come out', 'You are a very bad brown'],
  provost: ['It heard you coming, and then it heard you stop', 'You were the loudest thing in the room, right up to the end'],
  treadler: ['She lifted one foot, and then she put it down', 'She did look sorry'],
  reader: ['It had read as far as that', 'You go left, it said. You went left'],
  snell: ['‘I beg your pardon,’ he said, and he meant it', 'He has folded your scarf, and put it where you’d see it'],
};
/** By what did it, when nobody did, or nobody with a name. */
const from: Record<string, string[]> = {
  beat: ['You were beside something. The word was under', 'You were pressed flat. It has come out very even', 'The bells did mention it', 'You are part of the pattern now. They have had to unpick a row', 'You had got one boot under'],
  fall: ['The floor was further than it looked', 'You went down very well. It was the last part', 'You let go, and then you looked', 'It was the same floor as last time. It remembers you', 'There was a ledge. You passed it'],
  burn: ['You caught', 'It started at the end of the scarf, and took an interest', 'You are made of thread. It is worth bearing in mind', 'You put yourself out, in the end, by running out'],
  shock: ['You conducted', 'You were standing in the wet end', 'It went in at the hook, and out at both boots', 'Your hat rang, by itself, for some time'],
  drown: ['The water got in', 'You breathed in. It’s only habit', 'A bell holds air for as long as it is the right way up', 'You were almost certain that was the way up'],
  cold: ['You sat down for a moment', 'You had stopped noticing. That is how it’s done', 'You were found with one hand out, as if there had been a stove'],
  bite: ['You were eaten, mostly', 'Somebody has had your middle'],
  claw: ['You came apart along the seam', 'It pulled the one thread that you’d rather it hadn’t'],
  slam: ['You were stood on', 'Something landed, and you were the place'],
  strike: ['You came undone', 'You were hit once more than you had meant to be'],
  throw: ['You looked up. It was very nearly in time', 'Somebody had finished with that, and threw it away'],
  pin: ['That was your own pin. It has been cleaned, and put back'],
  plunge: ['You were landed on, by somebody who had learned it off you'],
};
/** The first time, and some of the ones that people bring up. */
const nth: Record<number, string> = {
  1: 'You came undone. It turns out to be allowed',
  10: 'That is ten. Quillon has bought a second pencil',
  25: 'Twenty-five. Whoever does you up has got it down to four minutes',
  50: 'Fifty. There is more darn in you than sock',
  100: 'One hundred. Somebody has tied a very small bow',
};
/** What is said as you wake after dying of this. Without a full stop: it is a heading. */
export function epitaph(game: Game, cause: string): string {
  const { flags, story } = game.save,
    who = story?.died?.cause === cause ? (story.died.by ?? '') : '',
    times = flags.deaths ?? 1;
  // Quillon can only have bought a pencil once you know him.
  if (nth[times] && (times !== 10 || now(game).met('quillon'))) return nth[times];
  const list = by[who] ?? from[cause] ?? from.strike,
    key = 'epitaph.' + (by[who] ? who : cause);
  flags[key] = (flags[key] ?? 0) + 1;
  // Whatever has a name of its own is said first, and then what it did.
  const all = by[who] && from[cause] && !['strike', 'slam', 'claw', 'bite'].includes(cause) ? [...list, ...from[cause]] : list;
  return all[(flags[key] - 1) % all.length];
}

type Morning = [title: string, line: string];
const mornings: Morning[] = [
  ['Morning, or the word for it', 'Something has combed the dust into rows.'],
  ['You have been put back', 'The quilt is tucked in on the side you did not sleep on.'],
  ['The reed has been and gone', 'Every loose thing outside is a little to the left.'],
  ['You slept', 'So did whatever was walking about on the roof.'],
  ['Up', 'You dreamed of a room with no thread in it. There was nothing to hold.'],
  ['It is a quarter to', 'You have slept for eight hours, and it’s a quarter to.'],
  ['Awake', 'Somebody has polished your hat. You can see where they stopped.'],
];
/** Said once each, the first night after. The latest news first. */
const since: [string, Morning][] = [
  ['#row', ['Later', 'It is later than it was when you lay down. It never has been before.']],
  ['#truth', ['You slept', 'You dreamed about a basket. It was warm, and it was being carried.']],
  ['#treadler', ['You slept', 'Something went by underneath, on time.']],
  ['#provost', ['You slept', 'There was singing, a long way up. It kept you awake for nearly a minute.']],
  ['#dyer', ['You slept', 'You dreamed in brown. Then there was some more, and it was in colour.']],
  ['#carder', ['You slept', 'It was the quiet that woke you.']],
  ['#caught', ['You slept', 'One arm stayed up all night, holding on to something.']],
];
/** The heading and the line after a night's sleep. */
export function morning(game: Game): Morning {
  const n = now(game),
    { flags } = game.save,
    news = since.find(([e]) => n.is(e) && !flags['slept.' + e]);
  if (news) {
    // Anything older has been slept on as well.
    for (const [e] of since) if (n.is(e)) flags['slept.' + e] = 1;
    return news[1];
  }
  // After #row the hours go by.
  const all = n.is('#row') ? mornings.filter(([t]) => t !== 'It is a quarter to') : mornings;
  return all[(flags.nights ?? 0) % all.length];
}
/** For whoever reads them all through. */
export const epitaphs = { by, from, nth, mornings, since };
