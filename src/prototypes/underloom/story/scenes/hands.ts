/** The four Hands: what is said before each fight, in the middle of it, and when they give up what they were holding. */
import type { Game, TalkLine } from '../../game/types';
import { ask, speaker } from '../../people/talk';
import { now, type Hand } from '../now';
import type { SceneBook, SceneDef } from '../scenes';
import { M, N, P, R } from '../voices/hands';
import { guest, v } from './parts';

const H = speaker('Sexton Hob');
/** A conversation with somebody very large, seen first whole and then close. */
const talk = (needs: string, lines: (g: Game) => TalkLine[], opening = 2): SceneDef => ({
  needs,
  async run(s, b) {
    if (!b.who) return;
    await s.frame(b.who, 'whole', { over: 1.1 });
    await s.wait(opening);
    await s.frame(b.who, 'face', { over: 0.9 });
    await s.say(b.who, lines(b.game));
  },
});
/** The Reader is mostly hands. From over your shoulder first, then its face among the cards, high enough that the words don't cover it. */
const reads = (needs: string, lines: (g: Game) => TalkLine[]): SceneDef => ({
  needs,
  async run(s, b) {
    const { who, game } = b;
    if (!who) return;
    const me = game.player.pos,
      to = v(who.pos.x - me.x, 0, who.pos.z - me.z).normalize(),
      side = v(-to.z, 0, to.x),
      at = (back: number, off: number, up: number) => who.pos.clone().setY(me.y + up).addScaledVector(to, -back).addScaledVector(side, off);
    await s.shot(me.clone().setY(me.y + 1.75).addScaledVector(to, -2.6).addScaledVector(side, 1.15), at(0, 0.6, 2.7), { over: 1.3, fov: 44, drift: to.clone().multiplyScalar(0.12) });
    await s.wait(1.4);
    await s.shot(at(6.6, 1.5, 2.5), at(0, 0, 2.95), { over: 1.5, fov: 42, drift: to.clone().multiplyScalar(0.05) });
    await s.say(who, lines(game));
  },
});
/** The stay comes out. Whatever else happens in the room follows from the flag. */
const gives = (h: Hand, needs: string, lines: (g: Game) => TalkLine[]): SceneDef => ({
  ...talk(needs + ' `who`: the Hand. Sets the flag at the end.', lines, 1.4),
  after(g, b) {
    g.sound.play('moment.stay', b.who?.pos);
    b.room.done({ murrey: '#dyer', provost: '#provost', treadler: '#treadler', reader: '#reader' }[h]);
  },
});

/** They can be come to in any order, so what each can tell you depends on how many have let go before. `n`: how many. */
const before = (g: Game) => now(g).hands;
const by = <T>(n: number, first: T, between: T, last: T) => (n === 0 ? first : n === 3 ? last : between);

export const hands: SceneBook = {
  'murrey.before': talk('dye.redroom, coming in. `who`: Master Murrey, with his back to the door, stirring.', (g) => [
    M("Don't stand there. That's red."),
    M('Two of alum. One of patience. Stir until somebody asks you to stop.', 'low'),
    ask(
      M('Is that what this is? Is somebody asking?', 'think'),
      ['The Beat is hurting people. I want it to stop.', [M("Oh, it'll stop. If I stop, it'll stop. That is what is the matter.", 'sad'), M("You've no idea, have you. You've come all this way with a clean face, and you have no idea.")]],
      [now(g).hands || now(g).flag('quillon.sent') ? 'You are holding the loom.' : 'What are you making?', [M(now(g).hands || now(g).flag('quillon.sent') ? 'With this.' : "Nothing. That's what it's for.", 'point'), M('One fire, let down. I held on to it, and I have held on to it, and I drowned a street with not letting go.', 'sad')]],
    ),
    M("You'll want it out of me. Everyone wants a thing out. Mind your eyes. It doesn't come out.", 'low'),
  ]),
  'murrey.after': gives('murrey', 'dye.redroom, beaten.', (g) => [
    M("That's enough. That's enough stirring.", 'sad'),
    M("Here. It's only thread. It's the best red I ever did, and I sewed a fire shut with it.", 'offer'),
    before(g) ? M("You'll have been told, then, what's done with a cloth when it's finished. And who does it. Very civil, they all say.", 'low') : M('When a cloth is done it gets cut off, and rolled up, and put in the dark. With everybody in it. Every one there has ever been. There is a gentleman comes and does it.', 'low'),
    M("Four of us saw the last card coming. We each let go of the one thing we were any good at. I haven't made a colour since."),
    by(
      before(g),
      M("So that's one out, and three in. I'm not telling you off. Somebody should have said, that's all. We were ashamed of it, so nobody did.", 'sad'),
      M(before(g) === 1 ? "That's two out, and two in. I did think I'd be the first. I was always the first to be sorry." : "That's three out, and one in. It's a lot to hang on one. I ought to know.", 'sad'),
      M("And I was the last, was I. You'll feel the floor make its mind up, in a bit. Mind the jars.", 'sad'),
    ),
    M("The pumps are taking the blue down. You can get along the street now. I'd sooner you didn't tell me.", 'shake'),
  ]),
  'provost.before': talk('harness.court, coming in. `who`: the Provost.', () => [
    P('We heard you at the porch.', 'low'),
    P('Porch.', 'whisper'),
    P('You have a crack. So have we.'),
    P('We are listening for it. If it starts it will start with one string, and we shall have about as long as it takes to say so.', 'think'),
    ask(
      P('You are very loud, for something so small. Would you stop?'),
      ['Stop what?', [P('Everything, if you would.', 'low')]],
      ['No.', [P('No.', 'whisper'), P('No. They never do.', 'sad')]],
      ['(Say nothing.)', [P('Thank you.', 'nod'), P('We can hear your heart, however. It is quite a good one. It has nobody else in it.', 'think')]],
    ),
    P('Hush, then.', 'low'),
  ]),
  'provost.hob': {
    needs: "harness.court, half way through, if Hob was fetched (`flags['hob.comes']`). `who`: the Provost. Mark 'hob', by the door. Ends the fight: play 'provost.after' next.",
    when: (n) => !!n.flag('hob.comes') && !n.is('#provost'),
    async run(s, b) {
      const p = b.who;
      if (!p) return;
      const hob = await guest(s, b, 'hob', 'hob', 'provost');
      hob.gaze = p.pos.clone().setY(p.pos.y + 3);
      await s.frame(hob, 'whole', { over: 1 });
      await s.wait(0.8);
      await s.say(hob, [H('Good evening.', 'nod')]);
      await s.frame(p, 'face');
      await s.wait(1.1);
      await s.say(p, [P('Evening.', 'whisper'), P('You left.')]);
      await s.frame(hob, 'face');
      await s.say(hob, [H("I did. I put my plate down and I went. I should have said.", 'sad')]);
      await s.frame(p, 'face');
      await s.say(p, [P('What should you have said?')]);
      await s.frame(hob, 'face');
      await s.say(hob, [H('That it was too quiet.')]);
      await s.frame([hob, p], 'whole');
      await s.wait(1.6);
      await s.say(p, [P('It is very quiet.', 'sad')]);
      await s.say(hob, [H("I could take the rope. Only for an hour. You could put it down.", 'offer')]);
      await s.frame(p, 'face');
      await s.say(p, [P('We do not know how.')]);
      await s.frame(hob, 'face');
      await s.say(hob, [H('You open your hand.', 'nod')]);
      await s.frame(p, 'whole', { over: 1.2 });
      await s.wait(1.8);
    },
  },
  'provost.after': gives('provost', 'harness.court, beaten or talked round.', (g) => [
    P('There.', 'sad'),
    P('We told the strings not to move, and we sewed it down. This is the thread. We are not good at sewing. We have the one arm.', 'offer'),
    P('You will have heard bells, before it comes. That is us. We see it begin, and we ring, and people have as long as it takes to find a shoe.', 'low'),
    P('It was not a threat. We have been told it sounded like one.', 'sad'),
    P(`${before(g) ? 'You know what is done to a finished cloth. We can hear that you know.' : 'A finished cloth is cut away, with everybody in it.'} We could not stop that. We could make it wait, and we could tell them when to get under the table. That was all we could do.`),
    ...by(before(g), [P('There are three more like us. They will be just as polite about it.', 'think')], [], [P('We think that was the last of the four. It will begin again now. We should ring, and tell them, and we are about to give you the clapper.', 'think')]),
    P('Take this. It is our clapper. We should like not to have it for a while.', 'offer'),
  ]),
  'treadler.before': {
    needs: 'treadles.foot, coming in. `who`: the Treadler. She has her cheeks full and says nothing.',
    async run(s, b) {
      if (!b.who) return;
      await s.frame(b.who, 'far', { drift: 0.25 });
      await s.wait(3);
      await s.frame(b.who, 'face', { over: 1.6 });
      await s.caption('She has seen you. She shakes her head, very slowly, so as not to spill any.', 3.6);
      await s.frame(b.who, 'whole', { over: 1 });
      await s.caption('Then she lifts one foot.', 1.8);
    },
  },
  'treadler.ear': {
    needs: "treadles.foot, when the hero has climbed to her shoulder. `who`: the Treadler. Ends the fight: play 'treadler.after' next.",
    async run(s, b) {
      const e = b.who;
      if (!e) return false;
      await s.frame(e, 'face', { over: 0.9 });
      await s.say(e, [
        ask(
          N('(An ear, the size of a door. She holds quite still, to be told.)'),
          ['Both your feet are up already, Nan.', [N('(Her eyes go to one side, and then the other. She had been stamping on nothing.)')]],
          ['It is all right. You can breathe out.', [N('(She shakes her head. Then she stops shaking it, and has a think.)')]],
        ),
        N('(One bubble gets out at the corner. She looks after it.)'),
      ]);
    },
  },
  'treadler.after': gives('treadler', 'treadles.foot, once she has breathed out.', (g) => [
    N('OH.', 'laugh'),
    N("Oh, that's better, oh, I've had that in since I don't know when, who's this, who's this on my shoulder.", 'laugh'),
    N("You'll be after the stay, it's under my heel, love, it's only a bit of red, I couldn't see to do it so I sat on it.", 'offer'),
    before(g) ? N("You'll know about the cutting, then, if you've been round the others, and I thought, well, it can't be done if I don't get up.", 'sad') : N("They cut it, you know, when it's done, the whole cloth, with all of them in it, and I thought, well, it can't be done if I don't get up.", 'sad'),
    N("I put my foot down. I'd never done that before. I've had a lot of time to think was it the right foot."),
    N("There were gardens. There was a road with gardens. Don't you look, if it's dry down there now. You tell me it was nice.", 'sad'),
    ...by(before(g), [], [], [N('Are the others all up, then, all of them, oh, then it will be wanting to go, listen, you can hear it wanting.', 'think')]),
  ]),
  'reader.before': reads('cards.reading, over the brass line. `who`: the Reader. It says things before you do.', () => [
    R('You come in. You look at the cards. You think: how many hands has it got?', 'low'),
    ask(R('You ask me what I am.'), ['What are you?', [R("You say, 'What are you?'", 'nod')]], ["I wasn't going to ask that.", [R('You say you were not going to ask that.', 'nod')]]),
    ask(R('You say nothing, to see what I do.'), ['...', [R('Yes.', 'nod')]], ['Stop it.', [R("You say, 'Stop it.' You say it on the next line. I was a line out. That has not happened before.", 'think')]]),
    R('There is a card I do not read. You have come about that one.', 'low'),
    R('You lift the hook.', 'whisper'),
  ]),
  'reader.after': gives('reader', 'cards.reading, when it has run out of cards.', (g) => [
    R('You', 'think'),
    R("You. I haven't got the next one.", 'sad'),
    ask(R('What do you do now?', 'whisper'), ['I put the hook down.', [R('Do you? You do. You did it. I saw it happen!', 'think')]], ["I don't know either.", [R("You don't know EITHER?", 'think'), R('Is it always as wide as this?')]]),
    R('Here. This was my stay. I took one card out and put it in a frame, and said we were one short.', 'offer'),
    R("It has one hole in it. It is the shape of a pair of scissors. After that one there aren't any, and I didn't want to be the person who read it out.", 'sad'),
    ...(before(g) ? [] : [R('They belong to a gentleman. He comes when a cloth is done, and cuts it off, with everybody still on it. I had read that far.', 'sad')]),
    ...by(before(g), [], [], [R('The others have put theirs down? All three? Then it goes on, now. I would have known that, this morning.', 'think')]),
    R('It is on the wall behind me. You could turn it over. I never did. Is there anything on the back?', 'think'),
  ]),
};

/** What they come out with while it is going on: by the moment, in turn. For `says(game, who, moment)`. */
export const during: Record<Hand | 'snell', Record<string, string[]>> = {
  murrey: {
    red: ['Red. Stand back from yourself.', "That's madder. Don't rub it."],
    blue: ["Blue. That's the one that got out.", 'Woad. You can hear it before you see it.'],
    yellow: ["Weld. You'll want to sit down, and you will.", 'Yellow. Mind.'],
    wrong: ["That's not one of mine. Ow.", 'Blue on red. That is a bad brown, that.', 'Who taught you to mix?'],
    half: ["You can rinse. I've tried rinsing."],
    low: ["That's my shirt. I'd forgotten I'd a white shirt."],
    again: ["Back again? It's the red first.", "You came back. You've washed."],
    bout: ["Stand still. No, don't. That's better."],
    mix: ["That's a new one. What would you call that?", "Ooh, that's horrible. Hold still."],
  },
  provost: {
    struck: ['That is an A.', 'We heard that.', 'Everybody heard that.'],
    call: ['We are obliged to mention it.', 'Officer. If you would.'],
    hush: ['HUSH.', 'Hush.'],
    half: ['You have cracked us a little further round. We can hear the wind in it.'],
    low: ['We are so tired of listening.'],
    again: ['We heard you coming back. It was the left boot.', 'You were quieter that time.'],
    bout: ['(The Provost puts a finger to where a mouth would be, and lifts the other arm.)'],
    mix: ['(The strings go, one after another. It is very pleased with itself.)'],
  },
  treadler: {
    stamp: ['(She stamps. You feel it in your teeth.)'],
    seen: ['(She shakes her head at you.)', '(She waves you off, as you would a wasp.)'],
    half: ['(A bubble gets out. She puts a hand over her mouth.)'],
    low: ['(She has gone rather pink.)'],
    again: ['(She sees you, and looks sorry, and lifts her foot.)'],
    bout: ['Left, and left, and together, mind the glasses.'],
    mix: ["That's it, that's it, you've got it, round again."],
  },
  reader: {
    jump: ['You jump.', 'You jump again.'],
    dash: ['You go left. You think of it as left.', 'You go through it.'],
    strike: ['You hit it.', 'You hit it where you hit it last time.'],
    throw: ['You throw one.'],
    mend: ['You stop to sew. This is where it gets you.'],
    toll: ['You ring. I put my hands over my ears. I have already done it.'],
    wrong: ['You', "That isn't what it says.", 'No. You go left. You go LEFT.'],
    half: ['I have nine left.', 'There were more of these.'],
    low: ['I have one left. I am not going to read it. You'],
    again: ['You come in. You have been in before. You look at the door you came in by.'],
    bout: ["You're going to jump! Are you?"],
    mix: ['Was that it? Was I close?', "No! Oh, I'd never have got that."],
  },
  snell: {
    struck: ['Thank you. That was very clean.', 'Well placed.', 'Oh, well struck.'],
    open: ["I haven't opened this far since I was new.", 'Do stand back. I am told it is quite wide.'],
    cut: ["Mind the edge. It's only just been made.", 'I beg your pardon.'],
    half: ["You're tired as well. We could stop for a moment. No? No."],
    low: ['I had forgotten what it is like when somebody minds.'],
    again: ['Take your time. I have.', 'You came back. I put the pot on, in case.'],
  },
};
