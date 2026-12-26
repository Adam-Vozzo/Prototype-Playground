/** The Creel's moving parts: belts, bobbins that roll, the stair on a thread, the hoist's cage. Everything here runs in the game. */
import * as T from 'three';
import type { P } from '../../../areas/mason';
import type { V3 } from '../../../game/types';
import type { Mover } from '../../../game/solids';
import { shaft } from '../../../look/glow';
import { SUN, SUN_LATER } from '../../../look/sun';
import { thing } from '../../../game/registry';
import type { Mark, Room } from '../../types';
import { beam, deco, tube, turned } from '../../kits/common';
import { bobbin, hue, RED, turnedWood, wood } from '../../kits/creel';
import { boards, strap } from './scaffold';
import { GAUGE, ROLL, ROLL_LONG, STAIR, WHEEL, type Run } from './sites';

const v = new T.Vector3();
export const marks = (r: Room, name: string): Mark[] => (r.has(name) ? r.marks(name) : []);
export const spots = (r: Room, name: string): V3[] => marks(r, name).map((q) => q.at);

/** What every room here does the same way: eyes for the line, and the planned things that have a mark. */
export function furnish(r: Room) {
  for (const q of marks(r, 'ring')) r.prop('ring', q.at, { yaw: q.yaw });
  for (const i of r.plan.items ?? []) if (r.has(`item:${i.id}`)) r.item(i.id, r.mark(`item:${i.id}`).at);
  sunbeams(r);
}
/** The afternoon in the dust, broad where boards are gone and thin where they have only shrunk. Each goes as far as it gets. */
function sunbeams(r: Room) {
  const down = new T.Vector3(...(r.is('#row') ? SUN_LATER : SUN)).normalize().negate();
  for (const [name, wide, level] of [['shine', 3.4, 0.2], ['chink', 0.5, 0.34], ['day', 4.6, 0.42]] as const)
    for (const [i, at] of spots(r, name).entries()) {
      const far = Math.min(46, r.game.solids.ray(at.clone().addScaledVector(down, 0.8), down, 46)?.distance ?? 46);
      if (far < 5) continue;
      const s = shaft(at, down, far + 0.8, wide * (0.8 + (i % 3) * 0.25), hue.day, level);
      r.game.scene.add(s);
      r.off(() => {
        s.removeFromParent();
        s.geometry.dispose();
        (s.material as T.Material).dispose();
      });
    }
}

/** A belt that never ends: one short pattern slides by its own length and starts again, and whoever stands on it doesn't notice. */
export function conveyor(r: Room, q: Run, wide: number, speed: number, tint: number): { pace: number } {
  const a = new T.Vector3(...q.a),
    dir = new T.Vector3(...q.b).sub(a),
    long = dir.length(),
    each = 0.8,
    { m } = r,
    belt = m.part(() => {
      m.box(0, -0.18, long / 2 - each, wide, 0.18, long, { tex: 'cloth', tint, solid: 'cloth', cell: 6 });
      for (let i = 0; i < long / each - 0.5; i++) m.box(0, 0, (i - 0.5) * each, wide - 0.1, 0.05, 0.09, deco({ ...wood, solid: false }), 'b');
    }, true),
    state = { pace: speed };
  dir.divideScalar(long);
  m.place(belt, ...q.a, Math.atan2(dir.x, dir.z));
  belt.node.rotation.order = 'YXZ';
  belt.node.rotation.x = -Math.asin(dir.y);
  const home = belt.node.position.clone();
  let s = 0;
  r.every((dt) => {
    const step = state.pace * dt;
    s += step;
    if (s >= each || s < 0) {
      s -= Math.sign(s || 1) * each;
      // Back by one pattern, and tell the solid that this was no movement, or everyone on it would go too.
      belt.node.position.copy(home).addScaledVector(dir, s - step);
      belt.mover!.tick(dt);
    }
    belt.node.position.copy(home).addScaledVector(dir, s);
  });
  return state;
}

/** A bobbin on rails. Whoever stands on it and walks makes it walk; left alone it goes home. Until somebody has, it rocks a little, to be noticed. */
export function roller(r: Room, q: Run & { start: number }, tint: number): { along: number; pace: number; long: number } {
  const { m } = r,
    a = r.p(...q.a),
    dir = r.p(...q.b).sub(a),
    long = dir.length() - 2 * ROLL,
    skin = m.part(() => bobbin(m, 0, -ROLL, 0, ROLL_LONG, { lie: true, wide: ROLL / ROLL_LONG, tint, n: 12, solid: false })),
    // The solid is a plain block under a level top: one runs on a bobbin's back, not down its side.
    body = m.part(() => {
      // The axle carries a level tread above the winding. Its top matches the part the feet stand on.
      m.box(0, ROLL - 0.15, 0, ROLL_LONG - 0.1, 0.15, ROLL * 1.5, { ...boards, solid: false });
      for (const side of [-1, 1]) {
        m.box(side * 1.51, -0.16, 0, 0.18, ROLL + 0.16, 0.29, strap);
        m.bar([side * 1.38, 0, 0], [side * 1.69, 0, 0], 0.22, strap, 9);
      }
      m.clip(0, -ROLL * 0.5, 0, ROLL_LONG - 0.1, ROLL * 1.5, ROLL * 1.5, 'cloth');
      m.clip(0, -ROLL, 0, ROLL_LONG - 0.1, ROLL * 1.2, ROLL * 1.1, 'cloth');
    }, true),
    state = { along: q.start * long, pace: 0, long },
    home = state.along,
    at = new T.Vector3();
  dir.normalize();
  const put = () => {
    at.copy(a).addScaledVector(dir, ROLL + state.along).y += ROLL;
    skin.node.position.copy(at);
    body.node.position.copy(at);
    skin.node.rotation.x = (state.along / ROLL) * Math.sign(dir.z || 1);
  };
  m.place(skin, 0, 0, 0);
  m.place(body, 0, 0, 0);
  put();
  body.mover!.tick(1 / 60);
  body.mover!.tick(1 / 60);
  let alone = 9,
    known = r.get('rolled'),
    rumble = 0,
    // Once thread is being drawn again they go to and fro by themselves, and one only has to stand.
    drawn = r.flag('#row') ? 1 : 0;
  r.every((dt) => {
    const p = r.game.player,
      on = p.grounded && Math.abs(p.pos.x - at.x) < ROLL_LONG / 2 && Math.abs(p.pos.z - at.z) < ROLL && Math.abs(p.pos.y - at.y - ROLL) < 0.2,
      wish = on ? p.wish.dot(dir) : 0;
    alone = on ? 0 : alone + dt;
    if (on && Math.abs(wish) > 0.3 && !known) r.set('rolled', (known = 1));
    const want = drawn ? drawn * (on ? 4.4 + wish * drawn * 2 : 3) : on ? wish * (r.game.input.held('dash') ? 7.6 : 5) : !known && Math.abs(state.along - home) < 1.6 ? Math.sin(r.game.time * 0.9) * 0.9 : alone > 5 && Math.abs(state.along - home) > 0.1 ? Math.sign(home - state.along) * 1.6 : 0;
    state.pace += (want - state.pace) * (1 - Math.exp(-dt * (on ? 3.4 : 1.2)));
    state.along += state.pace * dt;
    const end = state.along < 0 ? 0 : state.along > long ? long : null;
    if (end !== null) {
      if (Math.abs(state.pace) > 1.5) r.game.sound.play('quill.knock', at, { gain: Math.min(1, Math.abs(state.pace) / 6) });
      state.along = end;
      state.pace *= -0.15;
      if (drawn) drawn = end ? -1 : 1;
    }
    put();
    // Feet run, the bobbin goes, and one stays on top of it. At the buffers one may run off the end.
    if (on && Math.abs(wish) > 0.1 && !(end !== null && Math.sign(wish) === (end ? 1 : -1))) {
      const off = v.copy(at).sub(p.pos).dot(dir);
      p.pos.addScaledVector(dir, off * (1 - Math.exp(-dt * 14)));
    }
    if (Math.abs(state.pace) > 0.6 && (rumble -= Math.abs(state.pace) * dt) < 0) {
      rumble = 1.7;
      r.game.sound.play('step-wood', at, { gain: 0.6, pitch: 0.55 });
    }
  });
  return state;
}
export { GAUGE };

/**
 * The Turning Stair: bobbins on one thread round a post. A screw: turned by one step and let down by one step it looks the same again, so
 * it can go down for ever. It gives under whoever climbs, faster the higher they are; a pin through any bobbin, or through the wheel at the
 * foot that it is belted to, holds the lot.
 */
export function stairOnThread(r: Room): { readonly held: boolean; readonly pace: number } {
  const { m } = r,
    { x, z, r: R, turn, rise, size, from, low, high } = STAIR,
    stair = m.part(() => {
      const arm = { ...wood, tint: 0x815e41, solid: false as const };
      for (let k = Math.floor(low / rise); k * rise < high; k++) {
        const a = from + k * turn,
          y = (k + 1) * rise,
          at: P = [Math.sin(a) * R, y, Math.cos(a) * R];
        bobbin(m, at[0], y - 1.1, at[2], 1.1, { wide: size / 2.2, tint: RED, n: 9, solid: true });
        // A short bearing on the shaft and a cantilever under each tread travel with it.
        turned(m, 0, y - 1.39, 0, [[0, 0.83], [0.08, 0.97], [0.44, 0.97], [0.52, 0.83]], 10, strap, { caps: false });
        beam(m, [0, y - 1.24, 0], [at[0], y - 1.24, at[2]], 0.56, 0.39, arm);
        beam(m, [0, y - 1.98, 0], [at[0] * 0.73, y - 1.3, at[2] * 0.73], 0.31, 0.23, arm);
        turned(m, at[0], y - 1.51, at[2], [[0, 0.36], [0.15, 0.47], [0.31, 0.47], [0.42, 0.71]], 9, strap);
      }
    }, true),
    axis = r.p(x, 0, z);
  m.place(stair, x, 0, z);
  const wheel = m.part(() => {
    const c = { ...wood, tint: 0x8a5c38, cell: 99 };
    tube(m, [[-0.24, 0, 0], [0.24, 0, 0]], 0.42, { ...turnedWood, solid: 'wood' }, { n: 10 });
    for (let i = 0; i < 12; i++) {
      const [a, b] = [(i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2],
        R = WHEEL.r;
      beam(m, [0, Math.cos(a) * R, Math.sin(a) * R], [0, Math.cos(b) * R, Math.sin(b) * R], 0.5, 0.34, c);
      if (i % 2) beam(m, [0, Math.cos(a) * 0.3, Math.sin(a) * 0.3], [0, Math.cos(a) * R, Math.sin(a) * R], 0.24, 0.26, c);
    }
  }, true);
  m.place(wheel, WHEEL.x, WHEEL.y, WHEEL.z);
  const hub = r.p(WHEEL.x, WHEEL.y, WHEEL.z);
  const base = stair.node.position.y;
  let down = 0,
    pace = 0,
    held = false,
    creak = 0;
  const pinned = () => {
    for (const e of r.game.things.all) {
      const bar = (e as { bar?: { a: V3 } | null }).bar;
      if (!bar || !e.tags.has('pin')) continue;
      if (bar.a.distanceTo(hub) < WHEEL.r + 0.7) return true;
      const d = Math.hypot(bar.a.x - axis.x, bar.a.z - axis.z);
      if (d > R - size && d < R + size * 0.8 && bar.a.y > axis.y && bar.a.y < axis.y + high) return true;
    }
    return false;
  };
  r.every((dt) => {
    const p = r.game.player,
      up = p.pos.y - axis.y,
      d = Math.hypot(p.pos.x - axis.x, p.pos.z - axis.z),
      on = p.grounded && up > 0.4 && Math.abs(d - R) < size * 0.62 && up < high;
    const was = held;
    held = pinned();
    if (held && !was) r.game.sound.play('pin-stick', p.pos, { pitch: 0.6 });
    // After the last row everything here is rewound: then it goes up by itself.
    const want = held ? 0 : r.flag('#row') ? -1.5 : on ? Math.min(4.6, Math.max(0, (up - 1.6) * 0.42)) : 0;
    pace = held ? 0 : pace + (want - pace) * (1 - Math.exp(-dt * 5));
    const step = pace * dt;
    down += step;
    wheel.node.rotation.x += step / WHEEL.r;
    const set = (q: number) => {
      stair.node.position.y = base - q;
      stair.node.rotation.y = (-q * turn) / rise;
    };
    if (down >= rise || down < 0) {
      down -= Math.sign(down || 1) * rise;
      set(down - step);
      stair.mover!.tick(dt);
    }
    set(down);
    if (Math.abs(pace) > 0.3 && (creak -= Math.abs(step)) < 0) {
      creak = rise;
      r.game.sound.play('quill.knock', p.pos, { gain: 0.4, pitch: 0.7 });
    }
  });
  return {
    get held() {
      return held;
    },
    get pace() {
      return pace;
    },
  };
}

/** A thread one can stand on, hang from and slide down, that can be cut and paid out again. */
export interface Thread {
  whole: boolean;
  cut(): void;
  mend(): void;
  /** Trembling, 0 to 2, for the seconds before it goes. */
  shake(k: number): void;
}
export function threadOf(r: Room, a: P, b: P, tint: number, thick = 0.07): Thread {
  const { m } = r,
    from = new T.Vector3(...a),
    d = new T.Vector3(...b).sub(from),
    long = d.length(),
    line = m.part(() => tube(m, [[0, 0, 0], [0, 0, long]], thick, { tex: 'twist', uv: 0.5, tint, solid: false }, { n: 6, caps: false }));
  m.place(line, ...a, Math.atan2(d.x, d.z));
  line.node.rotation.order = 'YXZ';
  line.node.rotation.x = -Math.asin(d.y / long);
  const bar = m.hold(a, b, 'cable'),
    { bars } = r.game.solids;
  let grow = 1;
  const rest = line.node.position.y;
  const t: Thread = {
    whole: true,
    shake(k) {
      line.node.position.y = rest + Math.sin(r.game.time * 70) * 0.05 * k;
    },
    cut() {
      if (!t.whole) return;
      t.whole = false;
      grow = 0;
      bars.delete(bar);
      line.node.position.y = rest;
      line.node.visible = false;
    },
    mend() {
      if (t.whole) return;
      t.whole = true;
      line.node.visible = true;
      bars.add(bar);
    },
  };
  r.every((dt) => {
    if (grow >= 1 || !t.whole) return;
    grow = Math.min(1, grow + dt / 1.6);
    line.node.scale.z = grow;
  });
  return t;
}

/** Rolled up until somebody kicks it down from above; from then on it hangs there for good. */
export function ropeLadder(r: Room, at: Mark, foot: number, key: string) {
  const { m } = r,
    [ox, oy, oz] = r.plan.at!,
    x = at.at.x - ox + Math.sin(at.yaw) * 0.32,
    z = at.at.z - oz + Math.cos(at.yaw) * 0.32,
    top = at.at.y - oy,
    long = top - foot;
  const roll = m.part(() => tube(m, [[-0.5, 0, 0], [0.5, 0, 0]], 0.3, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), { n: 8 }));
  m.place(roll, x - Math.sin(at.yaw) * 0.5, top + 0.3, z - Math.cos(at.yaw) * 0.5, at.yaw);
  const ladder = m.part(() => {
    for (const s of [-0.34, 0.34]) tube(m, [[s, 0, 0], [s, -long, 0]], 0.04, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), { n: 4 });
    for (let y = 0.3; y < long; y += 0.42) beam(m, [-0.36, -y, 0], [0.36, -y, 0], 0.07, 0.05, deco(turnedWood));
  });
  m.place(ladder, x, top + 0.2, z, at.yaw);
  const down = (quiet: boolean) => {
    roll.node.visible = false;
    ladder.node.visible = true;
    m.hold([x, foot + 0.1, z], [x, top + 0.7, z], 'pole');
    if (!quiet) r.game.sound.play('line-latch', at.at, { pitch: 0.7 });
  };
  ladder.node.visible = false;
  if (r.get(key)) return down(true);
  const e = r.add({
    ...thing('ladder', new T.Object3D(), ['interact'], at.at.clone()),
    radius: 0.5,
    height: 0.6,
    interact: {
      label: 'Kick the ladder down',
      radius: 1.8,
      use: () => {
        r.set(key, 1);
        down(false);
        e.gone = true;
      },
    },
    update() {},
  });
}

/** The hoist's cage, floor at y 0: posts, a roof with a lamp, a brass plate. Shut to the north, where the rail is. */
export function cage(r: Room, size: number) {
  const { m } = r,
    s = size,
    h = 3.1,
    c = deco({ ...wood, tint: 0x8a6a48 });
  m.box(0, -0.3, 0, s, 0.3, s, { ...wood, cell: 99 }, '', { ...boards, cell: 99 });
  m.box(0, h, 0, s, 0.24, s, { ...wood, cell: 99 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.box((x * (s - 0.16)) / 2, 0, (z * (s - 0.16)) / 2, 0.16, h, 0.16, { ...wood, cell: 99 }, 'tb');
  m.box(0, 0, -s / 2 + 0.08, s - 0.3, 1, 0.1, { ...wood, cell: 99 }, 'b');
  for (let i = 0; i < 8; i++) m.bar([(i / 7 - 0.5) * (s - 0.5), 1, -s / 2 + 0.08], [(i / 7 - 0.5) * (s - 0.5), h, -s / 2 + 0.08], 0.025, strap, 3);
  m.box(0, h - 0.62, s / 2 - 0.04, 1.7, 0.5, 0.06, { tex: 'label', tint: hue.brass, solid: false, cell: 99 });
  turned(m, 0, h - 0.42, 0, [[0, 0.05], [0.08, 0.14], [0.26, 0.15], [0.36, 0.06]], 7, { tint: hue.lamp, glow: 1, solid: false });
  for (const x of [-0.5, 0.5]) beam(m, [x, h + 0.24, -0.2], [0, h + 1.1, 0], 0.1, 0.12, c);
}
export type { Mover };
