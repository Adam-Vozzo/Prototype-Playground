/**
 * The first thing somebody says on top of the rest when a stranger has got there far too early, with a hook and nothing else, or so late
 * that they jingle. One line or two for each region and each person who can be found in it. Heard once.
 */
import { speaker } from '../people/talk';
import type { TalkLine } from '../game/types';
import type { Now } from './now';
import { twoOf } from './truth';

/** How the hero looks to somebody who has never seen them: with nothing, with everything, or like anybody else. */
export const kit = (n: Now): 'bare' | 'full' | null =>
  n.hands >= 3 || n.save.stitches.length >= 8 ? 'full' : !n.hands && !n.is('#caught') && n.save.stitches.length <= 1 ? 'bare' : null;

const T1 = speaker("The Ha'penny Three"),
  T2 = speaker('Third Button Down', 'mid'),
  T3 = speaker('The Hem', 'low'),
  W = speaker('Teasel Wray'),
  Q = speaker('Quillon Tace'),
  L = speaker('Pim Latchet'),
  D = speaker('Madder', 'whisper'),
  H = speaker('Sexton Hob'),
  S = speaker('Mr Snell');
type Two = { bare?: TalkLine[]; full?: TalkLine[] };
/** By person, then by region. */
const said: Record<string, Record<string, Two>> = {
  wray: {
    drifts: {
      bare: [W("You've come out here with one hook and a scarf. I've had washing go past better equipped.", 'think')],
      full: [W("You've more hanging off you than my line on a Monday. And you come to us last. Everybody does. It looks like nothing, from the front.", 'nod')],
    },
  },
  threes: {
    drifts: {
      bare: [T1('You have come all this way with nothing on. About the person, we mean. A customer with nothing is a customer with room.', 'offer')],
      full: [T2('We heard you jingling. We thought it was the rest of the flock.')],
    },
    creel: {
      bare: [T1('You have nothing at all. That is a very good start. We started with a coat.', 'nod')],
      full: [T1('You have everything already. We shall have to sell you something you have got.', 'think'), T2("We've done that before.")],
    },
    moth: {
      bare: [T1('You walked in here, in the dark, with nothing? On purpose?', 'think'), T2('We did. We held hands.')],
      full: [T1('You have been everywhere else first. People do that. They see that there are no lamps, and think that we are shut.')],
    },
    dye: {
      bare: [T1('That is a very clean scarf. We give it until the end of this sentence.', 'point')],
      full: [T1('That is every colour we do. You have got it all on at once.', 'think'), T3('It suits them.')],
    },
    harness: {
      bare: [T1('You have nothing on you that makes a noise. Keep it like that.', 'whisper')],
      full: [T1('This customer is wearing a percussion section.', 'whisper')],
    },
    treadles: {
      bare: [T1('You would like something for holding your breath. We have nothing for that. Our advice is to breathe in.', 'nod')],
      full: [T1('You have left the bottom until last. Everybody does. It is downhill.'), T3('I came to it first.')],
    },
    cards: {
      bare: [T1('It says here that you have one hook, one scarf and no idea. We thought that was rude.', 'whisper'), T2('We have crossed out the scarf.')],
      full: [T1('It says here that you have everything. We are to look disappointed.'), T3('I am disappointed.')],
    },
    crown: {
      bare: [T1('You have nothing on you that would attract it. We say that as people who are a chimney.', 'nod')],
      full: [T1('Everything that you have on is metal.', 'think'), T2("We're only saying. There's a cloud.")],
    },
    roll: {
      bare: [T1('Nobody gets in here with nothing. We are going to pretend we have not seen you, and you had better do the same.', 'whisper')],
      full: [T1('You have been to all of our branches.', 'nod'), T3("I've a blister, from being all of our branches.")],
    },
  },
  quillon: {
    creel: { bare: [Q("You have come with one hook to a place where ten thousand people couldn't find a use for one. I find that rather encouraging.", 'think')] },
    cards: {
      bare: [Q("There's a card that says you got here with nothing but a hook. Somebody has put a small exclamation mark after it. I have been through nine drawers, and it's the only one.", 'point')],
      full: [Q('I looked up what you are carrying. It goes on to a second card.', 'think')],
    },
  },
  pim: {
    creel: { bare: [L("You got up here with just a hook? That's how I did it. Only I hadn't a hook.", 'laugh')], full: [L("You've got all the gear, haven't you. I've got spit.", 'laugh')] },
    harness: { bare: [L("You haven't got ANYTHING. I love that. What are you going to do when you fall off?", 'laugh')], full: [L("With all that on, you don't need a stair. I'm not jealous. It's a good stair.", 'think')] },
    crown: { full: [L("You've done everything else, haven't you. You've got the look. I was going to do this one last, only I did it first.", 'think')] },
  },
  madder: {
    dye: {
      bare: [D('You came in past all that with no gloves on.', 'think'), D('I never had gloves either. I expect you can tell.')],
      full: [D("You've been everywhere. There's a bit of everywhere on my floor now. I don't mind. It's nice to see it.")],
    },
  },
  hob: {
    harness: {
      bare: [H("You came up past the lot of them with a hook and a scarf. I'd have stopped you. I'd have been quite right to, and I'm glad I wasn't on.", 'think')],
      full: [H("You've been all round it, and come to us last. That's sensible. It's the stairs.", 'nod')],
    },
  },
  snell: {
    dye: {
      bare: [S("You've come up here with one hook and no coat. I do admire that. I've never gone anywhere without the case.", 'nod')],
      full: [S("You’ve a fine collection of tools. I could hear them when you sat down.", 'nod')],
    },
    treadles: { full: [S("You’ve left the Treadler until last. I always do as well. She is much the nicest of them.", 'think')] },
  },
};
/** What they say about it here, or nothing. `heard` marks it as said. */
export function strange(n: Now, who: string, room: string): TalkLine[] {
  const region = room.split('.')[0],
    k = kit(n),
    key = `said.${who}.strange-${region}`,
    lines = k && !n.save.flags[key] && said[who]?.[region]?.[k];
  if (!lines) return [];
  n.save.flags[key] = 1;
  // One of the Three may be out.
  return twoOf(n) ? lines.filter((l) => l.who !== 'The Hem') : lines;
}
/** For the checks. */
export const strangers = said;
