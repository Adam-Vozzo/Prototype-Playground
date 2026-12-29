/** The Creel's moving parts: belts, bobbins that roll, the stair on a thread, the hoist's cage. Everything here runs in the game. */
import * as T from 'three';
import type { Coat, P } from '../../../areas/mason';
import type { V3 } from '../../../game/types';
import type { Mover } from '../../../game/solids';
import { shaft } from '../../../look/glow';
import { SUN, SUN_LATER } from '../../../look/sun';
import { thing } from '../../../game/registry';
import { changed } from '../../../ui/known';
import type { Mark, Room } from '../../types';
import { beam, deco, tilted, tube, turned } from '../../kits/common';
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
    skin = m.part(() => {
      bobbin(m, 0, -ROLL, 0, ROLL_LONG, { lie: true, wide: ROLL / ROLL_LONG, tint, n: 12, solid: false });
      // Battens round the winding, as on a tread-wheel: something for feet to push, and from above, where the camera is, what shows that it turns.
      // Nothing lies over it: under a lid of boards it was a bench, and people stood on it and waited.
      for (let i = 0; i < 9; i++) tilted(m, 0, 0, 0, 0, (i / 9) * Math.PI * 2, 0, () => m.box(0, ROLL * 0.84, 0, ROLL_LONG - 0.42, ROLL * 0.16, 0.17, deco({ tex: 'beech', tint: 0xe8c896, uv: 1.6 }), 'b'));
      for (const side of [-1, 1]) m.bar([side * 1.38, 0, 0], [side * 1.6, 0, 0], 0.2, strap, 9);
    }),
    // The solid is a plain block under a level top: one runs on a bobbin's back, not down its side.
    body = m.part(() => {
      m.clip(0, -ROLL * 0.5, 0, ROLL_LONG - 0.1, ROLL * 1.5, ROLL * 1.5, 'cloth');
      m.clip(0, -ROLL, 0, ROLL_LONG - 0.1, ROLL * 1.2, ROLL * 1.1, 'cloth');
    }, true),
    state = { along: q.start * long, pace: 0, long },
    home = state.along,
    page = r.read('cr-roller', a, { title: 'A Bobbin', sort: 'ON RAILS', text: 'Somebody once walked all the way to the buffers on one of these. He stepped off for a rest and it went back without him.' }, 1.6),
    at = new T.Vector3();
  dir.normalize();
  const put = () => {
    at.copy(a).addScaledVector(dir, ROLL + state.along).y += ROLL;
    skin.node.position.copy(at);
    body.node.position.copy(at);
    // Aim at the winding. The second sightline clears the solid tread on its back.
    page.pos.copy(at).y -= ROLL;
    skin.node.rotation.x = (state.along / ROLL) * Math.sign(dir.z || 1);
  };
  m.place(skin, 0, 0, 0);
  m.place(body, 0, 0, 0);
  put();
  body.mover!.tick(1 / 60);
  body.mover!.tick(1 / 60);
  let alone = 9,
    known = r.get('rolled'),
    // Whoever hasn't found out yet: where it is rolling to by itself, since they came down on it, and how far they have walked it.
    goal: number | null = null,
    walked = 0,
    rumble = 0,
    // Once thread is being drawn again they go to and fro by themselves, and one only has to stand.
    drawn = r.flag('#row') ? 1 : 0;
  r.every((dt) => {
    const p = r.game.player,
      on = p.grounded && Math.abs(p.pos.x - at.x) < ROLL_LONG / 2 && Math.abs(p.pos.z - at.z) < ROLL && Math.abs(p.pos.y - at.y - ROLL) < 0.2,
      wish = on ? p.wish.dot(dir) : 0;
    // Coming down on it sets it going: half a turn towards the far end, with their feet running along on top. That is all anybody says about how it works.
    if (on && alone > 0.25 && !known && !drawn && long - state.along > 1) goal = Math.min(long, state.along + Math.PI * ROLL);
    alone = on ? 0 : alone + dt;
    if (goal !== null && ((on && Math.abs(wish) > 0.3) || goal - state.along < 0.06)) goal = null;
    if (on && Math.abs(wish) > 0.3 && !known && (walked += Math.abs(state.pace) * dt) > 3) r.set('rolled', (known = 1));
    // Only the demonstration by the lift rocks. Up on the presses a jump
    // from the middle of the red bobbin must still meet the waiting tread.
    const rocking = !known && q.a[1] < 1 && Math.abs(state.along - home) < 1.6;
    const want = drawn ? drawn * (on ? 4.4 + wish * drawn * 2 : 3) : goal !== null ? Math.min(3.4, 0.35 + (goal - state.along) * 2.2) : on ? wish * (r.game.input.held('dash') ? 7.6 : 5) : rocking ? Math.sin(r.game.time * 0.9) * 0.9 : alone > 5 && Math.abs(state.along - home) > 0.1 ? Math.sign(home - state.along) * 1.6 : 0;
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
    // Feet run, the bobbin goes, and one stays on top of it, standing still as well: its back is round, and near its edge there is nothing under one's boots. At the buffers it lets go: there one runs off the end.
    const leaves = (wish > 0.1 && long - state.along < 0.12) || (wish < -0.1 && state.along < 0.12);
    if (leaves) goal = null;
    else if (on && Math.abs(wish) > 0.1) {
      const off = v.copy(at).sub(p.pos).dot(dir);
      p.pos.addScaledVector(dir, off * (1 - Math.exp(-dt * 14)));
    } else if (on && !known && Math.abs(state.pace) > 0.25) {
      // It has run away with them: their feet keep up with it.
      p.vel.x = dir.x * state.pace;
      p.vel.z = dir.z * state.pace;
      p.pos.addScaledVector(dir, v.copy(at).sub(p.pos).dot(dir) * (1 - Math.exp(-dt * 10)));
    } else if (on) p.pos.addScaledVector(dir, v.copy(at).sub(p.pos).dot(dir) * (1 - Math.exp(-dt * 6)));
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

/** The ladder over the clerk's door. Two metres of it are enough to get from the
 * boards by the bed to the side of the landing. The latch already keeps its state. */
export function clerkLadder(r: Room, above: boolean) {
  const { m, game } = r, door = r.doors['cr-13'],
    cord = deco({ tex: 'twist', tint: 0xf0cf8d, uv: 0.5, glow: 0.27 }),
    rung = deco({ ...turnedWood, tint: 0xe6a55b, glow: 0.14 }),
    white = deco({ tex: 'cloth', tint: 0xfff9df, glow: 0.48, double: true });
  if (above) {
    // The two end cheeks bolt to the head of the jamb. Waste paper
    // from the Chute has caught between the turns, as it has in the street.
    const roll = m.part(() => {
      m.bar([-1.24, 0, 0], [1.24, 0, 0], 0.17, rung, 10);
      for (const s of [-1, 1]) {
        m.box(s * 1.06, -0.22, 0.27, 0.16, 0.56, 0.98, deco(wood));
        m.bar([s * 1.14, 0, 0], [s * 1.23, 0, 0], 0.24, strap, 10);
        m.bar([s * 0.48, 0, 0], [s * 0.69, 0, 0], 0.43, cord, 12);
      }
      for (let i = 0; i < 8; i++) {
        const y = 0.36 * Math.sin(i * Math.PI / 4), z = 0.36 * Math.cos(i * Math.PI / 4);
        m.bar([-0.85, y, z], [0.85, y, z], 0.08, rung, 8);
      }
      for (const [x, y, end] of [[-0.72, 0, -0.53], [-0.24, 0.26, -0.18], [0.34, -0.24, -0.95]]) {
        m.quad([x, y, -0.3], [x + 0.22, y, -0.3], [x + 0.19, end, -0.55], [x - 0.1, end + 0.08, -0.62], white);
      }
    });
    m.place(roll, door.at[0], door.high + 0.18, door.at[2] - 1.28);
    return;
  }
  const [x, z] = [2.35, -12.54],
    ladder = m.part(() => {
      for (const s of [-0.44, 0.44]) {
        m.bar([0, -1.91, s], [0, 0.15, s], 0.056, cord, 6);
        m.bar([0, 0.15, s], [-0.46, 0.15, s], 0.056, cord, 6);
        m.box(-0.42, -0.06, s, 0.18, 0.32, 0.16, strap);
      }
      for (let i = 0; i < 5; i++) m.bar([0, -0.13 - i * 0.42, -0.51], [0, -0.13 - i * 0.42, 0.51], 0.075, rung, 8);
      // The light in the door falls through the rungs towards the bed.
      for (let i = 0; i < 5; i++) {
        const at = (t: number, s: number): P => [t + s * 0.42, -1.977, t * 1.87 - s * 0.25];
        const t = 0.32 + i * 0.55;
        m.quad(at(t, -1), at(t + 0.38, -1), at(t + 0.38, 1), at(t, 1), deco({ ...boards, tint: 0xffca81, glow: 0.91 - 0.1 * i }));
      }
    });
  m.place(ladder, x, 2, z);
  ladder.node.visible = false;
  const lower = () => {
    if (ladder.node.visible || !game.save.doors[door.id]) return;
    ladder.node.visible = true;
    m.hold([x, 0.1, z], [x, 2.5, z], 'pole', { face: [1, 0, 0], first: 0.09, every: 0.42, wide: 0.88 });
  };
  lower();
  if (!ladder.node.visible) r.every(lower);
}

/** A cut length of the gold weft. One end still high on the eye, the other
 * snagged at hand height on the climbing rope below. */
export function looseEnds(r: Room) {
  const { m, game } = r,
    silk = deco({ tex: 'twist', tint: 0xffcd62, glow: 0.44, uv: 0.5 }),
    fray = deco({ ...silk, tint: 0xffeeb9 }),
    end = (long: number) => m.part(() => {
      const a = long * 0.08;
      tube(m, [[0, 0, 0], [-a, -long * 0.38, a * 0.5], [a * 0.2, -long * 0.82, a], [0, -long, 0]], 0.085, silk, { n: 7 });
      for (const s of [-1, 1]) {
        tube(m, [[0, -long, 0], [s * 0.11, -long - 0.16, 0.04], [s * 0.14, -long - 0.5 + s * 0.08, -0.1]], 0.036, fray, { n: 4 });
      }
    }),
    upper = end(6.8), lower = end(1.55),
    cut = m.part(() => {
      const silk = deco({ tex: 'twist', tint: 0xffb62e, glow: 0.92, uv: 0.6 });
      tube(m, [[0, 0, 0], [0, -0.44, 0.04], [0.04, -0.88, 0.08], [0.04, -1.29, 0.06]], 0.053, silk, { n: 8 });
      m.bar([0.04, -1.28, 0.06], [0.04, -1.32, 0.06], 0.054, fray, 8);
    });
  m.place(cut, 5.78, 34.1, -6.54);
  m.place(upper, 9, 26.17, 7.4);
  m.place(lower, 12.9, 3.6, 7.4);
  r.every(() => {
    cut.node.rotation.x = -0.16 + 0.12 * Math.sin(game.time * 1.68);
    cut.node.rotation.z = -0.23 + 0.12 * Math.cos(game.time * 1.35);
    lower.node.visible = upper.node.visible = r.flag('#caught');
    if (!upper.node.visible) return;
    const t = game.time;
    upper.node.rotation.z = -0.22 + Math.sin(t * 1.6) * 0.13;
    upper.node.rotation.x = Math.cos(t * 1.34) * 0.065;
    lower.node.rotation.z = -0.32 + Math.cos(t * 2.3) * 0.14;
  });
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
    m.hold([x, foot + 0.1, z], [x, top + 0.7, z], 'pole', { face: [Math.sin(at.yaw), 0, Math.cos(at.yaw)], first: (long - 0.2) % 0.42, every: 0.42, wide: 0.68 });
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
        changed(r.game, { id: r.id + '.' + key, room: r.id, picture: 'ladder', at: r.p(x, foot, z).toArray(),
          focus: r.p(x, top - 1, z).toArray(), line: 'The rope ladder is down in the Low Racks.' });
        r.game.persist();
        e.gone = true;
      },
    },
    update() {},
  });
}

/**
 * The hoist's cage, floor at y 0: made by whoever made the crane on the quay it goes to. Four posts with irons round their ends, beams laid across
 * each other, boards on top with the day between them. Open all round but to the north, where its rails are and one could step into the shaft.
 */
export function cage(r: Room, size: number) {
  const { m } = r,
    s = size,
    h = 3.1,
    e = s / 2 - 0.12,
    oak: Coat = { tex: 'plank', tint: 0xb87a50, solid: 'wood', uv: 2 },
    slim = deco({ ...oak, tint: 0x946a5c }),
    pale = deco({ tex: 'iron', tint: 0xb09a84 }),
    // The grain goes along it, as it grew.
    stick = (a: P, b: P, w: number, d: number, coat: Coat) => {
      const A = new T.Vector3(...a),
        up = new T.Vector3(...b).sub(A),
        long = up.length(),
        x = new T.Vector3(up.z, 0, -up.x);
      if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
      x.normalize();
      up.normalize();
      m.with(new T.Matrix4().makeBasis(x, up, x.clone().cross(up)).setPosition(A), () => m.box(0, 0, 0, w, long, d, coat));
    },
    // Iron round something square: a band, and a nail's head on each face of it.
    band = (x: number, y: number, z: number, w: number, high: number) => {
      m.box(x, y, z, w, high, w, { ...strap, tint: 0x94808a });
      for (const u of [-1, 1]) {
        m.box(x + (u * w) / 2, y + high / 2 - 0.03, z, 0.03, 0.06, 0.06, pale);
        m.box(x, y + high / 2 - 0.03, z + (u * w) / 2, 0.06, 0.06, 0.03, pale);
      }
    };
  m.box(0, -0.3, 0, s, 0.3, s, { ...oak, tint: 0x6f5a44 }, '', boards);
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      stick([x * e, 0, z * e], [x * e, h, z * e], 0.2, 0.2, oak);
      band(x * e, 0, z * e, 0.25, 0.14);
      band(x * e, h - 0.36, z * e, 0.25, 0.2);
      // Shoes round the corners of the floor.
      m.box((x * s) / 2 - x * 0.16, -0.31, (z * s) / 2, 0.36, 0.32, 0.04, strap);
      m.box((x * s) / 2, -0.31, (z * s) / 2 - z * 0.16, 0.04, 0.32, 0.36, strap);
      stick([x * e, h - 0.72, z * e], [x * (e - 0.62), h + 0.02, z * e], 0.09, 0.12, slim);
      stick([x * e, h - 0.72, z * e], [x * e, h + 0.02, z * (e - 0.62)], 0.09, 0.12, slim);
    }
    stick([x * e, h + 0.11, -s / 2 - 0.16], [x * e, h + 0.11, s / 2 + 0.16], 0.2, 0.22, oak);
  }
  for (const z of [-1, 1]) stick([-s / 2 - 0.16, h + 0.3, z * e], [s / 2 + 0.16, h + 0.3, z * e], 0.2, 0.18, oak);
  for (let i = 0; i < 8; i++) {
    const x = ((i + 0.5) / 8 - 0.5) * (s + 0.1);
    stick([x, h + 0.42, -s / 2 - 0.02 - (i % 3) * 0.05], [x, h + 0.42, s / 2 + 0.04 + ((i * 2) % 3) * 0.05], 0.37, 0.06, { ...oak, tint: [0x9a8060, 0x8e7354, 0xa3886a][i % 3] });
  }
  // A rail for the hand and one for the knee.
  for (const [y, d] of [[1, 0.09], [0.52, 0.07]]) stick([-e, y, -e], [e, y, -e], d, d + 0.02, deco({ ...oak, tint: 0xb09672 }));
  stick([0, 0, -e], [0, 1, -e], 0.08, 0.08, slim);
  m.clip(0, 0, -e, s - 0.4, 1.06, 0.1, 'wood');
  m.box(0, h - 0.56, e, 1.7, 0.5, 0.06, { tex: 'label', tint: hue.brass, solid: false });
  for (const x of [-0.6, 0.6]) m.bar([x, h - 0.08, e], [x, h + 0.02, e], 0.02, strap, 3);
  m.bar([0, h - 0.12, 0], [0, h + 0.4, 0], 0.02, strap, 3);
  turned(m, 0, h - 0.46, 0, [[0, 0.05], [0.08, 0.14], [0.26, 0.15], [0.36, 0.06]], 7, { tint: hue.lamp, glow: 1, solid: false });
  for (const x of [-1, 1]) stick([x * (e - 0.3), h + 0.42, 0], [x * 0.03, h + 1.12, 0], 0.13, 0.13, slim);
  band(0, h + 0.94, 0, 0.24, 0.2);
}
export type { Mover };
