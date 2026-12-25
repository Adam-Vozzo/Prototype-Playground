import * as T from 'three';
import { Arm, drift, paints, repaint, Rota, stand, turn, type MakeActing } from './acting';
import { ease, Foot, pulse, reach, Spring, toward } from './figure';

const FRONT = new T.Vector3(0, 0, 1),
  /** Where the hips go on the stool, and the broom's joint above the floor when its twigs touch. */
  SEAT = new T.Vector3(0.3, 0.6, -0.74),
  TWIGS = 0.4;

/** Forty years of green off the bell, and daylight behind the split where he used to keep a candle. */
const polished = (from: T.Texture, tiles: Record<string, [number, number, number, number]>) =>
  repaint(from, (px, wide) => {
    for (const [name, [x0, y0, w, h]] of Object.entries(tiles))
      for (let y = y0; y < y0 + h; y++)
        for (let x = x0; x < x0 + w; x++) {
          const i = (y * wide + x) * 4,
            v = ((px[i] * 0.4 + px[i + 1] * 0.45 + px[i + 2] * 0.15) / 255) ** 0.62;
          // Bronze by how light it was: brown in the letters, straw on the mouldings, and the streaks rubbed nearly out.
          const k = name.startsWith('glow') ? [0.92 * v, 0.95 * v, 0.9 * v] : [0.12 + 0.98 * v, 0.07 + 0.9 * v, 0.02 + 0.7 * v];
          for (let c = 0; c < 3; c++) px[i + c] = Math.min(255, k[c] * 255);
        }
  });

/**
 * Sexton Hob: sweeps, listens at the gate, sits down when nobody is by. Rings when struck, and holds his bell still after.
 * Look 'provost': no candle, the bell cleaned, and he neither sweeps nor sits: he raps it himself, twice, and listens to how long it lasts.
 */
export const hob: MakeActing = (fig, look) => {
  const { node, bones: b } = fig;
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  for (const o of [b.pole, b.footL, b.footR]) node.add(o);
  const right = new Arm(node, b.armR, b.foreR, b.handR, 0.52, 0.56, V(0.065, -0.24, 0), V(-0.75, -0.2, -0.7)),
    left = new Arm(node, b.armL, b.foreL, b.handL, 0.52, 0.56, V(-0.065, -0.24, 0), V(0.75, -0.2, -0.7));
  const mats = paints(node),
    dull = mats[0]?.uniforms.map.value as T.Texture | undefined;
  let office = false,
    bright: T.Texture | undefined;
  type Job = 'sweep' | 'listen' | 'sit' | 'ring';
  const usual = new Rota<Job>([
      ['sweep', 15],
      ['listen', 9],
      ['sweep', 11],
      ['sit', 20],
    ]),
    duty = new Rota<Job>([
      ['listen', 7],
      ['ring', 9],
      ['listen', 12],
      ['ring', 9],
    ]);
  let jobs = usual;
  const wear = (l?: string) => {
    office = l === 'provost';
    jobs = office ? duty : usual;
    if (office && dull) bright ??= polished(dull, node.userData as Record<string, [number, number, number, number]>);
    for (const m of mats) m.uniforms.map.value = office ? bright : dull;
  };
  wear(look);
  const homes = [V(0.17, 0, 0.02), V(-0.17, 0, 0.02)],
    feet = homes.map((h) => new Foot(h.clone(), 0.55, 0.09, 0.55)),
    calm = V(0, 0, 0),
    home = V(0, 0, 0);
  const swingX = new Spring(60, 1.5),
    swingZ = new Spring(60, 1.5),
    tongueX = new Spring(34, 1.4),
    tongueZ = new Spring(34, 1.4),
    rope = new Spring(46, 2),
    thread = new Spring(30, 1.6),
    sink = new Spring(110, 13);
  const at = V(0, 0, 0),
    foot = V(0, 0, 0),
    fist = V(0, 0, 0),
    along = V(0, 1, 0),
    fingers = V(0, 0, 0),
    thumb = V(0, 0, 0),
    to = V(0, 0, 0),
    local = [V(0, 0, 0), V(0, 0, 0)];
  let stroke = 0,
    sat = 0,
    headYaw = 0,
    headTilt = 0,
    lit = 1,
    swish = 0,
    rapped = false;

  return {
    wear,
    face: b.bell,
    at: V(0, -0.34, 0.3),
    half: 0.5,
    update(m) {
      const { dt, time: t, game: g } = m;
      // He gets up for company. He was brought up in a tower, but he was brought up.
      if (m.near > 0.3 && jobs.now === 'sit') jobs.to('listen');
      jobs.step(m.talk > 0.5 ? 0 : dt, 1.8);
      if (m.talk > 0.5) jobs.to('listen');
      const sitting = jobs.now === 'sit',
        sweep = jobs.of('sweep') * (1 - m.talk) * (1 - m.dread) * (1 - 0.8 * m.near),
        listen = jobs.of('listen') * (1 - m.near);
      sat += ((sitting ? 1 : 0) - sat) * toward(dt, 1.5);
      // Two knuckles on his own rim, and then the hand open beside it, to feel it go. For the real Toll, one for every beat.
      const ring = Math.max(jobs.of('ring') * (1 - m.talk), m.as('ring'), office ? m.dread : 0),
        beat = jobs.now === 'ring' ? jobs.t : t % 9,
        knock = ring * Math.max(pulse(beat, 1.7, 0.28), pulse(beat, 3.1, 0.28));
      if (knock > 0.8 !== rapped) {
        rapped = !rapped;
        if (rapped) {
          swingZ.v -= 2.2;
          thread.v += 2;
          if (g.player.pos.distanceToSquared(node.position) < 500) g.sound.play('bell-low', b.bell.getWorldPosition(to), { gain: 0.3, pitch: 1 });
        }
      }

      if (m.struck) {
        swingX.v += 6;
        swingZ.v += 4;
        thread.v += 6;
        sink.v += 1.2;
      }
      if (m.blow) swingZ.v += 1.4;

      /* feet first: he backs onto the stool a step at a time */
      for (const [i, f] of feet.entries()) {
        home.copy(homes[i]);
        if (sitting) home.add(to.set(0.24, 0, -0.4));
        else home.z += 0.04 * Math.sin(stroke * 0.5 + i * 2) * sweep;
        if (f.step(dt, node, calm, feet[1 - i].t >= 1, home)) {
          sink.v += 0.7;
          swingX.v += 1;
          if (m.near > 0.05) g.sound.play('beadle-step', f.at, { gain: 0.25, pitch: 1.1 });
        }
        f.local(node, local[i]);
      }

      stroke += dt * 2.5 * sweep;
      const push = Math.sin(stroke),
        sway = 0.03 * drift(t * 0.8) * (1 - sat) + 0.045 * push * sweep;
      const lean = 0.12 + 0.2 * sweep + 0.1 * listen + 0.08 * m.talk + 0.12 * m.dread + 0.1 * sat,
        breath = Math.sin(t * 1.3);
      b.hips.position.set(sway + (local[0].x + local[1].x) * 0.35, 0.92 - 0.04 * sweep - sink.step(dt) - 0.04 * m.dread, (local[0].z + local[1].z) * 0.3 - lean * 0.16);
      b.hips.position.lerp(SEAT, sat);
      turn(b.hips, lean * 0.45, 0.16 * push * sweep, -sway * 0.8);
      turn(b.chest, lean * 0.55, 0.26 * push * sweep + m.yaw * 0.18, sway * 0.6);
      b.torso.scale.set(1 + 0.014 * breath, 1, 1 + 0.014 * breath);

      /* the bell: what was a visor is a window now */
      const hush = m.cross > 0.1 && m.cross < 0.86 ? 1 : 0;
      if (hush) {
        swingX.v *= 1 - toward(dt, 9);
        swingZ.v *= 1 - toward(dt, 9);
      }
      const yaw = Math.max(-1, Math.min(1, m.yaw)) + 0.5 * listen + 0.25 * drift(t, 3) * (1 - m.near) * (1 - sweep) + 0.2 * push * sweep,
        tilt = m.tilt * 0.9 + 0.32 * sweep + 0.2 * sat * (1 - m.near) + 0.12 * m.dread + 0.12 * m.as('sad');
      headYaw += (yaw - headYaw) * toward(dt, 3.4);
      headTilt += (tilt - headTilt) * toward(dt, 3.4);
      const cock = 0.32 * Math.max(listen, ring * ease((beat - 3.8) * 1.5)) + 0.16 * m.talk * drift(t * 1.4, 5) + 0.2 * m.as('think') - 0.1 * m.as('sad') + 0.09 * m.as('shrug');
      b.neck.quaternion.identity();
      turn(
        b.neck,
        headTilt - lean * 0.7 + 0.05 * m.saying * Math.sin(t * 5.2) + 0.12 * m.as('nod') * Math.sin(t * 4.5) + 0.04 * m.as('laugh') * Math.sin(t * 13),
        headYaw * 0.8 + 0.1 * m.as('shake') * Math.sin(t * 5),
        cock,
      );
      const sx = swingX.step(dt),
        sz = swingZ.step(dt);
      b.bell.rotation.set(sx * 0.4, 0, sz * 0.4);
      b.clapper.rotation.set(-headTilt * 0.7 + tongueX.step(dt, -sx * 1.8) * 0.8, 0, tongueZ.step(dt, -sz * 1.8 - cock));
      b.rope.rotation.set(-headTilt + rope.step(dt, -sx * 1.4), 0, -cock + 0.03 * Math.sin(t * 0.9));
      turn(b.needle, thread.step(dt, -sx) * 0.6 + 0.05 * Math.sin(t * 1.6), 0, 0.06 * Math.sin(t * 1.1) - cock);
      // The candle leans when he speaks, and he cups it from the reed.
      lit += (1 - 0.5 * m.dread * (0.5 + 0.5 * Math.sin(t * 3)) - lit) * toward(dt, 4);
      const flame = lit * (0.94 + 0.06 * Math.sin(t * 8.3) + 0.04 * Math.sin(t * 13.7));
      b.slit.scale.y = Math.max(0.05, (0.85 + 0.45 * m.saying * (0.5 + 0.5 * Math.sin(t * 10.5)) + 0.25 * m.as('laugh')) * (1 - 0.85 * m.shut));
      if (office) b.flame.scale.setScalar(1e-4);
      else b.flame.scale.set(1, flame / Math.max(0.3, b.slit.scale.y), 1);
      turn(b.flame, 0, 0, 0.14 * m.saying * Math.sin(t * 9) + 0.05 * Math.sin(t * 2.3));

      for (const [i, side] of (['L', 'R'] as const).entries()) {
        const o = b['foot' + side];
        o.position.copy(local[i]).setY(local[i].y + 0.09);
        o.quaternion.identity();
        turn(o, feet[i].t < 1 ? 0.3 * Math.sin(feet[i].t * Math.PI) : 0, i ? -0.12 : 0.12);
        reach(node, b['thigh' + side], b['shin' + side], 0.43, 0.4, o.position, FRONT, 1);
        b['hemF' + side].rotation.set(-0.75 * sat - lean * 0.4, 0, 0);
        b['hemB' + side].rotation.set(0.5 * sat - lean * 0.4, 0, 0);
      }

      /* the broom that was a snuffer: twigs down, cotton up */
      const pull = m.as('pull');
      foot.set(-0.42, 0, 0.44)
        .lerp(to.set(-0.2 + 0.32 * push, 0.02 * (1 + Math.cos(stroke)), 0.84), sweep)
        .lerp(to.set(-0.3, 0, -0.16), sat);
      fist.set(-0.47, 1.14, 0.36)
        .lerp(to.set(-0.56 + 0.1 * push, 1.16, 0.44), sweep)
        .lerp(to.set(-0.28, 1.0, -0.36), sat)
        .lerp(to.set(-0.4, 1.24, 0.42), listen);
      along.copy(fist).sub(foot).normalize();
      // For the lever: out to his right with the crook of it, and down.
      const heave = pull * (0.5 - 0.5 * Math.cos(t * 2.6));
      along.lerp(to.set(-0.9, 0.62 - 0.5 * heave, 0.22), 0.85 * pull).normalize();
      fist.lerp(to.set(-0.52, 1.2, 0.36), pull);
      at.copy(foot).addScaledVector(along, TWIGS).lerp(to.copy(fist).addScaledVector(along, -0.9), pull);
      stand(b.pole, node, at, along, FRONT);
      const held = to.copy(fist).sub(at).dot(along);
      right.grip(fist.copy(at).addScaledVector(along, held), along);

      // The left helps with the broom, or talks, or comes up to stop the ringing.
      left.grip(fist.addScaledVector(along, -0.44), along);
      left.keep();
      const say = m.saying * Math.sin(t * 3.6),
        point = Math.max(m.as('point'), pull * 0.4),
        cup = Math.max(hush, listen, m.dread * 0.7 * (1 - m.talk));
      at.set(0.5, 0.62, 0.16)
        .lerp(to.set(0.34, 0.78, 0.02), sat)
        .lerp(to.set(0.42, 1.04 + 0.05 * say, 0.76), Math.max(0.7 * m.talk, m.as('offer')))
        .lerp(to.set(0.5, 1.42, 0.8), point)
        .lerp(to.set(0.88, 1.16, 0.44), m.as('shrug'))
        .lerp(to.set(0.6, 1.62, 0.2), cup);
      if (ring > 0.01) {
        // Beside the rim, back a little, and on it.
        const still = ease((beat - 3.7) * 1.5);
        at.lerp(to.set(0.62 - 0.1 * knock - 0.02 * still, 1.5 + 0.1 * still, 0.36), ring);
      }
      const open = Math.max(m.as('offer'), m.as('shrug'), 0.5 * m.talk);
      fingers.set(0.05, -1, 0.1).lerp(to.set(-0.1, -0.1, 1), Math.max(open, point)).lerp(to.set(-0.35, 1, 0.1), cup);
      thumb.set(0, 0.1, 1).lerp(to.set(1, 0.3, 0.2), open).lerp(to.set(-0.2, 1, 0), point).lerp(to.set(-1, 0, 0.4), cup);
      if (ring > 0.01) {
        fingers.lerp(to.set(-0.5, 0.85, 0.1), ring);
        thumb.lerp(to.set(-0.7, 0.2, 0.7), ring);
      }
      left.put(at, fingers.normalize(), thumb.normalize());
      left.mix(1 - ease(sweep * 1.6));
      b.gripL.rotation.set(0, 0, -(0.3 + 0.8 * sweep - 0.2 * open));
      b.gripR.rotation.set(0, 0, 1.1);
      const way = Math.sign(Math.cos(stroke));
      if (sweep > 0.6 && way !== swish) {
        swish = way;
        if (g.player.pos.distanceToSquared(node.position) < 160) {
          g.sound.play('step-cloth', node.position, { gain: 0.3, pitch: 0.7 });
          g.fx.burst('dust', node.localToWorld(to.copy(foot).setY(0.05)), { count: 2, size: 0.5, speed: 0.6 });
        }
      }
    },
  };
};
