/**
 * The Carder. A combing engine that thinks you are tangled. It stands on a turntable, and won't be told.
 *
 * Arena: 14 m of flat floor round the mark 'carder', open above to where its flue goes out. Walls it can throw wool at do no harm.
 *   'carder'  the middle of it, turned to face the way in
 */
import * as T from 'three';
import type { Coat, Mason } from '../areas/mason';
import { thing } from '../game/registry';
import type { Entity, V3 } from '../game/types';
import { away, cog, limb, piece, pinsIn, Wave } from './bits';
import { clamp, damp, turnTo, type Body, type BossPlan, type Fight } from './fight';

const iron = { tex: 'iron', tint: 0x8d8996, cell: 99, solid: false } as const satisfies Coat,
  dull = { tex: 'iron', tint: 0x6b6774, cell: 99, solid: false } as const satisfies Coat,
  brass = { tex: 'iron', tint: 0xd0a04e, cell: 99, solid: false } as const satisfies Coat,
  oak = { tex: 'plank', tint: 0x8d5f44, cell: 99, solid: false } as const satisfies Coat,
  wire = { tex: 'wire', tint: 0xa8a4b4, cell: 99, solid: false } as const satisfies Coat,
  wool = { tex: 'wool', tint: 0xf0ead8, cell: 99, solid: false } as const satisfies Coat,
  red = { tex: 'plain', tint: 0xff4a26, cell: 99, solid: false, glow: 1 } as const;
const L1 = 3.6,
  L2 = 4.1,
  /** Where an arm is hung, and how high the drum. */
  SHOULDER = [2.15, 2.35, 0.2] as const,
  DRUM = 2.15;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k);

/** Every loose piece of it, standing at the origin. Used by the fight, and by what is left standing afterwards. */
function engine(m: Mason) {
  const drum = (r: number, long: number, coat: Coat) => {
    // Along x, with a rim at either end.
    const n = 14,
      p = (i: number, x: number, q = r): [number, number, number] => [x, Math.cos((i * Math.PI * 2) / n) * q, Math.sin((i * Math.PI * 2) / n) * q];
    for (let i = 0; i < n; i++) m.quad(p(i, -long / 2), p(i, long / 2), p(i + 1, long / 2), p(i + 1, -long / 2), coat, [[0, i / 4], [2, i / 4], [2, (i + 1) / 4], [0, (i + 1) / 4]]);
    for (const s of [-1, 1]) {
      const ring = Array.from({ length: n }, (_, i) => p(i, (s * long) / 2));
      m.poly(s > 0 ? ring.reverse() : ring, dull);
    }
  };
  const base = piece(m, () => {
      m.lathe(0, 0, 0, [[0, 2.75], [0.22, 2.75], [0.5, 2.3]], 16, dull);
      for (let i = 0; i < 10; i++) m.at(0, 0, 0, i * 0.628, () => m.box(0, 0.22, 2.5, 0.22, 0.14, 0.22, brass));
    }),
    frame = piece(m, () => {
      for (const s of [-1, 1]) {
        m.box(s * 1.72, 0.5, 0, 0.36, 3.5, 2.7, oak);
        m.box(s * 1.72, 3.7, 0, 0.5, 0.4, 3, dull);
        m.box(s * 1.72, 0.5, 1.45, 0.5, 2, 0.24, dull);
        m.bar([s * 1.5, 0.6, -1.3], [s * 1.5, 3.7, 1.2], 0.09, iron, 6);
      }
      // The hood, its brow, and the flue that carries off what it has combed.
      m.box(0, 4, -0.3, 3.9, 0.36, 2.6, oak);
      m.box(0, 3.35, 1.42, 3.3, 0.72, 0.3, dull);
      m.lathe(0, 4.3, -0.5, [[0, 1.2], [0.7, 0.8], [1.2, 0.75], [24, 0.75]], 10, iron, false);
      for (const y of [6.2, 10, 14, 18]) m.lathe(0, y, -0.5, [[0, 0.75], [0, 0.9], [0.3, 0.9], [0.3, 0.75]], 10, dull, false);
      m.box(0, 0.5, -1.4, 2.6, 1.1, 0.4, oak);
    }),
    // It has one window, to see how the work is coming on.
    eye = piece(m, () => {
      m.lathe(0, 0, 0, [[-0.4, 0.44], [0.4, 0.44]], 14, brass);
      m.poly(Array.from({ length: 14 }, (_, i) => [Math.cos(i * 0.4488) * 0.33, 0, Math.sin(i * 0.4488) * 0.33] as [number, number, number]).map(([x, , z]) => [x, 0.42, -z]), { tex: 'plain', tint: 0xffd98a, cell: 99, solid: false, glow: 1 });
    }),
    big = piece(m, () => drum(1.4, 2.96, wire)),
    lick = piece(m, () => drum(0.55, 2.96, wire)),
    fancy = piece(m, () => drum(0.42, 2.96, wool)),
    glow = piece(m, () => m.box(0, -0.16, 0, 2.8, 0.32, 0.06, red)),
    gears = [0, 1, 2].map((i) => piece(m, () => (cog(m, i === 2 ? 0.95 : 0.78, 0.3, i === 2 ? 11 : 9, brass), m.at(0, 0, 0, 0, () => m.box(0, -0.14, 0, 0.28, 0.28, 0.6, dull))))),
    arms = [0, 1].map(() => ({
      one: piece(m, () => {
        m.box(0, -0.17, L1 / 2, 0.34, 0.34, L1, oak);
        for (const z of [0.4, L1 - 0.3]) m.box(0, -0.22, z, 0.44, 0.44, 0.24, dull);
      }),
      two: piece(m, () => {
        m.box(0, -0.13, L2 / 2, 0.26, 0.26, L2, oak);
        m.box(0, -0.24, 0, 0.5, 0.48, 0.4, brass);
      }),
      comb: piece(m, () => {
        m.box(0, 0, 0, 2.5, 0.34, 0.4, oak);
        m.box(0, 0.34, 0, 2.1, 0.12, 0.3, dull);
        for (let i = 0; i < 12; i++) m.bar([-1.15 + i * 0.21, 0, 0], [-1.15 + i * 0.21, -0.85, 0.12], 0.055, { ...iron, tint: 0xd8d6e0 }, 4, 0.012);
      }),
    })),
    thin = arms.flatMap((a) => [a.one, a.two, a.comb]),
    all = [base, frame, eye, big, lick, fancy, glow, ...gears, ...thin];
  // They come between the camera and the hero all the time.
  for (const p of thin) p.skin.uniforms.uThin.value = 1;
  return { base, frame, eye, big, lick, fancy, glow, gears, arms, all };
}
type Engine = ReturnType<typeof engine>;
/** What of it is as good as a wall once it has stopped: nobody walks through the rollers then, and no picture is taken from in between them. */
const block = (m: Mason) => {
  const part = m.part(() => {
    // Round, and well inside the 2.3 m it kept people off at: whoever struck the last blow stands outside.
    m.lathe(0, 0, 0, [[0, 2.05], [4.4, 2.05], [4.45, 0.02]], 12, { ...oak, solid: 'wood' });
    m.box(0, 4.45, -0.5, 1.6, 16, 1.6, { ...iron, solid: 'metal' });
  }, true);
  part.node.visible = false;
  return part;
};

/** Where the pieces that turn with it go. */
function stand(e: Engine, at: V3, yaw: number, roll: number, shake: number, peer: number) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    put = (o: T.Object3D, x: number, y: number, z: number) => {
      o.position.set(at.x + x * c + z * s + (Math.random() - 0.5) * shake, at.y + y + (Math.random() - 0.5) * shake, at.z - x * s + z * c);
      o.rotation.set(0, yaw, 0, 'YXZ');
    };
  put(e.base.node, 0, 0, 0);
  put(e.frame.node, 0, 0, 0);
  put(e.eye.node, 0.5, 4.1, 1.35);
  e.eye.node.rotation.set(Math.PI / 2 + 0.25 + peer * 0.3, yaw + peer * 0.4, 0, 'YXZ');
  put(e.big.node, 0, DRUM, 0);
  e.big.node.rotation.x = roll;
  put(e.lick.node, 0, 1.15, 1.45);
  e.lick.node.rotation.x = -roll * 2.4;
  put(e.fancy.node, 0, 3.72, 0.55);
  e.fancy.node.rotation.x = -roll * 3;
  put(e.glow.node, 0, 1.78, 1.36);
  e.gears.forEach((g, i) => {
    if (i < 2) put(g.node, (i ? -1 : 1) * SHOULDER[0], SHOULDER[1], SHOULDER[2]);
    else put(g.node, 0, 2.1, -1.72);
    if (i < 2) g.node.rotation.y = yaw + Math.PI / 2;
  });
}

function make(f: Fight): Body {
  const { ring, game } = f,
    { m } = ring,
    home = ring.mark('carder'),
    e = engine(m),
    wave = new Wave(m, wool),
    bale = piece(m, () => {
      m.lathe(0, 0, 0, [[-1, 0.5], [-0.9, 0.62], [0.9, 0.62], [1, 0.5]], 10, wool);
    }),
    mid = new T.Object3D(),
    hold = [0, 1, 2].map(() => new T.Object3D()),
    /** Of each wheel: seconds it is still jammed for, how fast it turns, how far round it is. And the arm: is it gone? */
    wheel = [0, 1, 2].map(() => ({ jam: 0, spin: 0, turn: 0, off: false })),
    hand = [0, 1].map(() => ({ at: new T.Vector3(), tip: 0 })),
    v = new T.Vector3(),
    w = new T.Vector3(),
    pole = new T.Vector3(),
    fwd = new T.Vector3(),
    left = new T.Vector3(),
    still = block(m);
  // While it moves it keeps people off by itself (`wall`, below).
  still.mover!.solid = false;
  m.place(still, 0, 0, 0);
  let arm = 0,
    /** Have both its hands been in the picture, and its eye? Until then it goes on turning over, and lifts neither. */
    met = false,
    shown = 0,
    stood = false,
    last = 0,
    roll = 0,
    pace = 1,
    heat = 0,
    time = 0,
    fresh = true;
  game.scene.add(mid, ...hold);
  bale.node.visible = false;
  const dirs = (yaw: number) => {
    fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
    left.set(Math.cos(yaw), 0, -Math.sin(yaw));
  };
  const at = (o: V3, on: number, l: number, up: number) => o.copy(f.at).addScaledVector(fwd, on).addScaledVector(left, l).setY(f.floor + up);
  /** In the picture, with nothing in front of it. */
  const inSight = (o: V3) => {
    const { camera, solids } = game;
    if (!solids.sight(camera.position, o)) return false;
    pole.copy(o).project(camera);
    return pole.z < 1 && Math.abs(pole.x) < 0.94 && Math.abs(pole.y) < 0.94;
  };
  const armed = (id: string) => id === 'rake' || id === 'card',
    ready = (i: number) => !wheel[i].off && wheel[i].jam <= 0;

  const trunk = f.part({ name: 'trunk', on: mid, radius: 1.2, height: 4.4, lock: true, wall: 2.3, shade: 3.6, pogo: true, soft: () => 0, struck: () => void (met = true) });
  trunk.skin = e.frame.skin;
  trunk.focus = (o) => at(o, 0, 0, 2.2);
  const gears = [0, 1, 2].map((i) =>
    f.part({
      name: 'gear' + i,
      on: hold[i],
      radius: i === 2 ? 1 : 0.85,
      height: 2.2,
      lock: true,
      live: () => (i === 2 ? f.phase === 2 : !wheel[i].off),
      // While it turns there is nothing to get hold of. A comb with its teeth in the floor holds its own wheel still, a little.
      soft: () => (wheel[i].jam > 0 ? 1 : f.stage === 'spent' && (i === 2 || i === arm) ? 0.45 : 0.08),
      struck(hit) {
        met = true;
        last = i;
        if (hit.kind !== 'pin' || !f.on) return;
        if (wheel[i].jam > 0) {
          // One more holds it longer.
          wheel[i].jam = Math.min(15, wheel[i].jam + 5);
          return 'hurt';
        }
        wheel[i].jam = 8.5;
        f.say('jam');
        game.fx.burst('spark', hit.at, { count: 22, speed: 7 });
        f.shake(0.4);
        f.down(i === 2 ? 4.4 : 3.6);
        f.wound(6);
        return 'hurt';
      },
    }),
  );

  return {
    core: trunk,
    // One comes in behind forty years of rolls, and may stay there as long as one likes.
    sleeps: () => !met,
    pin: () => (f.stage === 'down' ? null : gears
            .filter((g, i) => g.hit && wheel[i].jam <= 0 && (i !== 2 || Math.cos(Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z) - f.yaw) < -0.1))
            .sort((a, b) => a.pos.distanceTo(f.hero.pos) - b.pos.distanceTo(f.hero.pos))[0] ?? null),
    stand: (o) => (f.phase === 2 ? (dirs(f.yaw), at(o, -4, 0, 0)) : null),
    next(could) {
      const can = could.filter((id) => !armed(id) || ready(0) || ready(1));
      if (!can.length) return 'lap';
      return can.length < could.length ? can[Math.floor(f.rand() * can.length)] : null;
    },
    roam(dt) {
      const p = f.hero.pos,
        // Without its arms it can't push itself round so fast, and its last wheel is at the back.
        most = f.phase === 2 ? 0.85 : 1.7;
      f.yaw += clamp(turnTo(f.yaw, Math.atan2(p.x - f.at.x, p.z - f.at.z)), -most * dt, most * dt);
    },
    warns(id) {
      if (armed(id)) {
        const off = turnTo(f.yaw, Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z));
        arm = !ready(0) ? 1 : !ready(1) ? 0 : off > 0.1 ? 0 : off < -0.1 ? 1 : f.rand() < 0.5 ? 0 : 1;
      }
      if (id === 'draw') game.sound.play('carder.draw', f.at, { gain: 1 });
    },
    lands(id) {
      dirs(f.way);
      if (id === 'rake') {
        game.fx.burst('dust', at(v, 6, 0, 0.1), { count: 18, speed: 4 });
        f.shake(0.35, v);
      }
      if (id === 'burst') game.fx.burst('lint', at(v, 0, 0, 1), { count: 30, speed: 9 });
      if (id === 'bale') {
        game.fx.burst('lint', f.aim, { count: 18, speed: 4 });
        f.shake(0.3, f.aim);
      }
    },
    turns(phase) {
      // The arm whose wheel gave way comes off.
      const i = phase === 1 ? (last < 2 ? last : 0) : wheel[0].off ? 1 : 0;
      wheel[i].off = true;
      wheel[i].jam = 0;
      for (const pin of pinsIn(game, gears[i])) pin.recall();
      game.sound.play('carder.arm-off', hold[i].position);
      game.fx.burst('spark', hold[i].position, { count: 26, speed: 8 });
      f.shake(0.7);
    },
    update(dt) {
      time += dt;
      const { stage, id, k, phase } = f,
        busy = stage === 'warn' || stage === 'blow',
        p = ease(clamp(k * 1.5)),
        dead = stage === 'ends' || stage === 'over' || stage === 'settles',
        idle = stage === 'asleep' || stage === 'talks';
      f.at.copy(home.at);
      if (stage === 'asleep' && !met && !fresh) {
        shown = inSight(v.copy(hand[0].at)) && inSight(v.copy(hand[1].at)) && inSight(at(v, 1.8, 0.5, 4)) ? shown + dt : 0;
        met = shown > 0.35;
      }
      if (stage === 'over' && !stood) {
        stood = true;
        still.node.position.copy(f.at).setY(f.floor);
        still.node.rotation.y = f.yaw;
        still.mover!.solid = true;
      }
      if (stage === 'warn' && f.id !== 'whirl') f.yaw += clamp(turnTo(f.yaw, f.way), -2.4 * dt, 2.4 * dt);
      if (busy && armed(id)) f.yaw += turnTo(f.yaw, f.way) * damp(6, dt);
      if (id === 'whirl' && busy) f.yaw += dt * (stage === 'warn' ? -1.4 * p : (Math.PI * 5 + 1.4 * 0.55) / f.dur);
      dirs(f.yaw);
      // The wheels. A pin in one holds until it is taken out, or ground out.
      wheel.forEach((q, i) => {
        if (q.jam > 0) {
          q.jam -= dt;
          const pins = pinsIn(game, gears[i]);
          if (!pins.length && q.jam < 8) q.jam = 0;
          else if (q.jam <= 0) {
            for (const pin of pins) pin.recall();
            game.fx.burst('clink', hold[i].position, { count: 12, speed: 6 });
          }
        }
        const want = q.jam > 0 || dead || idle ? 0 : busy && (i === arm || i === 2) ? 7 : 2.6;
        q.spin += (want - q.spin) * damp(q.jam > 0 ? 30 : 4, dt);
        q.turn += q.spin * dt * (i % 2 ? -1 : 1);
      });
      const want = dead ? 0 : idle ? 0.25 : stage === 'down' ? 0.15 : id === 'draw' && busy ? 5 : phase === 2 ? 3 : 1.6;
      pace += (want - pace) * damp(dead ? 1.6 : 3, dt);
      roll += pace * dt * 2;
      heat += ((id === 'draw' && busy ? 1 : 0) - heat) * damp(8, dt);
      const shake = f.still ? 0 : (stage === 'down' ? 0.05 : stage === 'turns' ? 0.08 * (1 - k) : id === 'draw' && busy ? 0.03 : 0) + f.flinch * 0.03;
      stand(e, f.at, f.yaw, roll, shake, Math.sin(time * 0.7) * 0.5);
      e.gears.forEach((g, i) => {
        g.node.rotation.z = wheel[i].turn;
        if (wheel[i].jam > 0) g.node.rotation.z += Math.sin(time * 50) * 0.03;
        hold[i].position.copy(g.node.position);
        hold[i].updateMatrixWorld();
      });
      e.eye.node.scale.setScalar(dead ? 0.92 : 1);
      e.eye.skin.uniforms.uTint.value.setScalar(dead ? mix(1, 0.15, stage === 'over' ? 1 : clamp(k * 1.6)) : 1);
      for (const q of [e.big, e.lick]) q.skin.uniforms.uHeat.value = heat;
      e.glow.node.visible = heat > 0.04;
      e.glow.node.scale.set(1, heat * (0.9 + 0.1 * Math.sin(time * 18)), 1);
      mid.position.copy(f.at).y = f.floor + 2.2;
      mid.updateMatrixWorld();

      // It breathes in, and you are in the way of the air.
      if (id === 'draw' && stage === 'warn' && f.hero.hp > 0) {
        if (f.rand() < dt * 30) {
          const q = f.yaw + (f.rand() - 0.5) * 2.4,
            r = 5 + f.rand() * 7;
          game.fx.streaks(v.set(f.at.x + Math.sin(q) * r, f.floor + 0.4 + f.rand() * 2, f.at.z + Math.cos(q) * r), w.set(-Math.sin(q), 0.1, -Math.cos(q)), 2, 0xf0ead8);
        }
      }

      // The arms.
      dirs(busy || stage === 'spent' ? f.way : f.yaw);
      e.arms.forEach((a, i) => {
        const s = i ? -1 : 1,
          h = hand[i],
          mine = arm === i,
          q = wheel[i];
        let tip = 0,
          fast = 6;
        pole.set(0, 1, 0).addScaledVector(left, s * 0.6);
        if (q.off && id === 'whirl' && busy) {
          // What is left of it flies out as it goes round.
          dirs(f.yaw);
          at(v, 0.6, s * mix(3, 7, stage === 'warn' ? p * 0.4 : 1), 1.45);
          [tip, fast] = [1.4, 60];
        } else if (q.off || dead) {
          // Hangs from its last bolt.
          at(v, 3.2, s * 3, q.off ? 0.55 : 0.75);
          [tip, fast] = [1.2, 5];
        } else if (q.jam > 0) {
          v.copy(h.at).y = f.floor + 1.1 + Math.sin(time * 40) * 0.05;
          [tip, fast] = [0.6, 4];
        } else if (mine && busy && id === 'rake') {
          if (stage === 'warn') {
            // Up before its own face, teeth over the drum: from right under it as well as from ten metres off one sees it hang there until it falls.
            at(v, mix(3.5, 2.35, p), s * 0.5, 2.95 + 0.9 * Math.sin(Math.PI * p));
            tip = -0.35 * p;
          } else {
            at(v, mix(7.2, 6.3, k), 0, 0.75);
            fast = 45;
          }
        } else if (mine && stage === 'spent' && id === 'rake') {
          // Teeth in the floor, and it pulls.
          at(v, 6.2 + 0.1 * Math.sin(time * 23), 0, 0.7);
          fast = 20;
        } else if (mine && busy && id === 'card') {
          const turn = ((stage === 'warn' ? mix(60, 105, p) : mix(105, -105, k)) * s * Math.PI) / 180;
          v.copy(f.at).addScaledVector(fwd, Math.cos(turn) * 6.6).addScaledVector(left, Math.sin(turn) * 6.6).y = f.floor + (stage === 'warn' ? 1.2 : 0.86);
          tip = stage === 'warn' ? -0.5 : 0;
          fast = stage === 'warn' ? 7 : 70;
        } else {
          at(v, 2.4 + 0.4 * Math.sin(time * 1.3 + i * 2), s * (4 + 0.3 * Math.sin(time * 0.9)), idle ? 0.9 : 2.7 + 0.5 * Math.sin(time * 1.7 + i * 2.6));
          tip = 0.2 + 0.3 * Math.sin(time * 2.1 + i);
        }
        if (fresh) h.at.copy(v);
        h.at.lerp(v, damp(fast, dt));
        h.tip += (tip - h.tip) * damp(9, dt);
        w.copy(hold[i].position).addScaledVector(left, s * 0.35);
        limb(a.one.node, a.two.node, L1, L2, w, h.at, pole);
        a.comb.node.position.copy(h.at);
        const facing = id === 'card' && mine && busy ? Math.atan2(h.at.x - f.at.x, h.at.z - f.at.z) + Math.PI / 2 : busy || stage === 'spent' ? f.way : f.yaw;
        a.comb.node.rotation.set(h.tip, facing, 0, 'YXZ');
      });
      fresh = false;

      // What it throws.
      const lap = id === 'lap' && busy,
        toss = id === 'bale' && busy;
      bale.node.visible = lap || toss;
      if (lap) {
        const far = stage === 'warn' ? 2 + 0.6 * p : mix(2.6, 30, k);
        dirs(f.way);
        at(bale.node.position, far, 0, stage === 'warn' ? mix(1.4, 0.7, p) : 0.62);
        bale.node.scale.setScalar(stage === 'warn' ? 0.3 + 0.7 * p : 1);
        bale.node.rotation.set(0, f.way + Math.PI / 2, Math.PI / 2, 'YXZ');
        bale.node.rotateY(far * 1.6);
      } else if (toss) {
        const up = stage === 'warn' ? clamp((f.t - f.dur * 0.3) / (f.dur * 0.7)) : 1;
        v.copy(f.at).setY(f.floor + 6);
        bale.node.position.lerpVectors(v, f.aim, up).y = f.floor + 0.7 + Math.max(0, 5.3 * (1 - up) + Math.sin(up * Math.PI) * 5);
        bale.node.scale.setScalar(1.5);
        bale.node.rotation.set(up * 7, f.way, up * 3);
        if (stage === 'warn' && f.rand() < dt * 24) game.fx.burst('lint', w.copy(f.aim).setY(f.floor + 1.5 + f.rand()), { count: 1, speed: 0.6 });
      }
      const ringy = stage === 'blow' && id === 'burst' ? f.move.danger[0] : null;
      if (ringy && ringy.kind === 'ring') wave.set(v.copy(f.at).setY(f.floor), mix(ringy.from, ringy.to, k), ringy.high);
      else wave.hide();
      if (dead && stage === 'ends' && f.rand() < dt * 20) game.fx.burst('lint', at(v, 0, (f.rand() - 0.5) * 3, 1 + f.rand() * 3), { count: 2, speed: 1 });
    },
    reset() {
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      for (const q of wheel) Object.assign(q, { jam: 0, spin: 0, off: false });
      arm = last = heat = shown = 0;
      met = false;
      pace = 0.2;
      fresh = true;
    },
    dispose() {
      still.mover!.solid = false;
      away(...e.all, bale, still);
      wave.dispose();
      for (const o of [mid, ...hold]) o.removeFromParent();
    },
  };
}

const plan: BossPlan = {
  id: 'carder',
  name: 'The Carder',
  flag: '#carder',
  wants: 'It has found a tangle, and it is going to comb it out. The tangle is you.',
  owns: ['tacking'],
  eager: ['rake', 'card'],
  wakes: 2.6,
  turns: 2,
  ends: 3,
  palette: 'drifts',
  phases: [
    {
      says: 'It has two hands, and it means to do this properly.',
      hp: 190,
      rest: 0.9,
      moves: {
        rake: { does: 'A comb goes up before its face and comes down in front with its teeth in the floor, and has to be pulled out.', tell: 1, sure: 0.35, active: 0.16, recover: 1.9, harm: 1, danger: [{ kind: 'lane', long: 7.6, wide: 2.4, high: 1.7 }], answers: ['stitch', 'away'], far: 7.8 },
        card: { does: 'A comb is drawn back along the floor and goes round at the knees.', tell: 0.95, active: 0.5, recover: 1.2, harm: 1, danger: [{ kind: 'sweep', long: 7.4, from: 105, to: -105, thick: 0.7, low: 0, high: 0.95, inner: 2.6 }], answers: ['jump', 'stitch', 'away'], far: 7.8 },
        lap: { does: 'What it has combed so far comes out of the front as a roll and goes bowling off across the room.', tell: 1, active: 1.5, recover: 1, harm: 1, danger: [{ kind: 'lane', long: 30, wide: 2, high: 1.25, grows: true }], answers: ['away', 'jump'], near: 4 },
      },
    },
    {
      says: 'With only one hand it needs you to come nearer, so it breathes in.',
      hp: 190,
      rest: 0.8,
      moves: {
        draw: { does: 'The rollers race and glow, and the air goes in, and so does whatever is in it. Then the rollers close.', tell: 1.9, sure: 0.2, active: 0.3, recover: 2, harm: 2, danger: [{ kind: 'disc', on: 'it', r: 4.2, high: 4 }], answers: ['away'], pulls: 2.6, far: 7.8, weight: 1.3 },
        rake: { does: 'As before, sooner.', tell: 0.85, sure: 0.3, active: 0.16, recover: 1.7, harm: 1, danger: [{ kind: 'lane', long: 7.6, wide: 2.4, high: 1.7 }], answers: ['stitch', 'away'], far: 7.8 },
        card: { does: 'As before, sooner.', tell: 0.8, active: 0.46, recover: 1.1, harm: 1, danger: [{ kind: 'sweep', long: 7.4, from: 105, to: -105, thick: 0.7, low: 0, high: 0.95, inner: 2.6 }], answers: ['jump', 'stitch', 'away'], far: 7.8 },
        lap: { does: 'The roll again.', tell: 1, active: 1.5, recover: 1, harm: 1, danger: [{ kind: 'lane', long: 30, wide: 2, high: 1.25, grows: true }], answers: ['away', 'jump'], near: 6 },
        burst: { does: 'Clears its throat: a ridge of lint runs out along the floor on every side.', tell: 0.9, active: 0.8, recover: 1.1, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 2.6, to: 13, thick: 0.45, high: 0.6 }], answers: ['jump'], far: 13 },
      },
    },
    {
      says: 'It has no hands left, so it does it all at once, and at the back there is one wheel that does everything.',
      hp: 270,
      rest: 1,
      moves: {
        whirl: { does: 'Winds back on its table and goes round twice and a half, with what is left of its belts out at the height of a hat. It ends with its back to you.', tell: 1, active: 1.2, recover: 2, harm: 1, danger: [{ kind: 'sweep', long: 7.6, from: 0, to: 900, thick: 0.6, low: 0.95, high: 2.2 }], answers: ['duck', 'away'], far: 7.8 },
        bale: { does: 'Coughs a whole bale up out of the hood, and it comes down on you.', tell: 1.1, sure: 0.4, active: 0.16, recover: 1, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.5, high: 2 }], answers: ['away'] },
        burst: { does: 'The ridge of lint again, on every side.', tell: 0.75, active: 0.8, recover: 1, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 2.6, to: 13, thick: 0.45, high: 0.6 }], answers: ['jump'], far: 13 },
        draw: { does: 'Breathes in as hard as it can.', tell: 1.8, sure: 0.2, active: 0.3, recover: 2.2, harm: 2, danger: [{ kind: 'disc', on: 'it', r: 4.2, high: 4 }], answers: ['away'], pulls: 2.6, far: 7.8, weight: 0.8 },
      },
    },
  ],
  make: async (f) => make(f),
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'plank', tint: 0x8a7d78, cell: 6 });
    m.box(0, 24, 0, 46, 0.6, 46, { tex: 'plank', tint: 0x6e6264, cell: 9 });
    mark('carder', 0, 0, 0, 0);
  },
  /** Stands where it stood, with its hands down. */
  after(r) {
    const e = engine(r.m),
      { at, yaw } = r.mark('carder'),
      v = new T.Vector3(),
      w = new T.Vector3();
    stand(e, at, yaw, 0, 0, 0);
    r.m.place(block(r.m), 0, 0, 0, yaw).node.position.copy(at);
    e.glow.node.visible = false;
    e.eye.skin.uniforms.uTint.value.setScalar(0.15);
    e.arms.forEach((a, i) => {
      const s = i ? -1 : 1,
        side = (out: V3, on: number, l: number, up: number) => out.set(at.x + Math.sin(yaw) * on + Math.cos(yaw) * l, at.y + up, at.z + Math.cos(yaw) * on - Math.sin(yaw) * l);
      side(v, 3.2, s * 3, 0.55);
      limb(a.one.node, a.two.node, L1, L2, side(w, SHOULDER[2], s * (SHOULDER[0] + 0.35), SHOULDER[1]), v, new T.Vector3(0, 1, 0));
      a.comb.node.position.copy(v);
      a.comb.node.rotation.set(1.2, yaw, 0, 'YXZ');
    });
    r.add({ ...(thing('scenery', new T.Group(), [], at.clone()) as Entity), radius: 2.3, height: 4, name: 'carder-stopped', update() {} });
  },
};
export default plan;
