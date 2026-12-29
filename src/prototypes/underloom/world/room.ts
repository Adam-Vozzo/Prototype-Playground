/**
 * One room of the world while it exists: what the worker made of it, what `live` put in it, and whether anybody can see it.
 *
 * A Site is always in one of three states. Being put together, out of sight, a slice at a time. Asleep: whole, but its doors are
 * shut, so it is neither drawn nor simulated and nothing of it is in the game's lists. Awake: its solids, lamps, rules and
 * inhabitants are in those lists like anybody's. Moving between the last two is only a matter of handing lists over.
 */
import * as T from 'three';
import { blind } from '../game/blind';
import { MeshBVH } from 'three-mesh-bvh';
import { Mason, sceneryMesh, solidGeometry } from '../areas/mason';
import type { Cast, Part } from '../fauna/staging';
import { ecosystem } from '../fauna/warden';
import { made, spawn } from '../fauna/fauna';
import type { Creature } from '../fauna/creature';
import { societyOf } from '../fauna/society';
import type { Loom } from '../game/game';
import { Registry, thing } from '../game/registry';
import { makeChunk, Solids, type Bar, type Chunk, type Mover, type Pane, type Zone } from '../game/solids';
import type { Area, Entity, Palette, ScanCard, Spawn, Species, V3 } from '../game/types';
import type { Mist } from '../look/air';
import { mists } from '../look/air';
import { Glows } from '../look/glow';
import { Light, type Lamp } from '../look/light';
import { mist } from '../look/mist';
import { texture } from '../look/paint';
import { water } from '../look/water';
import { random } from '../look/noise';
import { prop, type PropKind, type PropOptions } from '../sim/props';
import { furnish } from '../sim/rest';
import { itemEntity } from '../sim/items';
import { paintGoods } from '../sim/goods/sheet';
import type { PlacedRoom } from './atlas';
import { hull } from './hull';
import type { Shaped } from './bake';
import { seedOf } from './kit';
import { flagTerm } from './need';
import { paletteOf } from './palettes';
import { makeRide } from './ride';
import type { World } from './stream';
import type { Doorway, Live, Lives, Mark, Need, P3, Place, Ride, Room } from './types';

const lives = import.meta.glob<{ default: Lives }>('./regions/*/index.ts');

/** What a step of the work gives back: nothing (go on when there is time), or something to wait for. */
export type Work = Generator<Promise<unknown> | void, void>;

export class Site {
  readonly id: string;
  readonly placed: PlacedRoom;
  readonly box: T.Box3;
  readonly doors: Record<string, Doorway>;
  palette: Palette;
  area: Area;
  /** Drawn things of the room; hidden as one while it sleeps. */
  group = new T.Group();
  m: Mason;
  /** Everything is in, and its doors may open. */
  ready = false;
  awake = false;
  gone = false;
  /** Seconds since anybody needed it. */
  idle = 0;
  tris = 0;
  /** One can see out of it, so the outside of the world is drawn too. */
  far = true;
  /** The events its shape depends on, as they were. */
  asked: Record<string, boolean> = {};
  /** To be taken down and made again as soon as nobody sees it. */
  stale = false;
  /** Its doors are held down (`r.shut`). */
  held = false;
  /** Rooms it wants drawn beside it (`r.show`). */
  shown = new Set<string>();
  /** What is being done to it, for reports. */
  step = '';
  /** What went wrong while it was made. */
  trouble: string[] = [];
  chunk: Chunk | null = null;
  /** Keeps bodies in, where a wall doesn't (hull.ts). */
  private panes: Pane[];
  /** The game as the room's builder sees it. */
  window: Loom;
  /** While it is being made these are the room's alone; asleep, they hold what it will bring back. */
  readonly solids = new Solids();
  readonly light: Light;
  private things: Registry;
  private crowd: Entity[] = [];
  private movers: Mover[] = [];
  private bars: Bar[] = [];
  private zones: Zone[] = [];
  private lamps: Lamp[] = [];
  private mists: Mist[] = [];
  private steps: ((dt: number) => void)[] = [];
  /** What goes up and down in it: for whoever has to find a way through. */
  readonly rides: Ride[] = [];
  /** What the room says is still to be done in it (`r.todo`). Null: it says nothing about that. */
  todos: (() => Place[] | null)[] | null = null;
  private entering: ((from: string | null) => void)[] = [];
  private leaving: (() => void)[] = [];
  private offs: (() => void)[] = [];
  private world: World;
  private game: Loom;
  private breaths: { done: () => void }[] = [];
  private breathed = 0;

  constructor(world: World, placed: PlacedRoom) {
    this.world = world;
    this.game = world.game;
    this.placed = placed;
    this.id = placed.id;
    const [x, y, z] = placed.plan.at!,
      [w, h, d] = placed.plan.size!;
    this.box = new T.Box3(new T.Vector3(x - w / 2, y, z - d / 2), new T.Vector3(x + w / 2, y + h, z + d / 2));
    this.doors = world.atlas.doorways(placed.id);
    this.panes = hull(world.atlas, placed, this.doors);
    this.palette = this.paletteNow();
    this.light = new Light(this.solids);
    this.light.set(this.palette);
    this.things = new Registry(this.group);
    this.m = new Mason(this.solids, this.light);
    this.m.mists = this.mists;
    this.group = this.m.group;
    this.things = new Registry(this.group);
    this.group.name = 'room:' + this.id;
    this.group.visible = false;
    this.window = this.makeWindow();
    this.area = this.makeArea();
  }
  /** The one the plan gives it as things stand. */
  paletteNow() {
    const { events } = this.game.save;
    return paletteOf(this.placed, (f) => !!events[f]);
  }
  private makeArea(): Area {
    const { plan, region } = this.placed,
      box = this.box,
      floor = (x: number, y: number, z: number) => new T.Vector3(x, y, z),
      spawns: Record<string, Spawn> = {};
    for (const d of Object.values(this.doors)) {
      const s = Math.sin(d.yaw),
        c = Math.cos(d.yaw),
        flat = d.face !== 'up' && d.face !== 'down';
      spawns[d.id] = { pos: this.p(d.at[0] + (flat ? s * 1.9 : d.wide / 2 + 1), d.at[1] + 0.1, d.at[2] + (flat ? c * 1.9 : 0)), yaw: d.yaw };
    }
    spawns.start = Object.values(this.doors).find((d) => d.face !== 'up' && d.face !== 'down') ? spawns[Object.values(this.doors).find((d) => d.face !== 'up' && d.face !== 'down')!.id] : { pos: floor((box.min.x + box.max.x) / 2, box.min.y + 0.1, (box.min.z + box.max.z) / 2), yaw: 0 };
    const quiet = region.id === 'selvage';
    return {
      id: quiet ? 'selvage' : 'world',
      room: this.id,
      region: region.id,
      name: plan.name,
      title: region.title,
      subtitle: region.subtitle,
      palette: this.palette,
      spawns,
      floor: box.min.y - 5,
      bounds: box,
      sheltered: quiet || !plan.open,
      ambience: region.music,
    };
  }
  /**
   * Until the room is ready its builder gets lists of its own under the usual names, so that whatever it makes, however it makes it,
   * belongs to the room and touches nobody else's game. Afterwards the same names lead to the real ones.
   */
  private makeWindow(): Loom {
    const { game } = this,
      w = Object.create(null) as Record<string, unknown>,
      real = game as unknown as Record<string, unknown>;
    const own: Record<string, () => unknown> = {
      root: () => game,
      solids: () => (this.ready ? game.solids : this.solids),
      light: () => (this.ready ? game.light : this.light),
      things: () => (this.ready ? game.things : this.things),
      area: () => (this.ready ? game.area : this.area),
      mason: () => this.m,
    };
    for (const k of new Set([...Object.keys(game), ...Object.getOwnPropertyNames(Object.getPrototypeOf(game)), ...Object.keys(own), 'player', 'area', 'world'])) {
      if (k === 'constructor') continue;
      const v = k in own ? null : Object.getOwnPropertyDescriptor(Object.getPrototypeOf(game), k)?.value,
        bound = typeof v === 'function' ? v.bind(game) : null;
      Object.defineProperty(w, k, { enumerable: true, configurable: true, get: own[k] ?? (bound ? () => bound : () => real[k]), set: (x) => void (real[k] = x) });
    }
    return w as unknown as Loom;
  }

  p(x: number, y: number, z: number): V3 {
    const [ox, oy, oz] = this.placed.plan.at!;
    return new T.Vector3(ox + x, oy + y, oz + z);
  }
  contains(p: V3, slack = 0) {
    const { min, max } = this.box;
    return p.x > min.x - slack && p.x < max.x + slack && p.y > min.y - slack && p.y < max.y + slack && p.z > min.z - slack && p.z < max.z + slack;
  }
  fail(what: string, e: unknown) {
    const text = `${what}: ${e instanceof Error ? (e.stack ?? e.message) : String(e)}`;
    this.trouble.push(text);
    console.error(`underloom room ${this.id}: ${text}`);
  }

  /* ---------- putting it together ---------- */

  /** All the main thread has to do for a room, in pieces. */
  *raise(shaped: Shaped): Work {
    const { game } = this;
    try {
      yield* this.fill(shaped);
    } catch (e) {
      // Half a room is better than a door that never opens.
      this.fail(this.step, e);
    }
    if (this.gone) return;
    this.step = 'what was left here';
    furnish(this);
    this.step = 'doors';
    yield* this.world.hang(this);
    // Whatever it made is waiting to join.
    this.crowd = [...this.things.all, ...this.things.waiting];
    this.things.all = [];
    this.things.waiting = [];
    this.movers = [...this.solids.movers];
    this.bars = [...this.solids.bars];
    this.zones = [...this.solids.zones];
    this.lamps = [...this.light.lamps];
    for (const e of this.crowd) this.world.owner.set(e, this);
    this.bench();
    this.step = 'paths';
    // Some keep to a corner of it and have a map of their own: that one as well, or the hero's first step in would pay for it.
    if (this.chunk) for (const home of new Set(this.creatures().map((c) => c.home ?? this.box))) yield* societyOf(game).survey(home);
    // Ask for every program and send everything to the card now, or the first look through the door would pay for it.
    this.step = 'showing';
    // A rendering run may draw separately from stepping the simulation.
    // Its first view of the room still needs the programs and buffers.
    if (!blind) yield* this.show();
    if (this.gone) return;
    this.m.solids = game.solids;
    this.m.light = game.light;
    this.ready = true;
  }
  private *fill(shaped: Shaped): Work {
    const { game } = this,
      { id } = this;
    if (shaped.broken) {
      this.trouble.push(shaped.broken);
      console.error(`underloom room ${id}: its shape failed, so it is a bare box for now. ${shaped.broken}`);
    }
    this.tris = shaped.tris;
    this.far = shaped.far;
    this.asked = shaped.asked;
    this.step = 'walls';
    if (shaped.solid) {
      const g = solidGeometry(shaped.solid),
        { roots, index } = shaped.solid;
      this.chunk = makeChunk(g, MeshBVH.deserialize({ version: 1, roots, index, indirectBuffer: null } as unknown as Parameters<typeof MeshBVH.deserialize>[0], g));
      if (this.chunk) this.solids.addChunk(this.chunk);
    }
    for (const l of shaped.lamps) Object.assign(this.light.lamp(new T.Vector3(...l.at), 0, l.radius, l.power), { on: l.on }).color.setRGB(...l.color);
    for (const { min, max, ...z } of shaped.zones) this.solids.zones.push({ ...z, box: new T.Box3(new T.Vector3(...min), new T.Vector3(...max)) });
    for (const b of shaped.bars) this.solids.bars.add({ a: new T.Vector3(...b.a), b: new T.Vector3(...b.b), kind: b.kind, owner: null, load: 0, rung: b.rung });
    yield;
    for (const b of shaped.meshes) {
      const mesh = sceneryMesh(b);
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
      this.step = 'texture ' + b.tex;
      if (b.tex !== 'plain') game.renderer.initTexture(texture(b.tex));
      yield;
    }
    this.step = 'water, mist and glows';
    if (shaped.halos.length) {
      const glows = new Glows();
      for (const h of shaped.halos) glows.add(this.p(...h.at), h.color, h.size, h.level, h.waver);
      glows.show(this.group);
    }
    const put = (work: () => void) => this.m.with(new T.Matrix4().makeTranslation(...this.placed.plan.at!), work);
    for (const [x, y, z, w, d, deep, color, look] of shaped.waters) {
      yield;
      this.step = 'water';
      // The shape has already said where one can swim.
      put(() => water(this.m, x, y, z, w, d, deep, color, { ...look, shallow: true }));
    }
    for (const args of shaped.mists) {
      yield;
      this.step = 'mist';
      put(() => mist(this.m, ...args));
    }
    yield;
    if (this.chunk) {
      societyOf(game).grounds.set(this.box, { chunk: this.chunk, solids: this.solids });
      this.step = 'paths';
      if (this.placed.plan.life) yield* societyOf(game).survey(this.box);
    }
    yield* this.living(shaped.marks);
  }
  private *living(marks: Shaped['marks']): Work {
    // `spawn.gate` in a shape: `go('world', 'selvage.town:gate')` sets the hero down there.
    for (const [name, [q]] of Object.entries(marks)) if (name.startsWith('spawn.')) this.area.spawns[name.slice(6)] = { pos: this.p(...q.at), yaw: q.yaw };
    const { id, placed } = this,
      [region, short] = id.split('.'),
      load = lives[`./regions/${region}/index.ts`];
    let live: Live | undefined;
    if (load)
      try {
        const got: { it?: { default: Lives } } = {};
        yield load().then((m) => void (got.it = m), (e) => this.fail(`regions/${region}/index.ts will not load`, e));
        live = got.it?.default[short];
      } catch (e) {
        this.fail('live', e);
      }
    if (this.gone) return;
    // The first room with anything in it would otherwise paint the sheet they are all dressed from in one go.
    this.step = 'goods';
    while (paintGoods()) yield;
    if (this.gone) return;
    const room = this.room(marks);
    this.step = 'live';
    try {
      if (live) {
        const run = Promise.resolve(live(room));
        // It may stop for breath as often as it likes, but not for ever.
        yield within(run, 15, 'it did not finish within 15 s. Does it wait for something that never comes?').catch((e) => this.gone || this.fail('live', e));
        if (this.m.stray) this.fail('live', 'it built scenery with r.m outside r.m.part(...), which is never drawn. Standing scenery belongs in the shape');
      } else if (placed.plan.life || placed.plan.items || placed.plan.bed) yield this.standIns(room).catch((e) => this.fail('placeholders', e));
    } catch (e) {
      this.fail('live', e);
    }
  }
  /** Nobody has written the living half yet: at least the animals, the things to find and the bed are there. */
  private async standIns(r: Room) {
    const { plan } = this.placed;
    let k = 0;
    const spot = () => {
      const a = k++ * 2.4;
      return r.p(Math.cos(a) * r.plan.size![0] * 0.22, 0.05, Math.sin(a) * r.plan.size![2] * 0.22);
    };
    for (const it of plan.items ?? []) r.item(it.id, spot().setY(this.box.min.y + 0.05));
    if (plan.life) await r.life({});
    if (plan.bed) r.bed(spot());
  }
  /** Draw it once where nobody sees it, a piece at a time. */
  private *show(): Work {
    const { group } = this;
    group.visible = true;
    group.updateMatrixWorld(true);
    yield this.world.compile(group).catch(() => {});
    group.visible = false;
    if (this.gone) return;
    const parts = group.children.slice();
    for (const part of parts) {
      if (part.parent !== group) continue;
      this.world.peek(part);
      yield;
    }
  }
  /** Resolves when there is time to do a little more. Never, once the room has been taken down: whatever was half made then is let go of, and not finished in the empty air. */
  breath(): Promise<void> {
    if (this.gone) return new Promise(() => {});
    const now = performance.now();
    if (now - this.breathed < this.world.slice * 0.6) return Promise.resolve();
    // Count from when the work really starts again. It was from `inhale`, and the picture is drawn in between: that alone took the whole share, so only one
    // piece was made per picture, and the Snarl, six hundred rows of it, kept the Knot's door shut for ten seconds and more.
    return new Promise<void>((done) => this.breaths.push({ done })).then(() => void (this.breathed = performance.now()));
  }
  /** The world calls this once a frame while the room is being made. */
  inhale() {
    this.breathed = performance.now();
    for (const b of this.breaths.splice(0)) b.done();
  }

  /* ---------- what `live` gets ---------- */

  private room(marks: Shaped['marks']): Room {
    const self = this,
      { game, world, window: g } = this,
      { plan, region } = this.placed,
      notes = (game.save.rooms[this.id] ??= {}),
      at = (p: V3 | P3): V3 => (Array.isArray(p) ? this.p(...p) : p.clone()),
      /** What has been put out to be found here, so that one thing asked for twice is one thing, moved, and not two. */
      found = new Map<string, Entity>(),
      frame = new T.Matrix4().makeTranslation(...plan.at!);
    // Its Mason works in the room's own space for good.
    this.m.rebase(frame);
    const all = new Map(Object.entries(marks).map(([k, list]) => [k, list.map((q): Mark => ({ at: this.p(...q.at), yaw: q.yaw }))]));
    const r: Room = {
      id: this.id,
      plan,
      region,
      game: g,
      m: this.m,
      doors: this.doors,
      rand: random(seedOf(this.id) + 7),
      box: this.box,
      p: (x, y, z) => this.p(x, y, z),
      marks: (name) => {
        const list = all.get(name);
        if (!list) throw new Error(`No mark called '${name}'. The shape left: ${[...all.keys()].join(', ') || 'none'}`);
        return list;
      },
      mark: (name) => r.marks(name)[0],
      has: (name) => all.has(name),
      breath: () => this.breath(),
      add: (e) => {
        this.world.owner.set(e, this);
        return g.things.add(e);
      },
      prop(kind: PropKind, p, opts?: PropOptions) {
        const e = prop(g, kind, at(p), opts);
        world.owner.set(e, self);
        return e;
      },
      item(id, p) {
        const it = plan.items?.find((i) => i.id === id);
        if (!it) throw new Error(`The plan has no item '${id}' in ${self.id}. It has: ${(plan.items ?? []).map((i) => i.id).join(', ') || 'none'}`);
        if (game.save.taken[id]) return null;
        // There is one of each. Asked for again, by a glass case round it or whoever carries it, it is that one.
        const there = found.get(id);
        if (there && !there.gone) return there.pos.copy(at(p)), there;
        const e = r.add(itemEntity(g, it, at(p)));
        e.planned = id;
        found.set(id, e);
        return e;
      },
      read(id, p, card, radius = 0.5) {
        const e: Entity = {
          ...thing('note', new T.Object3D(), [], at(p)),
          radius,
          height: radius * 2,
          name: id,
          update() {},
          scan: (): ScanCard => ({ id, title: card.title, sort: card.sort ?? 'PLACE', tone: card.tone ?? 'lore', text: card.text, facts: card.facts }),
        };
        return r.add(e);
      },
      bed(p, opts = {}) {
        return world.bed(self, at(p), opts);
      },
      life(opts) {
        const counts = { ...(opts.counts ?? world.heads(self.id)) };
        // Swarms and kinds nobody has made yet are somebody else's business.
        for (const s of Object.keys(counts) as Species[]) if (!made(s)) delete counts[s];
        world.life.read(self);
        let staged: Cast[] = [];
        // Until it has been seen, not until the door has been opened: whoever looked in and left has missed nothing.
        const cue = (part: Part) => 'part ' + plan.staged!.indexOf(part);
        if (plan.staged)
          try {
            staged = plan.staged.filter((part) => !notes[cue(part)]).map((part) => ({ part, ...r.mark(part.at), mark: (name) => r.mark(name) }));
            for (const { part } of staged) for (const s of [...part.does, ...(part.then ?? [])]) if (s.to) r.mark(s.to);
          } catch (e) {
            staged = [];
            self.fail('staged', e);
          }
        const run = ecosystem(g, { bounds: self.box, ...opts, counts, staged, played: ({ part }) => void (notes[cue(part)] = 1), still: true, born: (c) => world.owner.set(c, self), count: (s: Species) => self.creatures().filter((c) => c.species === s && !c.dead).length });
        void run.then((w) => {
          world.life.tend(self, w);
          if (staged.length) self.leaving.push(() => w.curtain());
        });
        return run;
      },
      spawn: async (species, p, opts = {}) => {
        const e = await spawn(g, species, at(p), { home: self.box, ...opts });
        world.owner.set(e, self);
        world.life.apart.add(e);
        return e;
      },
      get: (key) => notes[key] ?? 0,
      set: (key, value = 1) => void (notes[key] = value),
      done: (flag) => game.done(flag),
      is: (need: Need) => game.player.has(need),
      flag: (flag) => !!game.save.events[flagTerm(flag)],
      ride: (o) => {
        const ride = makeRide(r, o);
        self.rides.push(ride);
        return ride;
      },
      show: (room, on) => {
        if (!world.stands(room)) throw new Error(`There is no room '${room}' to show`);
        if (on) self.shown.add(room);
        else self.shown.delete(room);
        world.soon();
      },
      shut: (on) => void (self.held = on),
      every: (f) => void self.steps.push(f),
      todo: (f) => void (self.todos ??= []).push(f),
      onEnter: (f) => void self.entering.push(f),
      onLeave: (f) => void self.leaving.push(f),
      // Too late to be asked at the end: then the end is now.
      off: (f) => void (self.gone ? f() : self.offs.push(f)),
    };
    return r;
  }

  /* ---------- awake and asleep ---------- */

  creatures(): Creature[] {
    const list = this.awake ? this.game.things.all.filter((e) => this.world.owner.get(e) === this) : this.crowd;
    return list.filter((e) => e.tags.has('creature') && !e.gone) as Creature[];
  }
  /** Out of the shared life of animals while nobody can see them. */
  private bench() {
    const society = societyOf(this.game);
    for (const e of this.crowd) {
      e.asleep = true;
      if (e.tags.has('creature')) society.bench(e as Creature);
      if (e.node.parent !== this.group) this.group.add(e.node);
    }
  }
  wake() {
    if (this.awake || !this.ready) return;
    this.awake = true;
    const { game } = this,
      { solids, light, scene } = game,
      society = societyOf(game);
    this.group.visible = true;
    if (!this.group.parent) scene.add(this.group);
    if (this.chunk) solids.addChunk(this.chunk);
    solids.panes.push(...this.panes);
    solids.movers.push(...this.movers);
    for (const m of this.movers) m.tick(1 / 60);
    for (const b of this.bars) solids.bars.add(b);
    solids.zones.push(...this.zones);
    light.lamps.push(...this.lamps);
    mists.push(...this.mists);
    for (const e of this.crowd) {
      e.asleep = false;
      if (e.tags.has('creature')) society.unbench(e as Creature);
    }
    game.things.bring(this.crowd);
    this.crowd = [];
    furnish(this);
  }
  /** Awake means solid. If ever the floor has gone from under a room in use, it is put back and said aloud. */
  stand() {
    const { chunk } = this,
      { solids } = this.game;
    if (!chunk || solids.chunks.includes(chunk)) return;
    solids.addChunk(chunk);
    this.fail('floor', 'it was awake without anything to stand on');
  }
  sleep() {
    if (!this.awake) return;
    this.awake = false;
    const { game, world } = this,
      { solids, light } = game;
    if (this.chunk) solids.chunks = solids.chunks.filter((c) => c !== this.chunk);
    solids.panes = solids.panes.filter((p) => !this.panes.includes(p));
    // What it brought and still has, and what has come to be here since.
    const mid = new T.Vector3(),
      crowd = (this.crowd = game.things.take((e) => world.belongs(e) === this)),
      split = <A extends object>(now: Iterable<A>, was: A[], where: (a: A) => V3, owner?: (a: A) => Entity | null) => {
        const had = new Set(was),
          keep: A[] = [],
          rest: A[] = [];
        for (const a of now) {
          const by = owner?.(a);
          (by ? crowd.includes(by) : had.has(a) || (!world.fixed.has(a) && world.home(where(a)) === this)) ? keep.push(a) : rest.push(a);
        }
        return { keep, rest };
      };
    const movers = split(solids.movers, this.movers, (m) => m.bounds.getCenter(mid), (m) => m.owner);
    this.movers = movers.keep;
    solids.movers = movers.rest;
    this.bars = split(solids.bars, this.bars, (b) => mid.copy(b.a).lerp(b.b, 0.5), (b) => b.owner).keep;
    for (const b of this.bars) solids.bars.delete(b);
    const zones = split(solids.zones, this.zones, (z) => z.box.getCenter(mid));
    this.zones = zones.keep;
    solids.zones = zones.rest;
    const lamps = split(light.lamps, this.lamps, (l) => l.at);
    this.lamps = lamps.keep;
    light.lamps = lamps.rest;
    for (const m of this.mists) if (mists.includes(m)) mists.splice(mists.indexOf(m), 1);
    this.bench();
    this.group.visible = false;
    this.held = false;
  }
  /** Drawn as it lies there, asleep: somebody is looking in through a gap. */
  glimpse(on: boolean) {
    if (this.awake || !this.ready || this.group.visible === on) return;
    this.group.visible = on;
    if (!this.group.parent) this.game.scene.add(this.group);
  }
  update(dt: number) {
    for (const f of this.steps)
      try {
        f(dt);
      } catch (e) {
        this.fail('every', e);
        this.steps = this.steps.filter((o) => o !== f);
      }
  }
  lit(dt: number) {
    this.m.lightParts(dt);
  }
  enter(from: string | null) {
    for (const f of this.entering) f(from);
  }
  leave() {
    this.held = false;
    for (const f of this.leaving) f();
  }

  dispose() {
    if (this.gone) return;
    this.gone = true;
    this.breaths = [];
    const society = societyOf(this.game);
    // Handing the lists back first means there is one way to take a room apart, not two.
    this.sleep();
    if (this.ready) this.world.count(this);
    for (const f of this.offs)
      try {
        f();
      } catch (e) {
        this.fail('off', e);
      }
    for (const e of [...this.crowd, ...this.things.all, ...this.things.waiting]) {
      e.gone = true;
      e.dispose?.();
      e.node.removeFromParent();
    }
    this.crowd = [];
    this.things.all = this.things.waiting = [];
    society.forget(this.box);
    this.solids.clear();
    this.chunk?.geometry.dispose();
    this.m.dispose();
  }
}
const within = <A>(what: Promise<A>, seconds: number, why: string) =>
  new Promise<A>((yes, no) => {
    const bell = setTimeout(() => no(new Error(why)), seconds * 1000);
    what.then(yes, no).finally(() => clearTimeout(bell));
  });
