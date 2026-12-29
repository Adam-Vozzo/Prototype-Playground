/**
 * What somebody in town knows of the next place on the road. A spare moment after a conversation is enough to hear it once.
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
      Q('In Mothwood the Case-Makers climb straight up walls.', 'think'),
      Q('Ask them to teach you. I have nineteen reports of upstairs rooms and not one of a stair.', 'point'),
    ],
  },
  {
    id: 'grub',
    who: 'oakum',
    when: (n) => wood(n) && !n.is('#treadler'),
    lines: [
      O('A grub from Mothwood climbed my chimney with its back against one wall and its feet against the other.', 'think'),
      O('Find the Case-Makers in Mothwood, love. They know how to climb like that.', 'nod'),
    ],
  },
  {
    id: 'scissors',
    who: 'hob',
    when: (n) => n.is('ladder') && !n.is('#dowager') && !n.is('#caught'),
    lines: [H('There’s someone with scissors guarding the loose stitch at the top of the Creel.', 'think'), H('Get past her scissors to catch it. There’s a long wait between snips.', 'point')],
  },
  {
    id: 'vinegar',
    who: 'oakum',
    when: (n) => n.is('unpick') && !n.is('#dyer'),
    lines: [O('Master Murrey is down in the Dyeworks. Ask him to let the loom go.', 'sad'), O('You’ll know the place by the smell of vinegar. Even the clean washing has it.', 'think')],
  },
  {
    id: 'black',
    who: 'madder',
    when: (n) => n.is('#dyer') && !n.is('#treadler') && !n.been('treadles'),
    lines: [D('The Treadler is below the Dyeworks, under water.', 'think'), D('Follow the lamps down to her. I thought I knew every shade of black until I saw that water.', 'point')],
  },
  {
    id: 'pedals',
    who: 'quillon',
    when: (n) => n.is('plumb') && !n.is('#left') && !n.is('#right') && !n.is('#treadler'),
    lines: [Q('Free the left and right pedals to reach the Treadler.', 'think'), Q('They used to take turns. I had them filed under Dancing.', 'nod')],
  },
  {
    id: 'cliff',
    who: 'quillon',
    when: (n) => n.is('toll') && !n.is('#reader'),
    lines: [Q('Find the Reader up in the cliff of cards. Ask for the last card so the loom can move.', 'point'), Q('One card has me saying this. I’m told it has the pause in.', 'whisper')],
  },
  {
    id: 'sheet',
    who: 'oakum',
    when: (n) => n.hands === 4 && !n.is('#truth'),
    lines: [O('All four have let go. Now look for your name in the Roll, down under the sheet.', 'think'), O('You’ll find out where you came from. I’ve had eleven generations to tell you myself.', 'sad')],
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
