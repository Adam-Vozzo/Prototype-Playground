/**
 * Dam Tinea, mother of everything here that chews. She wants the dark, and she goes for whatever is still alight.
 *
 * Arena: a level round, 16 m from middle to edge, 14 m of air over it.
 *   'tinea'    where she sleeps, her head the way it faces
 *   'sit'      by her head
 *   'lamp' x4  the lights somebody brought. This file puts the lamps there; the room leaves the places free
 * She sleeps until somebody hits her. Put every light out, your own as well, and keep still by her head, and there is no fight.
 * The same will end one: in the dark she can only find what moves. A lamp that you stand beside is a lamp she flies into, and so is a candle that
 * somebody has stood there for her (the Candle End). Whichever she is about to hit flares up as she comes. One room before, in the Eaten Hall, lies
 * a lamp she has been into already, with the whole of her printed round it in white.
 */
import * as T from 'three';
import type { Coat } from '../areas/mason';
import { thing } from '../game/registry';
import type { Entity, V3 } from '../game/types';
import { mists, type Mist } from '../look/air';
import { chemistry } from '../sim/elements';
import { scene } from '../story/scenes';
import { snuffer } from '../world/regions/moth/things';
import type { Room } from '../world/types';
import { Wave } from './bits';
import { Under } from './under';
import { clamp, damp, middle, turnTo, type Body, type BossPlan, type Fight, type Ring } from './fight';
import { bodyOf, LIES } from './tinea-body';

const dust = { tex: 'wool', tint: 0xdcd8e4, cell: 99, solid: false } as const satisfies Coat;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k);
/** How far she keeps from the middle. */
const ROUND = 11;

interface Pose {
  up: number;
  pitch: number;
  roll: number;
  liftL: number;
  liftR: number;
  backL: number;
  backR: number;
  /** The outer half of each wing, bent after it. */
  bend: number;
  nod: number;
  look: number;
  /** Feelers: forward and down is positive. */
  comb: number;
}
const REST: Pose = { up: LIES, pitch: 0, roll: 0, liftL: -0.3, liftR: -0.3, backL: 0.75, backR: 0.75, bend: -0.06, nod: 0.12, look: 0, comb: -0.5 };

/** Her, and how she is moved. What she looks like is in tinea-body.ts. */
async function her(ring: Pick<Ring, 'm' | 'breath'>, group: T.Object3D) {
  const she = await bodyOf(ring, group),
    { frame, neck, combs, wings } = she;
  frame.rotation.order = 'YXZ';
  for (const w of wings) for (const o of [w.fore, w.hind]) o.rotation.order = 'YZX';
  const now: Pose = { ...REST };
  return {
    frame,
    neck,
    skin: she.skin,
    mirror: she.mirror,
    burn: she.burn,
    now,
    step(dt: number, at: V3, yaw: number, want: Partial<Pose>, quick: number, breath: number) {
      const d = damp(quick, dt);
      for (const k of Object.keys(now) as (keyof Pose)[]) now[k] += ((want[k] ?? REST[k]) - now[k]) * d;
      frame.position.copy(at).y += now.up;
      frame.rotation.set(-now.pitch, yaw, now.roll);
      frame.scale.set(1 + breath * 0.012, 1 + breath * 0.03, 1);
      neck.rotation.set(now.nod, now.look, 0);
      combs.forEach((o, i) => o.rotation.set(now.comb + breath * 0.05, wings[i].s * 0.1, 0));
      for (const w of wings) {
        const lift = w.s > 0 ? now.liftL : now.liftR,
          back = w.s > 0 ? now.backL : now.backR;
        w.fore.rotation.set(0, w.s * back, w.s * lift);
        w.tip.rotation.z = w.s * now.bend;
        w.hind.rotation.set(0, w.s * back * 0.6, w.s * (lift * 0.86 - 0.05));
      }
      frame.updateMatrixWorld(true);
      she.feel();
    },
    dispose() {
      frame.removeFromParent();
      frame.traverse((o) => o instanceof T.Mesh && o.geometry.dispose());
    },
  };
}

async function make(f: Fight): Promise<Body> {
  const { ring, game } = f,
    { m } = ring,
    home = middle(ring, 'tinea'),
    sit = ring.has('sit') ? ring.mark('sit').at : home.at.clone().add(new T.Vector3(Math.sin(home.yaw) * 5, 0, Math.cos(home.yaw) * 5)),
    lamps: ReturnType<typeof snuffer>[] = [];
  for (const q of ring.marks('lamp')) {
    lamps.push(snuffer(ring as unknown as Room, q, true, () => undefined));
    await ring.breath?.();
  }
  // Last of what takes time: nothing of her is in the picture if the room goes before she is done.
  const she = await her(ring, game.scene as unknown as T.Object3D),
    wave = new Wave(m, dust),
    under = new Under(game),
    air: Mist = { box: new T.Box3().setFromCenterAndSize(home.at.clone().setY(home.at.y + 5), new T.Vector3(46, 14, 46)), color: new T.Color(0xc9cbdc), amount: 0 },
    spots = { body: new T.Object3D(), head: new T.Object3D(), tail: new T.Object3D() },
    from = new T.Vector3(),
    pos = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3();
  let time = 0,
    high = 0,
    lunge = 0,
    round = 1,
    /** Somebody has hit her. */
    roused = false,
    /** Seconds that nothing has moved in the dark. */
    calm = 0,
    /** How many lights there were a moment ago, and how long ago she let her breath go because there was one less. */
    were = lamps.length,
    sigh = 9,
    heat = 0,
    thick = 0,
    wasHigh = 0,
    beat = 0,
    crashed: Entity | null = null;
  mists.push(air);
  game.scene.add(...Object.values(spots));
  const amber = new T.Color(0xffc070),
    /** The lamps that are burning, and whatever candle somebody has stood on the floor. */
    lit = (): Entity[] => [...lamps.filter((l) => l.lit), ...game.things.all.filter((e) => e.kind === 'candle' && !e.gone && e.pos.distanceTo(home.at) < 17)],
    top = (l: Entity) => l.pos.y + (l.kind === 'candle' ? 0.3 : 2.75),
    dark = () => !lit().length && !(f.hero as { flame?: boolean }).flame,
    idle = () => f.hero.vel.length() < 0.4,
    flying = () => f.phase === 1,
    /** What there is to be seen in her eyes: the flames of the lamps, the nearest first, or else the hero's own. */
    flames = Array.from({ length: lamps.length + 3 }, () => new T.Vector3()),
    seen = (p: V3) => {
      const all = lit().sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p)).slice(0, flames.length).map((l, i) => flames[i].copy(l.pos).setY(top(l)));
      return all.length || dark() ? all : [w.copy(f.hero.pos).setY(f.hero.pos.y + 1)];
    },
    /** The lamp that stands nearest to a place, if it is as near as that. */
    by = (p: V3, r: number) => lit().sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p)).find((l) => Math.hypot(l.pos.x - p.x, l.pos.z - p.z) < r) ?? null;

  const core = f.part({
    name: 'body',
    on: spots.body,
    radius: 1.5,
    height: 2.6,
    lock: true,
    pogo: true,
    wall: 1.6,
    shade: 2.6,
    struck() {
      calm = 0;
      if (f.stage !== 'asleep') return;
      roused = true;
      return 'hurt';
    },
  });
  core.skin = she.skin;
  core.focus = (o) => o.copy(spots.body.position).setY(Math.min(spots.body.position.y, f.floor + 4.5));
  f.part({ name: 'head', on: spots.head, radius: 0.95, height: 1.7, wall: 0.9, pogo: true, live: () => high < 2, soft: () => (f.open ? 1 : (f.stage === 'warn' && f.t > f.dur * 0.55) || f.stage === 'blow' ? 0.25 : 0.6), struck: () => ((calm = 0), f.stage === 'asleep' ? ((roused = true), 'hurt') : undefined) });
  f.part({ name: 'tail', on: spots.tail, radius: 1.2, height: 2, wall: 1.2, pogo: true, live: () => high < 2, struck: () => ((calm = 0), f.stage === 'asleep' ? ((roused = true), 'hurt') : undefined) });

  /** She has woken by herself, in the dark, with company. */
  const wakes = () => {
    f.settle();
    if ('plan' in ring) void scene(ring as unknown as Room, 'tinea.wakes', { who: { entity: core, settle: async () => core } }).play();
  };

  /** Goes up as she comes for it: that one, and not you. */
  const flares = (l: Entity, k: number, dt: number) => {
    const { strokes } = chemistry(game);
    v.copy(l.pos).setY(top(l));
    strokes.card(v, 1.6 + 3.4 * k + 0.25 * Math.sin(time * 31), 'halo', 0, amber, 0.35 + 0.6 * k, 1);
    if (f.rand() < dt * 26 * k) game.fx.burst('spark', v, { count: 1, speed: 2.5 });
  };
  /** Both wings, forward and down over whoever sits by her head. */
  const over = (j: number): Partial<Pose> => ({ liftL: mix(-0.3, 0.42, j), liftR: mix(-0.3, 0.42, j), backL: mix(0.75, -0.5, j), backR: mix(0.75, -0.5, j), bend: mix(-0.06, -0.5, j), nod: mix(0.12, 0.3, j), comb: mix(-0.5, 0.35, j) });
  /** On her face, with everything behind her still up in the air as it was when she came down: so there is room under it for whoever comes to strike. */
  const stuck = (j: number): Partial<Pose> => ({ liftL: 1.22 + 0.1 * j * Math.sin(time * 9), liftR: 1.22 - 0.1 * j * Math.sin(time * 9 + 1), backL: 0.25, backR: 0.25, bend: 0.16 + 0.05 * Math.sin(time * 6), nod: 0.4, comb: 0.5 });

  return {
    core,
    sleeps() {
      const p = f.hero.pos;
      calm = !roused && dark() && idle() && Math.hypot(p.x - sit.x, p.z - sit.z) < 4 ? calm + 1 / 60 : 0;
      if (calm > 6) wakes();
      return !roused;
    },
    /** By a lamp, for the bots: with it between them and the middle of nowhere. */
    stand(out) {
      if (!flying()) return null;
      const l = by(f.hero.pos, 99);
      return l ? out.copy(l.pos).lerp(home.at, 0.11) : null;
    },
    baits: (id) => id === 'dive',
    roam(dt) {
      const p = f.hero.pos;
      if (dark()) {
        // Nothing here to want. She waits for it to move.
        calm = idle() ? calm + dt : Math.max(0, calm - dt * 2);
        if (calm > 3.5) return void f.settle();
        if (flying()) f.yaw += dt * 0.3 * round;
        return calm < 0.4;
      }
      calm = 0;
      if (flying()) {
        const a = Math.atan2(f.at.x - home.at.x, f.at.z - home.at.z) + round * 0.75 * dt;
        v.set(home.at.x + Math.sin(a) * 9, 0, home.at.z + Math.cos(a) * 9).sub(f.at).setY(0);
        const step = Math.min(v.length(), 8 * dt);
        if (step > 1e-4) f.at.addScaledVector(v.normalize(), step);
        f.yaw += turnTo(f.yaw, a + (round * Math.PI) / 2) * damp(3, dt);
        return high > 4;
      }
      const d = f.apart,
        to = Math.atan2(p.x - f.at.x, p.z - f.at.z),
        go = d > 5.6 ? 2.3 : d < 3.6 ? -1.6 : 0;
      f.yaw += clamp(turnTo(f.yaw, to), -2.2 * dt, 2.2 * dt);
      f.at.x += Math.sin(f.yaw) * go * dt;
      f.at.z += Math.cos(f.yaw) * go * dt;
      f.within(f.at, ROUND);
    },
    next(could) {
      if (dark() && could.includes('feel')) return 'feel';
      // In the air she begins with it, and never leaves it out for more than one: it is what brings her down.
      return could.includes('dive') && f.id !== 'dive' ? 'dive' : null;
    },
    warns(id) {
      from.copy(pos);
      wasHigh = high;
      if (id === 'pass') round = -round;
    },
    lands(id) {
      if (id === 'dive' || id === 'flop') {
        f.shake(0.7, f.aim);
        game.fx.burst('dust', id === 'dive' ? f.aim : v.copy(f.at).addScaledVector(w.set(Math.sin(f.way), 0, Math.cos(f.way)), 4), { count: 30, speed: 7 });
      } else if (id === 'beat' || id === 'beat2' || id === 'gust') f.shake(0.35), game.fx.burst('lint', v.copy(f.at).setY(f.floor + 0.5), { count: 26, speed: 8 });
      else if (id === 'feel') game.fx.burst('dust', f.aim, { count: 6, speed: 2 });
      crashed = id === 'dive' ? by(f.aim, 3.4) : null;
    },
    spent(id) {
      if (id === 'dive') {
        f.at.set(f.aim.x, f.at.y, f.aim.z);
        if (crashed) {
          // Straight into it. That is one light less, which is what she wanted.
          game.fx.burst('spark', v.copy(crashed.pos).setY(top(crashed)), { count: 40, speed: 9 });
          game.hitstop(0.14);
          if (crashed.kind === 'candle') crashed.gone = true;
          else crashed.interact?.use(game);
          game.sound.play('crate-smash', crashed.pos);
          f.shake(0.9);
        }
      } else if (id === 'pass') f.within(f.at.set(f.at.x + Math.sin(f.way) * 24, f.at.y, f.at.z + Math.cos(f.way) * 24), ROUND);
      else if (lunge > 0.05) {
        f.within(f.at.set(f.at.x + Math.sin(f.way) * lunge, f.at.y, f.at.z + Math.cos(f.way) * lunge), ROUND);
        lunge = 0;
      }
    },
    turns(phase) {
      from.copy(pos);
      round = f.rand() < 0.5 ? 1 : -1;
      game.fx.burst('dust', v.copy(pos).setY(f.floor + 2), { count: 40, speed: 9 });
      void phase;
    },
    update(dt) {
      time += dt;
      const { stage, id, k, t, dur } = f,
        warn = stage === 'warn',
        blow = stage === 'blow',
        busy = warn || blow,
        spent = stage === 'spent',
        p = ease(clamp(k * 1.4)),
        done = /^(ends|settles|over)$/.test(stage),
        want: Partial<Pose> = {};
      let quick = 7,
        out = 0,
        yaw = f.yaw,
        up = flying() && !done && stage !== 'down' && stage !== 'asleep' ? 5.6 : 0,
        climb = 2.2,
        flap = 0;
      if (crashed && spent && id === 'dive') (crashed = null), f.down(5), f.wound(50);
      if (busy && id !== 'dive') f.yaw += turnTo(f.yaw, f.way) * damp(6, dt);

      // One light less. She lets her breath go, and everything she holds up sinks a little.
      const burn = lit().length;
      if (burn < were && (stage === 'asleep' || stage === 'roam')) {
        sigh = 0;
        f.say('settle', 0.8 + 0.07 * (lamps.length - burn));
        game.fx.burst('lint', v.copy(pos).setY(f.floor + 2.4), { count: 14, speed: 1.2 });
      }
      were = burn;
      sigh += dt;
      if (stage === 'asleep') {
        const j = ease(clamp(calm / 5.5)),
          s = Math.sin(Math.PI * clamp(sigh / 2.6));
        Object.assign(want, over(j));
        want.nod = (want.nod ?? 0) + 0.16 * s;
        want.comb = (want.comb ?? 0) + 0.5 * s;
        want.up = LIES - 0.1 * s;
        quick = 2.2;
        if (j > 0.05 && f.rand() < dt * 9 * j) game.fx.burst('lint', v.copy(f.hero.pos).add(w.set((f.rand() - 0.5) * 3, 2.6, (f.rand() - 0.5) * 3)), { count: 1, speed: 0.25 });
      }

      if (stage === 'wakes') {
        // It takes some time to reach the far end.
        const j = ease(clamp(k * 1.3));
        Object.assign(want, { pitch: 0.25 * j, nod: -0.3 * j, backL: mix(0.75, 0.1, j), backR: mix(0.75, 0.1, j), comb: 0.2 });
        if (k > 0.6) Object.assign(want, { liftL: 0.8, liftR: 0.8 });
      } else if (stage === 'roam' && !flying()) {
        const step = Math.sin(time * 5);
        Object.assign(want, { liftL: 0.12 + 0.06 * step, liftR: 0.12 - 0.06 * step, backL: 0.35, backR: 0.35, nod: -0.05, comb: 0.1 + 0.15 * Math.sin(time * 2.3), roll: 0.03 * step, up: LIES + 0.12 + 0.06 * Math.abs(step) });
      }
      if (/^beat/.test(id) && (busy || spent) && !flying()) {
        if (warn) Object.assign(want, { liftL: 1.25 * p, liftR: 1.25 * p, backL: 0.1, backR: 0.1, bend: 0.25 * p, pitch: 0.2 * p, up: LIES + 0.5 * p, nod: -0.2 });
        else if (blow) (quick = 26), Object.assign(want, { liftL: -0.3, liftR: -0.3, backL: 0, backR: 0, bend: 0.1, pitch: -0.08 });
        else Object.assign(want, { liftL: -0.27, liftR: -0.27, backL: 0.1, backR: 0.1, bend: 0.06, nod: 0.3, comb: 0.3 });
      } else if (id === 'fan' && (busy || spent)) {
        // One of them, flat, all the way round in front, at the height of a hat.
        const a = warn ? 110 * p : blow ? mix(110, -110, k) : mix(-110, 0, ease(k)),
          turn = a * 0.4;
        yaw = f.yaw + (turn * Math.PI) / 180;
        Object.assign(want, { backL: Math.PI / 2 - ((a - turn) * Math.PI) / 180, liftL: spent ? 0 : -0.12, bend: 0, backR: 0.7, liftR: -0.2, roll: busy ? 0.1 : 0, nod: 0.35, comb: -0.6 });
        if (warn && k < 0.3) want.liftL = 0.4;
        quick = blow ? 40 : 8;
      } else if (id === 'feel' && (busy || spent)) {
        const far = clamp(Math.hypot(f.aim.x - f.at.x, f.aim.z - f.at.z) - 5.4, -0.6, 3);
        if (warn) Object.assign(want, { nod: -0.55 * p, comb: -0.7 * p + 0.08 * Math.sin(time * 22), backL: 0.6, backR: 0.6, pitch: 0.12 * p }), (out = far * p * 0.5);
        else if (blow) (quick = 34), Object.assign(want, { nod: 0.5, comb: 0.72, backL: 0.6, backR: 0.6 }), (out = far);
        else Object.assign(want, { nod: 0.42, comb: 0.6 + 0.08 * Math.sin(time * 14), backL: 0.7, backR: 0.7 }), (out = far * (1 - k));
      } else if (id === 'rush' && (busy || spent)) {
        if (warn) Object.assign(want, { up: LIES - 0.12, backL: 1, backR: 1, nod: 0.3, comb: -1, pitch: -0.05, roll: 0.05 * Math.sin(time * 24) * p }), (out = -0.9 * p);
        else if (blow) (quick = 20), Object.assign(want, { up: LIES + 0.2, backL: 1.1, backR: 1.1, nod: 0.45, comb: -1.1 }), (out = mix(-0.9, 5.6, k));
        else Object.assign(want, { nod: 0.4, pitch: -0.1, backL: 0.5, backR: 0.5 });
      } else if (id === 'flop' && (busy || spent)) {
        // Up on her tail, as wide as she goes, and then she simply lies down.
        if (warn) Object.assign(want, { pitch: 1.15 * p, up: LIES + 2.5 * p, liftL: 0.25 * p, liftR: 0.25 * p, backL: -0.2, backR: -0.2, nod: 0.5 * p, comb: 0.4 }), (out = -1.2 * p);
        else if (blow) (quick = 24), Object.assign(want, { pitch: -0.04, liftL: -0.28, liftR: -0.28, backL: -0.3, backR: -0.3, nod: 0.1 }), (out = 3 * k);
        else Object.assign(want, { liftL: -0.28, liftR: -0.28, backL: -0.1, backR: -0.1, nod: 0.3, comb: 0.3 });
      } else if (id === 'dive' && busy) {
        // The shadow finds you, and then so does she. She thought you were the lamp.
        const sure = f.move.sure ?? 0.5,
          j = clamp((t - (dur - sure)) / sure);
        if (warn && j <= 0) {
          const q = ease(clamp(t / (dur - sure) / 0.85));
          v.lerpVectors(from, f.aim, q);
          f.at.set(v.x, f.at.y, v.z);
          high = mix(wasHigh, 7.6, q);
          f.yaw += turnTo(f.yaw, Math.atan2(f.aim.x - from.x, f.aim.z - from.z)) * damp(3, dt);
          f.way = f.yaw;
          flap = 1;
        } else {
          f.at.set(f.aim.x, f.at.y, f.aim.z);
          high = warn ? 7.6 * (1 - j * j) : 0;
          Object.assign(want, { liftL: 0.9, liftR: 0.9, backL: 0.2, backR: 0.2, bend: 0.3, pitch: -0.3 });
          quick = 14;
        }
      } else if (id === 'dive' && spent) Object.assign(want, stuck(1), { roll: 0.05 * Math.sin(time * 9) }), (up = k > 0.85 ? 5.6 : 0);
      else if (id === 'pass' && busy) {
        out = blow ? 24 * k : -2 * p;
        high = warn ? mix(wasHigh, 3, p) : k < 0.2 ? mix(3, 0.5, ease(k / 0.2)) : k < 0.75 ? 0.5 : mix(0.5, 5, ease((k - 0.75) / 0.25));
        Object.assign(want, { liftL: 0.05, liftR: 0.05, backL: 0.1, backR: 0.1, bend: -0.12, nod: 0 });
        flap = warn ? 0.8 : 0;
      } else if (id === 'gust' && (busy || spent)) {
        if (warn) f.at.lerpVectors(v.set(from.x, 0, from.z), home.at, ease(clamp(k * 1.6))).y = f.floor;
        up = warn ? 5 : blow ? 2.6 : 5;
        climb = blow ? 12 : 3;
        if (warn) Object.assign(want, { liftL: 1.2 * p, liftR: 1.2 * p, backL: 0, backR: 0, bend: 0.3 * p, pitch: 0.35 });
        else if (blow) (quick = 26), Object.assign(want, { liftL: -0.9, liftR: -0.9, backL: 0, backR: 0, bend: 0.2, pitch: 0.2 });
        else flap = 1;
      }
      if (stage === 'down') {
        climb = 9;
        const j = Math.sin(time * 7) * (1 - k);
        Object.assign(want, stuck(j), { roll: 0.12 * j });
      }
      // Beats itself free, over the head of whoever was striking.
      if (stage === 'turns' && flying()) {
        // Up, and the first thing she sees from there is the nearest lamp.
        const l = by(pos, 99);
        if (l) flares(l, 0.6 * Math.sin(Math.PI * k), dt);
      }
      if (stage === 'turns') Object.assign(want, { liftL: 1.2 + 0.26 * Math.sin(time * 26), liftR: 1.2 + 0.26 * Math.sin(time * 26 + 0.4), backL: 0.3, backR: 0.3, pitch: 0.3, nod: -0.3 }), (quick = 20), (climb = 1.6);
      if (flying() && stage === 'roam') flap = dark() ? 0.6 : 1;
      if (flap) {
        beat += dt * 7.5;
        const s = Math.sin(beat);
        Object.assign(want, { liftL: 0.2 + 0.65 * s * flap, liftR: 0.2 + 0.65 * s * flap, bend: 0.4 * Math.sin(beat - 0.9) * flap, backL: 0.1, backR: 0.1, pitch: 0.12, comb: -0.2 });
        quick = 18;
      }
      if (stage === 'roam' && calm > 0.6 && !flying()) Object.assign(want, over(ease(clamp((calm - 0.6) / 2.6)))), (quick = 2.6);
      if (done) {
        // Over her head with both of them.
        climb = 3;
        const j = stage === 'over' ? 1 : ease(clamp(k * 1.6));
        Object.assign(want, { nod: 0.3, comb: -0.9, backL: mix(0.3, 0.75, j), backR: mix(0.3, 0.75, j) });
        if (stage !== 'over' && j < 1) {
          const [x, z] = aside(home);
          f.at.x += (x - f.at.x) * damp(1.2, dt);
          f.at.z += (z - f.at.z) * damp(1.2, dt);
          f.yaw += turnTo(f.yaw, home.yaw) * damp(1.4, dt);
          yaw = f.yaw;
        }
      }

      if (!(busy && (id === 'dive' || id === 'pass')) && stage !== 'asleep') high += clamp((up - high) * damp(climb, dt) * 1.4, -13 * dt, 9 * dt);
      if (high < 0.04 && !up) high = 0;
      lunge = blow ? out : lunge + (out - lunge) * damp(10, dt);
      pos.set(f.at.x + Math.sin(f.way) * lunge, f.floor + high, f.at.z + Math.cos(f.way) * lunge);
      // Looks at you, or in the dark at nothing.
      if (stage === 'roam' && !dark()) want.look = clamp(turnTo(yaw, Math.atan2(f.hero.pos.x - pos.x, f.hero.pos.z - pos.z)), -0.7, 0.7);
      // Not charred, as iron and wood are when they mean it: hair that glows in flecks is a pattern. It is her underside, and she shows it.
      heat += ((id === 'flop' && busy ? 1 : 0) - heat) * damp(6, dt);
      she.burn(heat * (0.9 + 0.1 * Math.sin(time * 14)));
      she.step(dt, pos, yaw, want, quick, Math.sin(time * (f.on ? 1.7 : 0.42)));
      she.mirror(seen(spots.head.position), game.camera.position);
      for (const [o, z, y] of [[spots.body, 0.5, 0.1], [spots.head, 3, 0], [spots.tail, -2.6, -0.2]] as const) {
        o.position.set(0, y, z).applyMatrix4(she.frame.matrixWorld);
        o.updateMatrixWorld();
      }

      /* the dust that comes off her. Over the place where she is about to be, her wings keep it away */
      const falls = busy && id === 'dive',
        lamp = falls && warn ? by(f.aim, 3.4) : null;
      if (lamp) flares(lamp, ease(k), dt);
      if (falls) under.set(v.copy(f.aim).setY(f.floor), mix(1.5, 2.6, ease(clamp(k * 1.7 + (blow ? 1 : 0)))), blow ? 1 : Math.max(0.02, k));
      else under.hide();
      const wantThick = done || stage === 'asleep' || stage === 'lost' ? 0 : f.phase === 1 ? (falls ? 0.03 : 0.075) : f.phase === 2 ? 0.035 : 0;
      thick += (wantThick - thick) * damp(falls ? 2.6 : 0.9, dt);
      air.amount = thick;
      if (f.on && flying() && f.rand() < dt * 14 && !falls) game.fx.burst('lint', v.copy(pos).add(w.set((f.rand() - 0.5) * 9, 0.5, (f.rand() - 0.5) * 4)), { count: 1, speed: 0.6 });
      const ringy = blow && /^(beat|beat2|gust)$/.test(id) ? f.move.danger[0] : null;
      if (ringy && ringy.kind === 'ring') wave.set(v.copy(f.at).setY(f.floor), mix(ringy.from, ringy.to, k), ringy.high);
      else wave.hide();
    },
    reset() {
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      high = lunge = heat = calm = 0;
      roused = false;
      were = lamps.length;
      crashed = null;
      for (const l of lamps) if (!l.lit) (l as Entity).interact?.use(game);
    },
    dispose() {
      she.dispose();
      wave.dispose();
      under.dispose();
      if (mists.includes(air)) mists.splice(mists.indexOf(air), 1);
      for (const o of Object.values(spots)) o.removeFromParent();
    },
  };
}
/** Where she lies when she has moved over. */
const aside = ({ at, yaw }: { at: V3; yaw: number }): [number, number] => [at.x + Math.cos(yaw) * 6.5, at.z - Math.sin(yaw) * 6.5];

const beat = { active: 0.9, harm: 1 as const, danger: [{ kind: 'ring' as const, on: 'it' as const, from: 2.6, to: 15, thick: 0.5, high: 0.6 }], answers: ['jump' as const], far: 13 },
  fan = { active: 0.5, harm: 1 as const, danger: [{ kind: 'sweep' as const, long: 8, from: 110, to: -110, thick: 0.9, low: 0.95, high: 2.6 }], answers: ['duck' as const, 'away' as const], far: 8 },
  feel = { active: 0.16, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'aim' as const, r: 1.2, high: 2.2 }], answers: ['away' as const], far: 8 };
const plan: BossPlan = {
  id: 'tinea',
  name: 'Dam Tinea',
  flag: '#tinea',
  wants: 'She wants the dark, and somebody has brought lamps.',
  owns: ['ladder'],
  // Her own, and other people's. They only want the light.
  among: ['moth'],
  wakes: 3,
  turns: 1.8,
  keeps: 17,
  ends: 3.4,
  palette: 'moth',
  phases: [
    {
      says: 'She was asleep, and somebody has hit her.',
      hp: 200,
      rest: 0.8,
      moves: {
        beat: { ...beat, does: 'Puts both wings up as far as they go, and claps them on the floor. What was lying on it goes out in a ridge.', tell: 1.1, recover: 1.6 },
        fan: { ...fan, does: 'Draws one wing back, and brings it all the way round, flat, at the height of a hat.', tell: 1.15, recover: 1.5 },
        feel: { ...feel, does: 'Up go the feelers, and down where you were.', tell: 0.95, sure: 0.34, recover: 1.2 },
        rush: { does: 'Folds everything back and comes at you on six legs, like a sofa.', tell: 1, sure: 0.36, active: 0.6, recover: 1.7, harm: 1, danger: [{ kind: 'lane', long: 9.4, wide: 3.4, high: 3, grows: true }], answers: ['away'], near: 4.6, far: 9.4 },
      },
    },
    {
      says: 'Nobody can see anything for dust, herself among them. She goes for what is lit.',
      hp: 180,
      rest: 0.7,
      moves: {
        dive: { does: 'Her shadow comes to where you are, and then she does. If there is a lamp beside you, or a candle, she gets that.', tell: 1.6, sure: 0.62, active: 0.18, recover: 2.8, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 2.5, high: 2.6 }], answers: ['away'], weight: 2.4 },
        pass: { does: 'Comes over low, from one side of the round to the other, with everything spread.', tell: 1.3, sure: 0.3, active: 1.1, recover: 0.7, harm: 1, danger: [{ kind: 'lane', long: 24, wide: 11, low: 0.95, high: 3.4, grows: true }], answers: ['duck'], near: 4 },
        gust: { does: 'Stops over the middle and beats down once, with both.', tell: 1.2, active: 0.95, recover: 0.8, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 0.5, to: 16, thick: 0.5, high: 0.6 }], answers: ['jump'], far: 16, weight: 0.8 },
      },
    },
    {
      says: 'She is too tired to fly and too cross to stop. She would like to lie down, and you are where.',
      hp: 220,
      rest: 0.7,
      moves: {
        flop: { does: 'Gets up on her tail, as wide as a barn, red underneath, and falls flat on her face.', tell: 1.7, sure: 0.4, active: 0.24, recover: 2.6, harm: 2, danger: [{ kind: 'lane', long: 8, wide: 5, high: 4 }], answers: ['away', 'behind'], far: 8, weight: 1.3 },
        beat: { ...beat, does: 'Claps,', tell: 0.9, recover: 0.5, then: 'beat2' },
        beat2: { ...beat, does: 'and again.', tell: 0.85, recover: 1.5, only: 'then' },
        fan: { ...fan, does: 'As before, sooner.', tell: 0.95, recover: 1.3 },
        feel: { ...feel, does: 'As before, sooner.', tell: 0.8, sure: 0.32, recover: 1 },
      },
    },
  ],
  make,
  yard(m, mark) {
    m.box(0, -1, 3, 44, 1, 50, { tex: 'quilt', tint: 0xb4bbc8, cell: 6, solid: 'cloth' });
    mark('tinea', 0, 0, 0, 0.6);
    mark('sit', 4.6, 0, 6.4);
    for (const [x, z] of [[10, -9], [-10, -9], [-10, 9], [10, 9]]) mark('lamp', x, 0, z);
  },
  /** She has moved over. */
  async after(r) {
    const she = await her(r, r.game.scene as unknown as T.Object3D),
      home = middle(r, 'tinea'),
      [x, z] = aside(home),
      at = home.at.clone().set(x, home.at.y, z);
    let t = 0;
    r.off(() => she.dispose());
    return r.add({
      ...(thing('scenery', new T.Group(), [], at) as Entity),
      name: 'tinea',
      radius: 1.6,
      height: 2.6,
      update(dt: number) {
        t += dt;
        she.step(dt, at, home.yaw, {}, 8, Math.sin(t * 0.42));
      },
    });
  },
};
export default plan;
