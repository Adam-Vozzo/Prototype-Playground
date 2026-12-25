import { startStory } from '../story';
import type { Events, Game } from '../game/types';
import type { Creature } from '../fauna/creature';
import type { Self } from '../fauna/names';
import type { Loom } from '../game/game';
import { now } from '../story/now';
import { errands, type Case, type Errand } from './errands';
import { giveNotion, notions } from './notions';
import { spawn } from '../fauna/fauna';
import { payLint } from './purse';

export type CommissionState = 'none' | 'open' | 'done' | 'paid';
export interface Commission extends Errand {
  /** What it pays, in a sentence. */
  reward: string;
}
const a = (name: string) => (/s$/.test(name) ? name : `a ${name}`);
const pay = (e: Errand, owned = false) => [e.lint + (owned ? made(e) : 0) ? `${e.lint + (owned ? made(e) : 0)} lint` : '', e.notion && !owned ? a(notions[e.notion].name) : ''].filter(Boolean).join(' and ') || 'nothing, and says so';
/** What a notion comes to in lint, for somebody who has one. */
const made = (e: Errand) => (e.notion ? Math.round(notions[e.notion].price / 2) : 0);

/** Odd jobs from Selvage's board. */
export const commissions: Commission[] = errands.map((e) => ({ ...e, reward: pay(e) }));
const byId = new Map(commissions.map((c) => [c.id, c]));
export const commission = (id: string) => byId.get(id)!;
/** The same, once they own the thing. */
export const rewardOf = (game: Game, id: string) => pay(commission(id), !!commission(id).notion && !!game.save.notions[commission(id).notion!]);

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
}
/** What is pinned up now: whatever is owed you, what you've taken on, and at most four that nobody has. The newest go over the others. */
export const SLIPS = 4;
export function waiting(game: Game): Commission[] {
  const n = now(game),
    f = game.save.flags,
    up = commissions.filter((c) => n.job(c.id) === 'none' && (!c.when || c.when(n))),
    fresh = up.filter((c) => !f['slip.' + c.id]);
  if (fresh.length) {
    const batch = (f['slips'] = (f['slips'] ?? 0) + 1);
    for (const c of fresh) f['slip.' + c.id] = batch;
  }
  return up.sort((x, y) => f['slip.' + y.id] - f['slip.' + x.id]).slice(0, SLIPS);
}
export const onBoard = (game: Game): Commission[] => [...commissions.filter((c) => commissionState(game, c.id) === 'done'), ...commissions.filter((c) => commissionState(game, c.id) === 'open'), ...waiting(game)];
/** Lint, a notion, and something in Selvage put right. False if there is nothing to collect. */
export function payCommission(game: Game, id: string): boolean {
  if (!byId.has(id) || commissionState(game, id) !== 'done') return false;
  const c = commission(id);
  game.save.flags[c.mends] = 1;
  const owned = !!c.notion && !!game.save.notions[c.notion];
  payLint(game, c.lint + (owned ? made(c) : 0));
  if (c.notion && !owned) giveNotion(game, c.notion);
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
export function startCommissions(game: Game): (dt: number) => void {
  startStory(game);
  // A Nib in the arms when an area is thrown away, at a gate or by leaving the game, has to be made again.
  let neighbour = '';
  const cases = new Map<string, Case>();
  const caseOf = (e: Errand): Case => {
    let c = cases.get(e.id);
    if (!c)
      cases.set(e.id, (c = {
        game,
        get room() {
          return game.area.room ?? game.area.id;
        },
        advance: (n) => advance(game, e.id, n),
        get: (k) => game.save.flags[`job.${e.id}.${k}`] ?? 0,
        set: (k, v) => void (game.save.flags[`job.${e.id}.${k}`] = v),
        tell: (text, tone) => game.ui.toast(text, tone),
      }));
    return c;
  };
  const isOpen = (e: Errand) => commissionState(game, e.id) === 'open';
  for (const name of new Set(errands.flatMap((e) => Object.keys(e.on ?? {}) as (keyof Events)[])))
    game.bus.on(name, (e) => {
      for (const job of errands) if (job.on?.[name] && isOpen(job)) (job.on[name] as (e: unknown, c: Case) => void)(e, caseOf(job));
    });
  game.bus.on('area', () => {
    const self = game.save.arms as Self | null | undefined;
    if (self) void bring(game, self);
    else if (neighbour) game.ui.toast(`${neighbour} got down at the gate and went home.`);
    neighbour = '';
  });
  return (dt) => {
    for (const e of errands) if (e.step && isOpen(e)) e.step(dt, caseOf(e));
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
