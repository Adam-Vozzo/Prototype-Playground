/** What moves and what sounds in the Harness. Everything here runs in the game; what it needs of a shape are its marks. */
import * as T from 'three';
import { root } from '../../../game/bus';
import { thing } from '../../../game/registry';
export { TUNE } from './tune';
import type { Entity, Game, V3 } from '../../../game/types';
import type { Mark, P3, Room } from '../../types';
import { boards, deco, k, timber, turned } from './office';

const v = new T.Vector3();
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const soft = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x));

export const marks = (r: Room, name: string): Mark[] => (r.has(name) ? r.marks(name) : []);
export const spots = (r: Room, name: string): V3[] => marks(r, name).map((q) => q.at);
/** A point of the world as this room counts. */
export const own = (r: Room, p: V3): P3 => v.copy(p).sub(r.p(0, 0, 0)).toArray() as P3;
/** Now if it has happened, or else in the moment it does. */
export function once(r: Room, flag: string, then: () => void) {
  if (r.flag(flag)) return then();
  let off: (() => void) | null = r.game.bus.on('flag', (e) => {
    if (e.flag !== flag || !off) return;
    off();
    off = null;
    then();
  });
  r.off(() => off?.());
}

/** The tune everybody here knows, as places in a scale of five, breaths left out: what Choristers sing, and what a stair can be made to. */
export const SCALE = [0.75, 1, 9 / 8, 4 / 3, 3 / 2];
/** One beat of it, in seconds, by the game's clock: birds, floors and Vergers all go by this. */
export const BEAT = 0.42;

/* ---------- in every room ---------- */

/** Eyes for the line, planned things that have a mark, what keeps people in at the windows, and slippers that stay on. */
export function furnish(r: Room) {
  // The ring already hangs from ringOn's iron shank. Its timber is
  // scenery, so tracing upwards would carry a second line through it.
  for (const q of marks(r, 'ring')) r.prop('ring', q.at, { yaw: q.yaw, drop: 0.36 });
  for (const i of r.plan.items ?? []) if (r.has(`item:${i.id}`)) r.item(i.id, r.mark(`item:${i.id}`).at);
  if (r.has('bed')) r.bed(r.mark('bed').at, { yaw: r.mark('bed').yaw });
  panes(r);
  wear(r);
}
/** Leading keeps people in, and lets the sun past: so it is solid only here, where nothing is baked. */
function panes(r: Room) {
  const low = spots(r, 'pane'),
    high = spots(r, 'paneTop');
  if (!low.length) return;
  const part = r.m.part(() => {
    low.forEach((p, i) => {
      const [x, y, z] = own(r, p),
        top = high[i],
        h = top.y - p.y,
        [a, b] = [Math.abs(top.x - p.x), Math.abs(top.z - p.z)];
      if (a > b) r.m.clip(x, y, z + Math.sign(z) * 0.42, a * 2, h, 0.12, 'metal');
      else r.m.clip(x + Math.sign(x) * 0.42, y, z, 0.12, h, b * 2, 'metal');
    });
  }, true);
  r.m.place(part, 0, 0, 0);
}
export function handle(r: Room, id: string, at: V3 | P3, label: string | (() => string), use: () => void, ready: () => boolean = () => true, radius = 2): Entity {
  const p = Array.isArray(at) ? r.p(...at) : at.clone();
  return r.add({
    ...thing('lever', new T.Group(), ['interact'], p),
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

/* ---------- slippers ---------- */

/** Forty sizes, one of them yours. They go where you go in this building, and come off if you run. */
const SOFT = 3;
const shod = new WeakMap<object, { on: boolean; own: number; ran: number; t: number }>();
const feet = (game: Game) => {
  const g = root(game);
  let s = shod.get(g);
  if (!s) shod.set(g, (s = { on: false, own: 0, ran: 0, t: -1 }));
  return s;
};
export const slippered = (r: Room) => feet(r.game).on;
export function slippers(r: Room, on: boolean, lost = false) {
  const s = feet(r.game),
    { player: p, sound, fx, ui } = r.game;
  if (s.on === on) return;
  s.on = on;
  s.ran = 0;
  if (on) {
    s.own = p.notions.get('felt') ?? 0;
    p.notions.set('felt', s.own + SOFT);
  } else if (s.own) p.notions.set('felt', s.own);
  else p.notions.delete('felt');
  sound.play(on ? 'ui-equip' : 'ui-unequip', p.pos);
  if (lost) {
    fx.burst('lint', p.pos, { count: 10, color: 0x9a93a8, speed: 2.4 });
    ui?.toast('Your slippers have come off. One doesn’t run in them.');
  } else ui?.toast(on ? 'Felt slippers, your size. Walk, and nobody will hear you.' : 'Boots.');
}
function wear(r: Room) {
  const s = feet(r.game),
    { player: p } = r.game;
  r.every((dt) => {
    // Several rooms can be awake at once, and one pair of feet needs telling once.
    if (!s.on || s.t === r.game.time) return;
    s.t = r.game.time;
    const now = p.notions.get('felt') ?? 0;
    if (now < SOFT) ((s.own = now), p.notions.set('felt', now + SOFT));
    s.ran = p.sprint && p.grounded ? s.ran + dt : Math.max(0, s.ran - dt);
    if (s.ran > 0.7) slippers(r, false, true);
  });
  r.off(r.game.bus.on('room', (e) => s.on && e.region && !e.id.startsWith('harness.') && slippers(r, false)));
}

/* ---------- floors that sound ---------- */

/** Bell metal underfoot: a boot rings it, a slipper doesn't, and the ring goes a good deal further than the boot would have. */
export function plates(r: Room, tone: (at: V3) => number, o: { ring?: (at: V3, loud: number) => void; far?: number } = {}) {
  const { bus, sound, fx } = r.game,
    ring = (at: V3, speed: number) => {
      const loud = clamp(speed / 5, 0.15, 1.2) * 0.6 ** (r.game.player.notions.get('felt') ?? 0) * (r.game.player.crouch ? 0.4 : 1);
      if (loud < 0.22) return;
      sound.play('bell-mid', at, { gain: 0.5 * loud, pitch: tone(at) });
      fx.burst('ring', at, { size: 0.5 + loud * 0.7, color: 0xf2dca4 });
      bus.emit('noise', { at: at.clone(), radius: (o.far ?? 20) * loud, source: r.game.player, kind: 'ring' });
      o.ring?.(at, loud);
    };
  r.off(bus.on('step', ({ at, surface, speed }) => surface === 'metal' && r.box.containsPoint(at) && ring(at, speed)));
  r.off(bus.on('land', ({ at, surface, speed }) => surface === 'metal' && r.box.containsPoint(at) && ring(at, Math.max(5, speed))));
}
/** Strings standing on the floor along z at x: brush one and it speaks. Between two there is room for somebody who takes care. */
export function harp(r: Room, rows: { x: number; z0: number; z1: number; each: number }[], o: { top: number }) {
  const { player: p, sound, bus, fx } = r.game;
  let was = own(r, p.pos)[0];
  r.every(() => {
    const [x, y, z] = own(r, p.pos),
      from = was;
    was = x;
    if (y < -0.5 || y > o.top || Math.abs(x - from) > 2 || x === from) return;
    for (const q of rows) {
      if ((from - q.x) * (x - q.x) > 0 || z < q.z0 - 0.3 || z > q.z1 + 0.3) continue;
      const i = Math.round((z - q.z0) / q.each),
        off = Math.abs(z - q.z0 - i * q.each);
      if (off > 0.3 + 0.08 * p.vel.length()) continue;
      const at = r.p(q.x, y + 1, q.z0 + i * q.each),
        hard = clamp(p.vel.length() / 5, 0.3, 1.2);
      sound.play('heddle-string', at, { gain: 0.9 * hard, pitch: SCALE[((i % 5) + 5) % 5] * (i % 2 ? 2 : 1) });
      fx.burst('ring', at, { size: 0.6, color: 0xf0e4c0 });
      fx.burst('dust', at, { count: 4, speed: 0.6 });
      bus.emit('noise', { at, radius: 15 * hard, source: p, kind: 'string' });
    }
  });
}
/**
 * The rule. Anything loud, and the whole room holds its breath: the light goes out of the air, and somebody one can't see says tut. The Vergers
 * hear it for themselves. Once the Provost has let go, the same noise is answered by a bird.
 */
export function rule(r: Room, light: { level(v: number): void } | null, at: V3[]) {
  const { player: p, sound, bus, fx } = r.game;
  let held = 0,
    dim = 1,
    deaf = 0,
    times = 0,
    note = 0;
  r.off(
    bus.on('noise', (e) => {
      if (e.source !== p || e.radius < 13 || deaf > 0 || !r.box.containsPoint(e.at)) return;
      // From somewhere else, always.
      const from = at.filter((q) => q.distanceTo(p.pos) > 7).sort((a, b) => a.distanceTo(p.pos) - b.distanceTo(p.pos))[times % 2] ?? at[0] ?? p.pos,
        high = from.clone().setY(from.y + 1.6);
      if (r.flag('#provost')) {
        deaf = 1.2;
        note = (note + 2) % SCALE.length;
        sound.play('chorister.sing', high, { gain: 0.6, pitch: SCALE[note] });
        fx.burst('ring', high, { size: 1.2, color: 0xf2dca4 });
        return;
      }
      deaf = 3 + times;
      held = 1.7;
      times = Math.min(times + 1, 5);
      sound.play('verger.tut', high, { gain: 0.9 });
    }),
  );
  r.every((dt) => {
    held -= dt;
    deaf -= dt;
    if (deaf < -20) times = 0;
    const want = held > 0 ? 0.22 : 1;
    if (Math.abs(want - dim) < 0.004) return;
    dim += (want - dim) * (1 - Math.exp(-dt * (want < dim ? 9 : 1.6)));
    light?.level(dim);
  });
}
/** Little bells on a string at the height of an ankle: over it, or slowly, or everybody knows. */
export function trips(r: Room) {
  const { player: p, sound, bus, fx } = r.game,
    ends = spots(r, 'trip'),
    pairs = Array.from({ length: ends.length >> 1 }, (_, i) => ({ a: ends[i * 2], b: ends[i * 2 + 1], quiet: 0 })),
    line = new T.Line3(),
    near = new T.Vector3();
  r.every((dt) => {
    for (const q of pairs) {
      if ((q.quiet -= dt) > 0) continue;
      line.set(q.a, q.b).closestPointToPoint(p.pos, true, near);
      if (p.pos.y > q.a.y + 0.12 || p.pos.y < q.a.y - 1.2 || Math.hypot(near.x - p.pos.x, near.z - p.pos.z) > p.radius + 0.12) continue;
      if (Math.hypot(p.vel.x, p.vel.z) < 1.2) continue;
      q.quiet = 2.5;
      for (let i = 0; i < 3; i++) sound.play('bell-high', near, { gain: 0.5, pitch: 1.2 + 0.23 * i });
      fx.burst('ring', near, { size: 1.4, color: 0xf2dca4 });
      bus.emit('noise', { at: near.clone(), radius: 24, source: p, kind: 'clink' });
    }
  });
}

/* ---------- floors that hang on a note ---------- */

export interface Lift {
  /** Somebody has sung: up, and stay for so many seconds. */
  up(hold: number): void;
  readonly y: number;
}
/** A floor on four strings, its top at y when it is held, `drop` lower when it isn't. Its strings go to `top`. */
export function hungFloor(r: Room, x: number, y: number, z: number, o: { w?: number; d?: number; drop: number; top: number; tint?: number; path?: (t: number) => number }): Lift {
  const { m, game } = r,
    [w, d] = [o.w ?? 3.6, o.d ?? 3.6],
    slab = m.part(() => {
      m.box(0, -0.28, 0, w, 0.28, d, { ...boards, cell: 2 }, '', { ...boards, cell: 2 });
      if (r.id === 'harness.choir') {
        // The note lifts a whole nest, its ribs gathered at a glowing
        // seed below the woven reed bowl. Keep the full landing.
        turned(m, 0, -1.94, 0, [[0, 0.32], [0.32, 1.13], [0.88, 1.69], [1.58, 1.84], [1.71, 1.78]], 12,
          deco({ tex: 'twist', tint: o.tint, glow: 0.45 }));
        turned(m, 0, -2.66, 0, [[0, 0.07], [0.5, 0.39], [0.92, 0.23]], 8, deco({ tint: 0xffda7c, glow: 0.97 }));
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4, p = (d: number, y: number): P3 => [d * Math.sin(a), y, d * Math.cos(a)];
          const gold = deco({ tex: 'bellmetal', tint: 0xffdc8c, glow: 0.63 });
          m.bar(p(0.24, -2.03), p(1.75, -1.1), 0.064, gold, 4);
          m.bar(p(1.75, -1.1), p(i % 2 ? 2.38 : 1.84, -0.18), 0.064, gold, 4);
        }
      }
      for (const s of [-1, 1]) m.box((s * w) / 2 - s * 0.14, -0.52, 0, 0.24, 0.24, d + 0.3, timber);
      m.quad([-w * 0.38, 0.015, d * 0.38], [w * 0.38, 0.015, d * 0.38], [w * 0.38, 0.015, -d * 0.38], [-w * 0.38, 0.015, -d * 0.38], deco({ ...k.felt, tint: o.tint ?? k.hue.plum }));
      for (const a of [-1, 1]) for (const b of [-1, 1]) m.bar([a * (w / 2 - 0.14), 1.2, b * (d / 2)], [a * (w / 2 - 0.14), 1.5, b * (d / 2)], 0.09, deco({ tex: 'bellmetal', tint: k.hue.bell }), 6);
    }, true),
    // A metre of string, drawn out to whatever is over it.
    cords = m.part(() => {
      for (const a of [-1, 1]) for (const b of [-1, 1]) m.bar([a * (w / 2 - 0.14), 0, (b * d) / 2], [a * (w / 2 - 0.14), 1, (b * d) / 2], 0.035, deco({ tint: k.hue.string }), 4);
    });
  let s = o.path ? o.path(game.time) : 0,
    pace = 0,
    until = -1;
  const put = () => {
      slab.node.position.copy(r.p(x, y - o.drop * (1 - s), z));
      cords.node.position.copy(slab.node.position).y -= 0.4;
      cords.node.scale.y = r.p(0, o.top, 0).y - cords.node.position.y;
    };
  m.place(slab, x, y, z);
  m.place(cords, x, y, z);
  put();
  slab.mover!.tick(1 / 60);
  slab.mover!.tick(1 / 60);
  r.every((dt) => {
    if (o.path) s = o.path(game.time);
    else {
      // As fast as can still be stopped in what is left: up in a hurry, down like something sighing.
      const goal = game.time < until ? 1 : 0,
        left = (goal - s) * o.drop,
        [most, pull] = goal ? [7, 9] : [1.6, 2.5];
      const want = Math.sign(left) * Math.min(most, Math.sqrt(2 * pull * Math.abs(left)));
      pace += clamp(want - pace, -pull * dt * 1.6, pull * dt * 1.6);
      s = clamp(s + (pace * dt) / o.drop, 0, 1);
      if (s === 0 || s === 1) pace = 0;
    }
    put();
  });
  return {
    up(hold) {
      if (game.time > until) game.sound.play('heddle-string', slab.node.position, { gain: 0.7, pitch: 0.75 });
      until = Math.max(until, game.time + hold);
    },
    get y() {
      return y - o.drop * (1 - s);
    },
  };
}
/** Up and down between two heights in time, `beats` for the whole round, `at` of it later than the first. */
export const swing = (beats: number, at = 0) => (t: number) => {
  const q = (t / BEAT / beats + at) % 1;
  return q < 0.5 ? soft((q - 0.08) / 0.34) : 1 - soft((q - 0.58) / 0.34);
};

/* ---------- glass with no handle ---------- */

/** Opens for a bell, and for nothing else. What is behind it stays there to be looked at. */
export function tollGlass(r: Room, id: string, item: string, w: number, h: number, title: string, text: string) {
  const { m, game } = r,
    q = r.mark('glass'),
    [x, y, z] = own(r, q.at),
    pane = m.part(() => {
      m.box(-w / 2, 0, 0, w, h, 0.05, { tex: 'clearglass', tint: 0xdfe8e0, solid: 'glass', cell: 99, double: true });
      for (const s of [0.05, w - 0.05]) m.box(-s, 0, 0, 0.09, h, 0.09, deco({ tex: 'bellmetal', tint: k.hue.bell }));
      for (const s of [0, h - 0.09]) m.box(-w / 2, s, 0, w, 0.09, 0.09, deco({ tex: 'bellmetal', tint: k.hue.bell }));
    }, true),
    side = new T.Vector3(w / 2, 0, 0).applyAxisAngle(T.Object3D.DEFAULT_UP, q.yaw);
  m.place(pane, x + side.x, y, z + side.z, q.yaw);
  const shut = pane.node.rotation.y;
  let open = r.get(id) ? 1 : 0;
  r.add<Entity>({
    ...thing('glass', new T.Object3D(), [], q.at.clone().setY(q.at.y + h / 2)),
    radius: w / 2,
    height: h / 2,
    scan: () => ({ id, kind: 'glass', title, sort: 'NO HANDLE', tone: 'lore' as const, text: open ? text : `Ring Small Toll to break the glass. ${text}` }),
    update() {},
  });
  r.item(item, r.mark('item:' + item).at);
  r.off(
    game.bus.on('toll', ({ at, call }) => {
      if (call || open || at.distanceTo(q.at) > 10) return;
      open = 0.001;
      r.set(id);
      game.sound.play('bell-high', q.at, { pitch: 1.5 });
      game.fx.burst('ring', q.at.clone().setY(q.at.y + h / 2), { size: 2, color: 0xdff0e8 });
    }),
  );
  r.every((dt) => {
    if (open > 0 && open < 1) open = Math.min(1, open + dt / 1.4);
    pane.node.rotation.y = shut - soft(open) * 1.9;
  });
}

/* ---------- the Breath ---------- */

const OUT = 6;
/** Six seconds out, six in. With the hat open one goes with it. Without, there is the pea. */
export function breathing(r: Room) {
  const { m, game } = r,
    wind = m.zone('updraft', 0, 0, 0, 22.4, 59, 22.4, { force: 34 }),
    pea = r.mark('pea'),
    [x, y0, z] = own(r, pea.at),
    TOP = 22,
    R = 2.2,
    body = m.part(() => {
      // What it is in a whistle, here in felt: flat on top for a big enough whistler.
      const n = 14,
        ringOf = (q: number, h: number): P3[] => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * Math.PI * 2) * q, h, Math.cos((i / n) * Math.PI * 2) * q]);
      m.poly(ringOf(R - 0.15, 0), { ...k.felt, tint: 0xedac32, glow: 0.72, cell: 3 });
      const rows = [ringOf(R - 0.15, 0), ringOf(R, -0.14), ringOf(R * 0.94, -0.42), ringOf(R * 0.7, -0.54)];
      for (let j = 1; j < rows.length; j++) for (let i = 0; i < n; i++) m.quad(rows[j][i], rows[j][(i + 1) % n], rows[j - 1][(i + 1) % n], rows[j - 1][i], { ...k.felt, tint: 0xd0792d, glow: 0.78, cell: 3 });
      m.poly(ringOf(R * 0.7, -0.54).reverse(), { ...k.felt, tint: 0x7c3b4a, cell: 3 });
    }, true);
  // The ventilator in the high window coasts when the pipe draws in,
  // then the brass vanes catch and run backwards with the next breath.
  const vanes = m.part(() => {
    const bronze = deco({ tex: 'bellmetal', tint: 0xee9444, glow: 0.46, double: true });
    for (let j = 0; j < 12; j++) {
      const point = (d: number, a: number, z: number): P3 => {
        const t = j * Math.PI / 6 + a;
        return [Math.sin(t) * d, Math.cos(t) * d, z];
      };
      const edge = (i: number, side: number) => point(0.39 + i * 0.652, 0.061 * i + side * (0.09 + 0.26 * Math.sin(i * 0.39)), 0.24 * side);
      for (let i = 0; i < 6; i++) {
        m.quad(edge(i, 0), edge(i + 1, 0), edge(i + 1, 1), edge(i, 1), {
          ...bronze, tint: i === 5 ? 0xffcd74 : j % 2 ? 0xce6532 : 0xa44b36,
        });
        m.bar(edge(i, 0), edge(i + 1, 0), 0.036, bronze, 4);
      }
    }
    m.bar([0, 0, -0.32], [0, 0, 0.42], 0.56, bronze, 20);
    m.bar([0, 0, 0.42], [0, 0, 0.53], 0.25, deco({ tint: 0xffdb8c, glow: 1 }), 16);
  }, false);
  m.place(vanes, 0, 24.7, -11.01);
  // A narrow leak at the launch edge will hold a hat up even on the
  // intake. The great six-second breath still carries it across the room.
  m.zone('updraft', -2.7, 19, 5.09, 4.4, 9, 3.79, { force: 27 });
  // A handful of thistledown from the felt. Each seed turns independently
  // on its own stem. One moving mesh for the whole corkscrew of seeds.
  const seeds = Array.from({ length: 54 }, (_, i) => ({
    angle: i * 2.4, ring: 1 + 4.9 * r.rand(), height: i * 1.05, size: 0.22 + r.rand() * 0.55,
  }));
  const down = m.part(() => {
    seeds.forEach(({ size }, i) => {
      const tuft = deco({ tint: i % 7 ? 0xffefcf : 0xffac47, glow: 1, double: true });
      const p = (x: number, y: number, z: number): P3 => [i + size * x, size * y, size * z];
      m.tri(p(0, -0.6, 0), p(0.052, 0, 0), p(-0.041, 0, 0), tuft);
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3;
        m.tri(p(0, 0, 0), p(Math.sin(a) * 0.41, 0.24, Math.cos(a) * 0.41),
          p(Math.sin(a + 0.74) * 0.29, 0.13, Math.cos(a + 0.74) * 0.29), tuft);
      }
    });
  }, false);
  const tufts: { at: T.BufferAttribute; of: Float32Array }[] = [];
  down.node.traverse(o => {
    const at = (o as T.Mesh).geometry?.getAttribute('position') as T.BufferAttribute | undefined;
    if (at) tufts.push({ at, of: Float32Array.from(at.array) });
    o.frustumCulled = false;
  });
  m.place(down, 0, 0, 0);
  // The leather between the ribs bulges into the shaft as the
  // air goes up. Keep the fixed seam on the brass through the cycle.
  const folds = m.part(() => {
    for (const mark of marks(r, 'fold')) {
      const [x, y, z] = own(r, mark.at);
      const at = (i: number, t: number): P3 => {
        const a = i * Math.PI / 16, arch = Math.sin(2 * a);
        const radius = 7.06 - arch * (t === 0.5 ? 2.15 : 0);
        const height = y + 1.25 * arch;
        return [Math.sign(x) * (4.4 + radius * Math.cos(a)), height - (y === 5 ? height : 6) * t, Math.sign(z) * (4.4 + radius * Math.sin(a))];
      };
      for (let i = 0; i < 8; i++) for (const t of [0, 0.5])
        m.quad(at(i, t), at(i + 1, t), at(i + 1, t + 0.5), at(i, t + 0.5),
          deco({ tex: 'greyfelt', tint: t ? 0x47828c : 0x243650, glow: 0.26, double: true, uv: 4 }));
    }
  }, false);
  const skin: { at: T.BufferAttribute; of: Float32Array }[] = [];
  folds.node.traverse(o => {
    const at = (o as T.Mesh).geometry?.getAttribute('position') as T.BufferAttribute | undefined;
    if (at) skin.push({ at, of: Float32Array.from(at.array) });
    o.frustumCulled = false;
  });
  m.place(folds, 0, 0, 0);
  // Felt tied to the wall in strips, to show which way it is going. A child did that, to have something to watch.
  const pegs = marks(r, 'strip').map((q) => ({ at: q.at, long: 3.4 + r.rand() * 3, late: r.rand() * 0.8, k: -1, wag: r.rand() * 6 })),
    strips = m.part(() => {
      pegs.forEach((_, i) => {
        const tint = i >= pegs.length - 2 ? 0xffa23f : 0xffdb9c;
        for (let j = 0; j < 6; j++) m.quad([i, -j - 1, -0.17], [i, -j - 1, 0.17], [i, -j, 0.17], [i, -j, -0.17], deco({ tex: 'greyfelt', tint, glow: 0.68, uv: 1, double: true }));
      });
    }, false),
    cloth: { at: T.BufferAttribute; of: Float32Array }[] = [];
  strips.node.traverse((o) => {
    const at = (o as T.Mesh).geometry?.getAttribute('position') as T.BufferAttribute | undefined;
    if (at) cloth.push({ at, of: Float32Array.from(at.array) });
    o.frustumCulled = false;
  });
  const flutter = (dt: number, out: boolean) => {
    const pulse = Math.sin(game.time * Math.PI / OUT);
    vanes.node.rotation.z -= dt * pulse * 0.94;
    for (const q of seeds) {
      q.height = (q.height + dt * (out ? 5.4 + 3 * pulse : -1.56) + 58) % 58;
      q.angle += dt * (0.41 + 0.34 * pulse);
    }
    for (const { at, of } of tufts) {
      for (let j = 0; j < at.count; j++) {
        const i = Math.round(of[3 * j]), q = seeds[i], a = q.angle;
        const x = of[3 * j] - i, z = of[3 * j + 2];
        const radius = q.ring + 0.36 * Math.sin(a * 3);
        at.setXYZ(j, Math.sin(a) * radius + x, q.height + 0.7 + of[3 * j + 1] + x * Math.sin(7 * a), Math.cos(a) * radius + z);
      }
      at.needsUpdate = true;
    }
    for (const { at, of } of skin) {
      for (let i = 0; i < at.count; i++) {
        const a = of[i * 3], b = of[i * 3 + 2];
        const inset = Math.max(0, 7.06 - Math.hypot(Math.abs(a) - 4.4, Math.abs(b) - 4.4)) * pulse * 0.42;
        at.setXYZ(i, a - Math.sign(a) * inset, of[i * 3 + 1], b - Math.sign(b) * inset);
      }
      at.needsUpdate = true;
    }
    for (const q of pegs) q.k += ((out ? 1 : -1) - q.k) * (1 - Math.exp(-dt * (2.6 - q.late)));
    for (const { at, of } of cloth) {
      for (let i = 0; i < at.count; i++) {
        const q = pegs[Math.round(of[i * 3])];
        if (!q) continue;
        // Down against the wall, up against the wall, and between the two straight out of it.
        const s = -of[i * 3 + 1] / 6,
          turn = 0.54 + (q.k * 0.5 + 0.5) * 2.02 + Math.sin(game.time * 7 + q.wag + s * 5) * 0.16 * s,
          x0 = own(r, q.at),
          wall = Math.abs(x0[0]) > Math.abs(x0[2]),
          reach = Math.sin(turn) * s * q.long * 1.15,
          side = of[i * 3 + 2] * (1 - s * 0.78) + s * s * Math.sin(q.wag + game.time * 3 + s * 3) * 0.28;
        at.setXYZ(i, x0[0] + (wall ? -Math.sign(x0[0]) * reach : side), x0[1] - Math.cos(turn) * s * q.long, x0[2] + (wall ? side : -Math.sign(x0[2]) * reach));
      }
      at.needsUpdate = true;
    }
  };
  m.place(strips, 0, 0, 0);
  let s = 0,
    last = -1,
    dust = 0;
  const under = () => {
    // It never comes down on anybody.
    let least = 0;
    for (const e of [game.player as Entity, ...game.things.all]) {
      if (e !== game.player && !e.tags.has('creature')) continue;
      const [a, b, c] = own(r, e.pos);
      if (Math.hypot(a - x, c - z) < R + e.radius && b < y0 + 0.4 + TOP * s - 1) least = Math.max(least, b + e.height + 1.6);
    }
    return least;
  };
  const LOW = 0.56,
    put = () => void body.node.position.copy(r.p(x, y0 + LOW + (TOP - LOW - 0.02) * s, z));
  m.place(body, x, y0 + LOW, z);
  put();
  r.every((dt) => {
    const t = game.time % (OUT * 2),
      out = t < OUT,
      going = Math.floor(game.time / OUT);
    wind.on = out;
    flutter(dt, out);
    if (going !== last) {
      last = going;
      game.sound.play(out ? 'harness.breath-out' : 'harness.breath-in', r.mark('breath').at);
      game.sound.play('moment.wind', r.mark('breath').at, { gain: out ? 0.8 : 0.35, pitch: out ? 1 : 0.7 });
    }
    // Up in four and a half, wait while there is breath, down with the next.
    const want = out ? soft(t / 4.5) : 1 - soft((t - OUT - 0.4) / 4.6),
      floor = want < s ? (under() - LOW) / (TOP - LOW) : 0;
    s = Math.max(want, Math.min(s, floor));
    put();
    if (out && (dust -= dt) < 0) {
      dust = 0.12;
      const a = r.rand() * 6.3,
        q = 3 + r.rand() * 7;
      game.fx.streaks(r.p(Math.sin(a) * q, r.rand() * 40, Math.cos(a) * q), v.set(0, 1, 0).clone(), 2, 0xf3ead2);
    }
  });
}
