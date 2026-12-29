import * as T from 'three';
import { Arm, Cue, drift, Hands, Rota, Stance, turn, type MakeActing, type Pose } from './acting';
import { ease, pulse, reach, Spring, toward } from './figure';

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const SIDES = ['L', 'R'] as const;

/**
 * Pim Latchet: knees over his ears and one hand on the wall, wherever he is. If there is no wall he puts his hand on it all the
 * same. One eye on you, one on the drop. `stuck`: sat on his plank with his eyes shut. `happy`: sat on the ground, feet in the water.
 * `climb`: flat against the wall he faces, and as he is moved down it hands and feet stay where they were put until it is their turn.
 * Acts for that: `left` and `right`, a foot let down to see whether there is anything.
 */
export const pim: MakeActing = (fig, look) => {
  const { node, bones: b } = fig;
  const arm = (k: 'L' | 'R', s: number) => new Arm(b.root, b['arm' + k], b['fore' + k], b['hand' + k], 0.4, 0.44, V(0, 0, 0), V(s * 0.7, -0.6, -0.5)),
    hands = new Hands([arm('L', 1), arm('R', -1)]),
    hand = hands.to.bind(hands);
  const jobs = new Rota<'look' | 'knot' | 'drop' | 'spit' | 'tall' | 'lean'>([
    ['look', 4],
    ['knot', 8],
    ['drop', 4],
    ['tall', 5],
    ['look', 3],
    ['spit', 3.2],
    ['lean', 5],
  ]);
  const stance = new Stance(node, b.root, [V(0.43, 0.27, -0.04), V(-0.43, 0.27, -0.04)], 0.6, 0.12, 0.3),
    sink = new Spring(130, 11),
    flinch = new Spring(80, 10),
    plank = new Spring(60, 4),
    spits = new Cue();
  const at = V(0, 0, 0),
    to = V(0, 0, 0),
    side = V(0, 0, 0),
    knee = V(0, 0, 0),
    thigh = V(0, -0.3, 1),
    /** The wall under his left hand, in the world, and 0..1 whether there is one. */
    wall = V(0, 0, 0),
    face = V(0, 0, 0);
  let sat = look === 'stuck' || look === 'happy',
    wet = look === 'happy',
    climbs = look === 'climb',
    solid = 0,
    found = false,
    feel = 0,
    headY = 0,
    headX = 0,
    spat = 0;
  // A different foot every time you meet him.
  const sore = Math.random() < 0.5 ? 'L' : 'R';

  // Wrist, which way the fingers point, which way the palm faces.
  const flat: Pose = [V(0.62, 0.9, 0.2), V(0.1, 1, 0.12), V(1, 0, 0)],
    grab: Pose = [V(0.6, 1.02, 0.34), V(0.1, 0.9, 0.35), V(1, 0, 0)],
    lap: Pose = [V(0.36, 0.6, 0.3), V(0.1, -0.75, 0.5), V(-0.3, -0.6, -0.3)],
    tie: Pose = [V(0.17, 0.63, 0.4), V(-0.6, 0.35, 0.5), V(-0.5, 0.2, -0.8)],
    cup: Pose = [V(0.09, 0.74, 0.42), V(-0.35, 0.35, 0.85), V(0, 0.8, -0.6)],
    rub: Pose = [V(0.07, 0.7, 0.42), V(-0.1, 0.75, 0.6), V(-1, 0, 0)],
    say: Pose = [V(0.46, 0.78, 0.42), V(0.35, 0.65, 0.6), V(-0.4, 0.5, -0.3)],
    show: Pose = [V(0.34, 0.86, 0.56), V(0.1, 0.05, 1), V(-0.5, -0.8, 0)],
    give: Pose = [V(0.26, 0.66, 0.56), V(-0.05, -0.05, 1), V(0, 1, -0.1)],
    wide: Pose = [V(0.6, 0.86, 0.36), V(0.75, 0.6, 0.35), V(0, 0.6, 0.8)],
    chin: Pose = [V(0.13, 0.67, 0.42), V(-0.3, 1, -0.1), V(0, 0.2, -1)],
    hush: Pose = [V(0.27, 0.7, 0.36), V(0.02, 1, 0.05), V(-1, 0, -0.35)],
    out: Pose = [V(0.8, 1.2, 0.34), V(0.8, 0.5, 0.3), V(0.1, -0.7, 0.7)],
    slap: Pose = [V(0.4, 1.0, 0.02), V(-0.05, -0.3, 1), V(0, -1, -0.2)],
    nape: Pose = [V(0.27, 1.0, -0.06), V(-0.75, 0.35, -0.5), V(-0.4, 0, 1)],
    floor: Pose = [V(0.56, 0.05, 0.02), V(0.3, -0.08, 0.95), V(0, -1, 0)],
    prop: Pose = [V(0.44, 0.05, -0.42), V(0.5, -0.08, -0.85), V(0, -1, 0)];

  /** Going down a wall. How far he has gone is the only clock it has: standing still, he holds still. */
  const STEP = 0.62;
  const pad: Pose = [V(0, 0, 0), V(0.22, 1, 0.06), V(0, 0, 1)];
  let planted = 0;
  function climbing({ time: t, game: g, saying, as }: Parameters<ReturnType<MakeActing>['update']>[0]) {
    const gone = -node.position.y / STEP,
      // Left hand and right foot together, then the other two. A pad is held for three quarters of the way.
      limb = (half: number) => {
        const u = (((gone + half) % 1) + 1) % 1,
          back = Math.max(0, u - 0.75) / 0.25;
        return { up: u < 0.75 ? (u / 0.75 - 0.5) * STEP * 0.75 : (0.5 - ease(back)) * STEP * 0.75, off: Math.sin(back * Math.PI) * 0.13 };
      },
      breath = Math.sin(t * 5.2),
      count = Math.floor(gone * 2);
    if (count !== planted) {
      planted = count;
      g.sound.play('step-cloth', node.position, { gain: 0.4, pitch: 0.7 + 0.1 * (count % 3) });
    }
    b.hips.position.y += 0.3 + 0.02 * breath;
    b.hips.position.z += 0.06;
    b.hips.position.x += 0.05 * Math.sin(gone * 2 * Math.PI);
    turn(b.hips, 0.1, 0, 0.09 * Math.sin(gone * 2 * Math.PI));
    turn(b.chest, 0.02, 0, -0.1 * Math.sin(gone * 2 * Math.PI));
    b.chest.scale.setScalar(1 + 0.02 * breath);
    // Down past his own elbow, on the side the foot is being tried.
    const side = as('left') - as('right');
    headY += (0.95 * side + 0.25 * Math.sin(t * 0.9) - headY) * 0.12;
    turn(b.head, 0.3 + 0.18 * Math.abs(side) + 0.05 * breath * saying, headY, 0.1 * side);
    turn(b.jaw, saying * (0.14 + 0.2 * Math.abs(Math.sin(t * 9.4))));
    b.throat.scale.set(1.12 + 0.2 * breath, 1.05, 1.15 + 0.2 * breath);
    for (const [i, k] of SIDES.entries()) {
      const s = i ? -1 : 1,
        arm = limb(i ? 0.5 : 0),
        leg = limb(i ? 0 : 0.5),
        tries = as(i ? 'right' : 'left');
      pad[0].set(0.44, 1.32 + arm.up, 0.5 - arm.off);
      hand(i, pad, 1);
      // Knees right out to the side, as one is made for it.
      at.set(s * (0.42 + 0.04 * tries * Math.sin(t * 7)), 0.42 + leg.up - 0.3 * tries + 0.05 * tries * Math.sin(t * 9), 0.45 - leg.off - 0.1 * tries);
      knee.set(s, 0.25, 0.1);
      const q = reach(b.root, b['thigh' + k], b['shin' + k], 0.6, 0.66, at, knee, thigh);
      b['foot' + k].quaternion.copy(q).invert();
      turn(b['foot' + k], -1.25, s * 0.5, 0);
      b['wrap' + k].scale.setScalar(k === sore ? 1 : 0.001);
      turn(b['eye' + k], 0.35, -s * 0.2 + 0.3 * side);
      turn(b['lid' + k], -0.6);
    }
    turn(b.plank, 0, 0, 0.12 * Math.sin(gone * 2 * Math.PI));
    b.knot.scale.setScalar(0.001);
  }

  /** Anything solid within reach of his left hand? */
  function grope(m: Parameters<ReturnType<MakeActing>['update']>[0]) {
    b.root.localToWorld(at.set(0.1, 0.95, 0.1));
    let best = 1.02;
    found = false;
    for (const a of [0, 0.5, -0.5, 1]) {
      side.set(Math.cos(a), 0, Math.sin(a)).transformDirection(b.root.matrixWorld);
      const hit = m.game.solids.ray(at, side, best);
      if (!hit || Math.abs(hit.normal.y) > 0.4) continue;
      best = hit.distance * 0.92;
      wall.copy(hit.point).addScaledVector(hit.normal, 0.035);
      found = true;
    }
  }

  return {
    face: b.head,
    at: V(0, 0.05, 0.16),
    half: 0.36,
    wear(l) {
      sat = l === 'stuck' || l === 'happy';
      wet = l === 'happy';
      climbs = l === 'climb';
    },
    update(m) {
      if (climbs) return climbing(m);
      const { dt, time: t, game: g } = m,
        alone = 1 - m.talk,
        up = sat ? 0 : 1,
        calm = wet ? 1 : 0,
        stuck = sat && !wet ? 1 : 0;
      jobs.step(m.talk > 0.5 ? 0 : dt, 3.4);
      if (m.talk > 0.5) jobs.to('look');
      const job = (k: Parameters<typeof jobs.of>[0]) => jobs.of(k) * alone * up,
        lean = Math.max(job('lean'), m.as('lean') * up),
        cling = m.as('cling') * up,
        spitT = spits.step(dt, Math.max(m.as('spit'), jobs.now === 'spit' ? job('spit') : 0)),
        spit = Math.max(m.as('spit'), job('spit')),
        knot = job('knot'),
        drop = job('drop'),
        tall = job('tall') * (1 - m.near * 0.6),
        laugh = m.as('laugh');
      if (m.struck) {
        flinch.v += 5;
        plank.v += 7;
      }
      const back = flinch.step(dt),
        breath = Math.sin(t * 2.1),
        // Lying, or out of breath: with Pim it is the same muscle.
        gulp = Math.max(0, Math.sin(t * (4 + 7 * Math.max(m.saying, stuck, lean, cling)))) * (0.25 + 0.75 * Math.max(m.saying, stuck, lean * 0.8, cling));

      const want = sat ? 0 : Math.max(-1.1, Math.min(1.1, m.yaw)) * 0.8;
      if (stance.step(dt, want, 3)) {
        sink.v += 0.9;
        plank.v += 2.2;
        if (m.near > 0.05) g.sound.play('step-cloth', node.position, { gain: 0.2, pitch: 1.5 });
      }
      const busy = stance.speed > 0.15 ? 1 : 0;

      /* the wall, or where a wall would be */
      if ((feel -= dt) < 0 && up) {
        feel = 0.35;
        node.updateMatrixWorld(true);
        grope(m);
      }
      solid += ((found && !busy ? 1 : 0) - solid) * toward(dt, 5);
      flat[0].set(0.6 + 0.02 * lean, 0.9 + 0.12 * lean + 0.02 * Math.sin(t * 0.6), 0.2);
      if (solid > 0.01) flat[0].lerp(b.root.worldToLocal(to.copy(wall)).setY(0.96 + 0.12 * lean), solid);
      grab[0].copy(flat[0]).add(to.set(-0.01, 0.2, 0.26));

      /* all the rest of him hangs between the hand and the feet */
      const wag = m.saying * Math.sin(t * 6.3);
      b.hips.position.y += -sink.step(dt) * 0.5 + 0.42 * tall + 0.16 * lean + 0.03 * Math.sin(t * 1.3) * up + 0.025 * wag + 0.05 * laugh * Math.abs(Math.sin(t * 9)) - 0.05 * drop - 0.06 * Math.max(0, back) - 0.23 * (1 - up) - 0.08 * m.as('sad') * up;
      b.hips.position.x += -0.27 * lean + 0.14 * cling + 0.03 * drift(t * 1.3) * up;
      b.hips.position.z += 0.1 * lean - 0.05 * back + 0.05 * m.talk * up;
      turn(b.hips, 0.05 + 0.1 * drop - 0.12 * back - 0.25 * calm - 0.02 * stuck, 0.2 * cling + 0.2 * lean, 0.42 * lean - 0.2 * cling + 0.04 * drift(t * 1.1, 3) * up);
      turn(b.chest, 0.04 + 0.12 * drop + 0.14 * knot + 0.1 * spit - 0.2 * back + 0.2 * m.as('sad') + 0.06 * stuck - 0.05 * tall + 0.05 * laugh * Math.sin(t * 9), -0.16 * lean + 0.08 * wag, 0.1 * lean - 0.12 * cling);
      b.chest.scale.setScalar(1 + 0.012 * breath);

      /* the head stays level however the rest goes */
      const aside = m.yaw - (sat ? 0 : stance.yaw),
        peek = drop * (Math.sin(jobs.t * 1.7) > 0.2 ? 1 : 0),
        yaw = Math.max(-0.9, Math.min(0.9, aside)) * (1 - drop + peek) + (0.5 * drift(t * 1.4, 2) * (1 - m.near) + 0.7 * tall * Math.sin(t * 1.5)) * (1 - knot) * (1 - stuck) - 0.5 * drop * (1 - peek) + 0.4 * cling,
        tilt = m.tilt * 0.6 + 0.42 * drop * (1 - peek) + 0.34 * knot + 0.34 * pulse(spitT, 0.55, 0.3) + 0.34 * pulse(spitT, 1.15, 0.3) + 0.3 * m.as('sad') + 0.26 * stuck + 0.16 * calm - 0.14 * laugh - 0.16 * m.as('think') + 0.2 * cling;
      headY += (yaw - headY) * toward(dt, 9);
      headX += (tilt - headX) * toward(dt, 9);
      b.head.position.y -= 0.05 * cling + 0.04 * stuck + 0.05 * Math.max(0, back);
      turn(
        b.head,
        headX + 0.04 * wag + 0.16 * m.as('nod') * Math.sin(t * 9),
        headY + 0.24 * m.as('shake') * Math.sin(t * 9),
        -0.44 * lean + 0.16 * cling - 0.05 * drift(t * 1.7, 5) + 0.14 * m.as('think') + 0.06 * calm * Math.sin(t * 1.1) + 0.1 * m.as('shrug') * Math.sin(t * 5),
      );
      const open = m.saying * (0.14 + 0.2 * Math.abs(Math.sin(t * 9.4))) + 0.34 * laugh * (0.5 + 0.5 * Math.sin(t * 9)) + 0.24 * Math.max(0, back) + 0.12 * pulse(spitT, 0.62, 0.12) + 0.12 * pulse(spitT, 1.22, 0.12);
      turn(b.jaw, open);
      b.throat.scale.set(1 + 0.34 * gulp, 1 + 0.12 * gulp, 1 + 0.4 * gulp);
      b.throat.position.y -= 0.012 * gulp;

      /* two eyes, two opinions: his left on you, his right on the drop */
      const fear = Math.max(cling, lean * 0.4, Math.min(1, m.cross * 1.4)),
        near = m.near * (1 - knot),
        // Shut, except to see who it is.
        glance = stuck * (m.near > 0.3 && Math.sin(t * 0.7) > 0.86 ? 1 : 0),
        sleep = Math.max(stuck, calm * (0.62 + 0.38 * Math.max(0, drift(t * 0.9, 1)))) * (1 - 0.8 * calm * m.talk),
        lidded = 1.6 * m.shut + 0.3 * laugh + 0.35 * m.as('sad') - 0.3 - 0.4 * fear - 0.2 * near;
      for (const [i, k] of SIDES.entries()) {
        const s = i ? -1 : 1,
          roam = i ? 1 : 0.35 * (1 - near);
        turn(b['eye' + k], (i ? 0.42 * (0.4 + 0.6 * Math.sin(t * 0.8 + 2)) * (1 - tall) : 0) * (1 - sleep) + 0.1 * drift(t * 2.2, i) * roam + 0.1 * knot, -s * 0.42 * (i ? 0.25 : near) - s * 0.3 * knot + 0.24 * drift(t * 1.9, i + 4) * roam);
        turn(b['lid' + k], Math.min(1.3, Math.max(-0.7, lidded * (1 - sleep))) + 1.45 * sleep * (1 - (i ? 0 : 0.6 * glance)));
      }
      turn(b.cap, -0.04 * wag - 0.1 * back, 0, 0.05 * laugh * Math.sin(t * 9));

      /* legs */
      const kick = (i: number) => Math.sin(t * 1.7 + i * Math.PI);
      for (const [i, k] of SIDES.entries()) {
        const s = i ? -1 : 1,
          spin = stance.foot(i, at),
          o = b['foot' + k];
        let toe = stance.feet[i].t < 1 ? 0.5 * Math.sin(stance.feet[i].t * Math.PI) : 0;
        if (wet) {
          at.set(s * 0.25, 0.1 + 0.06 * kick(i), 0.8);
          toe = -0.5 + 0.25 * Math.sin(t * 1.7 + i * Math.PI - 0.9);
        } else if (sat) at.set(s * 0.3, 0.27, 0.26);
        else if (i && lean > 0.01) {
          // The other foot comes off, because it can.
          at.lerp(to.set(-0.86, 0.62 + 0.03 * Math.sin(t * 2.4), 0.16), lean);
          toe += 0.5 * lean;
        } else at.x += s * 0.02 * cling;
        knee.set(s * (wet ? 0.35 : 0.2), 1, 0.25);
        const q = reach(b.root, b['thigh' + k], b['shin' + k], 0.6, 0.66, at, knee, thigh);
        // The thigh faces forward however it is folded, and so does the shin.
        o.quaternion.copy(q).invert();
        turn(o, toe, (sat ? 0 : spin) + s * 0.35, i ? 0.7 * lean : 0);
        b['wrap' + k].scale.setScalar(k === sore ? 1 : 0.001);
      }

      /* arms */
      for (const i of [0, 1]) {
        if (sat) {
          hand(i, wet ? prop : floor, 1);
          hand(i, say, m.talk * (i ? 0.75 + 0.25 * Math.sin(t * 1.1) : 0) * (stuck ? 0 : 1));
        } else if (i) {
          lap[0].y = 0.6 + 0.015 * breath;
          hand(1, lap, 1);
          say[0].y = 0.78 + 0.07 * wag;
          hand(1, say, m.talk * (0.8 + 0.2 * Math.sin(t * 0.9)));
        } else {
          hand(0, lap, 1);
          hand(0, flat, 1 - busy * 0.8);
        }
        hand(i, tie, knot);
      }
      out[1].set(0.8, 0.5 + 0.3 * Math.sin(t * 3), 0.3);
      out[0].y = 1.2 + 0.05 * Math.sin(t * 2.4);
      hand(1, out, lean);
      hand(0, flat, lean);
      hand(1, show, m.as('point'));
      hand(1, give, m.as('offer'));
      hand(0, give, m.as('offer') * 0.6 * (1 - up));
      hands.both(wide, m.as('shrug'));
      slap[0].y = 0.99 + 0.12 * Math.max(0, Math.sin(t * 9));
      hand(1, slap, laugh * up);
      hand(1, nape, m.as('sad') * up);
      hand(1, chin, m.as('think'));
      hand(1, hush, m.as('whisper'));
      // Left, right, and a good rub.
      hand(0, cup, spit * ease((1.5 - spitT) * 4));
      hand(1, cup, spit * ease((1.5 - spitT) * 4));
      if (spitT > 1.25) {
        const k = spit * ease((spitT - 1.3) * 4),
          r = 0.03 * Math.sin(t * 17);
        for (const i of [0, 1]) {
          rub[0].set(0.05, 0.7 + (i ? r : -r), 0.42);
          hand(i, rub, k);
        }
      }
      const n = spitT > 1.2 ? 2 : spitT > 0.6 ? 1 : 0;
      if (n > spat) {
        b.mouth.getWorldPosition(face);
        g.fx.burst('splash', face, { count: 2, size: 0.4, dir: to.set(n > 1 ? 0.2 : -0.2, -0.6, 0.6).transformDirection(node.matrixWorld) });
        g.sound.play('talk-pim', face, { gain: 0.35, pitch: 1.7 });
      }
      spat = n;
      if (cling > 0.01) {
        // Both hands on it, cheek against it. "I'm not holding on. I'm keeping it up."
        hand(0, flat, cling);
        grab[0].x -= 0.02;
        side.copy(grab[0]).x *= -1;
        at.copy(grab[0]);
        grab[0].copy(side);
        grab[1].x = -0.1;
        grab[2].x = -1;
        hand(1, grab, cling);
        grab[0].copy(at);
      }
      // Long fingers never lie quite still, except on a wall.
      const tap = Math.max(0, Math.sin(t * 1.9)) * Math.sin(t * 11) * 0.12;
      turn(b.gripL, 0, 0, -0.5 * knot * (0.6 + 0.4 * Math.sin(t * 5)) + 0.1 * (1 - solid) * tap);
      turn(b.gripR, 0, 0, 0.5 * knot * (0.6 + 0.4 * Math.cos(t * 5)) + 0.25 + tap - 0.3 * m.as('shrug') - 0.3 * lean - 0.25 * (1 - up));

      /* the plank swings after him; sitting down, it is what he sits on */
      const swing = plank.step(dt, 0);
      if (sat) {
        b.plank.position.set(0, -0.12, 0.0);
        turn(b.plank, Math.PI / 2 + (wet ? 0.25 : 0), 0, 0);
      } else turn(b.plank, 0.05 * swing, 0.05 * swing + 0.1 * lean, 0.1 * swing - 0.3 * lean);

      /* a knot, and then not */
      const k = jobs.t / 7,
        done = Math.abs(((k * 2.5) % 1) - 0.5) * 2;
      b.knot.position.set(0, 0.635, 0.42);
      turn(b.knot, 0.3 * Math.sin(t * 5), 0, 0.1 * Math.sin(t * 4));
      b.knot.scale.set(Math.max(0.001, knot), Math.max(0.001, knot * (0.35 + 0.65 * done)), Math.max(0.001, knot * (0.35 + 0.65 * done)));
    },
  };
};
