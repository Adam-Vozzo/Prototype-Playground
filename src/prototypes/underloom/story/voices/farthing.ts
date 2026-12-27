/** Farthing: a Nib with a notch in the brim, and somewhere to be. No words. What you get is what they do. */
import { ask, speaker, type Exchange } from '../../people/talk';
import type { Part } from './kind';

const F = speaker('Farthing');
const thrums = (r: string) => r.startsWith('thrums.');

const opens: Exchange[] = [
  { id: 'cup', when: (m) => m.room === 'moth.farthing', say: () => [F('(There is a sound of china being kicked, in threes. It stops when you come near. It starts again, harder.)', 'kick'), F('(An eye arrives at the gap under the rim. It looks at your boots for some time. It looks at the Tatter. It looks at your boots.)', 'tap')] },
  {
    id: 'first',
    when: (m) => thrums(m.room),
    say: () => [
      F('(A small animal in a hat. It looks from a list to you, as if it had been told somebody larger.)'),
      F('(You can read the list. It says: ONE PERSON WITH A BELL ON THEIR HEAD. BRING UP TO THE TOWN. SOUP.)'),
    ],
  },
  {
    // The last they are seen of, before the town. What happens next is somebody else's worry.
    id: 'other-side',
    when: (m) => m.room === 'thrums.ropewalk',
    say: () => [F('(They point: the town is up there. Then they turn the list over. The other side says ONE BUTTON, and that is somewhere else.)', 'tap')],
  },
];
const asks: Exchange[] = [
  { id: 'who', ask: 'Who sent you?', when: (m) => thrums(m.room), say: () => [F('(Farthing stirs a pot that is not there, tastes it, and looks cross. A cook, then.)', 'tap')] },
  { id: 'name', ask: "What's your name?", when: (m) => thrums(m.room), say: () => [F("(They tip their head. Inside the brim somebody has written FARTHING, and under it, in a different hand, PLEASE RETURN TO COAT.)")] },
  { id: 'where', ask: 'Where are we going?', when: (m) => thrums(m.room) && !m.n.is('#arrived'), say: () => [F('(Up, to the town. They point with the whole of themselves.)', 'tap')] },
  { id: 'thanks', ask: 'Thank you for waiting.', when: (m) => thrums(m.room) && m.met > 0, say: () => [F('(Farthing looks as if you had said something rude, and then, when you have finished looking, does not.)', 'sulk')] },
  { id: 'coat', ask: 'Which coat?', when: (m) => m.n.said('farthing', 'name'), say: () => [ask(F('(Farthing sits down. It is a very small sit.)', 'sulk'), ['Never mind.', [F('(They get up again.)', 'tap')]])] },
];
export const farthing: Part = {
  voice: {
    line: F,
    prompts: ['(Farthing waits, noisily.)', '(Farthing looks at the way out, and at you.)', '(One foot starts to tap.)'],
    leave: [
      ['After you.', ''],
      ["I'm coming.", '(It is made clear that this remains to be seen.)'],
    ],
    idle: [['(Farthing is facing the right way. You are the one who is not.)'], ['(They have found a crumb. They look at you, and eat it slowly.)'], ['(A sniff.)']],
    opens,
    asks,
    services: [],
  },
  barks: { pass: ['(A foot, tapping.)', '(A look.)', '(A sniff.)'], struck: ['(They kick you back. It is a good kick, for the size.)'], trodden: ['(They walk about, with you on them, to make a point.)'] },
  card: (n) => ({
    title: 'Farthing',
    sort: 'PREY · LINT GRAZER · ON AN ERRAND',
    text: 'A Nib like the others, but darker, with a clean notch out of the front of the brim, so that there is always one eye on you. There is a piece of blue lint stuck in the crown. The Lens would like to know about it, and is given a look.',
    facts: ['Eats: lint', 'Fears: nothing, on principle', n.met('threes') ? 'Has seen that coat before' : 'Mood: that', 'Speaks: no'],
  }),
};
