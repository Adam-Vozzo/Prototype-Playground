/**
 * How many of each animal live in every room, and what becomes of them while nobody is there. The plan says how many a room was meant
 * to have; the save keeps the difference. Every Beat, and every sleep, the numbers take one step: hunters eat, the hungry leave by a
 * door, what is missing is born again or walks in from next door. So a room emptied by the hero empties the next ones a little, and is
 * itself again some Beats later. `meant` is the one place that says what the hour of the game does to who is about.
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
/* What a place is like, and who turns up as the Hands let go. The hero may come to any place at any hour of the game, so nothing here goes by
 * how far along they ought to be: a kind place is kind to somebody with three stitches, and a hard one is hard for everybody. It is only
 * ever a matter of who is there, never of how much they can take. */

/** 0 kind, 1 less so, 2 not at all (world.md, section 4). */
const nature: Record<string, 0 | 1 | 2> = { selvage: 0, thrums: 0, drifts: 0, creel: 0, moth: 0, dye: 1, harness: 1, roll: 1, treadles: 2, cards: 2, crown: 2, reed: 2, proof: 1 };
/** Rooms less kind than the place they are in: the upper Creel, and the Mothwood away from its edge. */
const inner = new Set(['creel.windgap', 'creel.washing', 'creel.threadbridge', 'moth.silkshaft', 'moth.hall', 'moth.gully', 'moth.rootdrop']);
/** Who moves in, after how many Hands. Each comes to about one room in three where something like it could live, and to twice as many two Hands later. */
const comes: Record<string, [hands: number, species: Species][]> = {
  thrums: [[2, 'shuttlejaw'], [3, 'linkman']],
  drifts: [[2, 'ermine'], [3, 'shears']],
  creel: [[2, 'shears'], [3, 'linkman']],
  moth: [[2, 'linkman'], [3, 'shuttlejaw']],
  dye: [[2, 'shuttlejaw'], [3, 'shears']],
  harness: [[2, 'shears'], [3, 'beadle']],
  treadles: [[2, 'shuttlejaw'], [3, 'linkman']],
  cards: [[2, 'linkman'], [3, 'deckle']],
  crown: [[2, 'shears']],
  roll: [[3, 'linkman']],
};
const FLIES = new Set(['shears', 'snips', 'moth', 'chorister', 'kite']);
/** The same number from 0 to 1 every time for the same words. */
const lot = (words: string) => {
  let h = 2166136261;
  for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 13), 1540483477);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** How hard a room is just now: 0 kind (never two hunters of a kind at once), 1 as it was planned, 2 and more as the Hands let go. */
export const hardness = (room: string, hands: number) => Math.max(nature[room.split('.')[0]] ?? 1, inner.has(room) ? 1 : 0) + Math.floor(hands / 2);

/** Who a room is meant to hold by now: the plan's numbers, with fewer hunters where it is kind, and strangers as time goes by. */
export function meant(atlas: Atlas, room: string, hands: number): Heads {
  const { plan, doors } = atlas.rooms.get(room) ?? {},
    now: Heads = { ...plan?.life };
  if (!plan?.life || plan.role === 'boss') return now;
  const region = room.split('.')[0],
    hunts = (s: string) => (eats(s).hero ?? 0) >= 0.5;
  if (!hands && !hardness(room, 0)) for (const s of Object.keys(now)) if (hunts(s) && now[s] > 1 && !plan.kept?.includes(s)) now[s] = 1;
  // Not where the hero sleeps, shops or listens, nor on the backs of something, nor just inside the way in: whoever finds a place too much
  // for them needs that way out.
  const quiet = plan.bed || plan.kept || plan.role === 'rest' || plan.role === 'shop' || plan.role === 'story' || doors!.some((d) => atlas.across(d, room).split('.')[0] !== region);
  if (quiet) return now;
  const floor = Object.keys(plan.life).some((s) => way(s).far && !FLIES.has(s));
  for (const [after, s] of comes[region] ?? []) {
    if (hands < after || !(floor || FLIES.has(s)) || Object.keys(now).filter(hunts).length > 1) continue;
    if (lot(room + s) < (hands >= after + 2 ? 0.66 : 0.33)) now[s] = (now[s] ?? 0) + 1;
  }
  return now;
}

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
  /** How many of the four Hands have given up their stay. */
  hands: number;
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
  const homes = new Map<string, Heads>(),
    home = (id: string): Heads => {
      let h = homes.get(id);
      if (!h) homes.set(id, (h = meant(atlas, id, g.hands)));
      return h;
    },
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
      k = home(id)[s] ?? 0,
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
      plan = atlas.rooms.get(id)!.plan.life!,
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
        usually = k[s] ?? 0,
        w = way(s);
      let want = usually;
      // Hunted less than usual there are more of them, and a hunter with nothing left to hunt doesn't stay.
      const usual = danger(s, k),
        food = larder(s, k);
      if (usual > 0) want = Math.max(usually, Math.min(CROWD, Math.round(usually * (1 + 0.6 * Math.max(0, 1 - danger(s, h) / usual)))));
      if (food > 0 && !g.kept(id, s)) want = Math.min(want, Math.floor((usually * larder(s, h)) / food / 0.4));

      if (n < want) {
        let more = 0;
        if (n) for (let i = n; i < want; i++) if (rand() < w.back) more++;
        h[s] = n + Math.min(2, more);
        if (n >= want / 2) continue;
        // Few or none left: from next door, if they have one to spare there. Otherwise it takes longer, and nobody knows where from.
        const from = any(around(id).filter((o) => (at(o)[s] ?? 0) > (home(o)[s] ? 1 : 0) && !g.kept(o, s) && atlas.rooms.get(o)!.plan.role !== 'boss'));
        if (from && rand() < 0.5) go(s, from, id);
        // One who has only now begun to come here doesn't dawdle.
        else if (!n && rand() < (plan[s] ? 0.07 + w.back * 0.3 : 0.4)) h[s] = 1;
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
/** What is written down when each of the Hands has given up a stay. story/now.ts has them by name. */
const HANDS = ['#dyer', '#provost', '#treadler', '#reader'];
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
      get hands() {
        return HANDS.filter((h) => save.events[h]).length;
      },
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
  /** For what a room does itself (`r.spawn`, timings): 0 be kind, 1 as planned, 2 and 3 as the Hands let go. `r.life()` sees to it unasked. */
  hardness(room: string): number {
    return hardness(room, this.ground.hands);
  }
  /** How many of each belong in a room now. */
  heads(room: string): Heads {
    const plan = this.world.atlas.rooms.get(room)?.plan,
      now: Heads = { ...meant(this.world.atlas, room, this.ground.hands), ...this.world.game.save.heads[room] };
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
        const c = live.find((c) => c.species === s && !c.carriedBy && !this.apart.has(c) && !this.spared(c) && (dark || !this.watched(c)));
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
