/** Things the Creel has a great many of: crabs in a queue, Snips asleep on a line, feathers going up. */
import * as T from 'three';
import { thing } from '../../../game/registry';
import type { V3 } from '../../../game/types';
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
const mat = new T.Matrix4();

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
      for (const s of [-1, 1]) r.m.tri([0, 0, -0.3], [0, 0, 0.3], [s * 0.09, 0.02, -0.02], deco({ tint: 0xf4ead4, double: true }));
    }),
    fs = Array.from({ length: count }, () => ({ y: r.rand() * high, a: r.rand() * tau, d: 0.3 + r.rand() * 0.7, v: 2.5 + r.rand() * 2.5 }));
  r.every((dt) => {
    fs.forEach((f, i) => {
      f.y = (f.y + f.v * dt) % high;
      f.a += (dt * 1.4) / f.d;
      v.copy(r.p(x + Math.sin(f.a) * f.d * wide, f.y, z + Math.cos(f.a) * f.d * wide));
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
