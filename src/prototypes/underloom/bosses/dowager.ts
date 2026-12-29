/**
 * The Dowager Shears, the oldest pair of scissors there is, in mourning. She can't abide a thing that hangs, and her edge has gone, so
 * she tries again.
 *
 * Arena: a round of boards 15 m across from middle to edge, something a jump lower all about it, and 14 m of air above.
 *   'dowager.floor'       its middle ('dowager' will do as well)
 *   'dowager.perch'       where she sits
 *   'dowager.shelf' x3    shelves that hang 2 m over the boards, from 'dowager.cord' x3. She cuts what you stand on
 *   'dowager.chandelier'  hangs there, by a red thread that goes up over 'dowager.red' and down to the second 'dowager.red', a cleat at the edge
 * Anybody who gets her to cut that one is owed a chandelier.
 */
import * as T from 'three';
import type { Coat, Mason } from '../areas/mason';
import rigOf from '../fauna/rigs/shears';
import { thing } from '../game/registry';
import type { Entity, RigState, V3 } from '../game/types';
import { away, Cord, piece, Wave } from './bits';
import { dress } from './dowager-dress';
import { clamp, damp, middle, turnTo, type Body, type BossPlan, type Fight, type Ring } from './fight';

const wood = { tex: 'plank', tint: 0xb07a50, cell: 99, solid: false } as const satisfies Coat,
  spool = { tex: 'plank', tint: 0xe0c698, cell: 99, solid: false } as const satisfies Coat,
  yarn = (tint: number) => ({ tex: 'racked', tint, cell: 99, solid: false }) as const satisfies Coat,
  redThread = { tex: 'twist', tint: 0xff3525, glow: 0.75, cell: 99, solid: false } as const satisfies Coat,
  cord = { tex: 'twist', tint: 0xc9b38a, cell: 99, solid: false } as const satisfies Coat,
  gauze = { tex: 'wool', tint: 0xd9cbb4, cell: 99, solid: false } as const satisfies Coat;

/** How much bigger than her daughters. */
const BIG = 2.1,
  /** She keeps on the boards. */
  ROUND = 13;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k);

/** One extra bend in a bone, about a level axis, after the rig has had its say. */
const qa = new T.Quaternion(),
  qb = new T.Quaternion();
function tilt(o: T.Object3D, axis: V3, angle: number) {
  if (Math.abs(angle) < 1e-3) return;
  o.parent!.getWorldQuaternion(qa);
  qb.setFromAxisAngle(axis, angle);
  o.quaternion.premultiply(qa.clone().invert().multiply(qb).multiply(qa));
  o.updateMatrixWorld(true);
}
const bobbin = (m: Mason, x: number, y: number, z: number, tint: number, s = 1) => {
  m.lathe(x, y, z, [[0, 0], [0, 0.34 * s], [0.1 * s, 0.34 * s], [0.12 * s, 0.14 * s]], 8, spool);
  m.lathe(x, y + 0.12 * s, z, [[0, 0.24 * s], [0.4 * s, 0.3 * s], [0.66 * s, 0.2 * s]], 8, yarn(tint));
  m.lathe(x, y + 0.78 * s, z, [[0, 0.28 * s], [0.1 * s, 0.28 * s], [0.1 * s, 0]], 8, spool);
};
/** A hoop with a dozen bobbins on it. Stands at its rim. */
const hoop = (m: Mason) =>
  piece(m, () => {
    const n = 12,
      p = (i: number, r: number, y: number): [number, number, number] => [Math.cos((i * Math.PI * 2) / n) * r, y, Math.sin((i * Math.PI * 2) / n) * r];
    for (let i = 0; i < n; i++) {
      m.bar(p(i, 2.1, 0.12), p(i + 1, 2.1, 0.12), 0.12, wood, 6);
      if (i % 3 === 0) m.bar(p(i, 2.1, 0.12), [0, 2.6, 0], 0.05, cord, 5);
      const [x, , z] = p(i, 2.1, 0);
      bobbin(m, x, 0.2, z, [0xb23a48, 0xe9b44c, 0x4a7f86, 0xe8dcc0][i % 4]);
    }
  });

/** Her, and what every frame needs to know. */
async function her(ring: Ring) {
  const rig = await rigOf(7),
    s: RigState = { dt: 0, time: 0, pos: new T.Vector3(), vel: new T.Vector3(), yaw: 0, up: new T.Vector3(0, 1, 0), grounded: true, act: 'idle', actPhase: 0, actTime: 0, look: null, mood: 0, dead: false, carrying: false },
    bone = (n: string) => rig.node.getObjectByName(n)!,
    neck = ['Neck1', 'Neck2', 'Neck3', 'Neck4'].map(bone),
    [head, upper, lower] = ['Head', 'Upper', 'Lower'].map(bone),
    axis = new T.Vector3(),
    was = new T.Vector3(),
    /** Extra bends: how far the neck is put down and out, the head's own nod, and how wide the blades are. */
    now = { neck: 0, nod: 0, open: 0 };
  /** Asleep she has her legs under her, and sits as much lower. */
  let sits = 0;
  let fresh = true;
  rig.node.scale.setScalar(BIG);
  // Her umbrella is as big as the picture when one is up against her: then one sees through it to whoever is behind it.
  rig.skin.uniforms.uThin.value = 1;
  rig.world?.(ring.game.solids);
  ring.game.scene.add(rig.node);
  const worn = await dress(ring.m, rig.node, ring.breath && (() => ring.breath!()));
  return {
    rig,
    s,
    head,
    /** The highest of her blades: a point, or a finger ring when she holds her beak level. */
    tops(out: V3) {
      out.y = -Infinity;
      for (const [blade, y, z] of [[upper, -0.04, 0.62], [upper, 0.16, -0.26], [lower, 0.21, -0.38]] as const) if (blade.localToWorld(axis.set(0, y, z)).y > out.y) out.copy(axis);
      return out;
    },
    /** Forget where she was. */
    fresh: () => void (fresh = true),
    /** Struck: her head goes with the blow at once, and comes back by itself. */
    jerk(neck: number, nod: number) {
      now.neck += neck;
      now.nod += nod;
    },
    step(dt: number, at: V3, yaw: number, grounded: boolean, act: string, k: number, want: { neck?: number; nod?: number; open?: number }, quick = 10) {
      if (fresh) was.copy(at);
      fresh = false;
      if (dt > 0) s.vel.lerp(axis.copy(at).sub(was).divideScalar(dt).clampLength(0, 26), damp(14, dt));
      was.copy(at);
      s.actTime = act === s.act ? s.actTime + dt : 0;
      Object.assign(s, { dt, time: s.time + dt, yaw, grounded, act, actPhase: k });
      s.pos.copy(at);
      sits += ((act === 'sleep' ? 0.65 : 0) - sits) * (s.time < 0.1 ? 1 : damp(5, dt));
      rig.node.position.copy(at).y -= sits;
      rig.node.rotation.set(0, yaw, 0);
      rig.node.updateMatrixWorld(true);
      rig.update(s);
      rig.skin.light(ring.game.light, axis.copy(at).setY(at.y + 2), dt);
      const d = damp(quick, dt);
      now.neck += ((want.neck ?? 0) - now.neck) * d;
      now.nod += ((want.nod ?? 0) - now.nod) * d;
      now.open += ((want.open ?? 0) - now.open) * damp(quick * 1.6, dt);
      rig.node.updateMatrixWorld(true);
      axis.set(Math.cos(yaw), 0, -Math.sin(yaw));
      neck.forEach((n, i) => tilt(n, axis, now.neck * (i ? 0.2 : 0.5)));
      tilt(head, axis, now.nod);
      tilt(upper, axis, -now.open * 0.7);
      tilt(lower, axis, now.open * 0.7);
      worn.each(yaw, rig.skin.uniforms);
    },
    dispose() {
      rig.node.removeFromParent();
      worn.dispose();
      rig.dispose();
    },
  };
}

async function make(f: Fight): Promise<Body> {
  const { ring, game } = f,
    { m } = ring,
    mid = middle(ring, 'dowager'),
    one = (name: string, x: number, y: number, z: number) => (ring.has(name) ? ring.mark(name).at.clone() : mid.at.clone().add(new T.Vector3(x, y, z))),
    perch = one('dowager.perch', 13, 6, 0),
    she = await her(ring),
    chandelier = hoop(m),
    top = one('dowager.chandelier', 0, 11.6, 0),
    [wheel, cleat] = ring.has('dowager.red') ? ring.marks('dowager.red').map((q) => q.at.clone()) : [mid.at.clone().setY(mid.at.y + 20), mid.at.clone().add(new T.Vector3(-14, 2, 0))],
    rise = new Cord(m, redThread, 0.07, 14),
    fall = new Cord(m, redThread, 0.07, 26),
    // A length paid out from the cleat, looped over the boards where somebody can stand.
    eye = cleat.clone().lerp(mid.at, 0.29).setY(f.floor + 0.1),
    tail = new Cord(m, redThread, 0.095, 6),
    loop = piece(m, () => {
      const point = (n: number): [number, number, number] => [1.25 * Math.cos(n * Math.PI / 10), 0.04 * Math.sin(n * Math.PI / 5), 1.25 * Math.sin(n * Math.PI / 10)];
      for (let i = 0; i < 20; i++) m.bar(point(i), point(i + 1), 0.1, redThread, 6);
      for (const z of [-0.24, 0, 0.24]) m.bar([-1.45, 0.08, z], [-1.04, 0.08, z], 0.13, spool, 7);
    }),
    // Her own loose end, long enough to catch with the Gaff.
    silk = new Cord(m, cord, 0.05, 5),
    weight = piece(m, () => bobbin(m, 0, -0.44, 0, 0x8547ac)),
    wave = new Wave(m, gauze),
    load = piece(m, () => {
      for (const [x, z, t] of [[0, 0.5, 0xb23a48], [0.5, -0.3, 0xe9b44c], [-0.5, -0.3, 0x4a7f86]]) bobbin(m, x, 0, z, t, 1.5);
    }),
    shelves = (ring.has('dowager.shelf') ? ring.marks('dowager.shelf').map((q) => q.at) : []).map((at, i) => {
      const part = m.part(() => {
        m.box(0, -0.16, 0, 3.4, 0.16, 2.4, { tex: 'plank', tint: 0xc48a5a, cell: 3 });
        for (const x of [-1.5, 1.5]) m.box(x, -0.3, 0, 0.14, 0.14, 2.5, { ...wood, solid: false });
      }, true);
      m.place(part, 0, 0, 0);
      part.node.rotation.set(0, 0, 0);
      const over = ring.has('dowager.cord') ? ring.marks('dowager.cord')[i % ring.marks('dowager.cord').length].at : at.clone().setY(at.y + 14);
      return { part, at, over, cords: [-1.4, 1.4].map((x) => ({ x, line: new Cord(m, cord, 0.05, 20) })), cut: -1 };
    }),
    core3 = new T.Object3D(),
    skull = new T.Object3D(),
    pos = new T.Vector3(),
    from = new T.Vector3(),
    fwd = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3();
  let high = 0,
    round = 1,
    /** How far in front of `f.at` she is, for the length of a lunge. */
    lunge = 0,
    cut = -1,
    felled = 0,
    heat = 0,
    time = 0,
    seen = '',
    wasHigh = 0,
    /** Moves since she was last down on the boards. */
    aloft = 0,
    /** 0..1 of the way back to her rail, when nobody has come up again. */
    home = 1,
    fights = false,
    /** Till she calls again for somebody who has gone down into the gallery. */
    call = 1.5;
  const roost = new T.Vector3();
  game.scene.add(core3, skull);
  const flying = () => f.phase === 1;
  /** Both points in the boards, or off her feet: her head is down here with us, and that is where to strike. */
  const freeOfHoop = () => cut < 0 || cut > 5.6;
  const committed = () => high < 1 && (f.stage === 'blow' || (f.stage === 'warn' && f.dur - f.t <= (f.move.sure ?? 0.25)));
  const caught = () => f.stage === 'down' || (f.stage === 'spent' && f.k < 0.8 && /^(snip|snap|cut|stoop)$/.test(f.id));

  const core = f.part({
    name: 'body',
    on: core3,
    radius: 0.85,
    height: 2.8,
    shade: 1.3,
    lock: true,
    wall: true,
    pogo: true,
    soft: () => (f.open ? (caught() ? 0.8 : 1) : committed() ? 0.75 : 0.34),
    struck(hit) {
      // A pin through the wing, and there is no more flying for a while.
      if (hit.kind !== 'pin' || !f.on || !freeOfHoop() || high < 1.5 || felled > 0) return;
      felled = 7;
      game.fx.burst('feather', hit.at, { count: 14, speed: 5 });
      f.down(3.2);
      f.wound(14);
      return 'hurt';
    },
  });
  core.skin = she.rig.skin;
  // Where to hit her, and as much higher as it takes to have her face in the picture.
  core.focus = (o) => ((o.copy(core3.position).y += clamp((skull.position.y - core3.position.y) * 0.75, 0, 1.35) * clamp(1.6 - high)), o);
  // With her neck up and her blades wide she is this high. She does that in half a second, so the picture leaves room for it as long as she stands there.
  core.tops = (o) => {
    she.tops(o);
    if (high < 1 && f.on && f.stage !== 'down') o.y = Math.max(o.y, f.floor + 5.3);
    return o;
  };
  f.part({ name: 'head', on: skull, radius: 0.55, height: 1, pogo: true, live: () => high < 3, soft: (hit) => (caught() ? (hit.kind === 'plunge' ? 2.4 : 1.4) : f.open ? 1 : 0.5) });

  const trailing = () => f.on && high > 2.6 && felled <= 0 && freeOfHoop();
  f.part({
    name: 'hem',
    on: (o) => o.copy(weight.node.position),
    radius: 0.48,
    height: 1.2,
    pogo: false,
    live: () => trailing() && f.hero.crook === 'gaff',
    struck(hit) {
      if (hit.kind !== 'strike' || hit.from !== f.hero || !trailing() || f.hero.crook !== 'gaff') return 'none';
      felled = 7;
      game.sound.play('pluck', hit.at, { pitch: 0.52 });
      game.fx.burst('feather', pos, { count: 16, speed: 6 });
      f.down(3.8);
      f.wound(20);
      return 'hurt';
    },
  });

  /** Is the red thread in the way of that? From where she stands, so far out. */
  const snags = (at: V3, way: number, long: number, wide: number) => cut < 0 && [eye, cleat].some((end) => {
    const x = end.x - at.x,
      z = end.z - at.z,
      on = x * Math.sin(way) + z * Math.cos(way);
    return on > -1 && on < long + 1.4 && Math.abs(x * Math.cos(way) - z * Math.sin(way)) < wide;
  });
  const snip = () => {
    cut = 0;
    from.copy(pos);
    game.sound.play('line-snap', eye);
    game.fx.burst('lint', eye, { count: 20, speed: 6, color: 0xff3820 });
    game.hitstop(0.08);
    lunge = 0;
    f.down(5.6);
  };

  return {
    core,
    pale: 1.1,
    struck(part, hit, soft) {
      const face = part === 'head';
      w.copy(hit.dir).setY(hit.dir.y + 0.6).normalize();
      if (soft <= 0.5) {
        she.jerk(-0.12, 0);
        return game.fx.burst('feather', hit.at, { dir: w, count: 1, color: 0x3a3048, speed: 2, size: 0.7 });
      }
      // Black off the umbrella, violet off the bow; and she feels it to the end of her neck.
      game.fx.burst('feather', hit.at, { dir: w, count: Math.round(3 + 3 * soft), color: face ? 0x8a4fc0 : 0x3a3048, speed: 2.6 + soft });
      she.jerk(face ? 0.35 : -0.4, face ? 0.3 : 0.45);
      if (hit.kind !== 'plunge' || soft < 2) return;
      // On to the back of her head while the points are in the board: they go in further.
      game.hitstop(0.12);
      game.fx.burst('dust', v.copy(hit.at).setY(f.floor + 0.1), { count: 12, speed: 4 });
      game.fx.burst('spark', v, { count: 6, speed: 5 });
      game.sound.play('clink', hit.at, { pitch: 0.55, gain: 0.7 });
      f.shake(0.35, hit.at);
    },
    lets: () => !!(game.save.kit?.pages.includes('gap') || game.save.flags['page:gap']),
    offer: {
      label: 'Show her the round book',
      seen: "She has seen the grinder's round book in your pocket. She waits, with her head down.",
      done: "She puts her head in your lap. It weighs what you'd think.",
    },
    pin: () => (freeOfHoop() && high > 2 && felled <= 0 ? core : null),
    roam(dt) {
      // Even a change of phase leaves her under the hoop.
      if (cut >= 1 && cut < 5.5) {
        f.down(5.6 - cut);
        return false;
      }
      const p = f.hero.pos;
      if (flying() && felled <= 0) {
        // Round and round, inside the threads, no further off than one can look up to.
        const a = Math.atan2(f.at.x - mid.at.x, f.at.z - mid.at.z) + (round * 7 * dt) / 10;
        v.set(mid.at.x + Math.sin(a) * 7.5, 0, mid.at.z + Math.cos(a) * 7.5);
        w.copy(v).sub(f.at).setY(0);
        const step = Math.min(w.length(), 9 * dt);
        if (step > 1e-4) f.at.addScaledVector(w.normalize(), step);
        f.yaw += turnTo(f.yaw, a + (round * Math.PI) / 2) * damp(5, dt);
        return high > 4.2 && p.y > f.floor - 1.6;
      }
      const d = f.apart,
        to = Math.atan2(p.x - f.at.x, p.z - f.at.z),
        // Somebody down in the gallery sees nothing of her over the edge if she comes nearer than this.
        far = p.y > f.floor - 1.6 ? 3 : 9,
        go = d > far ? (f.phase === 2 ? 4.6 : 3.6) : d < far - 1.1 ? -2 : 0;
      f.yaw += clamp(turnTo(f.yaw, to), -4 * dt, 4 * dt);
      f.at.x += Math.sin(to) * go * dt;
      f.at.z += Math.cos(to) * go * dt;
      f.within(f.at, ROUND);
      // Down in the gallery, out of her reach: she bends down and looks for them there, and says so.
      if (p.y > f.floor - 1.6) return true;
      if ((call -= dt) > 0) return false;
      call = 5;
      she.jerk(0.5, 0.5);
      game.sound.play('snips.alert', pos, { pitch: 0.62 });
      return false;
    },
    next(could) {
      // Something that hangs, with somebody on it.
      const p = f.hero.pos;
      if (cut < 0 && Math.hypot(p.x - eye.x, p.z - eye.z) < 1.5) {
        if (flying() && could.includes('stoop')) return 'stoop';
        if (could.includes('snip')) return 'snip';
        if (could.includes('cut')) return 'cut';
      }
      if (f.phase === 1 && could.includes('drop') && shelves.some((q) => q.cut < 0 && p.y > q.at.y - 0.4 && Math.hypot(p.x - q.at.x, p.z - q.at.z) < 2.4)) return 'drop';
      // And never up there for longer than two others: down on the boards is where she is fought, whatever one has come with.
      if (f.phase === 1 && aloft >= 2 && could.includes('stoop')) return 'stoop';
      return null;
    },
    warns(id) {
      wasHigh = high;
      from.copy(pos);
      aloft = id === 'stoop' ? 0 : aloft + 1;
      if (id === 'pass') round = -round;
    },
    lands(id) {
      const way = f.way;
      fwd.set(Math.sin(way), 0, Math.cos(way));
      if (id === 'stoop') {
        game.fx.burst('dust', f.aim, { count: 20, speed: 5 });
        f.shake(0.45, f.aim);
        if (cut < 0 && [eye, cleat].some((end) => Math.hypot(f.aim.x - end.x, f.aim.z - end.z) < 2.2)) snip();
      } else if (id === 'drop') {
        game.fx.burst('dust', f.aim, { count: 16, speed: 4 });
        f.shake(0.35, f.aim);
        for (const q of shelves) if (q.cut < 0 && Math.hypot(f.aim.x - q.at.x, f.aim.z - q.at.z) < 2.6) (q.cut = 0), game.sound.play('line-snap', q.at);
      } else if (id === 'buffet' || id === 'gust') game.fx.burst('dust', v.copy(f.at).addScaledVector(fwd, 1), { count: 24, speed: 8 });
      else if ((id === 'snip' || id === 'snap' || id === 'cut') && snags(f.at, way, f.move.danger[0].kind === 'lane' ? f.move.danger[0].long : 4, 1.9)) snip();
    },
    spent(id) {
      if (id === 'pass') f.within(f.at.set(f.at.x + Math.sin(f.way) * 20, f.at.y, f.at.z + Math.cos(f.way) * 20), 11);
      if (id === 'cut') {
        f.within(f.at.set(f.at.x + Math.sin(f.way) * lunge, f.at.y, f.at.z + Math.cos(f.way) * lunge), ROUND);
        lunge = 0;
      }
    },
    turns(phase) {
      from.copy(pos);
      game.fx.burst('feather', v.copy(pos).setY(pos.y + 2), { count: 24, speed: 6 });
      if (phase === 1) round = f.rand() < 0.5 ? 1 : -1;
    },
    update(dt) {
      time += dt;
      if (f.on) fights = true;
      const { stage, id, k, t, dur } = f,
        warn = stage === 'warn',
        blow = stage === 'blow',
        busy = warn || blow,
        stuck = stage === 'spent',
        p = ease(clamp(k * 1.4)),
        want: { neck?: number; nod?: number; open?: number } = {},
        lost = stage === 'ends' || stage === 'over' || stage === 'settles' || stage === 'talks';
      let act = 'idle',
        at = k,
        quick = 10,
        up = flying() && felled <= 0 && freeOfHoop() && stage !== 'down' && !lost ? 5.6 : 0,
        climb = 2.6,
        out = 0,
        yaw = f.yaw;
      felled = Math.max(0, felled - dt);
      if (busy && !(flying() && id === 'stoop')) f.yaw += turnTo(f.yaw, f.way) * damp(9, dt);
      const sure = id && f.move ? (f.move.sure ?? 0.25) : 0;

      if (stage === 'asleep') {
        if (home < 1) {
          // Nobody there any more. Back up to her rail, and one can see her go.
          home = Math.min(1, home + dt / 2.6);
          const q = ease(home);
          f.at.set(mix(from.x, perch.x, q), f.at.y, mix(from.z, perch.z, q));
          high = mix(from.y - f.floor, perch.y - f.floor, q) + Math.sin(home * Math.PI) * 1.5;
          act = 'fly';
          f.yaw += turnTo(f.yaw, Math.atan2(perch.x - from.x, perch.z - from.z)) * damp(5, dt);
        } else {
          f.at.set(perch.x, f.at.y, perch.z);
          high = perch.y - f.floor;
          act = 'sleep';
          f.yaw += turnTo(f.yaw, Math.atan2(mid.at.x - perch.x, mid.at.z - perch.z)) * (time < 1 ? 1 : damp(4, dt));
        }
        roost.copy(f.at).y = f.floor + high;
      } else if (stage === 'wakes') {
        const j = clamp((k - 0.25) / 0.7);
        act = k < 0.25 ? 'alert' : j < 1 ? 'fly' : 'cry';
        f.at.lerpVectors(roost, mid.at, ease(j)).y = f.floor;
        high = mix(roost.y - f.floor, 0, j * j) + Math.sin(j * Math.PI) * 1.5;
      } else if (stage === 'waits') {
        act = 'bow';
        want.neck = 0.35;
      } else if (id === 'stoop' && busy) {
        // Over you, and wide, and then narrow.
        const j = clamp((t - (dur - sure)) / sure);
        if (warn && j <= 0) {
          act = 'loom';
          const q = ease(clamp(t / (dur - sure) / 0.8));
          v.lerpVectors(from, f.aim, q);
          f.at.set(v.x, f.at.y, v.z);
          high = mix(wasHigh, 7.2, q);
          f.yaw += turnTo(f.yaw, Math.atan2(f.hero.pos.x - from.x, f.hero.pos.z - from.z)) * damp(3, dt);
          f.way = f.yaw;
        } else {
          act = 'stoop';
          f.at.set(f.aim.x, f.at.y, f.aim.z);
          high = warn ? 7.2 * (1 - j * j) : 0;
        }
      } else if (id === 'pass' && busy) {
        const q = blow ? k : 0;
        act = 'fly';
        out = blow ? 20 * k : -1.2 * p;
        high = warn ? mix(wasHigh, 3.4, p) : q < 0.3 ? mix(3.4, 1, ease(q / 0.3)) : q < 0.75 ? 1 : mix(1, 5, ease((q - 0.75) / 0.25));
        want.open = 1;
        want.neck = blow ? 0.5 : -0.2;
      } else if (id === 'gust' && (busy || stuck)) {
        act = 'loom';
        const q = ease(clamp(k * 1.5));
        if (warn) f.at.lerpVectors(v.set(from.x, 0, from.z), mid.at, q).y = f.floor;
        up = warn ? 4.2 + 1.4 * q : blow ? 3.4 : 5;
        climb = blow ? 14 : 4;
      } else if (id === 'drop' && busy) {
        // Up among the cords, with her back to you, sawing.
        act = 'loom';
        v.set(f.aim.x, 0, f.aim.z).sub(from).setY(0);
        up = 9;
        climb = 4;
        want.open = 0.5 + 0.5 * Math.sin(time * 16);
        want.neck = -0.5;
      } else if (id === 'snip' || id === 'snap') {
        if (warn) {
          act = 'alert';
          want.open = 1.1 * p;
          want.neck = -0.25;
          out = -0.5 * p;
        } else if (blow) {
          act = 'stuck';
          [want.neck, want.nod, want.open, out, quick] = [0.7, -0.8, 0, 1.7, 30];
        } else if (stuck) {
          // Through the board, and it won't come out.
          if (k < 0.8) act = 'stuck';
          [want.neck, want.nod, out] = k < 0.8 ? [0.7, -0.8, 1.5] : [0, 0, 0];
        }
      } else if (id === 'shear' && (busy || stuck)) {
        const a = warn ? 78 * p : blow ? mix(78, -78, k) : mix(-78, 0, ease(k));
        yaw = f.yaw + (a * Math.PI) / 180;
        [want.neck, want.nod] = [0.62, -0.5];
        want.open = warn ? 0.9 * p : blow ? 0.9 : 0.1;
        out = blow ? 0.5 : 0;
      } else if (id === 'buffet' && (busy || stuck)) {
        act = warn ? 'bow' : 'alert';
        out = warn ? -0.4 * p : 0;
      } else if (id === 'cut' && (busy || stuck)) {
        if (warn) {
          // Whets them on the boards, one side and then the other.
          [want.neck, want.nod, want.open] = [1 + 0.12 * Math.sin(time * 15), 0.3, 0.25];
          yaw = f.yaw + 0.25 * Math.sin(time * 7.5) * (1 - p * 0.6);
          if (f.rand() < dt * 34) game.fx.burst('spark', v.copy(skull.position).setY(f.floor + 0.15), { count: 2, speed: 4 });
        } else if (blow) {
          [want.neck, want.open, quick] = [0.7, 0, 30];
          out = 8 * ease(k);
        } else if (k < 0.8) [act, want.neck, want.nod] = ['stuck', 0.7, -0.8];
      }
      if (stuck && id === 'stoop') {
        up = 0;
        [want.neck, want.nod] = k < 0.8 ? [0.8, -1] : [0, 0];
        act = k < 0.8 ? 'stuck' : 'alert';
        at = 0.6;
      }
      if (stage === 'down') {
        act = high < 0.6 ? 'stuck' : 'stagger';
        at = 0.4 + 0.4 * k;
        // Her head comes down with the rest of her: that is where to strike, so it has to be in the picture.
        [want.neck, want.nod] = act === 'stuck' ? [0.55, 0.3] : [2, -0.35];
        climb = 6;
      }
      // Somebody has gone down into the gallery: she bends down and looks.
      if (stage === 'roam' && high < 0.6 && f.hero.pos.y < f.floor - 1.6) [act, want.neck, want.nod] = ['bow', 0.5, 0.1];
      if (stage === 'turns') {
        act = 'cry';
        climb = 2;
      }
      if (lost) {
        // Her head goes down, and the umbrella goes up.
        act = stage === 'settles' ? 'bow' : k < 0.5 && stage === 'ends' ? 'stagger' : 'bow';
        climb = 3;
        // Then she has had enough of it, and goes back up to her rail to sleep: nobody is left bowing to an empty room.
        if (stage !== 'over' || t < 2.2) from.copy(f.at);
        else {
          const j = clamp((t - 2.2) / 2.6),
            q = ease(j);
          f.at.set(mix(from.x, perch.x, q), f.at.y, mix(from.z, perch.z, q));
          high = mix(0, perch.y - f.floor, q) + Math.sin(j * Math.PI) * 1.5;
          f.yaw += turnTo(f.yaw, Math.atan2(...(j < 1 ? [perch.x - from.x, perch.z - from.z] : [mid.at.x - perch.x, mid.at.z - perch.z]) as [number, number])) * damp(4, dt);
          act = j < 1 ? 'fly' : 'sleep';
        }
      }

      // The red one. It has her, and it has something heavy on the other end.
      if (cut >= 0) {
        const c0 = cut;
        cut += dt;
        if (cut < 0.9) {
          const q = ease(cut / 0.9);
          f.at.lerpVectors(from, mid.at, q).y = f.floor;
          high = Math.sin(q * Math.PI) * 4.6;
          act = 'held';
          out = 0;
        }
        const want = f.floor + 0.05,
          j = clamp((cut - 0.25) / 0.75);
        const bounce = clamp((cut - 1) / 0.55);
        chandelier.node.position.y = mix(top.y, want, j * j) + 0.78 * Math.sin(bounce * Math.PI);
        chandelier.node.rotation.y = j * 1.9 + bounce * 0.65;
        chandelier.node.rotation.z = 0.22 * Math.sin(bounce * Math.PI);
        if (c0 < 1.55 && cut >= 1.55) game.sound.play('clink', mid.at, { pitch: 0.6 });
        if (c0 < 1 && cut >= 1) {
          f.shake(1);
          game.hitstop(0.12);
          game.fx.burst('dust', mid.at, { count: 30, speed: 7 });
          game.fx.burst('lint', v.copy(mid.at).setY(f.floor + 1.5), { count: 30, speed: 8 });
          game.sound.play('crate-smash', mid.at);
          game.fx.burst('feather', v, { count: 24, speed: 9, color: 0x563667 });
          game.fx.burst('ring', mid.at, { size: 6, color: 0xffda87 });
          if (f.on) f.wound(110);
        }
      }

      const flat = !(busy && (id === 'stoop' || id === 'pass')) && !(stage === 'over' && t >= 2.2) && stage !== 'asleep' && stage !== 'wakes' && !(cut >= 0 && cut < 0.9);
      if (flat) high += clamp((up - high) * damp(climb, dt) * 1.4, -14 * dt, 14 * dt);
      if (high < 0.04 && up === 0) high = 0;
      lunge = blow && (id === 'cut' || id === 'pass') ? out : lunge + (out - lunge) * damp(blow ? 34 : 9, dt);
      const ground = high < 0.2 || act === 'sleep';
      pos.set(f.at.x + Math.sin(f.way) * lunge, f.floor + high, f.at.z + Math.cos(f.way) * lunge);
      if (!ground && act === 'idle') act = 'fly';
      she.s.look = lost || stage === 'asleep' ? null : v.copy(f.hero.pos).setY(f.hero.pos.y + 1).clone();
      heat += ((id === 'cut' && busy ? 0.75 : 0) - heat) * damp(6, dt);
      she.rig.skin.uniforms.uHeat.value = heat;
      if (seen !== stage + id) seen = stage + id;
      she.step(dt, pos, yaw, ground, act, at, want, quick);
      core3.position.copy(pos).y += ground ? 1.4 : 1.7;
      core3.updateMatrixWorld();
      skull.position.setFromMatrixPosition(she.head.matrixWorld);
      skull.updateMatrixWorld();

      /* what hangs, and what doesn't any more */
      chandelier.node.position.set(mid.at.x, cut < 0 ? top.y : chandelier.node.position.y, mid.at.z);
      if (cut < 0) chandelier.node.rotation.set(0, 0.12 * Math.sin(time * 0.5), 0);
      loop.node.visible = tail.node.visible = cut < 0;
      if (cut < 0) {
        const taut = warn && (id === 'stoop' ? Math.hypot(f.aim.x - eye.x, f.aim.z - eye.z) < 2.2 :
          /^(snip|snap|cut)$/.test(id) && snags(f.at, f.way, id === 'cut' ? 9.6 : 4.2, 1.9));
        loop.node.position.copy(eye).y += taut ? p * 0.34 : 0;
        tail.set(cleat, w.copy(loop.node.position).add(v.set(-1.25, 0, 0)), taut ? 0 : 0.4);
      }
      silk.node.visible = weight.node.visible = trailing();
      if (weight.node.visible) {
        weight.node.position.copy(pos).setY(f.floor + 1.6).x += Math.sin(time * 3) * 0.45;
        silk.set(pos, weight.node.position);
      }
      v.copy(chandelier.node.position).y += 2.6;
      rise.set(v, wheel);
      if (cut >= 0 && cut < 1.2) fall.set(wheel, w.copy(core3.position), 0.4);
      else if (cut < 0) fall.set(wheel, cleat, 0.5);
      fall.node.visible = cut < 1.2;
      rise.node.visible = cut < 1.2;
      for (const q of shelves) {
        if (q.cut >= 0) q.cut += dt;
        const down = q.cut < 0 ? 0 : clamp(q.cut / 0.42) ** 2;
        q.part.node.position.set(q.at.x, mix(q.at.y, f.floor + 0.32, down) + (q.cut < 0 ? 0.03 * Math.sin(time * 1.1 + q.at.x) : 0), q.at.z);
        for (const { x, line } of q.cords) {
          line.node.visible = q.cut < 0;
          if (q.cut < 0) line.set(v.copy(q.part.node.position).add(w.set(x, 0, 0)), w.copy(q.over).setX(q.over.x + x * 0.5));
        }
      }
      const falls = id === 'drop' && busy,
        near = falls ? (blow ? 1 : clamp((t - (dur - 0.45)) / 0.45)) : 0;
      load.node.visible = falls || (id === 'drop' && stuck && k < 0.6);
      if (falls) {
        load.node.position.set(f.aim.x, f.floor + mix(13, 0, near * near), f.aim.z);
        f.omen(f.aim, mix(0.6, 2.1, clamp(k * 1.3)), k);
        if (warn && f.rand() < dt * 26) game.fx.burst('lint', v.copy(f.aim).setY(f.floor + 2 + f.rand() * 2), { count: 1, speed: 0.6 });
      }
      const ringy = blow && (id === 'buffet' || id === 'gust') ? f.move.danger[0] : null;
      if (ringy && ringy.kind === 'ring') wave.set(v.copy(f.at).setY(f.floor), mix(ringy.from, ringy.to, k), ringy.high);
      else wave.hide();
    },
    reset() {
      // Let go of because nobody came back up to her: she isn't gone, she goes.
      home = fights && f.hero.hp > 0 && ring.box.containsPoint(f.hero.pos) ? 0 : 1;
      fights = false;
      aloft = 0;
      if (home) {
        f.at.set(perch.x, f.floor, perch.z);
        high = perch.y - f.floor;
        she.fresh();
        roost.copy(perch);
      } else roost.copy(from.copy(pos));
      cut = -1;
      lunge = felled = heat = 0;
      for (const q of shelves) q.cut = -1;
    },
    dispose() {
      she.dispose();
      away(chandelier, load, loop, weight);
      tail.dispose();
      silk.dispose();
      wave.dispose();
      rise.dispose();
      fall.dispose();
      for (const q of shelves) {
        q.part.node.removeFromParent();
        for (const { line } of q.cords) line.dispose();
      }
      for (const o of [core3, skull]) o.removeFromParent();
    },
  };
}

const plan: BossPlan = {
  id: 'dowager',
  name: 'Dowager Shears',
  flag: '#dowager',
  wants: "She can't abide a thing that hangs loose, and your scarf hangs loose.",
  // A pin or a climb, and which of them isn't known. Neither may be needed.
  owns: ['ladder'],
  // On the boards with her, not in the gallery round them.
  level: 1.6,
  // Her shelves hang two metres over them, and are hers.
  over: 4.6,
  patience: 20,
  wakes: 2.8,
  turns: 1.8,
  ends: 3,
  keeps: 13,
  palette: 'creel',
  phases: [
    {
      says: 'She wants the end of that scarf, and she wants it cut straight.',
      hp: 170,
      rest: 0.45,
      poise: 80,
      daze: 2.4,
      wears: true,
      moves: {
        snip: { does: 'Draws her neck back with the blades open, and shuts them where you were. They go into the board.', tell: 0.85, sure: 0.28, active: 0.14, recover: 3.35, harm: 1, danger: [{ kind: 'lane', long: 4.2, wide: 1.5, high: 2 }], answers: ['away', 'behind'], far: 4.4 },
        shear: { does: 'Lays her neck out to one side and brings it round at the height of a hat.', tell: 0.95, active: 0.34, recover: 3.1, harm: 1, danger: [{ kind: 'sweep', long: 4.4, from: 78, to: -78, thick: 0.6, low: 0.95, high: 2.3 }], answers: ['duck', 'away'], far: 4.4 },
        buffet: { does: 'Goes in behind her wings, and opens them. What was lying on the boards goes off along them in a ridge.', tell: 0.95, active: 0.7, recover: 3.1, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 1.4, to: 11, thick: 0.45, high: 0.6 }], answers: ['jump'], far: 9 },
      },
    },
    {
      says: "She can't do it from down here. She goes up where things hang, and cuts them.",
      hp: 170,
      rest: 0.65,
      moves: {
        stoop: { does: 'Her shadow gets there, and stays with you, and then she comes down it. The blades go in to the pivot.', tell: 1.35, sure: 0.36, active: 0.16, recover: 3.1, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.5, high: 2.4 }], answers: ['away'], weight: 1.5 },
        pass: { does: 'Comes in low along the whole of the round with her blades open.', tell: 1.1, sure: 0.3, active: 1, recover: 0.8, harm: 1, danger: [{ kind: 'lane', long: 20, wide: 2.2, low: 0.92, high: 3.2, grows: true }], answers: ['duck', 'away'], near: 3 },
        drop: { does: 'Saws at a cord above you, and three bobbins come down, or the shelf that you are on.', tell: 1.3, sure: 0.5, active: 0.16, recover: 0.7, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.7, high: 3.2 }], answers: ['away'] },
        gust: { does: 'Stops over the middle and beats down, and the dust goes out along the boards from under her.', tell: 1.1, active: 0.9, recover: 0.7, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 0.5, to: 15, thick: 0.45, high: 0.6 }], answers: ['jump'], far: 15, weight: 0.8 },
      },
    },
    {
      says: 'Her edge has gone and she knows it. She puts another on, there, on the floor, and means to do it once and properly.',
      hp: 250,
      rest: 0.4,
      poise: 95,
      daze: 2.6,
      wears: true,
      moves: {
        cut: { does: 'Whets both blades on the boards until they are red, and goes straight through whatever is in front of her.', tell: 1.5, sure: 0.35, active: 0.28, recover: 2.5, harm: 2, danger: [{ kind: 'lane', long: 9.6, wide: 1.7, high: 2.6 }], answers: ['away'], near: 2.7, far: 9.6, weight: 1.3 },
        snip: { does: 'One.', tell: 0.75, sure: 0.26, active: 0.14, recover: 0.5, harm: 1, danger: [{ kind: 'lane', long: 4.2, wide: 1.5, high: 2 }], answers: ['away', 'behind'], far: 4.4, then: 'snap' },
        snap: { does: 'And two.', tell: 0.62, sure: 0.26, active: 0.14, recover: 2.5, harm: 1, danger: [{ kind: 'lane', long: 4.2, wide: 1.5, high: 2 }], answers: ['away', 'behind'], far: 4.4, only: 'then' },
        shear: { does: 'As before, sooner.', tell: 0.8, active: 0.3, recover: 2.35, harm: 1, danger: [{ kind: 'sweep', long: 4.4, from: 78, to: -78, thick: 0.6, low: 0.95, high: 2.3 }], answers: ['duck', 'away'], far: 4.4 },
        buffet: { does: 'As before, sooner.', tell: 0.8, active: 0.7, recover: 2.35, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 1.4, to: 11, thick: 0.45, high: 0.6 }], answers: ['jump'], far: 9 },
      },
    },
  ],
  make,
  yard(m, mark) {
    m.lathe(0, 0, 0, [[-1, 15], [0, 15], [0, 0]], 24, { tex: 'plank', tint: 0xc08a5c, cell: 4 });
    m.box(0, -3.4, 3, 44, 1, 50, { tex: 'plank', tint: 0x8d6a4c, cell: 6 });
    // From the porch, across to the round.
    m.box(0, -1, 21, 4, 1, 13, { tex: 'plank', tint: 0xa87a54, cell: 4 });
    m.box(-15.2, -2.4, 0, 0.5, 4.6, 0.5, { tex: 'plank', tint: 0x6e4a34, cell: 4 });
    m.box(16.6, -2.4, 0, 0.6, 12, 0.6, { tex: 'plank', tint: 0x6e4a34, cell: 4 });
    m.box(16.6, 9.4, 0, 0.5, 0.4, 14, { tex: 'plank', tint: 0x6e4a34, cell: 4 });
    // Back up from below.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.box(s * (16 + i * 1.2), -2.4, 6, 1.2, 1.9 - i * 0.5, 4, { tex: 'plank', tint: 0xa87a54, cell: 4 });
    mark('dowager.floor', 0, 0, 0, 0);
    mark('dowager.perch', 16.6, 9.9, 0, -Math.PI / 2);
    for (const [x, z] of [[0, -11], [9.4, 8], [-9.4, 8]]) mark('dowager.shelf', x, 2, z), mark('dowager.cord', x, 23, z);
    mark('dowager.chandelier', 0, 11.6, 0);
    mark('dowager.red', -1.4, 23, 0);
    mark('dowager.red', -15, 2.4, 0);
  },
  /** On her rail, with her head under her wing. */
  async after(r) {
    const she = await her(r),
      { at, yaw } = r.has('dowager.perch') ? r.mark('dowager.perch') : middle(r, 'dowager'),
      e: Entity = {
        ...thing('scenery', new T.Group(), [], at.clone()),
        name: 'dowager',
        radius: 1,
        height: 3,
        update(dt) {
          she.step(dt, at, yaw, true, 'sleep', 0, {});
        },
      };
    r.off(() => she.dispose());
    const h = hoop(r.m);
    h.node.position.copy(middle(r, 'dowager').at);
    return r.add(e);
  },
};
export default plan;
