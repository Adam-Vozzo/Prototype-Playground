import { startStory } from '../story';
import type { Game } from '../game/types';
import type { Creature } from '../fauna/creature';
import type { Self } from '../fauna/names';
import type { Loom } from '../game/game';
import { giveNotion, notions } from './notions';
import { spawn } from '../fauna/fauna';
import { payLint } from './purse';

export interface Commission {
  id: string;
  title: string;
  who: string;
  /** What the slip on the board says. */
  ask: string;
  need: number;
  unit: string;
  lint: number;
  notion: string;
  reward: string;
  /** Said to the hero when the condition is met. */
  met: string;
  /** save.flags key set when it is paid: something in Selvage changes for good. */
  mends: string;
}
export type CommissionState = 'none' | 'open' | 'done' | 'paid';

/** Odd jobs from Selvage's board. */
export const commissions: Commission[] = [
  {
    id: 'live-nib',
    title: 'A live Nib, unharmed',
    who: 'Mother Oakum',
    ask: 'Carry one up from the Sampler with all its feet on. It is for company, not for soup. I have been asked twice about the soup.',
    need: 1,
    unit: 'Nib',
    lint: 25,
    notion: 'felt',
    met: "Oakum has her Nib. She'll want to settle up.",
    mends: 'mend.nib',
  },
  {
    id: 'three-readings',
    title: 'Three readings',
    who: 'Quillon Tace',
    ask: 'Look at three things through the Lens until they have finished being looked at. Any three. I will know if two of them are the same.',
    need: 3,
    unit: 'readings',
    lint: 20,
    notion: 'button-eye',
    met: 'Three readings taken. Quillon is waiting.',
    mends: 'mend.lenses',
  },
  {
    id: 'five-bells',
    title: 'Ring the five bells',
    who: 'Sexton Hob',
    ask: "Five hang along the mooring rail and five more, numbered, about the Sampler, wherever somebody thought nobody would go. Strike every bell of one set, once each, and don't apologise.",
    need: 5,
    unit: 'bells',
    lint: 30,
    notion: 'thimble',
    met: 'All five have answered. Tell Hob.',
    mends: 'mend.bells',
  },
  {
    id: 'sleep-beat',
    title: 'Sleep one night in the Sampler',
    who: "The Ha'penny Three",
    ask: 'We, one merchant, wish to know whether it can be done. We have a bet on it, with ourself. Bring your own supper.',
    need: 1,
    unit: 'night',
    lint: 35,
    notion: 'bobbin',
    met: 'You slept in the Sampler and got up again. The Three owe you.',
    mends: 'mend.flag',
  },
].map((c) => ({ ...c, reward: `${c.lint} lint and ${/s$/.test(notions[c.notion].name) ? '' : 'a '}${notions[c.notion].name}` }));
const byId = new Map(commissions.map((c) => [c.id, c]));
export const commission = (id: string) => byId.get(id)!;

export const commissionState = (game: Game, id: string): CommissionState => game.save.commissions[id] ?? 'none';
const count = (game: Game, id: string) => game.save.flags['job.' + id] ?? 0;
/** "2 of 5 bells" */
export function progress(game: Game, id: string) {
  const c = commission(id);
  return `${Math.min(c.need, count(game, id))} of ${c.need} ${c.unit}`;
}
function set(game: Game, id: string, state: 'open' | 'done' | 'paid') {
  game.save.commissions[id] = state;
  (game as Loom).persist();
  game.bus.emit('commission', { id, state });
}
export function takeCommission(game: Game, id: string) {
  if (!byId.has(id) || commissionState(game, id) !== 'none') return;
  set(game, id, 'open');
  game.ui.toast('Taken: ' + commission(id).title, 'good');
  if (id === 'five-bells') countBells(game);
}
/** Lint, a notion, and something in Selvage put right. False if there is nothing to collect. */
export function payCommission(game: Game, id: string): boolean {
  if (!byId.has(id) || commissionState(game, id) !== 'done') return false;
  const c = commission(id);
  game.save.flags[c.mends] = 1;
  payLint(game, c.lint);
  giveNotion(game, c.notion);
  set(game, id, 'paid');
  return true;
}
/** One step nearer. Only counts while the job is open. */
function advance(game: Game, id: string, n = count(game, id) + 1) {
  if (commissionState(game, id) !== 'open' || n <= count(game, id)) return;
  const c = commission(id);
  game.save.flags['job.' + id] = n;
  if (n >= c.need) {
    set(game, id, 'done');
    game.sound.play('bell-mid', game.player.pos);
    game.ui.toast(c.met, 'good');
  } else {
    (game as Loom).persist();
    game.ui.toast(progress(game, id));
  }
}
/** Two sets of five hang in the world, and either will do. Bells rung before anyone asked still count. */
function countBells(game: Game) {
  const rung = (set: string) => [1, 2, 3, 4, 5].filter((i) => game.save.flags[`${set}-${i}`]).length;
  advance(game, 'five-bells', Math.max(rung('mooring'), rung('knot')));
}

const inHand = (game: Game) => {
  const e = game.player.carrying as Creature | null;
  return e && !e.gone && e.kind === 'nib' && (e.hp ?? 1) > 0 ? e : null;
};
/**
 * Talking to Oakum with a living Nib in hand: it is set down beside her and the job is done. She pays in the same
 * breath, so nothing is announced. Not one of Selvage's own: they have homes.
 */
export function deliverNib(game: Game): boolean {
  const nib = inHand(game);
  if (!nib || nib.resident || !/none|open/.test(commissionState(game, 'live-nib'))) return false;
  nib.carriedBy = null;
  nib.vel.set(0, 1, 0);
  game.player.carrying = null;
  game.save.flags['job.live-nib'] = 1;
  set(game, 'live-nib', 'done');
  game.sound.play('bell-mid', game.player.pos);
  return true;
}

/** Listens for the things the jobs ask for. Returns the per-step part. */
export function startCommissions(game: Game): () => void {
  startStory(game);
  // A Nib in the arms when an area is thrown away, at a gate or by leaving the game, has to be made again.
  let neighbour = '';
  game.bus.on('scan', ({ card }) => {
    if (commissionState(game, 'three-readings') !== 'open' || game.save.flags['reading:' + card.id]) return;
    game.save.flags['reading:' + card.id] = 1;
    advance(game, 'three-readings');
  });
  game.bus.on('bell', ({ source }) => {
    const id = source?.name;
    if (!id || !/^(knot|mooring)-[1-5]$/.test(id) || game.save.flags[id]) return;
    game.save.flags[id] = 1;
    countBells(game);
  });
  game.bus.on('sleep', ({ ok }) => {
    if (ok && game.area.id === 'sampler') advance(game, 'sleep-beat');
  });
  game.bus.on('area', () => {
    const self = game.save.arms as Self | null | undefined;
    if (self) void bring(game, self);
    else if (neighbour) game.ui.toast(`${neighbour} got down at the gate and went home.`);
    neighbour = '';
  });
  return () => {
    const nib = inHand(game);
    game.save.arms = nib && !nib.resident ? nib.self : null;
    neighbour = nib?.resident ? nib.name! : '';
  };
}
async function bring(game: Game, self: Self) {
  const p = game.player,
    nib = await spawn(game, 'nib', p.pos.clone(), { mood: 'tame', self });
  nib.carriedBy = p;
  p.carrying = nib;
}
