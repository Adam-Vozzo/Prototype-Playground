/** What can be worked in the Dyeworks: things to pull, wax to melt, the breath in the shaft, and the pumps. */
import * as T from 'three';
import { thing } from '../../../game/registry';
import type { Entity, V3 } from '../../../game/types';
import { changed } from '../../../ui/known';
import { applyElement, steam } from '../../../sim/elements';
import { seal } from '../../../sim/goods/seals';
import { dyes } from '../../kits/dye';
import type { P3, Room } from '../../types';
import { drip, embers, lead, metal, spill } from './soak';
import { gauges } from './borne';

export const spots = (r: Room, name: string): V3[] => (r.has(name) ? r.marks(name).map((q) => q.at) : []);

/** Something to use, without a body of its own: the machine it belongs to is in the shape. */
export function handle(r: Room, id: string, at: V3 | P3, label: string, use: () => void, ready: () => boolean = () => true, radius = 2): Entity {
  const p = Array.isArray(at) ? r.p(...at) : at.clone();
  return r.add({
    ...thing('lever', new T.Group(), ['interact'], p),
    planned: id,
    height: 1,
    interact: { label, radius, ready, use },
    update() {},
  } as unknown as Entity);
}

/** A doorway or a shelf run shut with wax. Anything that burns up against it takes it down, a flame or a floor on fire. */
export function wax(r: Room, id: string, at: V3 | P3, yaw: number, wide: number, high: number, then?: () => void) {
  const key = 'wax:' + id;
  if (r.get(key)) return then?.();
  r.add(seal(r.game, 'wax', Array.isArray(at) ? r.p(...at) : at, {
    yaw,
    wide,
    high,
    gone: () => r.get(key) > 0,
    open() {
      r.set(key);
      then?.();
    },
  }));
}
/** The curtain across a planned door. */
export function waxDoor(r: Room, door: string, then?: () => void) {
  const q = r.doors[door];
  wax(r, door, q.at, q.yaw, q.wide + 0.2, q.high, then);
}

/**
 * The first thing anybody sees of the colours, at every way in: three pools under something that drips, each with what it can't abide next to it.
 * `size`: how big they are, against what a cellar without anything else in it wants.
 * Red under something that spits: it goes up by itself, by and by, and comes back. Blue by a loose wire. Yellow where one is going to walk.
 */
export function pools(r: Room, drop = 7, size = 1) {
  for (const [dye, R] of [['red', 1.5], ['blue', 1.6], ['yellow', 1.8]] as const)
    for (const at of spots(r, dye)) {
      spill(r, at, dye, R * size);
      drip(r, at, drop, dye, 0.7);
    }
  for (const at of spots(r, 'embers')) embers(r, at, 7);
  for (const at of spots(r, 'wire')) lead(r, at, 5);
}

/** Every eight seconds the shaft breathes out. It clears its throat first. */
export function breath(r: Room, at: V3, size: [w: number, h: number, d: number], force = 42) {
  const { game: g } = r,
    o = r.p(0, 0, 0),
    zone = r.m.zone('updraft', at.x - o.x, at.y - o.y, at.z - o.z, ...size, { force, on: false }),
    q = new T.Vector3();
  let t = 5,
    said = false;
  // Both needles run on the very same clock as the lift. One can read
  // the pressure from either door before committing to the grate.
  const needles = gauges.map(([side, u, y, R]) => {
    const pivot = new T.Group(), east = side === 'e';
    pivot.position.copy(east ? r.p(10.64, y, u) : r.p(u, y, -10.64));
    pivot.rotation.y = east ? -Math.PI / 2 : 0;
    const hand = new T.Mesh(new T.BoxGeometry(R * 0.07, R * 0.94, 0.056).translate(0, R * 0.23, 0), new T.MeshBasicMaterial({ color: 0x702119 }));
    pivot.add(hand);
    r.m.group.add(pivot);
    return hand;
  });
  r.every((dt) => {
    t -= dt;
    const near = at.distanceToSquared(g.player.pos) < 3600;
    const pressure = zone.on ? t / 3.4 : 1 - t / 4.6;
    for (const hand of needles) hand.rotation.z = 2 - 4 * pressure;
    if (t < 0.9 && !said && !zone.on) {
      said = true;
      if (near) g.sound.play('steam', at, { gain: 0.35, pitch: 0.6 });
      if (near) for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        g.fx.burst('steam', q.copy(at).add(new T.Vector3(2.36 * Math.sin(a), -0.25, 2.36 * Math.cos(a))), { count: 3, speed: 2.5, dir: new T.Vector3(0, 1, 0) });
      }
    }
    if (zone.on && near && Math.random() < dt * 16) g.fx.burst('steam', q.set(at.x + (Math.random() - 0.5) * size[0], at.y + Math.random() * size[1] * 0.6, at.z + (Math.random() - 0.5) * size[2]), { count: 2, speed: 5, dir: new T.Vector3(0, 1, 0) });
    if (t > 0) return;
    zone.on = !zone.on;
    t = zone.on ? 3.4 : 4.6;
    said = false;
    if (!zone.on || !near) return;
    g.sound.play('steam', at, { gain: 1, pitch: 0.7 });
    g.shake(0.15, at);
    steam(g, at, 2.4);
  });
}

/**
 * The pumps. A lead has come off over the vat, and every few seconds it lets go into the water; a pipe brings that out to a contact by the pump, and
 * three metres on is the other contact, and nothing between them. The rules of matter do the rest: a shock leaps from the first to whatever will
 * carry it, a pin, a wet line, a jar of rain on the floor, a crate that has been in the vat, or you, if you are blue. If what it reached is
 * touching the second as well, the pumps start. `flash`: what the room does each time. An animal in the gap is thrown clear, and the pump coughs once: that is all the telling there is.
 */
export function pumps(r: Room, water: number, flash: () => void = () => {}) {
  const { game: g } = r,
    [one, two] = spots(r, 'contact'),
    wire = r.mark('spark').at,
    pump = r.mark('pump').at,
    lamp = r.doors['dy-9'],
    rod = metal(r, 'rod', wire.clone().setY(water - 0.5)),
    high = { height: 2.2, radius: 0.35 },
    live = metal(r, 'contact-1', one, high),
    dead = metal(r, 'contact-2', two, { ...high, traits: {} });
  for (const e of [live, dead]) {
    e.tags.add('anchor');
    e.focus = (out) => out.copy(e.pos).setY(e.pos.y + 2);
  }
  const done = () => r.flag('#pumps');
  let turn = 0,
    check = -1,
    coughs = 0;
  /** One turn of the engine: all it can do is shake the pipes and light the lamp over its door for a moment. */
  const cough = (k: number) => {
    turn = Math.max(turn, k);
    g.sound.play('water.pump', pump, { gain: 0.5 + 0.5 * k, pitch: 0.8 });
    g.shake(0.2 + 0.4 * k, pump);
    g.fx.burst('steam', pump.clone().setY(pump.y + 3.4), { count: 10, speed: 4, dir: new T.Vector3(0, 1, 0) });
    const q = r.p(lamp.at[0] - 0.8, lamp.at[1] + 3.4, lamp.at[2]);
    g.fx.burst('spark', q, { count: 14, speed: 2, color: dyes.blue.glow });
  };
  if (done()) return;
  // Between the two posts. Whoever has stood there and seen it fall short twice is shown what would carry it: a jar of woad, or the pool of one that broke
  // on the way, to go through. Blue from top to toe, they carry it themselves.
  const gap = one.clone().lerp(two, 0.5),
    blue = () => !!g.player.traits?.conductive,
    jar = (e: Entity) => !!e.name?.startsWith('woad-jar');
  let short = 0,
    pool: V3 | null = null;
  r.off(g.bus.on('break', ({ what, at }) => void (jar(what as Entity) && (pool = r.p(0, 0, 0).setX(at.x).setZ(at.z)))));
  r.todo(() => {
    if (done()) return [];
    const between = { id: 'gap', at: gap, high: 1.2 };
    if (short < 2 || blue()) return [between];
    const jars = g.things.all.filter((e) => jar(e) && r.box.containsPoint(e.pos));
    if (jars.some((e) => e.carriedBy === g.player)) return [between];
    // Whole, it carries nothing yet: then it is about the jar.
    const set = jars.find((e) => !e.gone && Math.hypot(e.pos.x - gap.x, e.pos.z - gap.z) < 1.6);
    if (set) return [{ id: 'gap', at: set.pos, wide: set.radius, high: set.height }];
    const near = jars.filter((e) => !e.gone && !e.carriedBy).sort((a, b) => a.pos.distanceTo(g.player.pos) - b.pos.distanceTo(g.player.pos))[0];
    return [near ? { id: near.name!, at: near.pos, wide: near.radius, high: near.height } : pool ? { id: 'pool', at: pool, high: 0.4 } : between];
  });
  lead(r, wire, 5, {
    // It has nothing against anybody: it holds its breath for somebody who couldn't take another.
    on: () => !done() && !(g.player.hp <= 1 && g.player.pos.distanceTo(one) < 7),
    then() {
      flash();
      applyElement(rod, 'charge', 1, g);
      applyElement(live, 'charge', 1, g);
      // The chest becomes a solid floor when it settles, so the usual
      // ray to its centre stops at its own boards. The loose braid can
      // touch its wet iron strap without going through the chest.
      for (const e of g.things.near(gap, 1.25)) {
        if (e.kind !== 'crate' || e.gone || e.carriedBy || !e.matter || e.matter.wet <= 0.3 || e.matter.charge > 0.25) continue;
        if (e.pos.distanceTo(one) < 2 + e.radius && e.pos.distanceTo(two) < 2 + e.radius) applyElement(e, 'charge', 0.72, g);
      }
      check = 0.32;
    },
  });
  r.every((dt) => {
    if (check < 0 || (check -= dt) > 0 || done()) return;
    check = -1;
    const over = g.things.near(two, 4).filter((e) => {
      if (e === live || e === dead || !e.matter || e.gone || e.matter.charge < 0.25) return false;
      const y = Math.max(0, e.pos.y - two.y - 2.4);
      return Math.hypot(e.pos.x - two.x, y, e.pos.z - two.z) - e.radius < 2;
    });
    // Whoever holds the end of a line is touching what the other end is on.
    const line = g.player.line;
    if (line?.target === dead && g.player.matter!.charge > 0.25) over.push(g.player);
    // Off the live one it reaches for the other, and falls short of it.
    g.fx.burst('spark', live.pos.clone().setY(live.pos.y + 1.6), { count: 8, speed: 3.4, dir: two.clone().sub(one).normalize(), color: dyes.blue.glow });
    if (!over.length) return void (g.player.pos.distanceTo(gap) < 9 && short++);
    g.fx.burst('spark', dead.pos.clone().setY(dead.pos.y + 1.6), { count: 18, speed: 4, color: dyes.blue.glow });
    if (over.every((e) => e.tags.has('creature') && e.hp !== 0 && !e.carriedBy) && coughs++ < 40) return cough(0.4);
    cough(1);
    changed(g, { id: 'pumps', room: 'dye.steamlift', focus: r.p(lamp.at[0] - 0.8, lamp.at[1] + 3.4, lamp.at[2]).toArray(),
      picture: 'pumps', line: 'The pumps have opened the door to the Steam Lift.' });
    r.done('#pumps');
  });
}
