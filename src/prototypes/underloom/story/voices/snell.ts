/**
 * Mr Snell, the Finisher. He is courteous, exact and tired; he never lies, never says "must", and offers you tea because he would like you
 * to have some. He is right, and so are the people who stopped him. Seven meetings: across the gap (no words), the tape
 * (scenes/snell.ts), the box, the bench, the umbrella, his office, and the Fell. After each of the middle four he has gone when you look round.
 */
import type { Game } from '../../game/types';
import { ask, speaker, type Exchange, type Mind } from '../../people/talk';
import type { Part } from './kind';

export const S = speaker('Mr Snell');
const at = (m: Mind, ...rooms: string[]) => rooms.some((r) => m.room === r);
const box = 'harness.confessional',
  bench = 'dye.dryingloft',
  chapel = 'treadles.chapel',
  office = 'roll.office',
  fell = 'reed.fell';
/** So that he can have gone when they look round. */
const leaves = (place: string) => (g: Game) => void (g.save.flags['snell.' + place] = 1);
const told = (answer: string) => (g: Game) => void (g.save.flags['snell.answer.' + answer] = 1);
const tea = (g: Game) => {
  g.sound.play('moment.tea', g.player.pos);
  g.player.heal(1);
  if (g.player.cold !== undefined) g.player.cold = 0;
  g.save.flags['snell.tea'] = (g.save.flags['snell.tea'] ?? 0) + 1;
};
/** What they told him in the box, as he'd repeat it. */
export const answered = (m: Mind) =>
  m.flag('snell.answer.finish') ? "You told me once that you'd have finished it." : m.flag('snell.answer.leave') ? "You told me once that you'd have left it alone." : m.flag('snell.answer.unsure') ? "You told me once that you didn't know what you'd have done." : null;

/** Every meeting can be the first. The hat is a reminder only if they saw him. */
const measured = (m: Mind) => !!m.flag('scene.snell.measure');
const before = (m: Mind) => measured(m) ? 'We met at Vent Foot. I measured you.' : m.flag('scene.snell.hat') ? 'We met at the Creel. I raised my hat.' : 'I believe I owe you an apology.';
const trade = (m: Mind) => m.n.hands || m.n.is('#truth')
  ? 'Snell, the Finisher. I cut each finished world off the loom.'
  : 'My name is Snell. My job is to cut each finished world off the loom.';
const finishing = () => [
  S('I cut the cloth off the loom when the last row is done.', 'fold'),
  S('Everyone in that world falls asleep. I roll them up together.'),
  S('The loom starts another world. I sweep the floor. I have done ten.'),
];
const opens: Exchange[] = [
  {
    id: 'box',
    when: (m) => at(m, box),
    say: (m) => [
      S(trade(m), 'nod'),
      S('I cut the stitch to make the four holding the loom let go.', 'fold', leaves('box')),
      S(m.n.said('snell', 'bench') ? 'Do sit down. I have brought your cup again.' : before(m), 'offer'),
      S('One row left. Finish it and this world ends. Leave it on the loom and it wears through.'),
      ask(
        S('Would you finish this world, in my place?', 'fold'),
        ['Yes. Finish it.', [S("Thank you. People do say that. They generally say it about somebody else's cloth.", 'nod', told('finish')), S("I'll remember that you said it kindly.")]],
        ['No. Leave it alone.', [S('So would the four who stopped the loom.', 'nod', told('leave')), S('I only wish the cloth would hold.', 'sad')]],
        ["I don't know.", [S('No. Nor do I, and I have been asked for longer.', 'nod', told('unsure')), S("It's the best answer I have had from in there. I've had Provosts.")]],
      ),
    ],
  },
  {
    id: 'bench',
    when: (m) => at(m, bench),
    say: (m) => [
      S(m.n.said('snell', 'box') || measured(m) ? 'Snell again. I still have the scissors. Do sit down.' : trade(m), 'hat', leaves('bench')),
      S('I cut the stitch so the four holding the loom would let go to catch it.', 'sit'),
      S(m.flag('forgiven.murrey') ? 'Thank you for telling Master Murrey his neighbours got out of the flood.' : 'Master Murrey thinks he drowned his neighbours. I’ve no record of a drowning. I would have.', 'think'),
      ask(
        S('Will you have some tea? I bring two cups. One lives in hope.', 'offer'),
        ['Yes, please.', [S('I kept this cup for you. The others are out on loan.', 'pour', tea)]],
        ['No, thank you.', [S("Quite all right. I'll pour it, and it can sit here and be offered.", 'pour')]],
      ),
    ],
  },
  {
    id: 'chapel',
    when: (m) => at(m, chapel),
    say: (m) => [
      S(m.met ? 'I’ve come to sit with the Treadler. She still won’t let go.' : trade(m), 'bow'),
      S('I cut the stitch to make the four let go. The Treadler still has her foot on the pedal.', 'umbrella', leaves('chapel')),
      S('She can’t speak with her hand over her mouth, so I tell her about the weather.'),
      S('I have to go outside and look at some first.', 'nod'),
      S('You’ll find her at the Last Pedal. I only came to keep her company.', 'shake'),
    ],
  },
  {
    id: 'office',
    when: (m) => at(m, office),
    say: (m) => [
      S('The loom has instructions for everyone except you, Ravel.', 'hat', leaves('office')),
      S('I can tell you what four thousand people will have for supper. You might have anything.', 'offer'),
      ask(S(m.n.flag('snell.tea') > 1 ? 'Tea again? I put you down for yes, in pencil.' : 'May I offer you tea?', 'offer'), ['Yes, please.', [S('I kept the twelfth cup for you.', 'pour', tea)]], ['No, thank you.', [S('I’ll put the saucer on top, in case.', 'pour')]]),
      S(m.n.hands === 4 ? 'All four have let go. Only the stitch round your wrist is keeping the loom still.' : 'The loom will wait until all four let go. Then it will wait for you.', 'think'),
      S(m.n.hands === 4 ? 'You can finish the last row in the Core. I’ll see to the cups.' : 'Ask the others to let go before you take your stitch to the Core.', 'nod'),
    ],
  },
  {
    id: 'still-here',
    again: true,
    when: (m) => at(m, office) && m.n.is('#dyer+#provost+#treadler+#reader'),
    say: () => [S('Only you are holding the loom still now.', 'nod'), S('Let go of the stitch in the Core to finish the last row. Take your time. I’ve a second pot on.', 'offer')],
  },
];
const asks: Exchange[] = [
  {
    id: 'cut',
    ask: 'It was you who cut the stitch.',
    when: (m) => m.n.is('#caught') && !at(m, fell),
    say: () => [
      S('Yes. I cut the stitch that you caught.'),
      S('I thought the four holding the loom would let go to catch it.', 'fold'),
      S('They didn’t. You did.', 'sad'),
      S('I am sorry about your wrist.'),
    ],
  },
  {
    id: 'cut-me',
    ask: 'You cut the thread I was on.',
    when: (m) => !m.n.is('#caught') && !at(m, fell),
    say: () => [
      S('Yes. I cut the thread under your feet. I hadn’t seen you there.', 'sad'),
      S('I wanted the four holding the loom to let go and catch the stitch.', 'fold'),
      S('I asked your permission and didn’t wait for the answer. I’m sorry.'),
    ],
  },
  {
    id: 'job',
    ask: 'What is it that you do?',
    when: (m) => !at(m, fell) && !m.n.hands && !m.n.is('#truth'),
    say: () => [
      S('My job is to cut finished cloth off the loom.', 'fold'),
      ask(S('Would you like to know what becomes of the people? Some prefer to finish their tea first.'), ['Please tell me.', finishing], ['That’s enough.', [S('Thank you. It is a very nice evening for not talking about it.', 'nod')]]),
    ],
  },
  {
    id: 'finish',
    ask: 'What is it that you finish?',
    when: (m) => !at(m, fell) && (m.n.hands > 0 || m.n.is('#truth')),
    say: finishing,
  },
  {
    id: 'stays',
    ask: 'Do you know what I have been doing?',
    when: (m) => m.n.hands > 0 && m.n.hands < 4 && !at(m, fell),
    say: (m) => [
      S(`You’ve persuaded ${['', 'one', 'two', 'three'][m.n.hands]} of the four to let go of the loom.`, 'nod'),
      S(m.flag('quillon.sent') ? 'Quillon wants the blows to stop. The four wanted to stop me cutting their world away.' : 'They stopped the loom to keep me from cutting their world away.', 'fold'),
      S('When the last row is woven, I’ll be there with the scissors. I thought you ought to know.', 'sad'),
    ],
  },
  {
    id: 'tired',
    ask: 'You look tired.',
    when: (m) => at(m, bench, chapel, office),
    say: () => [S('I’ve waited eleven generations to cut this cloth.', 'nod'), S('I was made to open and shut. Waiting was an addition.', 'think'), S('Thank you for noticing.')],
  },
  {
    id: 'glove',
    ask: 'Your glove has been mended.',
    when: (m) => at(m, bench, office),
    say: () => [
      S('Something in the sweepings bit through my glove. I’d bent down to see if it was all right.', 'think'),
      S('I darned it with what was lying about. You may recognise the colours. I have never liked to say so.', 'offer'),
    ],
  },
  {
    id: 'black',
    ask: "I'd have thought you'd wear black.",
    when: (m) => at(m, bench, box),
    say: () => [S('Black makes people think somebody has died.', 'shake'), S('Usually I am only early.')],
  },
  {
    id: 'mothers',
    ask: 'Were you always scissors?',
    when: (m) => at(m, office),
    say: () => [
      S("I was a clamp, first. A midwife's. She used me for the cord.", 'think'),
      S('It is the same cut, you know. The first one and the last one. Nobody minds the first one, because of what they get to carry home.', 'nod'),
    ],
  },
  {
    id: 'if-not',
    ask: 'What happens if nobody finishes it?',
    when: (m) => at(m, chapel, office),
    say: () => [
      S('The cloth will tear where the loom keeps hitting the same row.', 'think'),
      S('A cut puts everyone to sleep. I saw a tear once. I would rather you didn’t.', 'sad'),
    ],
  },
  {
    id: 'was-i',
    ask: 'What was I?',
    when: (m) => at(m, office) && m.n.is('#truth'),
    say: () => [
      S('You were nine ends of thread left over from the last world.', 'nod'),
      S('I am a careful sweeper. I remember looking at that corner, and deciding it was clean enough.', 'think'),
      S('Mother Oakum came for you with her basket. She thinks I don’t see her. She’s the size of a house.', 'offer'),
    ],
  },
  {
    id: 'roll',
    ask: 'What is it like for them, on the roll?',
    when: (m) => at(m, office),
    say: () => [
      S('The people in the Roll are asleep together. They dream their last evening over and over.', 'fold'),
      S("I won't tell you that it's the same as being well. You have walked through it. You would know I was being kind."),
    ],
  },
  {
    id: 'way',
    ask: "Isn't there any other way?",
    when: (m) => at(m, office),
    say: (m) => [
      S('You could tie the edges together and lift the world off the loom in one piece.', 'think'),
      S('Someone would have to hold every edge while you tied the knot.', 'unglove'),
      S(
        m.n.forgiven === 4 ? 'All four who stopped the loom could bear to help now. You’ve seen to that.' : 'The four who stopped the loom would have to help. Some still blame themselves.',
        'fold',
      ),
      S('I’ve never tried it. I have only two hands, and you know what they are.', 'sad'),
    ],
  },
  {
    id: 'next',
    ask: 'What comes after this cloth?',
    when: (m) => at(m, office, chapel) && (m.n.been('cards.blanks') || m.n.is('#truth')),
    say: () => [S('The loom starts another world.', 'nod'), S('I look in on the new people. They’re very small.')],
  },
  {
    id: 'stop',
    ask: "Couldn't you just not do it?",
    when: (m) => at(m, office) && m.n.said('snell', 'if-not'),
    say: () => [S('I’ve put off cutting this cloth for eleven generations.', 'sad'), S('It’s the hardest work I’ve ever had. The tea is better.')],
  },
  {
    id: 'umbrella',
    ask: 'Why have you got an umbrella?',
    when: (m) => at(m, chapel),
    say: () => [S('I was told it would rain. I have been told so for ten cloths, and I have always brought it.', 'umbrella'), S("Please have it as far as the door. I shall get wet, which is quite all right, I'm only going up.", 'offer')],
  },
  {
    id: 'garden',
    ask: 'I found a garden in some teacups.',
    when: (m) => at(m, bench, office) && m.n.page('garden'),
    say: () => [S('Did the bean come up?', 'think'), S("No, please don't tell me. I'd rather be hopeful.", 'nod')],
  },
];

export const snell: Part = {
  voice: {
    line: S,
    prompts: ['Is there anything you would like to know? I will tell you, if I do.', 'Please. I have the evening.', 'Do go on. I am not going anywhere, which makes a change.'],
    leave: [
      ['I should be going.', 'So should I. After you.'],
      ['Good evening, Mr Snell.', 'Good evening. It has been a pleasure. I do mean that. I check.'],
      ['Thank you for the tea.', 'Thank you for the company. You leave less in the cup than most.'],
    ],
    idle: [["I'm still here. I hope that's all right."], ['The kettle is on. It is nearly always on. I find it says it for me.'], ['I straightened your scarf while you were thinking. I beg your pardon. It was four degrees out.']],
    opens,
    asks,
    services: [],
  },
  barks: {
    pass: ['Good evening.', 'Please. After you.', 'Mind your head. No. Mind mine.'],
    struck: ['Quite right.', "I don't mind. I should think it's a relief.", 'That was well placed. Do it again, if it helps.'],
    trodden: ["You're very welcome up there. What can you see?"],
  },
  card: (n) => ({
    title: 'Mr Snell',
    sort: 'FINISHER · BY APPOINTMENT',
    text: "A very tall person in dove grey, folded at the middle, in very good gloves. Shut, he is all one line, down to a point. There is a brass screw at each cheek with a slot in it worn smooth. He has seen you looking. He holds quite still, so that you can finish.",
    facts: ['Eats: nothing, thank you', 'Fears: being early', n.is('#truth') ? 'File on him: he would show you, if you asked' : 'Tea: just made', n.is('#finisher') ? 'Hat: on the floor' : 'Hat: raised, whenever there is anybody'],
  }),
};
