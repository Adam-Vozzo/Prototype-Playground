/** What moves in the Thrums besides animals: a boot with somebody in it, boards that give, cups that tip, cords let go by the Snarl. */
import * as T from 'three';
import type { Creature } from '../../../fauna/creature';
import type { TangleRig } from '../../../fauna/rigs/tangle';
import type { Entity, V3 } from '../../../game/types';
import { shaft } from '../../../look/glow';
import { falling } from '../../../look/weather';
import { SUN, SUN_LATER } from '../../../look/sun';
import type { Mark, P3, Ride, Room } from '../../types';
import { c, k, type Coat } from './bits';
import { flame } from './candle';
import { loft } from './comb';
import { SIGNAL } from './knot';
import { lug } from './edging';
import { knotted, under } from './pot';

/** A mark in the room's own numbers. */
export function local(r: Room, m: Mark | V3): P3 {
  const o = r.p(0, 0, 0),
    a = 'at' in m ? m.at : m;
  return [a.x - o.x, a.y - o.y, a.z - o.z];
}
const near = (r: Room, at: V3) => r.game.player.pos.distanceTo(at);
const ease = (u: number) => u * u * (3 - 2 * u);
const loose = (coat: Coat): Coat => ({ ...coat, solid: false });

/**
 * The hero's other boot, out for a walk. It goes by while they lie there, takes fright when they get up, and keeps just
 * ahead of them along `way`, waiting when they lag: whoever wants their boot back has found the way out.
 */
export async function boot(r: Room, way: Mark[]) {
  const at = way[way.length - 1];
  const hide = loose({ tex: 'plain', tint: 0x7a4a30, cell: 99 }),
    sole = loose({ tex: 'plain', tint: 0x3f342b, cell: 99 }),
    part = r.m.part(() => {
      r.m.lathe(0, 0.16, -0.04, [[0, 0.12], [0.1, 0.125], [0.24, 0.115], [0.3, 0.14], [0.33, 0.12]], 9, hide);
      r.m.box(0, 0.05, 0.1, 0.2, 0.13, 0.32, hide);
      r.m.box(0, 0, 0.06, 0.23, 0.05, 0.42, sole);
      r.m.box(0, 0.34, 0.09, 0.15, 0.05, 0.03, loose({ tex: 'plain', tint: 0xd8b25a, cell: 99 }));
    }),
    off = r.get('boot');
  r.m.place(part, ...local(r, at), at.yaw);
  const { node } = part;
  r.read('th-boot', at.at, { title: 'Your Other Boot', sort: 'BELONGINGS', tone: 'alive', text: 'Left foot. Somebody has been trying it on, and has been sick in it, but only a little.' }, 0.4);
  if (off) return void (node.rotation.z = 1.4);
  const nib = await r.spawn('nib', way[0].at, { den: at.at }),
    { player: p, sound } = r.game,
    legs = way.slice(1).map((q, i) => q.at.distanceTo(way[i].at)),
    whole = legs.reduce((a, b) => a + b, 0),
    dir = new T.Vector3(),
    on = new T.Vector3();
  /** How far along the way it is; how fast; how long they've lain there; whether they have got up; what is left of a fright; when the sole comes down. */
  let gone = 0.8,
    pace = 0,
    lain = 0,
    up = false,
    fright = 0.45,
    clop = 0,
    fall = 0;
  /** How far along the way the hero is. */
  const reached = () => {
    let best = 1e9,
      far = 0,
      before = 0;
    legs.forEach((l, i) => {
      dir.subVectors(way[i + 1].at, way[i].at);
      const t = Math.min(1, Math.max(0, dir.dot(on.subVectors(p.pos, way[i].at)) / (l * l))),
        d = on.copy(way[i].at).addScaledVector(dir, t).distanceTo(p.pos);
      if (d < best) (best = d), (far = before + t * l);
      before += l;
    });
    return far;
  };
  const walk = (dt: number) => {
    const lying = p.lain != null && p.lain < 0;
    let want = 0;
    // Past their feet while they look at the ceiling, and across what they see next (`wake` in story/scenes/moth.ts).
    if (lying) want = !r.game.ui.busy && (lain += dt) > 2.7 && gone < 4 ? 1.05 : 0;
    else if (!(up ||= p.lain != null || Math.hypot(p.vel.x, p.vel.z) > 1)) want = 0;
    else if (fright > 0) {
      if (fright === 0.45) sound.play('nib-squeak', nib.pos, { pitch: 1.15 });
      fright -= dt;
    } else {
      const ahead = gone - reached();
      if (ahead < 3.6) want = 3.2 + (3.6 - ahead) * 2.4;
      // Nobody after it any more: back for a look.
      else if (ahead > 6) want = -1.5;
    }
    pace += (want - pace) * Math.min(1, dt * 9);
    gone = Math.max(0.8, gone + pace * dt);
    let left = gone,
      i = 0;
    while (i < legs.length - 1 && left > legs[i]) left -= legs[i++];
    nib.pos.lerpVectors(way[i].at, way[i + 1].at, Math.min(1, left / legs[i]));
    const under = r.game.solids.ray(dir.copy(nib.pos).setY(nib.pos.y + 1.2), new T.Vector3(0, -1, 0), 3);
    if (under) nib.pos.y = under.point.y;
    nib.vel.set(0, 0, 0);
    // Along the way when it goes, round to see who is coming when it doesn't.
    if (pace > 0.3) dir.subVectors(way[i + 1].at, way[i].at);
    else if (pace < -0.3) dir.subVectors(way[i].at, way[i + 1].at);
    else dir.subVectors(p.pos, nib.pos);
    const turn = Math.atan2(dir.x, dir.z) - nib.yaw;
    nib.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
    // One boot between four feet: it comes down once a step, harder the faster.
    const was = Math.floor(clop);
    const go = Math.abs(pace);
    clop += dt * (go > 0.3 ? 2.2 + go * 0.45 : 0);
    if (Math.floor(clop) > was) sound.play('step-cloth', nib.pos, { gain: 0.5 + go * 0.06, pitch: 0.8 });
    node.position.copy(nib.pos).y += 0.02 + Math.abs(Math.sin(clop * Math.PI)) * Math.min(0.34, 0.06 + go * 0.05);
    node.rotation.set(Math.sin(clop * Math.PI * 2) * 0.16 * Math.min(1, go), nib.yaw, 0);
  };
  const from = new T.Vector3(),
    to = new T.Vector3();
  r.every((dt) => {
    if (fall >= 1) return;
    if (!fall) {
      if (!nib.gone && !(nib as { dead?: boolean }).dead && !nib.carriedBy && gone < whole) return walk(dt);
      fall = 0.001;
      r.set('boot');
      from.copy(node.position);
      to.copy(from).add(new T.Vector3(Math.sin(nib.yaw + 1.4) * 0.8, 0, Math.cos(nib.yaw + 1.4) * 0.8));
      const floor = r.game.solids.ray(to.clone().setY(to.y + 1), new T.Vector3(0, -1, 0), 4);
      if (floor) to.y = floor.point.y + 0.1;
      r.game.sound.play('nib-squeak', from);
      r.game.fx.burst('lint', from, { count: 8 });
    }
    fall = Math.min(1, fall + dt / 0.5);
    node.position.lerpVectors(from, to, fall).y += Math.sin(fall * Math.PI) * 0.6;
    node.rotation.z = fall * 1.4;
    if (fall >= 1) r.game.sound.play('step-cloth', to);
  });
}

/** Loose boards over the hole that goes down to somebody else's gallery. They creak underfoot and give when jumped on. */
export function boards(r: Room, at: Mark, w: number, d: number) {
  if (r.get('boards')) return;
  const { game: g } = r,
    n = 5,
    p = local(r, at),
    part = r.m.part(() => {
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + ((i + 0.5) * w) / n;
        r.m.box(x + (i % 2) * 0.03, 0.02 + (i % 3) * 0.02, (i % 2 ? 0.12 : -0.1), w / n - 0.06, 0.12, d - (i === 2 ? 0.5 : 0), { tex: 'wetwood', tint: i === 2 ? 0x9a9274 : 0x7b7a62, solid: 'wood', cell: 2 });
      }
    }, true);
  r.m.place(part, ...p);
  const on = (q: V3) => Math.abs(q.x - at.at.x) < w / 2 + 0.1 && Math.abs(q.z - at.at.z) < d / 2 + 0.1 && Math.abs(q.y - at.at.y) < 0.6;
  let said = 0,
    broke = false;
  r.every((dt) => {
    said -= dt;
    if (broke || said > 0 || !on(g.player.pos) || !g.player.grounded) return;
    said = 1.4;
    g.sound.play('creak', at.at, { gain: 0.6 });
    g.fx.burst('dust', at.at, { count: 5 });
    part.node.position.y = r.p(...p).y - 0.04;
  });
  r.off(
    g.bus.on('land', ({ at: q, speed }) => {
      if (broke || speed < 7 || !on(q)) return;
      broke = true;
      r.set('boards');
      if (part.mover) g.solids.removeMover(part.mover);
      part.node.removeFromParent();
      g.sound.play('get.head', at.at, { pitch: 0.6 });
      g.sound.play('land-hard', at.at);
      g.fx.burst('dust', at.at, { count: 30, speed: 5 });
      g.shake(0.4);
    }),
  );
}

/** Hung things that never quite stop. `each`: seconds there and back; `far`: how far, radians. */
export function swing(r: Room, at: P3, yaw: number, build: () => void, o: { each?: number; far?: number } = {}) {
  const part = r.m.part(build);
  r.m.place(part, ...at, yaw);
  r.every(() => void (part.node.rotation.z = Math.sin((r.game.time * Math.PI * 2) / (o.each ?? 4.2)) * (o.far ?? 0.16)));
  return part;
}

/** The flame of the candle on the stair: it stands, breathes, and now and then ducks for what comes up the well. */
export function burning(r: Room, at: T.Vector3) {
  const part = r.m.part(() => flame(r.m)),
    { node } = part;
  r.m.place(part, ...at.clone().sub(r.p(0, 0, 0)).toArray());
  r.every(() => {
    const t = r.game.time,
      duck = Math.max(0, Math.sin(t * 0.41) * Math.sin(t * 0.67 + 1) - 0.72) * 2.4;
    node.scale.set(1 + 0.03 * Math.sin(t * 7.1) + duck * 0.2, 1 + 0.045 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 11.7) - duck * 0.4, 1 + 0.03 * Math.sin(t * 7.1));
    node.rotation.set(0.05 * Math.sin(t * 1.3), 0, 0.06 * Math.sin(t * 1.9 + 1) + duck * 0.5 * Math.sin(t * 9));
  });
}

/**
 * What the small Tangle on the comb's back is tied to: a hank of wool out of the parting, pulled down across the way. It is let go of, and springs
 * up out of the way for good, as soon as that one has been struck, or has had hold of the hero and let go; or when somebody has stood there long
 * enough, or comes from behind it. `at`: where it stands on the comb. Nobody is kept: somebody is met.
 */
export const HANK = 'thrums.hank';
export function hank(r: Room, at: P3, by: Entity | null) {
  const { game } = r,
    { flags } = game.save,
    UP = 5.4,
    WOOL = 0xf1ffff,
    wool = loose({ tex: 'roving', tint: WOOL, cell: 99, glow: 1 }),
    cord = loose({ tex: 'twist', tint: 0xb0503c, cell: 99, glow: 0.3 }),
    part = r.m.part(() => {
      const strand = new T.Color(),
        deep = new T.Color(0xa0b6cc),
        n = 32;
      loft(r.m, [[-1.15, 2.1, 0.5], [-0.7, 2.75, 0.82], [0, 2.9, 0.95], [1.1, 2.7, 0.9], [2.2, 2.45, 0.8], [3, 1.35, 0.66], [3.5, 0.62, 0.55], [4, 0.9, 0.66], [5.2, 0.8, 0.62], [11.5, 0.5, 0.45]], wool, {
        p: 2.4, n, soft: true, cap: false, along: true, wob: 0.03,
        look: (t, i) => strand.set(WOOL).lerp(deep, Math.max(0, Math.sin((i / n) * Math.PI * 14 + t * 9)) * Math.min(0.94, t * 2.2)).getHex(),
      });
      for (const y of [3.4, 3.62]) c.tube(r.m, Array.from({ length: 13 }, (_, i): P3 => [Math.sin((i * Math.PI) / 6) * 0.36, y + Math.sin(i) * 0.03, Math.cos((i * Math.PI) / 6) * 0.33]), 0.06, cord, { n: 5 });
      r.m.clip(0, 0, 0, 2.6, 4.6, 0.7, 'cloth');
    }, true),
    foot = r.p(...at);
  r.m.place(part, ...at);
  let t = flags[HANK] || !by ? 1 : -1,
    had = false,
    stood = 0;
  const { node, mover } = part,
    end = (by as Creature | null)?.rig as TangleRig | undefined,
    draught = new T.Vector3(),
    set = () => {
      const k = Math.max(0, t);
      node.position.y = foot.y + UP * (1 - (1 - k) ** 3 * Math.cos(k * 7));
      if (mover) mover.solid = t < 0;
    };
  set();
  r.every((dt) => {
    // Up there it hangs in the draught.
    node.rotation.z = Math.sin(game.time * 0.9) * 0.03 * Math.max(0, t);
    if (t >= 1) return;
    if (t >= 0) return void ((t = Math.min(1, t + dt / 1.5)), set());
    const { player } = game,
      p = player.pos,
      close = Math.abs(p.x - foot.x) < 2.6 && Math.abs(p.z - foot.z) < 2.6 && Math.abs(p.y - foot.y) < 2.5;
    // The same draught brushes the loose end out across the white. In the lee of anyone on the fleece it falls still.
    if (!close && by && !by.gone && end && (by as Creature).act === 'idle') {
      end.brush(end.points.at(-2)!, draught.set(19 * Math.sin(2.1 * game.time) * dt, 0, 0));
    }
    had ||= player.seizedBy === by;
    stood += close ? dt : 0;
    if (by && !by.gone && (by.hp ?? 0) >= (by.hpMax ?? 0) && !(had && !player.seizedBy) && !(close && p.z > foot.z + 0.3) && stood < 9) return;
    t = 0;
    flags[HANK] = 1;
    game.sound.play('tangle.letgo', foot);
    game.sound.play('cloth', foot);
    game.fx.burst('lint', foot.clone().setY(foot.y + 1.2), { count: 16 });
  });
}

/** Cords that stay tied at both ends while what they hold moves: all of them one mesh. Ends in the room's own numbers; `pull` lays them out again. */
function rigging(r: Room, cords: { a: T.Vector3; b: T.Vector3; thick: number; tint: number }[]) {
  const APART = 10,
    long = cords.map(({ a, b }) => a.distanceTo(b)),
    // Laid out side by side first: from there on each corner knows its cord, how far along it is, and its place round it.
    part = r.m.part(() => cords.forEach((q, i) => k.cord(r.m, [i * APART, 0, 0], [i * APART, long[i], 0], { r: q.thick, tint: q.tint }))),
    all = part.node.children.map((o) => {
      const { geometry } = o as T.Mesh,
        at = geometry.getAttribute('position') as T.BufferAttribute,
        turn = geometry.getAttribute('normal') as T.BufferAttribute | undefined;
      o.frustumCulled = false;
      at.setUsage(T.DynamicDrawUsage);
      return { at, was: Float32Array.from(at.array), turn, faced: turn && Array.from({ length: turn.count }, (_, i) => new T.Vector3().fromBufferAttribute(turn, i)) };
    }),
    up = new T.Vector3(0, 1, 0),
    way = new T.Vector3(),
    v = new T.Vector3(),
    q = cords.map(() => new T.Quaternion());
  r.m.place(part, 0, 0, 0);
  return () => {
    cords.forEach(({ a, b }, i) => q[i].setFromUnitVectors(up, way.subVectors(b, a).normalize()));
    for (const { at, was, turn, faced } of all) {
      for (let i = 0; i < at.count; i++) {
        const n = Math.round(was[i * 3] / APART),
          { a, b } = cords[n];
        v.set(was[i * 3] - n * APART, (was[i * 3 + 1] / long[n]) * a.distanceTo(b), was[i * 3 + 2]).applyQuaternion(q[n]).add(a);
        at.setXYZ(i, v.x, v.y, v.z);
        if (turn) turn.setXYZ(i, ...v.copy(faced![i]).applyQuaternion(q[n]).toArray());
      }
      at.needsUpdate = true;
      if (turn) turn.needsUpdate = true;
    }
  };
}
/** The garden's cups: stood on for as long as it takes to say please, each tips and pours into the next one down. The last holds steady. */
export async function cups(r: Room, list: [number, number, number, number][]) {
  const { game: g } = r,
    one = ([x, y, z, w]: (typeof list)[number], i: number) => {
      const part = r.m.part(() => {
        k.teacup(r.m, 0, 0, 0, w, { yaw: i * 0.9, fill: i === 10 ? 'none' : 'earth', plant: i === 2 || i === 4 ? 0 : 4 });
        const top = w * 0.6;
        // An eye in its foot, for the cord of the one that hangs from it.
        if (list.some((_, j) => under(j) === i)) c.tube(r.m, c.ring(0, -0.1, 0, 0.15, { up: true, n: 10 }), 0.045, { tex: 'plain', tint: 0xffc860, solid: false, cell: 99, glow: 0.4 }, { n: 5, caps: false });
        // One bean, going up the string it was given.
        if (i === 2) {
          const stem: Coat = { tex: 'plain', tint: 0x7a9c50, solid: false },
            leaf = (tint: number): Coat => ({ tex: 'plain', tint, solid: false, double: true, glow: 0.12 }),
            at = (t: number): P3 => [Math.sin(t * 1.1) * (0.5 - t * 0.03), top + t * 0.26, Math.cos(t * 1.1) * (0.5 - t * 0.03)];
          c.tube(r.m, Array.from({ length: 40 }, (_, j) => at(j / 3)), (t) => 0.06 * (1 - t * 0.7), stem, { n: 6 });
          // Hearts on short stalks, folded along the middle, and each hangs a little.
          for (let j = 0; j < 9; j++) {
            const [x, y, z] = at(1.4 + j * 1.35),
              a = j * 2.3 + 0.4,
              q = 0.62 - j * 0.045,
              on = (u: number, side: number, h: number): P3 => [x + Math.sin(a) * u + Math.cos(a) * side, y + h, z + Math.cos(a) * u - Math.sin(a) * side],
              rib = [on(0.16, 0, 0.1), on(0.16 + q * 0.45, 0, 0.1), on(0.16 + q * 1.15, 0, -q * 0.3)];
            r.m.bar([x, y, z], rib[0], 0.022, stem, 4);
            for (const e of [-1, 1]) {
              const hue = leaf(e < 0 ? 0x9cc468 : 0x7fae52),
                ear = on(0.05 + q * 0.06, e * q * 0.3, 0.17),
                wide = on(0.16 + q * 0.36, e * q * 0.52, 0.19);
              r.m.quad(rib[0], ear, wide, rib[1], hue);
              r.m.quad(rib[1], wide, on(0.16 + q * 0.8, e * q * 0.3, 0.02), rib[2], hue);
            }
          }
        }
        // Somebody has clipped the moss in the fifth into a smaller cup. With a handle.
        if (i === 4) {
          const moss: Coat = { tex: 'thrum', tint: 0x86a85c, solid: false, cell: 2 };
          c.turned(r.m, 0, top, 0, [[0, 0.4], [0.2, 0.62], [0.6, 0.84], [1.05, 0.95]], 10, moss, { caps: 'top' });
          c.tube(r.m, [[0.8, top + 0.85, 0], [1.4, top + 0.8, 0], [1.4, top + 0.35, 0], [0.66, top + 0.25, 0]], 0.13, moss, { n: 5 });
        }
      }, true);
      r.m.place(part, x, y, z);
      return { part, w, at: r.p(x, y, z), tip: 0, held: 0, to: i ? list[i - 1] : null, poured: false };
    },
    all: ReturnType<typeof one>[] = [],
    axis = new T.Vector3(),
    lift = new T.Vector3();
  // One at a time, with a breath between: all eleven at once held up the door one was going through.
  for (const [i, at] of list.entries()) {
    all.push(one(at, i));
    await r.breath();
  }
  // What each cord holds, and by which cup's turning that end goes along: three to every rim, one to the foot of the cup above.
  const ends: { b: T.Vector3; by: number; at: T.Vector3 }[] = [],
    knot = (i: number) => new T.Vector3(list[i][0], list[i][1] + knotted(i), list[i][2]),
    foot = (i: number) => new T.Vector3(...(list[i].slice(0, 3) as P3)),
    cords = list.flatMap(([, , , w], i) => {
      const held = [0, 1, 2].map((j) => {
          const a = (j / 3) * Math.PI * 2 + 0.5 + i * 0.9;
          return { by: i, at: new T.Vector3(Math.sin(a) * w * 0.49, w * 0.72, Math.cos(a) * w * 0.49), thick: Math.max(0.025, w * 0.012), tint: k.hue.old };
        }),
        over = under(i);
      if (over >= 0) held.push({ by: over, at: new T.Vector3(0, -0.24, 0), thick: 0.07, tint: 0xfff0c8 });
      return held.map(({ by, at, thick, tint }, j) => {
        const b = at.clone().add(foot(by));
        ends.push({ b, by, at });
        // Each leg ends in its own socket. The upper cord alone uses the centre.
        const a = knot(i);
        if (by === i) {
          const [dx, dz] = lug(i, j);
          a.x += dx;
          a.z += dz;
        }
        return { a, b, thick, tint };
      });
    });
  await r.breath();
  const pull = rigging(r, cords);
  r.every((dt) => {
    const { player } = g;
    all.forEach((q, i) => {
      const up = player.pos.y - q.at.y,
        on = player.grounded && Math.hypot(player.pos.x - q.at.x, player.pos.z - q.at.z) < q.w * 0.62 && up > 0 && up < q.w;
      q.held = on ? q.held + dt : 0;
      const want = i === 10 || q.held < 1.3 ? 0 : 0.62;
      if (want && !q.poured) {
        q.poured = true;
        g.sound.play('moment.tea', q.at, { gain: 0.8 });
        g.fx.burst('splash', q.at.clone().setY(q.at.y + q.w * 0.6), { count: 24, color: 0x9a7348 });
      }
      if (!want && q.tip < 0.02) q.poured = false;
      q.tip += (want - q.tip) * Math.min(1, dt * (want ? 2.2 : 1.4));
      if (!q.to) return;
      const dx = q.to[0] - list[i][0],
        dz = q.to[2] - list[i][2],
        far = Math.hypot(dx, dz);
      q.part.node.quaternion.setFromAxisAngle(axis.set(dz / far, 0, -dx / far), q.tip + Math.sin(g.time * 0.8 + i) * 0.012);
      // It hangs by its rim, so that is what it turns about.
      const h = q.w * 0.72;
      q.part.node.position.copy(q.at).add(lift.set(0, -h, 0).applyQuaternion(q.part.node.quaternion)).setY(q.at.y + h + lift.y);
    });
    for (const { b, by, at } of ends) {
      const h = all[by].w * 0.72;
      b.copy(at).setY(at.y - h).applyQuaternion(all[by].part.node.quaternion).add(lift.set(list[by][0], list[by][1] + h, list[by][2]));
    }
    pull();
  });
}

/** What the Snarl was holding up, let down: two knotted cords to the high door. `now`: as it happens; otherwise a piece at a time, while the room is made. */
export async function loosen(r: Room, now: boolean) {
  const lines = r.marks('loose').map((m, i) => ({ at: local(r, m), long: i ? 16 : 10, wait: 0.6 + i * 0.7 }));
  // Take the lesson looking just past the first cord, so the figure runs under it.
  if (now) {
    const face = r.mark('loose').at.clone();
    face.x += 1.6;
    r.every(() => {
      const lesson = r.game.player.learning;
      if (lesson?.id === 'running') lesson.face = face;
    });
  }
  for (const { at, long, wait } of lines) {
    const n = 8,
      bits: T.Object3D[] = [];
    for (let i = 0; i < n; i++) {
      if (!now && i % 3 === 0) await r.breath();
      const h = long / n,
        part = r.m.part(() => {
          c.tube(r.m, [[0, 0, 0], [0.03, -h * 0.5, 0.02], [0, -h, 0]], 0.13, loose({ tex: 'twist', tint: SIGNAL, cell: 4, glow: 0.68 }), { n: 6 });
          k.knot(r.m, 0, -h, 0, 0.24, SIGNAL);
        });
      r.m.place(part, at[0], at[1] - i * h, at[2]);
      bits.push(part.node);
    }
    const top = r.p(...at),
      down = () => r.m.hold([at[0], at[1] - long, at[2]], [at[0], at[1], at[2]], 'pole');
    if (!now) {
      down();
      continue;
    }
    let t = -wait;
    r.every((dt) => {
      if (t >= 1) return;
      const was = t;
      t = Math.min(1, t + dt / 0.55);
      bits.forEach((b, i) => {
        b.visible = t > 0;
        b.position.y = top.y - (i * long * ease(Math.max(0, t))) / n;
      });
      if (was <= 0 && t > 0) r.game.sound.play('tangle.letgo', top);
      if (t >= 1) {
        r.game.sound.play('step-cloth', top);
        down();
      }
    });
  }
}

/**
 * What the Snarl held on to is a stitch now, and lies on the floor: the end that stands up out of the heap is only rope, and goes the colour of it.
 * Gold means that there is something to be had. Everything of the Snarl's that hangs from its heart and nothing else is that end.
 */
export function tarnish(r: Room) {
  const ends: { colour: T.BufferAttribute; was: Float32Array }[] = [];
  r.game.scene.traverse((o) => {
    const mesh = o as T.SkinnedMesh;
    if (!mesh.isSkinnedMesh || !mesh.skeleton.bones.some((b) => b.name === 'G0')) return;
    const { skinIndex, color } = mesh.geometry.attributes as Record<string, T.BufferAttribute>;
    for (let i = 0; i < skinIndex.count; i++) if (!/^(G\d|Heart|Core)$/.test(mesh.skeleton.bones[skinIndex.getX(i)].name)) return;
    ends.push({ colour: color, was: Float32Array.from({ length: color.count * 3 }, (_, i) => color.getComponent((i / 3) | 0, i % 3)) });
  });
  const gold = new T.Color(0xffb629),
    hemp = new T.Color(0x8c8272),
    dull = [hemp.r / gold.r, hemp.g / gold.g, hemp.b / gold.b];
  let t = 0;
  r.every((dt) => {
    if (t >= 1) return;
    t = Math.min(1, t + dt / 2.4);
    for (const { colour, was } of ends) {
      for (let i = 0; i < colour.count; i++) for (let k = 0; k < 3; k++) colour.setComponent(i, k, was[i * 3 + k] * (1 + (dull[k] - 1) * ease(t)));
      colour.needsUpdate = true;
    }
  });
}

/** Thud, from a long way under. It is not the Beat, and it keeps better time. */
export function thud(r: Room, each: number, at: P3) {
  let left = each * 0.4;
  r.every((dt) => {
    if ((left -= dt) > 0) return;
    left = each;
    r.game.sound.play('beat', r.p(...at), { gain: 0.5, pitch: 0.4 });
    r.game.shake(0.08);
    r.game.fx.burst('dust', r.p(at[0], at[1] + 20, at[2]), { count: 10 });
  });
}
/** What is heard from places further on, one at a time and never on the beat. `far`: metres at which nobody hears it any more. */
export function calls(r: Room, list: { at: P3; names: string[]; gain?: number; far?: number; pitch?: number }[]) {
  const next = list.map((_, i) => 2 + i * 2.3);
  r.every((dt) => {
    list.forEach((q, i) => {
      if ((next[i] -= dt) > 0) return;
      next[i] = 6 + Math.random() * 9;
      const at = r.p(...q.at),
        far = near(r, at) / (q.far ?? 34);
      if (far < 1) r.game.sound.play(q.names[Math.floor(Math.random() * q.names.length)], at, { gain: (q.gain ?? 0.6) * (1 - far * 0.7), pitch: q.pitch });
    });
  });
}
/** Bars of light through what `torn` has torn open, from the marks it left, as long as the room lets them be. */
export function sunlit(r: Room) {
  if (!r.has('sun')) return;
  const [x, y, z] = r.flag('#row') ? SUN_LATER : SUN,
    down = new T.Vector3(-x, -y, -z).normalize(),
    { min, max } = r.box;
  for (const { at, yaw: wide } of r.marks('sun')) {
    const reach = [0, 1, 2].map((i) => {
        const v = down.getComponent(i),
          p = at.getComponent(i);
        return Math.abs(v) < 1e-3 ? 99 : ((v > 0 ? max.getComponent(i) : min.getComponent(i)) - p) / v;
      }),
      // The wall it comes in by is no end to it.
      long = Math.min(...reach.filter((t) => t > 1), 60),
      bar = shaft(at, down, long, wide, 0xffd59a, 0.16, 1.15);
    r.game.scene.add(bar);
    r.off(() => {
      bar.removeFromParent();
      bar.geometry.dispose();
      (bar.material as T.Material).dispose();
    });
  }
}

/** On the last of the way up, once: the picture comes round to `to` with whoever is climbing, so that the top is reached looking at it. A hand on the camera has the say; with `shy`, a hand on the mouse is enough. */
export function outlook(r: Room, from: P3, to: P3, near: number, shy = false) {
  const { game: g } = r,
    [a, b] = [r.p(...from), r.p(...to)];
  if (r.is('outlook')) return;
  let own = 0;
  r.every((dt) => {
    if (r.is('outlook') || (shy && g.input.device === 'keys' && g.input.locked) || g.player.pos.distanceTo(a) > near || g.player.pos.y < a.y - 3.2) return;
    own = g.input.look.x || g.input.look.y ? 0.7 : own - dt;
    const p = g.player.pos,
      d = Math.atan2(b.x - p.x, b.z - p.z) - g.rigging.yaw,
      left = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(left) < 0.06) return void r.set('outlook');
    if (own <= 0) g.rigging.yaw += Math.sign(left) * Math.min(Math.abs(left) * 2.6, 1.7) * dt;
  });
}

/** Who comes in by `door` from outside, into a pen with its way out overhead, has the picture tipped up to it, once each time. Not while they look round for themselves; and the first they do of that ends it. */
export function glance(r: Room, door: string, tilt = -1) {
  const { game: g } = r,
    { at, yaw } = r.doors[door],
    d = r.p(...at),
    [nx, nz] = [Math.sin(yaw), Math.cos(yaw)];
  let came = false,
    began = false,
    still = 0;
  r.every((dt) => {
    const { pos } = g.player,
      deep = (pos.x - d.x) * nx + (pos.z - d.z) * nz,
      off = Math.abs((pos.x - d.x) * nz - (pos.z - d.z) * nx);
    still = g.input.look.x || g.input.look.y ? 0 : still + dt;
    if (off > 2.4 || deep < -4 || deep > 5 || Math.abs(pos.y - d.y) > 1.4) return void (came = began = false);
    if (deep < 0) return void ([came, began] = [true, false]);
    if (began && !still) came = began = false;
    if (!came || deep < 0.7 || still < 0.35) return;
    began = true;
    g.rigging.pitch += (tilt - g.rigging.pitch) * (1 - Math.exp(-dt * 3.4));
    if (g.rigging.pitch < tilt + 0.02) came = began = false;
  });
}

/** While `ride` takes the hero along, the picture comes round to where it is going. Once they turn it themselves it is theirs, until the next time. */
export function ahead(r: Room, ride: Ride, off: (P3 | null)[] = []) {
  const { game: g } = r,
    // Where one goes from each stop, if that isn't straight on: they look there before it stands.
    away = off.map((p) => p && r.p(...p));
  let theirs = false;
  r.every((dt) => {
    if (!ride.moving || !ride.aboard(g.player.pos)) return void (theirs = false);
    if (g.input.look.x || g.input.look.y) theirs = true;
    if (theirs) return;
    const [a, b] = [ride.spots[ride.stop], ride.spots[ride.goal]],
      go = away[ride.goal],
      on = go && ride.node.position.distanceTo(b) < 17 ? go : null,
      // A little off the line, so that what it hangs from isn't in the way.
      d = (on ? Math.atan2(on.x - b.x, on.z - b.z) : Math.atan2(b.x - a.x, b.z - a.z) + 0.17) - g.rigging.yaw,
      left = Math.atan2(Math.sin(d), Math.cos(d));
    g.rigging.yaw += Math.sign(left) * Math.min(Math.abs(left) * 1.6, 1.1) * dt;
    // Level: what there is to see is up there. But where one gets off one sees the floor, and where it ends.
    g.rigging.pitch += ((on ? 0.3 : 0.02) - g.rigging.pitch) * (1 - Math.exp(-dt));
  });
}

/** The day that is painted on to a room from far outside it is for its walls. Whoever walks about in there has a lamp of their own, or they would shine. */
export function daylit(r: Room, at: P3, color: number, reach: number, power: number) {
  for (const l of r.game.light.lamps) if (l.radius > 100 && r.box.distanceToPoint(l.at) < 90) l.on = 0;
  r.game.light.lamp(r.p(...at), color, reach, power);
}

/** The Heap's air: day standing in the dust from the mouth of the bag down to the hollow, and lying in from the cut. */
export function dusty(r: Room) {
  // The lamp that throws the pool stands far over the roof and is only there to be painted with.
  // Nor is the cold one for anybody but the cloth: hats and scarves keep their own colours, in a light with none.
  for (const l of r.game.light.lamps) if (l.radius > 100 || (l.color.b > l.color.r && l.at.distanceTo(r.p(0, 12, 0)) < 20)) l.on = 0;
  r.game.light.lamp(r.p(-3, 13, -6), 0xe8dcd4, 18, 1.5);
  // Whoever stands in the hollow stands in it all the same.
  r.game.light.lamp(r.p(-4.2, 7.4, 2), 0xffeccc, 8, 1.3);
  const beam = (from: P3, to: P3, wide: number, color: number, level: number, spread: number) => {
    const at = r.p(...from),
      dir = r.p(...to).sub(at),
      bar = shaft(at, dir, dir.length(), wide, color, level, spread);
    r.game.scene.add(bar);
    r.off(() => {
      bar.removeFromParent();
      bar.geometry.dispose();
      (bar.material as T.Material).dispose();
    });
  };
  beam([-4.1, 25, 1.6], [-5.5, 2.4, 1.95], 3.4, 0xffdba2, 0.8, 1.6);
}

/** Lint in the light, sinking: `lo` and `hi` are corners of the air it is in. */
export function motes(r: Room, lo: P3, hi: P3, n: number, color: number, size?: number) {
  const patch = falling('lint', r.p(...lo), r.p(...hi), { n, color, ...(size ? { size } : {}) });
  r.m.group.add(patch.mesh);
  r.off(() => (patch.mesh.removeFromParent(), patch.dispose()));
}
/** One broad beam of the day, thick with dust, from `from` to `to`, which should lie behind a wall or under the floor: its end is a line. */
export function beam(r: Room, from: P3, to: P3, wide: number, color: number, level: number, spread = 1.4, when = () => true) {
  const at = r.p(...from),
    dir = r.p(...to).sub(at),
    bar = shaft(at, dir, dir.length(), wide, color, level, spread);
  r.game.scene.add(bar);
  r.every(() => void (bar.visible = r.game.area.room === r.id && when()));
  r.off(() => {
    bar.removeFromParent();
    bar.geometry.dispose();
    (bar.material as T.Material).dispose();
  });
}
/** A pendulum as long as a boat, and the tick it goes with: once a second, there and back in two. */
export function pendulum(r: Room, at: P3) {
  const brass: Coat = { tex: 'plain', tint: 0xf0b850, solid: false, cell: 99, glow: 0.12 };
  swing(r, at, Math.PI, () => {
    r.m.box(0, -6.6, 0, 0.16, 6.6, 0.1, brass);
    c.tilted(r.m, 0, -7, -0.12, 0, Math.PI / 2, 0, () => c.turned(r.m, 0, 0, 0, [[0, 0.2], [0.05, 0.72], [0.2, 0.86], [0.35, 0.72], [0.42, 0.2]], 16, brass));
  }, { each: 2, far: 0.075 });
  let was = 0;
  r.every(() => {
    const beat = Math.floor(r.game.time + 0.5);
    if (beat !== was && r.game.area.room === r.id) r.game.sound.play('clink', r.p(...at), { gain: 0.16, pitch: beat % 2 ? 0.42 : 0.36 });
    was = beat;
  });
}
