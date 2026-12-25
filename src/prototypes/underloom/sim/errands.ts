/**
 * What people in Selvage want, as they wrote it on a slip. Each is about somebody, asks for something the way through the game never
 * does, and leaves the town different (`mends`, built in areas/selvage/errands.ts). None asks for more than five of anything.
 * The board itself, taking, paying and counting are in commissions.ts.
 */
import * as T from 'three';
import type { Creature } from '../fauna/creature';
import { standing } from '../fauna/trade';
import type { Events, Game } from '../game/types';
import type { Now } from '../story/now';

/** What an open job is told about the game while it waits. */
export interface Case {
  game: Game;
  /** 'drifts.whiteout' */
  room: string;
  /** One nearer, or up to `n`. */
  advance(n?: number): void;
  /** Kept in the save with the job. */
  get(key: string): number;
  set(key: string, v: number): void;
  tell(text: string, tone?: 'plain' | 'good' | 'bad'): void;
}
export interface Errand {
  id: string;
  title: string;
  who: string;
  /** What the slip on the board says. */
  ask: string;
  need: number;
  unit: string;
  lint: number;
  /** Given as well, if they haven't one already. */
  notion?: string;
  /** Said to the hero when it is done. */
  met: string;
  /** Written on the back of the slip, when it is collected at the board. */
  thanks: string;
  /** save.flags key set when it is paid: something in Selvage changes for good. */
  mends: string;
  /** When the slip goes up. Left out: from the start. */
  when?(n: Now): boolean;
  /** Only while it is open. */
  on?: { [K in keyof Events]?: (e: Events[K], c: Case) => void };
  step?(dt: number, c: Case): void;
}

const near = (game: Game, reach: number, kind: string, up = 6): Creature[] =>
  game.things.near(game.player.pos, reach).filter((e) => e.kind === kind && !e.gone && (e.hp ?? 1) > 0 && Math.abs(e.pos.y - game.player.pos.y) < up) as Creature[];
const wet = (game: Game) => (game.player.matter?.wet ?? 0) > 0.35;
/** Seconds of something so far, for jobs that ask for patience. Not worth keeping in the save. */
const held = new WeakMap<Game, Record<string, number>>();
function patient(c: Case, key: string, dt: number, so: boolean, most: number): boolean {
  const all = held.get(c.game) ?? {};
  held.set(c.game, all);
  all[key] = so ? (all[key] ?? 0) + dt : Math.max(0, (all[key] ?? 0) - dt * 2);
  if (all[key] < most) return false;
  all[key] = 0;
  return true;
}
const at = new T.Vector3();
/** Once it has been looked at, in the state it was looked at in. */
const asWas = (c: Creature) => (/sleep|doz|roost/.test(c.doing) ? 'asleep' : /flee|scatter|hide|panic|cower|bolt/.test(c.doing) ? 'frightened' : 'busy');

export const errands: Errand[] = [
  /* ---- from the start ---- */
  {
    id: 'live-nib',
    title: 'A live Nib, unharmed',
    who: 'Mother Oakum',
    ask: 'Carry one up from the Sampler with all its feet on. It is for company, not for soup. I have been asked twice about the soup.',
    need: 1, unit: 'Nib', lint: 25, notion: 'felt',
    met: "Oakum has her Nib. She'll want to settle up.",
    thanks: "It is on the shelf by the flue, talking. I had forgotten how much there is to disagree with.",
    mends: 'mend.nib',
  },
  {
    id: 'three-readings',
    title: 'Three readings',
    who: 'Quillon Tace',
    ask: 'Look at three things through the Lens until they have finished being looked at. Any three. I will know if two of them are the same.',
    need: 3, unit: 'readings', lint: 20, notion: 'button-eye',
    met: 'Three readings taken. Quillon is waiting.',
    thanks: "Shorter than mine, and right. I have put mine in the drawer marked Thank You.",
    mends: 'mend.lenses',
    on: {
      scan({ card }, c) {
        if (c.get('of:' + card.id)) return;
        c.set('of:' + card.id, 1);
        c.advance();
      },
    },
  },
  {
    id: 'one-toll-off',
    title: 'One Toll off',
    who: 'Sexton Hob',
    ask: "My fourth bell is in the net under the east rail, where I let go of it. It still answers whenever the others ring. If somebody would go down as the Toll starts, and keep a hand on it till the ringing stops, it needn't.",
    need: 1, unit: 'Toll', lint: 30, notion: 'muffle',
    met: "It didn't have to answer. Tell Hob.",
    thanks: "I listened for it, and there was a gap where it goes. It was the best thing I've heard since I stopped.",
    mends: 'mend.bells',
    step(dt, c) {
      const { phase } = c.game.cycle;
      if (c.room !== 'selvage.town' || (phase !== 'toll' && phase !== 'beat')) return;
      const bell = c.game.things.near(c.game.player.pos, 3.2).find((e) => e.name === 'mooring-4');
      if (patient(c, 'toll', dt, !!bell, 7)) c.advance();
    },
  },
  {
    id: 'sleep-beat',
    title: 'Sleep one night in the Sampler',
    who: "The Ha'penny Three",
    ask: 'We, one merchant, wish to know whether it can be done. We have a bet on it, with ourself. Bring your own supper.',
    need: 1, unit: 'night', lint: 35, notion: 'bobbin',
    met: 'You slept in the Sampler and got up again. The Three owe you.',
    thanks: "We beat ourself. We have been unbearable about it.",
    mends: 'mend.flag',
    on: { sleep: ({ ok }, c) => ok && c.game.area.id === 'sampler' && c.advance() },
  },
  {
    id: 'cousin',
    title: 'Our cousin has been eaten four times',
    who: 'Three Nibs, the hutch (dictated)',
    ask: "He lives in the Warrens and there's a Shuttlejaw comes. We'd like it to stop. We don't want you to do it, because then you'd have done it. Could it happen to walk into something.",
    need: 1, unit: 'accident', lint: 45,
    met: 'Something happened to it, and it was not you. The hutch will want to know.',
    thanks: "He's come to stay. He won't use the door, he isn't used to one. Thank you for not doing it.",
    mends: 'mend.cousin',
    on: { death: ({ who, by }, c) => who.kind === 'shuttlejaw' && by !== c.game.player && c.room.startsWith('thrums.') && c.advance() },
  },
  {
    id: 'ten-past',
    title: 'A witness',
    who: 'Mr Gusset, Eyelet Lane',
    ask: "The town says it's a quarter to. I say ten past. There is a clock in the Needle Room, out in the Drifts, that nobody has ever voted about. Be in there when the reed comes down and tell me what it says.",
    need: 1, unit: 'clock', lint: 40,
    met: 'Ten past. It moved one minute when the reed struck, and then it went back.',
    thanks: "I have altered the clock, on my side only. My neighbour can go on reading his.",
    mends: 'mend.clock',
    when: (n) => n.been('drifts'),
    on: { cycle: ({ phase }, c) => phase === 'beat' && c.room === 'drifts.needleroom' && c.advance() },
  },
  /* ---- after the first errand or two ---- */
  {
    id: 'nest',
    title: 'Wool, not pulled',
    who: 'Sexton Hob',
    ask: "There are two eggs in my bell and my shawl has a hole in it. If you were to sleep against a Fleece you'd come home with enough on you. Please don't pull it. They have been pulled.",
    need: 1, unit: 'night', lint: 40,
    met: 'You are covered in Fleece. Hob can have it off you with a brush.',
    thanks: "They've gone quiet and heavy, the way they should. I found your other sock in it. I have left it in.",
    mends: 'mend.nest',
    when: (n) => n.been('drifts') && n.met('hob') > 0,
    on: { sleep: ({ ok }, c) => ok && near(c.game, 7, 'fleece').length > 0 && c.advance() },
  },
  {
    id: 'hot-dinner',
    title: 'A hot dinner, up a height',
    who: 'Mother Oakum',
    ask: "That lad on the racks went up with a bun. This wants to reach him hot. Don't fall in anything with it, and don't die with it, or come back and I'll do you another bowl.",
    need: 1, unit: 'dinner', lint: 55, notion: 'wax',
    met: 'Pim has eaten it out of his hat. He says it was all right. He has scraped the hat.',
    thanks: "He sent the bowl down on a string with a note in it. The note said MORE, and then, smaller, PLEASE.",
    mends: 'mend.dinner',
    when: (n) => n.met('pim') > 0 && !n.flag('pim.down'),
    on: {
      commission: ({ id, state }, c) => id === 'hot-dinner' && state === 'open' && c.set('bowl', 1),
      death: ({ who }, c) => who === c.game.player && c.get('bowl') && c.set('bowl', 0),
      talk({ who, open }, c) {
        if (!open) return;
        if (who.kind === 'oakum' && !c.get('bowl')) {
          c.set('bowl', 1);
          c.tell('Another bowl, hot. She has put a plate over it this time.');
        } else if (who.kind === 'pim' && c.get('bowl')) c.advance();
      },
    },
    step(_dt, c) {
      if (!c.get('bowl') || !wet(c.game)) return;
      c.set('bowl', 0);
      c.tell('The dinner has gone in. Oakum will do you another.', 'bad');
    },
  },
  {
    id: 'one-heddle',
    title: 'The length of a walk',
    who: 'Miss Fathom, Weights & Measures',
    ask: "I've a yard, a chain and a furlong. I haven't a Heddle. Sit on one while it goes about its business, for the best part of a minute, and don't tell it where to go.",
    need: 1, unit: 'Heddle', lint: 50, notion: 'tape',
    met: 'That was one Heddle. Miss Fathom will want it while it is fresh.',
    thanks: "It is cut into the paving, from the pump to the bakery. People have been walking it all day, to see how far they'd have got.",
    mends: 'mend.measure',
    step(dt, c) {
      const p = c.game.player,
        up = p.grounded && near(c.game, 9, 'heddle', 12).some((h) => p.pos.y > h.pos.y + h.height * 0.5 && at.copy(h.pos).setY(p.pos.y).distanceTo(p.pos) < h.radius + 2.5);
      if (patient(c, 'ride', dt, up, 40)) c.advance();
    },
  },
  {
    id: 'as-they-were',
    title: 'As they were',
    who: 'Quillon Tace',
    ask: 'My drawings all have the same expression. Read me one animal that is asleep, one that is frightened, and one that is getting on with something. Try not to be the reason for the second.',
    need: 3, unit: 'expressions', lint: 60,
    met: 'Three expressions. Quillon will do them in ink.',
    thanks: "They are in the window. A lady stopped and said the frightened one was her to the life. She bought it.",
    mends: 'mend.drawings',
    when: (n) => n.job('three-readings') === 'paid' && !n.is('#reader'),
    on: {
      scan({ target }, c) {
        const a = target as Creature;
        if (!a?.tags?.has('creature') || !a.doing) return;
        const how = asWas(a);
        if (c.get(how)) return;
        c.set(how, 1);
        c.tell({ asleep: 'Asleep. That is one face.', frightened: 'Frightened. That is another.', busy: 'Getting on with it. You could draw that.' }[how]);
        c.advance();
      },
    },
  },
  /* ---- after the Creel ---- */
  {
    id: 'sixth-fleece',
    title: 'One more to come in',
    who: 'Teasel Wray (made her mark)',
    ask: "Six Fleeces. Five are on the green. There's one on the Fleece Walk with its face in the wind, and there isn't a wind. It won't come to me. It might come to a small bell that wasn't after anything.",
    need: 1, unit: 'Fleece', lint: 80,
    met: 'It has gone home by itself, at its own pace. Wray will have counted.',
    thanks: "X. (It is a paw print. She has pressed hard.)",
    mends: 'mend.sixth',
    when: (n) => n.is('#carder') && n.been('selvage'),
    step: (_dt, c) => !!c.game.save.flags['sixth.home'] && c.advance(),
  },
  {
    id: 'brother',
    title: 'My brother went out for matches',
    who: 'Mrs Tarry, Thimble Row',
    ask: 'He went by the Drifts, before the wind. I have left the light on. If you find where he stopped, would you ring something, so that he knows somebody came. You needn\'t bring anything back.',
    need: 1, unit: 'bell', lint: 0,
    met: 'You rang. It went a long way, and it was very quiet afterwards. Mrs Tarry ought to be told.',
    thanks: "I have brought his chair in. It was only ever getting wet out there. There isn't a rate for this, I looked, so I have put the light out instead, and gone to bed.",
    mends: 'mend.brother',
    when: (n) => n.is('#carder') && n.is('toll'),
    on: { toll: (_e, c) => c.room === 'drifts.whiteout' && c.advance() },
  },
  {
    id: 'his-supper',
    title: "My husband's supper",
    who: 'Mrs Ferrule, two doors down',
    ask: "He is a Verger. He says he eats. Put this where he'll come across it, close by him, and don't let him see you, because if he sees you he'll be on duty.",
    need: 1, unit: 'supper', lint: 70,
    met: 'You set it down behind him. Two steps later he stopped, and stood, and sniffed.',
    thanks: "He came down on his evening off to say somebody had been leaving him suppers, and did I know anything about it. He's put his slippers by mine.",
    mends: 'mend.slippers',
    when: (n) => n.been('harness'),
    step(dt, c) {
      if (!c.room.startsWith('harness.')) return;
      const close = near(c.game, 2.6, 'verger', 2),
        unseen = close.length > 0 && !c.game.things.near(c.game.player.pos, 14).some((e) => e.kind === 'verger' && e.target === c.game.player);
      if (patient(c, 'supper', dt, unseen && c.game.player.crouch, 1.1)) c.advance();
    },
  },
  /* ---- the middle of the game ---- */
  {
    id: 'proper-brown',
    title: 'One brown, proper',
    who: 'no name, only a clean white thumbprint',
    ask: "It's red and then blue and you mustn't rinse in between. I can't do it to me because I can't see the back of my own ears. If you came past still wet with it I could copy.",
    need: 1, unit: 'brown', lint: 70,
    met: 'Madder has got it in one, except behind the ears.',
    thanks: "They're up. The baker says his is the best one and he won't say what colour it is.",
    mends: 'mend.awnings',
    when: (n) => n.is('#dyer') && n.hands >= 2,
    step(_dt, c) {
      const p = c.game.player,
        z = c.game.solids.zone('water', at.copy(p.pos).setY(p.pos.y + 0.25));
      if (c.get('on') === 3) {
        if (!c.game.things.near(p.pos, 5).some((e) => e.name === 'madder' && !e.gone)) return;
        // They look at you for some time, and then at the back of one hand, which has gone the same.
        c.game.save.flags['madder.done'] = 1;
        return c.advance();
      }
      if (!z) return;
      const was = c.get('on');
      if (z.dye === 'red' && was !== 1) (c.set('on', 1), c.tell('Red. Now the blue, and not a drop of anything in between.'));
      else if (z.dye === 'blue' && was === 1) (c.set('on', 3), c.tell("That's brown. Go and stand near Madder before it dries.", 'good'));
      else if (was && z.dye !== 'red' && z.dye !== 'blue') (c.set('on', 0), c.tell(z.dye ? 'Yellow on red is orange. Rinse, and start again.' : 'It has come off. Red first, then blue.'));
      else if (z.dye === 'blue' && !was) (c.set('on', 0), c.tell('Blue first comes out purple. It has to be red, then blue.'));
    },
  },
  {
    id: 'letter',
    title: 'Undelivered',
    who: 'The post (there is only one of him)',
    ask: 'One letter, 9 Tidemark Street. I have had it since the water came up and I have read the outside of it a great deal. The street is dry now, they tell me. I find I would rather it was somebody else. Keep it out of the wet.',
    need: 1, unit: 'letter', lint: 60,
    met: 'Number 9 has a letter box. It went in and you heard it land on a mat.',
    thanks: "There was an answer. It was on the mat this morning, all blue. I read it twice, and then I remembered whose it was, and I took it round.",
    mends: 'mend.post',
    when: (n) => n.is('#dyer'),
    step(_dt, c) {
      if (wet(c.game) && !c.get('blot')) (c.set('blot', 1), c.tell('The letter is wet through. You can still read who it is for.', 'bad'));
      if (c.room === 'dye.tidemark') c.advance();
    },
  },
  {
    id: 'rained-on',
    title: 'Rain, about a cupful',
    who: 'Miss Dibble, window boxes',
    ask: "I've eleven beans in eleven cups and the book says they want rain. We've no rain. But there's a round thing in the Dyeworks that goes up hot and comes down wet. Stand under one when it goes, and don't dry off on my account till you've told me what it was like.",
    need: 1, unit: 'shower', lint: 60, notion: 'spore',
    met: 'You have been rained on. Miss Dibble will want to know if it was in drops.',
    thanks: "In drops! I have been doing it in one go. Two are up already and they look very surprised.",
    mends: 'mend.beans',
    when: (n) => n.been('dye'),
    on: { death: ({ who }, c) => who.kind === 'scald' && who.pos.distanceTo(c.game.player.pos) < 9 && c.set('over', Math.ceil(c.game.time)) },
    step: (_dt, c) => c.get('over') > 0 && c.game.time - c.get('over') < 5 && wet(c.game) && c.advance(),
  },
  {
    id: 'reference',
    title: 'A reference',
    who: "The Ha'penny Three",
    ask: 'We, one merchant, have been asked for a character reference by some people in Mothwood, and have not got a character. Would you get them to think well of you? Then we could say that we know you.',
    need: 1, unit: 'good opinion', lint: 80, notion: 'magpie',
    met: 'They bowed to you. The Three will want that in writing.',
    thanks: "We have had it framed. It is a rag with a knot in it. We're told it says 'tall'.",
    mends: 'mend.reference',
    when: (n) => n.been('moth.market'),
    step(dt, c) {
      if (!c.room.startsWith('moth.')) return;
      const kind = near(c.game, 8, 'tatter').some((t) => standing(t, c.game.player) >= 0.45);
      if (patient(c, 'regard', dt, kind, 1.5)) c.advance();
    },
  },
  /* ---- late ---- */
  {
    id: 'struck-hat',
    title: 'Hats, proof against most things',
    who: 'Miss Cloche, hatter',
    ask: "It says on my card that my hats are proof against wind, wear and lightning, and a gentleman has asked how I know about the third. You go up there. You've a hat. It only has to be the once.",
    need: 1, unit: 'flash', lint: 110, notion: 'lightningrod',
    met: 'You were struck by lightning and it is still a hat.',
    thanks: "I have added a line to my card: ASK ANYONE. If they do ask, would you mind lying down for the first bit?",
    mends: 'mend.hat',
    when: (n) => n.been('crown'),
    on: { hit: ({ target, hit }, c) => target === c.game.player && hit.kind === 'shock' && c.room.startsWith('crown.') && target.hp! > 0 && c.advance() },
  },
  {
    id: 'what-colour',
    title: 'What colour is it outside?',
    who: 'Miss Tuck, draper',
    ask: "There's a card in the Sample Book with a pin, and a name, and no swatch. It is the only one I can't match. Go up where there isn't a roof, and look at it for as long as it takes, and tell me. I'll dye to what you say.",
    need: 1, unit: 'look', lint: 90,
    met: 'You have an answer. Miss Tuck has the vat on.',
    thanks: "I have dyed to that. People have been standing under it. Nobody says anything. One of them took her hat off.",
    mends: 'mend.outside',
    when: (n) => n.is('#dyer') && n.been('crown'),
    step(dt, c) {
      const p = c.game.player,
        open = ['crown.eaves', 'crown.walk', 'crown.arch', 'crown.weathercock', 'crown.field'].includes(c.room);
      if (!open || !patient(c, 'look', dt, Math.hypot(p.vel.x, p.vel.z) < 0.2 && !c.game.ui.busy && c.game.cycle.phase === 'calm', 5)) return;
      if (c.get('asked')) return;
      c.set('asked', 1);
      void c.game.ui
        .choose(
          'The colour of what is outside',
          [
            { id: '1', label: 'Grey, but it is thinking about it' },
            { id: '2', label: 'The inside of a shell' },
            { id: '3', label: 'Blue, and then you look again' },
            { id: '4', label: "No colour. There's just a lot of it" },
          ],
          "You have looked at it for some time. It hasn't finished.",
        )
        .then((pick) => {
          c.set('asked', 0);
          if (!pick) return;
          c.game.save.flags['outside.colour'] = +pick;
          c.advance();
        });
    },
  },
  {
    id: 'one-dance',
    title: 'One dance',
    who: 'Mr Lisle, over the baker',
    ask: "My sister Ina went with the sixth cloth. She'd be by the wall. People didn't ask her, on account of her feet, and I always said I would, and then I was talking to somebody. If you're that way. She likes it slow.",
    need: 1, unit: 'dance', lint: 0,
    met: 'You stood in the gap in the set and gave somebody your hand. She was by the wall. She likes it slow.',
    thanks: "I didn't know what to put, so I have moved the furniture back. It's only a small room. It will do for one, going slowly.",
    mends: 'mend.dance',
    when: (n) => n.been('roll'),
    step(dt, c) {
      const p = c.game.player,
        close = c.room.startsWith('roll.') && !p.lens && !p.attack && near(c.game, 1.7, 'rubbing', 2).length > 0;
      if (patient(c, 'dance', dt, close, 5)) c.advance();
    },
  },
];
