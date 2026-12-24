import type { Game } from '../game/types';
import type { Loom } from '../game/game';

export interface Notion {
  name: string;
  /** What one of them does, for shop rows and cards. Player code reads the counts and applies it. */
  effect: string;
  /** A plain fact, then an odd one. */
  text: string;
  /** Where the hero wears it. */
  worn: string;
  price: number;
  tint: number;
}

/** Small sewing goods. They stack, and every one is worn. */
export const notions: Record<string, Notion> = {
  thimble: {
    name: 'Bent Thimble',
    effect: 'Plunges bounce higher and hit for 2 more',
    text: 'Pressed steel, dented on one side by a thumb much stronger than yours. It rings a little before you land.',
    worn: 'on the clapper',
    price: 30,
    tint: 0xb9b4a2,
  },
  button: {
    name: 'Moth Button',
    effect: 'You fall slower under the bell',
    text: 'Horn, four holes, the size of a saucer. Held flat in still air, it leans toward the nearest lamp.',
    worn: 'on the chest',
    price: 28,
    tint: 0x8a6a48,
  },
  eyelet: {
    name: "Widow's Eyelet",
    effect: 'Your pins carry a charge',
    text: 'A brass ring from the corner of a sail. Hair stands up around it, including hair that is no longer attached to anyone.',
    worn: 'on the shoulder',
    price: 45,
    tint: 0xc0954e,
  },
  bodkin: {
    name: 'Spare Bodkin',
    effect: 'One more pin',
    text: 'Blunt, for threading cord through a hem. Somebody has sharpened the wrong end.',
    worn: 'through the hat',
    price: 40,
    tint: 0xd8d2bc,
  },
  bobbin: {
    name: 'Fat Bobbin',
    effect: 'Holds 2 more thread',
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
  },
  chalk: {
    name: "Tailor's Chalk",
    effect: 'One more jump in the air',
    text: 'A flat triangle for marking where to cut. Step on a line you have drawn and it holds, once.',
    worn: 'on a string',
    price: 60,
    tint: 0xe9e6da,
  },
  pinch: {
    name: 'Pinch of Snuff',
    effect: 'Every third strike sparks',
    text: 'A red tin with a lid that sticks. It is mostly iron filings, and it makes the Crook sneeze.',
    worn: 'at the collar',
    price: 48,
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
};
export const PINS = 3,
  THREAD = 9;

/** Bodkins and bobbins change what the hero can hold. Safe to call at any time. */
export function fitNotions(game: Game) {
  const p = game.player,
    n = (id: string) => p.notions.get(id) ?? 0;
  const pins = PINS + n('bodkin'),
    thread = THREAD + 2 * n('bobbin');
  p.pins = Math.max(0, Math.min(pins, p.pins + Math.max(0, pins - p.pinsMax)));
  p.pinsMax = pins;
  p.threadMax = thread;
  p.thread = Math.min(p.thread, thread);
}

/** Add a notion (or take some away with a negative count), save, and tell everyone. */
export function giveNotion(game: Game, id: string, n = 1, quiet = false) {
  const it = notions[id],
    p = game.player;
  if (!it || !n) return;
  const count = Math.max(0, (p.notions.get(id) ?? 0) + n);
  if (count) p.notions.set(id, count);
  else p.notions.delete(id);
  game.save.notions = Object.fromEntries(p.notions);
  fitNotions(game);
  (game as Loom).persist();
  game.bus.emit('notion', { id, count });
  if (n < 0 || quiet) return;
  const at = p.pos.clone().setY(p.pos.y + 1);
  game.sound.play('pickup-notion', at);
  game.fx.burst('notion', at, { count: 18, color: it.tint });
  game.hitstop(0.12);
  game.ui.title(it.name + (count > 1 ? ` (${count})` : ''), it.effect);
  game.ui.toast(it.text, 'good');
}
