/**
 * The world as the hero walks through it. Rooms are wanted, made, raised, woken, put to sleep and taken down here; what one room is
 * made of is room.ts's business, what joins two of them is doors.ts's, and who does the heavy work is works.ts's.
 *
 *  - Wanted: the hero's room, all one door away, and those behind an opening one can see through. The nearest to the hero's way first.
 *  - The main thread's part is cut in slices of a few milliseconds between frames. Doors wait for whole rooms, so nothing ever pops in.
 *  - Awake: the hero's room and what an open door shows. Everything else is neither drawn nor simulated.
 */
import * as T from 'three';
import { blind } from '../game/blind';
import type { Loom } from '../game/game';
import type { Area, Entity, Move, Palette, Species, V3 } from '../game/types';
import { thing } from '../game/registry';
import { hazeOf, mists, tintAir } from '../look/air';
import { shelter, type Den } from '../sim/goods/places';
import { rest } from '../sim/rest';
import { societyOf } from '../fauna/society';
import { made } from '../fauna/fauna';
import { Atlas } from './atlas';
import { airy, Door, long } from './doors';
import { Life } from './life';
import { met } from './need';
import { regions } from './plan';
import { Site, type Work } from './room';
import { atlas as everywhere } from './shapes';
import type { DoorPlan, Outside } from './types';
import { Works } from './works';

/** Seconds a room stays up after the last time anybody needed it. */
const LINGER = 25;
/** Rooms standing at once, wanted or not, before those that aren't are taken down early. */
const MANY = 11;
/** How far into the next room one must be to have left this one. */
const SILL = 0.5;
/** Over the edge, beside every doorway: metres down before it is over. Enough to see where one fell, and never as far as somebody's roof. */
const LOST = 8;
/** And that far where one comes down inside another room, by a gap or an open side, for whoever dared to jump there. From higher up it is only somebody's chimney. */
const LEAP = 40;
/** Metres under the top of a closed room's box: whoever stands there stands on its roof or its rafters. */
const ROOF = 2.5;
/** Holding on is as good as standing. */
const HELD: readonly Move[] = ['ledge', 'pole', 'swing', 'swim'];
/** Further than this in one step nobody has walked: they have been set down there. */
const SET = 3;
const v = new T.Vector3(),
  q = new T.Vector3();

interface Job {
  work: Work;
  wait: boolean;
}

export class World {
  readonly game: Loom;
  readonly atlas: Atlas;
  readonly works: Works;
  sites = new Map<string, Site>();
  doors = new Map<string, Door>();
  here: Site | null = null;
  /** Which room a thing belongs to. Things nobody put here belong where they lie. */
  owner = new WeakMap<Entity, Site>();
  /** Who lives where, and what becomes of them when nobody is there. */
  readonly life: Life;
  /** Movers and lamps of doors and lifts, which belong to no room. */
  fixed = new WeakSet<object>();
  /** The palette of the moment, in between two while the hero has just stepped over. */
  mood: Palette;
  /** Milliseconds a frame may spend on rooms. */
  slice = 5;
  /** Leave every step in the browser's own timeline: `shot.mjs --stalls` and the profiler show them. */
  marked = new URLSearchParams(location.hash.split('?')[1] ?? '').has('debug');
  /** Behind a loading screen: as much at a time as still lets the bar move. */
  hurry = false;
  /** The longest single steps so far, for the reports. */
  slow: { room: string; step: string; ms: number }[] = [];
  /** Numbers for tests and the workbench. */
  stats = { raised: 0, dropped: 0, worst: 0 };
  private jobs = new Map<Site, Job>();
  private wanted: string[] = [];
  /** Where a loading screen or a lift is going. */
  private bound: string | null = null;
  private riding: string | null = null;
  /** The rest of the world, seen from far (world/vistas.ts). */
  outside: Outside | null = null;
  /** Stops whoever is still drawing it. */
  private unwanted = new AbortController();
  private building: Generator<void, void> | null = null;
  private discardSamples?: () => void;
  private real = '';
  private expected: string | null = null;
  private look_ = 0;
  private minded = 0;
  private pumped = 0;
  private from: Palette;
  /** Where the air is on its way to, and how much of the way it has come: 0..1. */
  to: Palette;
  way = 1;
  private turned = 1;
  private easing = 1.1;
  private timer: ReturnType<typeof setInterval>;
  private tiny = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType });
  private stage = new T.Scene();
  private frustum = new T.Frustum();
  private gone = false;
  private unhook: () => void;

  /** `proof`: with the engine's own test rooms (world/plan/proof.ts). */
  constructor(game: Loom, proof = false) {
    this.game = game;
    this.works = new Works(() => Object.keys(game.save.events).filter((k) => game.save.events[k]));
    this.unhook = game.bus.on('flag', () => {
      for (const s of this.sites.values()) {
        if (this.works.stale(s)) this.retire(s.id);
        const next = s.paletteNow();
        if (next === s.palette) continue;
        // The walls keep their light until the room is made again, but the air changes before the hero's eyes.
        s.palette = s.area.palette = next;
        if (s === this.here) this.turn(s, false, s.placed.plan.turns ?? 5);
      }
    });
    this.atlas = proof ? everywhere : new Atlas(regions);
    this.mood = this.from = this.to = game.area?.palette ?? this.atlasPalette();
    this.life = new Life(this);
    mists.length = 0;
    // Frames stop when a tab is hidden or a test holds them; rooms on their way should still arrive.
    this.timer = setInterval(() => {
      if (performance.now() - this.pumped > 60) this.work(12);
    }, 40);
    this.stage.matrixWorldAutoUpdate = false;
  }
  private atlasPalette(): Palette {
    return { fog: 0x8fac88, fogNear: 8, fogFar: 80, skyTop: 0x4f7464, skyLow: 0xa9c29b, cloud: 0xd8dcc0, far: 0x8fac88, sun: 0xffe2b0, sunDir: [0.4, 0.8, 0.3], sunPower: 1, ambient: 0x8f9a86, ground: 0x6a5c48, shadow: 0x2c3a38, accent: 0xd8b060 };
  }

  /* ---------- who is where ---------- */

  /** Has this room been given its place in the world? */
  stands(id: string) {
    const plan = this.atlas.rooms.get(id)?.plan;
    return !!plan?.at && !!plan.size;
  }
  /** The finished room a point is in. */
  home(p: V3): Site | null {
    if (this.here?.contains(p)) return this.here;
    for (const s of this.sites.values()) if (s.ready && s.contains(p)) return s;
    return null;
  }
  /** The rules at a point: is it sheltered, where is its floor. */
  areaAt(p: V3): Area {
    return this.home(p)?.area ?? this.game.area;
  }
  /** Which room takes this along when it goes to sleep. Null: nobody, it is the hero's or a pin. */
  belongs(e: Entity): Site | null {
    if (e === this.game.player || e.carriedBy || e.tags.has('pin')) return null;
    const own = this.owner.get(e) ?? null,
      roams = !!e.carry || e.tags.has('creature') || e.tags.has('pickup');
    if (own && !roams) return own;
    return this.home(e.pos) ?? own;
  }

  /* ---------- making them ---------- */

  /** Called once a frame. Does a few milliseconds of whatever is most wanted. */
  work(budget = this.slice) {
    const t0 = performance.now(),
      { fresh } = this.works;
    if (this.gone) return;
    this.pumped = t0;
    if (t0 - this.minded > 2000) {
      this.minded = t0;
      this.works.mind();
    }
    for (const s of this.jobs.keys()) s.inhale();
    while (fresh.length && performance.now() - t0 < budget) this.game.renderer.initTexture(fresh.shift()!);
    this.start();
    while (performance.now() - t0 < budget) {
      const next = this.pick();
      if (!next) {
        // A step that took no time is one that waits for a painted sheet: it can wait for the next frame.
        if (this.building && this.view() > 0.2) continue;
        break;
      }
      const [site, job] = next,
        t = performance.now();
      let r: IteratorResult<Promise<unknown> | void, void>;
      try {
        r = job.work.next();
      } catch (e) {
        // `raise` looks after its own trouble, so this is ours. The room must still open, or its doors would never.
        site.fail('raising', e);
        site.ready = true;
        r = { done: true, value: undefined };
      }
      this.time(site.id, site.step, performance.now() - t);
      if (r.done) {
        this.jobs.delete(site);
        if (!site.gone) this.stats.raised++;
        this.look_ = 0;
      } else if (r.value) {
        job.wait = true;
        void r.value.then(
          () => (job.wait = false),
          () => (job.wait = false),
        );
      }
    }
  }
  /** One piece of the far view, when no room is waiting. */
  private view() {
    const t = performance.now();
    try {
      if (this.building!.next().done) this.building = null;
    } catch (e) {
      console.error('underloom: world/vistas.ts failed, so there is no far view.', e);
      this.building = null;
    }
    const ms = performance.now() - t;
    this.time('outside', 'vistas', ms);
    return ms;
  }
  /** Compile alongside the first room. Read the logs before leaving the loading screen. */
  private async warmOutside() {
    const v = await import('./vistas');
    if (this.gone) return null;
    const drawn = v.sent(this.atlas === everywhere, this.works.alone, this.unwanted.signal);
    const { group, parts, ink } = v.samples();
    this.discardSamples = () => {
      ink.uniforms.uReal.value.dispose();
      for (const m of [ink.solid, ink.halo, ink.veil, ink.lake]) m.dispose();
    };
    try {
      await this.compile(group);
      if (!this.gone) this.peek(group);
    } finally {
      for (const g of parts) g.dispose();
    }
    return v.makeOutside(this.game, this.atlas, drawn, ink);
  }
  /** Built, then drawn once out of sight, thing by thing: all at once would hold up the first doorway it is seen through. */
  private *makeView(making: Generator<void, Outside>): Generator<void, void> {
    const view = yield* making;
    for (const o of view.loads ?? []) {
      yield* this.next();
      if (this.gone) return;
      if (typeof o === 'function') o(this.game.renderer);
      else this.peek(o);
    }
    view.loads = undefined;
    this.prepareView(view);
    for (const o of [...view.group.children]) {
      yield* this.next();
      if (this.gone) return;
      const { visible } = o;
      o.visible = true;
      this.peek(o);
      o.visible = visible;
    }
  }
  /** One of them in every picture. The card's own process takes them out of a pipe of so many megabytes, and when that is full this side waits. */
  private *next(): Generator<void, void> {
    yield;
    for (const { pumped } = this; pumped === this.pumped && !this.hurry; ) yield;
  }
  private prepareView(view: Outside) {
    this.discardSamples = undefined; // The view now owns the materials.
    this.outside = view;
    view.group.visible = false;
    view.group.updateMatrixWorld(true);
    this.game.scene.add(view.group);
    this.real = '';
  }
  /** Both peek and the game draw into a render target. Compiling for the screen
   * prepares a different colour conversion and leaves the real draw to stall. */
  compile(group: T.Object3D) {
    const { renderer, camera, scene } = this.game,
      was = renderer.getRenderTarget();
    renderer.setRenderTarget(this.tiny);
    try {
      return renderer.compileAsync(group, camera, scene);
    } finally {
      renderer.setRenderTarget(was);
    }
  }
  /** Look at what is wanted at once, not in a quarter of a second. */
  soon() {
    this.look_ = 0;
  }
  /** What it was made from has changed: take it down when nobody can see it, and make it again if it is still wanted. */
  retire(id: string) {
    const s = this.sites.get(id);
    if (!s) return;
    s.stale = true;
    this.soon();
  }
  /** Keeps the longest steps, and says so when one held up the game. */
  time(room: string, step: string, ms: number) {
    this.stats.worst = this.hurry ? this.stats.worst : Math.max(this.stats.worst, ms);
    if (ms > 1.5 && this.marked) performance.measure(`${room}: ${step}`, { start: performance.now() - ms, duration: ms });
    if (ms < 9) return;
    this.slow.push({ room, step, ms: Math.round(ms) });
    this.slow.sort((a, b) => b.ms - a.ms).splice(24);
  }
  /** Is everything the hero may want next standing? */
  get idle() {
    return !this.jobs.size && this.wanted.every((id) => this.sites.has(id) || this.later.has(id));
  }
  private pick(): [Site, Job] | null {
    for (const id of this.wanted) {
      const s = this.sites.get(id),
        job = s && this.jobs.get(s);
      if (job && !job.wait) return [s, job];
    }
    // Something half made that nobody wants any more is finished all the same, but last.
    for (const [s, job] of this.jobs) if (!job.wait) return [s, job];
    return null;
  }
  /** Begin on wanted rooms whose shape has come in. */
  private start() {
    if (this.jobs.size > 2) return;
    for (const id of this.wanted) {
      if (this.sites.has(id) || this.later.has(id)) continue;
      const shaped = this.works.get(id);
      if (!shaped) continue;
      const placed = this.atlas.rooms.get(id)!,
        site = new Site(this, placed);
      // At once, not when its turn comes: something may happen in between.
      site.asked = shaped.asked;
      this.sites.set(id, site);
      if (this.here && placed.region.id !== this.here.area.region) this.game.sound.near?.(placed.region.id);
      this.jobs.set(site, { work: site.raise(shaped), wait: false });
      return;
    }
  }
  /** Shape them, but don't raise them yet: the far ends of lifts. */
  private later = new Set<string>();

  /** What the hero may want next, most urgent first. */
  private wish() {
    const { here, game, atlas } = this,
      score = new Map<string, number>(),
      want = (id: string, n: number) => {
        if (this.stands(id) && n < (score.get(id) ?? Infinity)) score.set(id, n);
      };
    this.later.clear();
    if (this.bound) {
      want(this.bound, -9);
      for (const d of atlas.rooms.get(this.bound)!.doors) if (airy(d)) want(atlas.across(d, this.bound), 0);
    }
    if (this.riding) want(this.riding, -8);
    if (this.expected) want(this.expected, -6);
    // Where they'd wake is always there, or dying would take as long as the walk did.
    else if (game.save.bedRoom && !this.bound) want(game.save.bedRoom, 600);
    if (here && !this.bound) {
      const { pos, vel } = game.player,
        pace = Math.hypot(vel.x, vel.z);
      want(here.id, -7);
      for (const id of here.shown) want(id, 300);
      for (const d of here.placed.doors) {
        const other = atlas.across(d, here.id);
        if (!this.stands(other)) continue;
        q.set(...atlas.sill(d, here.id)!.at);
        const far = v.copy(q).sub(pos).length(),
          // Running at a door makes it nearer, running away from it further.
          sure = far * (pace > 1 ? 1 - (0.45 * (v.x * vel.x + v.z * vel.z)) / (Math.max(0.5, far) * pace) : 1);
        if (this.shut(d, here.id)) continue;
        if ((d.kind === 'lift' || long(d)) && far > 9 && other !== this.riding) {
          if (!score.has(other)) this.later.add(other);
          want(other, 400 + far);
          continue;
        }
        this.later.delete(other);
        want(other, sure);
        for (const e of atlas.rooms.get(other)!.doors) {
          const next = atlas.across(e, other);
          if (next === here.id || e.kind === 'lift' || long(e) || this.shut(e, other)) continue;
          // Seen through an opening, or an opening that would still be shut when its room is.
          if (airy(d)) want(next, 60 + sure);
          else if (airy(e)) want(next, 200 + sure);
        }
      }
    }
    this.wanted = [...score].sort((a, b) => a[1] - b[1]).map(([id]) => id);
    const now = performance.now();
    this.renew();
    for (const s of this.sites.values()) {
      // Never the one the hero is in: they would stand on a floor that has just been taken down.
      if (s.stale && s.ready && !s.awake && !s.group.visible && s !== here) {
        this.drop(s);
        this.soon();
        break;
      }
      if (score.has(s.id) || s === here) s.idle = now;
      else if (!s.awake && (now - s.idle > LINGER * 1000 || (this.sites.size > MANY && now - s.idle > 4000))) {
        this.drop(s);
        // One a time: taking a room apart costs a little as well.
        break;
      }
    }
    // After those that are out of date have gone: `arrive` asks only once, and would wait for ever for a room that was dropped behind its back.
    this.works.want(this.wanted.filter((id) => this.sites.get(id)?.stale ?? true));
  }
  /**
   * Through open arches a whole region is awake at once, and stays so while the hero walks about in it: what is out of date there would never fall asleep, and never
   * be made again. So one at a time, nearest first, once its new shape has come in. Its doors are down for as long as that takes; not in front of anybody's nose.
   */
  private renew() {
    if (this.jobs.size || this.bound) return;
    for (const id of this.wanted) {
      const s = this.sites.get(id);
      if (!s?.stale || !s.ready || !s.awake || s === this.here || s.held || !this.works.get(id)) continue;
      const near = Math.min(...s.placed.doors.map((d) => this.doors.get(d.id)?.shutters[0].distance(this.game.player.pos) ?? 99));
      if (near < (s.group.visible ? 6 : 3)) continue;
      return this.drop(s);
    }
  }
  /** No way through, whatever the hero does next. */
  private shut(d: DoorPlan, from: string) {
    if (airy(d) || this.game.save.doors[d.id]) return false;
    if (d.kind === 'latch') return d.from !== from;
    if (d.kind === 'seal') return !met(d.needs, (t) => this.game.player.has(t));
    return !!this.doors.get(d.id)?.barred(from);
  }
  /** Its doors, before it is ready. A room's half of a door is the room's; the door itself is shared. */
  *hang(site: Site): Work {
    for (const d of site.placed.doors) {
      if (!d.at || !d.face) continue;
      let door = this.doors.get(d.id);
      if (!door) this.doors.set(d.id, (door = new Door(this, d)));
      door.fit(site);
      yield;
    }
  }
  private drop(site: Site) {
    const t = performance.now();
    this.sites.delete(site.id);
    this.jobs.delete(site);
    site.dispose();
    for (const [id, d] of this.doors)
      if (!d.ends.some((e) => this.sites.has(e.room))) {
        d.dispose();
        this.doors.delete(id);
      }
    this.stats.dropped++;
    this.time(site.id, 'taking down', performance.now() - t);
  }
  /** Draw one thing where nobody sees it, so that its program and buffers are on the card before they are needed. */
  peek(o: T.Object3D) {
    const { renderer, camera } = this.game,
      home = o.parent,
      place = home?.children.indexOf(o) ?? -1,
      culled: T.Object3D[] = [];
    o.traverse((c) => {
      if (c.frustumCulled) culled.push(c);
      c.frustumCulled = false;
    });
    const was = renderer.getRenderTarget();
    // Not `add`: that would take it out of its room for good.
    this.stage.children = [o];
    renderer.setRenderTarget(this.tiny);
    renderer.render(this.stage, camera);
    renderer.setRenderTarget(was);
    this.stage.children = [];
    for (const c of culled) c.frustumCulled = true;
    if (home && home.children[place] !== o) home.add(o);
  }

  /* ---------- going about ---------- */

  /**
   * Put the hero down in a room, wherever it is: `spot` is a door's id, a bed's, 'bed', 'start', or a spawn of the room's own.
   * Resolves when they can move. Behind a fade or a loading screen, please. `patience`: milliseconds to wait for what is behind its arches.
   */
  async arrive(id: string, spot = 'start', patience = 6000) {
    const { game } = this,
      placed = this.atlas.rooms.get(id);
    if (!placed) throw new Error(`There is no room '${id}'. Rooms are called region.room, as in world/plan`);
    if (!this.stands(id)) throw new Error(`Room '${id}' has no place in the world yet (world/plan/places.ts)`);
    this.hurry = true;
    this.bound = id;
    this.wish();
    const far = !this.here && !blind ? this.warmOutside().catch((e) => {
      console.error('underloom: could not prepare the far view', e);
      return null;
    }) : null;
    const until = async (done: () => boolean, share: [number, number], most: number) => {
      const t0 = performance.now();
      for (let n = 0; !done() && performance.now() - t0 < most && !this.gone && !game.signal.aborted; n++) {
        this.work(24);
        game.onProgress?.(placed.region.title, share[0] + (share[1] - share[0]) * (1 - Math.exp(-(performance.now() - t0) / 1800)));
        await new Promise((r) => setTimeout(r));
      }
    };
    const ready = (room: string) => !this.stands(room) || !!this.sites.get(room)?.ready;
    await until(() => ready(id), [0, 0.8], 90_000);
    // What can be seen from the first step on. It needn't be there, but it would be a pity.
    await until(() => placed.doors.every((d) => !airy(d) || ready(this.atlas.across(d, id))), [0.8, 1], patience);
    const making = await far;
    if (making) this.building = this.makeView(making);
    // Where the world outside can be seen, it has to be there at the first look: without it the road hangs over bare sky.
    if (this.sites.get(id)?.far || placed.plan.open) {
      this.works.prepare(); // it is dressed in sheets the workers paint
      const all = () => {
        for (const t = performance.now(); this.building && performance.now() - t < 30; ) this.view();
        return !this.building;
      };
      await until(all, [0.9, 1], 10_000);
    }
    this.hurry = false;
    this.bound = null;
    if (this.gone || game.signal.aborted) return;
    const site = this.sites.get(id)!,
      spawn = site.area.spawns[spot] ?? site.area.spawns.start;
    if (!site.area.spawns[spot] && spot !== 'bed') console.warn(`underloom: ${id} has no place called '${spot}'. It has: ${Object.keys(site.area.spawns).join(', ')}`);
    this.enter(site, null);
    for (let i = 0; i < 2; i++) {
      this.rouse();
      for (const d of this.doors.values()) {
        d.update(0);
        if (d.airy && d.ends.every((e) => this.sites.get(e.room)?.ready)) d.shutters[0].snap(1);
      }
    }
    game.solids.tick(1 / 60);
    game.player.place(spawn.pos, spawn.yaw);
    game.rigging.reset(game);
    this.wish();
    this.works.prepare();
  }
  private enter(site: Site, from: Site | null) {
    const { game } = this,
      { save } = game,
      { id, placed } = site,
      was = this.here?.area.region;
    this.here?.leave();
    this.here = site;
    site.idle = performance.now();
    game.area = site.area;
    game.light.roofed = !placed.plan.open;
    const first = !save.seen[id],
      region = was !== placed.region.id;
    save.seen[id] = (save.seen[id] ?? 0) + 1;
    save.room = id;
    this.turn(site, !from);
    if (game.sound.place) game.sound.place({ region: placed.region.id, room: id, size: placed.plan.size!, open: placed.plan.open });
    else if (region) game.sound.area(site.area.ambience);
    if (from && !game.director?.on) {
      if (region) game.ui.title(placed.region.title, placed.region.subtitle);
      else game.ui.place?.(placed.plan.name);
    }
    game.bus.emit('room', { id, from: from?.id ?? null, first, region });
    site.enter(from?.id ?? null);
    this.look_ = 0;
  }
  /** The air of a room, as it is for whoever stands in it. `low` in a palette is measured from the room's own floor, but the air wants to know where that is. */
  tuned(site: Site): Palette {
    // Behind a window there is daylight, however dark the cellar.
    const palette: Palette = site.far && site.palette.out ? { ...site.palette, ...site.palette.out } : site.palette,
      base = site.box.min.y,
      // The hall is half a kilometre across. A room that looks out into it needs air to match.
      [fogNear, fogFar] = site.far ? (palette.vista ?? [Math.max(16, palette.fogNear * 2), Math.max(330, palette.fogFar * 2.6)]) : [palette.fogNear, palette.fogFar];
    return { ...palette, fogNear, fogFar, haze: hazeOf(palette, site.placed.region.id).getHex(), hazy: site.placed.plan.open ? 1 - (palette.blind ?? 0) : 0, low: palette.low ? { ...palette.low, y: palette.low.y + base } : { y: base - 7, color: -1, thickness: 0.75, soften: 26 } };
  }
  private turn(site: Site, now: boolean, seconds = 1.1) {
    this.easing = seconds;
    this.from = this.mood;
    this.to = this.tuned(site);
    this.turned = now ? 1 : 0;
    this.way = this.turned;
    if (now) this.paint((this.mood = this.to));
  }
  private paint(p: Palette) {
    tintAir(p);
    this.game.sky.set(p, false);
    this.game.light.tone(p);
  }
  /** Cloud, laid over whatever the air is like here: 0 none of it, 1 nothing else. */
  veil(p: Partial<Palette>, k: number) {
    if (k === this.veiled) return;
    this.veiled = k;
    this.cloud = p;
    this.air();
  }
  private veiled = 0;
  private cloud: Partial<Palette> = {};
  /** The air with that cloud in it. */
  private thick: Palette | null = null;
  /** What the country outside is seen through. A cloud that is `blind` hides it as well; any other leaves it alone. */
  private get abroad(): Palette {
    return this.veiled && this.cloud.blind && this.thick ? this.thick : this.mood;
  }
  private air() {
    const { veiled: k, mood } = this;
    this.thick = k ? blend(mood, { ...mood, ...this.cloud }, k * k * (3 - 2 * k)) : mood;
    this.paint(this.thick);
  }
  /** The car has been set down at its other end, with everybody in it. */
  carry(m: T.Matrix4, riders: Entity[], to: string) {
    const { game } = this,
      turn = Math.atan2(m.elements[8], m.elements[10]),
      site = this.sites.get(to)!;
    game.rigging.shift(m, turn);
    game.player.shift(m, turn);
    for (const e of riders) {
      e.pos.applyMatrix4(m);
      e.vel.transformDirection(m).multiplyScalar(e.vel.length());
      e.yaw += turn;
      e.node.position.copy(e.pos);
      if (!e.carriedBy && !e.tags.has('pin')) this.owner.set(e, site);
    }
    this.enter(site, this.here);
    this.rouse();
  }
  /** The hero is about to be taken to this room: have it ready before anything else. */
  expect(id: string | null) {
    this.expected = id && this.stands(id) ? id : null;
    this.look_ = 0;
  }
  /** Could one be there without waiting? The room, and the country round it. */
  stood(id: string) {
    return !!this.sites.get(id)?.ready && !this.building;
  }
  /** A lift is on its way there, or has arrived. */
  ride(to: string | null) {
    this.riding = to;
    this.look_ = 0;
  }

  /** One step of the simulation, before anything in the rooms moves. */
  step(dt: number) {
    const { here } = this;
    if (!here) return;
    this.cross(here);
    if ((this.look_ -= dt) <= 0) {
      this.look_ = 0.25;
      this.wish();
    }
    this.rouse();
    for (const d of this.doors.values()) d.update(dt);
    for (const s of this.sites.values()) if (s.awake) s.update(dt);
    this.life.update(dt);
    if (this.turned < 1) {
      this.turned = Math.min(1, this.turned + dt / this.easing);
      const k = this.turned * this.turned * (3 - 2 * this.turned);
      this.way = k;
      this.mood = this.turned < 1 ? blend(this.from, this.to, k) : this.to;
      this.air();
    }
  }
  /**
   * From one room into the next: by a doorway the two share, or by any gap somebody finds and lands on their feet beyond. Rooms that are awake stand all round this
   * one, above and below it as well, and whoever fell out of an open side came down on the roof of one of them and was in it, with no way in or out. So nobody enters
   * by a roof: a closed room only from the side and not on its rafters, an open one from above too. Whoever flies towards such a room
   * is let fly. Over every other edge there is one end: a little way down, and back up to where one last stood, for a stitch (player.ts).
   */
  private cross(here: Site) {
    const { player, director } = this.game,
      { pos } = player,
      set = this.last.distanceToSquared(pos) > SET * SET;
    const { y: was } = this.last;
    this.last.copy(pos);
    player.guest = false;
    if (here.contains(pos)) {
      this.edge = this.inside = null;
      player.astray = false;
      return;
    }
    if (set) this.edge = null;
    // The one they are in, or else the nearest: a floor that lies a hand below its room's box is still that room's. Asked only for the one they are in, a hero who
    // walked in without a jump had never arrived; the door shut behind them, the room went to sleep, and its floor with it.
    let next: Site | null = null;
    if (!here.contains(pos, SILL)) {
      let near = Math.min(2, here.box.distanceToPoint(pos));
      for (const s of this.sites.values()) {
        const far = s === here || !s.awake ? Infinity : s.box.distanceToPoint(pos);
        if (far < near) (next = s), (near = far);
      }
    }
    const to = next;
    // Fallen in through a lid, or in by the side?
    if (!to?.contains(pos, SILL)) this.inside = null;
    else if (this.inside?.site !== to) this.inside = { site: to, lid: !set && !to.placed.plan.open && was >= to.box.max.y };
    const top = (this.edge = Math.max(this.edge ?? pos.y, pos.y)),
      shared = here.placed.doors.map((d) => this.doors.get(d.id)).filter((d) => !!d),
      by = shared.filter((d) => d.fall?.on || d.spans(pos, 2)),
      open = !!to?.placed.plan.open,
      roof = !!to && !open && pos.y > to.box.max.y - ROOF,
      found = !!this.inside && !this.inside.lid && !(roof && player.grounded),
      footed = !roof && (player.grounded || HELD.includes(player.move)),
      // On the level a room may be entered from its fence as well; but not a closed one along its slates.
      level = !!to && !roof && player.grounded && top - pos.y < (open && here.placed.plan.open ? SET : 1);
    if (to && (set || director?.on || level || (found && footed && top - pos.y < LEAP) || by.some((d) => d.other(here.id) === to.id))) {
      this.edge = this.inside = null;
      player.astray = false;
      this.enter(to, here);
      if (player.vel.y < -3 && to.placed.doors.some((d) => d.kind === 'drop' && this.doors.get(d.id)?.other(to.id) === here.id)) this.game.sound.play('door.drop', pos);
      return;
    }
    const headed = found || (!player.grounded && !to?.contains(pos) && this.leads(here));
    // In a doorway, or on something of this room's that sticks out of it: nothing is lost. Nor is anybody who comes down to another room under an open hat.
    if (by.length || this.riding || director?.on || (headed && player.move === 'glide')) this.edge = pos.y;
    else if (top - pos.y > (headed ? LEAP : to && player.grounded ? 1 : LOST)) player.astray = true;
    else if (player.grounded) this.edge = pos.y;
    player.guest = headed && !player.astray;
  }
  /** In the open between two rooms: does the way they are flying lead into one that may be entered like that? Not through the lid of a closed one. */
  private leads(here: Site) {
    const { pos, vel } = this.game.player;
    this.course.set(pos, this.line.copy(vel).normalize());
    for (const s of this.sites.values()) {
      if (s === here || !s.awake) continue;
      const at = this.course.intersectBox(s.box, this.gate);
      if (at && at.distanceTo(pos) < LEAP && (s.placed.plan.open || at.y < s.box.max.y - ROOF)) return true;
    }
    return false;
  }
  private course = new T.Ray();
  private line = new T.Vector3();
  private gate = new T.Vector3();
  /** Where the hero was a step ago, and how high they have been since they left the room beside its doors. */
  private last = new T.Vector3();
  private edge: number | null = null;
  /** Which other room they are in without having entered it yet, and whether they came through its lid. */
  private inside: { site: Site; lid: boolean } | null = null;
  /** Whoever can be seen or walked to from here is awake; nobody else is. */
  private rouse() {
    if (!this.here) return;
    const seen = new Set([this.here]);
    let ring = [this.here];
    for (let depth = 0; depth < 3 && ring.length; depth++) {
      const next: Site[] = [];
      for (const s of ring)
        for (const d of s.placed.doors) {
          const door = this.doors.get(d.id),
            other = door?.ajar ? this.sites.get(door.other(s.id)) : null;
          if (!other?.ready || seen.has(other)) continue;
          seen.add(other);
          next.push(other);
        }
      ring = next;
    }
    // First those that wake: a thing on the sill then has somewhere to be.
    for (const s of seen) s.awake ? s.stand() : s.wake();
    for (const s of this.sites.values()) if (s.awake && !seen.has(s)) s.sleep();
  }
  /** Only rooms that a doorway in the picture leads to are drawn. */
  frame(camera: T.PerspectiveCamera) {
    const { here } = this;
    if (!here) return;
    this.frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const seen = new Set([here]),
      eye = this.home(camera.position);
    if (eye?.awake) seen.add(eye);
    for (const s of seen)
      for (const d of s.placed.doors) {
        const door = this.doors.get(d.id);
        if (!door?.ajar || door.veiled(camera.position)) continue;
        const other = this.sites.get(door.other(s.id));
        if (!other?.awake || seen.has(other)) continue;
        if (door.fall) {
          seen.add(other);
          continue;
        }
        const f = door.shutters[0];
        box.min.set(-f.wide / 2 - 0.4, -0.4, -1.2);
        box.max.set(f.wide / 2 + 0.4, f.high + 0.4, 1.2);
        if (this.frustum.intersectsBox(box.applyMatrix4(f.frame))) seen.add(other);
      }
    const pictures = new Set<string>();
    for (const s of seen) for (const id of s.shown) pictures.add(id);
    // From where you can see far, a yard that happens to be there is seen as it is, not as its likeness in the land.
    if (here.far)
      for (const s of this.sites.values())
        if (s.ready && s.placed.plan.open && !seen.has(s) && s.box.distanceToPoint(camera.position) < 120 && this.frustum.intersectsBox(s.box)) s.awake ? seen.add(s) : pictures.add(s.id);
    let far = false;
    for (const s of this.sites.values()) {
      if (s.awake) s.group.visible = seen.has(s) || pictures.has(s.id);
      else s.glimpse(pictures.has(s.id));
      if (s.group.visible && s.far) far = true;
    }
    const { outside } = this;
    if (!outside) return;
    // In the thick of it there is no country far off, once one is all the way in.
    if ((this.abroad.blind ?? 0) > 0.97) far = false;
    outside.group.visible = far;
    if (!far) return;
    outside.frame?.(this.frustum);
    const drawn = [...this.sites.values()].filter((s) => s.group.visible).map((s) => s.id),
      key = here.id + '|' + drawn.sort().join();
    if (key !== this.real) {
      this.real = key;
      outside.real(new Set(drawn), here.id, pictures);
    }
  }
  lit(dt: number) {
    for (const s of this.sites.values()) if (s.awake) s.lit(dt);
    // Shown or not: the first picture that has it in it must have today's air as well.
    this.outside?.update?.(dt, this.game.camera, this.abroad);
  }

  /* ---------- what rooms ask for ---------- */

  /** How many of each live here now: the plan's numbers, or what has become of them. */
  heads(id: string): Record<string, number> {
    return this.life.heads(id);
  }
  /** Write down who is left. */
  count(site: Site) {
    const now = this.heads(site.id),
      live = site.creatures().filter((c) => !c.dead && !this.life.apart.has(c));
    if (!Object.keys(now).length && !live.length) return;
    // Kinds nobody has made yet were never put in, so their number says nothing.
    for (const s of Object.keys(now)) if (made(s as Species)) now[s] = 0;
    for (const c of live) if (c.species) now[c.species] = (now[c.species] ?? 0) + 1;
    for (const [s, n] of Object.entries(this.life.due(site))) now[s] = Math.max(0, (now[s] ?? 0) + n);
    this.game.save.heads[site.id] = now;
  }
  bed(site: Site, at: V3, opts: { yaw?: number; out?: V3 | [number, number, number]; look?: boolean } = {}): Entity {
    const id = site.placed.plan.bed ?? 'bed',
      yaw = opts.yaw ?? 0,
      out = opts.out ? (Array.isArray(opts.out) ? site.p(...opts.out) : opts.out.clone()) : null;
    let e: Entity, step: V3;
    if (opts.look === false) {
      step = out ?? at.clone().add(v.set(Math.sin(yaw) * 1.4, 0.05, Math.cos(yaw) * 1.4));
      e = site.window.things.add({
        ...thing('bed', new T.Object3D(), ['interact'], at),
        radius: 0.6,
        height: 1,
        interact: { label: 'Sleep', radius: 1.8, use: (g) => void rest(g, at, { id, yaw, out: step }) },
        update() {},
      });
    } else {
      const den: Den = shelter(site.window, at, yaw, id);
      if (out) den.step.copy(out);
      step = den.step;
      e = den;
    }
    e.planned = id;
    this.owner.set(e, site);
    site.area.spawns[id] = site.area.spawns.bed = { pos: step, yaw };
    return e;
  }
  /** Everybody's numbers into the save, before it is written. */
  settle() {
    for (const s of this.sites.values()) if (s.ready) this.count(s);
  }

  dispose() {
    this.gone = true;
    clearInterval(this.timer);
    this.unwanted.abort();
    this.works.dispose();
    this.unhook();
    this.outside?.group.removeFromParent();
    this.outside?.dispose();
    this.discardSamples?.();
    this.here?.leave();
    this.here = null;
    for (const s of [...this.sites.values()]) this.drop(s);
    this.life.dispose();
    societyOf(this.game).grounds.clear();
    this.tiny.dispose();
    this.game.light.roofed = false;
  }
}
const m4 = new T.Matrix4(),
  box = new T.Box3();

const ca = new T.Color(),
  cb = new T.Color();
/** In between two palettes. Whatever has no in-between is the second one's. */
function blend(a: Palette, b: Palette, k: number): Palette {
  const n = (x: number, y: number) => x + (y - x) * k,
    mix = (x: number, y: number) => ca.setHex(x).lerp(cb.setHex(y), k).getHex();
  const out: Palette = { ...b };
  for (const key of ['fog', 'skyTop', 'skyLow', 'cloud', 'far', 'sun', 'ambient', 'ground', 'shadow', 'accent'] as const) out[key] = mix(a[key], b[key]);
  for (const key of ['fogNear', 'fogFar', 'sunPower'] as const) out[key] = n(a[key], b[key]);
  out.haze = mix(a.haze ?? a.fog, b.haze ?? b.fog);
  out.hazy = n(a.hazy ?? 0, b.hazy ?? 0);
  out.relief = n(a.relief ?? 0, b.relief ?? 0);
  out.blind = n(a.blind ?? 0, b.blind ?? 0);
  out.clear = n(a.clear ?? 0, b.clear ?? 0);
  out.grade = n(a.grade ?? 1, b.grade ?? 1);
  out.wan = n(a.wan ?? 0, b.wan ?? 0);
  out.sunDir = a.sunDir.map((x, i) => n(x, b.sunDir[i])) as Palette['sunDir'];
  const low = (p: Palette) => p.low ?? { y: -7, color: -1, thickness: 0, soften: 26 },
    la = low(a),
    lb = low(b),
    tone = (p: Palette, l: ReturnType<typeof low>) => (l.color < 0 ? ca.setHex(p.fog).lerp(cb.setHex(p.skyTop), 0.55).multiplyScalar(0.72).getHex() : l.color);
  const from = tone(a, la),
    to = tone(b, lb);
  out.low = { y: n(la.y, lb.y), color: mix(from, to), thickness: n(la.thickness, lb.thickness), soften: n(la.soften, lb.soften) };
  return out;
}
