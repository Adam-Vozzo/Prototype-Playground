/**
 * The rules of matter. Elements change the state of things, and a state can pass to a neighbour.
 * Nothing here knows what a crate or a Nib is, only what it is made of (`traits`) and what state it is in (`matter`).
 * Runs at 10 Hz whatever the frame rate.
 */
import * as T from 'three';
import type { Element, Entity, Game, Hit, HitKind, V3 } from '../game/types';
import type { Zone } from '../game/solids';
import type { Loom } from '../game/game';
import { root } from '../game/bus';
import type { Lamp } from '../look/light';
import { thing } from '../game/registry';
import { Skin } from '../look/materials';
import { Strokes } from './strokes';
import { blot } from './goods/blot';

const TICK = 0.1;
const LIMIT = { fires: 28, lamps: 8, puddles: 26, clouds: 7, chain: 16 };
/** How far flames reach: to things, and to anything that would have the sense to step back. */
const REACH = { thing: 1.15, hearth: 0.5, body: 0.22 };

/** Extra things a prop may tell the rules about itself. */
export interface Matterful extends Entity {
  /** Where its flames stand, in world space. Default: spread over its middle. */
  hearth?(out: V3): V3;
  /** Flame height, metres. Default from its size. */
  blaze?: number;
  /** It has burnt to the end. Default: gone. */
  burnt?(game: Game): void;
  /** Its fire was put out. */
  doused?(game: Game): void;
}
interface Fire {
  e: Matterful;
  left: number;
  lamp: Lamp | null;
  seed: number;
  bite: number;
  size: number;
}
export interface Puddle extends Entity {
  liquid: 'water' | 'oil';
  lasting: boolean;
}
interface Cloud extends Entity {
  zone: Zone;
}
interface Arc {
  a: V3;
  b: V3;
  t: number;
  seed: number;
}
/** A sheet that hides what is behind it: gauze. Half-extents along its own x and y. */
export interface Screen {
  mid: V3;
  yaw: number;
  half: number;
  tall: number;
  /** 0 once it is burnt or cut. */
  thick: number;
}

const flameHot = new T.Color(1.5, 1.35, 1.15),
  flameDim = new T.Color(1.05, 0.9, 0.8),
  haloFire = new T.Color(0xff9a4a),
  arcInk = new T.Color(1.3, 1.5, 1.4),
  haloArc = new T.Color(0x7fe0cf),
  steamInk = new T.Color();
const p = new T.Vector3(),
  q = new T.Vector3(),
  o = new T.Vector3(),
  still = new T.Vector3(0, 1, 0);

export const clean = () => ({ wet: 0, heat: 0, charge: 0, snared: 0 });
const alive = (e: Entity) => e.tags.has('creature') || e.tags.has('player') || e.tags.has('npc');
const fuel = (e: Entity) => e.traits?.flammable ?? (alive(e) ? 3 : 0);
const conducts = (e: Entity) => !!e.traits?.conductive || (e.matter?.wet ?? 0) > 0.3;
const middle = (e: Entity, out: V3) => out.set(e.pos.x, e.pos.y + e.height * 0.5, e.pos.z);

/** One per game. Everybody else goes through the functions at the bottom of this file. */
class Chemistry {
  strokes = new Strokes();
  fires = new Map<Entity, Fire>();
  puddles: Puddle[] = [];
  clouds: Cloud[] = [];
  screens = new Set<Screen>();
  private arcs: Arc[] = [];
  /** Shocks wait here so that something breaking inside a shock can't recurse. */
  private jolts: { at: Entity; power: number; from: Entity | null }[] = [];
  private struck = new Map<Entity, number>();
  private clock = 0;
  private crackle = 0;
  private game: Loom;

  constructor(game: Game) {
    this.game = game as Loom;
    this.game.scene.add(this.strokes.mesh);
    game.bus.on('area', () => {
      // Anything from the last area has been taken off the scene by now.
      for (const f of [...this.fires.values()]) if (!f.e.node.parent) this.forget(f.e);
      this.arcs = [];
      this.jolts = [];
    });
  }

  apply(e: Entity, element: Element, amount: number, from: Entity | null) {
    const m = e.matter;
    if (!m || e.gone || amount <= 0) return;
    if (element === 'charge') {
      this.jolts.push({ at: e, power: Math.min(1, amount), from });
      return;
    }
    if (element === 'snared') {
      if (this.fires.has(e)) return;
      m.snared = Math.min(1, m.snared + amount);
      return;
    }
    if (element === 'wet') {
      m.wet = Math.min(1, m.wet + amount);
      if (this.fires.has(e) && m.wet > 0.25) this.douse(e);
      else m.heat = Math.max(0, m.heat - amount * 1.5);
      return;
    }
    // Heat dries a thing before it warms it.
    if (m.wet > 0) {
      const dry = Math.min(m.wet, amount * 0.9);
      m.wet -= dry;
      amount -= dry / 0.9;
      if (dry > 0.04 && Math.random() < 0.5) this.game.fx.burst('steam', middle(e, p), { count: 1 });
      if (amount <= 0) return;
    }
    if (m.snared > 0 && m.heat + amount > 0.4) {
      m.snared = 0;
      this.game.fx.burst('ember', middle(e, p), { count: 10 });
      this.game.sound.play('burn', e.pos);
    }
    if (this.fires.has(e)) return;
    m.heat = Math.min(1, m.heat + amount);
    if (m.heat >= 1 && fuel(e)) this.ignite(e);
  }

  ignite(e: Matterful, quiet = false) {
    if (this.fires.has(e)) return;
    if (this.fires.size >= LIMIT.fires) {
      const old = [...this.fires.values()].filter((f) => isFinite(f.left)).sort((a, b) => a.left - b.left)[0];
      if (!old) return;
      this.finish(old);
    }
    e.matter!.heat = 1;
    e.matter!.wet = 0;
    this.fires.set(e, {
      e,
      left: fuel(e),
      lamp: null,
      seed: Math.random() * 100,
      bite: 0.5,
      size: e.blaze ?? Math.min(1.5, 0.45 + Math.max(e.radius, e.height * 0.45)),
    });
    if (quiet) return;
    this.game.bus.emit('ignite', { what: e });
    this.game.sound.play('ignite', e.pos);
    this.game.fx.burst('ember', middle(e, p), { count: 14, speed: 3 });
  }
  private forget(e: Entity) {
    const f = this.fires.get(e);
    if (!f) return;
    this.fires.delete(e);
    this.darken(f);
  }
  private darken(f: Fire) {
    // Changing area empties the list, so it may already be gone.
    const i = f.lamp ? this.game.light.lamps.indexOf(f.lamp) : -1;
    if (i >= 0) this.game.light.lamps.splice(i, 1);
    f.lamp = null;
  }
  douse(e: Matterful) {
    const f = this.fires.get(e);
    if (!f) return;
    e.matter!.heat = 0;
    this.forget(e);
    this.steam(middle(e, p), Math.min(2.4, 1 + f.size));
    this.game.sound.play('steam', e.pos);
    e.doused?.(this.game);
  }
  private finish(f: Fire) {
    const e = f.e;
    this.forget(e);
    e.matter!.heat = 0;
    if (alive(e) || e.gone) return;
    this.game.fx.burst('smoke', middle(e, p), { count: 6 });
    if (e.burnt) e.burnt(this.game);
    else e.gone = true;
  }

  /* ---- charge ---- */
  private jolt(first: Entity, power: number, from: Entity | null) {
    const seen = new Set<Entity>([first]),
      queue: { e: Entity; k: number }[] = [{ e: first, k: power }],
      things = this.game.things;
    while (queue.length && seen.size <= LIMIT.chain) {
      const { e, k } = queue.shift()!;
      this.shock(e, k, from);
      if (!conducts(e) && e !== first) continue;
      if (k < 0.25) continue;
      const next = (t: Entity, a: V3, jump: boolean) => {
        seen.add(t);
        queue.push({ e: t, k: k * (jump ? 0.72 : 0.92) });
        if (jump || alive(t)) this.arc(a, middle(t, q));
      };
      // Standing in the same water, or touching.
      for (const t of this.touching(e)) if (!seen.has(t) && seen.size <= LIMIT.chain) next(t, middle(e, o), false);
      // One leap through the air, to the nearest metal or anything soaked.
      middle(e, p);
      const reach = e.radius + 3.6 * k;
      for (const t of things.near(p, reach)) {
        if (seen.has(t) || t.gone || !t.matter || !conducts(t)) continue;
        if (!this.game.solids.sight(p, middle(t, q)) && !(t as Puddle).liquid) continue;
        next(t, middle(e, o), true);
        break;
      }
    }
  }
  /** What `e` shares water or contact with. */
  private touching(e: Entity): Entity[] {
    const out: Entity[] = [],
      g = this.game,
      pool = this.poolOf(e);
    if (pool) {
      for (const t of g.things.all)
        if (t !== e && t.matter && !t.gone && (t === pool || this.poolOf(t) === pool)) out.push(t);
      if (pool instanceof Object && 'liquid' in pool)
        for (const other of this.puddles)
          if (other !== pool && other.liquid === 'water' && !other.gone && flat(other.pos, pool.pos) < other.radius + pool.radius - 0.1) out.push(other);
    }
    if (conducts(e))
      for (const t of g.things.near(middle(e, p), e.radius + 0.2))
        if (t !== e && t.matter && !('liquid' in t) && conducts(t) && !out.includes(t)) out.push(t);
    // A taut line is as good as a wire.
    const line = g.player.line;
    if (line?.target === e) out.push(g.player);
    else if (e === g.player && line?.target?.matter) out.push(line.target);
    return out;
  }
  /** The puddle or water a thing stands in. */
  private poolOf(e: Entity): Puddle | Zone | null {
    if ('liquid' in e) return (e as Puddle).liquid === 'water' ? (e as Puddle) : null;
    p.set(e.pos.x, e.pos.y + 0.05, e.pos.z);
    const z = this.game.solids.zone('water', p);
    if (z) return z;
    for (const w of this.puddles)
      if (w.liquid === 'water' && !w.gone && Math.abs(e.pos.y - w.pos.y) < 0.3 && flat(e.pos, w.pos) < w.radius + e.radius * 0.5) return w;
    return null;
  }
  private shock(e: Entity, k: number, from: Entity | null) {
    if ((this.struck.get(e) ?? -1) > this.game.time) return;
    this.struck.set(e, this.game.time + 0.45);
    const m = e.matter!;
    m.charge = Math.max(m.charge, k);
    this.game.fx.burst('spark', middle(e, p), { count: alive(e) ? 9 : 4 });
    const harm = e.tags.has('player') ? 1 : Math.round(3 + 4 * k);
    if (alive(e)) this.hurt(e, 'shock', harm, from, 'charge');
    else {
      if (fuel(e) && m.wet < 0.3) this.apply(e, 'heat', 1, from);
      // The practice dummies read it out, so it has to be the number an animal would get.
      e.hit?.(this.blow('shock', harm, from, middle(e, p), 0, 'charge'), this.game);
    }
  }
  private arc(a: V3, b: V3) {
    if (this.arcs.length < 40) this.arcs.push({ a: a.clone(), b: b.clone(), t: 0.26, seed: Math.random() * 99 });
  }
  /** A discharge in the open: hits what is close and leaps to metal. */
  burst(at: V3, power: number, from: Entity | null) {
    const g = this.game;
    let leaps = 0;
    for (const e of g.things.near(at, 3.8)) {
      if (!e.matter || e.gone) continue;
      const close = flat(at, e.pos) - e.radius < 1.1 && Math.abs(e.pos.y + e.height / 2 - at.y) < e.height / 2 + 1.1;
      if (!close && (!conducts(e) || ++leaps > 3)) continue;
      this.arc(at, middle(e, q));
      this.jolts.push({ at: e, power, from });
    }
    g.fx.burst('spark', at, { count: 26, speed: 5 });
    g.sound.play('shock', at);
    g.shake(0.5, at);
  }

  /* ---- harm ---- */
  private blow(kind: HitKind, damage: number, from: Entity | null, at: V3, knock: number, element?: Element): Hit {
    return { kind, damage, from, at: at.clone(), dir: still.clone(), knock, element };
  }
  private hurt(e: Entity, kind: HitKind, damage: number, from: Entity | null, element: Element) {
    const h = this.blow(kind, damage, from, middle(e, p), kind === 'shock' ? 3 : 0, element);
    const result = e.hit?.(h, this.game);
    if (result) this.game.bus.emit('hit', { target: e, hit: h, result });
  }

  /* ---- steam ---- */
  steam(at: V3, r: number, life = 6) {
    const g = this.game;
    if (this.clouds.length >= LIMIT.clouds) this.clouds[0].gone = true;
    const seed = Math.random() * 50,
      zone: Zone = { kind: 'shade', box: new T.Box3(), on: true };
    let t = 0;
    const e: Cloud = {
      ...thing('steam', new T.Object3D(), [], at),
      radius: 0.1,
      height: r,
      zone,
      update: (dt) => {
        t += dt;
        const open = Math.min(1, t * 2.2),
          fade = Math.min(1, (life - t) / 1.6);
        if (t >= life) return void (e.gone = true);
        e.radius = r * open;
        const lift = Math.min(0.5, t * 0.12);
        zone.box.min.set(at.x - e.radius * 0.8, at.y - r, at.z - e.radius * 0.8);
        zone.box.max.set(at.x + e.radius * 0.8, at.y + r, at.z + e.radius * 0.8);
        steamInk.copy(g.light.ambient).lerp(white, 0.45);
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4 + seed + t * 0.12 * (i % 2 ? 1 : -1),
            d = r * 0.66 * open * Math.sqrt((i + 0.4) / 9),
            y = at.y + lift + r * (0.22 + 0.3 * Math.sin(i * 1.7 + seed));
          p.set(at.x + Math.cos(a) * d, y, at.z + Math.sin(a) * d);
          const size = r * (1 + 0.35 * Math.sin(i * 3.1 + seed)) * (0.5 + 0.5 * open);
          this.strokes.card(p, i % 2 ? size : -size, 'puff', i + (seed | 0), steamInk, 0.86 * fade * fade, -1);
        }
      },
      dispose: () => {
        g.solids.zones = g.solids.zones.filter((z) => z !== zone);
        this.clouds = this.clouds.filter((c) => c !== e);
      },
    };
    at = e.pos;
    this.clouds.push(e);
    g.solids.zones.push(zone);
    g.things.add(e);
    return e;
  }

  /* ---- things on the ground ---- */
  /** `into`: whose it is. A room that is still being made, and may never be entered, has a list of its own. */
  puddle(at: V3, radius: number, liquid: 'water' | 'oil', lasting: boolean, into: Game = this.game): Puddle | null {
    const g = this.game;
    // Pouring more of the same onto a puddle makes it bigger rather than another one.
    const same = this.puddles.find((w) => w.liquid === liquid && !w.lasting && !w.gone && flat(w.pos, at) < w.radius * 0.5 && Math.abs(w.pos.y - at.y) < 0.4);
    if (same) {
      radius = Math.min(2.6, Math.hypot(radius, same.radius));
      at = same.pos;
      same.gone = true;
    }
    const loose = this.puddles.filter((w) => !w.lasting && !w.gone);
    if (loose.length >= LIMIT.puddles) loose[0].gone = true;
    const skin = new Skin(),
      geo = new T.BufferGeometry(),
      node = new T.Mesh(geo, skin.material(blot(liquid)));
    // Named before there is anything in them: an empty geometry would be drawn by a program of its own.
    for (const [name, size] of [['position', 3], ['uv', 2], ['normal', 3], ['color', 3]] as const) geo.setAttribute(name, new T.Float32BufferAttribute([], size));
    let t = 0,
      laid = false;
    const life = 45;
    const e: Puddle = {
      ...thing(liquid === 'oil' ? 'slick' : 'puddle', node, ['prop'], at),
      liquid,
      lasting,
      radius,
      height: 0.12,
      skin,
      matter: { ...clean(), wet: liquid === 'water' ? 1 : 0 },
      traits: liquid === 'oil' ? { flammable: 9 } : { conductive: true },
      update: (dt) => {
        t += dt;
        // Areas place puddles before their floor exists, so wait for the first step to lay it out.
        if (!laid) laid = spread(geo, g, e.pos, radius);
        const grow = Math.min(1, 0.25 + t * 2.4),
          out = lasting ? 1 : Math.min(1, (life - t) / 6);
        node.scale.set(grow, 1, grow);
        skin.uniforms.uFade.value = this.fires.has(e) ? Math.min(1, this.fires.get(e)!.left / 2) : out;
        skin.light(g.light, middle(e, p), dt);
        skin.uniforms.uFlash.value = Math.max(skin.uniforms.uFlash.value, e.matter!.charge * 0.35);
        if (t > life && !lasting) e.gone = true;
      },
      burnt: (game: Game) => {
        game.fx.decal('scorch', e.pos, still, radius * 1.1);
        e.gone = true;
      },
      dispose: () => {
        geo.dispose();
        skin.dispose();
        this.forget(e);
        this.puddles = this.puddles.filter((w) => w !== e);
      },
    } as Puddle;
    this.puddles.push(e);
    into.things.add(e);
    return e;
  }

  /* ---- the clock ---- */
  step(dt: number) {
    this.clock += dt;
    let n = 0;
    while (this.clock >= TICK && n++ < 4) {
      this.clock -= TICK;
      this.tick();
    }
    this.draw(dt);
    // Everyone else has drawn by now this step. Show it, and start the next sheet.
    this.strokes.end();
    this.strokes.begin();
  }
  private tick() {
    const g = this.game;
    for (const j of this.jolts.splice(0, 12)) if (!j.at.gone) this.jolt(j.at, j.power, j.from);
    if (this.struck.size > 60) for (const [e, until] of this.struck) if (until < g.time || e.gone) this.struck.delete(e);

    for (const e of g.things.all) {
      const m = e.matter;
      if (!m || e.gone) continue;
      // Being in water.
      const water = 'liquid' in e ? null : this.poolOf(e);
      if (water) this.apply(e, 'wet', water instanceof Object && 'liquid' in water ? 0.12 : 0.5, null);
      else if (m.wet > 0 && !('liquid' in e)) m.wet = Math.max(0, m.wet - TICK / 20);
      if (m.charge > 0) m.charge = Math.max(0, m.charge - TICK / 1.1);
      if (m.snared > 0) m.snared = Math.max(0, m.snared - TICK / 4.5);
      if (m.heat > 0 && !this.fires.has(e)) {
        // Lit by someone who simply set it alight.
        if (m.heat >= 1 && fuel(e) > 0) this.ignite(e, fuel(e) === Infinity);
        else m.heat = Math.max(0, m.heat - TICK * 0.35);
      }
      e.skin?.matter(m);
      // A hearth burns in its bowl, not all over its iron.
      if (e.skin && (e as Matterful).hearth) e.skin.uniforms.uHeat.value = 0;
      // Water doesn't look wet, it looks like water.
      if (e.skin && 'liquid' in e) e.skin.uniforms.uWet.value = 0;
    }
    for (const f of this.awake()) this.burn(f);
    this.lamps();
    if ((this.crackle -= TICK) <= 0) this.noise();
  }
  /** Fires in rooms nobody can see into stand still. */
  awake() {
    return [...this.fires.values()].filter((f) => !f.e.asleep);
  }
  private burn(f: Fire) {
    const g = this.game,
      e = f.e;
    if (e.gone) return this.forget(e);
    // Someone else may have put it out by writing to it.
    if (e.matter!.heat < 0.5) return this.douse(e);
    e.matter!.heat = 1;
    if ((f.left -= TICK) <= 0) return this.finish(f);
    if (alive(e)) {
      if ((f.bite -= TICK) <= 0) {
        const hero = e.tags.has('player');
        f.bite = hero ? 1.4 : 0.5;
        this.hurt(e, 'burn', hero ? 1 : 3, null, 'heat');
      }
    }
    if (e.carriedBy) return;
    const heart = e.hearth ? e.hearth(p) : middle(e, p),
      own = e.hearth ? 0.25 : e.radius;
    // Coals in a bowl keep to themselves; a fire that is loose reaches out.
    const reach = isFinite(f.left) ? REACH.thing : REACH.hearth,
      x = heart.x,
      y = heart.y,
      z = heart.z;
    for (const t of g.things.near(heart, reach + own)) {
      if (t === e || !t.matter || this.fires.has(t)) continue;
      const body = alive(t),
        dy = Math.max(0, Math.max(t.pos.y - y, y - (t.pos.y + t.height))),
        d = Math.max(0, Math.hypot(t.pos.x - x, dy, t.pos.z - z) - t.radius - own);
      if (d > (body ? REACH.body : reach)) continue;
      // Soaked cloth steams for a long time before it gives in.
      const soaked = t.matter.wet > 0.3 ? 0.12 : 1;
      this.apply(t, 'heat', soaked * (body ? 0.2 : 0.16 * (1 - d / (reach * 1.3))), e);
    }
  }
  /** Give the biggest fires a light. Neighbouring flames share one. */
  private lamps() {
    const lit: Fire[] = [];
    for (const f of this.awake().sort((a, b) => b.size - a.size)) {
      const near = lit.find((l) => l.e.pos.distanceToSquared(f.e.pos) < 3.2);
      if (!near && lit.length < LIMIT.lamps) {
        lit.push(f);
        if (!f.lamp) {
          f.lamp = Object.assign(this.game.light.lamp(f.e.pos, 0xff9446, 5 + f.size * 5, 1), { live: true });
        }
      } else if (f.lamp) this.darken(f);
    }
  }
  private noise() {
    this.crackle = 1.1;
    const g = this.game,
      heard: V3[] = [];
    let near = Infinity,
      where: V3 | null = null;
    for (const f of this.awake()) {
      const d = f.e.pos.distanceTo(g.player.pos);
      if (d < near) {
        near = d;
        where = f.e.pos;
      }
      // Hearths are part of the room. Only a fire that is getting away is news.
      if (!isFinite(f.left) || heard.length > 5 || heard.some((h) => h.distanceToSquared(f.e.pos) < 9)) continue;
      heard.push(f.e.pos);
      g.bus.emit('noise', { at: f.e.pos.clone(), radius: 9, source: f.e, kind: 'fire' });
    }
    g.sound.layer('fire', where ? Math.max(0, 1 - near / 14) : 0, where);
  }

  /* ---- pictures ---- */
  private draw(dt: number) {
    const s = this.strokes,
      t = this.game.time;
    for (const f of this.awake()) {
      const e = f.e;
      if (e.gone) continue;
      const fade = Math.min(1, f.left / 0.8),
        flicker = 0.86 + 0.1 * Math.sin(t * 13 + f.seed) + 0.08 * Math.sin(t * 29 + f.seed * 3);
      const lamp = f.lamp;
      if (e.hearth) e.hearth(p);
      else p.set(e.pos.x, e.pos.y + 0.02, e.pos.z);
      if (lamp) {
        lamp.at.set(p.x, p.y + f.size * 0.6 + (e.hearth ? 0 : e.height * 0.4), p.z);
        lamp.power = 1.15 * flicker * fade;
      }
      const flatFire = 'liquid' in e,
        // Too far off to see more of than its glow.
        n = !e.node.visible ? 0 : flatFire ? Math.min(9, 3 + Math.round(e.radius * 4)) : e.hearth ? 3 : 6;
      for (let i = 0; i < n; i++) {
        const a = i * 2.399 + f.seed,
          k = Math.sqrt((i + 0.3) / n);
        // Pools burn all over, hearths in the bowl, and solid things round the outside and off the top.
        const top = !flatFire && !e.hearth && i % 3 === 0,
          d = e.hearth ? 0.13 * f.size * k : flatFire ? e.radius * 0.78 * k : e.radius * (top ? 0.35 : 0.95),
          foot = e.hearth || flatFire ? 0 : e.height * (top ? 0.86 : 0.1 + 0.16 * (i % 3)),
          tall = f.size * fade * (0.75 + 0.35 * Math.sin(i * 5.3 + f.seed) + 0.12 * Math.sin(t * 9 + i * 2)),
          x = p.x + Math.cos(a) * d,
          y = p.y + foot - 0.03,
          z = p.z + Math.sin(a) * d,
          lean = Math.sin(t * 2.1 + i + f.seed) * 0.06 * tall,
          step = Math.floor(t * 12 + i * 3 + f.seed);
        s.raw(x, y, z, x + lean, y + tall * 1.15, z, tall * (step & 8 ? -0.62 : 0.62), 'flame', step, i ? flameDim : flameHot, 1, 0.35);
      }
      o.set(p.x, p.y + f.size * 0.45, p.z);
      s.card(o, f.size * 3.1, 'halo', 0, haloFire, 0.3 * flicker * fade, 1);
      if (!n) continue;
      if (Math.random() < dt * 5) this.game.fx.burst('ember', o, { count: 1, speed: 1.6 });
      if (Math.random() < dt * 1.6 && isFinite(f.left)) this.game.fx.burst('smoke', o.setY(o.y + f.size * 0.7), { count: 1 });
    }
    for (const a of this.arcs) {
      if ((a.t -= dt) <= 0) continue;
      const frame = Math.floor(t * 30 + a.seed),
        len = a.a.distanceTo(a.b),
        n = Math.max(1, Math.round(len / 1.1));
      // Re-rolled a few times a second, so it crawls.
      for (let i = 0; i < n; i++) {
        p.lerpVectors(a.a, a.b, i / n);
        q.lerpVectors(a.a, a.b, (i + 1) / n);
        const kink = (j: number, v: V3) => (j > 0 && j < n ? v.set(v.x + wob(j, frame) * 0.22, v.y + wob(j + 7, frame) * 0.22, v.z + wob(j + 13, frame) * 0.22) : v);
        s.line(kink(i, p), kink(i + 1, q), 0.34, 'arc', frame + i, arcInk, Math.min(1, a.t * 9), 0.55);
      }
      s.card(a.b, 0.9, 'halo', 0, haloArc, a.t * 2, 1);
    }
    if (this.arcs.length && this.arcs[0].t <= 0) this.arcs = this.arcs.filter((a) => a.t > 0);
    // Charge crawls over whatever holds it.
    for (const e of this.game.things.all) {
      const c = e.matter?.charge ?? 0;
      if (c < 0.2 || e.gone) continue;
      const frame = Math.floor(t * 18 + e.id);
      for (let i = 0; i < ('liquid' in e ? 5 : 2); i++) {
        const a = wob(i, frame) * 9,
          r = e.radius * (0.3 + 0.35 * Math.abs(wob(i + 3, frame)));
        p.set(e.pos.x + Math.cos(a) * r, e.pos.y + 0.05 + e.height * Math.abs(wob(i + 5, frame)), e.pos.z + Math.sin(a) * r);
        q.set(e.pos.x + Math.cos(a + 1.7) * e.radius, e.pos.y + 0.05 + e.height * Math.abs(wob(i + 9, frame)), e.pos.z + Math.sin(a + 1.7) * e.radius);
        s.line(p, q, 0.2, 'arc', frame + i, arcInk, c, 0.55);
      }
    }
  }
  dispose() {
    this.strokes.dispose();
  }
}
const white = new T.Color(0xf0ece2);
const flat = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.z - b.z);
const wob = (i: number, f: number) => Math.sin(i * 127.1 + f * 311.7) * Math.cos(i * 74.7 + f * 53.3);

/** Lay a disc over the floor: rim points that hang over an edge are pulled in until they find ground. */
function spread(geo: T.BufferGeometry, g: Game, at: V3, radius: number): boolean {
  const N = 14,
    rings = [0, 0.55, 1],
    pos: number[] = [],
    uv: number[] = [],
    nor: number[] = [],
    index: number[] = [];
  const from = new T.Vector3(),
    down = new T.Vector3(0, -1, 0);
  const drop = (x: number, z: number) => {
    from.set(at.x + x, at.y + 0.5, at.z + z);
    const h = g.solids.ray(from, down, 1);
    return h && h.normal.y > 0.6 ? h.point.y - at.y : null;
  };
  const mid = drop(0, 0) ?? 0;
  for (const k of rings)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      let r = k * radius * (k === 1 ? 0.92 + 0.12 * Math.sin(i * 2.3 + at.x) : 1),
        y: number | null = null;
      for (let j = 0; j < 5 && y === null; j++) {
        y = drop(Math.cos(a) * r, Math.sin(a) * r);
        // It runs down a little step, but never up over a kerb or a plank.
        if (y === null || y - mid > 0.12 || mid - y > 0.35) {
          y = null;
          r *= 0.72;
        }
      }
      pos.push(Math.cos(a) * r, (y ?? mid) + 0.014, Math.sin(a) * r);
      uv.push(0.5 + Math.cos(a) * k * 0.5, 0.5 + Math.sin(a) * k * 0.5);
      nor.push(0, 1, 0);
    }
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < N; i++) {
      const a = k * N + i,
        b = k * N + ((i + 1) % N);
      index.push(a, b + N, a + N, a, b, b + N);
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(new Array(pos.length).fill(1), 3));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return true;
}

/* ---------- what everyone else calls ---------- */

const worlds = new WeakMap<Game, Chemistry>();
export function chemistry(game: Game): Chemistry {
  game = root(game);
  let c = worlds.get(game);
  if (!c) {
    worlds.set(game, (c = new Chemistry(game)));
    game.signal.addEventListener('abort', () => c!.dispose(), { once: true });
  }
  return c;
}
/** The one way anything gets wet, hot, charged or snared. `amount` 1 is a soaking, a naked flame, a full discharge. */
export function applyElement(target: Entity, element: Element, amount: number, game: Game, from: Entity | null = null) {
  chemistry(game).apply(target, element, amount, from);
}
/** The same to everything in reach of a point, falling off with distance. */
export function splash(game: Game, at: V3, radius: number, element: Element, amount: number, from: Entity | null = null) {
  for (const e of game.things.near(at, radius)) {
    const d = Math.max(0, flat(at, e.pos) - e.radius);
    applyElement(e, element, amount * (1 - (0.6 * d) / radius), game, from);
  }
}
/** Water or oil on the floor. Water soaks and conducts, oil waits for a spark. */
export function puddle(game: Game, at: V3, radius = 1.2, liquid: 'water' | 'oil' = 'water', opts: { lasting?: boolean } = {}) {
  return chemistry(game).puddle(at, radius, liquid, !!opts.lasting, game);
}
export const steam = (game: Game, at: V3, radius = 1.6) => chemistry(game).steam(at, radius);
/** An electric discharge at a point. */
export const discharge = (game: Game, at: V3, power = 1, from: Entity | null = null) => chemistry(game).burst(at, power, from);
/** Set it alight now, whatever it is made of. */
export function ignite(game: Game, e: Entity, quiet = false) {
  if (e.matter && fuel(e)) chemistry(game).ignite(e, quiet);
}
export const burning = (e: Entity) => (e.matter?.heat ?? 0) >= 1 && fuel(e) > 0;
/** Throw off water and fire at once: a wet dog, a waxed dash. */
export function shake(e: Entity) {
  if (!e.matter) return;
  e.matter.wet = 0;
  e.matter.heat = Math.min(e.matter.heat, 0.3);
}
/** How fast it can move, 1 = freely. */
export const slowed = (e: Entity) => (e.matter ? (1 - 0.62 * e.matter.snared) * (1 - 0.15 * e.matter.wet) : 1);

/** Closest thing on fire, hearths included. */
export function nearestFire(game: Game, at: V3, r: number): Entity | null {
  let best: Entity | null = null;
  for (const f of chemistry(game).awake()) {
    const d = f.e.pos.distanceTo(at);
    if (d < r && !f.e.gone) {
      best = f.e;
      r = d;
    }
  }
  return best;
}
/** A place to run to when you are burning. */
export function nearestWater(game: Game, at: V3, r: number): V3 | null {
  let best: V3 | null = null;
  for (const z of game.solids.zones) {
    if (z.kind !== 'water' || z.on === false) continue;
    const c = z.box.clampPoint(at, new T.Vector3());
    // A step in from the edge, so it ends up wet and not just near.
    c.lerp(z.box.getCenter(o), Math.min(1, 0.8 / Math.max(0.1, c.distanceTo(o)))).setY(z.box.max.y);
    if (c.distanceTo(at) < r) {
      r = c.distanceTo(at);
      best = c;
    }
  }
  for (const w of chemistry(game).puddles)
    if (w.liquid === 'water' && !w.gone && w.pos.distanceTo(at) < r) {
      r = w.pos.distanceTo(at);
      best = w.pos.clone();
    }
  return best;
}
/** 0..1: how much steam or gauze hides something standing here. */
export function veil(game: Game, at: V3): number {
  const c = chemistry(game);
  let v = 0;
  for (const s of c.clouds) v = Math.max(v, 1 - Math.max(0, at.distanceTo(s.pos) - s.radius * 0.7) / 0.6);
  for (const s of c.screens) {
    if (s.thick < 0.3) continue;
    const dx = at.x - s.mid.x,
      dz = at.z - s.mid.z,
      along = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw),
      off = Math.abs(dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw));
    if (Math.abs(along) < s.half && off < 0.7 && Math.abs(at.y + 0.6 - s.mid.y) < s.tall + 0.6) v = Math.max(v, 0.75 * s.thick);
  }
  return Math.min(1, v);
}
/** Is the straight line between two points blocked by steam or an unburnt curtain? */
export function veiled(game: Game, a: V3, b: V3): boolean {
  const c = chemistry(game);
  for (const s of c.clouds) {
    q.copy(b).sub(a);
    const t = Math.min(1, Math.max(0, o.copy(s.pos).sub(a).dot(q) / Math.max(1e-6, q.lengthSq())));
    if (o.copy(a).addScaledVector(q, t).distanceTo(s.pos) < s.radius * 0.75) return true;
  }
  for (const s of c.screens) {
    if (s.thick < 0.3) continue;
    const nx = Math.sin(s.yaw),
      nz = Math.cos(s.yaw),
      da = (a.x - s.mid.x) * nx + (a.z - s.mid.z) * nz,
      db = (b.x - s.mid.x) * nx + (b.z - s.mid.z) * nz;
    if (da * db >= 0) continue;
    o.lerpVectors(a, b, da / (da - db));
    const along = (o.x - s.mid.x) * nz - (o.z - s.mid.z) * nx;
    if (Math.abs(along) < s.half && Math.abs(o.y - s.mid.y) < s.tall) return true;
  }
  return false;
}
