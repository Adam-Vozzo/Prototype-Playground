/**
 * She clamped the last pedal down and waited. The water made her over.
 * Walk the back of the tail in lead soles, from the fluke to the lap, then
 * take the listening arm up to the bubble beside her good ear.
 *
 * 'treadler' marks the seat. Leave 12 m in front and 19 m to her right,
 * and put the treadplate under the fluke, 8 m forward and 1.9 m right.
 */
import * as T from 'three';
import type { Coat, Mason, P } from '../areas/mason';
import { chemistry } from '../sim/elements';
import { thing } from '../game/registry';
import type { Entity, V3 } from '../game/types';
import { away, likeness, limb, piece, put, Wave } from './bits';
import { Mover, type Zone } from '../game/solids';
import { model as cast, type Clay, type Slow, v3 } from './clay';
import { clamp, damp, middle, type Body, type BossPlan, type Fight, type Ring } from './fight';
import { under } from './moves';
import { back, drape, reachFrom, mane, fringe, tresses, fin, fluke, frame, EAR, LAP, STEPS } from './treadler-body';
import { mask, hush, crown, glow } from './treadler-head';

const iron = { tex: 'treadplate', tint: 0x9aa39c, cell: 4 } as const satisfies Coat,
  stone = { tex: 'quaystone', tint: 0x9aa79c, cell: 99, solid: false } as const satisfies Coat,
  foam = { tex: 'plain', tint: 0xcfe6de, cell: 99, solid: false } as const satisfies Coat,
  /** Her ring over the floor: red, as everything is that the weight of her holds down. Pale on pale it could not be told from the floor. */
  warn = { tex: 'twist', tint: 0xe0201c, glow: 0.36, cell: 99, solid: false } as const satisfies Coat;
const TOP = 4 + STEPS.length,
  /** Seconds there before she has heard. */
  LISTEN = 15,
  /** How she turns her head to be told: the good ear to you. */
  ASIDE = -0.3;
/** Ripples: how much further out each is than the last. As that is the same for all of them they can run outwards for ever. */
const NEXT = 1.34;
/** What runs over the floor from under the fluke while it is up: low red ripples, all the way to the walls, so that a back turned to her sees them too. */
const ripples = (m: Mason) =>
  piece(m, () => {
    const N = 40,
      at = (i: number, r: number, y: number): P => [Math.sin((i * Math.PI * 2) / N) * r, y, Math.cos((i * Math.PI * 2) / N) * r];
    for (let r = 2.4; r < 22; r *= NEXT)
      for (let i = 0; i < N; i++) {
        m.quad(at(i, r * 1.02, 0), at(i + 1, r * 1.02, 0), at(i + 1, r, 1), at(i, r, 1), { ...warn, glow: 0.5 });
        m.quad(at(i, r, 1), at(i + 1, r, 1), at(i + 1, r * 0.98, 0), at(i, r * 0.98, 0), { ...warn, glow: 0.5 });
      }
  });
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k);

/** Build the climb in short spans while the hero is on the way here. Each solid uses the skin itself. */
async function woman(ring: Ring, at: V3, yaw: number) {
  const { m } = ring,
    breath = () => ring.breath?.(),
    model = async (work: (c: Clay) => Slow, solid = false) => {
      const part = await cast(ring, work);
      if (solid) {
        part.mover = ring.game.solids.addMover(new Mover(part.node, (part.node.children[0] as T.Mesh).geometry, 'cloth'));
        await breath();
      }
      return part;
    },
    head = await model(mask, true),
    grip = await model(hush),
    roots = await model(crown),
    lamp = await model(glow),
    hair = await model(tresses),
    locks = (hair.node.children[0] as T.Mesh).geometry.getAttribute('position') as T.BufferAttribute,
    rest = new Float32Array(locks.array),
    upper = await model((c) => reachFrom(c, true)),
    fore = await model((c) => reachFrom(c, false)),
    shoulder = v3(-4.51, 10.63, -2.86)
      .applyAxisAngle(v3(0, 1, 0), yaw)
      .add(at),
    pole = v3(-1.2, -1, 1.15).applyAxisAngle(v3(0, 1, 0), yaw),
    wrist = v3(),
    knuckle = v3(),
    delta = v3(),
    aim = new T.Quaternion(),
    angles = new T.Euler(),
    fan = await model(fluke),
    shoulderFold = await model(drape, true),
    still: ReturnType<Mason['part']>[] = [shoulderFold, await model(mane), await model(fringe), hair];
  // A shoulder between the lens and the hero should give way just as the
  // loose weed does. The climb underneath stays solid.
  for (const q of [head, shoulderFold]) if (q.mover) q.mover.clear = true;
  for (const q of still) q.skin.uniforms.uThin.value = 1;
  for (const q of [shoulderFold, upper, fore]) {
    q.skin.uniforms.uWet.value = 0.46;
    q.skin.uniforms.uRim.value = 0.12;
  }
  const edge: typeof still = [];
  for (let step = 0; step < TOP; step++) edge.push(await model((c) => fin(c, step)));
  still.push(...edge);
  for (let k = 0; k < 18; k++) {
    const skin = m.part(() => back(m, k, k + 1), true);
    skin.skin.uniforms.uWet.value = 0.53;
    skin.skin.uniforms.uRim.value = 0.27;
    skin.skin.uniforms.uLift.value = 1.42;
    still.push(skin);
    await breath();
  }
  const all = [head, roots, lamp, grip, upper, fore, fan];
  for (const q of [...all, ...edge]) q.skin.uniforms.uThin.value = 1;
  for (const q of still) {
    m.place(q, 0, 0, 0);
    q.node.position.copy(at);
    q.node.rotation.set(0, yaw, 0);
    q.node.updateMatrixWorld(true);
  }
  // The seat doesn't come too. All the things she carries, including the moving
  // solids, share this turn out into the water after she lets go.
  const free = new T.Group();
  m.group.add(free);
  for (const q of [...still, ...all]) free.add(q.node);
  let close = 0;
  const origin = v3(),
    up = v3(0, 1, 0),
    axis = v3(Math.sin(yaw), 0, Math.cos(yaw));
  return {
    // A tilt about the length of the chair. The outer loop lifts a metre,
    // the wrist only a hand's breadth. The footing rolls with the scales.
    roll(angle: number) {
      if (!angle && !free.quaternion.z && !free.quaternion.x) return;
      free.quaternion.setFromAxisAngle(axis, angle);
      free.position.copy(at).sub(delta.copy(at).applyQuaternion(free.quaternion));
      free.updateMatrixWorld(true);
    },
    swim(t: number, dt: number, speaking: boolean) {
      // When the road has served, let the colour die away into the water.
      const pale = ease(clamp(t / 3.5));
      for (const q of edge) {
        q.skin.uniforms.uTint.value.setRGB(1 - 0.87 * pale, 5.4 - 3.8 * pale, 2.3 - 1.48 * pale);
        q.skin.uniforms.uLift.value = 1;
      }
      close += (Number(speaking) - close) * damp(2.8, dt);
      const k = ease(clamp(t / 5.5)),
        sail = ease(clamp((t - 1.35) / 6.2));
      free.rotation.set(0.13 * sail + 0.035 * Math.sin(t * 0.92) * k, -0.16 * sail + 0.17 * Math.sin(t * 0.43) * sail, 0.052 * k * Math.sin(t * 0.61), 'YXZ');
      origin.set((-4.25 + 2.74 * Math.sin(t * 0.38)) * sail, (4.04 + 0.72 * Math.sin(t * 0.75)) * k, (6.31 + 2.26 * Math.sin(t * 0.46)) * sail).applyAxisAngle(up, yaw);
      origin.z += 1.35 * close;
      origin.y -= 0.55 * close;
      free.position.copy(at).sub(delta.copy(at).applyQuaternion(free.quaternion)).add(origin);
      free.updateMatrixWorld(true);
    },
    edge,
    head,
    /** The portrait has its own camera. The hero behind the ear can otherwise
     * cut a hole in it even when the main shot is clear. */
    portrait(who: () => Entity) {
      const parts = [head, roots, lamp, grip];
      ring.off(likeness(ring.game, who, parts));
      ring.off(
        ring.game.bus.on('talk', ({ who: speaker, open }) => {
          if (speaker === who()) for (const q of parts) q.skin.uniforms.uThin.value = open ? 0 : 1;
        }),
      );
    },
    /** The middle of her face. */
    face: (o: V3) => o.set(0, 1.05, 0.9).applyMatrix4(head.node.matrixWorld),
    knuckle,
    pose(lift: number, h: V3, turn: number, nod: number, shake: number, reach: number) {
      put(head.node, at, yaw, -1.04, 11.89, -0.87, 0.65 + nod * 0.22, -0.21 + shake * 0.24, -0.21);
      // Her palm is on her mouth until she feels something moving. Keep the heel of
      // it on the wrist all the way through the sweep and back.
      // Work in her seated frame. The parent adds the same swimming stroke to every joint.
      head.node.updateMatrix();
      head.node.updateMatrixWorld(true);
      for (const q of [roots, lamp]) {
        q.node.position.copy(head.node.position);
        q.node.quaternion.copy(head.node.quaternion);
      }
      const t = ring.game.time;
      lamp.node.scale.setScalar(1 + 0.02 * Math.sin(3 * t));
      for (let j = 0, i = 0; j < locks.count; j++, i += 3) {
        const sway = clamp((-rest[i] - 1.7) * 0.125);
        locks.setXYZ(
          j,
          rest[i] + sway * Math.sin(t * 0.84 - rest[i + 1] * 0.49),
          rest[i + 1] + sway * 0.74 * Math.cos(t * 0.72 + rest[i] * 0.54),
          rest[i + 2] + sway * 1.24 * Math.sin(t * 0.95 + rest[i] * 0.61 + rest[i + 2] * 0.43),
        );
      }
      locks.needsUpdate = true;
      knuckle.set(-0.7, 0.27, 1.42).applyMatrix4(head.node.matrix).lerp(h, reach);
      aim.setFromEuler(angles.set(-Math.PI / 2, turn - Math.PI / 2, 0, 'YXZ'));
      grip.node.quaternion.copy(head.node.quaternion).slerp(aim, reach);
      grip.node.position.copy(knuckle).sub(wrist.set(-0.7, 0.27, 1.42).applyQuaternion(grip.node.quaternion));
      wrist.set(-1.22, 0.22, 1.22).applyQuaternion(grip.node.quaternion).add(grip.node.position);
      limb(upper.node, fore.node, 3.74, 4.04, shoulder, wrist, pole);
      // At the very end of a pat she can stretch her fingers past a straight elbow.
      fore.node.quaternion.setFromUnitVectors(FORE, delta.copy(wrist).sub(fore.node.position).normalize());
      fore.node.scale.z = fore.node.position.distanceTo(wrist) / 4.04;
      put(fan.node, at, yaw, 1.9, 1.1, 5.38, -Math.min(1.08, lift * 0.32));
    },
    dispose() {
      free.removeFromParent();
      away(...all);
      if (head.mover) ring.game.solids.removeMover(head.mover);
      for (const q of still) {
        q.node.removeFromParent();
        if (q.mover) ring.game.solids.removeMover(q.mover);
      }
    },
  };
}
const FORE = new T.Vector3(0, 0, 1);

async function make(f: Fight): Promise<Body> {
  const { ring, game } = f,
    seat = middle(ring, 'treadler'),
    she = await woman(ring, seat.at, seat.yaw),
    wave = new Wave(ring.m, warn),
    ripple = ripples(ring.m),
    rock = piece(ring.m, () => m3(ring)),
    s = Math.sin(seat.yaw),
    c = Math.cos(seat.yaw),
    /** A place in her frame. */
    of = (o: V3, side: number, up: number, on: number) => o.set(seat.at.x + side * c + on * s, seat.at.y + up, seat.at.z - side * s + on * c),
    face = new T.Object3D(),
    palm = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3();
  const silver = new T.Color(0xd4f2ea);
  let loose = 0,
    lift = 0,
    nod = 0,
    shake = 0,
    reach = 0,
    turn = 0,
    time = 0,
    by = 0,
    level = 0,
    rippleFrom = 0,
    answering = 0,
    noticed = 0,
    cut: typeof f.hero.attack = null,
    first = true,
    told = false,
    exhale = 0,
    said = 0,
    dur0 = 0;
  // The road follows the crown of the back. Height alone cannot tell a lap from the
  // other side of the crossing, or the top of her chair from a shoulder.
  const along = (u: number) => {
    const { origin, up, h } = frame(u);
    origin.addScaledVector(up, h);
    return of(new T.Vector3(), origin.x, origin.y, origin.z);
  };
  const tail = Array.from({ length: 57 }, (_, i) => along(0.5 + i * 0.25)),
    elbow = STEPS.map(([x, y, z]) => of(new T.Vector3(), x, y, z)),
    road = [...tail, ...elbow],
    nearest = (p: V3, first: number, end: number, mount = false) => {
      let j = first,
        best = Infinity;
      for (let i = first; i < end; i++) {
        const q = road[i];
        if (mount && q.y > p.y + 2.62) continue;
        const d = p.distanceToSquared(q);
        if (d < best) {
          best = d;
          j = i;
        }
      }
      return j;
    },
    // Air clings under the ridges where she has turned. A climber needn't leave the
    // back to refill the hat. The bubble by the ear is the last and largest.
    airs = [tail[9], tail[23], tail[32], tail[43], elbow[2]].map((q, i): Zone => ({
      kind: 'air',
      box: new T.Box3().setFromCenterAndSize(q.clone().add(new T.Vector3(0, i < 3 ? 0.3 : 1.12, 0)), new T.Vector3(3.45, i < 3 ? 5.8 : 2.8, 3.45)),
      on: true,
    })),
    knuckles = new T.Object3D();
  game.solids.zones.push(...airs);
  game.scene.add(face, knuckles);
  const stepOf = (y: number) => {
    const h = y - seat.at.y;
    if (h < 1.3) return 0;
    if (h < 2.13) return 1;
    if (h < 3.87) return 2;
    if (h < LAP - 0.15) return 3;
    if (f.hero.pos.distanceToSquared(elbow[2]) < 3.66 && h > EAR - 0.71) return TOP;
    if (f.hero.pos.distanceToSquared(elbow[1]) < 4.75 && h > 10.11) return 6;
    if (f.hero.pos.distanceToSquared(elbow[0]) < 4.8 && h > 8.52) return 5;
    return 4;
  };
  const core = f.part({
    name: 'face',
    on: face,
    radius: 1.5,
    height: 2.6,
    lock: true,
    // Nothing one does to her with a stick is anything to her.
    soft: () => 0,
    struck() {
      if (game.time - said > 6 && stepOf(f.hero.pos.y) < TOP) ((said = game.time), f.voice?.says('seen'));
      return 'clink';
    },
  });
  // A parry turns the hand away. Only the time spent at her ear counts.
  f.part({
    name: 'hand',
    on: knuckles,
    radius: 1.1,
    height: 1.6,
    live: () => f.id === 'pat' && f.stage === 'warn',
    soft: () => 0,
    deflectOnly: true,
  });
  const listening = () => f.phase === 2 && f.hp <= f.now.hp * 0.2;
  core.skin = she.head.skin;
  core.focus = (o) => (f.stage === 'talks' || f.stage === 'over' ? she.face(o) : o.copy(face.position));
  core.face = 1.7;
  she.portrait(() => core);

  return {
    core,
    roam: () => !listening(),
    climb(o) {
      const p = f.hero.pos,
        h = p.y - seat.at.y;
      if (h < 1.3) {
        // Walk round the board, then take the lowest part of the back within reach.
        return o.copy(road[nearest(p, 0, tail.length, true)]);
      }
      const j = nearest(p, 0, road.length);
      if (j >= tail.length - 1 || (h > 7.45 && p.distanceToSquared(elbow[0]) < 6)) {
        const n = stepOf(p.y);
        if (p.y - seat.at.y > 9 && p.y - seat.at.y < 10.48 && p.distanceToSquared(elbow[1]) < 6.6) return o.copy(elbow[1]);
        return o.copy(elbow[n >= 6 ? 2 : n === 5 ? 1 : 0]);
      }
      const q = road[Math.min(tail.length - 1, j + 1)];
      o.copy(q);
      // Walking up a slope needs no jump. A ledge needs one.
      if (o.y - p.y < 0.78 && h > 1.48) o.y = p.y;
      return o;
    },
    next() {
      const n = stepOf(f.hero.pos.y),
        out = f.hero.pos.distanceToSquared(elbow[1]) > 41;
      // Out by the broken rail the hand cannot reach. As soon as it
      // can, she sweeps across the short cut straight to the light.
      if (f.phase === 1) {
        // After a slip, the lower back is the refuge above the waves.
        // No second shake until the climber has regained the high crossing.
        if (n < 4 || (out && f.id === 'flap')) return 'stamp';
        if (out) return 'flap';
        if (f.id !== 'brush') return 'brush';
      }
      const there =
          n === 0
            ? ['stamp', 'draw', 'stones']
            : n >= TOP
              ? ['shrug', 'pat']
              : f.phase === 0 || out
                ? ['flap', 'puff', 'stamp']
                : n >= 4
                  ? ['pat', 'brush', 'puff']
                  : ['brush', 'puff', 'flap', 'pat'],
        could = there.filter((id) => f.now.moves[id]),
        fit = could.filter((id) => id !== f.id);
      const list = fit.length ? fit : could.length ? could : ['stamp'];
      return list[Math.floor(f.rand() * list.length)];
    },
    warns(id) {
      // The floor of a blow is whatever the hero is standing on.
      f.floor = id === 'stamp' || id === 'draw' ? seat.at.y : f.hero.pos.y;
      if (id === 'stamp' || id === 'draw') (of(f.at, 1.9, 0, 8.2), f.voice?.says('stamp'));
      else if (id === 'brush') of(f.at, -1, 0, -1.8);
      else if (id === 'shrug') of(f.at, -1.15, 0, -2.27);
      else if (id === 'flap') f.at.copy(tail[Math.min(nearest(f.hero.pos, 0, tail.length) + 3, tail.length - 1)]);
      else if (id === 'puff') f.at.copy(face.position);
      else f.at.copy(seat.at);
      f.yaw = f.way = Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z);
      by = f.rand() < 0.5 ? 1 : -1;
    },
    lands(id) {
      if (id === 'stamp' || id === 'draw') {
        f.shake(0.8);
        game.fx.burst('dust', f.at, { count: 30, speed: 7 });
      } else if (id === 'stones') {
        game.fx.burst('dust', f.aim, { count: 14, speed: 4 });
        f.shake(0.3, f.aim);
      } else if (id === 'pat') f.shake(0.3, f.aim);
    },
    turns(phase) {
      f.voice?.says(phase === 1 ? 'half' : 'low');
      if (f.hero.pos.y < seat.at.y + 1) return;
      // A roll down the front of the coil. The next turn catches you.
      const j = nearest(f.hero.pos, 0, tail.length);
      if (phase === 2 || j > 48) return;
      const lower = tail[Math.max(0, j - 2)];
      f.hero.launch(v.copy(lower).sub(f.hero.pos).setY(0).multiplyScalar(1.38).clampLength(0, 3.6).setY(3.1).clone());
    },
    update(dt) {
      time += dt;
      const { stage, id, k, t, dur } = f,
        warn = stage === 'warn',
        blow = stage === 'blow',
        spent = stage === 'spent',
        busy = warn || blow,
        p = ease(clamp(k * 1.4)),
        p0 = f.hero.pos,
        dead = /ends|over|settles/.test(stage);

      // The crook glances off the scales. The stroke goes on up the dorsal fin.
      const swing = f.hero.attack;
      if (f.on && !listening() && swing && swing !== cut && swing.t >= swing.hitAt) {
        cut = swing;
        const h = game.solids.ray(v.copy(p0).setY(p0.y + 0.72), w.set(Math.sin(f.hero.yaw), 0, Math.cos(f.hero.yaw)), 2.2);
        const onBoard = p0.distanceToSquared(of(v, 1.9, 0.35, 8.2)) < 11;
        if ((h?.surface === 'cloth' && h.mover) || onBoard) {
          game.fx.streaks(h?.point ?? p0, v.set(0, 1, 0), 9, 0xff8291);
          game.sound.play('clink', h?.point ?? p0, { pitch: 0.83, gain: 0.55 });
          rippleFrom = Math.max(0, stepOf(p0.y) - 1);
          answering = 1.32;
        }
      }
      answering = Math.max(0, answering - dt);
      noticed = Math.max(0, noticed - dt);
      const lit = answering > 0 ? rippleFrom + (1.32 - answering) * 3.1 : ((time * 0.85) % (TOP + 2)) - 1;
      she.edge.forEach((q, i) => {
        q.skin.uniforms.uLift.value = 1.17 + Math.max(0, 1 - Math.abs(i - lit)) * (answering > 0 ? 3.6 : 1.45);
      });

      /* how far up, which is all that counts */
      const n = stepOf(p0.y),
        near = f.hero.groundSurface === 'cloth';
      if (f.on && f.hero.grounded && near && n > level) {
        for (let i = level; i < n; i++) she.edge[i].skin.uniforms.uTint.value.setRGB(1, 5.4, 2.3);
        noticed = 0.76;
        level = n;
        game.sound.play('bell-low', p0, { pitch: 1 + n * 0.19, gain: 0.48 });
        game.fx.streaks(v.copy(p0), w.set(0, 1, 0), 7, 0xffdab0);
      }
      if (f.on && near && f.hero.grounded) {
        const total = f.now.hp,
          done = f.phase === 0 ? n / 4 : Math.max(0, n - 4) / STEPS.length,
          left = total * (1 - clamp(done));
        if (f.phase === 2) {
          // Said straight into it, as long as you can stay.
          if (n >= TOP && f.hp - (total * dt) / LISTEN <= 1) {
            // Whoever films her, and draws her beside her words, has to know where her face is: ahead of her, not at whoever sits at her ear.
            f.yaw = core.yaw = seat.yaw + ASIDE;
            f.hear();
          } else if (n >= TOP) {
            const still = listening();
            f.wound((total * dt) / LISTEN);
            if (!still && listening()) f.down(0.45);
          }
        } else if (done >= 1) f.wound(9999);
        else if (left < f.hp - 1) f.wound(f.hp - Math.max(1, left));
      }

      const current = 1 - T.MathUtils.smoothstep(Math.hypot(p0.x - seat.at.x, p0.z - seat.at.z), 4, 8);
      if (f.on && f.hero.move === 'swim' && current > 0) {
        // Anything that floats goes where the water goes, and that is not towards her.
        w.set(p0.x - seat.at.x, 0, p0.z - seat.at.z).normalize();
        palm
          .set(w.z, 0, -w.x)
          .multiplyScalar(0.6)
          .add(w)
          .multiplyScalar(current * 5.4 * dt);
        game.solids.move(p0, palm, f.hero.radius, f.hero.height);
        if (f.rand() < dt * 20) game.fx.streaks(v.copy(p0).setY(p0.y + f.rand()), w.clone(), 2, 0xcfe6de);
      }
      if (f.on && f.rand() < dt * 9) {
        const q = airs[Math.floor(f.rand() * airs.length)].box.getCenter(v);
        game.fx.burst('splash', q.add(w.set(f.rand() - 0.5, f.rand() - 0.5, f.rand() - 0.5)), { count: 2, speed: 0.5 });
      }
      let up = 0,
        fast = 6,
        tn = 0.12,
        ts = 0,
        tp = 0;
      // Where the hand rests between sweeps. At zero reach it covers her mouth.
      of(v, -1.36, LAP + 0.22, 1.42);
      let ht = seat.yaw + 0.86;
      if (id === 'stamp' && (busy || spent)) {
        up = warn ? 2.7 * p : 0;
        fast = blow ? 60 : 6;
        tn = 0.25;
      } else if (id === 'draw' && (busy || spent)) {
        up = warn ? 3.7 * ease(clamp(k * 1.15)) : 0;
        fast = blow ? 60 : 5;
        tn = 0.25;
        ts = by * 0.22 * p;
        if (warn && f.rand() < dt * 40) {
          const a = f.rand() * 6.28,
            r = 4 + f.rand() * 7;
          game.fx.streaks(w.set(f.at.x + Math.sin(a) * r, seat.at.y + 0.3 + f.rand(), f.at.z + Math.cos(a) * r), palm.set(-Math.sin(a), 0, -Math.cos(a)).clone(), 2, 0xcfe6de);
        }
      } else if (id === 'pat' && (busy || spent)) {
        // She has felt something. The hand comes up, and thinks, and comes down flat where it was.
        const go = clamp((t - (dur - 0.3)) / 0.3);
        v.copy(f.aim).y = f.floor + (warn ? mix(3.6 * p, 0.5, go * go) : blow ? 0.05 : 0.05 + 1.8 * k);
        ht = f.way + Math.PI;
        tp = warn ? p : blow ? 1 : 1 - ease(k);
        if (warn) f.omen(f.aim, mix(0.5, 1.3, p), k);
        tn = 0.45;
        fast = 14;
      } else if (id === 'brush' && busy) {
        const a = f.way + ((warn ? -80 * p : mix(-80, 80, k)) * Math.PI) / 180;
        v.set(f.at.x + Math.sin(a) * 4, f.floor + 0.12 + (warn ? 1.6 * Math.sin(k * Math.PI) : 0), f.at.z + Math.cos(a) * 4);
        ht = a;
        tp = warn ? p : 1;
        tn = 0.4;
        fast = blow ? 60 : 9;
      } else if (id === 'puff' && (busy || spent)) {
        tp = warn ? 0.28 * p : blow ? 0.31 : 0.25 * (1 - k);
        tn = 0.55;
        fast = 12;
        if (blow && f.rand() < dt * 70) game.fx.streaks(w.copy(face.position), palm.copy(p0).sub(face.position).normalize().clone(), 3, 0xe6f4ee);
      }
      if (id === 'shrug' && busy) tn = warn ? 0.1 + 0.06 * Math.sin(time * 30) * p : 0.5;
      if (id === 'flap' && busy && warn && f.rand() < dt * 30)
        game.fx.burst('lint', w.copy(p0).add(palm.set((f.rand() - 0.5) * 3, 0.1, (f.rand() - 0.5) * 3)), { count: 1, speed: 1 });
      if (stage === 'turns') [ts, tn] = [0.22 * Math.sin(time * 5) * (1 - k), 0.4];
      if (dead) {
        [tn, ts, tp] = [0.08, ASIDE, 1];
        of(v, -0.62, 8.93, 2.55);
      }
      // Until she has been told, her hand stays where it is, at her ear as well: the words say when she takes it away.
      told = dead || (f.phase === 2 && (told || (stage === 'talks' && game.ui.act?.act === 'breathe')));
      if (stage === 'talks') {
        [ts, tn, tp] = [ASIDE, told ? -0.21 : 0.25, told ? 1 : 0];
        if (told) of(v, -2.25, 9.06, 2.25);
      }
      if (told && exhale < 2.9) {
        exhale += dt;
        const { strokes } = chemistry(game);
        for (let i = 0; i < 22; i++) {
          const age = exhale - 0.18 - i * 0.056;
          if (age < 0 || age > 1.5) continue;
          const a = i * 2.4 + age * 4;
          w.set(0, 0.33, 1.62).applyMatrix4(she.head.node.matrixWorld);
          w.z += 0.87 * (1 - Math.exp(-5 * age)) + Math.sin(a) * 0.26;
          w.y += age * (2.2 + 0.32 * Math.cos(i));
          w.x += Math.cos(a) * 0.22;
          strokes.card(w, 0.11 + (i % 5) * 0.09, 'bubble', 0, silver, 0.94 * clamp(3 - 2 * age), 0.35);
        }
      }
      // She looks at whatever it is, as well as she can.
      if (listening()) ts = ASIDE;
      if (f.on && !ts) ts = clamp(Math.atan2((p0.x - seat.at.x) * c - (p0.z - seat.at.z) * s, Math.max(1, (p0.x - seat.at.x) * s + (p0.z - seat.at.z) * c)) * 0.4, -0.5, 0.5);
      tn += 0.21 * Math.sin((noticed * Math.PI) / 0.76);
      if (first) (palm.copy(v), hand.copy(v));
      first = false;
      lift += (up - lift) * damp(blow ? 60 : fast, dt);
      hand.lerp(v, damp(id === 'brush' && blow ? 70 : id === 'pat' && busy ? 26 : 5, dt));
      turn = ht;
      nod += (tn - nod) * damp(3, dt);
      shake += (ts - shake) * damp(3.4, dt);
      reach += (tp - reach) * damp(fast, dt);
      const released = stage === 'over' || (stage === 'talks' && ring.flag('#treadler'));
      if (released) {
        if (game.ui.talking !== core) loose += dt;
        lift = 1.53 + 0.84 * Math.sin(loose * 1.6);
      } else {
        const roll = stage === 'turns' && f.phase === 1 ? Math.sin(k * Math.PI) : f.phase === 1 && id === 'flap' && busy ? (warn ? ease(k) : 1 - ease(k)) : 0;
        she.roll(roll * 0.072);
      }
      she.pose(lift, hand, turn, nod, shake, reach);
      if (released) {
        she.swim(loose, dt, game.ui.talking === core);
        for (const breath of airs) breath.on = false;
      }
      she.head.node.getWorldPosition(face.position).y += 1.2;
      face.updateMatrixWorld();
      knuckles.position.copy(she.knuckle);
      knuckles.updateMatrixWorld();

      const falls = id === 'stones' && busy;
      rock.node.visible = falls || (id === 'stones' && spent && k < 0.5);
      if (falls) {
        const g = warn ? clamp((t - (dur - 0.55)) / 0.55) : 1;
        rock.node.position.copy(f.aim).setY(f.floor + 0.4 + 15 * (1 - g * g));
        rock.node.rotation.set(g * 3, 1, g * 2);
        f.omen(f.aim, mix(0.5, 1.6, p), k);
        if (warn && f.rand() < dt * 24) game.fx.burst('dust', w.copy(f.aim).setY(f.floor + 2.5 + f.rand() * 2), { count: 1, speed: 0.6 });
      }
      const d0 = blow && (id === 'stamp' || id === 'flap' || id === 'shrug') ? f.move.danger[0] : null;
      if (d0 && d0.kind === 'ring') wave.set(w.copy(f.at).setY(f.floor), mix(d0.from, d0.to, k), d0.high);
      else if (id === 'stamp' && warn && t > dur - 0.4) {
        // It has begun under the fluke before that is down.
        const g = clamp((t - dur + 0.4) / 0.4);
        wave.set(w.copy(f.at).setY(f.floor), mix(0.8, 2.4, g), 0.6 * g);
      } else wave.hide();
      // They run on until the ridge has gone by whoever it is meant for.
      const on = warn ? t : dur0 + t;
      if (warn) dur0 = dur;
      ripple.node.visible = id === 'stamp' && (warn ? k > 0.12 : d0?.kind === 'ring' && mix(d0.from, d0.to, k) < Math.hypot(p0.x - f.at.x, p0.z - f.at.z));
      if (ripple.node.visible) {
        const g = NEXT ** ((on * 1.6) % 1);
        ripple.node.position.copy(f.at).setY(seat.at.y + 0.03);
        ripple.node.scale.set(g, warn ? 0.05 + 0.17 * k : 0.24, g);
      }
    },
    reset() {
      f.floor = seat.at.y;
      of(f.at, 1.9, 0, 8.2);
      f.yaw = f.way = seat.yaw;
      for (const q of she.edge) q.skin.uniforms.uTint.value.setScalar(1);
      level = answering = noticed = exhale = loose = 0;
      told = false;
      cut = null;
      lift = shake = reach = 0;
      first = true;
    },
    dispose() {
      she.dispose();
      away(rock, ripple);
      wave.dispose();
      face.removeFromParent();
      knuckles.removeFromParent();
      for (const breath of airs) if (game.solids.zones.includes(breath)) game.solids.zones.splice(game.solids.zones.indexOf(breath), 1);
    },
  };
}
const hand = new T.Vector3();
const m3 = ({ m }: Ring) => {
  m.lathe(
    0,
    0,
    0,
    [
      [-0.7, 0.3],
      [-0.45, 0.75],
      [0.1, 0.9],
      [0.55, 0.6],
      [0.75, 0],
    ],
    7,
    stone,
  );
};

const stones = {
    does: 'It shakes something loose from the roof, and it comes down where you are.',
    active: 0.14,
    harm: 1 as const,
    danger: [{ kind: 'disc' as const, on: 'aim' as const, r: 1, high: 3 }],
    answers: ['away' as const],
  },
  // Slow enough to be seen coming by somebody who has it behind them: it is past the camera half a second before it is at their heels.
  stamp = { active: 1.75, harm: 1 as const, danger: [{ kind: 'ring' as const, on: 'it' as const, from: 2.4, to: 24, thick: 0.5, high: 0.8 }], answers: ['jump' as const], far: 24 },
  draw = { active: 0.2, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'it' as const, r: 3.2, high: 4 }], answers: ['away' as const], pulls: 1, far: 5 },
  puff = {
    active: 0.4,
    harm: 1 as const,
    knock: 4.2,
    sure: 0.9,
    danger: [{ kind: 'lane' as const, long: 8, wide: 1.8, high: 4 }],
    answers: ['behind' as const, 'away' as const],
    far: 8,
  },
  flap = { active: 0.6, harm: 1 as const, danger: [{ kind: 'ring' as const, on: 'it' as const, from: 0, to: 8, thick: 0.5, high: 0.55 }], answers: ['jump' as const], far: 8 },
  pat = { active: 0.16, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'aim' as const, r: 0.75, high: 2.4 }], answers: ['beat' as const, 'away' as const], beat: 0.32 },
  brush = { active: 0.6, harm: 1 as const, danger: [{ kind: 'sweep' as const, long: 7, from: -80, to: 80, thick: 0.9, low: 0, high: 0.8 }], answers: ['jump' as const], far: 7 };
const plan: BossPlan = {
  id: 'treadler',
  name: 'The Treadler',
  flag: '#treadler',
  wants: 'She has held the last pedal down for eleven generations, and nobody has been able to reach her ear and say she can stop.',
  owns: ['plumb'],
  legs: under,
  eager: ['stamp', 'flap', 'brush', 'puff', 'shrug'],
  level: 17,
  wakes: 2.6,
  turns: 1,
  keeps: 24,
  ends: 0.05,
  palette: 'treadles',
  phases: [
    {
      says: 'She brings her tail down, to keep things off the floor.',
      hp: 200,
      rest: 1.6,
      moves: {
        stamp: { ...stamp, does: 'The fluke goes up, and comes down, and the water that was under it goes out along the floor in a ridge.', tell: 1.4, recover: 0.9 },
        draw: { ...draw, does: 'It goes up further, and the water runs in under it, with you, and then it comes down.', tell: 2.0, recover: 1.6 },
        stones: { ...stones, tell: 1.6, sure: 0.9, recover: 1 },
        flap: { ...flap, does: 'Shakes out her tail, with you on it.', tell: 1.2, recover: 1.1 },
        puff: { ...puff, does: 'Lets out a very little breath, at you. Go round the side of her.', tell: 1.3, recover: 1.1 },
      },
    },
    {
      says: 'Something is on her. She brushes it off, as you would a wasp.',
      hp: 200,
      rest: 0.38,
      moves: {
        pat: {
          ...pat,
          knock: 3.4,
          does: 'The hand comes up, and thinks, and comes down flat on you. Rap it on the knuckles and it goes away.',
          tell: 1.45,
          sure: 0.6,
          recover: 1.2,
        },
        brush: { ...brush, knock: 4, does: 'Brushes her lap, all the way round in front.', tell: 1.25, recover: 0.72 },
        puff: { ...puff, does: "Another breath. She can't have many.", tell: 1.2, recover: 1.1 },
        stamp: { ...stamp, does: 'If you are down there again.', tell: 1.3, recover: 0.8 },
        flap: { ...flap, knock: 4, does: 'As before, sooner.', tell: 1.1, recover: 1 },
      },
    },
    {
      says: 'You are at her good ear, and it tickles.',
      hp: 200,
      rest: 1.4,
      moves: {
        shrug: {
          does: 'Shrugs. It goes from her neck to the end of her shoulder.',
          tell: 1.2,
          active: 0.4,
          recover: 1.1,
          harm: 1,
          danger: [{ kind: 'ring', on: 'it', from: 0, to: 5, thick: 0.5, high: 0.6 }],
          answers: ['jump'],
          far: 5,
        },
        pat: { ...pat, does: 'The hand comes up to see what it is.', tell: 1.45, sure: 0.6, recover: 1.2 },
        stones: { ...stones, tell: 1.6, sure: 0.9, recover: 1 },
        brush: { ...brush, does: 'If you are in her lap again.', tell: 1.2, recover: 1.1 },
        stamp: { ...stamp, does: 'If you are down there again.', tell: 1.2, recover: 0.8 },
      },
    },
  ],
  make,
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'algaetile', tint: 0xa8b4a8, cell: 6 });
    m.box(1.9, 0, -3, 6.8, 0.35, 6.6, iron);
    m.zone('water', 0, 0, -0.6, 44, 23, 42, { color: 0x2e8088, clear: 0.72 });
    for (const [x, z] of [
      [-17, 7],
      [17, 7],
      [-17, -14],
      [17, -14],
    ]) {
      m.zone('air', x, 0, z, 2.6, 7, 2.6);
      m.lathe(
        x,
        0,
        z,
        [
          [0, 0.5],
          [0.12, 0.42],
          [0.16, 0.2],
        ],
        10,
        { ...iron, tint: 0xe9b84a },
      );
      for (let i = 0; i < 11; i++)
        m.lathe(
          x + Math.sin(i * 2.1) * 0.3,
          0.5 + i * 0.6,
          z + Math.cos(i * 1.7) * 0.3,
          [
            [0, 0],
            [0.06, 0.07],
            [0.12, 0],
          ],
          6,
          foam,
        );
    }
    mark('treadler', 0, 0, -11, 0);
  },
  /** A turn in the water, with nothing holding her down. */
  async after(r) {
    const { at, yaw } = middle(r, 'treadler'),
      she = await woman(r, at, yaw),
      h = at.clone().add(v3(-0.62, 8.93, 2.55).applyAxisAngle(v3(0, 1, 0), yaw));
    let t = 0;
    r.off(() => she.dispose());
    she.portrait(() => e);
    const e: Entity = r.add({
      ...(thing('scenery', new T.Group(), [], at.clone()) as Entity),
      name: 'treadler',
      yaw,
      face: 1.7,
      focus: (o) => she.face(o),
      radius: 6.4,
      height: 14,
      update(dt: number) {
        const speaking = r.game.ui.talking === e;
        if (!speaking) t += dt;
        she.pose(1.53 + 0.84 * Math.sin(t * 1.6), h, yaw - 0.9, 0.08 + 0.06 * Math.sin(t * 0.7), 0.31 * Math.sin(t * 0.3), 1);
        she.swim(t + 10, dt, speaking);
        she.head.node.getWorldPosition(e.pos).y -= 12;
      },
    });
    return e;
  },
};
export default plan;
