/**
 * Things that gadgets and implants leave standing in the world for a few seconds, and the tricks they share.
 * A Thing pops in, does something every step, shrinks away, and is always cleared when the floor changes.
 */
import type * as THREE from 'three';
import { clamp, dist, easeIn, easeOutBack } from '../core/math';
import type { Burst, Body, Foe, Game } from '../core/types';
import type { Shape } from '../look/mesh';
import { Rig, type RigModel } from '../look/rig';
import type { Stage } from '../look/stage';

/** Built on first use and kept. */
export const lazy = <T>(make: () => T): (() => T) => {
  let v: T | undefined;
  return () => (v ??= make());
};
/** A lone mesh whose geometry is shared by everyone who asks. Remove it from its parent when done; don't dispose it. */
export const stamp = (make: () => Shape): ((stage: Stage) => THREE.Object3D) => {
  let first: THREE.Mesh | null = null;
  return (stage) => {
    if (!first) first = stage.mesh(make());
    const m = first.clone();
    m.material = stage.matLoose;
    return m;
  };
};

export interface ThingSpec<K extends string = string> {
  model: RigModel<K>;
  x: number;
  z: number;
  yaw?: number;
  life: number;
  /** Seconds to pop in (default 0.2) and to shrink away (0.22). 0 = at once. */
  in?: number;
  out?: number;
  /** Every simulated step, after the rig is put back to rest. Move `th.x`, `th.y`, `th.node.*`. */
  step?(th: Thing<K>, dt: number): void;
  /** Time's up, but not when the floor goes. */
  end?(th: Thing<K>): void;
  /** Always runs, once, when it stops working. */
  clean?(th: Thing<K>): void;
}
export class Thing<K extends string = string> {
  readonly rig: Rig<K>;
  readonly node: Rig<K>['node'];
  x: number;
  z: number;
  y: number;
  yaw: number;
  /** Nose up or down, for things that lie along a slope. */
  pitch = 0;
  t = 0;
  life: number;
  private cleaned = false;
  constructor(
    readonly g: Game,
    readonly spec: ThingSpec<K>,
  ) {
    this.rig = new Rig(spec.model, g.stage);
    this.node = this.rig.node;
    this.x = spec.x;
    this.z = spec.z;
    this.y = g.land.heightAt(spec.x, spec.z);
    this.yaw = spec.yaw ?? 0;
    this.life = spec.life;
    g.stage.scene.add(this.rig.object);
    this.draw(0);
  }
  /** Stop now, with the usual ending. */
  finish(): void {
    this.life = Math.min(this.life, this.t);
  }
  /** Returns false once it has gone. */
  step(dt: number): boolean {
    const was = this.t;
    this.t += dt;
    this.rig.reset();
    if (was < this.life) this.spec.step?.(this, dt);
    // finish() may have come from outside, between steps
    if (!this.cleaned && this.t >= this.life) {
      this.spec.end?.(this);
      this.clean();
    }
    if (this.t >= this.life + (this.spec.out ?? 0.22)) {
      this.drop();
      return false;
    }
    this.draw(dt);
    return true;
  }
  private draw(dt: number): void {
    const o = this.rig.object;
    const a = this.spec.in ?? 0.2;
    const b = this.spec.out ?? 0.22;
    const up = a ? easeOutBack(clamp(this.t / a, 0, 1)) : 1;
    const gone = this.t > this.life && b ? clamp((this.t - this.life) / b, 0, 1) : 0;
    o.position.set(this.x, this.y, this.z);
    o.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    const k = Math.max(0.02, up * (1 - easeIn(gone)));
    // tall and thin on the way in, flat and wide on the way out
    o.scale.set(Math.max(0.02, k * (0.7 + 0.3 * up) * (1 + gone * 0.25)), k, Math.max(0.02, k * (0.7 + 0.3 * up) * (1 + gone * 0.25)));
    this.rig.gone(gone > 0.4 ? (gone - 0.4) * 1.4 : 0);
    this.rig.update(dt);
  }
  clean(): void {
    if (this.cleaned) return;
    this.cleaned = true;
    this.spec.clean?.(this);
  }
  drop(): void {
    this.clean();
    this.rig.dispose();
  }
}

interface Job {
  t: number;
  life: number;
  step(k: number, dt: number): void;
  end?(): void;
}
const EPS = 1e-5;

class Yard {
  things: Thing[] = [];
  jobs: Job[] = [];
  memo = new Map<string, unknown>();
  private on = 0;
  private last = 0;
  private land: Game['land'];
  constructor(private g: Game) {
    this.land = g.land;
    g.bus.on('floor', () => this.clear());
  }
  /** The simulation calls us back every step for as long as there's anything to move. */
  wake(): void {
    if (this.g.land !== this.land) this.clear();
    if (this.on) return;
    this.last = this.g.time;
    const me = (this.on = Math.random() || 1);
    const tick = () => {
      if (this.on !== me) return;
      if (this.g.land !== this.land) return this.clear();
      const dt = Math.min(0.1, this.g.time - this.last);
      this.last = this.g.time;
      for (const j of this.jobs.slice()) {
        j.t += dt;
        j.step(Math.min(1, j.t / j.life), dt);
        if (j.t >= j.life) {
          this.jobs.splice(this.jobs.indexOf(j), 1);
          j.end?.();
        }
      }
      for (const th of this.things.slice()) if (!th.step(dt)) this.things.splice(this.things.indexOf(th), 1);
      if (this.things.length || this.jobs.length) this.g.after(EPS, tick);
      else this.on = 0;
    };
    this.g.after(EPS, tick);
  }
  clear(): void {
    this.on = 0;
    this.land = this.g.land;
    for (const th of this.things.splice(0)) th.drop();
    for (const j of this.jobs.splice(0)) j.end?.();
  }
}
const yards = new WeakMap<Game, Yard>();
const yard = (g: Game): Yard => {
  let y = yards.get(g);
  if (!y) yards.set(g, (y = new Yard(g)));
  return y;
};

export function put<K extends string>(g: Game, spec: ThingSpec<K>): Thing<K> {
  const y = yard(g);
  y.wake();
  const th = new Thing(g, spec);
  y.things.push(th as unknown as Thing);
  return th;
}
/** Run `step(k)` with k going 0 to 1 over some seconds of simulated time. `end` runs even if the floor changes. */
export function play(g: Game, seconds: number, step: (k: number, dt: number) => void, end?: () => void): void {
  const y = yard(g);
  y.wake();
  y.jobs.push({ t: 0, life: seconds, step, end });
}
/** Something remembered for the whole session, so taking kit off and on again can't reset it. */
export function memo<T>(g: Game, key: string, make: () => T): T {
  const m = yard(g).memo;
  if (!m.has(key)) m.set(key, make());
  return m.get(key) as T;
}
/** For tests: how many things are standing. */
export const standing = (g: Game): number => yard(g).things.length;

// ───────────────────────────── on foes ─────────────────────────────

/** Can be thrown about: not a boss, not bolted down. */
export const loose = (f: Foe): boolean => f.def.role !== 'boss' && f.def.mass !== Infinity;

/** Swap how a foe thinks for a while. Returns the way back. Safe to stack. */
export function possess(f: Foe, think: (base: Foe['def']) => Foe['def']['think']): () => void {
  const was = f.def;
  const mine = Object.create(was) as Foe['def'];
  const other = think(was);
  let live = true;
  mine.think = (q, g, dt) => (live ? other(q, g, dt) : was.think(q, g, dt));
  f.def = mine;
  return () => {
    live = false;
    if (f.def === mine) f.def = was;
  };
}

export interface Lure {
  /** Foes within `r` now go for the bait instead of the hero. Bosses know better. */
  call(r: number): void;
  end(): void;
}
/** Bait that foes believe is the hero. They see it, chase it and hit it with everything they have. */
export function lure(g: Game, bait: { x: number; z: number; r?: number; h?: number }, struck: (share: number, dx: number, dz: number) => void): Lure {
  const y = g.land.heightAt(bait.x, bait.z);
  const status: Body['status'] = { damp: 0, dizzy: 0, live: 0, rusty: 0 };
  const hero = Object.assign(Object.create(g.hero) as Game['hero'], { x: bait.x, z: bait.z, y, vx: 0, vz: 0, kx: 0, kz: 0, r: bait.r ?? 0.36, h: bait.h ?? 1.7, dead: false, act: 'free' as const, safe: 0, status });
  const own: Record<string, unknown> = {
    hero,
    hurtHero(share: number, _from: Foe | null, dx: number, dz: number) {
      struck(share, dx, dz);
      return true;
    },
  };
  // these ask where the hero is, so they have to be asked through the disguise
  const asked = new Set(['heroIn', 'heroInFan', 'heroInLane', 'route', 'blast']);
  const fake: Game = new Proxy(g, {
    get(t, p) {
      if (typeof p === 'string' && p in own) return own[p];
      const v = Reflect.get(t, p, t) as unknown;
      if (typeof v !== 'function' || Object.hasOwn(t, p)) return v;
      return (own[p as string] = (v as (...a: unknown[]) => unknown).bind(asked.has(p as string) ? fake : t));
    },
  });
  const held = new Map<Foe, () => void>();
  return {
    call(r) {
      for (const f of g.foesIn(bait.x, bait.z, r)) {
        if (held.has(f) || f.def.role === 'boss') continue;
        f.awake = true;
        held.set(f, possess(f, (base) => (q, _g, dt) => base.think(q, fake, dt)));
      }
      // nothing walks through it
      for (const f of held.keys()) {
        if (f.dead || f.away || !loose(f)) continue;
        const d = dist(f.x, f.z, bait.x, bait.z) || 0.01;
        const gap = f.r + hero.r - d;
        if (gap > 0) {
          f.x += ((f.x - bait.x) / d) * gap;
          f.z += ((f.z - bait.z) / d) * gap;
        }
      }
      for (const s of g.shots) {
        if (s.from !== 'foe' || s.dead || s.y > g.land.heightAt(s.x, s.z) + 2.2 || dist(s.x, s.z, bait.x, bait.z) > hero.r + s.r) continue;
        const v = Math.hypot(s.vx, s.vz) || 1;
        s.dead = true;
        s.splash = 0;
        struck(s.dmg, s.vx / v, s.vz / v);
      }
    },
    end() {
      held.forEach((back) => back());
      held.clear();
    },
  };
}

/** Feet in the air for a moment. Looks only; use afflict() to keep it down. */
export function tumble(g: Game, f: Foe, seconds = 0.55, turns = 0.25): void {
  const o = f.view.object;
  play(g, seconds, (k) => {
    o.rotation.x = turns >= 1 ? -k * turns * Math.PI * 2 : -Math.sin(Math.min(1, k * 1.15) * Math.PI) * turns * Math.PI * 2;
  }, () => (o.rotation.x = 0));
}
/** Slide a foe so it stops about `d` metres along (dx, dz). Heavy ones go less far. */
export function shove(f: Foe, dx: number, dz: number, d: number): void {
  if (!loose(f)) return;
  const k = d / 0.11 / Math.max(1, f.def.mass * 0.45);
  f.kx = dx * k;
  f.kz = dz * k;
}

/** What hurtFoe will multiply by, so extra damage comes out as the number on the label. */
const soaks = (f: Foe): number => (f.status.rusty > 0 ? 1.3 : 1) * (f.hyped > 0 ? 0.6 : 1) * (f.quirks.includes('padded') ? 0.65 : 1);

interface Pool { due: number; on: Map<Foe, { n: number; dx: number; dz: number }> }
/**
 * Extra damage on top of a blow. Everything added during one step lands together on the next, as one number,
 * and as 'implant' damage, which no hook answers.
 */
export function extra(g: Game, f: Foe, amount: number, dx = 0, dz = 0): void {
  if (f.dead || !(amount > 0)) return;
  const pool = memo<Pool>(g, 'extra', () => ({ due: -1, on: new Map() }));
  const was = pool.on.get(f);
  if (was) was.n += amount;
  else pool.on.set(f, { n: amount, dx, dz });
  if (pool.due >= g.time - 0.2) return;
  pool.due = g.time;
  g.after(EPS, () => {
    pool.due = -1;
    const all = [...pool.on];
    pool.on.clear();
    for (const [q, e] of all) if (!q.dead && !q.away && g.foes.includes(q)) g.hurtFoe(q, e.n / soaks(q), e.dx, e.dz, { via: 'implant', push: 0 });
  });
}

/** How far above the floor under it something is. Floors climb, so a bare height means nothing. */
export const over = (g: Game, p: { x: number; y: number; z: number }): number => p.y - g.land.heightAt(p.x, p.z);
/** A burst `up` metres above whatever floor is there. */
export function puff(g: Game, kind: Burst, x: number, up: number, z: number, o?: Parameters<Game['fx']['burst']>[4]): void {
  g.fx.burst(kind, x, g.land.heightAt(x, z) + up, z, o);
}

/** A crooked spark between two points. */
export function arc(g: Game, ax: number, ay: number, az: number, bx: number, by: number, bz: number, color = 0x9fe8ff, width = 0.07): void {
  const r = () => (Math.random() - 0.5) * 0.7;
  const p = [ax + (bx - ax) * 0.35 + r(), ay + (by - ay) * 0.35 + r() * 0.6, az + (bz - az) * 0.35 + r()];
  const q = [ax + (bx - ax) * 0.7 + r(), ay + (by - ay) * 0.7 + r() * 0.6, az + (bz - az) * 0.7 + r()];
  g.fx.beam(ax, ay, az, p[0], p[1], p[2], color, 0.16, width);
  g.fx.beam(p[0], p[1], p[2], q[0], q[1], q[2], color, 0.16, width);
  g.fx.beam(q[0], q[1], q[2], bx, by, bz, color, 0.16, width);
}

/** A free place to stand something, `d` metres from the hero along a yaw. */
export function ahead(g: Game, d: number, yaw = g.hero.aimYaw, r = 0.5): { x: number; z: number } {
  const h = g.hero;
  const dx = Math.sin(yaw);
  const dz = Math.cos(yaw);
  const free = Math.max(0, g.land.ray(h.x, h.z, dx, dz, d + r) - r);
  const p = { x: h.x + dx * Math.min(d, free), z: h.z + dz * Math.min(d, free) };
  g.land.collide(p, r * 0.6);
  return p;
}
