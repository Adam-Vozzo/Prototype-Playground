/**
 * The four who stopped the loom. Each let go of the one thing they were good at, and each has been punishing themselves since for a harm
 * that didn't happen. The proof is lying about in their own region. Bringing it back is what forgiving is; so is saying no, which they take well.
 */
import type { Game } from '../../game/types';
import { ask, speaker, type Exchange, type Mind } from '../../people/talk';
import { bout } from '../bouts';
import type { Hand } from '../now';
import type { Part } from './kind';

const forgive = (h: Hand) => (g: Game) => {
  g.save.flags['forgiven.' + h] = 1;
  g.save.flags['refused.' + h] = 0;
  g.sound.play('moment.truth', g.player.pos, { gain: 0.7 });
};
const refuse = (h: Hand) => (g: Game) => void (g.save.flags['refused.' + h] = 1);
const settled = (m: Mind, h: Hand) => !!m.flag('forgiven.' + h);

/* ------------------------------------------------------------------ Master Murrey */
export const M = speaker('Master Murrey', 'low');
const murreyNote = (m: Mind) => [
  M('That is my door. That is the paper Annie keeps for the milk.', 'think'),
  M("'It came at a walk, so we walked.'"),
  M('Read me the number again.'),
  ask(M('How many out?', 'whisper'), [
    'Forty-two.',
    [
      M('There were forty-one of us.', 'shake'),
      M('She had the baby.', 'nod'),
      M("What colour's the cat?"),
      ask(M('Go on. It matters. It is a fast blue or it is not.', 'point'), [
        'Blue to the elbow.',
        [
          M("That'll be there for good, then. That's good woad, that."),
          M("They banged on the door. I'd the stirring on. I did hear it. I thought: whoever that is can wait till I've done this. And then it was very quiet, and I didn't like to go and look.", 'sad'),
          M("All this time I've not liked to go and look."),
          murreyAsk(m),
        ],
      ]),
    ],
  ]),
];
const murreyAsk = (_m: Mind) =>
  ask(
    M("I'm sorry.", 'sad'),
    ["Nobody's cross.", [M('No. She says that. She always said that when they were.', 'laugh', forgive('murrey')), M('Is there soup there still? Is it any good? What colour is it?', 'nod')]],
    ['You could have gone and looked.', [M('I could. It was forty steps.', 'nod', refuse('murrey')), M("You keep that. I'd sooner somebody did.")]],
  );
const murreyAsks: Exchange[] = [
  { id: 'note', ask: 'There was a note on your door.', when: (m) => m.n.page('tide') && !settled(m, 'murrey') && !m.flag('refused.murrey'), say: murreyNote },
  { id: 'again', again: true, ask: 'I came back about the note.', when: (m) => !!m.flag('refused.murrey') && !settled(m, 'murrey'), say: (m) => [M("Forty steps. I've paced it since. Thirty-eight, if you're worried.", 'think'), murreyAsk(m)] },
  {
    id: 'colours',
    ask: 'The colours are good.',
    say: () => [M('Which?', 'think'), ask(M('Which ones?'), ['The red.', [M('Eleven dips. You can stand in front of that red and feel it on your face.', 'nod')]], ['The blue.', [M("The blue's what got out. It's a good blue. That's the trouble with it.", 'sad')]], ['All of them.', [M("Nobody ever says all of them. They hold one up and say, have you got it in brown.", 'laugh')]])],
  },
  {
    id: 'stay',
    ask: 'What was the stay for?',
    say: () => [
      M('To make a colour you want fire. Let the fire down, no colour. No colour, no last row. No last row, nobody comes with the shears.', 'point'),
      M("I'd two spoons of alum in my hand when I thought of it. I put them back in the jar. That was all it was. Anybody could have done it. That was what frightened me."),
      M("I kept it in, though. A thumb high. You don't let a fire right out. You would never get it back the same.", 'whisper'),
    ],
  },
  {
    id: 'street',
    ask: 'Tell me about the street.',
    when: (m) => !settled(m, 'murrey'),
    say: () => [
      M('Take a street. Forty-one persons. Add woad, all there is, when nobody is watching the sluice.', 'low'),
      M('Leave.'),
      M("It's behind the blue door, now the pumps are going. I'll not come with you. You'll see the line it got to. It's very even.", 'sad'),
    ],
  },
  {
    id: 'outside',
    ask: 'Did you ever find the colour of what is outside?',
    when: (m) => m.n.page('sample'),
    say: () => [M("Six hundred and eleven. I've a pin for it. I'd have seen it that Friday, going by.", 'think'), M("If you get up there before I do, don't tell me it's blue. If it's blue I'll be furious.", 'point')],
  },
  {
    id: 'madder',
    ask: 'Madder is doing the awnings in Selvage.',
    when: (m) => m.n.met('madder') > 0 && m.n.is('#dyer'),
    say: () => [M("On their own? What with? They'll have too much alum in it.", 'shake'), M("Nine years old and went in up to the ears, and came out like paper. I said it was useful, to have one white thing about. I shouldn't have said it was useful.", 'sad')],
  },
  { id: 'kettle', ask: 'They left the kettle on for you.', when: (m) => settled(m, 'murrey'), say: () => [M("I've been in. I turned it off.", 'nod'), M("Then I turned it on again. I thought, I'd like a cup of tea.", 'laugh')] },
];

/* ------------------------------------------------------------------ the Provost */
export const P = speaker('The Provost', 'low');
const provostNote = (): ReturnType<Exchange['say']> => [
  P('Paper rustles.', 'think'),
  P('Read it to us. Quietly.'),
  P("'You have woken our Elsie eleven times.' Yes. We are sorry about Elsie. Go on.", 'sad'),
  P("'She takes the dog.'"),
  P("'She went over the landing first, and fetched the Hoopers.'"),
  ask(P('The Hoopers are ninety. They were in bed. We rang, and a person of four went over the landing.', 'think'), [
    "There's a bit about the note.",
    [
      P("'Could it be a nicer note.'"),
      P('We never opened them. We thought we knew what they said. We thought they would all be the same letter, and that it would be: too late.', 'sad'),
      provostAsk(),
    ],
  ]),
];
const provostAsk = () =>
  ask(
    P('We should have liked to be sooner. We were always as soon as we could be.', 'low'),
    ['You were soon enough for Elsie.', [P('Yes.', 'nod', forgive('provost')), P('We shall try for a nicer note.')]],
    ['It did wake everybody.', [P('It did. That is what is wrong with it, and it is also what it is for.', 'nod', refuse('provost')), P('Leave the letter. We will read it again when it is quiet.')]],
  );
const provostAsks: Exchange[] = [
  { id: 'letter', ask: 'I found a letter in one of your bells.', when: (m) => m.n.page('stopped') && !settled(m, 'provost') && !m.flag('refused.provost'), say: provostNote },
  { id: 'again', again: true, ask: 'About that letter.', when: (m) => !!m.flag('refused.provost') && !settled(m, 'provost'), say: () => [P('We have read it nine times. It says thank you, near the bottom. We had missed that.', 'think'), provostAsk()] },
  {
    id: 'toll',
    ask: 'Why do you ring the Toll?',
    say: () => [
      P('The reed comes down. We cannot stop it. We can see it start to move, a little before it moves.', 'low'),
      P('So we ring. People have about as long as it takes to find a shoe.'),
      P('It was all we could do. We have done it every time. We do not know if it was any good. Nobody has written.', 'sad'),
    ],
  },
  {
    id: 'stay',
    ask: 'Why forbid the strings?',
    say: () => [P('Every string lifts a thread. No string, no row. No row, no last one.', 'low'), P('It meant no singing. There were four hundred in the choir. We told them it was for a week.', 'sad'), P('They were very good about it. We could hear them being good about it.')],
  },
  {
    id: 'hob',
    ask: 'Is Hob all right up here?',
    when: (m) => m.n.is('#provost'),
    say: () => [P('He has the rope. He rings it as if he is knocking on a door.', 'nod'), P('He left us because of the quiet. He was right. We did not say so at the time. We said hush.')],
  },
  { id: 'hour', ask: 'What will you do with an hour off?', when: (m) => m.n.is('#provost'), say: () => [P('Nothing. We shall listen to nothing. We have wanted to for eleven generations.', 'nod'), P('We tried it this morning. We could hear somebody laughing, a long way down. We listened to that instead.')] },
  { id: 'nicer', ask: 'Did you find a nicer note?', when: (m) => settled(m, 'provost'), say: () => [P('The Sexton has put a sock on the clapper. It is a good deal nicer. It is somebody\'s sock.', 'laugh')] },
];

/* ------------------------------------------------------------------ the Treadler */
export const N = speaker('The Treadler', 'low');
const treadlerNote = (): ReturnType<Exchange['say']> => [
  N('You went along the Low Road, did you, in the dry.', 'think'),
  N("Don't tell me what's there, love, I know what's there, I heard it go in over the doorsteps one at a time and I couldn't turn round.", 'sad'),
  ask(N('I never could turn round.'), [
    'There was a flower show. You came first.',
    [
      N('They never held it.', 'think'),
      ask(N('They never held it that year, not with me sat down.', 'shake'), [
        'They held it. Then they left, by the wheel.',
        [N('All of them?'), ask(N('All of them, with the little ones?', 'whisper'), ['Sixty-four. They left the lamps on for you.', [N("That'll be Cam, he never could put a lamp away.", 'laugh'), N('I thought those were just what you see when you hold your breath.'), treadlerAsk()]])],
      ]),
    ],
  ]),
];
const treadlerAsk = () =>
  ask(
    N('I felt a hand, you know, going past, a lot of hands, and I thought it was fish.', 'sad'),
    ['One of the flowers is alive.', [N('Is it.', 'nod', forgive('treadler')), N("Well, I'd better not cry on that one.", 'laugh')]],
    ['You did drown their street.', [N('I did, it was that or the lot of us, and I would do it again, and it was still their street.', 'nod', refuse('treadler'))]],
  );
const treadlerAsks: Exchange[] = [
  { id: 'show', ask: 'I found your street.', when: (m) => m.n.page('lowroad') && !settled(m, 'treadler') && !m.flag('refused.treadler'), say: treadlerNote },
  { id: 'again', again: true, ask: 'About the Low Road.', when: (m) => !!m.flag('refused.treadler') && !settled(m, 'treadler'), say: () => [N("I've been sat here thinking about jam jars.", 'think'), treadlerAsk()] },
  { id: 'stay', ask: 'Why did you put your foot down?', say: () => [N('You sit on the bottom and you put a foot on each and you do not get up, and it cannot go, and that is all I know about looms.', 'low'), N("Forty years I'd made it go, and it took me one afternoon to stop it, and I'd brought sandwiches.")] },
  { id: 'breath', ask: 'How long were you holding your breath?', say: (m) => [N('What day is it?', 'think'), ask(N('No, what day is it?'), ['Friday.', [N("Oh, that's not so bad.", 'laugh')]], [m.n.is('#row') ? "It's later than it was." : "It's a quarter to.", [N("It had only just gone dinner when I started, love, so it can hardly have been any time at all.", 'laugh')]])] },
  {
    id: 'foot',
    ask: 'Would you like to put your foot up?',
    say: (m) => [N("I'd like that more than anything there is, only I've nothing to put it on.", 'sad'), m.n.is('#treadler') && m.game.save.notions.cushion ? N("There was a cushion here somewhere, a red one, you have it, dear, it's full of pins.", 'offer') : N("There's a rock, but he's asleep.", 'point')],
  },
  { id: 'snell', ask: 'Did a tall gentleman come and sit with you?', when: (m) => m.n.said('snell', 'chapel'), say: () => [N("Somebody told me about rain, a very nice voice, ever so sad, I couldn't say thank you with my cheeks full.", 'nod'), N("You'll say thank you to him for me, whoever he was.")] },
  { id: 'up', ask: 'Is your foot up?', when: (m) => settled(m, 'treadler'), say: () => [N("It's up, it's up, look at it, I'd forgotten it had a heel.", 'laugh')] },
];

/* ------------------------------------------------------------------ the Reader */
export const R = speaker('The Reader', 'whisper');
const readerNote = (): ReturnType<Exchange['say']> => [
  R('You say you found a room.', 'think'),
  R('There is no room there. I would have read it.'),
  ask(R('You say'), [
    'The corners were turned down.',
    [
      R('What corners?', 'think'),
      R("I read what is there. I have only ever read what is there. If I read it, it happened. The boy went through the ice. I read it out. I have the voice for it still.", 'sad'),
      ask(R('It was a Tuesday. I read it out.'), [
        "His card's in the drawer. You skipped it.",
        [
          R('I skipped it.'),
          R('So he', 'think'),
          ask(R('So he what?'), [
            "He went home. He's in the kitchen in Selvage, for all I know.",
            [R('Eleven persons. The bandstand. Hooper, both.', 'whisper'), R('The cat.', 'whisper'), R('Did I do that?'), readerAsk()],
          ]),
        ],
      ]),
    ],
  ]),
];
const readerAsk = () =>
  ask(
    R('Is that allowed?', 'sad'),
    ['It is if you did it.', [R('I let them off.', 'nod', forgive('reader')), R('I let them all off. What do you do, when you have done something? Do you sit down?')]],
    ['You read plenty of the others.', [R('Yes. I remember those better.', 'nod', refuse('reader')), R('Is it all right if I go on remembering them?')]],
  );
const readerAsks: Exchange[] = [
  { id: 'corners', ask: 'I found a room that is not in the index.', when: (m) => m.n.page('misfile') && !settled(m, 'reader') && !m.flag('refused.reader'), say: readerNote },
  { id: 'again', again: true, ask: 'The room with the turned corners.', when: (m) => !!m.flag('refused.reader') && !settled(m, 'reader'), say: () => [R('I went and stood outside it. I counted the drawers through the door. Then I came back. Is that what people do?', 'think'), readerAsk()] },
  {
    id: 'own',
    ask: 'There is one in there with your name on.',
    when: (m) => settled(m, 'reader'),
    say: () => [R('Yes. I expect there is.', 'think'), ask(R('Do you want me to know what it says?'), ['Do you want to?', [R('No.', 'nod'), R('No! Is that what it feels like? It feels like a window.', 'laugh')]], ['It might be nice.', [R('It might. I think I will let it be nice in the drawer.', 'nod')]])],
  },
  { id: 'stay', ask: 'What did you do, to stop it?', say: () => [R('There is a card with one hole in it. You have seen it. It is in a frame.', 'low'), R('I had read every one before it. I picked that one up, and I said the set was incomplete, and I sat down.', 'think'), R("It was the only thing I have ever said that I didn't read first.")] },
  { id: 'now', ask: 'What do I do next?', say: () => [R("I don't know.", 'think'), R("I don't know! Do it, and I'll look.", 'laugh')] },
  {
    id: 'quillon',
    ask: 'Does Quillon read to you?',
    when: (m) => m.n.is('#reader') && m.n.met('quillon') > 0,
    say: () => [R("He does the voices. He's not good at them. There was a door in it, in chapter two, and nobody has gone through it yet.", 'laugh'), R("He asked me did I want to know who did it. I said, don't you dare.")],
  },
];

const hand = (who: Hand, line: ReturnType<typeof speaker>, first: Exchange, asks: Exchange[], idle: string[], prompts: string[], leave: [string, string][]): Part['voice'] => {
  const second = bout(who, line);
  return { line, prompts, leave, idle: idle.map((t) => [t]), opens: [first, second.open], asks: [second.ask, ...asks], services: [] };
};

export const murrey: Part = {
  voice: hand(
    'murrey',
    M,
    { id: 'after', when: (m) => m.n.is('#dyer'), say: () => [M("Sit down if you can find a bit that's dry. That bit isn't.", 'point'), M("It's gone very quiet. I keep reaching for the paddle.")] },
    murreyAsks,
    ['Two of alum. One of patience. I always run out of the second first.', "I've been washing my hands. There's a pair of hands under here somewhere.", 'Black is what you get when you never throw anything away.'],
    ['Go on. It wants another minute anyway.', 'Well?', 'Ask. I am only soaking.'],
    [
      ['Goodbye, Master Murrey.', "Rinse, on your way out. Everybody forgets to rinse."],
      ["I'll leave you to dry.", 'That will be a novelty.'],
    ],
  ),
  barks: { pass: ["Mind. That's yellow.", 'Is it still wet? No. Well.'], toll: ["That's her ringing. Get under the copper."], struck: ["That'll bruise blue. Everything does."], trodden: ['Get your boots off my good black.'] },
  card: (n) => ({
    title: 'Master Murrey',
    sort: 'DYER · ONE OF FOUR',
    text: 'An old badger who has fallen into, or been splashed by, or had to test, every colour there has ever been, and has come out the far side of them black. His shirt was white. He can tell you what day it was white.',
    facts: ['Colours made: 610', 'Colours missing: one', n.flag('forgiven.murrey') ? 'Street: blue, empty, all well' : 'Street: he will not look'],
  }),
};
export const provost: Part = {
  voice: hand(
    'provost',
    P,
    { id: 'after', when: (m) => m.n.is('#provost'), say: () => [P('Come in. You may walk normally.', 'nod'), P('We can hear you have a stone in your boot.')] },
    provostAsks,
    ['We can hear the town from here. Somebody is frying something.', 'It is a quarter to. We used to say so. It upset people.', 'Say something. It need not be useful. We should like to hear it stop.'],
    ['Speak up. We never thought we should say that.', 'We are listening. We are always listening. This is the nice kind.'],
    [
      ['Good night, Provost.', 'Good night. Good night. That was only the echo.'],
      ["I'll go quietly.", "You needn't."],
    ],
  ),
  barks: { pass: ['You have a crack. So have we.', 'Mind the strings. No, never mind them. Play something.'], toll: ['That is ours. That is us, that note.'], struck: ['Do not. We are only just quiet.'], trodden: ['It rings better lower down.'] },
  card: (n) => ({
    title: 'The Provost',
    sort: 'KEEPER OF THE STRINGS · ONE OF FOUR',
    text: 'A bell four metres tall with a chain of office and one long arm inside it. There is a groove worn in the bronze at the height of the hand. It is on the inside, where a hand would have to have been every time.',
    facts: ['Rung by: itself', 'Letters received: 211', n.page('stopped') || n.flag('forgiven.provost') ? 'Letters opened: one' : 'Letters opened: none', n.is('#provost') ? 'Clapper: in your hat' : 'Clapper: in there somewhere'],
  }),
};
export const treadler: Part = {
  voice: hand(
    'treadler',
    N,
    { id: 'after', when: (m) => m.n.is('#treadler'), say: () => [N("Oh, that's better, that's better, I've had that in since before you were born.", 'laugh'), N("Come round here where I can see you, you've got very small cold feet, has nobody told you.", 'point')] },
    treadlerAsks,
    ['I keep breathing in, love, and there it is again, there is always some more of it.', "Listen to the shuttle going, that's me did that, well, that's me stopped not doing it.", 'You could fit in my thimble, and you would want to bring a friend.'],
    ['Say it up here, by the ear, you can sit on the shoulder.', 'Go on then, one thing at a time, I do everything one thing at a time.'],
    [
      ['Goodbye, Nan.', 'Mind the step up, love, it is as big as you are.'],
      ["I'll let you rest.", "You won't be letting me, I've started."],
    ],
  ),
  barks: { pass: ['Is that you by my foot?', "Don't get trodden on, love."], toll: ["That'll be them, up there, ringing, well I never."], struck: ['Somebody tickling.'], trodden: ["That's it, climb up."] },
  card: (n) => ({
    title: 'The Treadler',
    sort: 'KEEPER OF THE PEDALS · ONE OF FOUR',
    text: 'An old woman the size of a house, sitting. Fish have been in and out of the shawl for a long time and she has not liked to disturb them. Her face is round because the cheeks are full.',
    facts: [n.is('#treadler') ? 'Breath: out, at last' : 'Breath: held', 'Feet: two, both cold', 'Flower show: first, twenty-nine times', n.flag('forgiven.treadler') ? 'Foot: up' : 'Foot: down'],
  }),
};
export const reader: Part = {
  voice: hand(
    'reader',
    R,
    { id: 'after', when: (m) => m.n.is('#reader'), say: () => [R('You come in.'), R('No. You came in. You had already done it, and then I saw. Is it always like that?', 'think'), R("It's very quick.")] },
    readerAsks,
    ['A drawer was open. I closed it. Nobody told me to.', 'I had a thought and I did not know how it would end.', 'Somebody walked past. I said "who is it?" You should have heard me say it.'],
    ['What is it?', 'You are going to say something. What?', 'Go on. I like this part.'],
    [
      ['Goodbye.', 'Is it? For how long? No. No, let me.'],
      ["I'll be back.", 'Will you?'],
    ],
  ),
  barks: { pass: ["Oh! It's you. I didn't know.", 'What is that? Is that yours?'], toll: ['Bells! What are they for? I used to know that.'], struck: ['That hurt. I had no idea it was going to.'], trodden: ['Are you up there? How did you get up there?'] },
  card: (n) => ({
    title: 'The Reader',
    sort: 'READER OF CARDS · ONE OF FOUR',
    text: 'Something very thin and very old, all fingers, with a card in each hand and ink to the second knuckle. The eyes go from side to side when it looks at you. When they get to the edge of you they go back and start on the next line down.',
    facts: n.is('#reader') ? ['Knows: what it can see', 'Fears: nothing in particular, which is new', 'Questions asked: rising'] : ['Knows: what you are about to do', 'Questions asked: none', 'Next: you lower the Lens'],
  }),
};
