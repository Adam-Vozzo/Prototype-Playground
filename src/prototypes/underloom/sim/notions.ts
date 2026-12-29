import type { Game, Kit } from '../game/types';
import type { Loom } from '../game/game';
import { root } from '../game/bus';
import { stitches } from '../world/plan/stitches';

export interface Notion {
  name: string;
  /** What it does, for shop rows and cards. Player code asks `me.notion(id)` and applies it. */
  effect: string;
  /** A plain fact, then an odd one. */
  text: string;
  /** Where the hero wears it. */
  worn: string;
  price: number;
  tint: number;
  /** The stitch (world/plan/stitches.ts) without which it does nothing at all. Until then it can be owned but not worn: `lacks` below. */
  needs?: string;
  /** It works at once, but only in part: what it does from the start, what it does later, and the stitch that waits for. */
  half?: { now: string; later: string; needs: string };
}

/**
 * Small sewing goods. You own what you find and wear what you have room for: three to begin with, eight with every pocket found.
 * Each is meant to change what you do next, and most of them change what another one does.
 */
export const notions: Record<string, Notion> = {
  thimble: {
    name: 'Bent Thimble',
    effect: 'Plunges bounce higher and hit harder, more so with every bounce in a row',
    text: 'Pressed steel, dented on one side by a thumb much stronger than yours. It rings a little before you land.',
    worn: 'on the clapper',
    price: 30,
    tint: 0xb9b4a2,
  },
  button: {
    name: 'Moth Button',
    effect: 'You fall slower under the bell, with one hand free to strike and throw',
    text: 'Horn, four holes, the size of a saucer. Held flat in still air, it leans toward the nearest lamp.',
    worn: 'on the chest',
    price: 28,
    tint: 0x8a6a48,
    needs: 'bell',
  },
  eyelet: {
    name: "Widow's Eyelet",
    effect: 'Your pins carry a charge, and two near each other spark across the gap',
    text: 'A brass ring from the corner of a sail. Hair stands up around it, including hair that is no longer attached to anyone.',
    worn: 'on the shoulder',
    price: 45,
    tint: 0xc0954e,
    needs: 'tacking',
  },
  bodkin: {
    name: 'Spare Bodkin',
    effect: 'One more pin',
    text: 'Blunt, for threading cord through a hem. Somebody has sharpened the wrong end.',
    worn: 'through the hat',
    price: 40,
    tint: 0xd8d2bc,
    needs: 'tacking',
  },
  bobbin: {
    name: 'Fat Bobbin',
    effect: 'Holds 2 more thread. With the spool full, the last cut leaves a loop round their legs',
    text: "Beech, wound past the rim with somebody else's thread. It weighs the same when it is empty.",
    worn: 'on the belt',
    price: 32,
    tint: 0xb08a60,
  },
  felt: {
    name: 'Felt Soles',
    effect: 'Quieter steps and softer landings',
    text: 'Cut from a hat, by the look of the sweatband. The floor forgets you a moment sooner.',
    worn: 'over the boots',
    price: 24,
    tint: 0x8d8a86,
  },
  wax: {
    name: 'Cake of Beeswax',
    effect: 'Dashes go further and shed water and fire',
    text: 'Grooved by forty years of thread pulled across it. There are no bees on this storey, and the wax is fresh.',
    worn: 'on the hip',
    price: 34,
    tint: 0xb98a4a,
    needs: 'running',
  },
  chalk: {
    name: "Tailor's Chalk",
    effect: 'Run off an edge and the line you were on holds for a moment. You can turn twice on the bias',
    text: 'A flat triangle for marking where to cut. Step on a line you have drawn and it holds, once.',
    worn: 'on a string',
    price: 60,
    tint: 0xe9e6da,
    half: { now: 'Run off an edge and the line you were on holds for a moment', later: 'You can turn twice on the bias', needs: 'bias' },
  },
  pinch: {
    name: 'Pinch of Snuff',
    effect: 'Every third strike sparks',
    text: 'A red tin with a lid that sticks. It is mostly iron filings, and it makes the Crook sneeze.',
    worn: 'at the collar',
    price: 30,
    tint: 0x7a2f35,
  },
  'button-eye': {
    name: 'Second Button Eye',
    effect: 'The Lens reads faster and further',
    text: "Black glass on a wire shank, from a toy the size of a house. When you aren't looking, it is.",
    worn: 'on the hat',
    price: 26,
    tint: 0x3a3642,
  },
  fate: {
    name: 'Thread of Fate',
    effect: 'Hold up the Lens, and it runs ahead of you to something that could be done next',
    text: 'Three plies of silk, wound on nothing. It has a loose end, and the loose end has somewhere to be.',
    worn: 'on the belt, at the back',
    price: 40,
    tint: 0x8f74e8,
  },
  muffle: {
    name: 'Baize Muffle',
    effect: 'Your blows make no noise, and the first one on somebody who has not noticed you counts three times',
    text: 'Green, off a card table, cut to go round a clapper. The last owner rang for help for some time.',
    worn: 'round the clapper',
    price: 55,
    tint: 0x4f7a58,
  },
  metronome: {
    name: 'Pocket Metronome',
    effect: 'It ticks in a fight. A blow that lands on the tick is worth nearly two; off it, a little less than one',
    text: 'Brass and walnut, set to a hundred and forty-three. Nobody has found the piece it goes with.',
    worn: 'on the belt',
    price: 70,
    tint: 0xa8763c,
  },
  tape: {
    name: 'Yard of Tape',
    effect: 'The tip of the Crook hits half as hard again. Closer in, it hits for less',
    text: 'Marked in units that get shorter towards one end. The people who used it were always pleased with their height.',
    worn: 'round the neck',
    price: 58,
    tint: 0xe2c25a,
  },
  magpie: {
    name: 'Magpie Pin',
    effect: 'Lint and small things come to you from far off, and a good blow shakes some loose',
    text: 'Tin, one blue wing. It has been stolen so often that it leans toward pockets.',
    worn: 'on the collar',
    price: 44,
    tint: 0x4b6fa8,
  },
  kitetail: {
    name: 'Kite Tail',
    effect: 'Hold crouch under the bell to stoop; let go, and the speed takes you up again',
    text: 'Eleven bows on a string. The kite went on without it, and by all accounts went on better.',
    worn: 'from the hat',
    price: 62,
    tint: 0xc65a4a,
    needs: 'bell',
  },
  lightningrod: {
    name: 'Copper Finial',
    effect: 'A shock fills your spool instead of hurting, and goes out through your next blow',
    text: "From the top of a roof that isn't there any more. It had one job, and the scorch says it did it.",
    worn: 'on top of the hat',
    price: 80,
    tint: 0xc27a4a,
  },
  weathervane: {
    name: 'Tin Weathercock',
    effect: 'Wind never pushes you back. At your back, it pushes harder',
    text: 'It points at whoever is about to change the subject. In a real wind it keeps its opinions to itself.',
    worn: 'on the shoulder',
    price: 66,
    tint: 0x8fa0a6,
  },
  patchwork: {
    name: 'Corner of a Quilt',
    effect: 'It takes one blow for you, then wants half a minute in one piece to sew itself back. Cold comes on slower',
    text: 'Nine squares from nine people. One of the squares is warm, and it is not always the same one.',
    worn: 'across the back',
    price: 90,
    tint: 0xb0685a,
  },
  salt: {
    name: 'Lump of Mordant',
    effect: 'Whatever you are soaked in, your blows pass on: wet, fire or shock',
    text: 'Alum, for making a colour stay. Lick it and your mouth will agree with you for the rest of the day.',
    worn: 'in a twist at the hip',
    price: 64,
    tint: 0xd9d2e6,
  },
  soap: {
    name: "Tailor's Soap",
    effect: 'Slides run on until you stop them, and nothing with jaws can hold you for long',
    text: 'A sliver worn to the shape of a thumb. It draws a line that is gone by morning, like most of them.',
    worn: 'in the boot',
    price: 46,
    tint: 0xd6c98e,
  },
  spore: {
    name: 'Puffball',
    effect: 'Hit you, and it goes off: whatever is close gets sleepy legs. It fills again when you mend',
    text: 'The moths plant them along the paths, for guests. Guests are asked to walk slowly.',
    worn: 'on the hip',
    price: 50,
    tint: 0xcdbfa0,
  },
  candle: {
    name: 'Candle End',
    effect: 'Crouch and light the wick to leave a candle standing where you are. A flame you carry no longer blows out',
    text: 'Tallow, with a tooth mark in it. It has been the last candle for years.',
    worn: 'on the brim',
    price: 10,
    tint: 0xe8dcb4,
    needs: 'wick',
  },
  partner: {
    name: 'Rubbing of a Partner',
    effect: 'Somebody a half-beat behind you strikes where you struck',
    text: 'Charcoal on lining paper, folded to go over the heart. The feet are very good. The face was in a hurry.',
    worn: 'inside the smock',
    price: 110,
    tint: 0x6a6472,
  },
  whistle: {
    name: 'Bosun\'s Thimble',
    effect: 'Hold the toll for a thin note: friends come, and your pins come home through whoever is in the way',
    text: 'A thimble with a slot filed in it. The note is just above what you can hear. Your teeth can hear it.',
    worn: 'on a string',
    price: 52,
    tint: 0xbfc4c8,
    needs: 'toll',
  },
  sinker: {
    name: 'Eel Sinker',
    effect: 'The further you plunge the harder you land, and the floor passes it on. Currents and gusts give up on you',
    text: 'Four ounces of lead shaped like a tear. Whoever cast it had a dry sense of humour and wet feet.',
    worn: 'on the belt behind',
    price: 60,
    tint: 0x6d7278,
  },
  cushion: {
    name: 'Tomato Pincushion',
    effect: 'Pins cut whatever they pass on the way home, and come home by themselves once you are out',
    text: 'Stuffed with emery, which keeps a point keen. It has a smaller tomato on a string, for no reason anyone remembers.',
    worn: 'at the wrist',
    price: 72,
    tint: 0xb2392f,
    needs: 'tacking',
  },
  seed: {
    name: 'Something Sprouting',
    effect: 'While you are wet, a stitch grows back every eight seconds',
    text: 'It was in the lining when you got it, and it was dry. It has two leaves now and prefers your left side.',
    worn: 'behind the ear',
    price: 95,
    tint: 0x7f9a4a,
  },
};

/* ---------- what is worn, and what that comes to ---------- */

/** Crook damage by how often it has been tempered. */
export const TEMPER = [5, 6, 7.5, 9, 11, 13];
export const START = { hp: 5, thread: 9, pins: 1, room: 3 };
/** One wakes coming undone, with this much, until Mother Oakum has sewn on the rest (`sewUp` in items.ts). Games from before that are whole. */
export const TORN = 3;
/** How many are still to be sewn on. */
const undone = (save: Game['save']) => (save.flags.torn ? Math.max(0, START.hp - TORN - (save.flags['oakum.sewn'] ?? 0)) : 0);
export const torn = (save: Game['save']) => undone(save) > 0;

/** The upgrades of this save, made on first asking. */
export function kitOf(game: Game): Kit {
  const { save } = game;
  save.kit ??= { patches: 0, spools: 0, tempers: 0, pockets: 0, pins: 0, worn: Object.keys(save.notions).slice(0, START.room), crooks: ['plain'], crook: 'plain', pages: [] };
  return save.kit;
}
/** How many notions can be worn at once. The Sampler doesn't count. */
export const room = (game: Game) => (game.player.lent ? 99 : START.room + kitOf(game).pockets);

const uses: Record<string, string> = {
  running: 'dashing',
  tacking: 'throwing pins',
  bell: 'gliding',
  toll: 'ringing your bell',
  wick: 'a flame on the Crook',
  bias: 'turning in mid-air',
};

/** Name and use of the missing stitch, or null. `half` asks after just the part that waits. */
export function lacks(game: Game, id: string, half = false): string | null {
  const want = half ? notions[id]?.half?.needs : notions[id]?.needs;
  if (!want || game.player.lent || game.player.stitches.has(want)) return null;
  const name = (stitches[want]?.name ?? want).replace(/^The /, 'the ');
  return uses[want] ? `${name} (${uses[want]})` : name;
}

/** Bring the hero into line with the save: what is worn, and how much health, thread and how many pins that makes. Safe at any time. */
export function fitNotions(game: Game) {
  const p = game.player,
    kit = kitOf(game),
    own = game.save.notions;
  kit.worn = kit.worn.filter((id, i, all) => notions[id] && own[id] > 0 && all.indexOf(id) === i && !lacks(game, id));
  if (!p.lent) kit.worn.length = Math.min(kit.worn.length, room(game));
  p.notions.clear();
  for (const id of kit.worn) p.notions.set(id, 1);
  const n = (id: string) => p.notions.get(id) ?? 0;
  const pins = p.has('tacking') ? Math.max(p.lent ? 3 : 0, START.pins + kit.pins) + n('bodkin') : 0,
    out = p.pinsMax - p.pins;
  p.pins = Math.max(0, pins - Math.max(0, out));
  p.pinsMax = pins;
  p.threadMax = START.thread + kit.spools + 2 * n('bobbin');
  p.thread = Math.min(p.thread, p.threadMax);
  p.hpMax = START.hp - undone(game.save) + Math.floor(kit.patches / 3);
  p.hp = Math.min(p.hp, p.hpMax);
  p.crook = kit.crook;
}

/** Is anything after the hero? Nobody changes their buttons in the middle of that. */
const hunted = (game: Game) => game.things.near(game.player.pos, 16, 'creature').some((e) => e.target === game.player && (e.menace ?? 0) > 0.25);

/** Put a notion on or take it off. 'full': no pocket left for it. 'fight': not now. 'early': it wants a stitch first (`lacks`). */
export function wear(game: Game, id: string, on: boolean): 'ok' | 'full' | 'fight' | 'early' {
  game = root(game);
  const kit = kitOf(game),
    had = kit.worn.includes(id);
  if (!notions[id] || !(game.save.notions[id] > 0) || had === on) return 'ok';
  if (on && lacks(game, id)) return 'early';
  if (hunted(game)) return 'fight';
  if (on && kit.worn.length >= room(game)) return 'full';
  kit.worn = on ? [...kit.worn, id] : kit.worn.filter((w) => w !== id);
  fitNotions(game);
  (game as Loom).persist();
  game.sound.play('ui-ok');
  game.bus.emit('notion', { id, count: on ? 1 : 0 });
  return 'ok';
}

/** A stitch has been learnt: whatever was only waiting for it goes on, as far as there are pockets. */
export function wakeNotions(game: Game, stitch: string) {
  game = root(game);
  const kit = kitOf(game),
    waiting = Object.keys(notions).filter((id) => notions[id].needs === stitch && game.save.notions[id] > 0 && !kit.worn.includes(id) && !lacks(game, id)),
    woken = waiting.slice(0, Math.max(0, room(game) - kit.worn.length));
  if (!woken.length) return;
  kit.worn.push(...woken);
  fitNotions(game);
  for (const id of woken) game.bus.emit('notion', { id, count: 1 });
}

/** Add a notion, or take some away with a negative count. It goes straight on if there is a pocket for it. */
export function giveNotion(game: Game, id: string, n = 1, quiet = false) {
  game = root(game);
  const it = notions[id],
    p = game.player,
    own = game.save.notions,
    kit = kitOf(game);
  if (!it || !n) return;
  const count = Math.max(0, (own[id] ?? 0) + n);
  if (count) own[id] = count;
  else delete own[id];
  const early = lacks(game, id),
    worn = count > 0 && !early && (kit.worn.includes(id) || kit.worn.length < room(game));
  if (worn && !kit.worn.includes(id)) kit.worn.push(id);
  fitNotions(game);
  (game as Loom).persist();
  game.bus.emit('notion', { id, count: worn ? 1 : 0 });
  if (n < 0 || quiet) return;
  const at = p.pos.clone().setY(p.pos.y + 1);
  game.sound.play('get.notion', at);
  game.fx.burst('notion', at, { count: 18, color: it.tint });
  game.hitstop(0.12);
  const how = early ? `Requires ${early}. It is in the sewing basket until then.` : worn ? `Worn ${it.worn}.` : 'Every pocket is taken. Swap something for it in the sewing basket.';
  if (game.ui.got) return game.ui.got({ kind: 'notion', name: it.name, line: it.effect, how });
  game.ui.title(it.name, it.effect);
  game.ui.toast(worn ? it.text : how, 'good');
}
