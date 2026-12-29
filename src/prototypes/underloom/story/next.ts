/**
 * What somebody in town has noticed of the place that comes next on the road most people take (fate/goals.ts has the order). A sight or a
 * smell, never a way and never "go there", and each only once. Somebody with nothing else to say opens with it. Whoever has news of their own
 * calls it after you as you walk off (`asides` in people/talk.ts), so that one word with somebody is enough and nobody is kept standing for it;
 * a talk that ends in a question is left alone, and it waits for the next one.
 *
 * Stages that aren't here have somebody already, or are quiet on purpose:
 * - before Wray: Oakum and Hob miss her (people/lines.ts);
 * - the stitch caught: Quillon names the four places and Hob hears the Harness (voices/town.ts);
 * - the Dowager to the Catch, the pumps to Murrey, both pedals to the Treadler, the Reader to the last card, the Finisher to the hook:
 *   it is the next door, and nobody comes home in between;
 * - the hat to the Provost: Hob is up there himself, at the end of the table, and knows about the door;
 * - the name to the last row: Oakum has put two bowls out, and that is all that evening is for.
 */
import type { TalkLine } from '../game/types';
import { speaker, type Speaker } from '../people/talk';
import type { Now } from './now';
import { remember } from './folk';

const O = speaker('Mother Oakum'),
  Q = speaker('Quillon Tace'),
  H = speaker('Sexton Hob'),
  D = speaker('Madder');
export interface Next {
  id: string;
  who: Speaker;
  when(n: Now): boolean;
  lines: TalkLine[];
}
/** They have Wray's pin, and can't go up between two walls yet. Once the wood has woken there's nobody left in it who climbs like that. */
export const wood = (n: Now) => n.is('tacking') && !n.is('ladder') && !n.is('#tinea') && !n.is('#row');

export const nexts: Next[] = [
  {
    id: 'wood',
    who: 'quillon',
    when: wood,
    lines: [
      Q('I have nineteen slips about Mothwood, and for once they agree. Everybody there lives upstairs, and nobody has ever put in a stair.', 'think'),
      Q("So there is a knack to it. I've left a space on the page for the knack. It is tall, and rather narrow.", 'point'),
    ],
  },
  {
    id: 'grub',
    who: 'oakum',
    when: (n) => wood(n) && !n.is('#treadler'),
    lines: [
      O("I'd a little grub up my flue. It wasn't stuck. It had its back on one side and its feet on the other, and up it went, and slipped, and up it went.", 'think'),
      O("They're all out of Mothwood, that sort. They fret if they can't feel a wall.", 'nod'),
    ],
  },
  {
    id: 'scissors',
    who: 'hob',
    when: (n) => n.is('ladder') && !n.is('#dowager') && !n.is('#caught'),
    lines: [H("There's a pair of scissors going, up at the head of the Creel. One snip, and a long wait, and something comes down. I keep thinking that nobody's asked them to stop.", 'think')],
  },
  {
    id: 'vinegar',
    who: 'oakum',
    when: (n) => n.is('unpick') && !n.is('#dyer'),
    lines: [O("The washing's come in smelling of vinegar. That's the Dyeworks. Somebody down there has had the one pan on since the wet winter, and I know what that does to a pan.", 'sad')],
  },
  {
    id: 'black',
    who: 'madder',
    when: (n) => n.is('#dyer') && !n.is('#treadler') && !n.been('treadles'),
    lines: [D("I rinsed a brush down the drain in the square. I thought I knew all the blacks. There's another one down there, and it's water, and it's got lamps lit in it.", 'think')],
  },
  {
    id: 'pedals',
    who: 'quillon',
    when: (n) => n.is('plumb') && !n.is('#left') && !n.is('#right') && !n.is('#treadler'),
    lines: [Q('There are two treadles, a left and a right, and they are meant to take turns. Neither has had a turn since the light stopped. I had it filed under Dancing.', 'think')],
  },
  {
    id: 'cliff',
    who: 'quillon',
    when: (n) => n.is('toll') && !n.is('#reader'),
    lines: [Q('That cliff that flutters, up there, is all cards. I am told that one of them has me saying this on it. I am told it has the pause in.', 'whisper')],
  },
  {
    id: 'sheet',
    who: 'oakum',
    when: (n) => n.hands === 4 && !n.is('#truth'),
    lines: [O("There's that great roll down at the front, under the sheet. I've been asked to come and look at it any number of times, and I've always had something on the stove.", 'think')],
  },
];
const key = (x: Next) => `said.${x.who}.next-${x.id}`;
export const nextUp = (n: Now, who: string, room: string) =>
  room === 'selvage.town' ? nexts.find((x) => x.who === who && !n.save.flags[key(x)] && x.when(n)) : undefined;
/** What they have to say about it here, or nothing. From then on it is said. */
export function next(n: Now, who: string, room: string): TalkLine[] {
  const x = nextUp(n, who, room);
  if (!x) return [];
  n.save.flags[key(x)] = 1;
  return remember(n, who, 'next-' + x.id, x.lines);
}
