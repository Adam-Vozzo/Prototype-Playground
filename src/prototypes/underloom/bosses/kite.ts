/**
 * The Old Kite: a storm with a tail. It has hold of something in both feet, and it thinks that it is an egg. There is still a string on it,
 * with a brass key on the end, and nobody holding.
 *
 * Arena: open slates, level, 18 m from middle to edge, nothing over it for 26 m. The arm it sits on lies flush with them.
 *   'kite'   where it sits, its head the way it faces
 * The lightning goes for the hero, unless the hero is standing by a better thing: the key, and then it goes up the string and brings the Kite down.
 * It shows that once itself, as it wakes: the storm takes the key, and the light runs up the string. (In the Slate Field, one room before, it does the
 * same to a small kite that is caught on the boards.) With the Copper Finial on the hat, whoever is struck sends it back up. When the Kite sits
 * down at last, the best thing to be standing on is the Kite. Its chick can end this: once `save.flags['kite:chick']` is set (somebody has
 * heard it in the Slate Field), a Small Toll near the Old Kite is all it was waiting for.
 */
import * as T from 'three';
import type { Coat, P } from '../areas/mason';
import type { Joint } from '../fauna/rigs/kit';
import { thing } from '../game/registry';
import type { Entity, V3 } from '../game/types';
import { air, calm } from '../look/air';
import { chemistry } from '../sim/elements';
import { away, Cord, piece, Rope, Wave } from './bits';
import { clamp, damp, middle, turnTo, type Body, type BossPlan, type Fight, type Ring } from './fight';
import { model, paint, type Clay, type Slow } from './clay';
import { ball, beak, bow, eyes, feet, glints, keyOf, lids } from './kite-parts';
import { Under, underMaterial } from './under';

const cloth = (tint: number, more: Coat = {}) => ({ tex: 'stormcloth', tint, cell: 3, solid: false, double: true, ...more }) as const satisfies Coat,
  spar = { tex: 'rainwood', tint: 0xb9a184, cell: 99, solid: false } as const satisfies Coat,
  plain = (tint: number, glow = 0) => ({ tex: 'plain', tint, cell: 99, solid: false, double: true, glow }) as const satisfies Coat,
  string = { tex: 'twist', tint: 0xe8dcc0, cell: 99, solid: false } as const satisfies Coat;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k);
/** Its back above the slates when it lies on them, how wide the tent of it is, how high it flies and how far from the middle. */
const LIES = 1.75,
  TENT = 5.4,
  FLIES = 6.4,
  ROUND = 9,
  /** Between moves: how far in front of whoever fights it. A kite nobody is looking at is no kite. */
  AHEAD = 12.5,
  /** It sleeps on until somebody is this near its middle. */
  HEARS = 15,
  /** This near the key the lightning would sooner have the key. */
  NEAR = 2.9;
const SIDES = [1, -1] as const,
  DOWN = new T.Vector3(0, -1, 0);

type Part = ReturnType<typeof piece>;
interface Pose {
  lift: number;
  bend: number;
  pitch: number;
  roll: number;
  nod: number;
  look: number;
}
/** Lying down: a tent. */
const FLAT: Pose = { lift: -0.4, bend: 0.3, pitch: 0, roll: 0, nod: 0.35, look: 0 };

async function its(ring: Pick<Ring, 'm' | 'breath'>, group: T.Object3D) {
  const { m } = ring,
    frame = new T.Group(),
    pivot = (at: P, parent: T.Object3D = frame) => {
      const o = new T.Group();
      o.position.set(...at);
      parent.add(o);
      return o;
    },
    on = (q: Part, to: T.Object3D) => {
      q.node.position.set(0, 0, 0);
      to.add(q.node);
      return q;
    },
    hang = (build: () => void, to: T.Object3D) => on(piece(m, build), to),
    // What isn't sail (kite-parts.ts), a few milliseconds at a time.
    sew = async (work: (c: Clay) => Slow, to: T.Object3D) => on(await model(ring, work), to);
  await paint(ring, ['stormcloth', 'rainwood']);
  // The middle of it, a spine, and a patch or two.
  const middle_ = hang(() => {
    m.poly([[-1, 0, 3], [1, 0, 3], [1, 0, -3.6], [0, 0, -4.6], [-1, 0, -3.6]], cloth(0x6f7f98));
    m.quad([-0.6, 0.03, 0.4], [0.7, 0.03, 0.5], [0.6, 0.03, -1], [-0.7, 0.03, -0.9], cloth(0xc3b48c));
    m.bar([0, 0.06, 4], [0, 0.06, -4.6], 0.12, spar, 6, 0.07);
    m.bar([-1, 0.06, 1.2], [1, 0.06, 1.2], 0.11, spar, 6);
  }, frame);
  await sew(ball, frame);
  await sew(feet, frame);
  const neck = pivot([0, 0, 2.9]);
  hang(() => {
    m.poly([[-1, 0, 0], [-1.25, 0, 0.8], [0, 0, 2.6], [1.25, 0, 0.8], [1, 0, 0]], cloth(0x9fb0c4));
  }, neck);
  // Its lids, for when it sleeps: seen from above, as whoever comes in does.
  const shut = await sew(lids, neck);
  await sew(eyes(1), neck);
  await sew(glints(1), neck);
  const below = [await sew(eyes(-1), neck), await sew(glints(-1), neck)];
  await sew(beak, neck);
  const wings = SIDES.map((s) => {
    const x = (list: [number, number][]): P[] => list.map(([a, z]): P => [s * a, 0, z]),
      inner = pivot([s, 0, 0]),
      outer = pivot([s * 3, 0, 0], inner);
    hang(() => {
      m.poly(x([[0, 3], [3, 1.7], [3, -2], [0, -3.6]]), cloth(0x59677f));
      m.poly(x([[1.1, 1.3], [2.5, 0.9], [2.4, -0.9], [1, -0.7]]).map(([a, , z]): P => [a, 0.03, z]), cloth(0x8c6a6a));
      m.bar([0, 0.05, 1.2], [s * 3, 0.05, 0.6], 0.1, spar, 6, 0.08);
      m.bar([0, 0.05, 3], [s * 3, 0.05, 1.7], 0.07, spar, 5);
    }, inner);
    hang(() => {
      m.poly(x([[0, 1.7], [3.4, -0.5], [2.6, -1.5], [2, -1.2], [1.2, -2.3], [0, -2]]), cloth(0x76869e));
      m.bar([0, 0.05, 0.6], [s * 3.3, 0.05, -0.5], 0.08, spar, 6, 0.04);
      m.bar([0, 0.05, 1.7], [s * 3.4, 0.05, -0.5], 0.07, spar, 5, 0.04);
    }, outer);
    return { s, inner, outer };
  });
  // A tail with bows on, as anybody would draw it.
  const joints = Array.from({ length: 9 }, () => ({ o: new T.Object3D() })) as unknown as Joint[],
    tail = new Rope(joints, 1),
    bits = Array.from({ length: 9 }, () => new Cord(m, string, 0.045, 1, 1)),
    bows: Part[] = [];
  for (let i = 0; i < 8; i++) bows.push(await model(ring, bow([0xd8402c, 0xf0e6cc, 0xe9b44c][i % 3], 0.72 - i * 0.03, i)));
  tail.pull = 7;
  tail.drag = 1.1;
  group.add(frame);
  frame.rotation.order = 'YXZ';
  const now: Pose = { ...FLAT },
    root = new T.Vector3(),
    a = new T.Vector3();
  return {
    frame,
    lids: shut.node,
    tail,
    skin: middle_.skin,
    step(dt: number, at: V3, yaw: number, want: Partial<Pose>, quick: number, floor: number) {
      const d = damp(quick, dt);
      for (const k of Object.keys(now) as (keyof Pose)[]) now[k] += ((want[k] ?? FLAT[k]) - now[k]) * d;
      frame.position.copy(at).y += LIES;
      // Lying down, the two underneath would look out from under its own head.
      for (const q of below) q.node.visible = at.y > floor + 1;
      frame.rotation.set(-now.pitch, yaw, now.roll);
      neck.rotation.set(now.nod, now.look, 0);
      for (const w of wings) (w.inner.rotation.z = w.s * now.lift), (w.outer.rotation.z = w.s * now.bend);
      frame.updateMatrixWorld(true);
      root.set(0, 0, -4.5).applyMatrix4(frame.matrixWorld);
      tail.step(dt, root, floor + 0.12);
      bits.forEach((c, i) => c.set(tail.P[i], tail.P[i + 1]));
      bows.forEach((b, i) => {
        b.node.position.copy(tail.P[i + 1]);
        a.copy(tail.P[i + 1]).sub(tail.P[i]);
        // None of them hangs as the last one does.
        b.node.rotation.set(0, Math.atan2(a.x, a.z) + 0.6 * Math.sin(i * 2.3 + 1), 0.4 * Math.cos(i * 1.9), 'YXZ');
      });
    },
    dispose() {
      frame.removeFromParent();
      away(...bows);
      for (const c of bits) c.dispose();
    },
  };
}
/**
 * Its shadow on the slates: a kite with a tail with bows on, so that one knows whose it is, and from where it comes, before it is in the picture.
 * The tail lies along the way it came. The shader is Under's, which is built behind the loading screen.
 */
class Cast {
  /** Half of the outline, nose to tail. Seen from the middle no corner hides another, so it is one fan. */
  private static half: [number, number][] = [[0, 6.4], [0.5, 4.7], [1.3, 3.7], [1.2, 2.7], [4, 1.7], [7.4, -0.5], [6.5, -1.5], [5.7, -1.5], [5.2, -2.3], [4, -2.1], [1, -3.6], [0, -4.7]];
  private static size = 0.62;
  private rim: [number, number][] = [...Cast.half, ...Cast.half.slice(1, -1).reverse().map(([x, z]): [number, number] => [-x, z])];
  /** Joints of the tail, and a bow at every second. */
  private tail = 11;
  private spot: T.BufferAttribute;
  private ray = new T.Vector3();
  private mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private k = 0;
  constructor(private game: Fight['game']) {
    const n = this.rim.length,
      flat: number[] = [0, 0],
      index: number[] = [];
    // Its edge is soft, and the same all the way round: how far out it is counts, not where.
    for (let i = 0; i < n; i++) flat.push(1.05, 0), index.push(0, 1 + i, 1 + ((i + 1) % n));
    for (let i = 0; i < this.tail; i++) {
      const o = 1 + n + i * 2;
      flat.push(0.5, 0, 0.5, 0);
      if (i) index.push(o - 2, o - 1, o + 1, o - 2, o + 1, o);
    }
    for (let i = 2; i < this.tail; i += 2) {
      const o = flat.length / 2;
      flat.push(0, 0, 0.88, 0, 0.88, 0, 0.88, 0, 0.88, 0);
      index.push(o, o + 1, o + 2, o, o + 3, o + 4);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', (this.spot = new T.BufferAttribute(new Float32Array((flat.length / 2) * 3), 3)));
    g.setAttribute('flat2', new T.Float32BufferAttribute(flat, 2));
    g.setIndex(index);
    this.mesh = new T.Mesh(g, underMaterial());
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
    game.scene.add(this.mesh);
  }
  /** `k` 0..1 how dark; `wide` 0..1 how far its wings are out. */
  set(at: V3, floor: number, yaw: number, k: number, wide: number, time: number, dt: number) {
    this.k += (k - this.k) * damp(9, dt);
    if (this.k < 0.012) return void (this.mesh.visible = false);
    const { spot, ray, rim, game } = this,
      [s, c, size] = [Math.sin(yaw), Math.cos(yaw), Cast.size];
    let j = 0;
    const put = (x: number, z: number) => {
        const [X, Z] = [at.x + (c * x + s * z) * size, at.z + (c * z - s * x) * size],
          hit = game.solids.ray(ray.set(X, floor + 2.4, Z), DOWN, 5);
        spot.setXYZ(j++, X, (hit && hit.point.y < floor + 2 ? hit.point.y : floor) + 0.025, Z);
      },
      sway = (i: number) => Math.sin(time * 5 - i * 0.7) * 0.09 * i;
    put(0, 0);
    for (const [x, z] of rim) put(x * wide, z);
    for (let i = 0; i < this.tail; i++) for (const e of SIDES) put(sway(i) + e * 0.17, -4.4 - i * 1.15);
    for (let i = 2; i < this.tail; i += 2) {
      const [x, z] = [sway(i), -4.4 - i * 1.15];
      put(x, z);
      for (const e of SIDES) put(x + e * 1.05, z + 0.55), put(x + e * 1.05, z - 0.55);
    }
    spot.needsUpdate = true;
    this.mesh.material.uniforms.uK.value = this.k;
    this.mesh.visible = true;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
async function make(f: Fight): Promise<Body> {
  const { ring, game } = f,
    { m } = ring,
    home = middle(ring, 'kite'),
    key = await keyOf(ring),
    // Last of what takes its time: it hangs in the picture from here on, and only `dispose` takes it out again.
    it = await its(ring, game.scene as unknown as T.Object3D),
    line = new Cord(m, string, 0.05, 16, 10),
    wave = new Wave(m, plain(0xb9c6d8)),
    hot = new Wave(m, plain(0xcfe8ff, 1)),
    under = new Under(game),
    cast = new Cast(game),
    // What there is to walk on when it is down.
    tent = m.part(() => m.lathe(0, 0, 0, [[0, TENT], [0.1, TENT], [LIES - 0.06, 1.15], [LIES - 0.02, 0]], 12, { tex: 'stormcloth', tint: 0x59677f, cell: 3, solid: 'cloth' }), true),
    bolts = [0, 1].map((n) =>
      piece(m, () => {
        let x = 0,
          z = 0;
        for (let i = 0; i < 13; i++) {
          const y = i * 2,
            u = Math.sin(i * 2.3 + n * 4) * 0.7 + Math.sin(i * 5.1 + n) * 0.4,
            w = Math.cos(i * 1.9 + n * 2) * 0.6;
          m.bar([x, y, z], [u, y + 2, w], 0.12 + i * 0.012, plain(0xf2f8ff, 1), 5);
          if (i % 4 === 2) m.bar([u, y + 2, w], [u + (n ? 1.6 : -1.4), y + 0.6, w + 1], 0.06, plain(0xbfe0ff, 1), 4, 0.01);
          [x, z] = [u, w];
        }
      }),
    ),
    spots = { core: new T.Object3D(), knot: new T.Object3D(), head: new T.Object3D() },
    pos = new T.Vector3(),
    from = new T.Vector3(),
    keyAt = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3();
  m.place(tent, 0, 0, 0);
  tent.node.rotation.set(0, 0, 0);
  let time = 0,
    high = 0,
    wasHigh = 0,
    out = 0,
    round = 1,
    /** 0..1 lying on the slates, so that it can be walked on. */
    lies = 1,
    flash = 9,
    listens = 0,
    /** Somebody has rung the chick's note: as soon as it is up, it hears. And has it been said that a plain bell is too low? */
    called = false,
    hinted = false,
    lit = false,
    /** Has it shown, this time, what the key is for? */
    shown = false,
    flapped = true,
    /** Has it been off the slates yet, since it last lay down to sleep? */
    risen = false,
    base = f.floor;
  game.scene.add(...Object.values(spots));
  const sits = () => f.phase === 2,
    /** Is the hero on its back? */
    aboard = () => lies > 0.9 && f.hero.pos.y > base + 0.35 && Math.hypot(f.hero.pos.x - pos.x, f.hero.pos.z - pos.z) < TENT,
    /** Which way the picture looks. */
    looks = () => (game.camera.getWorldDirection(w), Math.atan2(w.x, w.z)),
    /** How high the tent of it is, so far from its middle. */
    tentAt = (r: number) => (LIES - 0.05) * clamp((TENT - r) / (TENT - 1.15)),
    /** The way the light takes to it: from the key, or from the hat of whoever sent it back. */
    up_ = { from: new T.Vector3(), t: 9 },
    struckIt = (at: V3) => {
      // Up the string, or straight in at the knot. Its own lightning.
      up_.from.copy(at);
      up_.t = 0;
      game.fx.burst('spark', v.copy(pos).setY(pos.y + LIES), { count: 40, speed: 11 });
      f.shake(1);
      game.hitstop(0.14);
      f.wound(60);
      f.down(sits() ? 4 : 5.4);
    },
    /** Light on the string, `k` 0..1 how much, from the key as far up as `far`. */
    runs = (k: number, far: number) => {
      const { strokes } = chemistry(game),
        step = Math.floor(time * 22);
      w.copy(up_.from);
      for (let i = 1; i <= 9; i++) {
        const u = (i / 9) * far;
        v.copy(up_.from).lerp(pos, u);
        v.y -= Math.sin(Math.PI * u) * 0.5;
        v.x += Math.sin(i * 4.1 + step * 2.3) * 0.22;
        v.z += Math.cos(i * 3.3 + step * 1.7) * 0.22;
        strokes.line(w, v, 0.16 + 0.34 * k, 'arc', i + step, white, 0.35 + 0.65 * k, 1);
        w.copy(v);
      }
    },
    white = new T.Color(0xe6f4ff);
  const core = f.part({ name: 'body', on: spots.core, radius: 1.5, height: 1.5, lock: true, pogo: true, shade: 3.4 });
  core.skin = it.skin;
  core.focus = (o) => o.copy(spots.core.position).setY(Math.min(spots.core.position.y, base + 5));
  f.part({ name: 'knot', on: spots.knot, radius: 0.5, height: 0.9, pogo: true, live: () => high < 1, soft: () => (f.open ? 1 : 0.75) });
  f.part({ name: 'head', on: spots.head, radius: 0.9, height: 1.2, pogo: true, live: () => high < 1, soft: () => (f.open ? 1 : 0.4) });
  const offs = game.bus.on('toll', ({ at, call }) => {
    if (at.distanceTo(pos) > 26) return;
    const waits = f.on || f.stage === 'asleep' || f.stage === 'wakes';
    if (waits) listens = 1.6;
    if (!waits || !game.save.flags['kite:chick']) return;
    // It has been waiting for that note for a long time. Asleep, it has to open its eyes first, or it would be gone before anybody had seen them.
    if (call) (called = true), f.stage === 'asleep' && f.wake();
    else if (!hinted) {
      hinted = true;
      game.ui.toast(f.hero.notions.has('whistle') ? 'The right note, an octave down. Hold it in: the thimble sends the high one after.' : 'It stirs. The right note, an octave down. In the Thrums, among sounds kept in jars, is a thimble that makes a bell sing high.');
    }
  });

  return {
    core,
    /** By the key, for the bots; and there they wait for the lightning to make up its mind. */
    stand: (o) => (sits() ? null : o.copy(keyAt).setY(base)),
    sleeps: () => f.stage === 'asleep' && Math.hypot(f.hero.pos.x - home.at.x, f.hero.pos.z - home.at.z) > HEARS,
    /** Brass on the roof, copper on the hat: it goes in at the tip and back where it came from. */
    sheds(id) {
      if (!/^bolt/.test(id) || !f.hero.notions.has('lightningrod')) return false;
      f.hero.thread = f.hero.threadMax;
      struckIt(v.copy(f.hero.pos).setY(f.hero.pos.y + 1.9).clone());
      return true;
    },
    baits: (id) => /^bolt/.test(id) && !sits() && f.stage === 'warn',
    roam(dt) {
      if (sits()) {
        f.yaw += clamp(turnTo(f.yaw, Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z)), -0.5 * dt, 0.5 * dt) * (aboard() ? 0 : 1);
        return lies > 0.9;
      }
      // To and fro across the sky in front of them, as kites go; and round to there, never over their head, when they have turned away.
      const { hero } = f,
        ahead = looks() + 0.42 * Math.sin(time * 1.15),
        a = Math.atan2(f.at.x - hero.pos.x, f.at.z - hero.pos.z),
        off = turnTo(a, ahead),
        far = Math.hypot(f.at.x - hero.pos.x, f.at.z - hero.pos.z),
        to = a + clamp(off * 3, -1.15, 1.15) * dt,
        r = far + clamp(AHEAD - far, -9 * dt, 9 * dt);
      v.copy(f.at);
      f.within(f.at.set(hero.pos.x + Math.sin(to) * r, f.at.y, hero.pos.z + Math.cos(to) * r), ROUND + 7);
      v.sub(f.at).negate();
      if (Math.abs(off) > 0.12) round = -Math.sign(off);
      f.yaw += turnTo(f.yaw, Math.abs(off) > 0.5 && v.lengthSq() > 1e-6 ? Math.atan2(v.x, v.z) : to + Math.PI) * damp(3, dt);
      // It begins nothing behind anybody's back, unless they won't look.
      return high > FLIES - 2.2 && (Math.abs(off) < 0.6 || f.t > f.now.rest + 3.4);
    },
    next(could) {
      if (!sits()) {
        // The key first, before anything else has muddled what it is for. And never two flights running that leave it out of everybody's reach.
        if (!f.moves && could.includes('bolt')) return 'bolt';
        const low = could.filter((id) => id === 'bolt' || id === 'stoop');
        return /^(pass|trail|swing)$/.test(f.id) && low.length ? low[Math.floor(f.rand() * low.length)] : null;
      }
      const fit = could.filter((id) => (aboard() ? id !== 'lash' : id !== 'shrug' && id !== 'clap') && id !== f.id);
      return fit.length ? fit[Math.floor(f.rand() * fit.length)] : null;
    },
    warns(id) {
      from.copy(pos);
      wasHigh = high;
      // On the slates or on its back: a ridge is as high as it is from where one stands.
      f.floor = aboard() ? f.hero.pos.y : base;
      if (id === 'pass' || id === 'trail') round = -round;
      if (id === 'stoop') flapped = false;
    },
    lands(id) {
      if (/^bolt/.test(id)) {
        flash = 0;
        bolts.forEach((b) => (b.node.position.copy(f.aim).setY(base), b.node.rotation.set(0, f.rand() * 6.28, 0)));
        game.sound.play('thunder', f.aim);
        f.shake(0.6, f.aim);
        game.fx.burst('spark', v.copy(f.aim).setY(base + 0.3), { count: 22, speed: 8 });
        if (sits() ? Math.hypot(f.aim.x - pos.x, f.aim.z - pos.z) < TENT - 0.6 : Math.hypot(f.aim.x - keyAt.x, f.aim.z - keyAt.z) < NEAR) struckIt(sits() ? v.copy(f.aim).setY(pos.y + 4).clone() : keyAt);
      } else if (id === 'stoop') f.shake(0.6, f.aim), game.fx.burst('dust', f.aim, { count: 22, speed: 7 });
      else if (id === 'clap') f.shake(0.5), game.fx.burst('lint', v.copy(pos).setY(pos.y + 3), { count: 16, speed: 7 });
      else if (id === 'peck') game.fx.burst('dust', v.copy(f.aim).setY(f.floor), { count: 8, speed: 3 });
    },
    spent(id) {
      if (id === 'stoop') f.at.set(f.aim.x, f.at.y, f.aim.z);
      if (id === 'pass' || id === 'trail') {
        f.within(f.at.set(f.at.x + Math.sin(f.way) * 26, f.at.y, f.at.z + Math.cos(f.way) * 26), ROUND);
        out = 0;
      }
    },
    turns(phase) {
      from.copy(pos);
      round = f.rand() < 0.5 ? 1 : -1;
      f.floor = base;
      if (phase === 1) game.sound.play('line-taut', keyAt);
    },
    update(dt) {
      time += dt;
      if (called && f.on) (called = false), f.hear();
      const { stage, id, k, t, dur } = f,
        warn = stage === 'warn',
        blow = stage === 'blow',
        busy = warn || blow,
        spent = stage === 'spent',
        p = ease(clamp(k * 1.4)),
        gone = /^(ends|settles|over)$/.test(stage),
        want: Partial<Pose> = {};
      let quick = 7,
        up = stage === 'ends' ? (k < 0.55 ? 4.6 : 11) : gone ? 30 : stage === 'asleep' || stage === 'down' || sits() || (stage === 'talks' && !risen) ? 0 : FLIES,
        climb = 1.7,
        yaw = f.yaw,
        glide = false;
      if (stage !== 'warn' && stage !== 'blow') f.floor = base;
      out = 0;

      if (stage === 'asleep') Object.assign(want, { nod: 0.5 - 0.62 * clamp(listens), look: listens > 0 ? Math.sin(time * 3) * 0.5 : 0, lift: -0.44 + 0.05 * Math.sin(time * 1.3), bend: 0.32, roll: 0.012 * Math.sin(time * 0.9) });
      else if (stage === 'wakes') {
        // Called, it looks for whoever that was.
        if (called) f.yaw += turnTo(f.yaw, Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z)) * damp(2.4, dt);
        // The storm goes up with it, and takes the best road there is. Nobody is hurt by that but the Kite, and it only shakes itself.
        if (dur > 1.5 && k > 0.62 && !shown) {
          shown = true;
          flash = 0;
          bolts.forEach((b) => b.node.position.copy(keyAt).setY(base));
          game.sound.play('thunder', keyAt, { gain: 0.7 });
          game.fx.burst('spark', v.copy(keyAt).setY(base + 0.4), { count: 30, speed: 8 });
          up_.from.copy(keyAt);
          up_.t = 0;
        }
        if (shown) want.roll = 0.3 * Math.sin(time * 24) * Math.max(0, 1 - up_.t * 1.4);
        // Its head goes round first, all the way, to see who has the string.
        if (k < 0.35) (up = 0), Object.assign(want, { nod: -0.2, look: Math.sin(k * 17) * 0.8 });
        else (glide = true), (climb = 2.6);
      } else if (id === 'stoop' && busy) {
        const sure = f.move.sure ?? 0.5,
          j = clamp((t - (dur - sure)) / sure);
        if (warn && j <= 0) {
          const q = ease(clamp(t / (dur - sure) / 0.85));
          v.lerpVectors(from, f.aim, q);
          f.at.set(v.x, f.at.y, v.z);
          high = mix(wasHigh, FLIES + 2, q);
          f.yaw += turnTo(f.yaw, Math.atan2(f.hero.pos.x - from.x, f.hero.pos.z - from.z)) * damp(3, dt);
          f.way = f.yaw;
          Object.assign(want, { lift: 0.25, bend: 0.2, pitch: 0.4 * q, nod: 0.5 });
        } else {
          f.at.set(f.aim.x, f.at.y, f.aim.z);
          high = warn ? (FLIES + 2) * (1 - j * j) : 0;
          quick = 16;
          Object.assign(want, { lift: 0.75, bend: 0.4, pitch: 0.1, nod: 0.3 });
        }
      } else if (id === 'stoop' && spent) {
        // Both feet through the slates.
        if (k < 0.82) (up = 0), Object.assign(want, { roll: 0.06 * Math.sin(time * 17), nod: 0.1 });
      } else if ((id === 'pass' || id === 'trail') && busy) {
        out = blow ? 26 * k : -2 * p;
        const flat = id === 'pass',
          // Past them it goes up at once, or it comes through whoever is looking on from behind them.
          past = blow ? clamp((out - 0.6 - (f.hero.pos.x - f.at.x) * Math.sin(f.way) - (f.hero.pos.z - f.at.z) * Math.cos(f.way)) / 5) : 0,
          low = (flat ? -0.3 : 3.2) + 4 * ease(past),
          // Down to the height of a hat, and flat; or up on its tail.
          poise = flat ? 2.1 : 5.4;
        high = warn ? mix(wasHigh, poise, p) : k < 0.2 ? mix(poise, low, ease(k / 0.2)) : k < 0.75 ? low : mix(low, Math.max(low, 6), ease((k - 0.75) / 0.25));
        f.yaw += turnTo(f.yaw, f.way) * damp(7, dt);
        yaw = f.yaw;
        Object.assign(want, flat || blow ? { lift: 0.04, bend: 0.02, nod: 0.05, pitch: warn ? 0.12 * p : 0 } : { lift: 0.5 * p, bend: 0.35, nod: 0.5 * p, pitch: -0.42 * p });
      } else if (id === 'swing' && (busy || spent)) {
        // Hangs there and swings what is on the end of the string.
        up = 5.6;
        climb = 4;
        Object.assign(want, { lift: 0.2 + 0.06 * Math.sin(time * 9), bend: 0.15, pitch: 0.25, roll: 0.14 * Math.sin(time * 6) });
      } else if (/^bolt/.test(id) && busy && !sits()) (glide = true), (want.pitch = 0.2);

      if (sits() && !gone && stage !== 'turns') {
        if (stage === 'roam' || spent) Object.assign(want, { roll: 0.015 * Math.sin(time * 1.4), nod: 0.2 });
        if (id === 'clap' && busy) (quick = blow ? 30 : 8), Object.assign(want, warn ? { lift: 1.15 * p - 0.4 * (1 - p), bend: 0.25, nod: 0.3 } : { lift: 1.52, bend: 0.1, nod: 0.3 });
        else if (id === 'shrug' && busy) (quick = 20), Object.assign(want, warn ? { roll: 0.05 * Math.sin(time * 32) * p, pitch: -0.04 * p, nod: 0.6 * p } : { pitch: 0.05, nod: -0.3 });
        else if (id === 'peck' && busy) {
          // Its head comes round over its own shoulder.
          const side = clamp(turnTo(f.yaw, Math.atan2(f.aim.x - pos.x, f.aim.z - pos.z)), -2.5, 2.5);
          quick = blow ? 30 : 9;
          Object.assign(want, { look: side, nod: warn ? -0.9 * p : 0.55 });
        } else if (/^bolt/.test(id) && busy) want.nod = -0.5;
      }
      if (stage === 'down') {
        climb = 7;
        Object.assign(want, { roll: 0.1 * Math.sin(time * 9) * (1 - k), nod: 0.5, lift: -0.38 });
      }
      if (stage === 'turns') {
        if (sits()) {
          // Back to what it was sitting on.
          const j = ease(clamp(k * 1.3));
          f.at.lerpVectors(v.set(from.x, 0, from.z), home.at, j).y = base;
          up = k < 0.6 ? 3 : 0;
          climb = 5;
          f.yaw += turnTo(f.yaw, home.yaw) * damp(3, dt);
        }
        glide = true;
      }
      if (gone) (glide = true), (climb = stage === 'ends' ? 0.9 : 0.7), (f.yaw += stage === 'ends' ? turnTo(f.yaw, looks()) * damp(4, dt) : dt * 0.4), f.within(f.at.set(f.at.x + Math.sin(f.yaw) * 9 * dt, f.at.y, f.at.z + Math.cos(f.yaw) * 9 * dt), 26), (yaw = f.yaw);
      if ((stage === 'roam' && !sits()) || glide || (stage === 'spent' && !sits() && id !== 'stoop' && id !== 'swing')) Object.assign(want, { lift: 0.1 + 0.07 * Math.sin(time * 2.1), bend: 0.12 + 0.1 * Math.sin(time * 2.1 - 1), roll: -round * 0.16, nod: 0.15, look: listens > 0 ? Math.sin(time * 3) * 0.4 : -0.4 * round, pitch: 0.05 * Math.sin(time * 1.3) });
      listens -= dt;

      if (!(busy && (id === 'stoop' || id === 'pass' || id === 'trail')) && stage !== 'asleep') high += clamp((up - high) * damp(climb, dt) * 1.4, -15 * dt, 8 * dt);
      if (Math.abs(high) < 0.05 && !up) high = 0;
      pos.set(f.at.x + Math.sin(f.way) * out, base + high, f.at.z + Math.cos(f.way) * out);
      if (high > 1.5) risen = true;
      it.lids.visible = stage === 'asleep' || (stage === 'wakes' && k < 0.08);
      it.tail.loose();
      if (sits() && id === 'lash' && (busy || spent)) {
        // All of it, round over the slates, bows and all.
        const a = f.way + ((warn ? 120 * p : blow ? mix(120, -240, k) : -240) * Math.PI) / 180;
        for (let i = 1; i <= it.tail.n; i++) it.tail.want(i, v.set(pos.x + Math.sin(a) * (3 + i * 0.86), base + 0.35 + (warn ? 0.9 * p * (i / 9) : 0), pos.z + Math.cos(a) * (3 + i * 0.86)), blow ? 900 : 120);
      } else if (id === 'trail' && busy) {
        // The bows scrape to and fro on the slates before they come.
        for (let i = 4; i <= it.tail.n; i++) {
          const far = 3.2 + i * 0.86,
            side = warn ? Math.sin(time * 8 - i * 0.5) * 1.5 * p * (i / it.tail.n) : 0;
          it.tail.want(i, v.set(pos.x - Math.sin(yaw) * far + Math.cos(yaw) * side, base + 0.3, pos.z - Math.cos(yaw) * far - Math.sin(yaw) * side), 160);
        }
        if (warn && f.rand() < dt * 26) game.fx.burst('dust', it.tail.P[it.tail.n], { count: 1, speed: 1.5 });
      } else if (id === 'pass' && busy) it.tail.want(it.tail.n, v.set(pos.x - Math.sin(yaw) * 12, pos.y + 0.6, pos.z - Math.cos(yaw) * 12), 60);
      else if (high > 4 && !busy) it.tail.want(it.tail.n, v.copy(pos).add(w.set(-Math.sin(yaw) * 12, -2.6 + Math.sin(time * 2) * 0.8, -Math.cos(yaw) * 12)), 6);
      it.step(dt, pos, yaw, want, quick, base);
      for (const [o, y, z] of [[spots.core, -0.75, 0], [spots.knot, 0.35, 0.1], [spots.head, 0, 4]] as const) o.position.set(0, y, z).applyMatrix4(it.frame.matrixWorld), o.updateMatrixWorld();

      /* its back, to stand on */
      // Not while it comes over low: it would lift whoever ducks under it up into the blow, and take them along over the rim.
      lies = clamp(lies + (high < 0.15 && !(busy && /^(stoop|pass|trail)$/.test(id)) ? 3.4 : -6) * dt);
      tent.node.position.set(pos.x, base - 1.95 * (1 - ease(lies)) - (lies > 0 ? 0 : 40), pos.z);
      tent.node.rotation.y = yaw;

      /* the string, and what is on it */
      if (id === 'swing' && (busy || spent)) {
        const a = f.way + ((warn ? mix(0, 180, p) : blow ? mix(180, -360, k) : 0) * Math.PI) / 180,
          r = warn ? mix(Math.min(7, Math.hypot(keyAt.x - f.at.x, keyAt.z - f.at.z)), 7, p) : 7;
        if (busy) keyAt.set(f.at.x + Math.sin(a) * r, base + (warn ? 0.45 * p : 0.45), f.at.z + Math.cos(a) * r), key.node.rotation.set(0, Math.atan2(f.at.x - keyAt.x, f.at.z - keyAt.z), 0);
        else keyAt.y = Math.max(base, keyAt.y - dt * 3);
      } else {
        v.set(pos.x - keyAt.x, 0, pos.z - keyAt.z);
        const d = v.length();
        // It drags. It isn't in a hurry, and it stops for the lightning.
        if (d > 6 && !sits() && !gone && stage !== 'asleep' && !/^bolt/.test(id)) f.within(keyAt.addScaledVector(v.normalize(), Math.min(d - 6, 2.2 * dt)), 13), (key.node.rotation.y += turnTo(key.node.rotation.y, Math.atan2(v.x, v.z)) * damp(3, dt));
        if (!gone) keyAt.y = base + (d > 6 && f.on && !sits() ? 0.05 * Math.abs(Math.sin(time * 7)) : 0);
        else keyAt.lerp(w.copy(pos).setY(pos.y - 7), damp(1.4, dt));
      }
      key.node.position.copy(keyAt);
      line.set(v.set(0, -0.2, 0.6).applyMatrix4(it.frame.matrixWorld), w.set(Math.sin(key.node.rotation.y) * 1.1, 0.14, Math.cos(key.node.rotation.y) * 1.1).add(keyAt), high > 3 ? 0.5 : -0.4);

      /* lightning */
      flash += dt;
      up_.t += dt;
      if (up_.t < 0.55) runs(1 - up_.t / 0.55, clamp(up_.t * 7));
      const on = flash < (calm ? 0.35 : 0.2);
      bolts[0].node.visible = on && (calm || flash < 0.09);
      bolts[1].node.visible = on && !calm && flash >= 0.09;
      const dim = calm || game.save.settings.dim;
      if (flash < 0.6) (lit = true), (air.uBolt.value = (dim ? 0.2 : 0.9) * Math.max(0, 1 - flash / 0.5));
      else if (lit) (lit = false), (air.uBolt.value = 0);
      if (/^bolt/.test(id) && warn) {
        // Everything that is metal begins to hum. The Crook most.
        const d = f.move.danger[0],
          r = d.kind === 'disc' ? d.r : 2;
        hot.set(v.copy(f.aim).setY(f.floor + 0.02), r * mix(1.7, 1, p), 0.1 + 0.12 * k);
        if (f.rand() < dt * mix(10, 46, k)) game.fx.burst('spark', v.copy(f.hero.pos).setY(f.hero.pos.y + 1.4 + f.rand() * 0.5), { count: 1, speed: 2.4 });
        if (!sits()) {
          // The key hums as the Crook does, and shines, wherever one stands. Beside it the light is on the string already, and the ring lies round the key.
          const has = Math.hypot(f.aim.x - keyAt.x, f.aim.z - keyAt.z) < NEAR,
            { strokes } = chemistry(game);
          v.copy(keyAt).setY(base + 0.35);
          strokes.card(v, (has ? 3.4 : 2) * (0.7 + 0.5 * p) + 0.2 * Math.sin(time * 27), 'halo', 0, white, (has ? 0.95 : 0.6) * (0.4 + 0.6 * p), 1);
          if (has) {
            hot.set(v.copy(keyAt).setY(f.floor + 0.02), NEAR * mix(1.3, 1, p), 0.1 + 0.12 * k);
            up_.from.copy(keyAt);
            runs(0.3 * p, 0.25 + 0.6 * k);
          }
          if (f.rand() < dt * (has ? 40 : 12)) game.fx.burst('spark', v.copy(keyAt).setY(base + 0.4), { count: 2, speed: 3 });
        }
      } else if (id === 'stoop' && busy) {
        // The same ring says the same thing: out of it by the time it has closed. It closes on the very blow, round a shadow that is black on straw and on steel.
        const d = f.move.danger[0],
          r = d.kind === 'disc' ? d.r : 2.3;
        v.copy(f.aim).setY(f.floor + 0.02);
        hot.set(v, r * (warn ? mix(2.1, 1, k) : 1), 0.1 + 0.16 * (warn ? k : 1));
        // First its own shadow gets there; then the middle of the ring goes black.
        if (k > 0.44 || blow) under.set(v.copy(f.aim).setY(f.floor), r * (warn ? mix(0.7, 1, clamp((k - 0.44) * 3)) : 1), warn ? (k - 0.44) * 1.7 : 1);
        else under.hide();
      } else hot.hide();
      if (id !== 'stoop' || !busy) under.hide();
      // Pale while it only flies about. Coming down it is black all the way from where it was, and folds up into the ring.
      const down = id === 'stoop' && busy,
        fold = down ? ease(clamp(1 - (high - 1) / (FLIES + 1))) : 0;
      if (down && !flapped && f.dur - t < (f.move.sure ?? 0.5)) (flapped = true), game.sound.play('kite.flap', pos, { pitch: 0.8 });
      cast.set(pos, base, yaw, down ? 0.12 + 0.6 * k : high > 1.5 && high < 13 ? 0.045 : 0, 1 - 0.55 * fold, time, dt);
      const ringy = blow && id === 'shrug' ? f.move.danger[0] : null;
      if (ringy && ringy.kind === 'ring') {
        const r = mix(ringy.from, ringy.to, k);
        wave.set(v.copy(pos).setY(base + tentAt(r)), r, 0.5);
      } else wave.hide();
    },
    reset() {
      base = home.at.y;
      f.floor = base;
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      high = out = 0;
      risen = called = shown = false;
      up_.t = 9;
      lies = 1;
      keyAt.set(home.at.x + Math.sin(home.yaw + 0.6) * 7.5, base, home.at.z + Math.cos(home.yaw + 0.6) * 7.5);
      key.node.rotation.set(0, home.yaw + 0.6 + Math.PI, 0);
      it.tail.loose(true);
    },
    dispose() {
      offs();
      it.dispose();
      away(key, tent, ...bolts);
      if (tent.mover) game.solids.removeMover(tent.mover);
      line.dispose();
      wave.dispose();
      hot.dispose();
      under.dispose();
      cast.dispose();
      if (lit) air.uBolt.value = 0;
      for (const o of Object.values(spots)) o.removeFromParent();
    },
  };
}

const bolt = { active: 0.1, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'aim' as const, r: 2.1, high: 30 }], answers: ['away' as const] },
  stoop = { active: 0.16, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'aim' as const, r: 2.3, high: 2.6 }], answers: ['away' as const] },
  pass = { active: 1.1, harm: 1 as const, danger: [{ kind: 'lane' as const, long: 26, wide: 12, low: 0.95, high: 3.4, grows: true }], answers: ['duck' as const], near: 4 };
const plan: BossPlan = {
  id: 'kite',
  name: 'The Old Kite',
  flag: '#kite',
  wants: 'It wants what it is sitting on to hatch, and whoever let go of the string to come back.',
  // A bell or a line, and which isn't known. Neither may be needed.
  owns: ['ladder'],
  level: 30,
  wakes: 3,
  turns: 2,
  ends: 3.4,
  palette: 'crown',
  phases: [
    {
      says: 'Somebody has come near the egg. It goes up, and the storm goes with it.',
      hp: 265,
      rest: 0.8,
      moves: {
        bolt: { ...bolt, does: 'The Crook hums, and so does the key. Then it strikes: you, or the key if you are beside it, and that brings the Kite down.', tell: 1.6, sure: 0.56, recover: 0.7, weight: 1.6 },
        stoop: { ...stoop, does: 'Its shadow finds you, and it comes down on it, feet first. They go through the slates.', tell: 1.5, sure: 0.52, recover: 3.1 },
        pass: { ...pass, does: 'Comes over flat, from one side of the roof to the other.', tell: 1.25, recover: 0.7 },
        trail: { does: 'Comes over higher, and all of its tail comes along the slates behind it.', tell: 1.2, sure: 0.3, active: 1.1, recover: 0.7, harm: 1, danger: [{ kind: 'lane', long: 26, wide: 3, high: 0.8, grows: true }], answers: ['jump', 'away'], near: 3 },
      },
    },
    {
      says: 'It has remembered that there is something on the end of the string.',
      hp: 265,
      rest: 0.7,
      moves: {
        swing: { does: 'Hangs there, and swings the key round on the end of its string, twice, at the height of a shin.', tell: 1.4, active: 1.5, recover: 1, harm: 1, danger: [{ kind: 'sweep', long: 7.6, from: 180, to: -360, thick: 1.2, high: 0.9, inner: 5.4 }], answers: ['jump', 'close'], near: 4.6, far: 7.6, weight: 1.4 },
        bolt: { ...bolt, does: 'One,', tell: 1.3, sure: 0.52, recover: 0.5, then: 'bolt2', weight: 1.5 },
        bolt2: { ...bolt, does: 'and one where you went.', tell: 0.95, sure: 0.52, recover: 0.8, only: 'then' },
        stoop: { ...stoop, does: 'As before, sooner.', tell: 1.25, sure: 0.5, recover: 2.9 },
        pass: { ...pass, does: 'As before, sooner.', tell: 1.05, recover: 0.6 },
      },
    },
    {
      says: 'It sits down on what it was sitting on, and it will not be moved. All right: get on.',
      hp: 370,
      rest: 0.8,
      moves: {
        lash: { does: 'Brings its tail right round over the slates, bows and all.', tell: 1.15, active: 0.9, recover: 1, harm: 1, danger: [{ kind: 'sweep', long: 11, from: 120, to: -240, thick: 0.7, high: 0.8, inner: 4.4 }], answers: ['jump', 'close'], far: 11 },
        shrug: { does: 'Shivers, and a ridge goes out from the knot to the hem.', tell: 1, active: 0.6, recover: 1, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 0, to: 5.4, thick: 0.4, high: 0.6 }], answers: ['jump'], far: 5.4 },
        clap: { does: 'Up go both wings, and meet, a little way over its own back.', tell: 1.4, active: 0.2, recover: 1.2, harm: 1, danger: [{ kind: 'disc', on: 'it', r: 3.3, low: 0.95, high: 7 }], answers: ['duck', 'away'], far: 3.6 },
        peck: { does: 'Puts its head round over its own shoulder to see what is tickling.', tell: 1, sure: 0.36, active: 0.14, recover: 1.1, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1, high: 2.4 }], answers: ['away'], far: 7 },
        bolt: { ...bolt, does: 'It is still the tallest thing on the roof, and you are standing on it.', tell: 1.35, sure: 0.52, recover: 0.9, weight: 1.3 },
      },
    },
  ],
  make,
  yard(m, mark) {
    m.box(0, -1, 3, 44, 1, 50, { tex: 'slates', tint: 0xb7c0cc, cell: 5, solid: 'stone' });
    mark('kite', 0, 0, 0, 0.5);
  },
  /** High up, going round, with the string wound in. */
  async after(r: Ring) {
    const it = await its(r, r.game.scene as unknown as T.Object3D),
      { at } = middle(r, 'kite'),
      pos = at.clone();
    let a = 0;
    r.off(() => it.dispose());
    return r.add({
      ...(thing('scenery', new T.Group(), [], pos) as Entity),
      name: 'kite',
      update(dt: number) {
        a += dt * 0.22;
        pos.set(at.x + Math.sin(a) * 15, at.y + 21 + 2 * Math.sin(a * 0.7), at.z + Math.cos(a) * 15);
        it.tail.want(it.tail.n, new T.Vector3(pos.x - Math.sin(a + Math.PI / 2) * 12, pos.y - 2, pos.z - Math.cos(a + Math.PI / 2) * 12), 6);
        it.step(dt, pos, a + Math.PI / 2, { lift: 0.1 + 0.07 * Math.sin(a * 9), bend: 0.12, roll: -0.18, nod: 0.1 }, 6, at.y - 40);
      },
    });
  },
};
export default plan;
