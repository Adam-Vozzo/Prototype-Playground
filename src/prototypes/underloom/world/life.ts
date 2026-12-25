/**
 * How many of each animal live in every room, and what becomes of them while nobody is there. The plan says how many a room was meant
 * to have; the save keeps the difference. Every Beat, and every sleep, the numbers take one step: hunters eat, the hungry leave by a
 * door, what is missing is born again or walks in from next door. So a room emptied by the hero empties the next ones a little, and is
 * itself again some Beats later.
 *
 * The first half is plain sums, which tools/underloom/checks/life.js runs in Node for hundreds of Beats: import nothing there but types,
 * the food web and need.ts. The second half, `Life`, keeps the rooms that stand in step with the sums, where nobody is looking.
 */
import type { Entity, Species } from '../game/types';
import type { Warden } from '../fauna/warden';
import type { Creature } from '../fauna/creature';
import type { Atlas } from './atlas';
import type { Site } from './room';
import type { World } from './stream';
import type { DoorPlan } from './types';
import { web, type Kind } from '../fauna/web.ts';

export type Heads = Record<string, number>;

/* ---------- the sums ---------- */

interface Way {
  /** The chance that a missing one has been made up for by the next Beat, while others of its kind are there. */
  back: number;
  /** How many rooms from home it will go. 0: it never leaves the kind of place it lives in. */
  far: number;
}
const small = (back: number, far = 1): Way => ({ back, far }),
  big = (back: number, far = 3): Way => ({ back, far }),
  /** Those that belong to a wall, a ceiling, a pipe or the open sky. */
  stays = (back: number): Way => ({ back, far: 0 });
const ways: Record<Species, Way> = {
  nib: small(0.5, 2),
  snips: small(0.35, 2),
  quill: small(0.35),
  teasel: small(0.3),
  fleece: small(0.2),
  mordant: small(0.3),
  grub: small(0.35),
  tatter: small(0.3, 2),
  moth: small(0.45, 2),
  bristletail: small(0.35),
  rubbing: small(0.25),
  chorister: small(0.35),
  verger: small(0.25),
  shuttlejaw: big(0.2),
  ermine: big(0.2),
  shears: big(0.18),
  linkman: big(0.2),
  spinner: big(0.18, 1),
  deckle: big(0.2, 1),
  beadle: big(0.2, 1),
  eel: stays(0.25),
  glim: stays(0.5),
  pike: stays(0.1),
  filament: stays(0.5),
  kite: stays(0.15),
  kermes: stays(0.45),
  scald: stays(0.4),
  tangle: stays(0.2),
  heddle: stays(0.18),
  punch: stays(0.3),
};
const way = (s: string): Way => ways[s as Species] ?? { back: 0.2, far: 0 };
const eats = (s: string): Partial<Record<Kind, number>> => web[s as Species]?.eats ?? {};
/** Most of any one kind, and most animals altogether, that a room will fill up to on its own. */
const CROWD = 8;

export interface Ground {
  atlas: Atlas;
  /** Has this door been opened for good? Only asked of latches and seals. */
  open(door: DoorPlan): boolean;
  /** Has the hero been there? A room nobody has seen is kept much as it was meant to be, for the first look at it. */
  seen(room: string): boolean;
  /** Kinds that cannot be spared from a room yet. */
  kept(room: string, species: string): boolean;
  rand(): number;
  /** Which rooms are next door, worked out as they are asked for. Empty it when a latch or a seal has been opened. */
  beside?: Map<string, string[]>;
}
const sum = (h: Heads) => Object.values(h).reduce((a, n) => a + n, 0);

/** For each kind, how many rooms it is from anywhere it was meant to live. Doors count whether or not they are open. */
const ranges = new WeakMap<Atlas, Map<string, Map<string, number>>>();
function range(atlas: Atlas, s: string): Map<string, number> {
  let all = ranges.get(atlas);
  if (!all) ranges.set(atlas, (all = new Map()));
  let r = all.get(s);
  if (r) return r;
  all.set(s, (r = new Map()));
  for (const room of atlas.rooms.values()) if (room.plan.life?.[s]) r.set(room.id, 0);
  for (const [id, d] of r) if (d < way(s).far) for (const door of atlas.rooms.get(id)!.doors) if (!r.has(atlas.across(door, id))) r.set(atlas.across(door, id), d + 1);
  return r;
}
/** Rooms with a life of their own that an animal can get to by the next Beat: next door, or through one or two empty rooms. */
function near(g: Ground, from: string): string[] {
  const { atlas } = g,
    hops = new Map([[from, 0]]),
    out: string[] = [];
  for (const [id, n] of hops) {
    const { plan, doors } = atlas.rooms.get(id)!;
    if (n && plan.life) out.push(id);
    if (n > 2 || (n && plan.life)) continue;
    for (const d of doors) {
      const to = atlas.across(d, id),
        // They come and go by day and night, so a shutter is no obstacle. What the hero has to open, they wait for.
        way = d.kind === 'arch' || d.kind === 'shutter' || (d.kind === 'drop' && d.a === id) || ((d.kind === 'latch' || d.kind === 'seal') && g.open(d));
      if (way && !hops.has(to) && atlas.rooms.has(to)) hops.set(to, n + 1);
    }
  }
  return out;
}

/**
 * One Beat. `heads` is what the save holds: only rooms that differ from the plan are in it, and only they and the rooms beside them are
 * looked at. Returns the rooms whose numbers have changed.
 */
export function beat(heads: Record<string, Heads>, g: Ground): Set<string> {
  const { atlas, rand } = g,
    work = new Map<string, Heads>(),
    was = new Map<string, string>(),
    beside: Map<string, string[]> = (g.beside ??= new Map());
  const home = (id: string): Heads => atlas.rooms.get(id)?.plan.life ?? {},
    at = (id: string): Heads => {
      let h = work.get(id);
      if (!h) {
        work.set(id, (h = { ...home(id), ...heads[id] }));
        was.set(id, JSON.stringify(h));
      }
      return h;
    },
    around = (id: string) => {
      let l = beside.get(id);
      if (!l) beside.set(id, (l = near(g, id)));
      return l;
    };
  /** Would this kind go and stand in that room? */
  const fits = (s: string, id: string) => {
    const { plan } = atlas.rooms.get(id)!,
      k = plan.life?.[s] ?? 0,
      h = at(id),
      n = h[s] ?? 0;
    if (!plan.life || plan.role === 'boss' || n > k) return false;
    if (n < k) return true;
    // A stranger. Not where the hero has yet to look, nor where the hero sleeps if it would eat them.
    return g.seen(id) && (range(atlas, s).get(id) ?? 99) <= way(s).far && way(s).far > 0 && !(plan.bed && eats(s).hero) && sum(h) < Math.max(sum(plan.life) + 2, 4) && sum(h) < CROWD + 2;
  };
  const go = (s: string, from: string, to: string) => {
    at(from)[s]--;
    at(to)[s] = (at(to)[s] ?? 0) + 1;
  };
  const any = <A>(list: A[]): A | undefined => list[(rand() * list.length) | 0];

  const rooms = Object.keys(heads).filter((id) => atlas.rooms.get(id)?.plan.life && atlas.rooms.get(id)!.plan.role !== 'boss');
  for (let i = rooms.length - 1; i > 0; i--) {
    const j = (rand() * (i + 1)) | 0;
    [rooms[i], rooms[j]] = [rooms[j], rooms[i]];
  }
  for (const id of rooms) {
    const h = at(id),
      k = home(id),
      kinds = [...new Set([...Object.keys(k), ...Object.keys(h)])],
      /** What there is to eat for one kind, out of these numbers. */
      larder = (s: string, from: Heads) => Object.entries(eats(s)).reduce((a, [p, f]) => a + (from[p] ?? 0) * f!, 0),
      /** How hard one kind is hunted by these. */
      danger = (s: string, by: Heads) => Object.entries(by).reduce((a, [p, n]) => a + n * (eats(p)[s as Species] ?? 0), 0);

    // Supper. The last one of a kind is good at hiding.
    for (const s of kinds)
      for (let n = h[s] ?? 0; n > 0; n--) {
        if (rand() > 0.45) continue;
        const menu = Object.entries(eats(s)).flatMap(([p, f]) => ((h[p] ?? 0) > (rand() < 0.15 ? 0 : 1) && !g.kept(id, p) && p !== s ? [{ p, w: h[p] * f! }] : []));
        let pick = rand() * menu.reduce((a, m) => a + m.w, 0);
        for (const m of menu)
          if ((pick -= m.w) <= 0) {
            h[m.p]--;
            break;
          }
      }

    for (const s of kinds) {
      const n = h[s] ?? 0,
        meant = k[s] ?? 0,
        w = way(s);
      let want = meant;
      // Hunted less than usual there are more of them, and a hunter with nothing left to hunt doesn't stay.
      const usual = danger(s, k),
        food = larder(s, k);
      if (usual > 0) want = Math.max(meant, Math.min(CROWD, Math.round(meant * (1 + 0.6 * Math.max(0, 1 - danger(s, h) / usual)))));
      if (food > 0 && !g.kept(id, s)) want = Math.min(want, Math.floor((meant * larder(s, h)) / food / 0.4));

      if (n < want) {
        let more = 0;
        if (n) for (let i = n; i < want; i++) if (rand() < w.back) more++;
        h[s] = n + Math.min(2, more);
        if (n >= want / 2) continue;
        // Few or none left: from next door, if they have one to spare there. Otherwise it takes longer, and nobody knows where from.
        const from = any(around(id).filter((o) => (at(o)[s] ?? 0) > (home(o)[s] ? 1 : 0) && !g.kept(o, s) && atlas.rooms.get(o)!.plan.role !== 'boss'));
        if (from && rand() < 0.5) go(s, from, id);
        else if (!n && rand() < 0.07 + w.back * 0.3) h[s] = 1;
      } else if (n > want) {
        for (let i = n; i > want; i--) {
          if (rand() > 0.5) continue;
          const to = any(around(id).filter((o) => fits(s, o)));
          if (to) go(s, id, to);
          else if (rand() < 0.4) h[s]--;
        }
      } else if (n > 1 && w.far && rand() < 0.05 * n && !g.kept(id, s)) {
        // One of them fancied a walk.
        const to = any(around(id).filter((o) => fits(s, o)));
        if (to) go(s, id, to);
      }
    }
  }

  const changed = new Set<string>();
  for (const [id, h] of work) {
    if (JSON.stringify(h) !== was.get(id)) changed.add(id);
    const k = home(id);
    for (const s of Object.keys(h)) if (!h[s] && !k[s]) delete h[s];
    if (Object.keys(h).every((s) => h[s] === k[s])) delete heads[id];
    else heads[id] = h;
  }
  return changed;
}

/* ---------- rooms that stand ---------- */

interface Tended {
  warden: Warden | null;
  /** How many are still to come, or if less than nothing, to go. */
  due: Heads;
  /** Being made at this moment. */
  coming: Heads;
}
/** Seconds between looks at one room. */
const LOOK = 0.8;

export class Life {
  private world: World;
  private tended = new Map<Site, Tended>();
  private turn = 0;
  private wait = 0;
  /** A Beat was on its way when the hero fell. */
  private missed = false;
  private offs: (() => void)[];
  private ground: Ground;
  private doors = -1;
  /** Those a room brings itself with `r.spawn`. They are in no count, or there would be one more every time it is put up. */
  readonly apart = new WeakSet<Entity>();
  /** Whoever is with the hero, and is not ours to send away. */
  spared: (c: Creature) => boolean = () => false;

  constructor(world: World) {
    this.world = world;
    const { game } = world,
      { bus, save } = game;
    this.ground = {
      atlas: world.atlas,
      open: (d) => !!save.doors[d.id],
      seen: (id) => !!save.seen[id],
      kept: (id, s) => this.kept(id, s),
      rand: Math.random,
    };
    this.offs = [
      bus.on('sleep', () => this.step(true)),
      bus.on('cycle', ({ phase }) => phase === 'hush' && this.step(false)),
      bus.on('death', ({ who }) => who === game.player && (this.missed = game.cycle.phase === 'toll' || game.cycle.phase === 'beat')),
      bus.on('area', () => {
        if (this.missed) this.step(true);
        this.missed = false;
      }),
      bus.on('room', ({ id, from }) => {
        if (!from) return;
        // A room has been got through once two of its doors have been used.
        for (const [room, other] of [[id, from], [from, id]])
          if (world.atlas.rooms.get(room)?.plan.kept) (save.rooms[room] ??= {})['by ' + other] = 1;
      }),
    ];
  }
  /** Not to be spared: the hero needs them to get through, and hasn't yet. */
  kept(room: string, species: string): boolean {
    const { plan } = this.world.atlas.rooms.get(room) ?? {};
    return !!plan?.kept?.includes(species) && Object.keys(this.world.game.save.rooms[room] ?? {}).filter((k) => k.startsWith('by ')).length < 2;
  }
  /** How many of each belong in a room now. */
  heads(room: string): Heads {
    const plan = this.world.atlas.rooms.get(room)?.plan,
      now: Heads = { ...plan?.life, ...this.world.game.save.heads[room] };
    for (const s of plan?.kept ?? []) if (this.kept(room, s)) now[s] = Math.max(now[s] ?? 0, plan!.life?.[s] ?? 0);
    return now;
  }
  /** A room is about to put in what `heads` says. */
  read(site: Site) {
    this.tended.set(site, { warden: null, due: {}, coming: {} });
  }
  tend(site: Site, warden: Warden) {
    const t = this.tended.get(site);
    if (t) t.warden = warden;
  }
  /** Still to come, or to go, of what is in the save. */
  due(site: Site): Heads {
    return this.tended.get(site)?.due ?? {};
  }

  /** `dark`: nobody can see anything just now. */
  private step(dark: boolean) {
    const { world } = this,
      { save } = world.game,
      doors = Object.keys(save.doors).length;
    if (doors !== this.doors) this.ground.beside = undefined;
    this.doors = doors;
    world.settle();
    const before = new Map([...this.tended.keys()].map((s) => [s, this.heads(s.id)]));
    beat(save.heads, this.ground);
    for (const [site, old] of before) {
      const { due } = this.tended.get(site)!,
        now = this.heads(site.id);
      for (const s of new Set([...Object.keys(old), ...Object.keys(now)])) {
        const d = (due[s] ?? 0) + (now[s] ?? 0) - (old[s] ?? 0);
        if (d) due[s] = d;
        else delete due[s];
      }
      if (dark && site.awake) this.pay(site, true);
    }
  }
  /** One room at a time, now and then. */
  update(dt: number) {
    if ((this.wait -= dt) > 0) return;
    const awake: Site[] = [];
    for (const s of this.tended.keys())
      if (s.gone) this.tended.delete(s);
      else if (s.awake) awake.push(s);
    this.wait = LOOK / Math.max(1, awake.length);
    const site = awake[this.turn++ % awake.length];
    if (site) this.pay(site, false);
  }
  /** Have them come and go where the hero isn't looking. */
  private pay(site: Site, dark: boolean) {
    const t = this.tended.get(site)!,
      { due, warden, coming } = t;
    const plan = site.placed.plan,
      live = plan.kept || Object.keys(due).length ? site.creatures().filter((c) => !c.dead) : [];
    for (const s of plan.kept ?? []) {
      const kept = this.kept(site.id, s),
        them = live.filter((c) => c.species === s);
      for (const c of them) c.tags[kept ? 'add' : 'delete']('kept');
      const short = (plan.life?.[s] ?? 0) - them.length;
      if (kept && short > 0) due[s] = Math.max(due[s] ?? 0, short);
    }
    for (const s of Object.keys(due)) {
      if (due[s] < 0) {
        const c = live.find((c) => c.species === s && !c.carriedBy && !this.spared(c) && (dark || !this.watched(c)));
        if (c) {
          c.gone = true;
          due[s]++;
        }
      } else if (warden)
        for (let i = coming[s] ?? 0; i < (dark ? due[s] : 1); i++) {
          const made = warden.admit(s as Species, dark);
          if (!made) break;
          coming[s] = (coming[s] ?? 0) + 1;
          void made.then(() => {
            coming[s]--;
            if (!--due[s]) delete due[s];
          });
        }
      if (!due[s]) delete due[s];
    }
  }
  private watched(c: Creature) {
    const { player, camera, solids } = this.world.game,
      d = c.pos.distanceTo(player.pos);
    if (d < 6) return true;
    if (d > 60) return false;
    const at = c.pos.clone();
    at.y += c.height * 0.6;
    return solids.sight(camera.position, at);
  }
  dispose() {
    for (const off of this.offs) off();
    this.tended.clear();
  }
}
