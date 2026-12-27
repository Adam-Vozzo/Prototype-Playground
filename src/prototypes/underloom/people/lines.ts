import type { Game, ScanCard, TalkLine } from '../game/types';
import { commissionState, deliverNib, payCommission, progress, takeCommission } from '../sim/commissions';
import { give, sewn, sewUp } from '../sim/items';
import { giveNotion, torn } from '../sim/notions';
import { rest } from '../sim/rest';
import { advice, openShop } from '../sim/shop';
import { after, ask, converse as talk, count, set, speaker, times, type Exchange, type Mind, type Speaker, type Voice } from './talk';
import { now } from '../story/now';
import { about } from '../story/gossip';
import { next, wood } from '../story/next';
import { hear, lost } from '../story/rumours';
import { strange } from '../story/strangers';
import { twoOf, untrue } from '../story/truth';
import type { Part } from '../story/voices/kind';
import { farthing } from '../story/voices/farthing';
import { murrey, provost, reader, treadler } from '../story/voices/hands';
import { madder } from '../story/voices/madder';
import { pim } from '../story/voices/pim';
import { snell } from '../story/voices/snell';
import { more, type More } from '../story/voices/town';
import { wray } from '../story/voices/wray';

export type { Who, Speaker } from './talk';

const job = (m: Mind, id: string) => commissionState(m.game, id);
const toldSnell = (g: Game) => void (g.save.flags['told.snell'] = 1);
/** Was the last bed the one by her stove? */
const slept = (m: Mind) => !m.game.save.bedRoom || m.game.save.bedRoom === 'selvage.town';
const inTown = (m: Mind) => !m.room || m.room === 'selvage.town';
/** Yes or no to an errand. */
const offer = (l: TalkLine, id: string, yes: string, no: string, taken: TalkLine[], left: TalkLine[]): TalkLine => ({
  ...l,
  choices: [
    { label: yes, then: () => [{ ...taken[0], run: (g) => takeCommission(g, id) }, ...taken.slice(1)] },
    { label: no, then: () => left },
  ],
});

/* ------------------------------------------------------------------ Mother Oakum */
const O = speaker('Mother Oakum');
/** A bowl of it puts a stitch in, and there is always more. */
const soup = (g: Game) => {
  g.player.heal(1);
  g.save.flags.soup = (g.save.flags.soup ?? 0) + 1;
  g.sound.play('eat', g.player.pos);
};
const oakum: Voice = {
  line: O,
  prompts: ['What will it be?', 'Well? The pot can hear you too.', 'Go on. I turn slowly, but I do turn.', "Ask. I've nowhere to be. I've checked."],
  leave: [
    ['Nothing, thank you.', 'Then take nothing with you, and bring back the plate.'],
    ["I'll be off.", 'Mind the pot.'],
    ['Good night, Oakum.', "It's a quarter to. But good night."],
  ],
  idle: [
    ["The kettle's been about to boil since Tuesday. I don't rush it."],
    ["Somebody's sock is on my pipe. It's been there since spring, and I've grown fond of the left side."],
    ["They ask me if it's heavy. It's a house's worth of dinners. Of course it's heavy. That's the good of it."],
    ['I put an onion in the stove door last night and a different onion came out.', "I've cooked it. I didn't like to start an argument."],
    ['If you see the Three, they owe me for one supper. They ate it as three and they want to pay as one.'],
    ['Sit where you like. If it says anything, sit somewhere else.'],
    ["Your scarf's dry at one end. I noticed, that's all. I notice wet things."],
  ],
  opens: [
    {
      id: 'nib',
      again: true,
      when: (m) => (m.nib && job(m, 'live-nib') !== 'paid') || job(m, 'live-nib') === 'done',
      say: () => [
        O('Is that for me? Hold it up. Let me see its feet.', 'think'),
        O("One. Two. Good, that's the lot.", 'offer', (g) => void deliverNib(g)),
        O("People hear 'stove' and they hear 'Nib' and they go quiet. It's for company. I said so on the slip. I was asked twice about the soup.", 'shake'),
        O('This is what I promised you. It can sleep in the ladle drawer. I shall call it Supper, so that it always comes.', 'laugh', (g) => void payCommission(g, 'live-nib')),
      ],
    },
    {
      id: 'first',
      say: (m) => [
        // She made them, and has never said (docs/underloom/world.md §6).
        ...(torn(m.game.save)
          ? [
              O("You're coming undone down one side. Hold still. This won't take a minute.", 'think'),
              O("There. Two good stitches. You'll take more of a knock now. I could do you with my eyes shut.", 'nod', (g) => (sewUp(g), after(g, () => sewn(g)))),
            ]
          : []),
        ...(m.n.is('#caught')
          ? [O("I'm Oakum. I sent for you, about a loose stitch that was tearing its way up here, and I see you've got it round your wrist already.", 'offer')]
          : [
              O("I'm Oakum. I sent for you. A stitch has come loose, and it's climbing towards this town, and everything tears behind it.", 'point'),
              O("It's all cloth. The hills, the town, me. It's on a loom, and the loom is stuck, and hits the one row over and over till it wears through.", 'think'),
              O('Somebody with a hook has to climb the Creel, where the bobbins are, and catch that stitch before it gets here.', 'point'),
              O("That's you. You've a hook. And you're leftover thread, so you'll go where we can't. We're woven in, and only stretch so far.", 'nod'),
            ]),
        O(`Here's a thimble, for coming. Wear it, and you'll bounce off whatever you land on.${m.n.is('#caught') ? '' : " The Creel's through that trapdoor round the back, by the blue rope: down a bit, and then a long way up."}`, 'offer', (g) => after(g, () => void give(g, { id: 'se-notion-first', kind: 'notion', what: 'thimble' }))),
      ],
    },
    {
      id: 'cut',
      when: (m) => m.met > 0 && !m.flag('told.snell') && !m.n.is('#truth'),
      say: (m) => [
        ask(
          O("Your thread's been cut. It didn't tear, a tear's got hair on it. Who did that?", 'point'),
          ...(m.n.met('snell')
            ? [['Mr Snell. He gave me his name.', [O("He'll have been sorry, too. Cutting's his work. I only know him to nod to.", 'nod')]] as [string, TalkLine[]]]
            : [
                ['A tall man, with his hands folded.', [O("That's Mr Snell. Cutting's his work. He'll have been sorry, too. I only know him to nod to.", 'nod', toldSnell)]] as [string, TalkLine[]],
                ["He asked if I'd mind.", [O("That's Mr Snell. Cutting's his work. Lovely manners. I only know him to nod to.", 'nod', toldSnell)]] as [string, TalkLine[]],
              ]),
        ),
      ],
    },
    {
      id: 'crack',
      when: (m) => m.met > 0,
      say: () => [
        O("There's soup, and there's a bed. Both are free. You'll get up from the bed with all your stitches in, and from the soup with a button in your teeth.", 'nod'),
      ],
    },
    {
      id: 'neighbour',
      again: true,
      when: (m) => m.neighbour && job(m, 'live-nib') !== 'paid',
      say: () => [
        O('That one already lives here. It has a hole, and a name, and it owes me for a crust.', 'shake'),
        O('One from out there, I said. One with nobody. Put that down before it gets ideas about being chosen.', 'point'),
      ],
    },
    {
      id: 'beaten',
      when: (m) => m.flag('death.beat') > 0,
      say: () => [
        O('The reed had you, I hear. You came back folded.', 'sad'),
        O("Stand by the stove a bit, you'll come up like bread. And next time, get under. A shelf will do. A Heddle will do, they kneel for it and there's room.", 'point'),
      ],
    },
    {
      id: 'bitten',
      when: (m) => m.died?.by === 'shuttlejaw',
      say: () => [
        O('You were somebody\'s dinner, and it took you home for it. A Shuttlejaw never eats out.', 'nod'),
        O("So you've the whole walk to change its mind. Kick. And stay in good light. It can't stand to be seen properly, which I put down to its upbringing.", 'point'),
      ],
    },
    {
      id: 'fell',
      when: (m) => m.flag('death.fall') > 0,
      say: () => [O('You fell off something. The floor sent you back.', 'sad'), O("Hold the jump and that hat will catch some air. It won't fly. It's a bell. But it falls very thoughtfully.")],
    },
    {
      id: 'died',
      when: (m) => m.deaths > 0,
      say: (m) => [
        slept(m) ? O('You came back in through the wall, quite flat, and then you filled out. I have seen it done worse.', 'think') : O("You've come undone since I saw you, and somebody has done you up. That's not my stitching.", 'think'),
        ...(m.flag('neat.times') ? [] : [O("Half your lint's out there, tied in a knot where you dropped. Fetch it if it's on your way. If it isn't, sleep on it. Things turn up.", 'nod')]),
      ],
    },
    {
      id: 'died-lots',
      when: (m) => m.deaths >= 4,
      say: (m) => [O(`That's ${times(m.deaths)}. I don't keep count. Quillon keeps count, and I asked him to stop telling me.`, 'sad'), O("You're allowed to stop for soup in between. It isn't a race. I've met what's winning.")],
    },
    {
      id: 'struck',
      again: true,
      when: (m) => m.sore,
      say: () => [O("That was my back. It's cast iron, so I expect it hurt you more. Show me your hook.", 'offer'), O("It's not bent. You were lucky, and I was asleep. Now. Were you wanting something, or was that it?")],
    },
    { id: 'hurt', again: true, when: (m) => m.hurt, say: () => [O("You're coming undone at the side. Stand still and sew it, or lie down and I'll look the other way.", 'point')] },
    {
      id: 'wheel',
      when: (m) => goods(m),
      say: () => [O("The big wheel's going round. My lids heard it before I did.", 'think'), O("I used to do an egg by that wheel. Two turns, and out. I've been guessing since, and it has been a long time to guess at an egg.", 'nod')],
    },
    {
      id: 'slept',
      when: (m) => m.flag('nights') > 0 && slept(m),
      say: () => [O('You talk in your sleep. It was mostly measurements.', 'laugh'), O('You asked how far down it went. I said it was past supper. That seemed to settle you.')],
    },
    {
      id: 'rattle',
      when: (m) => m.worn >= 4,
      say: () => [O("You rattle. I heard you from the fountain, and I'm mostly stove."), O("You can't wear them all, so wear the ones for where you're going. And get some felt on those boots. Half of what lives out there is only ears with somebody attached.", 'point')],
    },
    {
      id: 'quiet-bell',
      when: (m) => job(m, 'one-toll-off') === 'paid',
      say: () => [O("One short, last night. I count them, in bed. The one down in the net held its tongue.", 'nod'), O("Hob had two helpings. He never has two. He said it was for the nest.")],
    },
  ],
  // What one needs for the climb, and the two places that have it: called after them, so it is the last thing they hear. The second is for whoever
  // comes home from the first. Either will do for the Creel, and Quillon speaks to those who went to Wray first (story/next.ts).
  asides: [
    {
      id: 'worry',
      when: (m) => !m.n.is('#caught') && !m.n.is('tacking') && !m.n.is('ladder'),
      say: (m) => [
        O("You'll want more than a hook for the Creel. Go to Mothwood first, and learn to go straight up walls. After that, Teasel Wray, in the Drifts, has a pin you can stand on.", 'point', (g) => void (g.save.flags['told.wray'] = 1)),
        O(`That trapdoor's the way to all three.${m.n.met('wray') || m.flag('wray.down') ? '' : m.n.is('#carder') ? " Wray used to come up it for her tea. She's not been since that wind got up, and now it's dropped, and I've the lid off, listening." : " Wray used to come up it for her tea. She's not been since the wind got up, and I go on making it."}`, 'sad'),
      ],
    },
    {
      id: 'worry-wray',
      when: (m) => m.n.is('ladder') && !m.n.is('tacking') && !m.n.is('#caught') && !m.n.met('wray') && !m.flag('wray.down'),
      say: () => [O("You can get up a wall now. Teasel Wray's next, then, in the Drifts, for that pin. She'll say it's a loan.", 'point', (g) => void (g.save.flags['told.wray'] = 1))],
    },
  ],
  asks: [
    {
      id: 'wray',
      ask: 'Wray says to keep it in the oven.',
      when: (m) => m.n.met('wray') > 0 && !m.flag('wray.down') && !m.n.is('#carder') && m.n.said('wray', 'first'),
      say: () => [O("I am the oven. I've had it in since the wet winter.", 'nod'), O("She won't leave her Fleeces out in that wind. It's an engine that makes it, up in the mill. I'd go and turn it off, if I'd legs.", 'think')],
    },
    {
      id: 'toll',
      ask: 'What is the Toll?',
      say: () => [
        O("It's a warning. When you hear the bells, the loom is about to hit again, so get under something.", 'point'),
        O("The loom goes over the top of us, here in Selvage. Out there, whatever's left out is flat by the morning. We used to have a bandstand.", 'sad'),
      ],
    },
    {
      id: 'job',
      ask: 'Have you any work going?',
      when: (m) => job(m, 'live-nib') === 'none',
      say: () => [
        O('I want a Nib. Alive, with its feet on. There are plenty in the Thrums, under things.'),
        offer(
          O("It's to talk to. I've been one voice in this kitchen for a long time, and I'm starting to win the arguments.", 'sad'),
          'live-nib',
          "I'll find you one.",
          'Not just now.',
          [O('Go slow and go low. Put down a tuft of lint and look at something else. They can\'t bear to be watched making up their minds.', 'point'), O("Then pick it up and walk back here with it. Not a jar, not a sack. It'll want to see where it's going.", 'nod')],
          [O("Then I'll go on winning.", 'shrug')],
        ),
      ],
    },
    {
      id: 'job-open',
      ask: 'How do I catch a Nib?',
      when: (m) => job(m, 'live-nib') === 'open',
      say: () => [
        O("You don't. You're somewhere, and after a bit it's there as well. Crouch, have lint about you, and don't smell of Shuttlejaw."),
        O("If one squeaks they'll all go. Sit down and be boring. You've a very boring hat, it'll help.", 'laugh'),
      ],
    },
    {
      id: 'soup',
      ask: "What's in the soup?",
      say: () => [
        O('Barley. Water. A button, for iron.'),
        O("And the soup from before. There's always been some left when I start the next one, so, strictly, it's a hundred and ninety years old.", 'think'),
        O("You've gone quiet. That's the barley.", 'laugh'),
      ],
    },
    {
      id: 'stove',
      ask: 'Does it hurt, being a stove?',
      when: (m) => m.met > 1 && !m.n.is('#treadler'),
      say: () => [
        O('It aches when it goes out. It has gone out once.'),
        O('Somebody climbed down the pipe with a lit match in their teeth. I never saw who. Small hands, I was told, and wouldn\'t stay for breakfast.', 'think'),
        O("So I leave a bowl out. You never know what size they'll have grown to.", 'nod'),
      ],
    },
    {
      id: 'jaw',
      ask: 'Something out there has a mouth all the way down.',
      when: (m) => m.n.beast('shuttlejaw'),
      say: () => [
        O("Shuttlejaw. Four strides long, opens on the seam. It won't eat you where you stand. It'll take you home first. That's manners, and you can use it.", 'point'),
        O("Sparks, fire, a good lamp: it hates to be lit. And when it opens wide there's a pale place in the roof of it. I'm told. I was told by somebody's boots."),
      ],
    },
    {
      id: 'how-many',
      ask: 'How many live here?',
      when: (m) => m.met > 1,
      say: () => [
        O('A hundred and thirty-five, by the board. I cook for a hundred and thirty-six.'),
        O("There's somebody under the floor who counts us in at night. I send a bowl down. It comes up washed, which is more than I can say for the hundred and thirty-five.", 'nod'),
      ],
    },
    {
      id: 'hob',
      ask: 'Is Hob all right?',
      when: (m) => m.flag('met.hob') > 0,
      say: (m) => [
        O('He rang once, indoors, for a good reason, and it split him. I did the stitches. Wool, because it gives.'),
        m.game.save.doors['cr-hoist'] ? O("He told people no for forty years, and he's very careful with the other word. I hear he's had a delivery. He came all the way down here to tell me, and then he told me it was nothing.", 'laugh') : O("He told people no for forty years, and he's very careful with the other word. So now he has a gate that opens from the wrong side, and a clean step, and nothing ever comes. I send him a dumpling Thursdays, and he signs for it.", 'point'),
      ],
    },
    {
      id: 'heddle',
      ask: 'What are the tall things on stilts?',
      when: (m) => m.n.beast('heddle'),
      say: () => [O("Heddles. They comb lint out of the air, and drop most of it, and that's half the parish fed."), O("Climb one if you like. They don't mind. When the bells go it'll kneel down, and there's room under there for nine Nibs, or one of you and an apology.", 'laugh')],
    },
    {
      id: 'tale-needle',
      ask: 'Tell me a story.',
      when: (m) => m.met > 1,
      say: () => [O('A man swallowed a needle.', 'whisper'), O('It went round him for eleven years, and came out at the elbow, threaded.'), O("He had a very good coat after that. That's the end. It's a sad one if you knew the coat.", 'laugh')],
    },
    {
      id: 'tale-shadow',
      ask: 'Tell me another.',
      when: (m) => !!m.flag('said.oakum.tale-needle') && m.met > 2,
      say: () => [
        O('Two brothers had one shadow between them. When they fell out, it went to live with their mother.', 'whisper'),
        O("It still comes to supper. It's no trouble. It won't sit with a candle on both sides."),
      ],
    },
    {
      id: 'tale-step',
      ask: 'One more, and then bed.',
      when: (m) => !!m.flag('said.oakum.tale-shadow') && m.met > 3,
      say: () => [
        O("A girl counted the stairs to the cellar. Eleven down. Then she'd get what she came for, and count them back. Twelve up.", 'whisper'),
        O('Every day, for a year. Eleven down, twelve up.'),
        O("They moved her in the end. She's on the roof somewhere. She'll be all right. She's got a view.", 'sad'),
      ],
    },
    {
      id: 'supper',
      ask: 'How is the Nib?',
      when: (m) => job(m, 'live-nib') === 'paid',
      say: () => [O("Supper's very well. It's a good listener. It went home on the first night, and another one came in the morning and answered to the name, so I've said nothing.", 'laugh')],
    },
  ],
  services: [
    {
      ask: 'Is there any soup?',
      say(m) {
        const lines = [
          m.n.is('#treadler') && !m.flag('oakum.lit') ? O("It's cold, and there's a boat in it. It's still soup.", 'offer', soup) : O("Blow on it. It's older than you.", 'offer', soup),
          O('Two ladles. The second one is the good one, so eat the first one first.', 'offer', soup),
          O("There. If you find the button, it's lucky, and I want it back.", 'offer', soup),
        ];
        return [lines[m.flag('soup') % lines.length]];
      },
    },
    {
      ask: 'May I sleep here?',
      say: (m) => {
        m.later = () => {
          const bed = m.game.area.spawns.oakum;
          void rest(m.game, bed?.pos, { id: 'oakum', yaw: bed?.yaw });
        };
        return [O('By the warm side. If you wake up and I\'ve moved, I haven\'t.', 'nod')];
      },
    },
  ],
};

/* ------------------------------------------------------------------ Quillon Tace */
const Q = speaker('Quillon Tace');
const howItRuns = () => [
  Q('Tie it round the handle of your lens, and hold the lens up. It goes off towards something that could be done next. It has only one opinion at a time, which is restful.', 'point'),
  Q("You needn't go. It starts again from wherever you are, and it has never once sighed.", 'nod'),
  Q("It knows the way. It doesn't know who you've walked past. I have put that in the margin.", 'think'),
];
const quillon: Voice = {
  line: Q,
  prompts: ['Any other business?', 'Next item.', 'Go on. I have a hand free. I have one hand free.', 'You have a question. It shows from here.'],
  leave: [
    ['That will be all.', "I'll put 'left of own accord'."],
    ['I should go.', 'Noted. The time was a quarter to.'],
    ['Goodbye, Quillon.', 'Mind the third step. It isn\'t in the plans.'],
  ],
  idle: [
    ['I had a thought earlier. It is on here somewhere.'],
    ["If I've asked you this before, it's because I should like to see whether it changes."],
    ['The great lens shows the wires upside down. One of us is wrong, and only one of us is bolted to the floor.'],
    ["I have lost a pair of spectacles. Don't help. They come back once I have described them."],
    ['Four arms and one pen. In a smaller town that would be a committee.'],
    ['I am writing this down. I am also writing down that I said so. You can see how one gets behind.'],
    ['Somebody has been correcting my spelling at night. In a better hand. I leave them the difficult words.'],
  ],
  opens: [
    {
      id: 'readings-done',
      again: true,
      when: (m) => job(m, 'three-readings') === 'done',
      say: () => [
        Q('Three readings. Let me see. Yes. Yes. Oh, that one. You held it steady, too.', 'think'),
        Q("I had all three already, from the drawings. Yours are shorter and they're right. It's a horrible feeling. Thank you.", 'nod'),
        Q('I shall hang a proper lens in the street, where people can be looked at in comfort.', 'nod'),
        Q("Here is your fee. This was in the envelope with it. A thread, wound on nothing, and on the label, 'Thread of Fate'. It isn't my label. I would have put a question mark.", 'offer', (g) => void payCommission(g, 'three-readings')),
        ...howItRuns(),
      ],
    },
    {
      // Paid before there was a thread in it.
      id: 'thread-owed',
      when: (m) => job(m, 'three-readings') === 'paid' && !m.game.save.notions.fate,
      say: () => [
        Q("One moment. I have you down for three readings and one fee, and the envelope is still not empty. I've been using it as a bookmark.", 'think'),
        Q("A thread, wound on nothing, and on the label, 'Thread of Fate'. It isn't my label. I would have put a question mark. It's yours.", 'offer', (g) => void giveNotion(g, 'fate')),
        ...howItRuns(),
      ],
    },
    {
      id: 'first',
      say: (m) => [
        Q('Quillon Tace. I write down what happens here. I have put you down as small, belled, out of breath.', 'nod'),
        Q(`Take this map. It is a model of the loom, that is, of everywhere. ${inTown(m) ? 'Selvage, here, is' : 'Selvage, where I live, is'} the bit with the light in. I have left off everything I only heard about.`, 'offer', (g) => void (g.save.flags['quillon.map'] = 1)),
      ],
    },
    {
      id: 'lens',
      when: (m) => m.met > 0,
      say: () => [
        Q('You have a lens. Hold it on a thing until it has finished, and it will tell you what it is. Most people get as far as the title and wander off.', 'point'),
        Q('Every region has a map on a board. Copy it on to yours, and bring yours back dirty.', 'nod'),
      ],
    },
    {
      id: 'struck',
      again: true,
      when: (m) => m.sore,
      say: () => [Q('Slips four hundred to four hundred and nine are now on the floor. You have mixed up a shipwreck and a recipe.', 'shake'), Q('It may be the better account. That is not the point. Hold this end.', 'offer')],
    },
    {
      id: 'nib',
      again: true,
      when: (m) => m.nib,
      say: () => [Q('You are holding an exhibit. Is it dangerous?', 'think'), Q("It has looked at me. I've put 'yes'."), ...[Q('Take it to Oakum before it eats the B\'s.', 'shake')]],
    },
    {
      id: 'died',
      when: (m) => m.deaths > 0,
      say: (m) => [Q(`I have you down as leaving ${times(m.deaths)} and arriving ${times(m.deaths + 1)}. It balances. I wish the rest of it did.`, 'think'), Q('What was it like? In a word. I only have room for a word.')].concat(whatWasItLike()),
    },
    {
      id: 'goods',
      when: (m) => goods(m) && m.n.said('hob', 'goods'),
      say: () => [
        Q('Hob has shown me his page. It has one thing on it, and the thing is you.', 'think'),
        Q("I have to enter you as something. Would you say you were perishable? You needn't answer today.", 'offer'),
      ],
    },
    {
      id: 'read-ten',
      when: (m) => m.read >= 10,
      say: (m) => [Q(`You have read ${count(m.read)} things to the end. That puts you ahead of everybody but me, and somebody who signs with a thumb.`, 'nod'), Q('It is a small thumb. They have read everything twice.', 'whisper')],
    },
    {
      id: 'worn',
      when: (m) => m.worn >= 3,
      say: (m) => [Q(`${count(m.worn)[0].toUpperCase() + count(m.worn).slice(1)} notions. Do they get on?`, 'think'), Q("There is room on you for three, and more if somebody sews you a pocket. I asked the Three why not more. They said three was plenty for one person, and then looked at each other.")],
    },
    {
      id: 'slept-out',
      when: (m) => job(m, 'sleep-beat') === 'paid',
      say: () => [Q('You slept a night in the Buried Mill. I had that filed under Sayings.', 'nod'), Q("I've moved it. It left a gap, and the saying next to it fell over, and now that one's true as well. I would keep your boots on tonight.", 'whisper')],
    },
  ],
  asides: [
    {
      // His worry. Whoever has Wray's pin already hears about the wood instead (story/next.ts).
      id: 'worry',
      when: (m) => inTown(m) && !wood(m.n) && !m.n.is('#caught'),
      say: () => [Q('There is a stitch loose, at the far end of the Creel, and the cloth tears behind it. I have written to everybody I know with a hook.', 'sad')],
    },
  ],
  asks: [
    {
      id: 'lens',
      ask: 'How do I use the lens?',
      say: () => [
        Q('Hold it up. Put one thing in the middle and leave it there until it has finished being looked at.', 'point'),
        Q('It colours what it knows. Red would like to hurt you. Amber is good for something. Green is alive. Bone is merely old.'),
        Q("Animals tell you more than furniture. What it eats, what eats it, and where it was put together in a hurry. All of it goes in your book, and in mine. They agree so far. I check at night.", 'nod'),
      ],
    },
    {
      id: 'job',
      ask: 'Do you need anything read?',
      when: (m) => job(m, 'three-readings') === 'none',
      say: () => [
        offer(
          Q("I need three readings. Any three, different ones, all the way to the end. I have everything here on good authority, and I'd like to have some of it on sight.", 'offer'),
          'three-readings',
          'Three. All right.',
          'Later, perhaps.',
          [Q('Not two of the same and a third of the first. People try it. I have a slip for people who try it.', 'point')],
          [Q("Then I'll put 'later'. I have a great many of those. They're holding up the shelf.", 'shrug')],
        ),
      ],
    },
    {
      id: 'job-open',
      ask: 'How many readings is that?',
      when: (m) => job(m, 'three-readings') === 'open',
      say: (m) => [Q(`I make it ${progress(m.game, 'three-readings')}. Start with something that can't run. Then something that can. Then something that's running.`, 'think')],
    },
    {
      id: 'thread',
      ask: 'Where does the thread go?',
      when: (m) => !!m.game.save.notions.fate,
      say: () => [
        Q('Ahead. Wear it, hold up the lens, and stand still while it makes up its mind. Where it only leans, it has not been that way itself.', 'point'),
        Q("I followed it once, with a lamp and a sandwich. It went round the block and stopped at me. I've not liked to ask.", 'whisper'),
      ],
    },
    {
      id: 'pins',
      ask: 'What are my pins for?',
      say: () => [
        Q('Throwing, says the maker. Standing on, says everyone else. In cork, cloth or wood a pin holds, and then it is a pole.', 'point'),
        Q('In stone it makes one remark and falls on the floor.'),
        Q('And it is steel. Whatever is in the puddle comes up the pin. I have a drawing of a man who was shown the drawing.', 'sad'),
      ],
    },
    {
      id: 'matter',
      ask: 'How do fire and water work here?',
      when: (m) => m.n.beast('mordant') || m.n.beast('eel') || m.n.beast('scald') || m.n.is('wick'),
      say: () => [
        Q('Four things can happen to a thing. It gets wet, or hot, or charged, or tangled.'),
        Q('Wet puts out hot, and makes steam, and nothing can see you through steam. Charge goes as far as the wet goes. So does anyone standing in it. Fire goes through thread, which is one way to be untangled.', 'point'),
        Q('That is the whole of natural philosophy. The rest is what people were shouting at the time.', 'nod'),
      ],
    },
    {
      id: 'beadles',
      ask: 'What do Beadles want?',
      when: (m) => m.n.beast('beadle'),
      say: () => [
        Q("Quiet. One will walk past you and a burning cart to reach a man with a cough."),
        Q('Roll a bobbin the other way. A Beadle cannot leave a thing that rolls.', 'point'),
        Q("The plate is all in front. The back is only cloth. And the bell stands about three good drops from above. I had that from the bell-founder, who had it from the invoices."),
      ],
    },
    {
      id: 'time',
      ask: 'Why is it always a quarter to?',
      when: (m) => m.met > 0 && !m.n.is('#row'),
      say: () => [Q('The light stopped when the shuttle stopped. We held a meeting about what to call it.'), Q('Nothing is ever due at a quarter to. You have time to put your coat on. It was carried by one vote, and there is a man in Eyelet Lane who still says ten past.', 'nod')],
    },
    {
      id: 'names',
      ask: 'Do the animals have names?',
      when: (m) => m.read > 2,
      say: () => [Q('Every one. And a temper, and a thing that happened to it once. The lens reads it off them quite plainly.'), Q("I have not found where it's written. I have looked underneath.", 'whisper')],
    },
    {
      id: 'coat',
      ask: 'What are all those slips?',
      when: (m) => m.met > 1,
      say: () => [Q('Things I was told and could not prove. The proved ones are at home, in a drawer.'), Q('It is not a large drawer. I would be very cold in it.', 'shrug')],
    },
    {
      id: 'still',
      ask: 'What is that enormous comb outside?',
      when: (m) => m.met > 1 && inTown(m) && !m.n.is('#row'),
      say: () => [
        Q('A heddle. We are tied to it. It is called the Still Heddle, and I have measured it every week for thirty years.'),
        Q("It goes up. A hair at a time. I told the town, and the town said that was very interesting, and put the rent up on the lower floors.", 'sad'),
      ],
    },
    {
      id: 'ravel',
      ask: 'What have you got written down about me?',
      when: (m) => m.met > 2,
      say: () => [
        Q('Ravel. To ravel is to tangle. To ravel is also to untangle. It is the only word I have on two slips that say the opposite.', 'think'),
        {
          ...Q('Which is it?'),
          choices: [
            { label: 'Tangle.', then: () => [Q("Honest. I'll put it at the front, where people can see it coming.", 'nod')] },
            { label: 'Untangle.', then: () => [Q("Ambitious. I'll put it in ink. You'll have to be careful now.", 'nod')] },
            { label: "I don't know yet.", then: () => [Q("I'll leave the slip out, then. And the pen beside it. No hurry. It's a quarter to.", 'offer')] },
          ],
        },
      ],
    },
  ],
  services: [],
};
function whatWasItLike(): TalkLine[] {
  const word = (label: string, back: string) => ({ label, then: () => [Q(back, 'nod')] });
  return [{ ...Q('Well?'), choices: [word('Flat.', "Flat. That's the third 'flat'. I shall have to start believing it."), word('Quiet.', "Quiet. Don't tell the Beadles."), word('Embarrassing.', "Two r's, two s's. Yes. That's the best one I've had.")] }];
}

/* ------------------------------------------------------------------ The Ha'penny Three */
const T1 = speaker("The Ha'penny Three"),
  T2 = speaker('Third Button Down', 'mid'),
  T3 = speaker('The Hem', 'low');
const threes: Voice = {
  line: T1,
  prompts: ['What can one merchant do for you?', 'Buying? Selling? Leaning?', "Ask us anything. Ask me. Ask me anything.", 'Yes? Both of our eyes are on you.'],
  leave: [
    ['Not today.', 'Then today is our loss, and it will be itemised.'],
    ['Goodbye, all of you.', 'Goodbye! All of who?'],
    ["I'm only looking.", 'Looking is free. We tried charging for it, but people shut their eyes.'],
  ],
  idle: [
    ['Fresh notions! They came in this morning. We came in with them. We were carrying them.'],
    ["We've had our coat cleaned. It took three days. We stood in the runoff and agreed not to discuss it."],
    ['One merchant, established since the coat.'],
    ['We are thinking of growing. Upwards. There has been interest from a fourth party.'],
    ["If you're looking at our moustache, thank you."],
    ['We have never been taller than we are today.'],
  ],
  opens: [
    {
      id: 'slept',
      again: true,
      when: (m) => job(m, 'sleep-beat') === 'done',
      say: () => [
        T1('You slept in the Buried Mill. A whole night. And got up.', 'nod'),
        T2('I won.'),
        T3("I said they'd get up. I'm the one who said it."),
        T1("We bet against ourself, and we have beaten us. Here. It's more than we can afford, and less than we've lost.", 'offer', (g) => void payCommission(g, 'sleep-beat')),
        T1('We shall put up a flag. We have only to choose which.', 'shake'),
      ],
    },
    {
      id: 'first',
      when: (m) => inTown(m) && !twoOf(m.n),
      say: () => [
        T1('Good evening! We are one merchant.', 'nod'),
        T3('Who is it?'),
        T1('That was our stomach. We sell notions, for lint. Small goods. You wear one, and it helps.', 'point'),
      ],
    },
    {
      id: 'first-two',
      when: (m) => inTown(m) && twoOf(m.n) && !m.n.said('threes', 'first') && !m.n.said('threes', 'two'),
      say: () => [T1('Good evening! We are one merchant. We are usually a taller one.', 'nod'), T2("Part of us is out."), T1('We sell notions. Small goods, worn about the person. Please do not lean on us, there is nobody at the bottom.', 'point')],
    },
    {
      id: 'nib',
      again: true,
      when: (m) => m.nib,
      say: () => [T1('What is that.', 'think'), T3('Is it Mum?'), T1('We have never seen that animal before in our life.', 'shake'), T2('She looks well.')],
    },
    {
      id: 'struck',
      again: true,
      when: (m) => m.sore,
      say: () => [T1('We were struck. We felt it as one.', 'sad'), T3("I didn't feel anything."), T1('We felt it as an average.', 'nod')],
    },
    {
      id: 'wearing',
      when: (m) => m.worn > 0 && m.met > 0,
      say: () => [T1("You're wearing it! Look at that. It's wearing it.", 'laugh'), T3("Is it walking about? Somebody tell me if it's walking about."), T2("It's walking about.")],
    },
    {
      id: 'rich',
      when: (m) => m.lint >= 60,
      say: () => [T1("You've a bulge there. That's lint. No, don't show us. We can hear it.", 'whisper'), T2('Show us a bit.')],
    },
    {
      id: 'died',
      when: (m) => m.deaths > 0,
      say: () => [T1("We heard you died. We'd like you to know that half your lint is perfectly safe with the floor.", 'nod'), T3("Sorry."), T1('It ties itself in a knot, and waits. If nobody goes back for it, it comes home by itself. We have never seen who with.', 'point')],
    },
    {
      id: 'warrens',
      when: (m) => m.n.been('thrums.warrens'),
      say: () => [T1('You have been to the Warrens. How is trade out there?', 'think'), T2("We're from there."), T1('We have visited there. When we were shorter.', 'nod')],
    },
    {
      id: 'many',
      when: (m) => m.worn >= 5,
      say: () => [T1("Our best customer! You've more notions than you've places to put them. We call that taste.", 'laugh'), T2('We called it something else at first.'), T1('Any of them can be changed over at a bench. We could sell you the bench.', 'offer')],
    },
    { id: 'bells', when: (m) => job(m, 'one-toll-off') === 'paid', say: () => [T1("Hob's bells are up over the gate. Very tasteful.", 'nod'), T3('He used to confiscate us.'), T2('One at a time. It took him all day.')] },
  ],
  asides: [
    {
      // Their worry, which they haven't got.
      id: 'worry',
      when: (m) => inTown(m) && !twoOf(m.n) && !m.n.is('#farthing') && !m.flag('told.farthing'),
      say: () => [T1('We have not lost anybody. There are four cups because we like a spare.', 'point'), T3('They went to Mothwood for a button. There was a light, and it bowed.'), T1('Nobody has gone after any light.', 'sad', (g) => void (g.save.flags['told.farthing'] = 1))],
    },
    { id: 'wants', when: (m) => m.met > 0 && inTown(m) && !m.n.is('#farthing'), say: () => [T2('It wants to ask if we are Nibs.'), T1('Nobody said anything about Nibs.', 'shake')] },
  ],
  asks: [
    {
      id: 'nibs',
      ask: 'Are you three Nibs in a coat?',
      say: () => [
        T1('We are tall.', 'shake'),
        T2('We are tall in instalments.'),
        T3('Is it the question? Are they asking the question?'),
        {
          ...T1('Would a Nib have a moustache?', 'point'),
          choices: [
            { label: 'No. Quite right.', then: () => [T1('Thank you. You have a good eye. We could sell you another.', 'nod')] },
            { label: "It's coming off on one side.", then: () => [T1('That is the fashion, on that side.', 'think'), T2('Push it. No. Up.')] },
            { label: "I won't tell anyone.", then: () => [T1('There is nothing to tell.', 'shake'), T3('Thank you.')] },
          ],
        },
      ],
    },
    {
      id: 'job',
      ask: 'Is there a job on your board?',
      when: (m) => job(m, 'sleep-beat') === 'none',
      say: () => [
        T1('We have a wager on. We, one merchant, wish to know if a person can sleep one night in the Buried Mill.', 'think'),
        T3('With the machines going.'),
        T2('One goes in by the attic. The rest is under.'),
        offer(
          T1('There is a bed there, and a rota. The rota says everybody is still in, so there may be a queue. Would you try it? We have money on it, with ourself.', 'offer'),
          'sleep-beat',
          'I could do with a lie-down.',
          'You try it.',
          [T1('All night, or it won\'t count. Lying there with your eyes shut is not sleeping. We have looked into it.', 'point'), T2('Good luck. I mean that. I have a button on it.')],
          [T1('We did. We ran out of blanket at the middle.', 'shrug')],
        ),
      ],
    },
    {
      id: 'notions',
      ask: 'What do notions do?',
      say: () => [
        T1("Each one does its one thing. Felt Soles, the floor forgets you. A Moth Button, you come down slower. A Bodkin, there's one more pin than there was.", 'point'),
        T1("Tailor's Chalk is a bit more edge. You run off the end of something, and the end comes with you. For a moment. In the air."),
        T2('We tried the chalk.'),
        T3('I never agreed to the chalk.'),
      ],
    },
    {
      id: 'lint',
      ask: 'Why do you take lint?',
      say: () => [T1('Lint is what comes off everything. So it is worth a little of everything.', 'nod'), T2('Also we eat it.'), T1('We invest it.', 'shake'), T3("I've had mine.")],
    },
    {
      id: 'stock',
      ask: 'Something is taking things out of your tray.',
      when: (m) => m.met > 0,
      say: () => [T1('Shrinkage. Every business has it.', 'shrug'), T2('It was only a small one.'), T1('We have put a stop to it. We have put it in charge of security.', 'nod')],
    },
    {
      id: 'fear',
      ask: 'What frightens you?',
      when: (m) => m.met > 1,
      say: () => [
        T1('Taxes.', 'nod'),
        T2('Shuttlejaws.'),
        T3('Shuttlejaws.'),
        T1('Shuttlejaws. Speaking as a trader. For reasons of trade.', 'sad'),
        T3("It doesn't like light. Stand near a lamp and it stays where it is and looks at the lamp. We've had a lamp ever since."),
      ],
    },
    {
      id: 'since',
      ask: 'How long have you been one merchant?',
      when: (m) => m.met > 2,
      say: () => [
        T1('Since the wet winter. It was cold, and there was one coat, and each of us was the size of a third of it.', 'sad'),
        T2('We were going to take turns.'),
        T3("But then whoever had it wasn't with the others."),
        T1('So. One merchant.', 'nod'),
      ],
    },
    {
      id: 'top',
      ask: 'Who gets to be on top?',
      when: (m) => m.met > 2,
      say: () => [T1('Whoever has the best head for business.'), T2('Whoever has the hat.'), T3("I like it down here. You can feel the bells come up through the floor before anyone else hears them. I've never been late for one.")],
    },
    {
      id: 'hero-hat',
      ask: 'What would you give me for my hat?',
      when: (m) => m.met > 1,
      say: () => [T1('That bell? Nothing. It is cracked, it is heavy, and it is what is holding you up when you fall slowly.', 'shake'), T2('Four lint.'), T1('Four lint.', 'nod')],
    },
    {
      id: 'beads',
      again: true,
      ask: 'What should I buy?',
      when: (m) => m.met > 0 && m.met % 3 === 1,
      say: (m) => [
        T1(advice(m.game), 'point'),
        T2("Don't buy the big one with the crack in it."),
        T1('That is our thimble.', 'shake'),
      ],
    },
    {
      id: 'flag',
      ask: 'Which flag did you choose?',
      when: (m) => job(m, 'sleep-beat') === 'paid',
      say: () => [T1('We held a vote. It was close.', 'think'), T2('It was one, one and one.'), T1('So we are flying all of them. A strong merchant can want three things.', 'nod')],
    },
  ],
  services: [
    {
      ask: 'Show me the tray.',
      say: () => {
        const bye = T1('Looking is free. We put it to a vote every morning.', 'nod');
        const tray = (g: Game) => void openShop(g).then((bought) => bought && (bye.text = set('A pleasure. For all of me.')));
        return [T1('Everything has one price. It is a different one each time, but only one at a time.', 'offer', tray), bye];
      },
    },
  ],
};

/* ------------------------------------------------------------------ Sexton Hob */
const H = speaker('Sexton Hob');
/** Has anything come up on the hoist yet? */
const goods = (m: Mind) => !!m.game.save.doors['cr-hoist'];
const gateUp = (m: Mind) => !!(m.flag('gate.goods') || m.flag('gate.sampler'));
const hob: Voice = {
  line: H,
  prompts: ['Was there something?', "I'm listening. I'm better at it now.", 'Take your time.', 'Yes?'],
  leave: [
    ['Good night, Hob.', 'Good night. Close the quiet behind you.'],
    ["I'll leave you to it.", 'Thank you. There is a lot of it.'],
    ['Goodbye.', ''],
  ],
  idle: [
    ['I swept here. Then I swept it back. It looked lonely.'],
    ["The pots outside the gate are doing well. I water them through the gap. My arm fits. It's the one thing they got right."],
    ['You can hear the town from here, if you stand still. That squeak is the baker. That other one is the squeak.'],
    ['It was very loud, where I was before. I was where it was coming from.'],
    ['Somebody told me the floor has a lodger. I have been sweeping more softly over that bit.'],
    ["I'm all right. I only look as if I'm about to say something."],
  ],
  opens: [
    {
      id: 'toll-done',
      again: true,
      when: (m) => job(m, 'one-toll-off') === 'done',
      say: () => [
        H('I counted. There was a gap, where it goes.', 'nod'),
        H('It has never once been late. I dropped it eleven storeys, and it has never once been late.', 'sad'),
        H("This is for you. I've put five small ones on a cord over the gate. They aren't for anything. If a draught gets into them, that's between them and the draught.", 'offer', (g) => void payCommission(g, 'one-toll-off')),
      ],
    },
    {
      id: 'first',
      when: inTown,
      say: (m) => [
        H("Evening. Hob. I'll keep it low. I was a Beadle, and went about telling people to be quiet, at the top of my voice.", 'nod'),
        gateUp(m)
          ? H("I look after the goods gate. It's up already, I see. I didn't do it. I had a small speech.", 'nod')
          : H("I look after the goods gate. When things come from the Creel on that line, I let them in. Nothing has yet.", 'point'),
      ],
    },
    {
      id: 'goods',
      when: (m) => gateUp(m) && goods(m) && inTown(m),
      say: () => [
        H('The wheel went round.', 'think'),
        H("I went over what came. I have you down as one hat, one stick, and one scarf, trailing. You're the first thing on the page.", 'offer'),
        H("It can stay up now. The lever's yours, if you like levers. I've been listening for that wheel so long that I shall have to learn what to do with my evenings.", 'nod'),
      ],
    },
    {
      id: 'over',
      when: (m) => !!m.flag('gate.goods') && !goods(m) && inTown(m),
      say: () => [H("You came in from the quay. There isn't a way on to the quay.", 'think'), H("I've put 'by hand'. It's still the nearest thing to a delivery we have had.", 'nod')],
    },
    {
      id: 'struck',
      again: true,
      when: (m) => m.sore,
      say: () => [H('That was a B flat. It used to be an A.', 'think'), H("I don't mind. But there are eggs in here, and they were asleep.", 'point')],
    },
    {
      id: 'nib',
      again: true,
      when: (m) => m.nib && inTown(m),
      say: () => [H('It has both its feet. Good. We used to have to count them, after.', 'sad'), H("Oakum's in the round house. Take it the long way round. It likes to see where it's going.", 'point')],
    },
    {
      id: 'died',
      when: (m) => m.deaths > 0 && m.met > 0 && inTown(m),
      say: () => [H("Somebody said you had stopped, out there. I kept the lamp up, in case you were only slow.", 'sad'), H('I would rather you were slow.', 'nod')],
    },
    {
      id: 'violet',
      when: (m) => m.n.beast('beadle') && inTown(m),
      say: () => [H("You have met one of us. You're putting your feet down differently.", 'think'), H('We trained together, all of them and me. They were always going to go far. It was a very short corridor, then.', 'sad')],
    },
    {
      id: 'felt',
      when: (m) => (m.game.player.notions.get('felt') ?? 0) > 0,
      say: () => [H("I didn't hear you come up. Thank you.", 'nod'), H("If I were still at it, you'd have walked right by me. I'd have liked you very much, and never known.")],
    },
    {
      id: 'slept',
      when: (m) => job(m, 'sleep-beat') === 'paid',
      say: () => [H('You slept in the Mill, with all that going round.', 'think'), H('I would have come and woken you, once, to tell you so. I am glad it can be left alone.', 'nod')],
    },
  ],
  asides: [
    {
      // His worry is the same as Oakum's, from the other side.
      id: 'worry',
      when: (m) => inTown(m) && !m.n.met('wray') && !m.flag('wray.down') && !m.n.is('#carder'),
      say: () => [H("Teasel Wray comes in by that trapdoor, by the blue rope. She hasn't since the wind got up. I still sweep it, and I don't like how clean it is.", 'point', (g) => void (g.save.flags['told.wray'] = 1))],
    },
  ],
  asks: [
    {
      id: 'job',
      ask: 'Can I do anything for you?',
      when: (m) => job(m, 'one-toll-off') === 'none' && inTown(m),
      say: () => [
        H("There's a bell of mine down in the net, under the east rail. I was carrying four, and then I was carrying three.", 'sad'),
        H("It still answers. The others go, and it goes, on its side, down there, by itself. It thinks it's on duty.", 'think'),
        offer(
          H('Would you go down and keep a hand on it, for a bit? Only so it knows it can stop. I would like it to have a night off.', 'offer'),
          'one-toll-off',
          "I'll hold it.",
          'Not today.',
          [H("Flat of the hand. Not hard. It'll push a bit, and then it'll understand.", 'nod'), H("There's a way down by the rail. I made sure of that much.")],
          [H("It'll keep. That's what's the matter with it.", 'nod')],
        ),
      ],
    },
    {
      id: 'job-open',
      ask: 'Which bell was it?',
      when: (m) => job(m, 'one-toll-off') === 'open',
      say: () => [H('In the east net, below the rail, on its side. Somebody down there has built it a frame. I never found out who.', 'think'), H("Take your time with it. It has been on duty since I dropped it.")],
    },
    {
      id: 'lever',
      ask: 'Will you open the gate?',
      when: (m) => !gateUp(m) && inTown(m),
      say: () => [
        H("I'd like to. It won't be opened from here. The lever asks the quay, and the quay has to say there's something in it.", 'think'),
        H("That's why it stops after a finger's width. That's it listening.", 'nod'),
      ],
    },
    {
      id: 'hoist',
      ask: 'What are you waiting for?',
      when: (m) => !goods(m) && inTown(m),
      say: () => [
        H("That wheel. When it goes round there's something on the line.", 'point'),
        H("Things come up from the Creel on the hoist, along the line there, and I let them in. They haven't yet. I keep the step clean, in case it's today.", 'sad'),
        H("The other end is a cage, and it's stopped at the head of the Creel. It would come down if anybody got in. Somebody would have to climb up there first, all the way, only to come home.", 'think'),
        H("I wouldn't ask it. I only mention it because you did.", 'nod'),
      ],
    },
    {
      id: 'past',
      ask: 'How do I get past a Beadle?',
      when: (m) => m.n.beast('beadle'),
      say: () => [
        H("Softly. It doesn't hate you. It hears you, and it can't put it down.", 'sad'),
        H('Crouch, and let it go by. Or roll something along the floor, away from where you want to be. I once followed a turnip for a mile.', 'think'),
        H("If it has to be the other way, the plate is all in front and the bell is thin on top. I'd sooner you rolled something.", 'shake'),
      ],
    },
    {
      id: 'was',
      ask: 'What was it like, being a Beadle?',
      when: (m) => m.met > 0,
      say: () => [H("Loud. You only ever meet people at the moment they wish you hadn't.", 'sad'), H('There was never any harm in the noise. I looked for it, afterwards. I had the time.', 'nod')],
    },
    {
      id: 'split',
      ask: 'How did your bell split?',
      when: (m) => m.met > 1,
      say: () => [
        H('There was a fire in the rope loft, and everybody was asleep. So I rang until they weren\'t.'),
        H('It went on the last one. I remember thinking, that one was for the cat.', 'think'),
        H('Oakum did the stitches. The needle is still in. She says you never know.', 'nod'),
      ],
    },
    {
      id: 'nest',
      ask: 'Is something living in your bell?',
      when: (m) => m.met > 0,
      say: () => [H('Two eggs. I asked them to leave, in writing.'), H("They've built with it. It's very neat. You can still read 'forthwith'.", 'laugh')],
    },
    {
      id: 'broom',
      ask: "Isn't that a snuffer?",
      when: (m) => m.met > 0,
      say: () => [H('It was. I put out nine thousand candles with it, and wrote down every one.', 'sad'), H('It has cotton at one end now, and twigs at the other. And I keep one lit. In here, look. It is not enough, but it is a start.', 'point')],
    },
    {
      id: 'shaft',
      ask: 'What is behind the other gate?',
      when: (m) => m.met > 1 && inTown(m),
      say: () => [H("The Shaft. It breathes. I have the key, and nobody's ever asked me for it nicely enough to make me look for it.", 'whisper'), H("Somebody puts a bowl out there at supper. I sweep round the chair. I don't move the chair.", 'nod')],
    },
    {
      id: 'four',
      ask: 'What happened to the fourth bell?',
      when: (m) => m.met > 1,
      say: () => [H('It went over the rail in the spring. I let it go.'), H('I mean that I was holding it.', 'sad'), H('It still answers when the others are rung. It needn\'t. That is good manners, for somebody who was dropped.', 'nod')],
    },
    {
      id: 'speak',
      ask: 'How do the bells know which floor will move?',
      when: (m) => m.met > 1,
      say: () => [H("They don't. They're told. It comes up the thread, the way you know somebody's on the stairs.", 'think'), H("Low is a long way off. High is now. If it's every bell at once, it's nothing to do with bells any more, and you want a roof.", 'point')],
    },
  ],
  services: [],
};

/** Everybody met since, each with a file of their own. */
const others: Record<Exclude<Speaker, 'oakum' | 'quillon' | 'threes' | 'hob'>, Part> = { wray, pim, madder, snell, farthing, murrey, provost, treadler, reader };
/** After hello: whatever is the matter this minute, then what has happened since they last saw you, then the rest. */
function since(v: Voice, m: More, g: { opens: Exchange[]; asks: Exchange[] } = { opens: [], asks: [] }): Voice {
  const i = v.opens.findIndex((x) => x.id === 'first') + 1,
    now = v.opens.slice(i).filter((x) => x.again),
    then = v.opens.slice(i).filter((x) => !x.again);
  return { ...v, opens: [...v.opens.slice(0, i), ...now, ...m.opens, ...then, ...g.opens], asks: [...m.asks, ...g.asks, ...v.asks], services: [...v.services, ...(m.services ?? [])], idle: [...v.idle, ...(m.idle ?? [])] };
}
/** While one of the Three is out, whatever he'd have had a line in goes unsaid. */
function without(v: Voice): Voice {
  const part = (x: Exchange): Exchange => ({ ...x, when: (m) => (!x.when || x.when(m)) && !(twoOf(m.n) && x.say(m).some((l) => l.who === 'The Hem')) });
  return { ...v, opens: v.opens.map(part), asides: v.asides?.map(part), asks: v.asks.map(part) };
}
export const voices: Record<Speaker, Voice> = {
  oakum: since(oakum, more.oakum, about('oakum', O)),
  quillon: since(quillon, more.quillon, about('quillon', Q)),
  threes: without(since(threes, more.threes, about('threes', T1))),
  hob: since(hob, more.hob),
  ...(Object.fromEntries(Object.entries(others).map(([k, p]) => [k, p.voice])) as Record<keyof typeof others, Voice>),
};
/** Whoever might have heard something. */
const tells: Speaker[] = ['oakum', 'quillon', 'threes', 'hob', 'wray', 'pim', 'madder', 'snell'];
export const converse = (game: Game, who: Speaker) => talk(game, who, voices[who], { strange, next, rumour: tells.includes(who) ? (g) => (lost(g) ? (hear(g)?.text ?? null) : null) : undefined });

/* ------------------------------------------------------------------ said in passing */
type Moment = 'pass' | 'struck' | 'trodden';
export const barks: Record<Speaker, Part['barks']> = {
  ...(Object.fromEntries(Object.entries(others).map(([k, p]) => [k, p.barks])) as Record<keyof typeof others, Part['barks']>),
  oakum: {
    pass: ['Mind the pot.', 'You\'re thin. I can say that, I\'m a stove.', 'Soup. It isn\'t a question.', 'In or out. You\'re letting the evening in.', 'Wipe your feet. Or wipe somebody\'s.'],
    struck: ['That\'s my BACK.', 'Knock again and see who answers.', 'You\'ll put me out, and then where will you be? Cold.', 'I have cooked bigger than you.'],
    trodden: ['I am not a step.', 'Off. The kettle was there first.', 'If you must stand on me, stir something.'],
  },
  quillon: {
    pass: ['Small, belled, still out of breath. Good. Consistent.', 'Have you seen a pair of, no. Never mind. You have a hat on.', "Don't tread on March.", 'You were here before. I have it in writing.', 'Read anything?'],
    struck: ['That was the index!', 'You have struck a public record.', "I shall need a new slip for this. I shall need it from under your boot.", 'Four hundred to four hundred and nine. Gone. Four hundred and ten.'],
    trodden: ['That is not what the head is for.'],
  },
  threes: {
    pass: ['Notions! Get them while we are upright!', 'Psst. Not you, middle. You, customer.', 'One merchant, no waiting!', 'Try the felt. We are standing on some.', 'Look taller. Look TALLER.'],
    struck: ['Ow. Ow. Ow.', 'We will be writing to ourself about this!', 'Assault! On one person!', "Don't fall. If one goes, we're a crowd."],
    trodden: ['Now we are FOUR.', 'The hat! The hat has a hat on!', 'Who is that? Which of us is that?'],
  },
  hob: {
    pass: ['Evening.', 'Mind the wet patch. It isn\'t wet. I only like it.', "You've a good quiet walk.", "Gate's behind me. I'm not in the way, I hope.", 'Hm? No. I thought you were a mouse.'],
    struck: ['B flat.', "Steady. There's eggs.", 'Yes. I did use to do that to people.', "I'll hold it till it stops. There."],
    trodden: ['They used to need a ladder for that.', "I'm not. I'm retired.", 'You can see the baker\'s from there, I believe.'],
  },
};
const turnOf: Record<string, number> = {};
export function bark(game: Game, who: Speaker, moment: Moment): string {
  // Somebody who hasn't come across anything new for a while is told about somewhere, in passing.
  const news = moment === 'pass' && tells.includes(who) && lost(game) ? hear(game) : null;
  if (news) return set(news.text);
  const n = now(game),
    any = barks[who][moment],
    all = typeof any === 'function' ? any(n) : any,
    so = all.filter((t) => !untrue(t, n, { who, room: game.area.room ?? '' })),
    list = so.length ? so : all,
    key = who + moment;
  // The first of each is the one that explains them; after that, wherever it falls.
  const i = (turnOf[key] = (turnOf[key] ?? game.save.flags['met.' + who] ?? 0) + 1);
  return set(list[(i - 1) % list.length]);
}

/* ------------------------------------------------------------------ through the Lens */
export function card(game: Game, who: Speaker): ScanCard {
  if (who in others) {
    const p = others[who as keyof typeof others].card(now(game));
    return { id: 'person:' + who, tone: 'alive', ...p, text: set(p.text), facts: p.facts.map(set) };
  }
  const paid = (id: string) => commissionState(game, id) === 'paid',
    met = game.save.flags['met.' + who] ?? 0;
  const pages: Record<string, Omit<ScanCard, 'id' | 'tone'>> = {
    oakum: {
      title: 'Mother Oakum',
      sort: 'KEEPER OF THE KITCHEN',
      text: 'A tortoise the size of a pantry, with a cast-iron stove where the shell should be and a kettle on the flat of it. The founder\'s mark is on the inside, so somebody had to be asked in to read it. She has not stood up in living memory. In living memory, nobody has had to.',
      facts: ['Burns: driftwood, letters', 'Went out: once', paid('live-nib') ? 'Company: one Nib, possibly the same one' : 'Company: the kettle'],
    },
    quillon: {
      title: 'Quillon Tace',
      sort: 'ARCHIVIST · LENS GRINDER',
      text: 'A stick insect in a coat of paper slips, wearing five pairs of spectacles and looking for a sixth. Of his four hands, two are polite and two are writing. The page is about you. It is not unkind. It has got your height wrong by the thickness of one hat.',
      facts: [`Entries on you: ${3 + met * 2 + (game.save.flags.deaths ?? 0)}`, 'Hands: four, one of them free', paid('three-readings') ? 'Trusts: three readings' : 'Trusts: hearsay, reluctantly'],
    },
    threes: {
      title: "The Ha'penny Three",
      sort: 'MERCHANT · SINGULAR',
      text: 'One merchant, of ordinary height, with six feet, four of them unaccounted for. There is a gap in the coat where a button has given up, and a pair of eyes in the gap. The moustache is off a clothes brush. The brush is on the tray, at a discount.',
      facts: ['Hats: three', 'Hearts: three, all going at once', 'Accepts: lint'],
    },
    hob: {
      title: 'Sexton Hob',
      sort: 'BEADLE, RETIRED',
      text: 'The same pattern of officer as the ones in the pit, with the plate taken off and a shawl put on. The bell is split from rim to crown and has been darned. Something has laid two eggs on the beam inside. A candle burns behind the slot where the others keep a red light, and he turns his head slowly so as not to put it out.',
      facts: ['Note: B flat', game.save.doors['cr-hoist'] ? 'Goods received: one' : 'Goods received: none yet', paid('one-toll-off') ? 'Fourth bell: has had a night off' : 'Bells carried: three, formerly four'],
    },
  };
  const page = pages[who];
  return { id: 'person:' + who, tone: 'alive', ...page, text: set(page.text) };
}
/** For checks: how many different exchanges each has. */
export const exchanges = (who: Speaker): Exchange[] => [...voices[who].opens, ...(voices[who].asides ?? []), ...voices[who].asks];
