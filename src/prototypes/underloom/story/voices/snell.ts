/**
 * Mr Snell, the Finisher. He is courteous, exact and tired; he never lies, never says "must", and offers you tea because he would like you
 * to have some. He is right, and so are the people who stopped him. Six meetings: across the gap (no words), the box, the bench, the
 * umbrella, his office, and the Fell. After each of the middle three he has gone when you look round.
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
  g.player.feed(1);
  g.player.heal(1);
  if (g.player.cold !== undefined) g.player.cold = 0;
  g.save.flags['snell.tea'] = (g.save.flags['snell.tea'] ?? 0) + 1;
};
/** What they told him in the box, as he'd repeat it. */
export const answered = (m: Mind) =>
  m.flag('snell.answer.finish') ? "You told me once that you'd have finished it." : m.flag('snell.answer.leave') ? "You told me once that you'd have left it alone." : m.flag('snell.answer.unsure') ? "You told me once that you didn't know what you'd have done." : null;

/** Where they have met: at the end of a row, and then, perhaps, across a gap. */
const before = (m: Mind) =>
  m.flag('scene.snell.hat') ? 'I raised my hat to you at the Creel. You had your hands full.' : 'We have met. You were at the end of a row, and I had the scissors. I have been hoping to apologise at more length.';
const finishing = () => [
  S('Cloth. When the last row is done it is cut off, and rolled, and put away, and the next one is started. I have done ten.', 'fold'),
  S('It is one stroke. Nobody feels it. I know that because I asked them. One lady said it was like remembering where she had left something.'),
  S('Then I sweep up, and wash the floor. Then I generally go for a walk.'),
];
const opens: Exchange[] = [
  {
    id: 'box',
    when: (m) => at(m, box),
    say: (m) => [
      S("Good evening. Do sit. I don't think this is anybody's box, but if it's yours I'll go.", 'nod'),
      S(`I ought to say who I am, since you can't see. ${m.n.said('snell', 'bench') ? "It's Snell. We've had tea." : `Snell. ${before(m)}`}`, 'fold', leaves('box')),
      S("There's a flask on the ledge, by your left hand. It's tea. I made it properly. Nobody has asked me to, so please don't feel that they did.", 'offer'),
      S('I had hoped to put a question to you. You are free to say no.'),
      ask(
        S('Suppose there is a cloth with one row still to do. Everyone in it is well. They have had the same evening for eleven generations. Finish it, and it ends. Leave it, and it wears through. What would you have done?', 'fold'),
        ['Finished it.', [S("Thank you. People do say that. They generally say it about somebody else's cloth.", 'nod', told('finish')), S("I'll remember that you said it kindly.")]],
        ['Left it alone.', [S('Yes. So did they. I have a great respect for it.', 'nod', told('leave')), S('I only wish it held.', 'sad')]],
        ["I don't know.", [S('No. Nor do I, and I have been asked for longer.', 'nod', told('unsure')), S("It's the best answer I have had from in there. I've had Provosts.")]],
      ),
    ],
  },
  {
    id: 'bench',
    when: (m) => at(m, bench),
    say: (m) => [
      S(m.n.said('snell', 'box') ? "Ah. We've met, through a grille. Do sit down. It's dry, this end." : `Do sit down. It's dry, this end. Snell. ${before(m)}`, 'hat', leaves('bench')),
      S('I come here to look at cloth that nobody is asking me about.', 'sit'),
      S(`That red is very good. Master Murrey did it the week his street flooded. ${m.flag('forgiven.murrey') ? "He believed he had drowned them, you know. I told him I'd no record of it. I'm so glad somebody has made him listen." : "He believes he drowned them, you know. I told him I've no record of it. I would have. He said that was just the sort of thing I'd say."}`, 'think'),
      ask(
        S('Will you have some tea? I bring two cups. One lives in hope.', 'offer'),
        ['Yes, please.', [S("There. It's from a set of twelve. The other eleven are out on loan. I'm told there is a bean in one of them.", 'pour', tea)]],
        ['No, thank you.', [S("Quite all right. I'll pour it, and it can sit here and be offered.", 'pour')]],
      ),
    ],
  },
  {
    id: 'chapel',
    when: (m) => at(m, chapel),
    say: (m) => [
      ...(m.met ? [] : [S(`Good evening. Snell. ${before(m)}`, 'bow')]),
      S("Come in under this. It's only an umbrella, but I have explained the position to it.", 'umbrella', leaves('chapel')),
      S("I came to sit with her. One does. She can't talk, she's holding her breath, so I told her about the weather. I had to go and look at some first."),
      S("They left their lamps on for her when they went. Sixty-four. I've been round with the oil.", 'nod'),
      S("I'm not here to ask her for anything. It would be a poor sort of visit.", 'shake'),
    ],
  },
  {
    id: 'office',
    when: (m) => at(m, office),
    say: (m) => [
      S("Please don't get up. No. You haven't sat down. Please do that, and then don't get up.", 'hat', leaves('office')),
      S("That chair is yours. It has been yours since I ordered two.", 'offer'),
      ask(S("I've just made it. Would you?", 'offer'), ['Yes, please.', [S('This is the twelfth cup. I kept it back. I had a feeling there would be a visitor, and I was only out by a generation or so.', 'pour', tea)]], ['No, thank you.', [S("Then I'll put the saucer on top, and it will keep. Things do, here.", 'pour')]]),
      S("Now. I have your file. I read it again this evening. There is nothing in it.", 'think'),
      S("Four thousand people upstairs, and I can tell you what each of them will have for supper on the last night. You, I haven't the least idea. I can't tell you how restful it is.", 'nod'),
      ...(m.n.flag('snell.tea') > 1 ? [S('You always say yes to tea. I had put that down in pencil. I have rubbed it out again. It ought to be a surprise.', 'offer')] : []),
    ],
  },
  {
    id: 'still-here',
    again: true,
    when: (m) => at(m, office) && m.n.is('#dyer+#provost+#treadler+#reader'),
    say: () => [S('All four. Then it is only you.', 'nod'), S("Go down to the middle, when you're ready. Take your time over it. I've a second pot on.", 'offer')],
  },
];
const asks: Exchange[] = [
  {
    id: 'cut',
    ask: 'It was you who cut the stitch.',
    when: (m) => m.n.is('#caught') && !at(m, fell),
    say: () => [
      S('Yes.'),
      S('One row was wearing through, under everybody, and four people were leaning on it in good faith. I thought that if a stitch went climbing towards the town, they would let go to catch it.', 'fold'),
      S("They didn't. You did. I hadn't reckoned on anybody.", 'sad'),
      S('I am sorry about your wrist.'),
    ],
  },
  {
    id: 'cut-me',
    ask: 'You cut the thread I was on.',
    when: (m) => !m.n.is('#caught') && !at(m, fell),
    say: () => [
      S('Yes. I did ask. I did not wait to be answered, and that is not the same as asking.', 'sad'),
      S('There was one stitch that I wanted to come loose. I had not seen that there was anybody on it. One ought to look.', 'fold'),
    ],
  },
  {
    id: 'job',
    ask: 'What is it that you do?',
    // Whoever has met one of the four has heard already. Anybody else has to ask him twice.
    when: (m) => !at(m, fell) && !m.n.hands && !m.n.is('#truth'),
    say: () => [
      S('I finish things.', 'fold'),
      ask(S("I'll say more, if you ask me twice. I have found that people would generally rather I didn't, over tea."), ['Then I am asking twice.', finishing], ['Once will do.', [S('Thank you. It is a very nice evening for not talking about it.', 'nod')]]),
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
      S(`You have taken out ${m.n.hands === 1 ? 'one of the stays' : m.n.hands === 2 ? 'two of the stays' : 'three of the stays'}. ${m.flag('quillon.sent') ? 'You wanted the Beat to stop hurting people. It will.' : "I don't think anybody had told you what it was. I am not sure that anybody had told me about you."}`, 'nod'),
      S('I ought to thank you, and I find I can\'t do that without first telling you what they were for. They were for stopping me.', 'fold'),
      S('When the last one is out there will be one more row, and then I am sent for. I thought you should hear it from the person it suits.', 'sad'),
    ],
  },
  {
    id: 'tired',
    ask: 'You look tired.',
    when: (m) => at(m, bench, chapel, office),
    say: () => [S('Yes.', 'nod'), S("Nobody has asked me that since the fourth cloth. It's the standing. I was made to be open or shut, and I have been shut, and waiting, for rather a long time.", 'think'), S('Thank you for noticing. It has done me good.')],
  },
  {
    id: 'glove',
    ask: 'Your glove has been mended.',
    when: (m) => at(m, bench, office),
    say: () => [
      S("It was cut from the inside. Something in the sweepings took a piece out of it. I'd bent down to see if it was all right.", 'think'),
      S('I darned it with what was lying about. You may recognise the colours. I have never liked to say so.', 'offer'),
    ],
  },
  {
    id: 'black',
    ask: "I'd have thought you'd wear black.",
    when: (m) => at(m, bench, box),
    say: () => [S('Black would be presuming.', 'shake'), S('People see it at the door and think something sad has happened. Usually I am only early.')],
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
      S('It goes on for as long as it holds. I should say two winters. There is no winter, but you know what I mean.', 'think'),
      S("Then it goes at the worn place, by itself. That isn't a cut. That's a tear. I saw one, when I was new. I would rather you didn't.", 'sad'),
    ],
  },
  {
    id: 'was-i',
    ask: 'What was I?',
    when: (m) => at(m, office) && m.n.is('#truth'),
    say: () => [
      S('Ends. Nine of them, if I counted properly. You were on my floor when I had cut the last one, over by the wall.', 'nod'),
      S('I am a careful sweeper. I remember looking at that corner, and deciding it was clean enough.', 'think'),
      S("She comes in with a basket, after. She has come every time. She thinks I don't see her. She's the size of a house.", 'offer'),
    ],
  },
  {
    id: 'roll',
    ask: 'What is it like for them, on the roll?',
    when: (m) => at(m, office),
    say: () => [
      S('They have one evening, the last, and they have each other. They are not unhappy. They do not go on.', 'fold'),
      S("I won't tell you that it's the same as being well. You've been to the dance. You would know I was being kind."),
    ],
  },
  {
    id: 'way',
    ask: "Isn't there any other way?",
    when: (m) => at(m, office),
    say: (m) => [
      S('People have looked. A cloth comes off the loom when it is cut. It is the only way anybody has ever had it off.', 'think'),
      S('If somebody had hold of every edge of it, all at the same moment, and there was one person who knew the knot, I suppose it might come off whole. I have never had the hands. I have two, and you know what they are.', 'unglove'),
      S(
        m.n.forgiven === 4 ? 'You would want the four who are holding it now, and you would want them to have forgiven themselves. I gather you have been round.' : `You would want the four who are holding it now. They would have to be able to look at each other. At present ${m.n.forgiven ? 'some of them' : 'they'} can't look at a kettle.`,
        'fold',
      ),
      S("I don't recommend it. I don't know what it would be like. I only think I would have liked to see it.", 'sad'),
    ],
  },
  {
    id: 'next',
    ask: 'What comes after this cloth?',
    when: (m) => at(m, office, chapel) && (m.n.been('cards.blanks') || m.n.is('#truth')),
    say: () => [S('The next one. They are in the Blanks, waiting to come in. I look in on them.', 'nod'), S("They haven't complained. I think they are very small.")],
  },
  {
    id: 'stop',
    ask: "Couldn't you just not do it?",
    when: (m) => at(m, office) && m.n.said('snell', 'if-not'),
    say: () => [S("I have been just not doing it for eleven generations. It's the hardest work I have ever had.", 'sad'), S("I'm not complaining. The tea is better.")],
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
    toll: ['There they go. She has a very good arm, for a bell.', "I'll wait with you, if you'd like somebody to."],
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
