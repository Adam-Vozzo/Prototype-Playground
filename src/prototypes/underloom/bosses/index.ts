/**
 * Every boss, each in a file that is fetched when its room is made. In a room's `live`:
 *
 *   boss(r, 'snarl', { item: 'running' });
 */
import type { Room } from '../world/types';
import type { Loom } from '../game/game';
import { root } from '../game/bus';
import { Fight, middle, type BossPlan, type Ring, type Voice } from './fight';
import type { Entity } from '../game/types';
import { pageAfter, pageOf } from './cards';

const later = {
  straw: () => import('./straw'),
  snarl: () => import('./snarl'),
  carder: () => import('./carder'),
  dowager: () => import('./dowager'),
  provost: () => import('./provost'),
  murrey: () => import('./murrey'),
  treadler: () => import('./treadler'),
  reader: () => import('./reader'),
  snell: () => import('./snell'),
  tinea: () => import('./tinea'),
  kite: () => import('./kite'),
  pike: () => import('./pike'),
} satisfies Record<string, () => Promise<{ default: BossPlan }>>;
export type BossId = keyof typeof later;
export const bosses = Object.keys(later) as BossId[];

export interface BossOptions {
  /** A planned item it leaves behind: at the mark called after the item, or 'stitch', or the boss's own. Don't also call `r.item` for it. */
  item?: string;
  /** For one that talks: `voice: (body) => hand(r, 'murrey', body)`, from story/index.ts. Then the scenes, the last word and the flag are the story's. */
  voice?: (body: () => Entity | null) => Voice;
}
const fights = new WeakMap<object, Fight>();
/** The fight that was set up last, for scripts and the bench. */
export const fightOf = (g: Loom) => fights.get(root(g)) ?? null;
/** A second bout there to be asked for: for scripts, and for a conversation that would rather ask in its own words. */
export interface Offer {
  asks: string;
  begin(): Promise<Fight>;
}
const offers = new WeakMap<object, Offer>();
export const offerOf = (g: Loom) => offers.get(root(g)) ?? null;

export async function boss(r: Room | Ring, id: BossId, opts: BossOptions = {}): Promise<Fight | null> {
  const ring: Ring = r,
    { default: plan } = await later[id](),
    lay = (item: string, kind = '') => {
      const spot = [item, kind, 'stitch'].find((s) => s && ring.has(s));
      ring.item?.(item, (spot ? ring.mark(spot) : middle(ring, id)).at);
    },
    lies = (item: string) => ring.game.things.all.some((e) => e.planned === item && !e.gone),
    // And whatever else in this room was only waiting for it: that lies there at once too, and not only when somebody comes back.
    prize = () => {
      if (opts.item && !lies(opts.item)) lay(opts.item);
      for (const it of ring.plan?.items ?? []) if (it.id !== opts.item && it.needs === plan.flag && !lies(it.id)) lay(it.id, it.kind);
    };
  // Until 26 December she let anybody by who had the book in their pocket, without a word. They are owed the choice.
  const owed = id === 'dowager' && ring.flag(plan.flag + '-settled') && !ring.get('shown.' + id);
  if (ring.flag(plan.flag) && !owed) {
    if (opts.item) lay(opts.item);
    await stay(ring, plan, opts);
    return null;
  }
  const f = await begin(ring, plan, false);
  f.voice = opts.voice?.(() => f.body.core) ?? null;
  f.over = () => {
    // A Hand can start a conversation here. Keep its Talk prompt and put the battle back under the Lens.
    f.body.core.scan = () => pageOf(f);
    remember(ring, plan);
    prize();
  };
  // Where it begins, for the Thread of Fate; and nothing from the first word until it is over.
  ring.todo?.(() => (f.stage === 'asleep' ? [{ id, at: middle(ring, id).at, wide: 0.8 }] : f.stage === 'over' ? [] : null));
  return f;
}
async function begin(ring: Ring, plan: BossPlan, again: boolean) {
  const f = new Fight(plan, ring, again);
  f.floor = middle(ring, plan.id).at.y;
  await f.make();
  // A head, wing or wheel can fill the whole view. All the parts share a single reading.
  const scan = () => pageOf(f);
  for (const { e } of f.parts) e.scan = scan;
  f.body.core.scan = scan;
  fights.set(root(ring.game), f);
  return f;
}
/** Some of them leave nothing to aim at. Keep the result even for somebody who never raised the Lens. */
function remember(ring: Ring, plan: BossPlan) {
  const card = pageAfter(plan, ring.flag(plan.flag + '-settled'));
  const { id, ...entry } = card;
  ring.game.save.log[id] = entry;
  return card;
}
/** Long over: what is left of it, and if there is somebody left, they may ask for another. */
async function stay(ring: Ring, plan: BossPlan, opts: BossOptions) {
  const { game } = ring,
    left = await plan.after(ring, ring.flag(plan.flag + '-settled'));
  if (left && opts.voice) opts.voice(() => left).settle();
  const card = remember(ring, plan);
  // The body may have joined the registry during this very step. Snarl and Carder leave only scenery.
  if (!left) {
    for (const e of [...game.things.all, ...game.things.waiting])
      if (e.name?.startsWith(plan.id + '-') && !e.scan && !e.gone && ring.box.containsPoint(e.pos)) e.scan = () => card;
    return;
  }
  left.scan = () => card;
  const bout = plan.again;
  if (!bout || !ring.is(bout.needs)) return;
  let asking = false;
  const begun = async () => {
      offers.delete(root(game));
      left.gone = true;
      const f = await begin(ring, plan, true);
      f.closed = () => {
        f.close();
        void stay(ring, plan, opts);
      };
      return f;
    },
    ask = async () => {
      if (asking || left.gone) return;
      asking = true;
      let yes = false;
      await game.ui.talk(left, [
        {
          who: plan.name,
          text: bout.asks,
          choices: [
            { label: bout.yes ?? 'I would, yes', then: () => void (yes = true) },
            { label: bout.no ?? 'Not today, thank you', then: () => {} },
          ],
        },
      ]);
      asking = false;
      if (yes && !left.gone && !game.signal.aborted) await begun();
    };
  ring.off(() => {
    if (offers.get(root(game)) === offer) offers.delete(root(game));
  });
  const offer: Offer = { asks: bout.asks, begin: begun };
  offers.set(root(game), offer);
  // One who talks asks in their own words (story/bouts.ts), and takes up the offer. Anybody else is asked by walking up to them.
  if (!opts.voice) {
    left.tags.add('interact');
    left.interact = { label: `Talk to ${plan.name}`, radius: left.radius + 2, ready: () => !game.ui.busy && !asking, use: () => void ask() };
  }
}
/** For the judge. */
export const planOf = async (id: BossId): Promise<BossPlan> => (await later[id]()).default;
