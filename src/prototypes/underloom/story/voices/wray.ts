/** Teasel Wray, who combs. A mole: nearly blind, never whispers, knows every Fleece by its complaint. Wants the sixth one. */
import { after, ask, speaker, type Exchange, type Mind } from '../../people/talk';
import { give } from '../../sim/items';
import type { Part } from './kind';
import { wet } from './pim';

const W = speaker('Teasel Wray');
const fold = 'drifts.fold',
  town = 'selvage.town';

/** The long pin out of her own hat. */
const pin = (m: Mind) => [
  W("You've nothing to hold on with. Here. That's my hat pin. Throw it at something soft and it'll stay, and you can stand on it.", 'comb'),
  W(`Or stop a wheel with it. There's one in the Creel that makes the stair sink under you.${m.room === fold ? " That hatch behind the stove goes straight through to it." : ''} It's a loan.`, 'point', (g) => after(g, () => void give(g, { id: 'tacking', kind: 'stitch', what: 'tacking' }))),
];
const opens: Exchange[] = [
  {
    id: 'first',
    say: (m) => [
      m.room === town ? W("You're the kitchen's. I can smell barley. Don't stand upwind of them.", 'hark') : W("Shut the door!", 'hark'),
      ...(m.flag('told.wray') && m.room !== town ? [m.n.is('#carder') ? W("Is that Oakum's tea I can smell on you? I couldn't smell a thing up here, before.", 'hark') : W("Is that Oakum's tea I can smell on you? Tell her to keep it in the oven. I'm not leaving this lot in a wind.", 'comb')] : []),
      W("Teasel Wray. I comb Fleeces. That's Bolster you're leaning on. Bolster has cold feet and wants everybody told."),
      ...(m.n.is('tacking') ? [] : pin(m)),
    ],
  },
  {
    id: 'wash',
    when: (m) => m.room === town && wet(m.n) && !m.n.is('#row'),
    say: () => [
      W("Drain's stopped. I can hear it not going.", 'hark'),
      W("It came up to Bolster's knees. That's all the leg Bolster's got."),
      W("That frog could shift it. Latchet. He'd stick to a wet bar of soap. I heard him go up, and I've not heard him come down. He'll be in the Crown, at the top.", 'point'),
    ],
  },
  {
    id: 'pin-back',
    // At the wrong moment, and only the once.
    when: (m) => m.room === town && m.n.is('tacking') && m.n.hands >= 1 && !m.n.is('#row'),
    say: () => [
      W('I could do with that pin back.', 'point'),
      ask(W("It's a windy hat."), ["I'm still using it.", [W("Are you. What for?", 'hark'), W("Hm. That's more than I did with it. Keep it, then. I've a bit of string.", 'nod')]], ["There isn't any wind.", [W("No. I put my hand up for it out of habit.", 'think'), W("You have it. It's only a hat now.", 'nod')]]),
    ],
  },
  {
    id: 'sixth-home',
    when: (m) => !!m.flag('sixth.home'),
    say: () => [
      W("There's six.", 'hark'),
      W('I counted them twice, and then I counted them by feet.'),
      W("It walked in at supper and stood by the wall as if it had been there all along. It's got a complaint. It told me. I've waited nine years.", 'comb'),
      ask(W("I'll not say what it was. It was private."), ['Was it bad?', [W("It was draughts.", 'nod')]], ['Quite right.', [W("It was draughts. I can't keep it to myself. Draughts!", 'laugh')]]),
    ],
  },
  {
    id: 'carder',
    when: (m) => m.room === town && !m.n.is('#row'),
    say: (m) => [
      W("Five of them, and they've never seen a green. Thursday won't go on it. Thursday thinks it's a trick."),
      W(m.flag('sixth.home') ? "I'm not stopping. I'm only here till they've eaten." : "I'm not stopping. There's five here, and there ought to be six. I'm only here till they've eaten.", 'comb'),
    ],
  },
  {
    id: 'row',
    when: (m) => m.n.is('#row') && m.room === town,
    say: (m) => (m.flag('sixth.home') ? [W("Floor's gone off level. They've all turned round to face downhill, and now they look like a family.", 'hark'), W("Everyone's packing. I've packed. It's a comb.")] : [W("I'm going back up. There's one still out there, and I'll not have it finished on its own.", 'clap')]),
  },
  {
    id: 'row-fold',
    when: (m) => m.n.is('#row') && m.room === fold,
    say: () => [W("Five came. I'm waiting on one.", 'sad'), W("If you've a bell in that hat, there's a use for it.", 'point')],
  },
  {
    id: 'teasel',
    when: (m) => m.died?.by === 'fleece' || m.died?.by === 'teasel',
    say: (m) => [m.died!.by === 'fleece' ? W("You were stood on. That was Mrs Nap. She's asked me to say she thought you were a dip.", 'sad') : W('You had a teasel to the face. They only roll at what startles them. Try being duller.', 'point')],
  },
  {
    id: 'ermine',
    when: (m) => m.died?.by === 'ermine',
    say: () => [W("It goes by feel, that. Under the lint, up where you stop.", 'hark'), W("So don't stop where it can come up. Boards. Roof. Anything with a floor that says no.", 'point')],
  },
  {
    id: 'killed',
    when: (m) => m.n.killed('fleece') > 0,
    say: () => [W("There was one gone off the count this morning.", 'hark'), W("I know whose hook that was. I can smell it. I'm not going to shout.", 'sad'), W("You'll take the next one's turn at the outside of the ring. That's all. You'll be cold, and you'll do it.", 'point')],
  },
];
const asides: Exchange[] = [
  {
    id: 'walk',
    say: (m) => [
      W("You walk like something that's coming to eat somebody.", 'point'),
      ...(m.n.is('#carder') || m.room !== fold ? [] : [W("And when it blows, get in behind a Fleece. They don't mind.")]),
    ],
  },
];
const asks: Exchange[] = [
  { id: 'wash-ask', again: true, ask: 'How do we get rid of the water?', when: (m) => m.room === town && wet(m.n), say: () => [W("Get that Latchet boy down the drain. He sticks.", 'point'), W("He's up in the Crown, and he'll not be carried. I carry things. I can hear when they mind.", 'hark')] },
  {
    id: 'sixth',
    ask: 'How many are there?',
    when: (m) => m.met > 0 && !m.flag('sixth.home'),
    say: (m) => [
      W("Six went up. Five come when they're called. One stands off by itself with its face in the wind, and has done since before I had these hands.", 'hark'),
      W("I don't know its complaint. That's how I know it's bad."),
      m.n.is('toll') ? W("They'll come to a bell. Not that great thing upstairs. A small one, that doesn't want anything. You've one on your head, I hear.", 'point') : W("They'd come to a bell. A small one, that doesn't want anything. I tied mine up in wool. It brought other things as well.", 'shrug'),
      W('Up on the Walk, if you pass. Stand where it can hear you, and then be patient.'),
    ],
  },
  {
    id: 'lee',
    ask: 'How do I cross in the wind?',
    when: (m) => m.room === fold && !m.n.is('#carder'),
    say: () => [W("Behind something that's bigger than you and going the same way."), W("Which is Fleeces. Go at their pace. If you hurry them they'll hurry, and you don't want to be there for that.", 'point'), W("Your thread goes stiff in it. It'll not come back till you're warm. Lean on one. That's what they're for. That's what anybody's for.")],
  },
  {
    id: 'names',
    ask: 'How do you tell them apart?',
    say: () => [W("Listen.", 'hark'), W('That one with the noise like a drawer is Curd. Curd never complains. If Curd complains, I sit up all night.'), W("Lamb's forty. Nobody's told Lamb.")],
  },
  {
    id: 'mill',
    ask: 'What is making all this lint?',
    when: (m) => !m.n.is('#carder'),
    say: () => [W("There's an engine in the Blow Room. Nobody told it to stop, so it's combing the walls."), W("It isn't bad. It thinks everything's tangled. I'd a husband like that.", 'shrug'), W("It's got four arms and a small wheel to each. Mind the wheels, was what they said. I'd put something in the wheels.", 'point')],
  },
  {
    id: 'hands',
    ask: 'Do those come off?',
    when: (m) => m.met > 0,
    say: () => [W('The cards? They do.'), W("I took them off to shake hands with somebody once. It was wet and thin and it had five bits. I put them back on.", 'shake')],
  },
  {
    id: 'stay-here',
    ask: 'Will you stay in Selvage?',
    when: (m) => m.room === town,
    say: (m) => (m.flag('sixth.home') ? [W("I'd have to. They've had the ivy off the thimble and they've started on a cushion. Somebody's got to apologise.", 'comb')] : [W("Not with one out.", 'shake'), W("It's warm here. Everybody's very kind. I can't sleep for it.")]),
  },
  { id: 'comb', ask: 'What are you combing?', when: (m) => m.room === town, say: () => [W("Chair.", 'comb'), W("It was in a state.")] },
  {
    id: 'snell',
    ask: 'Have you met a tall man in grey?',
    when: (m) => m.n.said('snell', 'box') || m.n.said('snell', 'bench'),
    say: () => [W("Hands like a cold spoon. He came by and asked could he stroke one.", 'hark'), W("I said Bolster. He stood there half the evening. Bolster went to sleep on his feet. He didn't like to move them, so he didn't.", 'nod')],
  },
  {
    id: 'fire',
    ask: 'Do they mind a flame?',
    when: (m) => m.n.is('wick'),
    say: () => [W("They're wool.", 'point'), W("I'd stand over there with that. Further. There.")],
  },
];
export const wray: Part = {
  voice: {
    line: W,
    prompts: ['Say it, then. I can comb and listen.', 'What? Face me, I go by the noise.', 'And?'],
    leave: [
      ['Goodbye, Wray.', "Go on. Mind your feet and other people's."],
      ["I'll let you comb.", "You weren't stopping me."],
    ],
    idle: [
      ["Mrs Nap says there's too much up. I've told her nobody's asked her to use it."],
      ["You can sleep on this one. It's done being cross."],
      ["Somebody's nose is cold. It isn't mine. I've checked all of us."],
      ['I found a boot in Bolster. Left. Small. I put it back, it might be load-bearing.'],
      ["You've a burr on your scarf. No, leave it. It's asleep."],
    ],
    opens,
    asides,
    asks,
    services: [],
  },
  barks: {
    pass: ['Who is that? Say something. No, I have you. Barley.', 'Go round. Not through.', "Don't run.", 'You want combing.'],
    struck: ["That was a coat you hit. There's six more under it.", "Do that to one of them and I'll have you carded."],
    trodden: ["If you're cold, say so."],
  },
  card: (n) => ({
    title: 'Teasel Wray',
    sort: 'COMBER · HERDSWOMAN',
    text: 'A mole in a coat of other animals\' best wool, wider than she is tall, with a wire-toothed paddle strapped to each hand. Her eyes are shut. She has turned to face you, and then a little past you, to where your breathing is.',
    facts: ['Sees: light, and not much of it', n.flag('sixth.home') ? 'Fleeces: six' : 'Fleeces: five, and one', 'Never: whispers'],
  }),
};
