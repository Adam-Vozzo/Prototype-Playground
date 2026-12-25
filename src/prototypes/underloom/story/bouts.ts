/**
 * Second bouts: the Dowager and the four Hands ask for another, once the stays are out and there is nothing left to win. bosses/index.ts
 * offers one when the room can hold it (`offerOf`); here is how each asks in their own words, and the knot you come away with.
 */
import { offerOf } from '../bosses/index';
import { ask, type Exchange, type Mind } from '../people/talk';
import type { Loom } from '../game/game';
import type { TalkLine } from '../game/types';
import type { Need } from '../world/types';
import type { Hand } from './now';

type Say = (text: string, act?: string) => TalkLine;
interface Asking {
  /** First time: what leads up to it, and the question. */
  first: TalkLine[];
  question: TalkLine;
  yes: [string, TalkLine[]];
  no: [string, TalkLine[]];
  /** Asked for again by the hero, before and after having won one. */
  again: string;
  back: TalkLine[];
}
const begin = (m: Mind) => () => void (m.later = () => void offerOf(m.game as Loom)?.begin());
const free = (m: Mind) => !!offerOf(m.game as Loom);

/** For the Dowager, who has no words: her plan's `asks`, `yes` and `no`. */
export const dowagerAsks = {
  asks: '(She has sharpened. You can smell it. She holds out one hand, palm up, and keeps time with the other.)',
  yes: 'Take her hand.',
  no: 'Bow, and step back.',
};
const asking: Record<Hand, (say: Say) => Asking> = {
  murrey: (M) => ({
    first: [M("I've been thinking. I've three good colours, and nothing left to guard with them.", 'think')],
    question: M("I've never once mixed them on purpose. Would you stand there while I did?", 'offer'),
    yes: ['Go on, then.', [M('Are those your old clothes?', 'think'), M('They are now.', 'laugh')]],
    no: ['Not today.', [M("It'll keep. That's the good of a colour.", 'nod')]],
    again: 'Have you mixed anything else?',
    back: [M("I've eleven. Two of them are a mistake, and I'm proudest of those. Same place as before.", 'laugh')],
  }),
  provost: (P) => ({
    first: [P('We gave you our clapper. We have not made a sound since.', 'low'), P('We find that we can still keep time.', 'think')],
    question: P('Would you stand where you stood? We should like to know if anybody can see it.', 'offer'),
    yes: ['Yes.', [P('Then we shall say nothing. Watch the strings.', 'nod')]],
    no: ['Not now.', [P('Quite right. It is nearly tea. It is always nearly tea, and now we can have it.', 'nod')]],
    again: 'Shall we have the quiet one again?',
    back: [P('We were hoping. We have been practising. You will not have heard.', 'nod')],
  }),
  treadler: (N) => ({
    first: [N("I've two feet, did you know that, love, I'd only ever thought of them as down.", 'laugh')],
    question: N("There was a dance we did, the whole street, up and down the pedals, and I've nobody my size to do it with, but you're the right shape.", 'offer'),
    yes: ["I'd love to.", [N("Then you mind your toes, dear, and I'll mind everything else.", 'laugh')]],
    no: ['My feet hurt.', [N('Oh, do they, sit down, sit down, that comes first.', 'nod')]],
    again: 'Do you want to go round again?',
    back: [N("I've been stood here tapping, haven't you seen the water in the glasses, come on.", 'laugh')],
  }),
  reader: (R) => ({
    first: [R('I threw the cards away.', 'nod'), R('It took all day. I kept reading them on the way to the bin.', 'laugh')],
    question: R('Could we do it again? You do something, and I have to guess?', 'offer'),
    yes: ['Yes. Guess what.', [R("What? No. Don't tell me!", 'laugh')]],
    no: ['Later.', [R("When's later? No! Don't tell me.", 'laugh')]],
    again: 'Do you want another guess?',
    back: [R('Yes! Is that what I was going to say? Yes!', 'laugh')],
  }),
};
/** They bring it up themselves, once. After that it is there to be asked for. */
export function bout(who: Hand, say: Say): { open: Exchange; ask: Exchange } {
  const a = () => asking[who](say);
  return {
    open: {
      id: 'bout',
      when: free,
      say(m) {
        const { first, question, yes, no } = a(),
          go = begin(m);
        return [...first, ask(question, [yes[0], () => (go(), yes[1])], no)];
      },
    },
    ask: {
      id: 'bout-again',
      again: true,
      ask: a().again,
      when: (m) => free(m) && m.n.said(who, 'bout'),
      say(m) {
        begin(m)();
        return a().back;
      },
    },
  };
}

/** What you come away with. It does nothing. It has a name. */
export const knots: Record<Hand | 'dowager', { event: Need; name: string; text: string }> = {
  dowager: { event: '#dowager-again', name: 'The Curtsey', text: "Tied round the handles of her scissors, so that they don't quite shut. She did it herself, with her teeth." },
  murrey: { event: '#dyer-again', name: 'Never Again', text: 'A square knot in eleven colours, all of them wrong. The recipe is on the label. It ends NEVER AGAIN, and under that, in fresher ink, AGAIN.' },
  provost: { event: '#provost-again', name: 'The Rest', text: 'In music, the place where nobody plays. It is tied in bell rope, round nothing, and it has kept its shape.' },
  treadler: { event: '#treadler-again', name: "Nan's Bow", text: 'The kind you do up for somebody else, kneeling down. It is the size of a gate, and it is on your boot.' },
  reader: { event: '#reader-again', name: 'A Guess', text: "It has three ends. The Reader hadn't known there would be three, and was up half the night about it." },
};
