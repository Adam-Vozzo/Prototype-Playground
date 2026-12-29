/**
 * What moves in the Treadles besides animals. Water first: `pool` is water that can be let in and out, `ebb` takes what the shapes put in down to where it
 * stands after the Treadler. Then its machines: pump wheels, the diving bell, the crankshaft, the two pedals and what holds them down.
 */
import * as T from 'three';
import type { Entity, V3 } from '../../../game/types';
import type { Zone } from '../../../game/solids';
import { thing } from '../../../game/registry';
import { chemistry } from '../../../sim/elements';
import { Glows, shaft } from '../../../look/glow';
import { water, watersOf } from '../../../look/water';
import type { Mark, P3, Ride, Room } from '../../types';
import { deco, DEEP, HUE, iron, k, LEVEL, oak, shade, spline, stone, tau, tilted, tube, turned, without, type Box, type Coat, type P } from './bed';
import { sole } from './town';
import { bands, skylight } from './skylights';
import { spillway } from './current';
import { amber, sole as lampSole } from './oilers';
import { CRANK, LEFT, RIGHT } from './deep';
import { ballast } from './ballast';
import { BELL } from './shore';
import { GREEN, STOPS } from './well';

const v = new T.Vector3(),
  w = new T.Vector3();
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const soft = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x));
export const marks = (r: Room, name: string): Mark[] => (r.has(name) ? r.marks(name) : []);
export const spots = (r: Room, name: string): V3[] => marks(r, name).map((q) => q.at);
/** A point of the world in the room's own numbers. */
export const own = (r: Room, p: V3): P3 => w.copy(p).sub(r.p(0, 0, 0)).toArray() as P3;
const inside = (r: Room, p: V3, slack = 0) => r.box.min.x - slack < p.x && p.x < r.box.max.x + slack && r.box.min.y - 1 < p.y && p.y < r.box.max.y + 1 && r.box.min.z - slack < p.z && p.z < r.box.max.z + slack;
/** In the moment it happens. Not if it has already. */
export function when(r: Room, flag: string, then: () => void) {
  if (r.flag(flag)) return;
  let off: (() => void) | null = r.game.bus.on('flag', (e) => {
    if (e.flag !== flag || !off) return;
    off();
    off = null;
    then();
  });
  r.off(() => off?.());
}
/** Something one can put a hand to. */
export function handle(r: Room, id: string, at: V3 | P3, label: string | (() => string), use: () => void, ready: () => boolean = () => true, radius = 2): Entity {
  return r.add({
    ...thing('lever', new T.Group(), ['interact'], Array.isArray(at) ? r.p(...at) : at.clone()),
    planned: id,
    radius: 0.3,
    height: 1,
    interact: {
      get label() {
        return typeof label === 'string' ? label : label();
      },
      radius,
      ready,
      use,
    },
    update() {},
  } as unknown as Entity);
}
/** A glow that can be moved and dimmed. */
export function halo(r: Room, at: V3, color: number, size: number, level: number, waver = 0.2) {
  const g = new Glows();
  g.add(at, color, size, level, waver);
  g.show(r.m.group);
  const spot = g.mesh.geometry.getAttribute('aAt') as T.InstancedBufferAttribute;
  return {
    level: (n: number) => g.level(0, n),
    move(p: V3) {
      spot.setXYZ(0, p.x, p.y, p.z);
      spot.needsUpdate = true;
    },
  };
}

/** Whoever comes in at `door` finds the picture coming round to what the room is about. A hand on the camera has the say, and so has having gone on. */
export function glance(r: Room, door: string, yaw: number, pitch: number, ready = () => true) {
  const at = r.p(...r.doors[door].at),
    { rigging: c, input, player: p } = r.game;
  let left = 0;
  r.onEnter(() => void (left = ready() && p.pos.distanceTo(at) < 5 ? 2.4 : 0));
  r.every((dt) => {
    if (left <= 0) return;
    if (input.look.x || input.look.y || p.pos.distanceTo(at) > 9) return void (left = 0);
    left -= dt;
    const k_ = 1 - Math.exp(-dt * 3.2);
    c.yaw += Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw)) * k_;
    c.pitch += (pitch - c.pitch) * k_;
  });
}
/** While `ride` takes the hero up, the picture stays on what there is to see on the way. Once they turn it themselves it is theirs, until the next time. */
export function watch(r: Room, ride: Ride, yaw: number, pitch: number) {
  const { rigging: c, input, player: p } = r.game;
  let theirs = false;
  r.every((dt) => {
    if (!ride.moving || !ride.aboard(p.pos)) return void (theirs = false);
    if (input.look.x || input.look.y) theirs = true;
    if (theirs) return;
    const left = Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw));
    c.yaw += Math.sign(left) * Math.min(Math.abs(left) * 1.6, 1.4) * dt;
    c.pitch += (pitch - c.pitch) * (1 - Math.exp(-dt * 1.4));
  });
}
/** Daylight one can see, standing under every hole it falls through. */
export function beams(r: Room, mark: string, o: { long: number; wide: number; color: number; level: number; lean?: P3; up?: number }): T.Mesh[] {
  const way = new T.Vector3(...(o.lean ?? [0.08, -1, 0.05]));
  return spots(r, mark).map((at) => {
    const s = shaft(at.clone().addScaledVector(way, -(o.up ?? 0)), way, o.long, o.wide, o.color, o.level, 1.25);
    r.m.group.add(s);
    r.off(() => (s.geometry.dispose(), (s.material as T.Material).dispose()));
    return s;
  });
}

/* ---------- in every room ---------- */

/** Rings, planned things where the shape left a mark of their name, the bed, and air. */
export function furnish(r: Room, skip: string[] = []) {
  for (const q of marks(r, 'ring')) r.prop('ring', q.at, { yaw: q.yaw });
  for (const i of r.plan.items ?? []) if (r.has(i.id) && !skip.includes(i.id)) r.item(i.id, r.mark(i.id).at);
  if (r.has('bed') && r.plan.bed) r.bed(r.mark('bed').at, { yaw: r.mark('bed').yaw, ...(r.has('out') ? { out: r.mark('out').at } : {}) });
  bubbling(r);
}
/** Air going up, wherever the shape left some: strings of bubbles as high as their mark says, or as high as the water. */
function bubbling(r: Room, list = marks(r, 'bubbles').map((q, i) => ({ at: q.at, high: q.yaw, i })), vent?: Zone) {
  if (!list.length) return;
  const silver = new T.Color(0xd4f2ea),
    { game: g } = r;
  let t = r.rand() * 9;
  r.every((dt) => {
    t += dt;
    if (vent && !vent.on) return;
    const { strokes } = chemistry(g),
      top = g.solids.zone('water', v.copy(list[0].at).setY(list[0].at.y + 0.3))?.box.max.y ?? -1e9;
    for (const q of list) {
      if (q.at.distanceToSquared(g.camera.position) > 60 * 60) continue;
      const high = Math.min(q.high, top - q.at.y);
      if (high < 0.5) continue;
      const n = Math.min(14, Math.ceil(high * 1.5));
      for (let i = 0; i < n; i++) {
        const u = (t * 0.22 * (4 / Math.sqrt(high)) + i / n + q.i * 0.37) % 1,
          a = i * 2.4 + t * 1.6,
          s = 0.1 + 0.3 * (((i * 7) % 5) / 5) * (0.5 + u * 0.7);
        v.set(q.at.x + Math.sin(a) * 0.3 * (0.3 + u), q.at.y + u * high, q.at.z + Math.cos(a * 1.3) * 0.3 * (0.3 + u));
        // None of them hangs before the lens.
        const seen = T.MathUtils.smoothstep(v.distanceTo(g.camera.position), 1.4, 3.6);
        if (seen > 0) strokes.card(v, s, 'bubble', u > 0.96 ? 1 : 0, silver, 0.9 * seen, 0.35);
      }
    }
  });
}
/** One thud a minute, by the same clock in every room: she has her tail on it, and so has the loom. */
export function thud(r: Room, level: number | (() => number) = 1) {
  const { game: g } = r;
  let last = Math.floor(g.time / 60);
  r.every(() => {
    const n = Math.floor(g.time / 60);
    if (n === last) return;
    last = n;
    const loud = typeof level === 'number' ? level : level();
    if (loud < 0.02 || !inside(r, g.player.pos, 2)) return;
    g.sound.play('beat', g.player.pos, { gain: 0.6 * loud, pitch: 0.36 });
    g.shake(0.16 * loud);
    for (const q of spots(r, 'thud')) g.fx.burst('dust', q, { count: 12, speed: 1.4 });
  });
}

/* ---------- water ---------- */

export interface Pool {
  readonly y: number;
  /** Now, not by and by. */
  set(y: number): void;
  sheets: T.Object3D[];
  zones: Zone[];
}
/** Water with one surface that can go up and down, over several boxes of floor. `sheets`: what is drawn of it, x0, z0, x1, z1. */
export function pool(r: Room, y: number, boxes: Box[], sheets: [number, number, number, number][], o: { color?: number; murk?: number; mirror?: number } = {}): Pool {
  const { m } = r,
    color = o.color ?? DEEP,
    floor = r.p(0, 0, 0).y,
    zones = boxes.map((q) => m.zone('water', (q[0] + q[3]) / 2, q[1], (q[2] + q[5]) / 2, q[3] - q[0], q[4] - q[1], q[5] - q[2], { color })),
    drawn = sheets.map(([x0, z0, x1, z1]) => {
      const n = m.group.children.length;
      water(m, (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, z1 - z0, 0.1, color, { shallow: true, murk: o.murk ?? 0.35, mirror: o.mirror ?? 0x2e5a52, flow: [0.05, 0.03] });
      return m.group.children[n];
    }),
    p: Pool = {
      y,
      sheets: drawn,
      zones,
      set(to) {
        (p as { y: number }).y = to;
        boxes.forEach((q, i) => {
          zones[i].box.max.y = floor + clamp(to, q[1] + 0.01, q[4]);
          zones[i].on = to > q[1] + 0.05;
        });
        for (const s of drawn) {
          s.position.y = to;
          s.visible = to > 0.05;
        }
      },
    };
  p.set(y);
  return p;
}
/** When she lifts her tail while somebody is in here to see it, the water goes down as it will have gone down in every other room. */
export function ebb(r: Room, secs = 26) {
  const levels = LEVEL[r.id.split('.')[1]];
  if (!levels || levels[0] === levels[1] || r.flag('#treadler')) return;
  const floor = r.p(0, 0, 0).y,
    zones = r.game.solids.zones.filter((z) => z.kind === 'water').map((z) => ({ z, top: z.box.max.y })),
    sheets = watersOf(r.m.group).map((s) => ({ s, y: ((s as T.Mesh).geometry.getAttribute('position') as T.BufferAttribute).getY(0) }));
  when(r, '#treadler', () => {
    let t = 0;
    r.game.sound.play('water.down', r.game.player.pos);
    r.every((dt) => {
      if (t >= secs) return;
      t += dt;
      const y = floor + levels[0] + (levels[1] - levels[0]) * soft(t / secs);
      for (const { z, top } of zones) {
        z.box.max.y = Math.max(z.box.min.y + 0.01, Math.min(top, y));
        z.on = z.box.max.y > z.box.min.y + 0.05;
      }
      // Where all of it goes, what is left stands a finger deep, as `sheen` has it afterwards. Level with the floor the two would flicker.
      for (const { s, y: at } of sheets) s.position.y = Math.min(0, Math.max(y, floor + 0.035) - at);
      if (Math.floor(t / 5) !== Math.floor((t - dt) / 5)) (r.game.sound.play('water.down', r.game.player.pos, { gain: 0.8 }), r.game.shake(0.1));
    });
  });
}

/** The Last Pedal (`foot`) drains, the Chapel does not. Both shutters follow the water, including an already dry load. */
export function sluices(r: Room) {
  const { game: g, m } = r,
    [x, landing] = r.doors['tr-13'].at,
    [, sill, z] = r.doors['tr-14'].at,
    origin = r.p(0, 0, 0),
    lake = g.solids.zones.find((q) => q.kind === 'water'),
    level = () => lake?.on ? lake.box.max.y - origin.y : 0,
    brass = deco({ tex: 'plateiron', tint: 0xffb235, glow: 0.69 }),
    band = deco({ tex: 'plateiron', tint: 0x604037, glow: 0.22 }),
    float = m.part(() => {
      turned(m, 0, -0.47, 0, [[0, 0.13], [0.14, 0.34], [0.34, 0.45], [0.62, 0.45], [0.8, 0.34], [0.94, 0.13]], 12, brass);
      turned(m, 0, -0.06, 0, [[0, 0.47], [0.12, 0.47]], 12, band);
    }),
    lock = pool(r, landing, [[x - 1.54, landing, 21.15, x + 1.54, landing + 3.31, 24]], [[x - 1.54, 21.15, x + 1.54, 23.96]], { color: HUE.chapel, murk: 0.16 }),
    leaf = m.part(() => {
      m.box(0, -3.32, 0, 3.05, 3.32, 0.21, { ...oak, solid: 'wood', cell: 4 });
      for (const h of [-3.23, -2.49, -1.73, -0.97, -0.22]) m.box(0, h, 0, 3.11, 0.12, 0.29, band);
      for (const s of [-1, 1]) m.box(s * 1.19, -3.27, 0, 0.16, 3.24, 0.31, brass);
    }, true);
  m.place(float, 24.41, sill, z - 1.77);
  m.place(leaf, x, landing + 3.32, 21.15);
  let open = 1, wet = false, depth = 0;
  const high = () => level() > sill && g.world?.here?.id === r.id,
    pumping = () => g.world?.here?.id === r.id && level() < landing + 3.3 && (!wet || depth < 3.3);
  // Binding lasts only as long as this particular live room. The old room can go after its replacement is ready.
  const bind = (id: string, test: () => boolean) => {
    const door = g.world?.doors.get(id);
    if (door) {
      door.interlock = test;
      r.off(() => {
        if (door.interlock === test) door.interlock = undefined;
      });
    }
    return door;
  };
  // Air trapped under the treadplate comes up through its edges when the
  // weight lifts. There is time to look for the way out while the lake falls.
  const air = m.zone('air', -0.1, 0, 0, 7.4, 8, 7.4, { on: r.flag('#treadler') });
  bubbling(r, [[-2, 3], [2.8, 1.8], [2.8, -2.6], [-3, -2]].map(([x, z], i) => ({ at: r.p(x, 0.36, z), high: 8, i })), air);
  // The strip of glass in the lintel and its reflection under the landing.
  const gold = 0xffc36b,
    glass = m.part(() => {
      for (const y of [3.5, -0.55]) {
        const x = y > 0 ? 24.85 : 20.95;
        m.box(x, y, 0, 0.2, 0.22, 4.1, deco({ tint: 0xffdf9b, glow: 1.5 }));
        for (let i = -3; i <= 3; i++) m.box(x - 0.07, y - 0.05, i * 0.66, 0.19, 0.32, 0.062, band);
      }
    }),
    sun = m.lamp(22.8, sill + 2.2, z, gold, 16, 6),
    under = m.lamp(20.1, sill - 1, z, gold, 21, 4),
    light = halo(r, r.p(24.6, sill + 3.6, z), gold, 7, 0),
    reflection = halo(r, r.p(20.68, sill - 0.44, z), gold, 6, 0);
  m.place(glass, 0, sill, z);
  let lit = air.on ? 1 : 0;
  when(r, '#treadler', () => (air.on = true));
  // The world hangs the doors after the room is furnished.
  let chapel: ReturnType<typeof bind>, climb: ReturnType<typeof bind>;
  r.every((dt) => {
    lit = Math.min(1, lit + (air.on ? dt * 0.7 : 0));
    glass.node.visible = lit > 0;
    light.level(lit * 0.9);
    reflection.level(lit * 0.72);
    sun.on = under.on = lit;
    chapel ??= bind('tr-13', pumping);
    climb ??= bind('tr-14', high);
    const y = level();
    float.node.position.y = origin.y + sill + clamp(y - sill + 0.68, 0.68, 4.33);
    // At high water both sides are flooded. As the lake drops the lip closes before the Chapel can open.
    if (y >= landing + 3.3) wet = false;
    else if (g.world?.here?.id === r.doors['tr-13'].to) {
      // A closed door puts the room behind it to sleep. On first sight from the Chapel the lock is already full.
      wet = true;
      depth = 3.3;
      open = 0;
    } else {
      const p = v.copy(g.player.pos).sub(origin),
        aligned = Math.abs(p.x - x) < 1.53 && p.y > landing - 0.6 && p.y < landing + 3.32;
      if (!aligned || p.z < 21.92) wet = false;
      else if (p.z >= 24) wet = true;
      else if (p.z > 22.02 && g.player.vel.z > 0.1) wet = true;
      else if (p.z < 23.06 && g.player.vel.z < -0.1) wet = false;
    }
    // Never drain into an open outer door or fill against an open inner one.
    const want = wet ? 3.3 : 0;
    if (wet ? open === 0 : !chapel?.ajar) depth += clamp(want - depth, -dt * 6, dt * 6);
    const lift = wet || depth > 0 ? 0 : 1;
    open += clamp(lift - open, -dt * 2.8, dt * 2.8);
    leaf.node.scale.y = Math.max(0.01, 1 - open);
    leaf.node.visible = open < 1;
    leaf.mover!.solid = open < 0.97;
    lock.set(landing + depth);
    lock.sheets[0].visible = depth > 0.04 && depth < 3.29 && y < landing + depth;
  });
}

/* ---------- pumps ---------- */

/** A hand wheel on a post. It turns when it is turned. */
export function wheel(r: Room, at: Mark, label: () => string, use: () => void, ready: () => boolean): { spin(n: number): void } {
  const { m } = r,
    p = own(r, at.at),
    post = m.part(() => {
      m.box(0, 0, 0, 0.7, 0.24, 0.7, { ...iron, cell: 99 }, 'b');
      turned(m, 0, 0.24, 0, [[0, 0.2], [0.1, 0.13], [1.02, 0.11]], 8, { ...iron, cell: 99 });
      if (r.id === 'treadles.right') {
        const brass = deco({ ...iron, solid: false, tint: 0xe9aa59, glow: 0.32 });
        turned(m, 0, 0.72, 0, [[0, 0.13], [0.08, 0.22], [0.32, 0.22], [0.4, 0.13]], 8, brass);
        m.bar([0, 0.92, 0], [0, 0.92, 1.58], 0.092, brass, 8);
      }
    }, true),
    head = m.part(() => {
      const red = deco({ ...iron, tint: r.id === 'treadles.right' ? 0xffba47 : 0xfe4523, glow: r.id === 'treadles.right' ? 0.96 : 0.52 }),
        n = 14;
      tube(m, Array.from({ length: n + 1 }, (_, i): P => [Math.sin((i / n) * tau) * 0.62, 0, Math.cos((i / n) * tau) * 0.62]), 0.06, red, { n: 5, caps: false });
      for (let i = 0; i < 4; i++) m.bar([0, 0, 0], [Math.sin((i * tau) / 4) * 0.6, 0, Math.cos((i * tau) / 4) * 0.6], 0.045, red, 5);
      turned(m, 0, -0.08, 0, [[0, 0.13], [0.2, 0.09]], 8, red);
    });
  m.place(post, ...p, at.yaw);
  m.place(head, p[0], p[1] + 1.24, p[2], at.yaw);
  let left = 0;
  handle(r, 'wheel', at.at, label, use, ready, 2.2);
  r.every((dt) => {
    if (left < 0.01) return;
    const go = Math.min(left, dt * 5);
    left -= go;
    head.node.rotation.y += go;
  });
  return { spin: (n) => void (left += n) };
}
/**
 * The water in the Windlass is its lift. It stands a metre under one of four landings, or at the floor, and there is a wheel at each of the five. A wheel with
 * the water at hand lets it down by one; from anywhere else it fetches it; the one at the bottom lets it all in, or all out. So whoever stands at a wheel has a way on,
 * and there is always a wheel to stand at.
 */
export function windlass(r: Room) {
  const { game: g } = r,
    W = r.plan.size![0],
    D = r.plan.size![2],
    last = STOPS.length - 1,
    out = ['tr-2', 'tr-3'].map((d) => r.doors[d]),
    at = r.p(0, 0, 0);
  let stop = r.get('stop');
  const p = pool(r, STOPS[stop], [[-W / 2, 0, -D / 2, W / 2, STOPS[0], D / 2]], [[-W / 2 + 0.55, -D / 2 + 0.55, W / 2 - 0.55, D / 2 - 0.55]], { color: GREEN, murk: 0.03, mirror: 0x24503c });
  let y = STOPS[stop],
    told = 0;
  const go = (to: number) => {
      if (to === stop) return;
      g.sound.play('water.pump', g.player.pos);
      g.sound.play(to > stop ? 'water.down' : 'water.up', g.player.pos, { gain: 0.8 });
      r.set('stop', (stop = to));
    },
    snap = (to: number) => {
      r.set('stop', (stop = to));
      p.set((y = STOPS[to]));
    },
    still = () => Math.abs(y - STOPS[stop]) < 0.3;
  marks(r, 'wheel').forEach((q, i) => {
    const mine = () => stop === i,
      h = wheel(
        r,
        q,
        () => (i === last ? (stop ? 'Let the water in' : 'Let the water out') : mine() ? 'Let the water down' : stop > i ? 'Fetch the water up' : 'Let the water down to here'),
        () => {
          go(i === last ? (stop ? 0 : last) : mine() ? i + 1 : i);
          h.spin(9);
        },
        still,
      );
  });
  // From the Lamp Room and the bell one comes in at the floor: nobody opens a door on twenty metres of water.
  const below = () => {
    const { pos } = g.player;
    return !inside(r, pos) && out.some((d) => v.set(d.at[0], d.at[1], d.at[2]).add(at).distanceToSquared(pos) < 40 * 40 && pos.x < at.x - W / 2);
  };
  r.onEnter((from) => {
    if (from === 'treadles.lamproom' || from === 'treadles.divingbell' || (!from && g.player.pos.y < at.y + 5)) stop !== last && snap(last);
  });
  r.every((dt) => {
    if (stop !== last && below()) snap(last);
    // Up to a shutter at the bottom from this side, with the water in: it is the plug, and it goes.
    if (stop !== last && y > 1 && inside(r, g.player.pos) && g.player.pos.y < at.y + 3 && out.some((d) => Math.hypot(d.at[0] + at.x - g.player.pos.x, d.at[2] + at.z - g.player.pos.z) < 2.6)) go(last);
    const to = STOPS[stop];
    if (Math.abs(to - y) < 0.005) return;
    // Whoever is afloat on it goes down no faster than they can keep up with: put down at the bottom with the lake in, one is.
    const riding = to < y && inside(r, g.player.pos) && g.player.pos.y > at.y + y - 4 && g.player.pos.y < at.y + y + 2 && !g.player.grounded,
      fast = riding ? 1.9 : Math.abs(to - y) > 8 ? 5 : 2.6;
    y += clamp(to - y, -fast * dt, fast * dt);
    p.set(y);
    if ((told -= dt) < 0) {
      told = 0.45;
      g.fx.burst('splash', v.set(at.x - 2, at.y + y, at.z + 3.1), { count: 8, speed: 3 });
      g.shake(0.03);
    }
  });
  return p;
}

/* ---------- the diving bell ---------- */
const brass: Coat = { tex: 'plateiron', tint: 0xe8bc5c, glow: 0.1, cell: 3, solid: 'metal' };
/** What the water is in there: ink. */
export const INK = 0x14303f;
/** It is your hat, eight metres tall. It takes its air down with it, and the water under it stays at its rim. */
export function divingBell(r: Room): Ride {
  const { m, game: g } = r,
    { at: B, down, r: R, high } = BELL,
    level = r.has('water') ? own(r, r.mark('water').at)[1] : 0,
    n = 20,
    hole = 1.5,
    edging = deco({ tex: 'iron', tint: 0x835339, cell: 99 }),
    burnished = deco({ tex: 'iron', tint: 0xfac673, glow: 0.26, cell: 99 }),
    ride = r.ride({
      id: 'bell',
      // On a fresh load the player's height still belongs to the last
      // room when enter runs. Use the actual approach to call the bell.
      meet: false,
      at: B,
      size: [R * 1.9, R * 1.9],
      stops: [0, down],
      speed: 2,
      lever: [-1.9, 1.9],
      calls: [[B[0] + R + 1.9, B[1], 1], null],
      names: ['Up', 'Down'],
      build() {
        ballast(m, R);
        // A floor with a round hole in it: that is the way out, at the bottom.
        for (let i = 0; i < n; i++) {
          const [a, e] = [(i / n) * tau, ((i + 1) / n) * tau],
            q = (t: number, s: number, y: number): P => [Math.sin(t) * s, y, Math.cos(t) * s];
          m.quad(q(a, R, 0), q(e, R, 0), q(e, hole, 0), q(a, hole, 0), { ...oak, tint: 0xd0d6c4, cell: 99 });
          m.quad(q(a, hole, -0.3), q(e, hole, -0.3), q(e, R, -0.3), q(a, R, -0.3), { ...iron, cell: 99 });
          m.quad(q(a, hole, 0), q(e, hole, 0), q(e, hole, -0.3), q(a, hole, -0.3), { ...iron, cell: 99 });
          // Its side, but for a doorway to the east. Above it the brim's band, and the crown.
          const mid = (a + e) / 2,
            east = Math.abs(mid - Math.PI / 2) < 0.34,
            wall = (s0: number, y0: number, s1: number, y1: number, tint = brass.tint) => m.quad(q(a, s0, y0), q(e, s0, y0), q(e, s1, y1), q(a, s1, y1), { ...brass, tex: 'brass', tint: tint === brass.tint ? 0xe3a246 : tint, glow: 0.26, double: true });
          if (!east) wall(R, -0.6, R, 3);
          else wall(R, -0.6, R, 0);
          wall(R, 3, R, 3.7, 0x8a4a3a);
          // Under the brim it is lit, so that who stands below it sees a ring of lamplight and a way in.
          m.quad(q(a, hole + 0.02, -0.33), q(e, hole + 0.02, -0.33), q(e, hole + 0.5, -0.33), q(a, hole + 0.5, -0.33), { tint: k.hue.lamp, glow: 0.95, solid: false, cell: 99 });
          wall(R, 3.7, R * 0.94, 4.6);
          wall(R * 0.94, 4.6, R * 0.62, high);
          wall(R * 0.62, high, 0.3, high + 0.3);
          wall(R, -0.6, R + 0.5, -0.75, 0xd0b070);
        }
        // Rebates at the sides of the opening, and a rolled lip where the boards end.
        for (const side of [-1, 1]) m.at(0, 0, 0, Math.PI / 2 + side * tau / n, () => {
          m.box(0, -0.04, R, 0.18, 3.14, 0.31, edging);
          m.box(0, 0, R + 0.16, 0.09, 3, 0.05, burnished);
        });
        turned(m, 0, 0, 0, [[-0.16, hole - 0.01], [0.02, hole - 0.01], [0.04, hole + 0.07], [0, hole + 0.14]], n, edging, { caps: false, inner: true });
        // Its windows, eight of them, in the slope over the band. There is always somebody's lamp behind.
        for (let i = 0; i < 8; i++) m.at(0, 0, 0, (i / 8) * tau, () => tilted(m, 0, 4.18, R * 0.96 + 0.02, 0, 1.31, 0, () => {
          turned(m, 0, 0, 0, [[0, 0.62], [0.14, 0.62], [0.16, 0.46]], 12, deco({ ...brass, tint: 0xf4d890, cell: 99 }));
          turned(m, 0, 0.15, 0, [[0, 0.46], [0.01, 0.46]], 12, deco({ tint: k.hue.lamp, glow: 1, cell: 99 }));
        }));
        // A mitred bench on iron knees. Leave room behind the door for it to run round the inside of the bell.
        for (let i = 0; i < 6; i++) {
          const a = Math.PI + 0.35 + i * 0.36;
          m.at(0, 0, 0, a, () => {
            const front = R - 1.15, back = R - 0.35, cut = Math.tan(0.178);
            m.prism([[-back * cut, back], [back * cut, back], [front * cut, front], [-front * cut, front]], 0.5, 0.62, { ...oak, cell: 99 });
            m.box(0, 0.36, R - 0.51, 0.14, 0.14, 1.14, edging, 't');
            m.bar([0, 0.04, R - 0.06], [0, 0.4, R - 0.96], 0.095, edging, 4);
          });
        }
        turned(m, 0, high + 0.3, 0, [[0, 0.7], [0.5, 0.5], [0.9, 0.2]], 8, { ...iron, cell: 99 });
      },
    }),
    chain = m.part(() => {
      for (let i = 0; i < 8; i++) m.box(0, i / 8, 0, i % 2 ? 0.34 : 0.12, 0.13, i % 2 ? 0.12 : 0.34, deco({ ...iron, cell: 99 }));
    }),
    door = m.part(() => {
      const q = (t: number, y: number): P => [Math.sin(t) * (R - 0.18), y, Math.cos(t) * (R - 0.18)];
      for (let i = 0; i < 4; i++) {
        const [a, e] = [Math.PI / 2 - 0.37 + i * 0.185, Math.PI / 2 - 0.37 + (i + 1) * 0.185];
        m.quad(q(a, 0), q(e, 0), q(e, 3), q(a, 3), { ...brass, tint: 0x9a8450, double: true });
      }
    }, true),
    lamp = m.lamp(B[0], B[1] + 4, B[2], k.hue.lamp, 11, 2.4),
    // What comes out at the bottom of it, and at its windows.
    below = m.lamp(B[0], B[1] - 1.6, B[2], k.hue.lamp, 17, 3.2),
    glow = halo(r, r.p(B[0], B[1] + 4.2, B[2]), k.hue.lamp, 1.6, 0.6),
    under_ = halo(r, r.p(B[0], B[1] - 0.8, B[2]), k.hue.lamp, 4.4, 0.4, 0.05),
    top = r.p(...B).y + 7.2,
    floor = r.p(0, 0, 0).y;
  m.place(chain, B[0], B[1] + high + 1, B[2]);
  m.place(door, ...B);
  // The water in the room, but for three columns that fill the bell's own round.
  const [X, D] = [r.plan.size![0] / 2, r.plan.size![2] / 2],
    cols: Box[] = [[B[0] - 3.8, 0, -1.6, B[0] + 3.8, level, 1.6], [B[0] - 3, 0, 1.6, B[0] + 3, level, 3.2], [B[0] - 3, 0, -3.2, B[0] + 3, level, -1.6]];
  r.onEnter((from) => {
    if (!ride.moving) ride.go(from === 'treadles.firstsump' ? 1 : 0);
  });
  const ink = { color: 0x092e31, murk: 0.024, mirror: 0x14544d };
  const under = level > 0.1 ? { rest: pool(r, level, without([-X, 0, -D, X, level, D], cols), [[-X + 0.6, -D + 0.6, X - 0.6, D - 0.6]], ink), mine: pool(r, level, cols, [], ink), eye: pool(r, 0, [], [[B[0] - hole, -hole, B[0] + hole, hole]], ink) } : null;
  let shut = 0;
  r.every((dt) => {
    const y = ride.node.position.y,
      rim = y - 0.25 - floor;
    lamp.at.set(ride.node.position.x, y + 4, ride.node.position.z);
    glow.move(v.copy(lamp.at));
    below.at.set(ride.node.position.x, y - 1.6, ride.node.position.z);
    under_.move(v.copy(below.at).setY(y - 0.8));
    chain.node.position.y = y + high + 1;
    chain.node.scale.y = Math.max(0.5, top + 0.4 - (y + high + 1));
    const closed = ride.moving || ride.stop === 1;
    shut += clamp((closed ? 1 : 0) - shut, -dt * 1.6, dt * 1.6);
    // Slide sideways under the red band. Lifting it would drive it through the sloping crown.
    door.node.position.copy(ride.node.position);
    door.node.rotation.y = (1 - shut) * 0.74;
    if (!under) return;
    const wet = Math.min(level, rim);
    under.mine.set(wet);
    // What is seen in the hole in its floor. Before it touches, that is only the lake a long way down.
    under.eye.set(rim < level ? rim : -1);
    if (ride.moving && rim < level && Math.random() < dt * 9) {
      const a = Math.random() * tau;
      g.fx.burst('splash', v.set(ride.node.position.x + Math.sin(a) * (R + 0.4), floor + level, ride.node.position.z + Math.cos(a) * (R + 0.4)), { count: 3, speed: 1.4 });
    }
  });
  return ride;
}

/* ---------- the shaft ---------- */
/** Four elbows and a gear. It lay still for eleven generations; afterwards it goes round once a minute, with everybody's washing on it. */
export function crankshaft(r: Room) {
  const { m, game: g } = r,
    { s, turn, z } = CRANK,
    at = r.mark('crank').at,
    each = s * 0.5,
    t = s * 0.07,
    far = s * 0.2,
    // Bronze, so that it can be told from what it lies on at any distance: the one great thing down here.
    bright: Coat = { ...iron, tex: 'brass', uv: 2.35, tint: 0xffb467, glow: 0.69, solid: 'metal', cell: 6 },
    web: Coat = { ...iron, tex: 'plateiron', uv: 4, tint: 0xed813f, glow: 0.76, cell: 6 },
    lip = deco({ tex: 'plain', tint: 0xffc266, glow: 1.12, cell: 9 }),
    seal = deco({ tex: 'plateiron', tint: 0x382435, glow: 0.16 }),
    /** One cheek of an elbow, flat, across the shaft at `zz`: round about the throw, and wide on the other side, where the weight is that balances it. */
    cheek = (zz: number) => {
      const pts: [number, number][] = [],
        [r0, r1] = [t * 2.7, t * 1.65],
        h = t * 0.55;
      for (let i = 0; i <= 6; i++) pts.push([Math.cos((i / 6) * Math.PI) * r1, far + Math.sin((i / 6) * Math.PI) * r1]);
      for (let i = 0; i <= 8; i++) pts.push([-Math.cos(((i / 8) * 1.24 - 0.12) * Math.PI) * r0, -t * 0.7 - Math.sin(((i / 8) * 1.24 - 0.12) * Math.PI) * r0]);
      const at = (i: number, e: number): P => [pts[i % pts.length][0], pts[i % pts.length][1], zz + e * h];
      for (let i = 0; i < pts.length; i++) {
        m.quad(at(i + 1, 1), at(i, 1), at(i, -1), at(i + 1, -1), web);
        m.tri([0, far * 0.4, zz + h], at(i, 1), at(i + 1, 1), web);
        m.tri([0, far * 0.4, zz - h], at(i + 1, -1), at(i, -1), web);
      }
      // A boss where the shaft goes through and one at the throw, and bolts round the weight.
      const plate = deco({ ...iron, tex: 'plain', tint: 0xe8b468, glow: 0.24, cell: 99 });
      for (const e of [-1, 1]) {
        const disc = (x: number, y: number, rad: number, thick: number) => tilted(m, x, y, zz + e * h, e > 0 ? 0 : Math.PI, Math.PI / 2, 0, () => turned(m, 0, 0, 0, [[0, rad], [thick, rad * 0.86]], 12, plate));
        // Catch the light on the two raised edges of the casting.
        tube(m, [...pts, pts[0]].map(([x, y]): P => [x * 0.975, y * 0.975, zz + e * h]), 0.095, lip, { n: 6, caps: false });
        disc(0, far, t * 1.16, 0.12);
        disc(0, 0, t * 1.3, 0.12);
        for (let i = 0; i < 5; i++) disc(-Math.cos((0.14 + i * 0.18) * Math.PI) * r0 * 0.78, -t * 0.7 - Math.sin((0.14 + i * 0.18) * Math.PI) * r0 * 0.78, 0.24, 0.1);
      }
    },
    part = m.part(() => {
      z.forEach((zz, i) => {
        const a = turn[i],
          e = (o: number, zAt: number): P => [Math.sin(a) * o, Math.cos(a) * o, zAt];
        for (const side of [-1, 1]) {
          tube(m, [[0, 0, zz + side * each], [0, 0, zz + side * s * 0.14]], t, bright, { n: 9 });
          // The two narrow rings sit clear of the bearing. The oil stripe
          // runs into the collar, dark against the polished neck.
          const along = (d: number): P => [0, 0, zz + side * d];
          m.bar(along(5.19), along(5.71), t * 1.035, seal, 16);
          for (const d of [5.15, 5.68]) m.bar(along(d), along(d + 0.095), t * 1.05, lip, 16);
          // A web either side of the throw.
          m.at(0, 0, zz + side * s * 0.17, 0, () => tilted(m, 0, 0, 0, 0, 0, -a, () => cheek(0)));
        }
        tube(m, [e(far, zz - s * 0.17), e(far, zz + s * 0.17)], t * 0.9, bright, { n: 9 });
        // The two black oil seals show where the cross pin turns. A fresh
        // band of brass on either side is still bright under the water.
        for (const sign of [-1, 1]) {
          const at = (d: number) => e(far, zz + sign * d);
          m.bar(at(2.58), at(3.22), t * 1.1, seal, 20);
          for (const d of [2.53, 2.86, 3.14]) m.bar(at(d), at(d + 0.1), t * 1.13, lip, 20);
        }
        // Rings on it, polished.
        for (const side of [-1, 1]) m.at(0, 0, zz + side * s * 0.31, 0, () => tilted(m, 0, 0, 0, 0, Math.PI / 2, 0, () => turned(m, 0, -0.35, 0, [[0, t * 1.12], [0.12, t * 1.24], [0.6, t * 1.24], [0.7, t * 1.12]], 18, lip, { caps: false })));
      });
      tube(m, [[0, 0, z[0] - each - 5], [0, 0, z[0] - each]], t, bright, { n: 9 });
      // Beyond the last bearing, on the same casting. Only the throw spans the gap between the two cheeks.
      tilted(m, 0, 0, z[3] + each - 1.8, 0, Math.PI / 2, 0, () => {
        const rim = { ...iron, tint: 0xb3b8a2, glow: 0.21, cell: 99 };
        turned(m, 0, 0, 0, [[0, 2.3], [0.25, 2.6], [0.3, 4.5], [0.14, 4.7], [0.14, 5.15], [1.5, 5.15], [1.5, 4.6], [1.3, 4.5], [1.3, 2.4], [1.74, 2.1]], 24, rim);
        for (let i = 0; i < 24; i++) m.at(0, 0, 0, (i / 24) * tau, () => m.box(0, 0.24, 5.37, 0.65, 1.16, 0.66, rim, 'n'));
      });
    }, true),
    p = own(r, at);
  m.place(part, ...p);
  // The washing. It is somebody's bedspread, and there is a sheet behind it.
  if (r.flag('#treadler')) {
    const cloths = m.part(() => {
      const zz = z[2],
        q = turn[2];
      for (const [i, e] of [-2.2, 1.6].entries()) m.at(0, 0, zz + e, 0, () => tilted(m, 0, 0, 0, 0, 0, -q, () => {
        const wide = i ? 2.6 : 3.4,
          top = far + t * 0.95;
        for (const side of [-1, 1]) m.quad([side * t, top, side * wide * -0.5], [side * t, top, side * wide * 0.5], [side * t * 1.5, top - 5.4 + i, side * wide * 0.5], [side * t * 1.5, top - 5.4 + i, side * wide * -0.5], { tex: 'quilt', tint: i ? 0xf4e8d0 : 0xe8503c, glow: 0.2, double: true, solid: false });
        m.quad([-t, top, wide / 2], [t, top, wide / 2], [t, top, -wide / 2], [-t, top, -wide / 2], { tex: 'quilt', tint: i ? 0xf4e8d0 : 0xe8503c, glow: 0.2, double: true, solid: false });
      }));
    });
    m.place(cloths, ...p);
    r.every(() => void (cloths.node.rotation.z = part.node.rotation.z));
  }
  let a = r.flag('#treadler') ? (g.time / 60) * tau : 0,
    pace = r.flag('#treadler') ? 1 : 0;
  r.every((dt) => {
    pace += clamp((r.flag('#treadler') ? 1 : 0) - pace, -dt / 8, dt / 8);
    if (!pace) return;
    a += (dt * tau * pace) / 60;
    part.node.rotation.z = -a;
  });
}
/** A paddle wheel on the wall that the shaft turns. A patch goes round on it, once a minute. */
export function paddles(r: Room, item: string) {
  const { m } = r,
    at = r.mark('wheel').at,
    R = 6.4,
    part = m.part(() => {
      const rim = { ...iron, tint: shade(k.hue.iron, 1.3), cell: 4 };
      for (const x of [-1.2, 1.2]) {
        tube(m, Array.from({ length: 19 }, (_, i): P => [x, Math.cos((i / 18) * tau) * R, Math.sin((i / 18) * tau) * R]), 0.16, deco(rim), { n: 5, caps: false });
        for (let i = 0; i < 6; i++) m.bar([x, 0, 0], [x, Math.cos((i / 6) * tau) * R, Math.sin((i / 6) * tau) * R], 0.12, deco(rim), 5);
      }
      for (let i = 0; i < 12; i++) tilted(m, 0, 0, 0, 0, (i / 12) * tau, 0, () => m.box(0, R - 1.3, 0, 2.6, 1.5, 0.16, { ...oak, solid: 'wood', cell: 99 }));
      tube(m, [[-3, 0, 0], [1.8, 0, 0]], 0.6, iron, { n: 8 });
    }, true),
    p = own(r, at);
  m.place(part, ...p);
  const e = r.flag('#treadler') ? r.item(item, at) : null;
  let a = 0;
  r.every((dt) => {
    if (!r.flag('#treadler')) return;
    a += (dt * tau) / 60;
    part.node.rotation.x = a;
    if (e && !e.gone) {
      e.pos.set(at.x + 1.7, at.y + Math.cos(a) * (R - 0.4), at.z + Math.sin(a) * (R - 0.4));
      e.node.position.copy(e.pos);
    }
  });
}
/** Over the way north: an iron flap on hinges, bars in it, and the whole hall leaning on it. Nothing locks it. When the water goes, it opens. */
export function flap(r: Room) {
  const { m, game: g } = r,
    at = r.mark('flap').at,
    H = 3.4,
    part = m.part(() => {
      const c = { ...iron, solid: 'metal' as const, cell: 2 };
      for (const x of [-1.65, 1.65]) m.box(x, -H, 0, 0.5, H, 0.3, c);
      m.box(0, -H, 0, 2.8, 0.9, 0.3, c);
      m.box(0, -0.7, 0, 2.8, 0.7, 0.3, c);
      for (let i = 0; i < 6; i++) m.bar([-1.15 + i * 0.46, -H + 0.8, 0], [-1.15 + i * 0.46, -0.6, 0], 0.08, { ...iron, cell: 99 }, 5);
      m.clip(0, -H + 0.9, 0, 2.8, 1.8, 0.2, 'metal');
      for (const x of [-1.2, 1.2]) turned(m, x, -0.1, 0.16, [[0, 0.26], [0.3, 0.26]], 8, deco({ ...iron, cell: 99 }));
      // Weed that grew across the hinge.
      for (const x of [-1.5, -0.3, 0.9]) m.card(x, -H * 0.5, 0.2, 0.5, 1.6, 0.3 * x, { tex: 'weed', tint: k.hue.weed });
    }, true),
    p = own(r, at);
  m.place(part, ...p);
  const open = () => r.flag('#treadler');
  let up = open() ? 1 : 0,
    creak = 0;
  part.node.rotation.x = -up * 1.35;
  const e = r.read('tr-flap', v.copy(at).setY(at.y - 1.6).clone(), { title: 'An Iron Flap', sort: 'HELD BY WATER', tone: 'use', text: 'The flap opens when the Treadler lets the water down. No lock, no bolt. There are gardens on the other side.' }, 1.4);
  r.add({
    ...thing('lever', new T.Group(), ['interact'], v.copy(at).setY(at.y - 3).clone()),
    radius: 0.4,
    height: 2,
    interact: {
      label: 'Push',
      radius: 2.2,
      ready: () => !open(),
      use: () => {
        creak = 1;
        g.sound.play('creak', at, { gain: 0.8, pitch: 0.7 });
        g.ui?.toast('It moves a finger’s breadth. The water moves it back.');
      },
    },
    update() {},
  } as unknown as Entity);
  r.every((dt) => {
    if (open() && !e.gone && up > 0.5) e.gone = true;
    // It waits until the hall is down to its sill.
    const free = open() && !g.solids.zone('water', v.copy(at).add(w.set(0, -2.6, 1.5)));
    up += clamp((free ? 1 : 0) - up, 0, dt / 2.4);
    creak = Math.max(0, creak - dt * 1.4);
    part.node.rotation.x = -soft(up) * 1.35 - Math.sin(creak * Math.PI) * 0.03;
  });
}

/* ---------- the two pedals ---------- */
const tread: Coat = { tex: 'treadplate', tint: shade(k.hue.iron, 1.1), solid: 'metal', cell: 3 };
/** The two illuminated soles are telltales for the two pedals. Their recessed
 * lamps go out with them, leaving the red wool to the Chapel. */
export function armLights(r: Room) {
  const { m } = r;
  for (const side of [1, -1] as const) {
    const flag = side === 1 ? '#left' : '#right';
    if (r.flag(flag)) continue;
    const q = r.mark(side === 1 ? 'leftSole' : 'rightSole'),
      [x, y, z] = own(r, q.at),
      dx = Math.sin(q.yaw), dz = Math.cos(q.yaw),
      lamp = m.lamp(x + dx * 2, y - 1, z + dz * 2, k.hue.lamp, 11, 2.4),
      glow = halo(r, r.p(x + dx, y, z + dz), k.hue.lamp, 5, 0.22),
      lit = m.part(() => {
        lampSole(m, x + dx * 0.018, y, z + dz * 0.018, q.yaw, 6, side, amber, true);
        for (const stud of spots(r, side > 0 ? 'leftLamp' : 'rightLamp')) {
          const [u, h, v] = own(r, stud);
          m.poly(Array.from({ length: 8 }, (_, i): P3 => [u + 0.18 * Math.sin(i * tau / 8), h + 0.004, v + 0.18 * Math.cos(i * tau / 8)]), deco({ tint: 0xffe79e, glow: 1 }));
        }
      });
    m.place(lit, 0, 0, 0);
    when(r, flag, () => {
      lit.node.visible = false;
      lamp.on = 0;
      glow.level(0);
    });
  }
}

/** Something that can be struck through: a rope with a knot in it. */
function rope(r: Room, at: V3, block: V3, high: number, cut: () => void, card: { id: string; title: string; text: string }) {
  const { m, game: g } = r,
    part = m.part(() => {
      // Over the block to the eye in the wedge. Whipped red down at the cleat, within reach.
      const hemp: Coat = { tex: 'wetrope', tint: 0xffdc78, glow: 1, solid: false, cell: 99 },
        x = block.x - at.x, y = block.y - at.y, z = block.z - at.z,
        loop: P3[] = Array.from({ length: 9 }, (_, i) => [x, y + Math.sin(i * Math.PI / 8), z + Math.cos(i * Math.PI / 8)]);
      tube(m, [[0, -0.16, 0], [0.04, 1.4, 0], ...loop, [0, 4.08, -10.58], [0, 3.76, -10.78]], 0.234, hemp, { n: 7 });
      for (let i = 0; i < 3; i++) turned(m, 0.04, 0.77 + i * 0.24, -0.01, [[0, 0.25], [0.12, 0.36], [0.24, 0.28]], 8, { ...hemp, tint: 0xff492c, glow: 0.74 });
    }),
    light = m.lamp(...own(r, at.clone().add(new T.Vector3(0, 2.8, 0.6))), 0xffb454, 9, 3),
    glint = halo(r, at.clone().add(new T.Vector3(0, 1.16, 0)), 0xffac42, 2.6, 0.52);
  let hp = 3,
    sway = 0;
  m.place(part, ...own(r, at));
  const e: Entity = {
    ...thing('prop', new T.Object3D(), ['prop'], at.clone()),
    radius: 0.55,
    height: high,
    mass: 900,
    pogo: false,
    hit() {
      hp--;
      sway = 1;
      g.fx.burst('thread', e.focus!(v), { count: 8, color: 0xb23a2e });
      g.sound.play('cloth', at, { gain: 0.8, pitch: 0.7 });
      if (hp <= 0) e.cut!(g, null);
      return 'hurt';
    },
    cut() {
      if (e.gone) return false;
      e.gone = true;
      part.node.visible = false;
      light.on = 0;
      glint.level(0);
      g.fx.burst('thread', at, { count: 26, color: 0xb8a888, speed: 5 });
      g.sound.play('tangle.letgo', at);
      cut();
      return true;
    },
    focus: (o) => o.copy(at).setY(at.y + high * 0.5),
    scan: () => ({ ...card, sort: 'MADE FAST', tone: 'use' }),
    update(dt) {
      sway = Math.max(0, sway - dt * 2);
      part.node.rotation.z = Math.sin(sway * 20) * 0.009 * sway;
      if (r.get('ropes')) {
        const beat = 0.5 + 0.5 * Math.cos(g.time * 4);
        light.on = 1 + beat;
        glint.level(0.6 + beat * 0.5);
      }
    },
  };
  r.add(e);
}
/** Down it is a hillside. Let go, it is a road. The chock floats off its end and stays about, as wood does. */
export function leftPedal(r: Room) {
  const { m, game: g } = r,
    { hinge, wide, long, down, up } = LEFT,
    shoe = deco({ tex: 'plateiron', tint: 0xd6b16b, glow: 0.31 }),
    pedal = m.part(() => {
      k.pedal(m, 0, 0, 0, wide, long, { pitch: 0, ribs: true });
      for (const x of [-6, 6]) turned(m, x, 0, long - 11, [[0, 0.56], [0.14, 0.48], [0.17, 0.28], [0.37, 0.24]], 8, shoe);
      // They walked it, up from the hinge and off at two places: to the door, and to the sluice. The tread has gone there, all the way down to bright iron.
      const worn = (pts: [number, number][], w: number) => {
          const line = spline(pts.map(([x, z]): P3 => [x, 0.035, z]), pts.length * 4);
          for (let i = 1; i < line.length; i++) {
            const wide = (n: number) => w * (1 + Math.sin(n * 1.9 + pts[0][1]) * 0.16),
              [[a, , p], [e, , q]] = [line[i - 1], line[i]],
              // Across the way it goes.
              nx = -(q - p) / (Math.hypot(e - a, q - p) || 1),
              nz = (e - a) / (Math.hypot(e - a, q - p) || 1),
              at = (x: number, z: number, n: number, s: number, y = 0.035): P3 => [x + nx * wide(n) * s, y, z + nz * wide(n) * s];
            m.quad(at(a, p, i - 1, 1), at(e, q, i, 1), at(e, q, i, -1), at(a, p, i - 1, -1), deco({ ...k.iron, solid: false, tint: 0xe4dcc0, glow: 0.12, cell: 99 }));
            m.quad(at(a, p, i - 1, 0.55, 0.05), at(e, q, i, 0.55, 0.05), at(e, q, i, -0.5, 0.05), at(a, p, i - 1, -0.5, 0.05), deco({ ...k.iron, solid: false, tint: 0xfff6dc, glow: 0.22, cell: 99 }));
          }
        },
        E = wide / 2;
      worn([[0.6, 0.6], [1.4, 7], [-0.4, 14], [0.6, 19]], 1.15);
      worn([[0.6, 18.6], [3.4, 21.6], [E, 22.6]], 0.8);
      worn([[0.6, 18.4], [-1.8, 22.6], [-4.4, 26.4], [-E, 27.6]], 0.95);
      worn([[-2.2, 25], [-0.6, 32], [0.2, 40]], 0.5);
      // Plates that have been let in since, each out of something else.
      for (const [x, z, w, d, tint] of [[-5.6, 6.4, 3.4, 4.6, 0xb87a54], [5.4, 11.6, 4, 3.2, 0x7c948c], [-5, 17.2, 4.4, 3, 0x8c9c74], [4.6, 30, 3.6, 5, 0xb87a54], [3.8, 38.6, 4.6, 3.4, 0x7c948c]] as const) {
        m.box(x, 0, z, w, 0.05, d, deco({ ...k.iron, solid: false, tint, cell: 3 }), 'b');
        for (const s of [-1, 1]) for (const e of [-1, 1]) m.box(x + s * (w / 2 - 0.24), 0.05, z + e * (d / 2 - 0.24), 0.16, 0.05, 0.16, deco({ ...k.iron, solid: false, tint: 0x4c5850, cell: 99 }), 'b');
      }
      // Two posts with a light on each where one gets off, and what is that way.
      for (const [e, z, tint] of [[1, 22.6, k.hue.lamp], [-1, 27.6, k.hue.lamp]] as const)
        for (const s of [-1.3, 1.3]) {
          m.box(e * (E - 0.2), 0, z + s, 0.22, 2.5, 0.22, deco({ ...iron, solid: false, tint: 0xffe2a8, glow: 0.2, cell: 99 }), 'b');
          turned(m, e * (E - 0.2), 2.5, z + s, [[0, 0.1], [0.08, 0.26], [0.5, 0.3], [0.68, 0.08]], 6, { tint, glow: 1, solid: false });
        }
      // Strung with lanterns down both edges, for the same holiday as the street. They go where it goes: that line is how one sees which way it leans.
      for (const e of [-1, 1]) {
        const x = e * (wide / 2 + 0.3);
        m.box(x, 0.02, long / 2, 0.24, 0.22, long, deco({ ...iron, tint: 0xffe2a8, glow: 0.42, cell: 99 }));
        for (let i = 0; i < 11; i++) {
          const z = 2.4 + i * 4;
          m.box(x + e * 0.11, -0.22, z, 0.26, 0.32, 0.2, shoe);
          turned(m, x + e * 0.16, -1.15, z, [[0, 0.12], [0.1, 0.27], [0.5, 0.3], [0.66, 0.08], [1, 0.06]], 6, { tint: k.hue.lamp, glow: 1, solid: false });
        }
      }
    }, true),
    S = { w: wide + 1.6, long: 9, high: 8 },
    chock = m.part(() => {
      const { w: W, long: L, high: H } = S,
        c: Coat = { ...oak, tint: 0xf0482e, glow: 0.3, cell: 3, solid: 'wood' },
        [a, e] = [-W / 2, W / 2];
      // Thin edge to the south, where the pedal comes from. Red, so that nobody forgets it is there. They all have.
      m.quad([a, 0.1, L / 2], [e, 0.1, L / 2], [e, H, -L / 2], [a, H, -L / 2], c);
      m.quad([e, 0, -L / 2], [a, 0, -L / 2], [a, H, -L / 2], [e, H, -L / 2], c);
      m.quad([e, 0, L / 2], [e, 0, -L / 2], [e, H, -L / 2], [e, 0.1, L / 2], c);
      m.quad([a, 0, -L / 2], [a, 0, L / 2], [a, 0.1, L / 2], [a, H, -L / 2], c);
      m.quad([a, 0, -L / 2], [e, 0, -L / 2], [e, 0, L / 2], [a, 0, L / 2], c);
      for (const x of [-8.4, 8.4]) m.box(x, 0, -L / 2 - 0.06, 0.8, H, 0.12, deco({ ...iron, cell: 99 }));
      for (const x of [-6, 6]) {
        tube(m, [[x - 0.78, 6.38, -2.85], [x - 0.64, 7.7, -2.85], [x, 8.04, -2.85], [x + 0.64, 7.7, -2.85], [x + 0.78, 6.38, -2.85]], 0.19, shoe, { n: 6, caps: false });
      }
      // On its back, in chalk, by somebody about two metres tall at the time: a house, with smoke, and who lived there.
      const chalk = deco({ tint: 0xfff2d8, glow: 0.62, double: true }),
        Z = -L / 2 - 0.05,
        draw = (...pts: [number, number][]) => {
          for (let i = 1; i < pts.length; i++) {
            const [[x0, y0], [x1, y1]] = [pts[i - 1], pts[i]],
              n = Math.hypot(x1 - x0, y1 - y0) || 1,
              [dx, dy] = [((y0 - y1) / n) * 0.09, ((x1 - x0) / n) * 0.09];
            m.quad([x0 - dx, y0 - dy, Z], [x1 - dx, y1 - dy, Z], [x1 + dx, y1 + dy, Z], [x0 + dx, y0 + dy, Z], chalk);
          }
        };
      draw([-1.9, 0.6], [-1.9, 4.3], [-4.6, 7], [-7.2, 4.2], [-7.1, 0.7], [-1.9, 0.6]);
      draw([-7.2, 4.2], [-1.9, 4.3]);
      draw([-4, 0.6], [-4, 2.7], [-5.1, 2.8], [-5.1, 0.6]);
      for (const x of [-3.4, -6.7]) (draw([x, 3], [x + 1, 3], [x + 1, 3.9], [x, 3.9], [x, 3]), draw([x + 0.5, 3], [x + 0.5, 3.9]), draw([x, 3.45], [x + 1, 3.45]));
      draw([-3, 5.6], [-3, 6.8], [-2.2, 6.8], [-2.2, 4.8]);
      draw([-2.6, 7], [-2, 7.3], [-1.4, 6.9], [-0.7, 7.3], [0.2, 7]);
      for (const [x, h] of [[0, 3.6], [1.8, 3.1], [3.4, 2.2], [4.7, 1.6]]) {
        const u = h / 3.6,
          o = 0.42 * u;
        draw([x - 0.5 * u, 0.6], [x, 0.6 + h * 0.4], [x + 0.5 * u, 0.6]);
        draw([x, 0.6 + h * 0.4], [x, 0.6 + h * 0.76]);
        draw([x - 0.75 * u, 0.6 + h * 0.62], [x + 0.75 * u, 0.6 + h * 0.66]);
        draw(...Array.from({ length: 9 }, (_, i): [number, number] => [x + Math.sin((i / 8) * tau) * o, 0.6 + h * 0.76 + o + Math.cos((i / 8) * tau) * o]));
      }
      // The same red from above, with a white band, as on anything one is not to stand by.
      for (const v of [0.3, 0.62]) m.quad([a, H * v + 0.12, L / 2 - L * v], [e, H * v + 0.12, L / 2 - L * v], [e, H * (v + 0.1) + 0.12, L / 2 - L * (v + 0.1)], [a, H * (v + 0.1) + 0.12, L / 2 - L * (v + 0.1)], deco({ ...oak, tint: 0xffecd0, glow: 0.3 }));
    }, true),
    at = (d: number, pitch: number, lift = 0): P3 => [hinge[0], hinge[1] - Math.sin(pitch) * d + Math.cos(pitch) * lift, hinge[2] - Math.cos(pitch) * d - Math.sin(pitch) * lift],
    // Where on it the chock sits, and where it goes to.
    HOLD = long - 5.4,
    level = LEVEL.left[r.flag('#treadler') ? 1 : 0],
    away: P3 = [11.4, level - S.high * 0.62, -4];
  m.place(pedal, ...hinge);
  m.place(chock, ...at(HOLD, down));
  pedal.node.rotation.order = chock.node.rotation.order = 'YXZ';
  const spill = spillway(r);
  let ropes = r.get('ropes'),
    strain = 0,
    pitch = r.flag('#left') ? up : down,
    t = r.flag('#left') ? 99 : -1;
  spill(t);
  const pose = () => {
    pedal.node.rotation.set(pitch, Math.PI, 0);
    const u = clamp((t - 1.4) / 7),
      off = soft(clamp((t - 1.4) / 2.6)),
      from = at(HOLD + off * 5, down, off * 1.5),
      to = soft(clamp((t - 3.4) / 6)),
      bob = u >= 1 ? Math.sin(g.time * 0.6) * 0.18 : 0,
      jolt = t > 0 && t < 1.4 ? Math.sin(t * 60) * 0.06 : 0;
    chock.node.position.copy(r.p(from[0] + (away[0] - from[0]) * to + jolt, from[1] + (away[1] - from[1]) * to + bob, from[2] + (away[2] - from[2]) * to));
    // Laid along the pedal while it holds; flat on the water, a quarter turned, afterwards.
    chock.node.rotation.set(-down * (1 - to) + bob * 0.1, to * 1.45, bob * 0.12);
    // The loose end kicks up the slope and settles. Pivot about the eye still made fast.
    if (strain > 0) {
      const side = ropes === 1 ? 1 : -1;
      chock.node.translateX(6 * side).translateZ(-2.85);
      chock.node.rotateY(side * 0.078 * Math.sin(strain * 9.425) * strain);
      chock.node.translateZ(2.85).translateX(-6 * side);
    }
  };
  pose();
  if (t < 0) {
    const held: { id: string; at: V3 }[] = [];
    // From the sluice the east rope is nearer. Both orders have a swum way.
    r.todo(() => held.filter((_, i) => !(ropes & (1 << i))));
    marks(r, 'tether').forEach((q, i) => {
      const x = hinge[0] + (i ? 6 : -6),
        p = at(HOLD - S.long / 2 - 1.1, down);
      held[i] = { id: 'tr-rope' + (i ? '.' + (i + 1) : ''), at: r.p(x, p[1] - 0.1, p[2]) };
      if (ropes & (1 << i)) return;
      rope(r, held[i].at, q.at, 2.4, () => {
        ropes |= 1 << i;
        r.set('ropes', ropes);
        g.shake(0.25);
        if (ropes === 3) {
          t = 0;
          r.done('#left');
        } else {
          strain = 1;
          g.sound.play('chain', held[1 - i].at, { pitch: 0.64 });
        }
      }, { id: 'tr-rope', title: 'A Mooring', text: 'Cut both ropes to free the left pedal. Somebody was crying when they tied this one. Look at the knot.' });
    });
  }
  let puffs = 0;
  r.every((dt) => {
    if (t < 0) {
      if (strain > 0) {
        strain = Math.max(0, strain - dt * 0.74);
        pose();
      }
      return;
    }
    strain = 0;
    const was = t;
    t += dt;
    spill(t);
    if (was < 1.4 && t >= 1.4) {
      g.sound.play('door.shutter-up', r.p(...at(HOLD, down)), { pitch: 0.4 });
      g.shake(0.5);
    }
    if (t < 16) {
      pitch = down + (up - down) * soft((t - 4) / 8);
      if (t > 3.6 && t < 12 && (puffs -= dt) < 0) {
        puffs = 0.3;
        const d = 6 + Math.random() * (long - 8);
        g.fx.burst('dust', r.p(hinge[0] + (Math.random() - 0.5) * wide, at(d, pitch)[1] - 1, at(d, pitch)[2]), { count: 8, speed: 2 });
        g.shake(0.06);
      }
      if (was < 12 && t >= 12) {
        g.sound.play('beat', r.p(...hinge), { pitch: 0.4 });
        g.shake(0.4);
      }
    }
    pose();
  });
}

/** A lid with a room of air under it. The weight on it is a tub, mouth down: fill that from below, and it goes up like anything else that is full of air. */
export async function rightPedal(r: Room) {
  const { m, game: g } = r,
    { hinge, wide, long, down, up, inside: levels } = RIGHT,
    all = LEVEL.right[r.flag('#treadler') ? 1 : 0],
    loose = r.flag('#right') || r.flag('#treadler'),
    lid = m.part(() => {
      const c = { ...iron, cell: 4 };
      // Panes of glass as thick as a loaf, set in iron. What is over them is green.
      m.box(0, -0.8, long / 2, wide, 0.8, long, c, '', tread);
      for (const x of [-24.2, -14.55, -4.85, 4.85, 14.55, 24.2]) m.box(x, -1.5, long / 2, 0.6, 0.72, long * 0.98, { ...c, cell: 6, solid: false }, 't');
      // To a hat afloat its underside is one smooth sheet, as low as the ribs: it slides along that and catches on nothing.
      m.clip(0, -1.5, long / 2, wide, 0.7, long, 'metal');
      // Parallel straps run across the sheet between the rows of glass.
      for (const z of [9.1, 18.1]) {
        m.box(-12.4, -0.05, z, 25.2, 0.17, 0.35, deco(c), 'b');
        m.box(18.4, -0.05, z, 13.2, 0.17, 0.35, deco(c), 'b');
      }
      // The tub beds on a solid casting. No glass underneath its foot.
      turned(m, 6, 0, 14.6, [[0, 4.93], [0.23, 4.83], [0.23, 4.56], [0, 4.49]], 32, deco({ ...c, tint: 0xdeab6b }), { caps: false });
      for (let i = 0; i < 12; i++) turned(m, 6 + 4.69 * Math.sin(i * tau / 12), 0.22, 14.6 + 4.69 * Math.cos(i * tau / 12), [[0, 0.12], [0.1, 0.1]], 6, deco(c));
      tube(m, [[-wide / 2, -0.4, 0], [wide / 2, -0.4, 0]], 0.8, iron, { n: 8 });
    }, true),
    tub = m.part(() => {
      turned(m, 0, 0, 0, [[0, 4.4], [0.3, 4.4], [0.34, 4], [4.2, 3.7], [5.4, 2.8], [6, 1]], 32, { ...iron, tint: 0xe45737, glow: 0.26, solid: 'metal', cell: 1.4 });
      bands(m);
      for (let i = 0; i < 4; i++) m.box(Math.sin((i * tau) / 4) * 3.4, 4.6, Math.cos((i * tau) / 4) * 3.4, 0.8, 0.8, 0.8, deco({ ...stone, cell: 99 }));
    }, true),
    vent = r.mark('vent'),
    seat = own(r, r.mark('chock').at),
    rest: P3 = [16, all - 3.6, 5];
  m.place(lid, ...hinge);
  // Make a row at a time. Each turns about the same axle as the plate.
  const rows: T.Group[] = [];
  for (let j = 0; j < 3; j++) {
    await r.breath();
    const row = m.part(() => {
      for (let i = 0; i < 5; i++) {
        const x = -19.4 + i * 9.7, z = 4.6 + j * 9;
        if (Math.hypot(x - seat[0], z + hinge[2] - seat[2]) > 7.7) skylight(m, x, z, loose);
      }
    });
    rows.push(m.place(row, ...hinge).node);
  }
  await r.breath();
  const day = loose ? [] : beams(r, 'day', { long: 13, wide: 4, color: 0x7cf0d0, level: 0.34 });
  m.place(tub, ...seat);
  let pitch = loose ? up : down,
    t = loose ? 99 : -1;
  const pose = () => {
    lid.node.rotation.x = pitch;
    for (const row of rows) row.rotation.x = pitch;
    for (const s of day) s.visible = t < 5;
    const u = soft(clamp((t - 3.2) / 7)),
      tip = soft(clamp((t - 6) / 6)),
      bob = t > 12 ? Math.sin(g.time * 0.5) * 0.2 : t > 0 && t < 3.2 ? Math.sin(t * 40) * 0.05 * t : 0;
    tub.node.position.copy(r.p(seat[0] + (rest[0] - seat[0]) * tip, seat[1] + (rest[1] - seat[1]) * u + bob, seat[2] + (rest[2] - seat[2]) * tip));
    tub.node.rotation.set(tip * 0.5 + bob * 0.05, 0, -tip * 0.35);
  };
  pose();
  // The pipe up to it, with a wheel to open it by.
  const vp = own(r, vent.at),
    pipe = m.part(() => {
      const c: Coat = { ...iron, tint: 0xf0482e, glow: 0.3, solid: false, cell: 99 };
      tube(m, [[0, 0, -1.6], [0, 2.6, -1.6], [seat[0] - vp[0], 2.9, seat[2] - vp[2]], [seat[0] - vp[0], hinge[1] - vp[1] - 0.8, seat[2] - vp[2]]], 0.3, c, { n: 8 });
      turned(m, 0, 0.9, -1.6, [[0, 0.5], [0.16, 0.5], [0.4, 0.34], [0.8, 0.34], [1, 0.5], [1.2, 0.5]], 9, c);
    });
  m.place(pipe, ...vp);
  if (loose) return pose();
  const X = r.plan.size![0] / 2,
    D = r.plan.size![2] / 2,
    boxes: Box[] = [[-X, 0, -D, X, all, 10], [-18, 0, 10, X, all, D]],
    air = pool(r, levels[0], boxes, [[-X + 0.6, -D + 0.6, X - 0.6, 10], [-18, 10, X - 0.6, D - 0.6]], { color: HUE.right, murk: 0.05, mirror: 0x1c6456 }),
    h = wheel(
      r,
      vent,
      () => 'Open the vent',
      () => {
        t = 0;
        h.spin(16);
        g.sound.play('steam', vent.at, { gain: 1 });
        r.done('#right');
      },
      () => t < 0,
    );
  // To the wheel, not to the pipe it opens.
  r.todo(() => (t < 0 ? [{ id: 'tr-vent', at: vent.at, wide: 0.7, high: 1.4 }] : []));
  r.read('tr-vent', v.copy(vent.at).add(w.set(0, 1.4, -1.6)).clone(), { title: 'A Vent', sort: 'MECHANISM', tone: 'use', text: 'Turn the wheel to fill the tub with air and lift it off the right pedal. Somebody has written on the pipe, in pencil: not while anyone is in here.' }, 0.8);
  let y = levels[0],
    puff = 0;
  r.every((dt) => {
    if (t < 0) return;
    const was = t;
    t += dt;
    if (was < 3.2 && t >= 3.2) (g.sound.play('beat', vent.at, { pitch: 0.5 }), g.shake(0.5));
    if (t < 20) pitch = down + (up - down) * soft((t - 6) / 9);
    pose();
    if (t > 7 && y < levels[1]) {
      // It comes in all round the edge, at the pace of somebody going upstairs.
      y = Math.min(levels[1], y + dt * 0.62);
      air.set(y);
      if (was < 7 || Math.floor(t / 4) !== Math.floor(was / 4)) g.sound.play('water.up', g.player.pos, { gain: 0.8 });
      if (y >= levels[1]) {
        // Full. From here to the top it is one water.
        air.set(all);
        for (const s of air.sheets) s.visible = false;
      }
    }
    if (t > 6 && t < 32 && (puff -= dt) < 0) {
      puff = 0.12;
      g.fx.burst('splash', r.p(-16 + Math.random() * 40, 22.6 + Math.random() * 3, 11.6), { count: 6, speed: 4, color: 0xd4f2ea });
    }
  });
}

/** What keeps the foot's door shut: two iron weights on chains, one a pedal. Each goes up when its pedal does. */
export async function weights(r: Room) {
  const { m, game: g } = r,
    flags = ['#left', '#right'];
  // A casting and its fall each make a mesh and the casting also needs a
  // moving collider. Don't charge both sides to the frame that made the bed.
  for (const [i, q] of marks(r, 'weight').entries()) {
    await r.breath();
    const part = m.part(() => {
        const rim = deco({ ...iron, solid: false, tint: 0xb38b62, glow: 0.32 });
        m.box(0, -7.4, 0, 3.6, 3.2, 1.2, { ...iron, tint: 0x843c2a, glow: 0.21, solid: 'metal', cell: 2 });
        m.box(0, -7.25, 0.59, 3.24, 2.9, 0.09, deco({ ...iron, solid: false, tint: 0xff4627, glow: 0.33 }), 'n');
        for (const x of [-1.44, 1.44]) m.box(x, -7.36, 0.63, 0.21, 3.12, 0.15, rim);
        turned(m, 0, -4.2, 0, [[0, 0.7], [0.4, 0.5], [0.8, 0.2]], 8, { ...iron, cell: 99 });
        // Heel, ball and five toes, the big toes towards each other.
        sole(m, 0, -6, 0.7, 0, 2.28, i ? 1 : -1, { tint: 0xffe6b8, glow: 0.6 }, true);
        for (let toe = 0; toe < 5; toe++) {
          const x = (i ? -1 : 1) * (0.37 - toe * 0.205), y = -4.67 - toe * toe * 0.014;
          m.bar([x, y, 0.68], [x, y, 0.74], 0.124 - toe * 0.014, deco({ tint: 0xffe6b8, glow: 0.6 }), 7);
        }
      }, true),
      p = own(r, q.at),
      x = p[0] + (i ? -1 : 1) * 4.6;
    await r.breath();
    const chain = m.part(() => {
      const link = deco({ ...iron, solid: false, glow: 0.33, tint: 0xe6bc84 });
      m.box(0, -10.42, 0, 0.19, 10.62, 0.2, link, 'tb');
      for (let n = 0; n < 17; n++) m.box(0, -10.28 + n * 0.61, 0, 0.31, 0.26, 0.28, link);
    });
    let up = r.flag(flags[i]) ? 1 : 0;
    m.place(part, x, p[1] + up * 9, p[2]);
    m.place(chain, x, 15.91, p[2]);
    chain.node.scale.y = 1 - up * 9 / 10.42;
    r.every((dt) => {
      const want = r.flag(flags[i]) ? 1 : 0;
      if (up !== want && inside(r, g.player.pos) && up === 0) g.sound.play('chain', q.at, { pitch: 0.7 });
      up += clamp(want - up, -dt / 5, dt / 5);
      part.node.position.copy(r.p(x, p[1] + soft(up) * 9, p[2]));
      chain.node.scale.y = 1 - soft(up) * 9 / 10.42;
    });
  }
}

/* ---------- odds and ends ---------- */

/** Something down there, as long as the walk is wide, that keeps level with you and never comes up. */
export function follower(r: Room) {
  if (r.flag('#treadler')) return;
  const { m, game: g } = r,
    { at } = r.mark('shadow'),
    dark: Coat = { tint: 0x0a1614, solid: false, cell: 99, double: true },
    parts = [2.6, 2.9, 2.2, 1.4].map((wide, i) => {
      const part = m.part(() => {
        const L = 2.4,
          n = [2.9, 2.2, 1.4, 0.2][i];
        m.quad([-wide / 2, 0, 0], [-n / 2, 0, -L], [n / 2, 0, -L], [wide / 2, 0, 0], dark);
        if (!i) m.quad([-wide / 2, 0, 0], [wide / 2, 0, 0], [0.4, 0, 2.6], [-0.4, 0, 2.6], dark);
        if (i === 3) m.quad([0, 0, -L], [-1.5, 0, -L - 1.8], [0, 0, -L - 1.1], [1.5, 0, -L - 1.8], dark);
      });
      m.place(part, 0, 0, 0);
      return part.node;
    }),
    pos = at.clone(),
    trail = parts.map(() => at.clone());
  let yaw = 0,
    t = 0,
    gone = 0;
  r.every((dt) => {
    // When the lake runs out it is gone with it, and nobody sees where.
    if (r.flag('#treadler') && (gone += dt) > 9) {
      for (const p of parts) p.visible = false;
      return;
    }
    t += dt;
    const p = g.player.pos,
      wet = gone > 0 || g.player.move === 'swim',
      // It goes along beside you, further out, and turns when you turn. If you get in it goes down, to have a look at you from there: as far as the street lets it.
      to = v.set(clamp(p.x, r.box.min.x + 14, r.box.max.x - 13), at.y - (wet ? (pos.x > at.x + 7 ? 5 : 1.4) : 0), clamp(at.z + Math.sin(t * 0.13) * 2.5, r.box.min.z + 7.6, r.box.max.z - 8.4));
    w.copy(to).sub(pos);
    const far = Math.hypot(w.x, w.z),
      go = Math.min(far, dt * clamp(far * 0.7, 0.5, 7));
    const want = far > 0.6 ? Math.atan2(w.x, w.z) : yaw + Math.sin(t * 0.4) * 0.3;
    yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * Math.min(1, dt * 1.7);
    pos.x += Math.sin(yaw) * go;
    pos.z += Math.cos(yaw) * go;
    pos.y += clamp(w.y, -dt, dt);
    let ahead = pos;
    parts.forEach((node, i) => {
      const s = trail[i];
      if (i) {
        // Each piece is drawn after the one before.
        const d = Math.hypot(ahead.x - s.x, ahead.z - s.z) || 1;
        s.x += ((ahead.x - s.x) / d) * (d - 2.3);
        s.z += ((ahead.z - s.z) / d) * (d - 2.3);
        s.y = pos.y;
        node.rotation.y = Math.atan2(ahead.x - s.x, ahead.z - s.z) + Math.sin(t * 2 - i) * 0.12;
      } else {
        s.copy(pos);
        node.rotation.y = yaw + Math.sin(t * 2) * 0.06;
      }
      node.position.copy(s);
      ahead = s;
    });
  });
}
/** A lamp somebody left. Light it, and it stays lit. */
export function wick(r: Room, q: Mark, i: number) {
  const { m, game: g } = r,
    p = own(r, q.at),
    part = m.part(() => {
      m.bar([0, 0.5, -0.5], [0, 0.5, 0.1], 0.04, deco(iron), 5);
      turned(m, 0, 0, 0, [[0, 0.16], [0.06, 0.2], [0.1, 0.15], [0.42, 0.13], [0.48, 0.2], [0.6, 0.05]], 8, deco({ ...iron, tint: 0xc0a468, cell: 99 }));
    }),
    fire = m.part(() => turned(m, 0, 0.12, 0, [[0, 0.13], [0.14, 0.17], [0.3, 0.13]], 8, { tint: k.hue.lamp, glow: 1, solid: false })),
    lamp = m.lamp(p[0] + Math.sin(q.yaw) * 0.6, p[1] + 0.3, p[2] + Math.cos(q.yaw) * 0.6, k.hue.lamp, 13, 2.2),
    glow = halo(r, v.copy(q.at).setY(q.at.y + 0.3).clone(), k.hue.lamp, 1.5, 0);
  m.place(part, ...p, q.yaw);
  m.place(fire, ...p, q.yaw);
  const key = 'wick' + i;
  let lit = !!r.get(key),
    now = lit ? 1 : 0;
  handle(r, key, v.copy(q.at).setY(q.at.y - 2).clone(), 'Light it', () => {
    lit = true;
    r.set(key);
    g.sound.play('hero.wick-light', q.at, { gain: 0.8 });
    g.fx.burst('ember', q.at, { count: 5 });
  }, () => !lit, 2.2);
  r.every((dt) => {
    now += clamp((lit ? 1 : 0) - now, -dt * 2, dt * 2);
    lamp.on = now;
    fire.node.visible = now > 0.05;
    glow.level(now * 0.6);
  });
}
/** Whichever way the water runs, one can see it: threads of silt going by. */
export function streams(r: Room) {
  const { game: g } = r,
    zones = g.solids.zones.filter((z) => z.kind === 'water' && z.way && Math.hypot(...z.way) > 1.5);
  if (!zones.length) return;
  let next = 0;
  r.every((dt) => {
    if ((next -= dt) > 0 || !inside(r, g.player.pos, 6)) return;
    next = 0.09;
    const z = zones[Math.floor(Math.random() * zones.length)],
      c = g.camera.position;
    v.set(clamp(c.x + (Math.random() - 0.5) * 30, z.box.min.x + 1, z.box.max.x - 1), z.box.min.y + 0.4 + Math.random() * Math.min(12, z.box.max.y - z.box.min.y - 1), clamp(c.z + (Math.random() - 0.5) * 22, z.box.min.z + 1, z.box.max.z - 1));
    g.fx.streaks(v, w.set(...z.way!).clone(), 1, 0xb8dcd0);
  });
}
