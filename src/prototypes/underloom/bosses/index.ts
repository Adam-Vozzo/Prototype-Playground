/**
 * Every boss, each in a file that is fetched when its room is made. In a room's `live`:
 *
 *   boss(r, 'snarl', { item: 'running' });
 */
import type { Room } from '../world/types';
import type { Loom } from '../game/game';
import { root } from '../game/bus';
import { flagTerm } from '../world/need';
import { Fight, type BossPlan, type Ring, type Voice } from './fight';
import type { Entity } from '../game/types';

const later = {
  straw: () => import('./straw'),
} satisfies Record<string, () => Promise<{ default: BossPlan }>>;
export type BossId = keyof typeof later;
export const bosses = Object.keys(later) as BossId[];

export interface BossOptions {
  /** A planned item it leaves behind, at the mark 'stitch' (or the boss's own mark). Don't also call `r.item` for it. */
  item?: string;
  /** For one that talks: `voice: (body) => hand(r, 'murrey', body)`, from story/index.ts. Then the scenes, the last word and the flag are the story's. */
  voice?: (body: () => Entity | null) => Voice;
}
const fights = new WeakMap<object, Fight>();
/** The fight that was set up last, for scripts and the bench. */
export const fightOf = (g: Loom) => fights.get(root(g)) ?? null;

export async function boss(r: Room | Ring, id: BossId, opts: BossOptions = {}): Promise<Fight | null> {
  const ring: Ring = r,
    { default: plan } = await later[id](),
    { events } = ring.game.save,
    prize = () => void (opts.item && ring.item?.(opts.item, ring.mark(ring.has('stitch') ? 'stitch' : id).at));
  if (events[flagTerm(plan.flag)]) {
    prize();
    const left = await plan.after(ring, !!events[flagTerm(plan.flag + '-settled')]);
    if (left && opts.voice) opts.voice(() => left).settle();
    return null;
  }
  const f = new Fight(plan, ring);
  f.over = prize;
  f.floor = ring.mark(id).at.y;
  await f.make();
  f.voice = opts.voice?.(() => f.body.core) ?? null;
  fights.set(root(ring.game), f);
  return f;
}
/** For the judge. */
export const planOf = async (id: BossId): Promise<BossPlan> => (await later[id]()).default;
