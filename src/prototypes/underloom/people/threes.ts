import * as T from 'three';
import type { Loom } from '../game/game';
import { Skin } from '../look/materials';
import { drift, Rota, turn, type Acting, type MakeActing } from './acting';
import { ease, loadFigure, pulse, Spring, toward, type Figure } from './figure';

/**
 * The Ha'penny Three. The coat bends between three opinions: `low` is all feet, `mid` looks out of the gap and steals
 * from the tray, `top` has the moustache and does the talking. Lines marked 'mid' or 'low' are said by those two.
 * Looks: '2', the bottom one has gone to ask about the fourth and the coat has come down in the world; '4', all of them, with
 * Farthing on the very top in a tin crown.
 */
export const threes: MakeActing = (fig, look) => {
  const b = fig.bones;
  /** How many are in the coat, and how long that makes it. */
  let heads = 3,
    long = 1;
  const longs: Record<number, number> = { 2: 0.62, 3: 1, 4: 1.3 },
    up = new Spring(150, 13);
  const wear = (l?: string) => {
    const was = heads;
    heads = Number(l) || 3;
    if (heads === was) return;
    // Down go all of them, and up comes whoever there is now.
    up.v -= 3.2;
    if (heads === 4 && !crew) void crowd();
  };

  /* the fourth: Farthing's own body and manners, lit with the coat and gone with it */
  let crew: { fig: Figure; act: Acting; skin: Skin } | null = null,
    gone = false;
  async function crowd() {
    const [{ default: url }, { farthing }] = await Promise.all([import('../models/Farthing.glb?url'), import('./farthing')]),
      skin = new Skin(),
      f = await loadFigure(url, skin, true);
    if (gone || crew) return f.dispose(), skin.dispose();
    skin.uniforms.uLift.value = 1.35;
    crew = { fig: f, act: farthing(f), skin };
    f.node.position.set(0, 0.075, 0);
    b.bowler.add(f.node);
  }
  const bye = fig.dispose;
  fig.dispose = () => {
    gone = true;
    crew?.fig.dispose();
    crew?.skin.dispose();
    bye();
  };
  wear(look);
  long = longs[heads];
  up.v = 0;

  const jobs = new Rota<'stand' | 'steal' | 'argue'>([
    ['stand', 6],
    ['steal', 5.5],
    ['stand', 5],
    ['argue', 4.5],
  ]);
  const lean = ['low', 'mid', 'top'].map((k, i) => ({ o: b[k], x: new Spring(70 - i * 8, 4 - i * 0.4), z: new Spring(64 - i * 8, 4 - i * 0.4) }));
  const hat = new Spring(170, 7),
    ears = new Spring(80, 5),
    tail = new Spring(60, 3),
    hop = new Spring(260, 15);
  const world = new T.Vector3();
  /** What the fourth is doing, whatever the rest are: holding their chin up. */
  const proud = { dt: 0, time: 0, yaw: 0, tilt: 0, near: 0, talk: 0, saying: 0, as: (k: string) => (k === 'crown' ? 1 : 0), cross: 0, struck: false, dread: 0, blow: false, shut: 0 };
  let greeted = false,
    wave = 0,
    headYaw = 0,
    headTilt = 0,
    peekYaw = 0,
    peekTilt = 0,
    stamp = 0,
    taken = false;

  return {
    wear,
    face: b.head,
    at: new T.Vector3(0, 0.03, 0.09),
    half: 0.27,
    update(m) {
      const { dt, time: t, game: g } = m;
      const mid = m.as('mid'),
        low = m.as('low'),
        says = 1 - Math.max(mid, low);
      jobs.step(m.talk > 0.5 ? 0 : dt, 4);
      if (m.talk > 0.5) jobs.to('stand');
      const row = Math.max(jobs.of('argue'), 0.5 * m.as('shake'), m.cross),
        steal = jobs.of('steal');

      if (m.struck) {
        hat.v += 3.4;
        ears.v += 12;
        tail.v += 9;
        for (const [i, l] of lean.entries()) {
          l.x.v += (Math.random() - 0.2) * (1.5 + i);
          l.z.v += (Math.random() - 0.5) * (3 + i);
        }
      }
      if (m.blow) hop.v -= 0.7;
      // Up goes the hat for company, and the glove on its stick, which is the best of the hands.
      if (m.near > 0.6 && !greeted) {
        greeted = true;
        hat.v += 1.5;
        wave = 2.4;
      } else if (m.near < 0.05) greeted = false;
      wave = Math.max(0, wave - dt);

      // Three people balancing. Whatever one does, the next one up has to undo.
      const wob = 0.028 + 0.075 * row,
        fast = 1 + 3.5 * row;
      const a = drift(t * fast, 1) * wob,
        c = drift(t * fast * 1.2, 2) * wob;
      const bounce = low * m.saying * 0.02 * Math.abs(Math.sin(t * 11)) + 0.012 * row * Math.abs(Math.sin(t * 13));
      const drop = hop.step(dt, -0.05 * m.dread - 0.012 * low);
      b.low.position.y += drop + bounce + 0.004 * Math.sin(t * 2.1);
      // The coat only stretches below the gap: what is above is faces.
      long += (longs[heads] - long) * toward(dt, 5);
      const tall = Math.max(0.45, long + up.step(dt) * 0.8);
      b.low.scale.y = tall;
      b.mid.scale.y = 1 / tall;
      b.low.position.y -= 0.05 * ease((1 - long) * 2.6);
      const wants = [
        [0.02 + c * 0.6, a],
        [-c * 1.1 + 0.05 * mid - 0.05 * m.cross, -a * 1.7],
        [c * 0.7 + 0.06 * m.talk * says + 0.1 * m.as('whisper') + 0.14 * Math.max(mid, low), a * 0.9 + 0.05 * m.as('shrug') * Math.sin(t * 3)],
      ];
      lean.forEach((l, i) => turn(l.o, l.x.step(dt, wants[i][0]), m.yaw * (i ? 0.13 : 0), l.z.step(dt, wants[i][1])));

      /* top */
      const down = Math.max(mid, low, jobs.of('argue') * (Math.sin(t * 1.7) > -0.2 ? 1 : 0), steal * ease((jobs.t - 3) * 3));
      const yaw = Math.max(-1.2, Math.min(1.2, m.yaw * (1 - 0.7 * down) + 0.35 * drift(t, 3) * (1 - m.near) + 0.2 * jobs.of('argue') * Math.sin(t * 7))),
        tilt = m.tilt * (1 - down) + 0.62 * down - 0.25 * m.dread * (1 - m.talk);
      headYaw += (yaw - headYaw) * toward(dt, 8);
      headTilt += (tilt - headTilt) * toward(dt, 8);
      const chat = m.saying * says;
      b.head.position.y += -0.075 * Math.max(m.dread * (1 - m.talk), m.cross * 0.5) + 0.006 * chat * Math.sin(t * 15) + 0.008 * Math.sin(t * 2.1 + 1);
      turn(b.head, headTilt * 0.8 + chat * 0.06 * Math.sin(t * 9.3) + 0.12 * m.as('nod') * Math.sin(t * 8), headYaw * 0.85, 0.07 * drift(t * 1.4, 4) + 0.12 * m.as('think') + 0.1 * m.as('whisper'));
      turn(b.thimble, -0.03 + 0.12 * m.cross + 0.04 * chat * Math.sin(t * 9.3 + 1), 0, 0.02 * Math.sin(t * 2.7));
      b.thimble.position.y -= 0.022 * m.cross + 0.02 * m.dread;
      const air = Math.max(-0.004, hat.step(dt));
      b.bowler.position.y += air;
      turn(b.bowler, -air * 2.2 + 0.05 * Math.sin(t * 3.1) * (row + m.saying * 0.4), 0, air * 3.4);
      // Off a brush, and stuck on with hope: it lags.
      turn(b.tache, 0.1 * chat * Math.sin(t * 15), 0.05 * chat * Math.sin(t * 7), 0.09 * chat * Math.sin(t * 12) + 0.16 * m.cross + 0.04 * drift(t, 7));
      const prick = ears.step(dt, 0.5 * m.cross + 0.25 * m.dread * Math.sin(t * 17)),
        wink = Math.max(Math.sin(t * 0.9 + 2) > 0.985 ? 1 : 0, m.cross > 0.6 ? 1 : 0),
        wring = Math.max(m.near * 0.4, m.talk, m.dread);
      for (const [i, side] of (['L', 'R'] as const).entries()) {
        const s = i ? -1 : 1,
          flick = pulse((t + i * 2.3) % 5.7, 0.2, 0.16);
        turn(b['ear' + side], 0.06 * Math.sin(t * 2.4 + i), 0, s * (0.05 * Math.sin(t * 1.9 + i) + prick + 0.35 * flick - 0.2 * m.as('sad')));
        turn(b['tip' + side], 0.05 * Math.sin(t * 2.9 + i), 0, s * (0.4 * prick + 0.2 * flick));
        // Its own hands wring over the collar when it forgets they are meant to be hidden.
        turn(b['arm' + side], 0.35 - 0.2 * wring + 0.12 * wring * Math.sin(t * 5 + i * Math.PI), 0, -s * (0.45 * wring + 0.12));
        turn(b['fore' + side], -0.2 - 0.35 * wring, 0, -s * 0.7 * wring);
        turn(b['hand' + side], 0.2 * Math.sin(t * 6 + i * 2) * wring);
        turn(b['lid' + side], -0.15 - 0.35 * m.cross + 0.35 * m.as('whisper') + 0.2 * m.as('sad') + 1.2 * m.shut);
        turn(b['lidM' + side], -0.1 - 0.3 * steal + 1.25 * wink);
      }

      /* middle: watches you, then the tray, then you */
      const eye = steal * (Math.sin(jobs.t * 2.2) > 0.1 ? 1 : 0),
        shy = Math.max(m.dread * 0.7, m.cross) * 0.05;
      peekYaw += (Math.max(-0.7, Math.min(0.7, m.yaw)) * (1 - eye) + 0.25 * drift(t * 1.3, 9) * (1 - m.near) - peekYaw) * toward(dt, 7);
      peekTilt += ((m.tilt * 0.7 - 0.5 * jobs.of('argue')) * (1 - eye) + 0.5 * eye - peekTilt) * toward(dt, 7);
      b.peek.position.z += 0.028 * mid + 0.012 * steal - shy;
      b.peek.position.y += 0.012 * mid * m.saying * Math.sin(t * 13) - shy * 0.4;
      turn(b.peek, peekTilt + mid * m.saying * 0.08 * Math.sin(t * 10), peekYaw, 0.1 * drift(t * 1.2, 10));
      // Out, along, wait, take, gone. It has never been caught, only watched.
      const s = jobs.now === 'steal' ? jobs.t : 0,
        out = ease((s - 0.6) / 1.1) * (1 - ease((s - 3.4) / 0.35)),
        about = out * pulse(s, 2.6, 0.9);
      b.armM.position.z += 0.05 * out - 0.11 * (1 - out);
      b.armM.position.y -= 0.02 * out;
      turn(b.armM, -0.55 * out + 0.1 * about * Math.sin(t * 8), 0.5 * out + 0.25 * about * Math.sin(t * 5));
      turn(b.foreM, 0.75 * out);
      turn(b.handM, 0.5 * out + 0.4 * about * Math.sin(t * 12));
      if (s > 3.5 && !taken) {
        taken = true;
        if (m.near > 0.3) g.sound.play('nib-squeak', b.peek.getWorldPosition(world), { gain: 0.35, pitch: 1.2 });
        lean[2].x.v += 0.8;
      } else if (s < 1) taken = false;
      turn(b.tray, 0.02 * Math.sin(t * 2.1) + 0.05 * low * m.saying * Math.sin(t * 11), 0, 0.02 * drift(t, 12) + 0.04 * row * Math.sin(t * 13));

      /* bottom */
      stamp = low > 0.5 || jobs.now === 'argue' || m.dread > 0.5 ? stamp + dt : 0;
      for (const [i, side] of (['L', 'R'] as const).entries()) {
        const up = stamp ? Math.max(0, Math.sin(stamp * (m.dread > 0.5 ? 16 : 9) + i * Math.PI)) : 0;
        b['foot' + side].position.y += 0.022 * up * (m.dread > 0.5 ? 0.4 : 1);
        b['foot' + side].position.x += m.dread * Math.sin(t * 21) * 0.008;
        turn(b['foot' + side], -0.25 * up, 0.08 * drift(t * 0.8, 14 + i));
        turn(b['toe' + side], -0.25 * up - 0.3 * pulse((t + i * 1.4) % 4.4, 0.4, 0.3));
      }
      const wag = tail.step(dt, 0.12 * Math.sin(t * 3) + 0.4 * m.near * Math.sin(t * 9));
      turn(b.tail1, 0, 0, wag * 0.8);
      turn(b.tail2, 0, 0, wag);

      /* the fourth */
      const fourth = heads === 4 && crew;
      b.crown.scale.setScalar(fourth ? 1 : 1e-4);
      if (crew) crew.fig.node.visible = !!fourth;
      if (fourth) {
        const p = Object.assign(proud, { dt, time: t, game: g, yaw: m.yaw - headYaw * 0.85, near: m.near, dread: m.dread, shut: m.shut, struck: m.struck, cross: m.cross });
        fourth.fig.reset();
        fourth.act.update(p);
        fourth.skin.light((g as Loom).light, fig.node.position, dt);
        const { hat: brim } = fourth.fig.bones;
        fig.node.updateMatrixWorld(true);
        b.root.worldToLocal(brim.localToWorld(b.crown.position.set(0, 0.162, 0.035)));
        turn(b.crown, headTilt * 0.5 - 0.3, headYaw * 0.8 + p.yaw * 0.6);
      }

      /* two hands, neither of them a hand */
      const hello = ease(wave * 2) * ease((2.4 - wave) * 3),
        show = Math.max(hello, m.as('point'), 0.4 * chat);
      turn(b.sleeveL, -1.5 * show - 0.3 * m.as('offer') + 0.03 * Math.sin(t * 1.7), 0, 0.25 * show + 0.25 * m.as('shrug'));
      turn(b.cuffL, -0.5 * show + 0.3 * m.as('offer'));
      turn(b.gloveL, 0.12 * Math.sin(t * 2.6), 0.5 * hello, hello * 0.6 * Math.sin(t * 11) + 0.25 * m.as('point') * Math.sin(t * 5) + 0.06 * Math.sin(t * 1.9));
      turn(b.sleeveR, 0.05 * Math.sin(t * 1.5) - 0.2 * m.as('shrug') - lean[2].x.x * 1.4, 0, -0.25 * m.as('shrug') - lean[2].z.x * 1.6);
      turn(b.cuffR, 0.1 * Math.sin(t * 1.5 - 0.6));
      turn(b.gloveR, 0.14 * Math.sin(t * 1.5 - 1.2) + 0.5 * m.cross);
    },
  };
};
