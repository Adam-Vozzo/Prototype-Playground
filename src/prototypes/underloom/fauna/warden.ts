/**
 * Keeps an area alive. Area builders call `ecosystem` once with where the dens, haunts and lint are and how many of each
 * animal should be about; from then on births follow meals, the lost are replaced from dens nobody is watching, and lint
 * grows back where it grew.
 */
import * as T from 'three';
import type { Entity, Game, Species, V3 } from '../game/types';
import { thing } from '../game/registry';
import { prop } from '../sim/props';
import { breeds } from './breeds';
import { bear, body, made, type SpawnOptions } from './fauna';
import { societyOf } from './society';
import { stage, type Cast, type Role } from './staging';

export interface EcosystemOptions {
  /** How many of each to keep alive. */
  counts: Partial<Record<Species, number>>;
  /** Home range: they don't leave it of their own will. Default: the whole area. */
  bounds?: T.Box3;
  /** Floor points where they sleep, hide and raise young. Each becomes a small 'shelter' zone, for them and for you. */
  dens?: Partial<Record<Species, V3[]>>;
  /** Hook points for Snips, on ceilings and under lips. */
  perches?: V3[];
  /** Where tufts of lint grow. */
  lint?: V3[];
  /** The Heddle's round, in order. */
  walk?: V3[];
  /** Floor points animals like to visit. */
  haunts?: V3[];
  /** A first visit: who of them is where, doing what (fauna/staging.ts). They are of the number, and there even if the number says nobody is. */
  staged?: Cast[];
  /** One of them has done its part, and is an animal like any other. */
  played?(cast: Cast): void;
  /** A room of the world: what is lost stays lost until the numbers have moved on (world/life.ts). */
  still?: boolean;
  /** How many there are, for whoever counts them otherwise than by the whole area. */
  count?(species: Species): number;
  /** Told of everybody it brings in, then and later. */
  born?(c: Entity): void;
}
export interface Warden {
  count(species: Species): number;
  /** One more, by way of a den or a corner the hero can't see. null: there is no such place just now. `dark`: nobody is looking anywhere. */
  admit(species: Species, dark?: boolean): Promise<unknown> | null;
  /** The hero has gone: whoever they have seen at it is let off its part. The others go on waiting for them. */
  curtain(): void;
  dispose(): void;
}
export async function ecosystem(game: Game, opts: EcosystemOptions): Promise<Warden> {
  const society = societyOf(game),
    parts = (opts.staged ?? []).filter((s) => made(s.part.who)),
    playing = new Set<Role>();
  for (const { who } of parts.map((s) => s.part)) opts.counts[who] = Math.max(opts.counts[who] ?? 0, parts.filter((s) => s.part.who === who).length);
  const kinds = (Object.keys(opts.counts) as Species[]).filter((s) => opts.counts[s] && made(s));
  const wait = new Map<Species, number>();
  const making = new Set<Species>();
  let gone = false,
    look = 0,
    grow = 4,
    settled = false;
  const p = new T.Vector3();

  for (const list of Object.values(opts.dens ?? {}))
    for (const den of list ?? []) {
      if (game.solids.zone('shelter', p.copy(den).setY(den.y + 0.2))) continue;
      const box = new T.Box3(new T.Vector3(den.x - 0.8, den.y - 0.4, den.z - 0.8), new T.Vector3(den.x + 0.8, den.y + 1.6, den.z + 0.8));
      game.solids.zones.push({ kind: 'shelter', box, on: true, id: 'den' });
    }

  /** The den of a kind with the fewest calling it home. */
  const vacancy = (s: Species) => {
    const list = opts.dens?.[s];
    if (!list?.length) return null;
    const lodgers = list.map((d) => society.creatures.filter((c) => !c.dead && c.den && c.den.distanceToSquared(d) < 0.1).length);
    return list[lodgers.indexOf(Math.min(...lodgers))];
  };
  const ways = (s: Species, den: V3 | null): SpawnOptions => ({
    den: den ?? undefined,
    haunts: s === 'heddle' ? opts.walk : s === 'snips' || s === 'nib' ? undefined : opts.haunts,
    perches: opts.perches,
    home: opts.bounds,
  });
  /** Can the hero see this happen? Animals arrive when nobody is looking. */
  const watched = (at: V3) => {
    const you = game.player.pos,
      d = you.distanceTo(at);
    if (d > 45) return false;
    if (d < 5) return true;
    return game.solids.sight(p.copy(game.camera.position), new T.Vector3(at.x, at.y + 0.6, at.z));
  };
  const make = async (s: Species, at: V3, den: V3 | null, more: SpawnOptions = {}) => {
    making.add(s);
    const rig = await body(game, s, at, more);
    making.delete(s);
    if (gone || game.signal.aborted) return void rig.dispose();
    const c = bear(game, s, rig, at, { ...ways(s, den), ...more });
    opts.born?.(c);
    return c;
  };
  const anywhere = (s: Species): V3 | null =>
    society.navFor(opts.bounds ?? null)?.any({ radius: 0.6, height: s === 'heddle' ? 5.6 : 2.4, step: 0.4, up: 0, across: 0, drop: 0, climb: false, wade: 0 }, society.rand, opts.bounds ?? game.area.bounds) ?? null;
  const place = (s: Species, k: number): V3 | null => {
    const den = opts.dens?.[s];
    if (s === 'heddle' && opts.walk?.length) return opts.walk[k % opts.walk.length];
    if (s === 'snips' && opts.perches?.length) return p.copy(opts.perches[k % opts.perches.length]).setY(p.y - 0.8).clone();
    if (den?.length) return den[k % den.length];
    return anywhere(s);
  };

  // The first generation. Kinds with nowhere given wait for the map, which needs the finished area.
  const first = kinds.flatMap((s) => Array.from({ length: opts.counts[s]! }, (_, k) => ({ s, k })));
  await Promise.all(
    first.map(async ({ s, k }) => {
      const list = opts.dens?.[s],
        cast = parts.filter((p) => p.part.who === s)[k];
      if (cast) {
        const c = await make(s, new T.Vector3(cast.at.x, cast.at.y + 0.05, cast.at.z), list?.length ? list[k % list.length] : null);
        if (!c) return;
        const role = stage(c, cast, () => {
          playing.delete(role);
          opts.played?.(cast);
        });
        playing.add(role);
        return;
      }
      const at = place(s, k);
      if (!at) return;
      await make(s, new T.Vector3(at.x + (society.rand() - 0.5) * 0.6, at.y + 0.05, at.z + (society.rand() - 0.5) * 0.6), list?.length ? list[k % list.length] : null);
    }),
  );

  const lost = (s: Species) => {
    const t = (wait.get(s) ?? breeds[s].slow) - 1;
    wait.set(s, t);
    if (t > 0 || making.has(s)) return;
    const den = vacancy(s),
      at = den ?? place(s, (society.rand() * 99) | 0);
    if (!at || watched(at)) return;
    wait.set(s, breeds[s].slow);
    society.tally.births++;
    society.note(`A new ${s} came out of its den`);
    void make(s, at.clone().setY(at.y + 0.05), den);
  };
  const count = opts.count ?? ((s: Species) => society.alive(s));

  const node = new T.Object3D();
  const e: Entity = {
    ...thing('warden', node, []),
    update(dt) {
      if ((look -= dt) > 0) return;
      look = 1;
      if (!game.solids.geometry) return;
      if (!settled) {
        settled = true;
        if (opts.still) return;
        for (const s of kinds) if (!count(s) && !making.has(s)) for (let k = 0; k < opts.counts[s]!; k++) {
          const at = place(s, k);
          if (at) void make(s, at, null);
        }
      }
      if (game.cycle.phase === 'beat') return;
      for (const s of kinds) {
        const want = opts.counts[s]!,
          n = count(s);
        if (n < want && !opts.still) lost(s);
        else wait.set(s, breeds[s].slow);
      }
      // Well-fed Nibs at home become more Nibs, up to a point.
      const want = opts.counts.nib ?? 0;
      if (want && count('nib') >= 2 && count('nib') < want + breeds.nib.spare) {
        for (const c of society.creatures)
          if (c.species === 'nib' && c.asleep && c.meals >= 3 && c.tucked && c.den && !making.has('nib')) {
            c.meals = 0;
            if (watched(c.den)) break;
            society.tally.births++;
            society.note(`${c.name} had a small one`);
            void make('nib', c.den.clone(), c.den);
            break;
          }
      }
      // Lint drifts back to where it lay.
      if (opts.lint?.length && (grow -= 1) <= 0) {
        grow = 5;
        const at = opts.lint[(society.rand() * opts.lint.length) | 0];
        if (!game.things.near(at, 0.9).some((o) => o.kind === 'lint')) prop(game, 'lint', at);
      }
    },
  };
  for (const at of opts.lint ?? []) prop(game, 'lint', at);
  game.things.add(e);
  return {
    count,
    admit(s, dark = false) {
      if (gone || !made(s)) return null;
      const den = vacancy(s);
      // Its own kind of place first, then wherever there is a corner.
      for (let i = 0; i < 6; i++) {
        const at = !i && den ? den : i < 3 ? place(s, (society.rand() * 99) | 0) : anywhere(s);
        if (at && (dark || !watched(at))) return make(s, at.clone().setY(at.y + 0.05), at === den ? den : null);
      }
      return null;
    },
    curtain() {
      for (const role of [...playing]) if (role.risen) role.end();
    },
    dispose() {
      gone = true;
      e.gone = true;
    },
  };
}
