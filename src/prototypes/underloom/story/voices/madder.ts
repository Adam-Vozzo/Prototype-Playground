/** Madder, the last apprentice. Fell in the wrong vat at nine and has no colour at all. Would like to be any; becomes all of them, badly; settles on one. */
import { ask, speaker, type Exchange, type Mind } from '../../people/talk';
import type { Part } from './kind';
import { wet } from './pim';

const D = speaker('Madder');
const room = 'dye.prentice',
  town = 'selvage.town';
const at = (m: Mind, r: string) => m.room === r;

const opens: Exchange[] = [
  {
    id: 'first',
    say: (m) => [
      D(at(m, town) ? "Oh. Sorry. Mind the bucket. Mind the other bucket." : "Oh. Sorry. It's wet. I've just done it.", 'mop'),
      D("Madder. I'm the 'prentice. It's the name of a red. It was going to suit me."),
      // The way down from the cards: they have come in with the dots.
      ...(at(m, room) && m.n.been('cards.chute') ? [D("Those dots on you are the bits they punch out of the cards. They come down white, and we try the dye on them.", 'point')] : []),
      D("Can I hold my hand next to your scarf? No. Nothing. I only like to check.", 'match'),
      ...(at(m, room) && !m.n.is('#dyer') ? [D(`Master Murrey's the Dyer. He's past the red vat, behind the wax, and he won't stop stirring. ${m.n.is('wick') ? "You could melt the wax. You've a light." : "You'd want a flame for the wax. There's one in the boiler."}`, 'point')] : []),
    ],
  },
  {
    id: 'wash',
    when: (m) => at(m, town) && wet(m.n) && !m.n.is('#row'),
    say: () => [
      D("It won't run off. The drain's stopped. It wasn't me, I looked in my apron.", 'think'),
      D("Pim Latchet could go down it. It's all wet, and he's the only one whose hands hold.", 'nod'),
      D("He's up in the Crown, at the top, and he can't get down. Nobody's ever told him how. They just go and get him.", 'point'),
    ],
  },
  {
    id: 'dipped',
    when: (m) => at(m, town) && m.n.is('#dyer') && !m.flag('madder.done') && m.n.hands < 2,
    say: () => [
      D("I've let my ears down. He used to say they'd get in things. I've put them in things.", 'unpeg'),
      D("That one's madder and that one's woad. They've run. I know they've run. I keep looking at them.", 'laugh'),
      D("I'm doing the awnings. Nobody's asked for a colour, they've each asked for a different one, so I'm doing all of them."),
    ],
  },
  {
    id: 'striped',
    when: (m) => at(m, town) && !m.flag('madder.done') && m.n.hands >= 2,
    say: () => [
      D("Stripes. Don't say anything.", 'shake'),
      D("The baker says I look like a drawer. I went and looked at the drawer. It's a really good drawer."),
      D("I don't think it's stripes, though. I think I was so busy having all of them that I never asked which.", 'think'),
    ],
  },
  {
    id: 'done',
    when: (m) => !!m.flag('madder.done'),
    say: () => [
      D("It's brown.", 'nod'),
      D("It's red and then blue and then you leave it alone. It's got everything in it. You have to stand quite near."),
      ask(D("There's a white bit behind this ear. I left that. There ought to be one white thing, or how would you know."), ['It suits you.', [D("It does, doesn't it.", 'laugh')]], ["It's a very good brown.", [D("It's PLUM.", 'shake'), D("It's a bit plum.", 'nod')]]),
    ],
  },
  {
    id: 'row',
    when: (m) => at(m, town) && m.n.is('#row'),
    say: () => [D("The bunting's all pointing one way. I hung it straight.", 'think'), D("I've washed my brushes. I didn't know if I ought to. It's only what you do at the end of a day.", 'sad')],
  },
  {
    id: 'mordant',
    when: (m) => m.died?.by === 'mordant',
    say: () => [D("Was it a newt? What colour?", 'think'), D("They're only cross because it itches. Tip some water on them. They come up beige, and then they apologise with their feet.", 'nod')],
  },
  { id: 'burnt', when: (m) => m.died?.cause === 'burn' && at(m, room), say: () => [D("That's the red. It's all right till something sparks. If you've got red on you, don't have a light on you as well.", 'point'), D('Stand under that drip. Count ten. There, see? You come off lovely.')] },
];
const asks: Exchange[] = [
  { id: 'wash-ask', again: true, ask: 'How do we get rid of the water?', when: (m) => at(m, town) && wet(m.n), say: () => [D("Pim Latchet. He'd hold on, in the drain. He's up in the Crown.", 'point'), D("I've been mopping. I know. I like to.", 'mop')] },
  {
    id: 'rinse',
    ask: 'What do the colours do?',
    when: (m) => at(m, room),
    say: () => [D("Red's fire. It wants to be. Blue bites. Yellow you'll just fall over.", 'point'), D("They do it to anybody. If you've got blue on you, you can walk through blue, it thinks you're it."), D("And it all comes off. Any drip. It comes off everybody but him.", 'sad')],
  },
  {
    id: 'murrey',
    ask: 'Is there anybody else down here?',
    when: (m) => at(m, room) && !m.n.is('#dyer'),
    say: () => [
      D("Master Murrey. He's through the wax. He's been doing one colour for as long as I've been here, and he won't let me look, he says it's bad."),
      D("I take his tea in. I leave it on the step. It comes back out black.", 'sad'),
      D('He was nice to me when I fell in. He held me up to the light. He said, well, that is interesting.', 'think'),
    ],
  },
  { id: 'wax', ask: 'How do I get through the wax?', when: (m) => at(m, room) && !m.n.is('#dyer'), say: (m) => [D("It's candle, really. All of it. It's only a great big candle that's gone wrong.", 'point'), m.n.is('wick') ? D('You could just light it. Can I watch?', 'nod') : D("There's a flame in the boiler. I'm not to touch it. You could probably touch it.", 'whisper')] },
  { id: 'fell', ask: 'What happened to you?', when: (m) => m.met > 0, say: () => [D("I was nine. There's a vat at the back with no label, and I leaned over to see what it said."), D("It's what they use for taking things out.", 'sad'), D("I went right under. I came up and everyone was very quiet, and I thought, oh no, what colour am I? And then nobody would say.")] },
  { id: 'stay', ask: "Why don't you leave?", when: (m) => at(m, room) && m.met > 0, say: () => [D("Somebody's got to sweep.", 'mop'), D("If I went up there I'd be the only one like this. Down here I'm staff.")] },
  {
    id: 'job',
    ask: 'What is wrong with the awnings?',
    when: (m) => at(m, town) && !m.flag('madder.done') && m.n.hands >= 2 && m.n.job('proper-brown') === 'none',
    say: () => [D("Nothing. They're awnings. They're having a lovely time.", 'think'), D("It's me. There's one I want, and I can't get it. I've put a slip on the board. I was too shy to put my name.", 'whisper')],
  },
  { id: 'white', ask: 'Is it so bad, having none?', when: (m) => at(m, room) && m.met > 1, say: () => [D("People look at you and then they look at your apron.", 'sad'), D("It's a good apron. It's had a much more interesting time than me.")] },
  { id: 'him', ask: 'Have you been back to see him?', when: (m) => at(m, town) && !!m.flag('forgiven.murrey'), say: () => [D("I took his tea down. He was in his own kitchen. He'd got the window open.", 'nod'), D("He looked at my ears. He said, that's too much alum. And then he said it again a bit different, and I think it was nice.", 'laugh')] },
];
export const madder: Part = {
  voice: {
    line: D,
    prompts: ['Mm?', "Was there something? You can stand on that bit, it's dry.", 'Go on. I can mop and listen.'],
    leave: [
      ['Bye, Madder.', 'Bye. Go round the edge. Thank you.'],
      ["I'll let you get on.", "It'll be here. It's a floor."],
    ],
    idle: [["I found a footprint this morning and it was mine. I'd forgotten I'd been there."], ["There's eleven kinds of black. He's most of them."], ["I tried beetroot. I smelled lovely."], ["You've got a bit of green on you. No, there. No, it's you. Sorry."]],
    opens,
    asks,
    services: [],
  },
  barks: {
    pass: ["It's wet. Sorry. It's wet there as well.", 'Can I see your scarf? No, finish what you are doing.', 'Hello. Did I do that bit?'],
    struck: ["That didn't even leave a mark. Nothing does.", "Ow. What colour's it gone? Oh."],
    trodden: ["You're standing on my ears."],
  },
  card: (n) => ({
    title: 'Madder',
    sort: "APPRENTICE · DYER'S",
    text: n.flag('madder.done')
      ? 'A hare the brown of a plum, all over, as evenly as a good cloth, with one white patch behind an ear that was left on purpose. Keeps looking at the back of one hand.'
      : n.is('#dyer')
        ? 'A hare with ears to the knee, one of them red and one of them blue, both of them badly. The hands are yellow to the wrist. Everything has run into everything else, and they could not be more pleased.'
        : 'A hare of about sixteen, with ears pegged together over the head and an apron stiff with other people\'s colours. The hare hasn\'t any. It isn\'t white, or grey. The Lens tries three times and leaves the space blank.',
    facts: ['Named for: a red', n.flag('madder.done') ? 'Is: a brown' : n.is('#dyer') ? 'Is: two reds, a blue and a mistake' : 'Is: nothing yet', 'Will hold a hand up to: anything'],
  }),
};
