/** The four Hands: what is said before each fight, in the middle of it, and when they give up what they were holding. */
import type { Game, TalkLine } from '../../game/types';
import { ask, speaker } from '../../people/talk';
import { now, type Hand } from '../now';
import type { Stage } from '../director';
import type { Board, SceneBook, SceneDef } from '../scenes';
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
// Sit just past the lamp, on the listening side. Keep the same frame through
// both halves of the exchange, with the hand above the words.
const ear = (s: Stage, b: Board, over = 0) => {
  const seat = b.at('treadler');
  return s.shot(seat.clone().add(v(9.6, 13.05, 4.8)), seat.add(v(-0.2, 11.36, -1)), { fov: 43, over });
};

/** The stay comes out. Whatever else happens in the room follows from the flag. */
const gives = (h: Hand, needs: string, lines: (g: Game) => TalkLine[]): SceneDef => ({
  ...talk(needs + ' `who`: the Hand. Sets the flag at the end.', lines, 1.4),
  ...(h === 'treadler' && {
    async run(s: Stage, b: Board) {
      if (!b.who) return false;
      await ear(s, b);
      await s.say(b.who, lines(b.game));
      // See her lift clear of the pedal, and the light come up at the Climb.
      b.room.done('#treadler');
      const seat = b.at('treadler');
      await s.shot(seat.clone().add(v(-19.5, 11, 29.9)), seat.add(v(6, 11.35, 5)), { fov: 60, drift: v(0, 0.26, 0) });
      await s.wait(4.2);
    },
  }),
  after(g, b) {
    g.sound.play('moment.stay', b.who?.pos);
    b.room.done({ murrey: '#dyer', provost: '#provost', treadler: '#treadler', reader: '#reader' }[h]);
  },
});

/** They can be come to in any order, so what each can tell you depends on how many have let go before. `n`: how many. */
const before = (g: Game) => now(g).hands;
const by = <T>(n: number, first: T, between: T, last: T) => (n === 0 ? first : n === 3 ? last : between);

/** The Reader knows the order of the cards, but can only suggest what Ravel might do. */
function readerNext(g: Game) {
  const n = now(g);
  if (!n.is('#provost')) return [R('You could go up to the Harness and ask the Provost to let go of the strings.', 'think')];
  if (!n.is('#dyer')) return [R('Master Murrey is still holding on, down in the Dyeworks. You could ask him to let go.', 'think')];
  if (!n.is('#treadler')) return [R('Below the Dyeworks, the Treadler still holds the pedal down. You could ask her to let go.', 'think')];
  return [];
}

export const hands: SceneBook = {
  'murrey.before': talk('dye.redroom, coming in. `who`: Master Murrey, with his back to the door, stirring.', (g) => [
    M("Don't stand there. That's red. I'm the Dyer."),
    M("I let the fires die to stop the weaving. The blue dye flooded Tidemark Street. I never saw my neighbours come out.", 'low'),
    ask(
      M('Is somebody asking me to stop?', 'think'),
      ['The loom is hurting people. I want it to stop.', [M("It'll stop hitting you if I let go. And then it goes on to the end. That's what's the matter. You've come all this way with a clean face, and nobody's told you.", 'sad')]],
      now(g).hands || now(g).flag('quillon.sent') ? ['You are holding the loom.', [M("I am. By not doing something. It's harder than it looks.", 'sad')]] : ['What are you making?', [M("Nothing. That's what it's for.", 'point')]],
    ),
    M("You'll want it out of me. Everyone wants a thing out. Mind your eyes. It doesn't come out.", 'low'),
  ]),
  'murrey.after': gives('murrey', 'dye.redroom, beaten.', (g) => [
    M("That's enough stirring. I'm letting go.", 'sad'),
    M("Here. It's the thread I sewed the fire shut with, so nobody could light it. It's the best red I ever did.", 'offer'),
    M(`${before(g) ? "You'll have heard why we did it. A finished cloth is cut off and rolled away, with everybody in it." : "When a cloth's finished there's a gentleman comes and cuts it off, and it's rolled up and put away, with everybody in it. So four of us stopped the loom, and it couldn't be finished."} And it's wearing through instead. I knew that. I kept stirring.`, 'low'),
    by(
      before(g),
      M("There's three more of us holding on. They meant it kindly. We were ashamed of it, so nobody said.", 'sad'),
      M(before(g) === 1 ? "That's two let go, and two still holding. I did think I'd be the first. I was always the first to be sorry." : "That's three let go, and one still holding. It's a lot to hang on one.", 'sad'),
      M(now(g).is('#truth') ? "That's all four of us, then. It ought to start. Mind the jars." : 'That’s all four of us. Look for your name down in the Roll, under the sheet. Mind the jars.', 'sad'),
    ),
    M(`My street's under the blue, and the pumps are taking it down. You can walk along it now${now(g).is('#treadler') ? '' : ", and on down to where the Treadler is"}. I've never dared look. I'd sooner you didn't tell me.`, 'shake'),
  ]),
  'provost.before': talk('harness.court, coming in. `who`: the Provost.', () => [
    P('We heard you at the porch.', 'low'),
    P('Porch.', 'whisper'),
    P('We are the Provost. We keep the strings still, so that the loom cannot move. We listen, in case one does.'),
    ask(
      P('You are very loud, for something so small. Would you stop?', 'think'),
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
    P('There. We are letting go. This is the thread we sewed the strings down with. We are not good at sewing. We have the one arm.', 'offer'),
    P(`${before(g) ? 'You have heard why. A finished cloth is cut off and rolled away, with everybody in it.' : 'When a cloth is finished it is cut off and rolled away, with everybody in it. Four of us stopped the loom, so that this one would never be finished.'} It is wearing through instead.`, 'sad'),
    P('We could not stop the loom hitting you. We could see it begin. So we rang, every time, to tell people to hide. That was all the bells ever were. We have been told they sounded like a threat.', 'low'),
    ...by(before(g), [P('There are three more like us. They meant it kindly as well.', 'think')], [], [P(now(g).is('#truth') ? 'We think that was the last of the four. It ought to begin again now.' : 'We are the last of the four. Look for your name down in the Roll, under the sheet.', 'think')]),
    P(`Take this. It is our clapper. ${now(g).is('#reader') ? 'We should like not to have it for a while.' : 'Behind us there is a door with a bell for an ear. Ring at it. The Reader is through there.'}`, 'offer'),
  ]),
  'treadler.before': {
    needs: 'treadles.foot, coming in. `who`: the Treadler. She has a hand over her mouth and says nothing.',
    async run(s, b) {
      if (!b.who) return;
      await s.frame(b.who, 'far', { drift: 0.25 });
      await s.wait(3);
      await s.frame(b.who, 'face', { over: 1.6 });
      await s.caption('She is holding the last pedal down, and she is holding her breath. She shakes her head at you.', 4);
      await s.frame(b.who, 'whole', { over: 1 });
      await s.caption('Then she lifts her tail.', 1.8);
    },
  },
  'treadler.ear': {
    needs: "treadles.foot, when the hero has climbed to her ear. `who`: the Treadler. Ends the fight: play 'treadler.after' next.",
    async run(s, b) {
      const e = b.who;
      if (!e) return false;
      await ear(s, b, 0.75);
      await s.say(e, [
        ask(
          N('(Her ear. It is the size of a door, and there is a lamp in it. She holds quite still, to be told.)'),
          ['You can let go now.', [N('(She shakes her head. Then she stops, and thinks about it.)')]],
          ['You are breathing already.', [N('(She looks down at her ribs. They are going in and out. They have been for years.)')]],
        ),
        N('(She takes her hand away from her mouth.)', 'breathe'),
      ]);
      await s.wait(0.38);
    },
  },
  'treadler.after': gives('treadler', 'treadles.foot, once she has breathed out.', (g) => [
    N("Oh. I've been breathing it. All this time with a hand over my mouth, and I've been breathing it.", 'laugh'),
    N(`${before(g) ? "It's the same as the others will have told you, a" : 'A'} finished cloth is cut off and rolled away with everybody in it, so I let the river in, and sat on the last pedal, and it couldn't be finished.`),
    N("The river came up over the Low Road behind me. I couldn’t turn round to see who got out.", 'sad'),
    N('Here, this is the stay, the red thread I sewed the pedal down with, you have it, I am letting go.', 'offer'),
    by(before(g), N("There's three more of us holding on, and I don't suppose anybody's told them either.", 'think'), N("There's others still holding on, and I don't suppose anybody's told them either.", 'think'), N(now(g).is('#truth') ? 'All four of us have let go. Listen. It ought to move now.' : 'That’s all four of us let go. Go down to the Roll, under the sheet, and look for your name.', 'think')),
  ]),
  'reader.before': reads('cards.reading, over the brass line. `who`: the Reader. It says things before you do.', () => [
    R('You come in. You look at the cards. You think: how many hands has it got?', 'low'),
    ask(
      R('You ask me what I am.'),
      ['What are you?', [R("You say, 'What are you?' I am the Reader. I read the cards out, and what I read happens.", 'nod')]],
      ["I wasn't going to ask that.", [R('You say you were not going to ask that. I am the Reader. I read the cards out, and what I read happens.', 'nod')]],
    ),
    R('I was a line out just now, with you. That has not happened before.', 'think'),
    R('There is one card left, and I do not read it. If I did, the loom would go on. You have come about that one.', 'low'),
    R('You lift the hook.', 'whisper'),
  ]),
  'reader.after': gives('reader', 'cards.reading, when it has run out of cards.', (g) => [
    R("You. I haven't got the next one.", 'sad'),
    ask(R('What do you do now?', 'whisper'), ['I put the hook down.', [R('Do you? You do. You did it. I saw it happen!', 'think')]], ["I don't know either.", [R("You don't know EITHER?", 'think'), R('Is it always as wide as this?')]]),
    R("There is no card for you. Everybody on the loom has one. You are not part of the pattern. That is why I can't read you, and why you can undo things.", 'think'),
    R(`Here. I took the last card out, and sewed it into a frame, so that the loom could not get to it. ${before(g) ? 'You know what is on it. The cloth is cut off, with everybody in it.' : 'It says that the cloth is finished, and a gentleman cuts it off, with everybody in it.'} I didn't want to be the person who read it out.`, 'offer'),
    ...by(before(g), [R('Three others are holding it still as well. They did not want to hear this either.', 'low')], [], [R(now(g).is('#truth') ? 'The others have let go? All three? Then it ought to go on, now.' : 'All four of us have let go. Your name might be down in the Roll, under the sheet.', 'think')]),
    R('The last card’s on the wall through there. Turn it over. I never did.', 'think'),
    ...readerNext(g),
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
    stamp: ['(She brings her tail down. You feel it in your teeth.)'],
    seen: ["(She shakes her head. She can't hear you from there.)", '(She waves you off, as you would a wasp.)'],
    tail: ["(She doesn't feel that. A light runs up the seam to her ear.)"],
    far: ["(She can't hear a bell from there. The lamp in her ear shook, though.)"],
    half: ['(It tickles. One bubble gets out between her fingers.)'],
    low: ['(The lamp in her ear is lit. Tell her, or knock, or ring.)'],
    rung: ['(She heard that. She is holding quite still.)'],
    again: ['(She sees you, and looks sorry, and lifts her tail.)'],
    bout: ['Round, and round, and under, and mind the lamps.'],
    mix: ["That's it, round again."],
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
    low: ['How very long it’s been since anybody minded.'],
    again: ['Still want to stop me? Take your time. I have.', 'You’re back to stop me. I put the pot on, in case.'],
  },
};
