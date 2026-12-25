import * as T from 'three';
import type { V3 } from '../game/types';
import { Arm, Cue, drift, Rota, Stance, stand, thumbs, turn, type MakeActing } from './acting';
import { ease, pulse, Spring, toward } from './figure';

type Pose = readonly [wrist: V3, claws: V3, wires: V3];
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

/**
 * Teasel Wray: combs whatever is nearest, smells it, puts it by, and stops to listen. She turns her whole self to you,
 * a foot at a time, and looks at the sound rather than the person. Everything is posed in the root bone's space.
 */
export const wray: MakeActing = (fig) => {
  const { node, bones: b } = fig;
  const arms = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R';
    return new Arm(b.root, b['arm' + k], b['fore' + k], b['hand' + k], 0.24, 0.22, V(0, 0, 0), V(s * 0.8, -0.3, -0.6));
  });
  const jobs = new Rota<'comb' | 'smell' | 'stow' | 'hark' | 'stand'>([
    ['comb', 11],
    ['smell', 4],
    ['stow', 2.4],
    ['stand', 3],
    ['hark', 5],
    ['stand', 2],
  ]);
  const stance = new Stance(node, b.root, [V(0.23, 0.05, 0.05), V(-0.23, 0.05, 0.05)], 0.4, 0.09, 0.42);
  const wool = [new Spring(50, 5), new Spring(46, 5)],
    bell = new Spring(40, 2.4),
    flinch = new Spring(80, 11),
    sink = new Spring(120, 13),
    claps = new Cue();
  const at = V(0, 0, 0),
    f = V(0, 0, 0),
    n = V(0, 0, 0),
    th = V(0, 0, 0),
    to = V(0, 0, 0),
    card = V(0, 0, 0),
    front = V(0, 0, 1),
    up = V(0, 1, 0);
  let stroke = 0,
    noseY = 0,
    noseX = 0,
    headY = 0,
    headX = 0,
    peep = 0,
    beats = 0,
    rasp = 0;

  /** One hand, `k` of the way into a pose given for the left and mirrored for the right. */
  function hand(i: number, [wrist, claws, wires]: Pose, k: number) {
    if (k < 0.01) return;
    const s = i ? -1 : 1,
      arm = arms[i];
    arm.keep();
    at.copy(wrist).x *= s;
    f.copy(claws).normalize().x *= s;
    n.copy(wires).x *= s;
    arm.put(at, f, thumbs(s, f, n, th));
    if (k < 0.99) arm.mix(k);
  }
  const rest: Pose = [V(0.62, 0.5, 0.18), V(0.8, -0.6, 0.12), V(0, 0.1, 1)],
    tray: Pose = [V(0.29, 0.44, 0.36), V(-0.5, -0.06, 0.85), V(0.1, 1, -0.12)],
    rake: Pose = [V(0.2, 0.55, 0.36), V(-0.5, -0.1, 0.85), V(0.1, -1, 0.1)],
    halt: Pose = [V(0.52, 0.98, 0.22), V(0.22, 1, 0.12), V(0, -0.1, 1)],
    knock: Pose = [V(0.1, 0.45, 0.37), V(-0.08, 0.02, 1), V(-1, 0, 0)],
    say: Pose = [V(0.5, 0.62, 0.34), V(0.35, 0.1, 0.9), V(-0.55, 0.75, 0.2)],
    give: Pose = [V(0.3, 0.6, 0.4), V(-0.15, 0.05, 1), V(0, 1, -0.1)],
    poke: Pose = [V(0.32, 0.7, 0.42), V(-0.1, 0.12, 1), V(-0.7, -0.7, 0)],
    wide: Pose = [V(0.62, 0.72, 0.26), V(0.8, 0.35, 0.4), V(0, 0.8, 0.6)],
    chin: Pose = [V(0.24, 0.62, 0.34), V(-0.4, 0.75, 0.5), V(0, 0.4, -1)],
    roof: Pose = [V(0.42, 1.0, 0.12), V(-0.7, 0.55, 0.2), V(-0.3, -1, 0)];

  return {
    face: b.head,
    at: V(0, 0, 0.23),
    half: 0.36,
    update(m) {
      const { dt, time: t, game: g } = m,
        alone = 1 - m.talk;
      jobs.step(m.talk > 0.5 ? 0 : dt, 3);
      if (m.talk > 0.5) jobs.to('stand');
      const comb = Math.max(jobs.of('comb') * alone, m.as('comb')),
        smell = jobs.of('smell') * alone,
        stow = jobs.of('stow') * alone,
        hark = Math.max(jobs.of('hark') * alone * (1 - m.near * 0.5), m.as('hark')),
        roofed = m.dread * alone,
        clapT = claps.step(dt, m.as('clap')),
        work = Math.max(comb, smell, stow);
      if (m.struck) {
        flinch.v += 5;
        bell.v += 9;
        wool[0].v += 5;
        wool[1].v += 4;
        peep = 2.6;
      }
      if (m.blow) sink.v += 1;
      peep = Math.max(0, peep - dt);
      const back = flinch.step(dt, m.cross > 0.5 ? 0.4 : 0);

      /* all of her comes round, or none */
      const want = Math.max(-1.3, Math.min(1.3, m.yaw)) + 0.5 * hark * Math.sin(t * 0.7) * (1 - m.near) + 0.12 * drift(t * 0.7) * (1 - m.near);
      if (stance.step(dt, want, 2.2)) {
        sink.v += 0.55;
        bell.v += 2;
        if (m.near > 0.05) g.sound.play('step-cloth', node.position, { gain: 0.3, pitch: 0.8 });
      }
      const shift = (stance.feet[0].t < 1 ? -1 : stance.feet[1].t < 1 ? 1 : 0) * 0.05,
        breath = Math.sin(t * 1.15) * (1 - hark),
        pull = Math.sin(stroke),
        bow = 0.03 + 0.1 * comb + 0.05 * m.talk + 0.1 * smell - 0.06 * hark - 0.22 * back + 0.12 * roofed;
      b.hips.position.y += -sink.step(dt) * 0.5 - 0.13 * roofed - 0.02 * comb;
      b.hips.position.x += -shift * 0.5 + 0.012 * drift(t * 0.8);
      b.hips.position.z -= 0.03 + 0.03 * comb;
      turn(b.hips, bow * 0.5, 0.05 * comb * pull, shift * 0.8 + 0.01 * drift(t, 2));
      turn(b.chest, bow * 0.7, 0.12 * comb * pull, -shift * 0.5 - 0.05 * comb * pull + 0.05 * m.as('shrug') * Math.sin(t * 3) + 0.03 * m.as('laugh') * Math.sin(t * 14));
      b.chest.scale.set(1 + 0.012 * breath, 1 + 0.008 * breath, 1 + 0.012 * breath);

      /* the head goes in and out like a drawer; it hardly turns */
      b.head.position.z += 0.035 * smell + 0.05 * hark + 0.03 * m.near - 0.11 * Math.max(0, back) - 0.09 * roofed;
      const aside = m.yaw - stance.yaw,
        yaw = Math.max(-0.3, Math.min(0.3, aside)) + 0.32 * hark * Math.sin(t * 1.3) + 0.14 * comb,
        tilt = m.tilt * 0.35 - 0.3 * m.as('clap') + 0.12 * comb + 0.16 * smell - 0.24 * hark + 0.28 * m.as('sad') + 0.2 * roofed - 0.1 * m.as('laugh') + 0.05 * jobs.of('stand') * (1 - m.near);
      headY += (yaw - headY) * toward(dt, 5);
      headX += (tilt - headX) * toward(dt, 5);
      turn(
        b.head,
        headX - bow * 0.8 + m.saying * (0.035 * Math.sin(t * 8.1) + 0.02 * Math.sin(t * 12.7)) + 0.13 * m.as('nod') * Math.sin(t * 6),
        headY + 0.16 * m.as('shake') * Math.sin(t * 6.5),
        0.2 * hark * Math.sin(t * 0.9 + 1) + 0.16 * m.as('think') + 0.02 * drift(t * 1.6, 4),
      );
      turn(b.jaw, 0.05 + m.saying * (0.16 + 0.16 * Math.sin(t * 16)) + 0.22 * m.as('laugh') * (0.6 + 0.4 * Math.sin(t * 14)));
      // The nose is what she looks at you with. It goes in bursts: seven quick, and a think.
      const burst = Math.max(smell, hark, 0.35 + 0.65 * (Math.sin(t * 0.8) > 0.1 ? 1 : 0)),
        sniff = Math.sin(t * 19) * burst;
      noseY += ((Math.max(-0.7, Math.min(0.7, aside)) * 0.5 + 0.3 * drift(t * 1.7, 5) * (1 - 0.6 * m.talk)) * (1 + hark) - noseY) * toward(dt, 6);
      noseX += (0.2 * drift(t * 2.1, 7) - 0.24 * m.near + 0.12 * comb - 0.3 * hark - noseX) * toward(dt, 6);
      turn(b.nose1, noseX * 0.7 + 0.05 * sniff, noseY * 0.7);
      turn(b.nose2, noseX * 0.8 + 0.1 * sniff - 0.1 * m.saying * Math.sin(t * 9), noseY * 0.8, 0.05 * sniff);
      b.nose2.scale.set(1 + 0.05 * sniff, 1 + 0.05 * sniff, 1);
      // Sewn up, mostly. Being hit undoes one of them.
      const open = Math.max(0, Math.min(1, peep * 2, (2.6 - peep) * 6));
      b.lidL.position.y += 0.034 * open;
      turn(b.lidL, -0.9 * open);
      b.lidL.scale.y = b.lidR.scale.y = 1 + 0.12 * Math.sin(t * 2.3) * m.near - 0.2 * m.as('laugh');

      for (const [i, side] of (['L', 'R'] as const).entries()) {
        const spin = stance.foot(i, at),
          o = b['foot' + side],
          w = wool[i].step(dt, 0.1 * comb * pull * (i ? 1 : -1));
        o.position.copy(at);
        o.quaternion.identity();
        turn(o, stance.feet[i].t < 1 ? -0.3 * Math.sin(stance.feet[i].t * Math.PI) : 0, spin + (i ? -0.21 : 0.21));
        turn(b['end' + side], -bow - 0.06 * roofed + w * 0.4, 0, (i ? -1 : 1) * (0.02 + 0.3 * work + 0.1 * Math.abs(w)) + 0.02 * Math.sin(t * 1.3 + i));
      }
      const ring = bell.step(dt, 0.1 * comb * pull);
      turn(b.bell, ring * 0.3, 0, ring * 0.8);

      /* the cards */
      stroke += dt * (comb > 0.3 ? 3.3 : 0);
      const wag = m.saying * Math.sin(t * 5.1),
        turns = Math.sin(t * 0.9);
      rest[0].set(0.62 - 0.02 * breath, 0.5 + 0.012 * breath, 0.18);
      for (const i of [0, 1]) {
        const s = i ? -1 : 1;
        rest[0].z = 0.18 + (stance.speed > 0.1 ? 0.1 * s * Math.sin(t * 7) : 0);
        hand(i, rest, 1);
        say[0].y = 0.62 + 0.05 * wag * s;
        hand(i, say, m.talk * (0.55 + 0.45 * turns * s));
      }
      tray[0].set(0.29 - 0.03 * smell, 0.44 + 0.2 * smell + 0.34 * stow, 0.36 - 0.12 * stow);
      hand(0, tray, work);
      // Long strokes: down on the wool and away, then up, over and back.
      rake[0].set(0.18 + 0.17 * pull, 0.585 + 0.1 * Math.max(0, -Math.cos(stroke)), 0.35 - 0.05 * pull);
      hand(1, rake, comb);
      hand(1, give, 0.7 * smell);
      hand(1, halt, hark);
      hand(1, poke, m.as('point'));
      hand(0, give, m.as('offer'));
      hand(1, give, 0.6 * m.as('offer'));
      hand(0, wide, m.as('shrug'));
      hand(1, wide, m.as('shrug'));
      hand(1, chin, m.as('think'));
      // Twice, and that is that.
      const beat = clapT > 0.86 ? 2 : clapT > 0.42 ? 1 : 0;
      if (clapT) {
        knock[0].x = 0.085 + 0.22 * (1 - Math.max(pulse(clapT, 0.42, 0.16), pulse(clapT, 0.86, 0.16)));
        for (const i of [0, 1]) hand(i, knock, ease(m.as('clap') * 1.6) * (clapT < 1.6 ? 1 : 0.5));
        if (beat > beats) {
          g.sound.play('clack', b.head.getWorldPosition(to), { gain: 0.6, pitch: beat > 1 ? 0.84 : 1 });
          g.fx.burst('lint', to.set(0, 0.68, 0.6).applyMatrix4(b.root.matrixWorld), { count: 5 });
        }
      }
      beats = beat;
      for (const i of [0, 1]) hand(i, roof, roofed);

      /* what she is combing: on the tray, up to the nose, and into the bolster with the rest */
      node.updateMatrixWorld(true);
      b.root.worldToLocal(b.handL.localToWorld(card.set(-0.065, -0.155, 0)));
      const j = jobs.now,
        gone = j === 'stow' ? ease((jobs.t - 0.5) / 1.2) : 0,
        size = Math.max(m.as('comb'), j === 'comb' ? ease(jobs.t / 3) : j === 'stow' ? 1 - ease((jobs.t - 1.1) / 0.8) : j === 'smell' ? 1 : 0);
      card.y += 0.02;
      stand(b.hank, b.root, card.lerp(to.set(0.24, 1.08, 0.08), gone), up, front);
      turn(b.hank, 0, -0.55 + 0.3 * smell, 0.06 * comb * pull);
      b.hank.scale.setScalar(Math.max(0.001, size * work));
      const way = Math.sign(Math.cos(stroke));
      if (comb > 0.6 && way !== rasp && way > 0 && g.player.pos.distanceToSquared(node.position) < 160) g.sound.play('talk-wray', node.position, { gain: 0.16, pitch: 0.6 });
      rasp = way;
    },
  };
};
