/** Pim Latchet, steeplejack. Brave out loud, always one ledge past what he can do. He has been up everything, and never once climbed down. */
import type { TalkLine } from '../../game/types';
import { ask, speaker, type Exchange, type Mind } from '../../people/talk';
import type { Now } from '../now';
import type { Part } from './kind';

const L = speaker('Pim Latchet');
const racks = 'creel.highracks',
  stair = 'harness.crownstair',
  loft = 'crown.loft',
  town = 'selvage.town';
const at = (m: Mind, r: string) => m.room === r;

/** Selvage is under water, and he is still up there: he is the one who could clear the drain. For whoever in town speaks of it, and for the ending. */
export const wet = (n: Now) => n.is('#treadler') && !n.is('#drained') && !n.flag('pim.down');

/** The way down: he can't be carried, and he won't be laughed at. He wants to be told how it's done. Whatever else one says, he says so again. */
const wayDown = (m: Mind): TalkLine =>
  ask(
    L("I don't want carrying. I want somebody to tell me how it's done, and not laugh.", 'think'),
    ["I'll carry you.", () => [L("No. That's what everybody did. Then it's you that's been down it, and not me.", 'shake'), wayDown(m)]],
    ["Just don't look down.", () => [L("I've got to look down. That's where it is.", 'shake'), wayDown(m)]],
    ["I look at my feet. I don't always know where to put them.", [
      L("What, YOU don't? You've been all over the outside of it. I watched you from the window. I had to stop.", 'laugh'),
      ask(L('So what do you do?', 'think'), [
        'Left foot. No. The other left.',
        [
          L("That's it? You just TALK to them?", 'laugh'),
          L("You'll be off at the first gutter. I'd better go in front.", 'point'),
          L("Hang on. My name's on the wall. I've got to cross it off. Give me that chalk.", 'spit', (g) => void (g.save.flags['pim.down'] = 1)),
          L(wet(m.n) ? "Right. Down there, and then down the drain. It's only more of the same. Left foot." : "Right. Left foot. No. The other left. There. That's one.", 'lean'),
        ],
      ]),
    ]],
    ['Another time, Pim.', [L("I'll be here. I'm always here, that's what's the matter.", 'nod')]],
  );
const opens: Exchange[] = [
  {
    id: 'racks',
    when: (m) => at(m, racks),
    say: () => [
      L("Afternoon! Don't come out here, it's only rated for me.", 'lean'),
      L("Pim Latchet. Steeplejack. I'm not stuck, if that's what you're thinking. I'm having a look at it."),
      L("I've been up all of these. I did the Mooring in a morning. I did the thimble in Selvage with my eyes shut, and I'd have done it with them open if I'd wanted.", 'cling'),
      ask(L("You see right up there, past the last rack, where it goes small? There's a top. I'm going to stand on it.", 'point'), ['What is up there?', [L("Dunno! Nobody does! That's what's so good about it.", 'laugh')]], ['Do you want a hand down?', [L("Down? I've only just got here.", 'shake'), L('No. You go on. I like it. It has a breeze.')]]),
    ],
  },
  {
    id: 'stair',
    when: (m) => at(m, stair),
    say: (m) => [
      L(m.n.said('pim', 'racks') ? "It's you! Told you I'd get up here." : 'Oh! Hello. You found it, then. Pim Latchet. Steeplejack.', 'nod'),
      L(m.n.said('pim', 'racks') ? "It's the other foot now. The first one's better. I came off a Heddle." : "Mind my foot. I came off a Heddle. It didn't mind.", 'point'),
      L("This is the Crown Stair. You jump at one wall and then you jump at the other wall, and you don't think about it in between. I've been thinking about it in between.", 'cling'),
      L("There's stuff coming down. Feel that. It's on my face. What is it? It's marvellous."),
    ],
  },
  // Whoever comes up here while the town is under water hears first of all that he is the one who could do something about it.
  {
    id: 'flooded',
    when: (m) => at(m, loft) && wet(m.n),
    say: () => [
      L("I could clear the drain in Selvage. I just need somebody to talk me down from here.", 'point'),
      L("You can see it from the window, all that water. It's only a hole that wants somebody who sticks.", 'spit'),
      L("I've been up everything there is. I've never once climbed down.", 'sad'),
      L("That's my name on the wall. You cross it off when you're down again.", 'point'),
      L("Don't walk about, please. It sets the floor off.", 'cling'),
    ],
  },
  {
    id: 'loft',
    when: (m) => at(m, loft) && !m.n.said('pim', 'flooded'),
    say: (m) => [
      L(m.met ? "I got here. I said I would. Only now I can't get down." : "Pim Latchet. Steeplejack. I got up here by myself, and now I can't get down.", 'nod'),
      L("There's four hundred names on that wall. You put yours up when you've got here, and you cross it off when you're down again. Thirty-one aren't crossed off.", 'point'),
      L("I'd put mine on. I was that pleased with myself. Then I turned round, and I saw where I'd come from.", 'sad'),
      L("Don't walk about, please. It sets the floor off.", 'cling'),
    ],
  },
  {
    id: 'town',
    when: (m) => at(m, town),
    say: (m) => [
      L("I came DOWN it. Did you see? I came down the whole thing.", 'laugh'),
      m.n.is('#treadler') ? L("Then I did the drain. It's straight down, and it's wet all the way, and nobody else sticks. It had a hat in it.", 'point') : L("I went up the steps to the fountain, just now, and I came down them again. Twice. Nobody helped."),
      L("I'm at ground level. You can't fall off it! I've been leaning over the edge of it all morning.", 'lean'),
    ],
  },
  {
    id: 'drain',
    when: (m) => at(m, town) && m.n.is('#treadler') && m.n.said('pim', 'town'),
    say: () => [L("I'm not sitting here because I have to. I like it. It gurgles.", 'nod')],
  },
  {
    id: 'row',
    when: (m) => at(m, town) && m.n.is('#row'),
    say: () => [L("It's gone crooked! Everyone's holding on to things. I'm the only person who isn't bothered. I've been like this for years.", 'lean'), L("You're going right up in front of it, aren't you. You want to look at your feet. I mean it. Not at it. Your feet.", 'point')],
  },
  { id: 'fell', when: (m) => m.died?.cause === 'fall', say: () => [L("Heard you came off something. How far? No, don't tell me. Tell me. Was it more than twice me?", 'think'), L("You're supposed to say 'I meant to'.", 'nod')] },
];
const asks: Exchange[] = [
  {
    id: 'wet',
    ask: "I'll talk you down.",
    when: (m) => at(m, loft) && wet(m.n),
    say: (m) => [
      L("Would you? The drain goes straight down, and it's wet. You'd float. Anybody else would slide.", 'spit'),
      L("I've got pads. Only it's DOWN. All of it.", 'sad'),
      wayDown(m),
    ],
  },
  { id: 'down', again: true, ask: 'About getting down.', when: (m) => at(m, loft) && (m.n.said('pim', 'why') || m.n.said('pim', 'wet')) && !m.flag('pim.down'), say: (m) => [L("I've had a think. It's still there. It hasn't got any shorter.", 'sad'), wayDown(m)] },
  {
    id: 'why',
    ask: "Why don't you climb down?",
    when: (m) => at(m, loft) && !m.flag('pim.down'),
    say: (m) => [
      L("I never have. Not off anything.", 'shake'),
      L("The racks, that was Quillon, with a ladder. The Mooring was my mum. The Harness was a Beadle, he put me under his arm. He was very nice about it. He didn't say a word."),
      L("Somebody always fetches me. Nobody comes up here, though. Except you.", 'sad'),
      wayDown(m),
    ],
  },
  { id: 'rain', ask: 'Do you like the rain?', when: (m) => at(m, loft), say: () => [L("Is that what it's called?", 'laugh'), L("I put my hand out of the window and I didn't bring it in again for an hour. I think I'm meant to have it. I think I've been short of it.", 'nod')] },
  { id: 'up', ask: 'How do I get up from here?', when: (m) => at(m, stair), say: () => [L("Wall, wall, wall, and when it blows, wait. It blows up the middle. It'll put you on your back. Then it stops, and you've got about long enough to say your name.", 'point'), L("My name's too short. I've been rushing.")] },
  { id: 'crane', ask: 'How do you hold on like that?', when: (m) => at(m, racks) || at(m, stair), say: () => [L("Pads! Look. Spit on them. Go on, not mine, yours.", 'spit'), L("You haven't got any. Oh. Well, you've got a hook. That's nearly a hand.")] },
  { id: 'plank', ask: 'What is the plank for?', say: () => [L("Sitting on. Wherever I am, there's a seat.", 'nod'), L("It's took out two windows and a Verger. I'd not be without it.")] },
  { id: 'top', ask: 'Shall I tell you what is at the top?', when: (m) => at(m, town) && m.n.been('crown.weathercock'), say: () => [L("No! Yes. No.", 'shake'), ask(L('Is it good?'), ["It's a hen.", [L("It's a HEN?", 'laugh'), L("I nearly died for a hen. That's the best thing I ever heard.")]], ["You'd like it.", [L("I'll go and look, then. When I'm ready. And then I'll come back.", 'nod')]])] },
  { id: 'mum', ask: 'Does your mum know where you are?', when: (m) => at(m, town), say: () => [L("She does now. She cried, and then she gave me the bins to do.", 'laugh')] },
];
export const pim: Part = {
  voice: {
    line: L,
    prompts: ['What?', "Go on, I'm not doing anything. I'm hanging on.", "Go on. I'm only sitting down here. It's flat. I keep checking.", 'You can ask me anything about heights.'],
    leave: [
      ['Mind how you go, Pim.', "I always do. It's the ground wants to mind."],
      ['See you, Pim.', 'See you up there! Or, you know. About.'],
    ],
    idle: [['No, sit where you like. I like sitting down here. You can put a thing down and it stays there.'], ["I'm only resting this arm. The other one's resting too."], ['See that drop? I spat down it. I counted to nine and then I got bored. I got worried.'], ["You can have a go of my goggles. There's only the one glass. It's enough."]],
    opens,
    asks,
    services: [],
  },
  barks: {
    pass: ['All right?', "Watch the plank! Sorry. Watch the plank!", 'Did you see where I was just then?'],
    struck: ["Oi! I'm on one hand here!", "Don't! It's a long way! It's quite a long way!", "Oi! I've only just got down!"],
    trodden: ['You can use my head, everybody does.', 'Up you go!'],
  },
  card: (n) => ({
    title: 'Pim Latchet',
    sort: 'STEEPLEJACK',
    text: 'A young tree frog gone grey with other people\'s dust, all knees, with a plank across his back so that there is always somewhere to sit. One eye is on you. The other is on the drop. One hand has hold of the wall, and has had for some time, and it has gone white.',
    facts: ['Climbed: everything', n.flag('pim.down') ? 'Climbed down: one thing' : 'Climbed down: nothing, yet', n.flag('pim.down') ? 'Name on the wall: crossed off' : n.said('pim', 'loft') || n.said('pim', 'flooded') ? 'Name on the wall: not crossed off' : 'Bandaged foot: this one'],
  }),
};
