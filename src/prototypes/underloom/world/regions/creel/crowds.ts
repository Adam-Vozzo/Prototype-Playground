/** Things the Creel has a great many of: crabs in a queue, Snips asleep on a line, feathers going up. */
import * as T from 'three';
import { thing } from '../../../game/registry';
import type { V3 } from '../../../game/types';
import type { Creature } from '../../../fauna/creature';
import type { Room } from '../../types';
import { beam, deco, tau, tube, turned } from '../../kits/common';
import { bobbin, threads, turnedWood } from '../../kits/creel';
import { spots } from './machines';
import { QUEUE, QUEUE_SIZE } from './sites';

const v = new T.Vector3(),
  n = new T.Vector3(),
  m3 = new T.Matrix3(),
  Y = new T.Vector3(0, 1, 0),
  turn = new T.Quaternion(),
  scale = new T.Vector3(),
  gone = new T.Matrix4().makeScale(0, 0, 0);

/** The same small thing `count` times in one draw call for each of its coats. Copies are moved by hand, so move only those that move. */
export function many(r: Room, count: number, build: () => void) {
  const part = r.m.part(build),
    sets: { from: Float32Array; norm: Float32Array; pos: T.BufferAttribute; nor: T.BufferAttribute; each: number }[] = [];
  for (const mesh of part.node.children as T.Mesh[]) {
    const g = mesh.geometry as T.BufferGeometry,
      each = g.attributes.position.count,
      all = new T.BufferGeometry();
    for (const [name, a] of Object.entries(g.attributes) as [string, T.BufferAttribute][]) {
      const copy = new (a.array.constructor as Float32ArrayConstructor)(a.array.length * count);
      for (let i = 0; i < count; i++) copy.set(a.array as Float32Array, i * a.array.length);
      all.setAttribute(name, new T.BufferAttribute(copy, a.itemSize, a.normalized));
    }
    if (g.index) {
      const idx = new Uint32Array(g.index.count * count);
      for (let i = 0; i < count; i++) for (let k = 0; k < g.index.count; k++) idx[i * g.index.count + k] = g.index.getX(k) + i * each;
      all.setIndex(new T.BufferAttribute(idx, 1));
    }
    const pos = all.attributes.position as T.BufferAttribute,
      nor = all.attributes.normal as T.BufferAttribute;
    sets.push({ from: (g.attributes.position.array as Float32Array).slice(), norm: (g.attributes.normal.array as Float32Array).slice(), pos, nor, each });
    g.dispose();
    mesh.geometry = all;
    mesh.frustumCulled = false;
  }
  r.m.place(part, 0, 0, 0);
  const base = part.node.position.clone();
  return {
    ...part,
    /** Copy i, by a matrix in the world's space. */
    put(i: number, at: T.Matrix4) {
      m3.getNormalMatrix(at);
      for (const s of sets) {
        for (let k = 0; k < s.each; k++) {
          const o = i * s.each + k;
          v.fromArray(s.from, k * 3).applyMatrix4(at).sub(base);
          s.pos.setXYZ(o, v.x, v.y, v.z);
          n.fromArray(s.norm, k * 3).applyMatrix3(m3).normalize();
          s.nor.setXYZ(o, n.x, n.y, n.z);
        }
        s.pos.needsUpdate = s.nor.needsUpdate = true;
      }
    },
    hide(i: number) {
      this.put(i, gone);
    },
  };
}

/** Somebody in a bobbin: one metre high, lying a little back, with their elbows out of the front of it. */
function tenant(m: Room['m'], tint = threads[0]) {
  bobbin(m, 0, 0.12, 0, 0.92, { tint, wide: 0.44, n: 9, solid: false });
  const shell = deco({ tint: 0xad5132, double: true }), claw = deco({ tint: 0xd7834e, double: true });
  for (const s of [-1, 1]) {
    for (const z of [-0.24, 0.16]) {
      m.bar([s * 0.19, 0.15, z * 0.7], [s * 0.46, 0.24, z], 0.07, shell, 5, 0.05);
      m.bar([s * 0.43, 0.25, z], [s * 0.55, 0, z * 1.3], 0.058, claw, 5, 0.023);
    }
    m.bar([s * 0.13, 0.16, 0.2], [s * 0.39, 0.1, 0.52], 0.067, shell, 6, 0.052);
    m.bar([s * 0.39, 0.1, 0.5], [s * 0.32, 0.16, 0.67], 0.065, claw, 6, 0.11);
    m.bar([s * 0.35, 0.17, 0.65], [s * 0.21, 0.23, 0.82], 0.083, claw, 6, 0.014);
    m.bar([s * 0.29, 0.13, 0.65], [s * 0.17, 0.16, 0.77], 0.061, shell, 5, 0.012);
    tube(m, [[s * 0.1, 0.4, 0.36], [s * 0.13, 0.62, 0.5]], 0.025, deco({ tint: 0xc9744a }), { n: 4 });
    turned(m, s * 0.13, 0.6, 0.5, [[0, 0.01], [0.04, 0.05], [0.09, 0.01]], 5, deco({ tint: 0x1a1210 }));
  }
}

/**
 * Where thread is pulled off one, another somewhere winds on. What you roll along a road turns a bobbin on the post at the end of it, and that
 * winds up a basket; and somebody lives in the basket, who hadn't asked. `state` is the road's (0..1 by `far`), `at` the arm's end, `low` its floor.
 */
export function basket(r: Room, far: () => number, name: string, low: number) {
  const { m } = r,
    q = r.mark(name),
    high = q.at.y - r.p(0, 0, 0).y - 1.6,
    base = q.at.clone().sub(r.p(0, 0, 0)),
    straw = deco({ tex: 'twist', uv: 0.5, tint: 0xd8c08a }),
    body = m.part(() => {
      for (const [y, R] of [[0.06, 0.5], [0.3, 0.6], [0.54, 0.66]] as const) tube(m, Array.from({ length: 11 }, (_, i) => [Math.sin((i * tau) / 10) * R, y, Math.cos((i * tau) / 10) * R] as [number, number, number]), 0.09, straw, { n: 5, caps: false });
      turned(m, 0, 0, 0, [[0, 0.02], [0.03, 0.5]], 9, straw);
      for (const s of [-1, 1]) for (const c of [-1, 1]) m.bar([s * 0.46, 0.5, c * 0.46], [0, 1.5, 0], 0.02, straw, 3);
      m.at(0, 0.02, 0, 0, () => tenant(m, threads[2]));
    }),
    rope = m.part(() => m.bar([0, 0, 0], [0, 1, 0], 0.03, straw, 4)),
    drum = m.part(() => bobbin(m, 0, -0.3, 0, 0.6, { lie: true, wide: 0.5, tint: threads[2], n: 9, solid: false }));
  m.place(body, base.x, low, base.z, q.yaw);
  m.place(rope, base.x, low + 1.5, base.z);
  m.place(drum, base.x, base.y, base.z, Math.PI / 2);
  const zero = r.p(0, 0, 0).y;
  let y = low,
    sway = 0;
  r.every((dt) => {
    const want = low + (high - low) * far(),
      was = y;
    y += (want - y) * (1 - Math.exp(-dt * 5));
    const pace = (y - was) / Math.max(dt, 1e-3);
    if (Math.abs(pace) < 0.003 && sway > 6) return;
    sway = Math.abs(pace) < 0.003 ? sway + dt : 0;
    body.node.position.y = zero + y;
    body.node.rotation.z = Math.sin(r.game.time * 2.3) * Math.min(0.12, Math.abs(pace) * 0.05);
    body.node.rotation.x = Math.cos(r.game.time * 1.9) * Math.min(0.1, Math.abs(pace) * 0.04);
    rope.node.position.y = zero + y + 1.5;
    rope.node.scale.y = Math.max(0.05, base.y - y - 1.5);
    drum.node.rotation.x = y * 3.2;
  });
}

/**
 * Vacant Possession: fourteen crabs in order of size, each in a bobbin one size too small. Put a bigger one down at the head and they all move
 * up, and nobody needs the handrail any more.
 */
export function queue(r: Room) {
  const { game } = r,
    count = QUEUE.length,
    shells = many(r, count, () => tenant(r.m)),
    pole = r.m.part(() => {
      const ash = { ...turnedWood, tint: 0xc79a5c, solid: false as const, double: true },
        shoe = deco({ tex: 'iron', tint: 0x98693c, double: true });
      // Stop before the bend. The smallest shells come round the end of the rail.
      r.m.bar([-6.6, 0, 0], [6.6, 0, 0], 0.09, ash, 8);
      // This rail was a Reacher's gaff. The largest shell has kept the point
      // bright. When the rail goes down it leaves the socket on the runner.
      const steel = deco({ tex: 'iron', tint: 0xc8f0ef, glow: 0.47 }),
        brass = deco({ tex: 'brass', tint: 0xffbf52, glow: 0.3 });
      r.m.bar([-6.9, 0, 0], [-6.49, 0, 0], 0.135, brass, 10);
      tube(r.m, [[-6.86, 0, 0], [-7.43, 0.04, 0], [-7.98, 0.22, 0]], t => 0.091 - t * 0.084, steel, { n: 8 });
      tube(r.m, [[-7.06, 0, 0], [-6.93, -0.23, 0], [-6.81, -0.29, 0], [-6.58, -0.24, 0], [-6.46, -0.12, 0]], t => 0.065 - t * 0.059, steel, { n: 7 });
      for (const x of [-6.4, -2.15, 2.15, 6.4]) {
        turned(r.m, x, -1.35, 0, [[0, 0.29], [0.12, 0.29], [0.24, 0.15], [1.15, 0.09], [1.31, 0.16]], 8, ash);
        r.m.bar([x - 0.12, 0, 0], [x + 0.12, 0, 0], 0.14, shoe, 8);
      }
    }),
    best = r.m.part(() => bobbin(r.m, 0, 0, 0, 2.2, { tint: 0xffc02e, wide: 0.44, n: 11, full: 0.6, solid: false }), true),
    at = spots(r, 'queue'),
    head = r.mark('best').at,
    key = 'moved';
  r.m.place(best, -7.2, 0, -8.6);
  r.m.place(pole, 1.4, 1.35, -7.1);
  type Crab = { pos: V3; yaw: number; size: number; goal: V3; wait: number; duck: number; bar: ReturnType<typeof r.m.clip> };
  const crabs: Crab[] = at.map((p, i) => ({ pos: p.clone(), yaw: 0, size: QUEUE_SIZE[i], goal: p.clone(), wait: 0, duck: 0, bar: undefined as never }));
  const look = (i: number) => (i ? crabs[i - 1].goal : head);
  let moved = !!r.get(key) || !!game.save.taken['head-gaff'],
    dirty = true;
  const loose = () => {
    pole.node.visible = false;
    r.item('head-gaff', r.mark('gaff').at);
  };
  const up = (quiet: boolean) => {
    // Everybody goes into the next one's place, and the first into the new one.
    crabs.forEach((c, i) => {
      c.goal.copy(i ? at[i - 1] : head);
      c.wait = quiet ? 0 : 0.5 + i * 0.35;
      if (quiet) c.pos.copy(c.goal);
    });
    crabs[0].size = 2.6;
    crabs.forEach((c, i) => i && (c.size = QUEUE_SIZE[i - 1]));
    best.node.visible = false;
    if (best.mover) best.node.position.y -= 60;
  };
  if (moved) up(true), loose();
  else {
    const at2 = r.mark('bigger').at;
    r.prop('bobbin', at2, { size: 2, color: threads[0] });
  }
  let count2 = 0;
  r.every((dt) => {
    if (!moved && (count2 += dt) > 0.4) {
      count2 = 0;
      const big = game.things.all.find((e) => e.kind === 'bobbin' && !e.carriedBy && e.radius > 0.38 && e.pos.distanceTo(head) < 4.5 && e.vel.length() < 1.5);
      if (big) {
        moved = true;
        r.set(key, 1);
        big.gone = true;
        game.sound.play('quill.knock', big.pos);
        up(false);
      }
    }
    let busy = false;
    const hero = game.player.pos;
    crabs.forEach((c, i) => {
      if ((c.wait -= dt) > 0) return void (busy = true);
      v.copy(c.goal).sub(c.pos).setY(0);
      const far = v.length();
      let want = Math.atan2(look(i).x - c.pos.x, look(i).z - c.pos.z);
      if (far > 0.03) {
        busy = dirty = true;
        want = Math.atan2(v.x, v.z);
        c.pos.addScaledVector(v, Math.min(1, (1.3 * dt) / far));
      } else if (i === 0) want = Math.atan2(head.x - c.pos.x, head.z - c.pos.z) || Math.PI / 2;
      const duck = hero.distanceTo(c.pos) < 1.4 + c.size ? 1 : 0;
      if (Math.abs(duck - c.duck) > 0.01) (dirty = true), (c.duck += (duck - c.duck) * Math.min(1, dt * 7));
      let d = want - c.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) > 0.02) (dirty = true), (c.yaw += d * Math.min(1, dt * 5));
    });
    if (dirty) {
      dirty = false;
      crabs.forEach((c, i) => {
        const hop = busy && c.wait <= 0 && c.pos.distanceTo(c.goal) > 0.05 ? Math.abs(Math.sin(game.time * 11 + i)) * 0.06 : 0;
        // Frightened, they sit down hard, and the elbows go in under the rim.
        mat.compose(v.copy(c.pos).setY(c.pos.y + hop), turn.setFromAxisAngle(Y, c.yaw), scale.set(c.size, c.size * (1 - 0.16 * c.duck), c.size * (1 - 0.3 * c.duck)));
        shells.put(i, mat);
      });
    }
    if (moved && !busy && pole.node.visible) {
      game.sound.play('quill.knock', r.mark('gaff').at, { gain: 0.8 });
      loose();
    }
  });
  // One bumps into them. They don't mind.
  const walls = r.m.part(() => {
    for (let i = 0; i < count; i++) r.m.clip(QUEUE[i][0], 0, QUEUE[i][1], QUEUE_SIZE[i] * 0.8, QUEUE_SIZE[i] * 0.95, QUEUE_SIZE[i] * 0.8, 'wood');
  }, true);
  r.m.place(walls, 0, 0, 0);
}
/**
 * One who should have been in the queue long ago: out of the hall's south end, past whoever has just come in, and off to Vacant Possession along `way`, never so far
 * ahead that one loses it. There the shutter is down. It knocks, and looks round, until somebody it opens for comes along. No more of them once the queue has moved.
 */
export function late(r: Room, way: [number, number][]) {
  const { game } = r;
  if (game.save.taken['head-gaff']) return;
  const shell = many(r, 1, () => tenant(r.m, 0x2fc4b0)),
    // Hung only after the rooms are made.
    open = () => !!game.world?.doors?.get('cr-4')?.clear,
    line = way.map(([x, z]) => r.p(x, 0, z)),
    upTo = [0];
  for (let i = 1; i < line.length; i++) upTo.push(upTo[i - 1] + line[i].distanceTo(line[i - 1]));
  const end = upTo[upTo.length - 1],
    spot = (s: number, out: V3) => {
      const i = Math.max(1, upTo.findIndex((u) => u >= Math.min(s, end)));
      return out.copy(line[i - 1]).lerp(line[i], (Math.min(s, end) - upTo[i - 1]) / (upTo[i] - upTo[i - 1]));
    },
    pos = line[0].clone(),
    ahead = new T.Vector3();
  let s = 0,
    pace = 0,
    yaw = 0,
    duck = 0,
    step = 0,
    knock = 0,
    fresh = true,
    size = 1.1;
  r.onEnter(() => void (fresh = true));
  r.every((dt) => {
    if (size <= 0) return;
    const hero = game.player.pos;
    if (fresh) {
      // Whoever comes in by another door meets it further along.
      fresh = false;
      let near = Infinity;
      if (s < end - 2) for (let u = 0; u < end - 8; u += 1.5) if (spot(u, ahead).distanceTo(hero) < near) (near = ahead.distanceTo(hero)), (s = Math.max(0, u + (u < 12 ? 0 : 5)));
    }
    const far = spot(s, pos).distanceTo(hero),
      through = s >= end && open(),
      last = line[line.length - 1],
      behind = hero.distanceTo(last) < pos.distanceTo(last),
      want = s >= end ? 0 : far < 6 || behind ? 9 : far < 9 ? 6.2 : far < 13 ? 3.2 : 0;
    pace += (want - pace) * Math.min(1, dt * 6);
    s += pace * dt;
    // In a hurry it doesn't duck. It has only time for that when it stands.
    const down = pace < 1 && far < 2.6 && !through ? 1 : 0;
    duck += (down - duck) * Math.min(1, dt * 8);
    if (through) {
      s += dt * 7.5;
      size = s > end + 3.4 ? 0 : 1.1;
      if (!size) return void shell.hide(0);
    }
    spot(s, pos);
    spot(s + 0.8, ahead).sub(pos).setY(0);
    if (s >= end - 0.8) ahead.copy(line[line.length - 1]).sub(line[line.length - 2]).setY(0);
    if (through) pos.addScaledVector(ahead.normalize(), s - end);
    // Waiting, it looks round to see what keeps them; before the door it looks at the door, and now and then round.
    const waits = pace < 0.6 && !through,
      round = waits && (s < end || (game.time * 0.4) % 1 > 0.62);
    let d = (round ? Math.atan2(hero.x - pos.x, hero.z - pos.z) : Math.atan2(ahead.x, ahead.z)) - yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    yaw += d * Math.min(1, dt * 9);
    const was = Math.floor(step / Math.PI);
    step += dt * (through ? 16 : waits ? (round ? 7 : 0) : 6 + pace * 1.7);
    const hop = Math.abs(Math.sin(step)) * (waits ? 0.1 : 0.17) * (1 - duck);
    if (Math.floor(step / Math.PI) > was) game.sound.play('step-wood', pos, { gain: 0.35, pitch: 1.7 });
    if (waits && s >= end && !round && (knock -= dt) < 0) {
      knock = 1.25;
      game.sound.play('quill.knock', pos, { gain: 0.9 });
    }
    e.set(waits ? 0 : 0.12, yaw, Math.sin(step) * (waits ? 0.05 : 0.13), 'YXZ');
    shell.put(0, mat.compose(v.copy(pos).setY(pos.y + hop), turn.setFromEuler(e), scale.set(size, size * (1 - 0.18 * duck), size * (1 - 0.3 * duck))));
    e.order = 'XYZ';
  });
}

const mat = new T.Matrix4();

/**
 * A Snips with a nest. It lets nobody near it: whoever comes within eight metres on the same floor is screamed at and dived at. All it wants is one
 * snip out of a scarf, though. It has that, or they are gone, and it goes and hangs itself up again.
 */
export function jealous(r: Room, nest: V3) {
  const { game } = r,
    minds = (c: Creature) => c.species === 'snips' && !c.dead && !!c.den && c.den.distanceTo(nest) < 0.5;
  let content = 0,
    look = 0;
  r.off(game.bus.on('hit', (e) => void (e.target === game.player && e.result === 'hurt' && !!e.hit.from && minds(e.hit.from as Creature) && (content = game.time + 40))));
  r.every((dt) => {
    if ((look -= dt) > 0) return;
    look = 0.2;
    const hero = game.player.pos,
      far = hero.distanceTo(nest),
      near = far < 8 && Math.abs(hero.y - nest.y) < 3.5;
    for (const e of game.things.all) {
      const c = e as Creature;
      if (!e.tags.has('creature') || !minds(c)) continue;
      if (game.time < content || far > 14) c.opinions.delete(game.player.id);
      else if (near) c.opinions.set(game.player.id, -0.9);
    }
  });
}

/**
 * Two hundred Snips asleep on a line: folded, all facing south. A noise wakes the ones near it, each of those wakes its neighbours, and so it runs along the
 * line and is a noise of its own, which whoever is awake in here hears as well; the second time soon after the first it wakes even the
 * Shears, if it is within eight metres of her: she sleeps deeply and has a floor under her ears. After a while they sort themselves out again. Of footsteps they
 * only mind those right under them, and not slow ones.
 */
export function sleepers(r: Room, lines: V3[]) {
  const { game } = r,
    all = many(r, lines.length, () => {
      const c = deco({ tex: 'iron', tint: 0xe4dccc }),
        c2 = deco({ tint: 0xe09a48, glow: 0.35 });
      // Two blades shut together, handles over the line: thirty-odd triangles.
      for (const s of [-1, 1]) {
        beam(r.m, [s * 0.03, -0.12, 0], [s * 0.02, -0.74, 0.04], 0.09, 0.03, c);
        beam(r.m, [s * 0.05, -0.12, 0], [s * 0.1, 0.06, 0], 0.05, 0.05, c2);
      }
    }),
    state = lines.map((p, i) => ({ at: p, up: 0, away: 0, swing: (i * 2.4) % tau, side: new T.Vector3(), tell: 0, far: 0 }));
  let restless = 0,
    hush = 0,
    upset = 0;
  const pose = (i: number) => {
    const s = state[i],
      t = game.time;
    // Out first and then up, and round and round over the head of whoever it was.
    const round = t * 2.2 + i * 1.7,
      wide = s.up * (1.4 + (i % 5) * 0.35);
    v.copy(s.at).addScaledVector(s.side, s.up);
    v.x += Math.sin(round) * wide;
    v.z += Math.cos(round) * wide;
    v.y += s.up * s.up * (0.9 + (i % 7) * 0.3 + Math.sin(t * 5 + i) * 0.4);
    const sway = Math.sin(t * 1.1 + s.swing) * 0.06 + s.up * Math.sin(t * 19 + i) * 0.7;
    turn.setFromEuler(e.set(sway, s.up * (t * 2 + i), sway * 0.4));
    all.put(i, mat.compose(v, turn, scale.setScalar(1)));
  };
  state.forEach((_, i) => pose(i));
  /** `far`: how many times over it is still passed on. */
  const wake = (at: V3, reach: number, far = 4) => {
    let some = 0,
      fresh = 0;
    const amid = new T.Vector3();
    state.forEach((s) => {
      if (s.at.distanceTo(at) > reach) return;
      some++;
      if (s.away <= 0) {
        fresh++;
        amid.add(s.at);
        s.tell = 0.1 + r.rand() * 0.12;
        s.far = far - 1;
        s.side.set(r.rand() - 0.5, 0, r.rand() - 0.5).multiplyScalar(2);
      }
      s.away = Math.max(s.away, 5 + r.rand() * 5);
    });
    if (fresh) game.sound.play('snips.alert', at, { gain: Math.min(1, 0.15 + fresh / 14) });
    if (fresh > 2 && hush <= 0) {
      hush = 2.5;
      game.bus.emit('noise', { at: amid.divideScalar(fresh), radius: upset > 0 ? 60 : 9, source: null, kind: 'flutter' });
      upset = 25;
    }
    return some;
  };
  // They are used to one another.
  const off = game.bus.on('noise', (e) => void (e.kind !== 'flutter' && e.source?.kind !== 'snips' && r.box.containsPoint(e.at) && wake(e.at, Math.min(9, (e.radius ?? 5) * (e.kind === 'step' ? 0.3 : 0.7)))));
  r.off(off);
  let k = 0;
  r.every((dt) => {
    let moving = 0;
    hush -= dt;
    upset -= dt;
    state.forEach((s, i) => {
      s.away -= dt;
      if (s.tell > 0 && (s.tell -= dt) <= 0 && s.far > 0) wake(s.at, 1.7, s.far);
      const want = s.away > 0 ? 1 : 0;
      if (s.up === 0 && !want) return;
      s.up += (want - s.up) * Math.min(1, dt * (want ? 3 : 1.4));
      if (!want && s.up < 0.01) s.up = 0;
      moving++;
      pose(i);
    });
    // The rest breathe, a few at a time.
    for (let j = 0; j < 14; j++) pose((k = (k + 1) % state.length));
    restless = moving;
  });
  return {
    wake,
    get restless() {
      return restless;
    },
  };
}
const e = new T.Euler();

/** Feathers in rising air, round and up and in again at the bottom. */
export function feathers(r: Room, x: number, z: number, wide: number, high: number, count = 26) {
  const all = many(r, count, () => {
      const shaft = deco({ tint: 0xc79458, double: true });
      r.m.tri([-0.013, 0.01, -0.37], [0.013, 0.01, -0.37], [0, 0.01, 0.24], shaft);
      for (const s of [-1, 1]) {
        const silk = deco({ tint: s < 0 ? 0xf4ead4 : 0xe4c591, double: true });
        r.m.tri([0, 0, -0.24], [s * 0.098, 0.025, -0.09], [0, 0, 0.02], silk);
        r.m.quad([0, 0, 0.02], [s * 0.09, 0.024, -0.045], [s * 0.072, 0.02, 0.15], [0.032, 0.05, 0.32], silk);
      }
    }),
    fs = Array.from({ length: count }, () => ({ y: r.rand() * high, a: r.rand() * tau, d: 0.3 + r.rand() * 0.7, v: 2.5 + r.rand() * 2.5 }));
  r.every((dt) => {
    fs.forEach((f, i) => {
      f.y = (f.y + f.v * dt) % high;
      f.a += (dt * 1.4) / f.d;
      // A few feathers curl out of the draught at the high shelf. They
      // hesitate beside the Kite Tail, then lift away from it again.
      if (i < 3) {
        const a = r.game.time * 0.94 + i * tau / 3, near = (1 - Math.cos(a)) / 2;
        v.copy(r.p(x + 1.3 * Math.sin(a), 81.06 + 0.86 * Math.sin(a) * (1 - near), z - 3.9 - 4.1 * near));
      } else v.copy(r.p(x + Math.sin(f.a) * f.d * wide, f.y, z + Math.cos(f.a) * f.d * wide));
      turn.setFromEuler(e.set(Math.sin(f.y * 0.7) * 0.8, f.a + 1.5, Math.sin(f.y * 1.3 + i) * 0.7));
      all.put(i, mat.compose(v, turn, scale.setScalar(1.3)));
    });
  });
}
/** Somebody to ask, until the one who should be here has been made: a plain thing with a label and a use. */
export function handle(r: Room, name: string, at: V3, label: string, use: () => void, ready: () => boolean = () => true) {
  const e = r.add({
    ...thing(name, new T.Object3D(), ['interact'], at.clone()),
    radius: 0.6,
    height: 1.6,
    interact: { label, radius: 2.4, ready, use },
    update() {},
  });
  return e;
}
