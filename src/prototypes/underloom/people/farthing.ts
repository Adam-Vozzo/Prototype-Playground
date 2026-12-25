import * as T from 'three';
import { Arm, drift, Hands, Rota, Stance, turn, type MakeActing, type Pose } from './acting';
import { pulse, reach, Spring, toward } from './figure';

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const SIDES = ['L', 'R'] as const;
const round = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Farthing: a Nib with somewhere to be. Fists on where hips would go, leaning into a wind, and one foot tapping. Walks if moved,
 * quickly. `sulk` sits down with their back to you, `turn` stays standing, `kick` is the right foot, three times.
 * Look 'cup': shut in under one. Kicks it in threes, and turns their back on it.
 */
export const farthing: MakeActing = (fig, look) => {
  const { node, bones: b } = fig;
  const arm = (k: 'L' | 'R', s: number) => new Arm(b.root, b['arm' + k], b['fore' + k], b['hand' + k], 0.0466, 0.0466, V(0, 0, 0), V(s, 0.1, -0.6)),
    hands = new Hands([arm('L', 1), arm('R', -1)]),
    hand = hands.to.bind(hands);
  type Job = 'glare' | 'tap' | 'look' | 'hat' | 'kick' | 'turn';
  const free = new Rota<Job>([
    ['glare', 3],
    ['tap', 4],
    ['look', 3.6],
    ['glare', 2],
    ['tap', 3],
    ['hat', 1.8],
  ]),
    shut = new Rota<Job>([
      ['kick', 5.2],
      ['glare', 3],
      ['look', 3],
      ['kick', 2.6],
      ['turn', 5],
      ['tap', 4],
    ]);
  let jobs = look === 'cup' ? shut : free;
  // One foot is turned in. It is the one they tap.
  const IN = [0.1, 0.42];
  const stance = new Stance(node, b.root, [V(0.06, 0.021, 0.014), V(-0.056, 0.021, 0.018)], 0.16, 0.035, 0.13),
    bounce = new Spring(190, 13),
    hat = new Spring(150, 9),
    ears = new Spring(70, 5),
    pout = new Spring(120, 12);
  const at = V(0, 0, 0),
    to = V(0, 0, 0),
    knee = V(0, 0.2, 1);
  let headY = 0,
    kicked = 0,
    angry = 0;

  const fists: Pose = [V(0.112, 0.112, 0.03), V(-0.8, -0.5, 0.2), V(-0.4, 0.3, -1)],
    crossed: Pose = [V(0.05, 0.118, 0.105), V(-1, -0.1, 0.05), V(0, 0, -1)],
    out: Pose = [V(0.09, 0.16, 0.13), V(0.05, 0.2, 1), V(-1, 0, 0)],
    give: Pose = [V(0.04, 0.125, 0.13), V(0, 0.1, 1), V(0, 1, 0)],
    wide: Pose = [V(0.15, 0.14, 0.07), V(0.8, 0.1, 0.5), V(0, 1, 0)],
    brim: Pose = [V(0.105, 0.2, 0.085), V(-0.1, 1, 0.1), V(-0.6, 0, -0.6)],
    lap: Pose = [V(0.07, 0.075, 0.1), V(-0.4, -0.5, 0.7), V(0, -1, 0)],
    swing: Pose = [V(0.12, 0.1, 0), V(0.4, -1, 0.1), V(-1, 0, 0)];

  return {
    wear: (l) => void (jobs = l === 'cup' ? shut : free),
    face: b.hips,
    at: V(0, 0.05, 0.05),
    half: 0.21,
    update(m) {
      const { dt, time: t, game: g } = m;
      jobs.step(m.talk > 0.5 ? 0 : dt, 6);
      if (m.talk > 0.5) jobs.to('glare');
      const walk = Math.min(1, stance.speed / 0.5),
        alone = (1 - m.talk) * (1 - walk),
        sulk = m.as('sulk'),
        turned = Math.max(m.as('turn'), jobs.of('turn') * alone),
        kicks = Math.max(m.as('kick'), jobs.of('kick') * alone),
        away = Math.max(sulk, turned),
        tap = Math.max(m.as('tap'), jobs.of('tap') * alone) * (1 - away),
        look = Math.max(jobs.of('look') * alone, 0.7 * m.as('tap') * (Math.sin(t * 0.9) > 0.3 ? 1 : 0)),
        crown = m.as('crown'),
        point = m.as('point'),
        hide = m.dread * (1 - walk),
        laugh = m.as('laugh');
      if (m.struck) {
        // They kick you back.
        angry = 0.7;
        bounce.v -= 0.5;
        ears.v += 6;
      }
      angry = Math.max(0, angry - dt);

      const want = walk > 0.5 ? 0 : away > 0.4 ? round(m.yaw + Math.PI) : Math.max(-2, Math.min(2, m.yaw));
      // The short way round, or they would spin.
      stance.yaw = want + round(stance.yaw - want);
      if (stance.step(dt, want, 9)) {
        bounce.v += 0.32 + 0.1 * walk;
        hat.v += 0.5;
        ears.v += 1.4;
        if (walk > 0.3 || m.near > 0.1) g.sound.play('step-cloth', node.position, { gain: 0.14, pitch: 2 });
      }

      /* kicks: three, and a rest, or one if you started it */
      const cycle = t % 2.6,
        kick = Math.max(kicks * Math.max(pulse(cycle, 0.4, 0.14), pulse(cycle, 0.8, 0.14), pulse(cycle, 1.2, 0.14)), pulse(angry, 0.4, 0.2)),
        wind = Math.max(kicks * Math.max(pulse(cycle, 0.22, 0.12), pulse(cycle, 0.62, 0.12), pulse(cycle, 1.02, 0.12)), pulse(angry, 0.62, 0.1));
      if (kick > 0.9 && kicked < t) {
        kicked = t + 0.25;
        if (kicks > 0.5) g.sound.play('clink', node.position, { gain: 0.3, pitch: 1.9 });
        hat.v += 1.5;
      }

      /* the whole of them is head */
      const down = Math.max(sulk, hide),
        beat = Math.max(0, Math.sin(t * 13)),
        fume = Math.sin(t * 3.2);
      b.hips.position.y += -bounce.step(dt) * 0.35 - 0.058 * down + 0.012 * crown + 0.004 * laugh * Math.sin(t * 24) + 0.008 * kick;
      b.hips.position.z += 0.012 * point - 0.012 * down;
      headY += ((look ? 1.1 * Math.sin(t * 2.1) * look : 0) + round(m.yaw - stance.yaw) * 0.6 * (1 - away) * (1 - walk) - headY) * toward(dt, 9);
      turn(
        b.hips,
        0.12 * walk + 0.34 * point - 0.5 * crown - 0.22 * down + 0.4 * sulk + m.tilt * 0.55 * (1 - away) + 0.14 * m.as('nod') * Math.sin(t * 11) + 0.2 * m.as('sad') - 0.1 * kick + 0.08 * m.as('whisper') + 0.02 * fume,
        Math.max(-0.7, Math.min(0.7, headY)) + 0.4 * m.as('shake') * Math.sin(t * 12),
        0.06 * walk * Math.sin(t * 17) + 0.16 * m.as('think') - 0.12 * kick + 0.03 * tap * beat,
      );
      const huff = pout.step(dt, 0) + 0.012 * fume + 0.05 * m.saying * Math.sin(t * 15);
      b.hips.scale.set(1 + huff * 0.6, 1 - huff, 1 + huff * 0.6);
      const nudge = jobs.of('hat') * alone;
      hat.step(dt, 0);
      b.hat.position.y += 0.02 * hat.x - 0.026 * hide - 0.012 * m.as('sad') + 0.004 * laugh * Math.sin(t * 24 + 1);
      turn(b.hat, 0.14 * hide + 0.1 * m.as('sad') - 0.1 * crown + 0.06 * hat.x, 0.16 * nudge * Math.sin(jobs.t * 6), 0.05 * hat.x);

      /* eyes: on you, narrow */
      const glare = 0.12 * (1 - m.near * 0.5) + 0.3 * m.as('laugh') + 0.16 * angry - 0.22 * crown - 0.12 * m.cross;
      for (const [i, k] of SIDES.entries()) {
        turn(b['lid' + k], Math.max(0.9 * m.shut, 0.85 * hide, glare + 0.35 * m.as('sad')));
        turn(b['eye' + k], 0.06 * Math.sin(t * 0.7) - 0.1 * point, Math.max(-0.3, Math.min(0.3, headY * 0.5 - (i ? -0.14 : 0.14) * m.near)));
      }
      const flap = ears.step(dt, 0);
      for (const [i, k] of SIDES.entries()) turn(b['ear' + k], -0.5 * walk - 0.2 * flap + 0.12 * tap * beat - 0.5 * m.cross + 0.4 * m.as('sad'), 0, (i ? -1 : 1) * (0.2 * walk + 0.24 * flap + 0.2 * crown - 0.4 * hide));
      turn(b.tail, 0.3 * walk - 0.3 * down, 0.3 * drift(t * 2), 0);

      /* feet */
      for (const [i, k] of SIDES.entries()) {
        const s = i ? -1 : 1,
          spin = stance.foot(i, at),
          o = b['foot' + k],
          air = stance.feet[i].t;
        let toe = air < 1 ? 0.7 * Math.sin(air * Math.PI) : 0;
        at.lerp(to.set(s * 0.055, 0.05, 0.12), sulk);
        toe -= 1.1 * sulk;
        if (i) {
          at.z += 0.085 * kick - 0.05 * wind;
          at.y += 0.045 * kick + 0.03 * wind;
          toe += 0.7 * wind - 0.8 * kick - 0.42 * tap * beat;
          at.y += 0.012 * tap * beat;
        }
        knee.set(s * 0.25, 0.3, 1);
        const q = reach(b.root, b['thigh' + k], b['shin' + k], 0.0636, 0.07, at, knee, 1);
        o.quaternion.copy(q).invert();
        turn(o, toe, spin + (i ? IN[1] : IN[0]));
        turn(b['toe' + k], -Math.max(0, toe) * 0.6);
      }

      /* hands */
      for (const i of [0, 1]) {
        swing[0].z = (i ? 0.05 : -0.05) * Math.sin(t * 17);
        hand(i, fists);
        hand(i, swing, walk);
        crossed[0].y = 0.118 + (i ? -0.008 : 0.008);
        hand(i, crossed, Math.max(turned, m.talk * 0.9 * (1 - m.saying)));
        hand(i, lap, down);
        hand(i, wide, m.as('shrug'));
        hand(i, brim, i ? nudge : 0);
      }
      hand(1, out, point);
      hand(1, give, m.as('offer'));
      hand(0, give, m.as('offer'));
      hand(1, brim, Math.max(m.as('think'), m.as('whisper')));
      hands.both(fists, Math.max(tap * 0.8, crown));
    },
  };
};
