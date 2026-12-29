import * as T from 'three';
import { chemistry } from '../sim/elements';
import { Arm, Cue, drift, Rota, stand, turn, type MakeActing } from './acting';
import { ease, pulse, Spring, toward } from './figure';

const POT = new T.Vector3(-0.04, 0, 1.22);
/** The stove door, just in front of it, and which way a poker comes out of it. */
const DOOR = new T.Vector3(0.93, 0.7, 0.2),
  OUT = new T.Vector3(0.62, 0.16, 0.77).normalize();

/** Seconds from one pull of the thread to the next, when she sews somebody up (story/scenes/sewn.ts). */
export const PULL = 0.62;
const GOLD = new T.Color(0xe9b44c);

/** Mother Oakum: stirs, pokes the stove she is, dozes when nobody is by, and pulls her head in when things clang. Look 'bowl': a second one is out. */
export const oakum: MakeActing = (fig, look) => {
  const { node, bones: b } = fig;
  // The second bowl, for somebody she made.
  let two = look === 'bowl';
  const right = new Arm(node, b.armR, b.foreR, b.handR, 0.42, 0.38, new T.Vector3(0.05, -0.15, 0), new T.Vector3(-0.8, -0.35, -0.5)),
    left = new Arm(node, b.armL, b.foreL, b.handL, 0.42, 0.38, new T.Vector3(-0.05, -0.15, 0), new T.Vector3(0.5, -0.4, 0.7));
  const jobs = new Rota<'stir' | 'poke' | 'rest'>([
    ['stir', 13],
    ['poke', 7.5],
    ['stir', 9],
    ['rest', 8],
  ]);
  const sews = new Cue(),
    hem = new T.Vector3(),
    back = new T.Matrix4(),
    piece = [new T.Vector3(), new T.Vector3()];
  const hide = new Spring(70, 11),
    braid = [new Spring(40, 2.6), new Spring(38, 2.4)],
    swing = [new Spring(40, 2.6), new Spring(38, 2.4)],
    door = new Spring(60, 6),
    lidUp = new Spring(300, 14);
  const at = new T.Vector3(),
    along = new T.Vector3(),
    fingers = new T.Vector3(),
    thumb = new T.Vector3(),
    tip = new T.Vector3(),
    front = new T.Vector3(0, 0, 1),
    world = new T.Vector3();
  let w = 0,
    tucked = 0,
    doze = 0,
    steam = 0,
    smoke = 0,
    boil = 0,
    jabs = 0,
    headYaw = 0,
    lastYaw = 0,
    lastTilt = 0;

  return {
    wear: (l) => void (two = l === 'bowl'),
    face: b.head,
    at: new T.Vector3(0, 0.02, 0.17),
    half: 0.36,
    update(m) {
      const { dt, time: t, game: g } = m;
      const busy = 1 - m.talk;
      jobs.step(m.talk > 0.5 && jobs.now === 'poke' ? 0 : dt, 2.4);
      if (m.talk > 0.5) jobs.to('stir');
      const poke = jobs.of('poke') * busy,
        up = Math.max(m.as('point'), m.as('offer'), m.as('shrug')),
        sew = m.as('sew'),
        stir = Math.min(1, jobs.of('stir') + jobs.of('poke') * 0.4) * (1 - 0.4 * m.talk) * (1 - up) * (1 - sew);

      // Dozing: only when left alone, and only between jobs.
      doze += ((jobs.now === 'rest' && m.near < 0.1 ? 1 : 0) - doze) * toward(dt, m.near > 0.1 ? 7 : 0.6);
      const nod = doze * (0.5 + 0.5 * Math.sin(t * 0.9));

      // In goes the head: all the way for a blow, half way for the reed.
      if (m.struck) hide.v += 9;
      tucked += ((m.cross > 0.45 ? 1 : 0) - tucked) * toward(dt, m.cross > 0.45 ? 26 : 2.2);
      const inn = Math.max(0, Math.min(1.05, hide.step(dt, tucked)));

      const breath = Math.sin(t * 1.25);
      turn(b.chest, 0.03 + 0.012 * breath + 0.05 * poke + 0.08 * m.talk + 0.05 * m.as('offer') + 0.16 * sew, 0.1 * poke + m.yaw * (0.08 * m.talk + 0.2 * sew), -0.16 * poke + 0.012 * drift(t));
      b.chest.scale.setScalar(1 + 0.008 * breath);
      b.chest.position.y += 0.006 * breath;

      // The neck is long and does most of the talking.
      const crane = m.near * 0.5 + m.talk * 0.5;
      b.neck1.position.lerp(at.set(0, 0.46, 0.04), inn);
      b.neck2.position.multiplyScalar(1 - 0.72 * inn + 0.1 * crane);
      b.head.position.multiplyScalar(1 - 0.8 * inn + 0.08 * crane);
      const yaw = Math.max(-1.25, Math.min(1.25, m.yaw * (1 - 0.8 * poke) + 1.05 * poke + 0.2 * drift(t, 2) * (1 - m.near))),
        tilt = m.tilt * (1 - inn * 0.6) + 0.1 * jobs.of('stir') * (1 - m.near) + 0.55 * nod - 0.12 * m.as('laugh') + 0.1 * m.as('sad');
      const bob = m.saying * (0.045 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 11.1)) + 0.09 * m.as('laugh') * Math.sin(t * 15);
      const k = 1 - inn * 0.7;
      headYaw += (yaw - headYaw) * toward(dt, 4.5);
      turn(b.neck1, (0.08 * crane + tilt * 0.2 + 0.1 * nod) * k, headYaw * 0.3 * k, 0.04 * drift(t, 1) * k);
      turn(b.neck2, (-0.12 * crane + tilt * 0.2) * k, headYaw * 0.3 * k);
      turn(b.head, (tilt * 0.6 + bob + 0.16 * m.as('nod') * Math.sin(t * 6.5)) * k + 0.15 * inn, headYaw * 0.45 * k + 0.16 * m.as('shake') * Math.sin(t * 7), 0.12 * m.as('think') - 0.1 * m.as('sad') + 0.05 * m.talk * drift(t * 2.2, 4));
      turn(b.jaw, m.saying * (0.13 + 0.12 * Math.sin(t * 17)) + 0.16 * m.as('laugh') + 0.08 * nod);
      // Lids open a little further than they were carved, and never all the way.
      const lids = -0.3 + 0.22 * m.as('sad') - 0.25 * m.cross + 1.25 * Math.max(m.shut, doze, m.as('laugh') * 0.8);
      turn(b.lidL, lids);
      turn(b.lidR, lids);

      const dy = (headYaw - lastYaw) / Math.max(dt, 1e-3),
        dx = (tilt + bob - lastTilt) / Math.max(dt, 1e-3);
      lastYaw = headYaw;
      lastTilt = tilt + bob;
      for (const [i, side] of (['L', 'R'] as const).entries()) {
        braid[i].v += Math.max(-4, Math.min(4, dy)) * dt * 5;
        swing[i].v += Math.max(-4, Math.min(4, dx)) * dt * 6;
        const z = braid[i].step(dt),
          x = swing[i].step(dt);
        turn(b[`braid${side}1`], x * 0.6 - tilt * 0.8 - inn * 0.5, 0, z * 0.7 + (i ? -1 : 1) * (0.03 + 0.5 * inn));
        turn(b[`braid${side}2`], x * 0.9, 0, z);
      }

      // The ladle goes round with or without her: left alone, it leans on the rim.
      w += dt * (0.4 + 1.5 * stir) * (stir > 0.05 ? 1 : 0);
      tip.set(Math.cos(w) * 0.1, 0.32, Math.sin(w) * 0.1).add(POT);
      along.set(-0.17 + 0.03 * Math.cos(w + 1), 0.86, 0.92 + 0.03 * Math.sin(w + 1)).sub(tip).normalize();
      thumb.set(-0.42, 0.86, -0.28).normalize();
      along.lerp(thumb, 1 - Math.min(1, stir * 1.6)).normalize();
      at.copy(tip).addScaledVector(along, 0.03);
      stand(b.ladle, node, at, along, front);
      at.copy(tip).addScaledVector(along, 0.53);
      right.grip(at, along);
      right.keep();
      const wag = m.saying * Math.sin(t * 5.2);
      at.set(-0.5, 0.6, 0.72)
        .lerp(world.set(-0.34, 1.0 + 0.04 * wag, 0.86), Math.max(m.as('point'), 0.55 * m.talk * (0.5 + 0.5 * Math.sin(t * 0.9))))
        .lerp(world.set(-0.22, 0.82, 0.95), m.as('offer'))
        .lerp(world.set(-0.72, 0.9, 0.7), m.as('shrug'));
      fingers.set(0.25, -0.35 + 0.5 * up, 0.9);
      thumb.set(0.35, 1, 0.1).lerp(world.set(-1, 0.25, 0.1), Math.max(m.as('offer'), m.as('shrug')));
      right.put(at, fingers, thumb);
      right.mix(1 - Math.min(1, stir * 1.8));
      // The hand that had the ladle has a needle in it: in at the side of whoever stands there, and the thread drawn out long.
      const s = sews.step(dt, sew);
      if (sew > 0.02) {
        const { pos } = g.player,
          u = (s / PULL) % 1,
          far = 0.05 + 0.4 * (ease(u / 0.4) - ease((u - 0.62) / 0.38));
        hem.set(pos.x, pos.y + 0.52, pos.z).applyMatrix4(back.copy(node.matrixWorld).invert());
        // In at the side of theirs that is by the pot, and out of it over the pot and up.
        hem.x += 0.17;
        hem.z += 0.1;
        along.set(0.62, 0.76, 0.1).normalize();
        at.copy(hem).addScaledVector(along, far);
        right.keep();
        right.put(world.copy(at).addScaledVector(along, 0.13), fingers.copy(along).negate(), thumb.set(0, 1, 0.3));
        right.mix(sew);
        // A thread hangs until it is pulled: what it is longer than the way from the hem to the hand is slack.
        const { strokes } = chemistry(g),
          slack = 0.42 * Math.sqrt(Math.max(0, 1 - (far / 0.45) ** 2)) * (0.35 + 0.65 * ease(far / 0.12));
        for (let i = 0; i <= 10; i++) {
          const k = i / 10,
            hangs = 4 * k * (1 - k);
          piece[i % 2].copy(hem).lerp(at, k);
          piece[i % 2].y -= slack * 0.55 * hangs;
          piece[i % 2].z += slack * 0.3 * hangs;
          node.localToWorld(piece[i % 2]);
          if (i) strokes.line(piece[(i + 1) % 2], piece[i % 2], 0.016, 'thread', 0, GOLD, sew, 0.15);
        }
      }

      // The poker is a walking stick to somebody who doesn't walk. Jab, jab, consider, jab.
      const p = jobs.now === 'poke' ? jobs.t : 0;
      const inside = poke * (pulse(p, 2.4, 0.5) + pulse(p, 3.3, 0.45) + pulse(p, 5, 0.6));
      const prod = ease((p - 1) / 0.9) * (1 - ease((p - 5.9) / 0.9)) * (jobs.now === 'poke' ? busy : 0);
      door.step(dt, p > 0.8 && p < 6.6 ? 1.9 : 0);
      turn(b.door, 0, -Math.max(0, door.x), 0);
      if (Math.floor(inside * 1.9) > jabs) {
        g.fx.burst('ember', b.ember.getWorldPosition(world), { count: 5, speed: 1.5 });
        g.sound.play('clink', world, { gain: 0.25, pitch: 0.7 });
        smoke = 2;
      }
      jabs = Math.floor(inside * 1.9);
      along.set(0.05, 1, -0.08).normalize().lerp(OUT, prod).normalize();
      at.set(1.0, 0.875, 0.7).lerp(world.copy(DOOR).addScaledVector(OUT, 0.7 - 0.24 * inside), prod);
      stand(b.poker, node, at, along, front);
      at.addScaledVector(along, 0.08);
      left.grip(at, along);
      b.ember.scale.set(1, 1 + 0.06 * Math.sin(t * 9.1) + 0.1 * inside, 1);

      if (!two) b.bowl2.scale.setScalar(1e-4);

      // The kettle is always about to say something.
      boil = Math.max(0.12, boil - dt * 0.25, m.cross);
      if (Math.sin(t * 0.7) > 0.93) boil = Math.max(boil, 0.55);
      if (m.struck) lidUp.v += 1.6;
      if (Math.random() < dt * 14 * boil) lidUp.v += 0.12 + 0.3 * boil * Math.random();
      const hop = Math.max(0, lidUp.step(dt));
      if (lidUp.x < 0) lidUp.v = Math.abs(lidUp.v) * 0.3;
      b.lid.position.y += hop;
      turn(b.lid, hop * 2, 0, hop * 3 * Math.sin(t * 3));
      turn(b.kettle, 0.02 * boil * Math.sin(t * 31), 0, 0.02 * boil * Math.sin(t * 27));
      // The water has been in: nothing on her boils, and nothing smokes.
      const { events, flags } = g.save;
      if (events['#treadler'] && !events['#drained'] && !flags['oakum.lit']) turn(b.kettle, 0, 0, 0);
      else if (m.game.player.pos.distanceToSquared(node.position) < 900) {
        if ((steam -= dt * (0.5 + 2.2 * boil)) < 0) {
          steam = 0.55;
          if (two && Math.random() < 0.4) g.fx.steam(b.bowl2.localToWorld(world.set(0, 0.08, 0)), along.set(0.1, 1, 0), 0.25);
          b.spout.getWorldPosition(world);
          g.fx.steam(world, along.set(0.35, 1, 0.05).applyQuaternion(node.quaternion), 0.5 + 0.7 * boil);
        }
        if ((smoke -= dt * (1 + 3 * prod)) < 0) {
          smoke = 1.6;
          world.set(-0.57, 2.72, -0.61).applyMatrix4(node.matrixWorld);
          g.fx.burst('smoke', world, { count: 1, size: 0.8 });
        }
      }
      for (const [i, side] of (['L', 'R'] as const).entries()) turn(b['foot' + side], 0.05 * drift(t, 5 + i) + 0.12 * m.as('laugh') * Math.sin(t * 9 + i * 2), 0, 0.06 * drift(t * 1.3, 8 + i));
    },
  };
};
