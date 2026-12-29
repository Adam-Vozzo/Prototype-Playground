/**
 * Colour is matter. Whatever has been in a dye behaves like it until it is rinsed: the hero, animals, crates.
 *   red     madder. Dries at once to a powder, and catches from anything hot
 *   blue    woad. Never quite dries, and a shock goes through it as through a wire
 *   yellow  weld. Slick: no grip on the floor, and jaws can't hold it
 * All of it is done by changing what a thing is made of (`traits`) and the state it is in (`matter`), so sim/elements.ts and everybody who goes by
 * it already understands. Two colours can be on at once. Clean water, a jar of rain or a dripping tap takes all of it off, and so does burning.
 */
import * as T from 'three';
import type { Loom } from '../../../game/game';
import { thing } from '../../../game/registry';
import type { Entity, Traits, V3 } from '../../../game/types';
import { applyElement, burning, clean, discharge, ignite, nearestFire, puddle, type Matterful, type Puddle } from '../../../sim/elements';
import { dyes, type Dye } from '../../kits/dye';
import { Strokes } from '../../../sim/strokes';
import type { Room } from '../../types';

export type { Dye };
interface Coat {
  /** How much of each is on, 0..1. Above `ON` it counts. */
  on: Record<Dye, number>;
  /** What it was made of before. */
  own: Traits | undefined;
  tint: T.Color;
  /** Seconds since it was last in the dye: the wet of the vat itself is no rinse. */
  since: number;
  lit: boolean;
  last: V3;
  foot: number;
  drip: number;
}
const DYES: Dye[] = ['red', 'blue', 'yellow'],
  ON = 0.18,
  /** Seconds until it has worn off by itself. */
  LASTS: Record<Dye, number> = { red: 45, blue: 45, yellow: 28 },
  TICK = 0.1,
  UP = new T.Vector3(0, 1, 0),
  DOWN = new T.Vector3(0, -1, 0),
  a = new T.Vector3(),
  c = new T.Color(),
  k = new T.Color();
/** What light is left of it once a dye is on: strong, as one has to see it by its own glow in a cellar. */
const paint: Record<Dye, T.Color> = { red: new T.Color(1.15, 0.34, 0.24), blue: new T.Color(0.3, 0.55, 1.25), yellow: new T.Color(1.25, 0.92, 0.22) };

let coats = new WeakMap<Entity, Coat>(),
  wearing = new Set<Entity>(),
  pools: { e: Entity; dye: Dye | null; R: number }[] = [],
  baths: { box: T.Box3; dye: Dye }[] = [],
  taps: { at: V3; r: number }[] = [],
  clock = 0,
  whose: object | null = null;

/** How much of a dye something is wearing, 0..1. */
export const soaked = (e: Entity, dye: Dye) => coats.get(e)?.on[dye] ?? 0;
const wears = (e: Entity, dye: Dye) => soaked(e, dye) > ON;

/** Whoever or whatever moves about. A Mordant looks after its own colour. */
const takes = (e: Entity) => !!e.matter && !e.gone && !e.asleep && (e.tags.has('player') || e.tags.has('creature') || e.tags.has('pin') || !!e.carry) && (e as { species?: string }).species !== 'mordant';

function put(g: Loom, e: Entity, dye: Dye, amount: number) {
  let q = coats.get(e);
  if (!q) {
    q = { on: { red: 0, blue: 0, yellow: 0 }, own: e.traits, tint: e.skin?.uniforms.uTint.value.clone() ?? new T.Color(1, 1, 1), since: 0, lit: false, last: e.pos.clone(), foot: 1, drip: 0 };
    coats.set(e, q);
    wearing.add(e);
  }
  const was = q.on[dye];
  q.on[dye] = Math.min(1, was + amount);
  q.since = 0;
  if (was <= ON && q.on[dye] > ON) {
    remake(e, q);
    g.sound.play('splash', e.pos, { pitch: { red: 0.8, blue: 1.1, yellow: 0.65 }[dye], gain: 0.8 });
    g.fx.burst('splash', a.copy(e.pos).setY(e.pos.y + e.height * 0.4), { count: 12, color: dyes[dye].liquid });
  }
}
/** What it is made of now. */
function remake(e: Entity, q: Coat) {
  const { red, blue } = q.on,
    alive = e.tags.has('player') || e.tags.has('creature'),
    fuel = q.own?.flammable ?? (alive ? 3 : 0);
  e.traits = { ...q.own };
  // Madder burns hotter, not longer: it is the powder that goes up, and then it has gone.
  if (red > ON && fuel) e.traits.flammable = fuel;
  if (blue > ON) e.traits.conductive = true;
}
function rinse(g: Loom, e: Entity, q: Coat, loud = true) {
  e.traits = q.own;
  e.skin?.uniforms.uTint.value.copy(q.tint);
  coats.delete(e);
  wearing.delete(e);
  if (loud) {
    g.sound.play('splash', e.pos, { pitch: 1.5, gain: 0.7 });
    for (const dye of DYES) if (q.on[dye] > ON) g.fx.burst('splash', a.copy(e.pos).setY(e.pos.y + 0.5), { count: 8, color: dyes[dye].liquid, speed: 3 });
  }
}

/** What it is standing in: a dye, clean water, or nothing. */
export function standsIn(g: Loom, e: Entity): Dye | 'clean' | null {
  a.set(e.pos.x, e.pos.y + 0.05, e.pos.z);
  const z = g.solids.zone('water', a);
  if (z) return z.dye ?? 'clean';
  for (const b of baths) if (e.vel.y < 2 && b.box.containsPoint(a)) return b.dye;
  for (const w of pools) if (!w.e.gone && !burning(w.e) && w.e.traits && Math.abs(e.pos.y - w.e.pos.y) < 0.3 && Math.hypot(e.pos.x - w.e.pos.x, e.pos.z - w.e.pos.z) < w.R * 0.92 + e.radius * 0.4) return w.dye ?? 'clean';
  for (const s of taps) if (Math.hypot(e.pos.x - s.at.x, e.pos.z - s.at.z) < s.r + e.radius && Math.abs(e.pos.y - s.at.y) < 1.4) return 'clean';
  return null;
}

function tick(g: Loom) {
  pools = pools.filter((w) => !w.e.gone);
  const p = g.player;
  for (const e of g.things.all) {
    if (!takes(e)) continue;
    const where = standsIn(g, e);
    let q = coats.get(e);
    if (where && where !== 'clean') put(g, e, where, 0.34);
    else if (where === 'clean' && q) {
      for (const dye of DYES) q.on[dye] -= 0.12;
      if (DYES.every((dye) => q!.on[dye] <= ON)) rinse(g, e, q);
      continue;
    }
    if (!(q = coats.get(e))) continue;
    const m = e.matter!;
    q.since += TICK;
    // A soaking from above, with no dye in it: a jar of rain, a burst pipe.
    if (!where && q.since > 0.6 && m.wet > 0.62) {
      rinse(g, e, q);
      continue;
    }
    const on = burning(e);
    if (q.on.red > ON && q.lit && !on) q.on.red = 0;
    q.lit = on;
    let any = false,
      changed = false;
    for (const dye of DYES) {
      const was = q.on[dye] > ON;
      if (!where) q.on[dye] = Math.max(0, q.on[dye] - TICK / LASTS[dye]);
      const is = q.on[dye] > ON;
      changed ||= was !== is;
      any ||= is;
    }
    if (!any || p.move === 'dead') {
      rinse(g, e, q, false);
      continue;
    }
    if (changed) remake(e, q);
    behave(g, e, q, where);
  }
}
/** What each colour does while it is on. Everything here goes by way of the rules of matter. */
function behave(g: Loom, e: Entity, q: Coat, where: Dye | 'clean' | null) {
  const m = e.matter!,
    { red, blue, yellow } = q.on,
    hero = e === g.player;
  if (!where) {
    // Red has dried to powder before you are out of the door; blue never does.
    if (red > ON && blue <= ON) m.wet = 0;
    else if (blue > ON) m.wet = Math.max(Math.min(m.wet, 0.5), 0.36);
    else m.wet = Math.min(m.wet, 0.4);
  }
  if (red > ON && !burning(e) && m.wet < 0.3) {
    const near = nearestFire(g, a.set(e.pos.x, e.pos.y + e.height * 0.4, e.pos.z), 1.5 + e.radius);
    // A light in your own hand counts, only slower, so that there is time to think of it.
    if (near && near !== e) applyElement(e, 'heat', 0.22, g, near);
    else if (hero && g.player.flame) applyElement(e, 'heat', 0.09, g);
  }
  if (yellow > ON && hero && g.player.seizedBy) {
    g.player.struggle = Math.min(1, (g.player.struggle ?? 0) + 0.14);
  }
  look(g, e, q);
}
/** Seen, on whoever wears it and behind them: footprints, and something that comes off it: powder, drops with a spark in them, slow strings. */
function look(g: Loom, e: Entity, q: Coat) {
  const { red, blue, yellow } = q.on;
  let left = 1;
  k.setRGB(0, 0, 0);
  for (const dye of DYES) {
    const w = Math.min(1, q.on[dye] * 1.3) * 0.86;
    c.copy(paint[dye]).multiplyScalar(w);
    k.add(c);
    left -= w;
  }
  const sum = Math.max(1, red + blue + yellow);
  k.multiplyScalar(1 / sum).add(c.setScalar(Math.max(0, left)));
  e.skin?.uniforms.uTint.value.copy(q.tint).multiply(k);
  if (e.pos.distanceToSquared(g.camera.position) > 900) return;
  // Glue on the outside shines whether or not it is wet.
  if (yellow > ON && e.skin) e.skin.uniforms.uWet.value = Math.max(e.skin.uniforms.uWet.value, 0.75 * yellow);
  const main = DYES.reduce((x, y) => (q.on[y] > q.on[x] ? y : x)),
    ground = e === g.player ? g.player.grounded : Math.abs(e.vel.y) < 0.5;
  if (ground && q.last.distanceToSquared(e.pos) > (e === g.player ? 0.62 : 1)) {
    q.last.copy(e.pos);
    q.foot = -q.foot;
    a.set(e.pos.x + Math.cos(e.yaw) * 0.13 * q.foot, e.pos.y, e.pos.z - Math.sin(e.yaw) * 0.13 * q.foot);
    g.fx.decal(main === 'red' ? 'scuff' : 'puddle', a, UP, 0.16 + e.radius * (0.3 + 0.3 * q.on[main]), dyes[main].liquid);
  }
  if ((q.drip -= TICK) > 0) return;
  q.drip = 0.28 + Math.random() * 0.4;
  a.set(e.pos.x, e.pos.y + e.height * (0.3 + Math.random() * 0.5), e.pos.z);
  if (red > ON) g.fx.burst('dust', a, { count: 2, speed: 0.7, color: dyes.red.liquid });
  if (blue > ON) (g.fx.burst('splash', a, { count: 2, speed: 0.5, color: dyes.blue.glow }), Math.random() < 0.3 && g.fx.burst('spark', a, { count: 2, speed: 1.4, color: dyes.blue.glow }));
  if (yellow > ON) g.fx.burst('splash', a, { count: 1, speed: 0.2, color: dyes.yellow.glow });
}

/** Call it in every room of the region. The rooms that are awake share one clock. */
export function soak(r: Room) {
  const { game: g } = r,
    root = (g as unknown as { root?: object }).root ?? g;
  if (whose !== root) {
    whose = root;
    coats = new WeakMap();
    wearing = new Set();
    pools = [];
    baths = [];
    taps = [];
  }
  for (const t of r.has('tap') ? r.marks('tap') : []) {
    const s = { at: t.at.clone(), r: 0.95 };
    taps.push(s);
    r.off(() => void (taps = taps.filter((x) => x !== s)));
  }
  r.every(() => {
    if (g.time < clock) clock = 0;
    if (g.time - clock >= TICK) {
      clock = g.time;
      tick(g);
    }
    const p = g.player;
    // After her own step and before the next: it is what is under her that has changed.
    if (p.grounded && wears(p, 'yellow')) p.groundSurface = 'glass';
  });
  r.off(
    g.bus.on('hit', ({ target, hit }) => {
      // Nothing to hold it: a yellow thing goes on going.
      if (g.world?.here?.id === r.id && target !== g.player && wears(target, 'yellow') && hit.knock) target.vel.addScaledVector(hit.dir, hit.knock * 1.1);
    }),
  );
  r.off(
    g.bus.on('room', ({ id }) => {
      if (id.startsWith('dye.')) return;
      for (const e of [...wearing]) rinse(g, e, coats.get(e)!, false);
    }),
  );
}

/* ---------- on the floor ---------- */
/** From now on this pool is of a dye (or clean, and a rinse): it looks like one, and does to whoever stands in it what that dye does. */
function adopt(r: Room, e: Entity, dye: Dye | null, R: number) {
  const w = { e, dye, R };
  pools.push(w);
  r.off(() => void (pools = pools.filter((x) => x !== w)));
  if (!dye) return;
  const { liquid, glow } = dyes[dye],
    u = e.skin!.uniforms;
  u.uTint.value.setHex(glow).multiplyScalar(dye === 'blue' ? 2 : 4);
  c.setHex(liquid);
  // Not all of it: what the wet shows of the light over it is what makes it lie there, and not a cut-out.
  u.uMark.value.set(c.r, c.g, c.b, dye === 'red' ? 0.72 : 0.5);
  if (dye === 'yellow') e.traits = {};
}
const CARDS: Record<Dye, [title: string, text: string, facts: string[]]> = {
  red: ['A Jar of Madder', 'Red, with the lid tied on twice. It dries before you have said sorry, and after that it is waiting for a spark.', ['Breaks when thrown', 'Dries to: powder', 'Wants: a spark']],
  blue: ['A Jar of Woad', 'Blue, and it smells like a week in a wet coat. A shock will go through whatever has it on, and out the other side.', ['Breaks when thrown', 'Never dries', 'Carries: a shock']],
  yellow: ['A Jar of Weld', 'Yellow, and somebody has dropped it before. You can tell by how carefully they have tied the handle.', ['Breaks when thrown', 'Nothing holds: feet, jaws, hands']],
};
/** A jar of it, to throw. Where it breaks there is a pool for a while, and everybody near has it on. */
export function pot(r: Room, id: string, at: V3, dye: Dye) {
  const { game: g } = r,
    e = r.prop(dye === 'blue' ? 'water' : 'oil', at, { id, color: dyes[dye].cloth }),
    [title, text, facts] = CARDS[dye];
  e.scan = () => ({ id: `dye-${dye}`, title, sort: 'GOODS', tone: 'use', text, facts });
  let fresh: V3 | null = null,
    look = 0;
  r.off(
    g.bus.on('break', ({ what, at: mid }) => {
      if (what !== e) return;
      fresh = mid.clone();
      look = 1;
      for (const t of g.things.near(mid, 1.9)) if (t !== e && takes(t)) put(g, t, dye, 0.7);
      g.fx.burst('splash', mid, { count: 22, speed: 5, color: dyes[dye].liquid });
    }),
  );
  // The pool is there a moment later.
  r.every((dt) => {
    if (!fresh) return;
    const mid = fresh;
    if ((look -= dt) < 0) fresh = null;
    for (const t of g.things.near(mid, 7)) if ('liquid' in t && !(t as unknown as Puddle).lasting && Math.hypot(t.pos.x - mid.x, t.pos.z - mid.z) < 1.2 && !pools.some((w) => w.e === t)) return (fresh = null), adopt(r, t, dye, t.radius);
  });
  return e;
}
/** A spill that lies there for good. Red burns off and seeps back; blue is a pool like any other, and shares a shock; yellow has no grip. `dye` null: clean. */
export function spill(r: Room, at: V3, dye: Dye | null, R = 1.4): Puddle | null {
  const { game: g } = r,
    e = puddle(g, at, R, dye === 'red' || dye === 'yellow' ? 'oil' : 'water', { lasting: true }) as (Puddle & Matterful) | null;
  if (!e) return null;
  adopt(r, e, dye, R);
  if (dye === 'red') {
    // The mark mixes a flat colour over the whole spill, including the
    // dark edge of the oil. Let the wet grain show through on this bank.
    if (r.id === 'dye.madder') {
      const u = e.skin!.uniforms;
      u.uMark.value.w = 0.19;
      u.uTint.value.setHex(0xff5c32).multiplyScalar(9);
    }
    e.traits = { flammable: 5 };
    e.blaze = 0.9;
    let back = 0;
    e.burnt = (game) => {
      game.fx.decal('scorch', e.pos, UP, R * 1.1);
      e.traits = undefined;
      e.node.visible = false;
      back = 11;
    };
    // It comes up through the joints again.
    r.every((dt) => {
      if (back <= 0 || (back -= dt) > 0) return;
      e.traits = { flammable: 5 };
      e.node.visible = true;
      e.matter = clean();
      g.fx.burst('splash', e.pos, { count: 5, color: liquidOf('red') });
    });
  }
  return e;
}
/** A floor that is dye all over: everything that stands on it is soaked, as long as it is no higher than `top`. */
export function bathe(r: Room, [x0, x1, z0, z1]: [number, number, number, number], top: number, dye: Dye) {
  const b = { box: new T.Box3(r.p(x0, -1, z0), r.p(x1, top, z1)), dye };
  baths.push(b);
  r.off(() => void (baths = baths.filter((x) => x !== b)));
}
/** A gutter in the floor, `w` wide, along room points. */
export function runs(r: Room, pts: readonly (readonly number[])[], w: number, dye: Dye) {
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]],
      n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / (w * 0.7)));
    for (let j = 0; j <= n; j++) {
      const [x, z] = [p[0] + ((q[0] - p[0]) * j) / n, p[2] + ((q[2] - p[2]) * j) / n];
      bathe(r, [x - w / 2, x + w / 2, z - w / 2, z + w / 2], 0.3, dye);
    }
  }
}
/**
 * A vat of madder, which is a lake of fire waiting for somebody to say so. It burns cell by cell, so that a flame crosses it as a front, and then
 * it has to come up again before it can burn again. `dry`: what stands in it (x, z, width), whose middles are out of reach.
 */
export function lake(r: Room, [x0, x1, z0, z1]: [number, number, number, number], level: number, dry: [number, number, number][]) {
  const STEP = 4.1,
    R = 1.75,
    cells: Matterful[] = [];
  // Row by row, every other one half a step along, so that each has six neighbours: in a square pattern what stands in the lake cut it into ponds,
  // and a fire in one of them never got to the next.
  for (let z = z0 + R, row = 0; z < z1; z += STEP * 0.87, row++)
    for (let x = x0 + R + (row % 2) * STEP * 0.5; x < x1; x += STEP) {
      if (dry.some(([a, b, w]) => Math.max(Math.abs(x - a), Math.abs(z - b)) < w / 2 + 1.3)) continue;
      let back = 0;
      const e: Matterful = r.add({
        ...thing('lake', new T.Group(), ['prop'], r.p(x, level + 0.02, z)),
        radius: R,
        height: 0.12,
        matter: clean(),
        traits: { flammable: 2.4 },
        blaze: 1.25,
        burnt() {
          e.traits = undefined;
          back = 8 + Math.random() * 2;
        },
        update(dt: number) {
          if (back <= 0 || (back -= dt) > 0) return;
          e.traits = { flammable: 2.4 };
          e.matter = clean();
        },
      } as unknown as Entity) as Matterful;
      // What it looks like is drawn below, for all of them together.
      e.node.visible = false;
      cells.push(e);
      const w = { e, dye: 'red' as const, R };
      pools.push(w);
      r.off(() => void (pools = pools.filter((q) => q !== w)));
    }
  front(r, cells, [x0, x1, z0, z1], level, dry);
}
const hot = new T.Color(1.3, 1.12, 0.92),
  deep = new T.Color(1.05, 0.72, 0.5),
  blood = new T.Color(0xff5a24);
/** What burns of the lake, as one thing: a hedge of flame as high as a waist that goes over it, and the roots lit from under by it. Only a picture: who is burnt, and where, is up to the cells. */
function front(r: Room, cells: Matterful[], [x0, x1, z0, z1]: [number, number, number, number], level: number, dry: [number, number, number][]) {
  const { game: g } = r,
    STEP = 0.74,
    NEAR = 2.7,
    strokes = new Strokes(),
    age = cells.map(() => -1),
    high = cells.map(() => 0),
    lamp = Object.assign(g.light.lamp(r.p(0, level + 2, 0), 0xff7a34, 24, 0), { live: true, on: 0 }),
    tongues: { x: number; y: number; z: number; seed: number; far: number; of: [number, number][] }[] = [],
    chance = (n: number) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;
  let n = 0;
  for (let z = z0 + 0.4; z < z1; z += STEP) for (let x = x0 + 0.4; x < x1; x += STEP) {
    const [X, Z] = [x + (chance(++n) - 0.5) * 0.7, z + (chance(n + 0.5) - 0.5) * 0.7];
    if (dry.some(([a, b, w]) => Math.hypot(X - a, Z - b) < w * 0.54 + 0.35)) continue;
    const p = r.p(X, level, Z),
      of: [number, number][] = [];
    // Fourteen hundred of them ask half a hundred cells, while somebody is walking: only those near enough get as far as a list.
    for (let i = 0; i < cells.length; i++) {
      const at = cells[i].pos,
        far = (at.x - p.x) ** 2 + (at.z - p.z) ** 2;
      if (far < NEAR * NEAR) of.push([i, 1 - Math.max(0, (Math.sqrt(far) - 1.1) / (NEAR - 1.1))]);
    }
    if (of.length) tongues.push({ x: p.x, y: p.y, z: p.z, seed: chance(n + 0.25), far: 0, of });
  }
  r.m.group.add(strokes.mesh);
  r.off(() => {
    strokes.dispose();
    g.light.lamps = g.light.lamps.filter((l) => l !== lamp);
  });
  r.every((dt) => {
    let all = 0;
    const mid = c3.set(0, 0, 0);
    cells.forEach((e, i) => {
      const on = !!e.traits && burning(e);
      age[i] = on ? Math.max(0, age[i]) + dt : -1;
      // Up at once, and down before it can no longer hurt.
      const want = on ? (age[i] > 1.9 ? 0.25 : 1) : 0;
      high[i] += (want - high[i]) * Math.min(1, dt * (want > high[i] ? 7 : 4.5));
      if (high[i] < 0.02) high[i] = 0;
      all += high[i];
      mid.addScaledVector(e.pos, high[i]);
    });
    lamp.on = all ? 1 : 0;
    strokes.begin();
    if (all) {
      const t = g.time;
      mid.multiplyScalar(1 / all);
      lamp.at.lerp(mid.setY(mid.y + 2.1), lamp.power ? Math.min(1, dt * 5) : 1);
      lamp.power = 4.2 * Math.min(1, all / 2.5) * (0.92 + 0.05 * Math.sin(t * 11) + 0.04 * Math.sin(t * 23));
      // The far ones first: they cover each other.
      const eye = g.camera.position;
      for (const q of tongues) q.far = (q.x - eye.x) ** 2 + (q.z - eye.z) ** 2;
      tongues.sort((p, q) => q.far - p.far);
      for (const q of tongues) {
        let k = 0;
        for (const [i, w] of q.of) k += w * high[i];
        if (k < 0.12) continue;
        const tall = 2.35 * Math.min(1.1, k) * (0.6 + 0.6 * q.seed + 0.1 * Math.sin(t * 8 + q.seed * 40)),
          step = Math.floor(t * 12 + q.seed * 97),
          lean = Math.sin(t * 2.3 + q.x * 0.6 + q.z * 0.4) * 0.12 * tall;
        strokes.raw(q.x, q.y - 0.04, q.z, q.x + lean, q.y + tall, q.z + lean * 0.5, tall * (step & 8 ? -0.54 : 0.54), 'flame', step, q.seed < 0.45 && k > 0.6 ? hot : deep, 1, 0.12);
      }
      // What the red under it makes of that.
      cells.forEach((e, i) => high[i] && strokes.card(c3.copy(e.pos).setY(e.pos.y + 0.5), 6.4, 'halo', 0, blood, 0.34 * high[i], 1));
    } else lamp.power = 0;
    strokes.end();
  });
}
const c3 = new T.Vector3();
const liquidOf = (dye: Dye) => dyes[dye].liquid;

/** Drops falling from a height, of a colour, or clean. Only something to see and hear; put a `spill` under it. */
export function drip(r: Room, at: V3, from: number, dye: Dye | null, every = 0.55) {
  const { game: g } = r,
    color = dye ? liquidOf(dye) : 0xbfe4ee;
  let t = Math.random() * every,
    land = -1;
  const top = at.clone().setY(at.y + from),
    fall = Math.sqrt((2 * from) / 13);
  r.every((dt) => {
    if (land > 0 && (land -= dt) <= 0) {
      g.fx.burst('splash', at, { count: 4, speed: 1.2, color });
      if (Math.random() < 0.35) g.sound.play('splash', at, { gain: 0.12, pitch: 1.7 });
    }
    if ((t -= dt) > 0) return;
    t = every * (0.7 + Math.random() * 0.6);
    land = fall;
    g.fx.burst('splash', top, { count: 1, speed: 0, color, dir: DOWN });
  });
}

/** Something hot overhead that drops a spark now and then. It says so first: it glows, and spits. Red under it goes up. `level`: what it falls on, if that is a liquid. */
export function embers(r: Room, at: V3, every = 6, first = 2, level?: number) {
  const { game: g } = r,
    floor = at.clone();
  let t = first,
    fall = -1,
    asked = false,
    spat = false;
  r.every((dt) => {
    if (!asked) {
      asked = true;
      floor.copy(g.solids.ray(at, DOWN, 30)?.point ?? at);
      if (level !== undefined) floor.y = Math.max(floor.y, r.p(0, level, 0).y);
    }
    if (fall >= 0) {
      fall += dt * 6.5;
      a.copy(at).setY(at.y - fall);
      g.fx.burst('ember', a, { count: 1, speed: 0.3 });
      if (a.y > floor.y + 0.1) return;
      fall = -1;
      g.fx.burst('ember', floor, { count: 7, speed: 2 });
      g.sound.play('burn', floor, { gain: 0.35, pitch: 1.5 });
      for (const w of pools) if (w.dye === 'red' && w.e.traits && !burning(w.e) && Math.abs(w.e.pos.y - floor.y) < 0.6 && Math.hypot(w.e.pos.x - floor.x, w.e.pos.z - floor.z) < w.R + 0.5) ignite(g, w.e);
      for (const e of g.things.near(floor, 1.2)) if (e.matter && wears(e, 'red')) applyElement(e, 'heat', 1, g);
      return;
    }
    if ((t -= dt) > 0) {
      if (t < 1.2 && Math.random() < dt * 9) g.fx.burst('ember', at, { count: 1, speed: 0.8 });
      if (t < 0.7 && !spat) {
        spat = true;
        g.sound.play('burn', at, { gain: 0.2, pitch: 2 });
      }
      return;
    }
    t = every;
    spat = false;
    fall = 0;
  });
}

/** A live wire hanging loose: a tick, a tick, and then it lets go of it. Everything that conducts nearby has it too. `then` runs as it goes. */
export function lead(r: Room, at: V3, every = 5, opts: { on?(): boolean; then?(): void; first?: number } = {}) {
  const { game: g } = r;
  let t = opts.first ?? every * 0.6,
    ticks = 2;
  r.every((dt) => {
    if (opts.on && !opts.on()) return;
    t -= dt;
    if (ticks && t < ticks * 0.45) {
      ticks--;
      g.fx.burst('spark', at, { count: 3, speed: 1.6, color: dyes.blue.glow });
      g.sound.play('shock', at, { gain: 0.12, pitch: 2.1 });
    }
    if (t > 0) return;
    t = every;
    ticks = 2;
    if (at.distanceToSquared(g.player.pos) > 2500) return;
    discharge(g, at, 1);
    opts.then?.();
  });
}
/** A thing of metal that is only there for the rules: a rod in a pool, a contact on a wall. */
export const metal = (r: Room, id: string, at: V3, more: Partial<Entity> = {}): Entity =>
  r.add({
    ...thing('contact', new T.Group(), ['prop'], at),
    name: id,
    matter: clean(),
    traits: { conductive: true },
    update() {},
    ...more,
  } as Entity);
