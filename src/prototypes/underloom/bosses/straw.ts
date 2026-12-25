/**
 * The Straw Man: a practice boss made of boxes, to show how a boss is put together and to try the fight's own rules on. Not in the game,
 * and weak on purpose: 'masher' beats him, and must not beat a real one.
 * Arena: 12 m of clear floor round the mark 'straw'.
 */
import * as T from 'three';
import type { Mason } from '../areas/mason';
import { thing } from '../game/registry';
import { clamp, damp, turnTo, type Body, type BossPlan, type Fight } from './fight';

const straw = { tex: 'plank', tint: 0xc9a85c, cell: 9, solid: false } as const,
  cloth = { tex: 'rope', tint: 0x7d4a38, cell: 9, solid: false } as const;

const figure = (m: Mason) => {
  m.box(0, 0, 0, 0.35, 1.2, 0.35, straw);
  m.box(0, 1.1, 0, 1.1, 1.3, 0.7, cloth);
  m.box(0, 2.5, 0, 0.6, 0.6, 0.6, straw);
};
function make(f: Fight): Body {
  const { m } = f.ring,
    home = f.ring.mark('straw'),
    body = m.part(() => figure(m)),
    arm = m.part(() => m.box(0, -0.15, 1.7, 0.35, 0.3, 3.4, straw));
  m.place(body, 0, 0, 0);
  m.place(arm, 0, 0, 0);
  const hand = new T.Object3D(),
    trunk = new T.Object3D();
  hand.position.set(0, 0, 3);
  trunk.position.set(0, 1.4, 0);
  arm.node.add(hand);
  body.node.add(trunk);
  const core = f.part({ name: 'trunk', on: trunk, radius: 0.6, height: 2.8, lock: true, wall: true });
  core.skin = body.skin;
  f.part({ name: 'hand', on: hand, radius: 0.4, height: 0.7 });
  let lift = 0,
    swing = 0,
    lean = 0,
    hop = 0;
  const from = new T.Vector3();
  return {
    core,
    roam(dt) {
      const p = f.hero.pos;
      f.yaw += turnTo(f.yaw, Math.atan2(p.x - f.at.x, p.z - f.at.z)) * damp(4, dt);
      if (f.apart > 2.4) f.at.addScaledVector(from.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)), dt * 4);
      f.within(f.at, 28); // as far as the hero can go, or there is a safe place to stand
    },
    lands: () => void from.copy(f.at),
    update(dt) {
      // Where everything wants to be, by stage. Springs and easing carry it there, so stages blend.
      let up = 0.2,
        round = 0,
        tip = 0,
        high = 0,
        fast = 9;
      if (f.stage === 'warn') f.yaw += turnTo(f.yaw, f.way) * damp(12, dt);
      if (f.id === 'chop') {
        if (f.stage === 'warn') up = -1.9;
        if (f.stage === 'blow' || f.stage === 'spent') [up, fast] = [0.42, 40];
      } else if (f.id === 'spin') {
        if (f.stage === 'warn') [round, up] = [-1.6 * f.k, 0.35];
        if (f.stage === 'blow') [round, up, fast] = [-1.6 + f.k * Math.PI * 2, 0.35, 90];
      } else if (f.id === 'stamp' || f.id === 'hop') {
        if (f.stage === 'warn') [high, up] = [f.id === 'hop' ? 1.2 * f.k : 0.7 * f.k, -1.2];
        if (f.stage === 'blow') [high, fast] = [0, 40];
        if (f.id === 'hop' && f.stage === 'blow') f.at.lerpVectors(from, f.aim, clamp(f.k * 2));
      }
      if (f.stage === 'spent') tip = 0.25;
      if (f.stage === 'down') tip = 0.7;
      if (f.stage === 'ends' || f.stage === 'over') [tip, up] = [1.5, 0.3];
      if (f.stage === 'turns') tip = Math.sin(f.t * 14) * 0.15;
      lift += (up - lift) * damp(fast, dt);
      swing = f.stage === 'blow' ? round : swing + turnTo(swing, round) * damp(9, dt);
      lean += (tip + f.flinch * 0.2 - lean) * damp(12, dt);
      hop += (high - hop) * damp(fast, dt);
      body.node.position.copy(f.at).setY(f.floor + hop);
      body.node.rotation.set(lean, f.yaw, 0, 'YXZ');
      arm.node.position.copy(body.node.position).y += 1.5 - lean * 0.6;
      arm.node.rotation.set(lift, f.yaw + swing, 0, 'YXZ');
    },
    reset() {
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      lift = 1.2;
      swing = lean = hop = 0;
    },
    dispose() {
      body.node.removeFromParent();
      arm.node.removeFromParent();
    },
  };
}

const plan: BossPlan = {
  id: 'straw',
  name: 'The Straw Man',
  flag: '#straw',
  wants: 'It has been hit by everybody, and would like a turn.',
  owns: [],
  wakes: 1.5,
  turns: 1.2,
  ends: 2,
  palette: 'sampler',
  phases: [
    {
      says: 'It copies what was done to it.',
      hp: 240,
      rest: 0.7,
      poise: 45,
      daze: 2.2,
      moves: {
        chop: { does: 'Raises its arm and brings it down in front.', tell: 0.75, active: 0.12, recover: 1.2, harm: 1, danger: [{ kind: 'lane', long: 3.6, wide: 1, high: 1.6 }], answers: ['beat', 'away', 'behind'], beat: 0.28 },
        spin: { does: 'Winds up and goes once round at knee height.', tell: 0.8, active: 0.5, recover: 1.1, harm: 1, danger: [{ kind: 'sweep', long: 3.5, from: -90, to: 270, thick: 0.4, low: 0.3, high: 0.9 }], answers: ['away', 'jump'] },
        stamp: { does: 'Rises on its post and drops: the floor jumps.', tell: 0.8, active: 0.55, recover: 1.2, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 0.6, to: 7, thick: 0.6, high: 0.5 }], answers: ['jump'] },
      },
    },
    {
      says: 'It has noticed that it isn’t nailed down.',
      hp: 240,
      rest: 0.5,
      poise: 45,
      daze: 2.2,
      moves: {
        hop: { does: 'Hops on to where you were.', tell: 0.8, sure: 0.4, active: 0.4, recover: 0.9, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.5, high: 2 }], answers: ['away'] },
        spin: { does: 'Goes once round, and stamps at the end of it.', tell: 0.7, active: 0.45, recover: 0, harm: 1, danger: [{ kind: 'sweep', long: 3.5, from: -90, to: 270, thick: 0.4, low: 0.3, high: 0.9 }], answers: ['jump', 'away'], then: 'stamp' },
        stamp: { does: 'The floor jumps.', tell: 0.6, active: 0.55, recover: 1.3, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 0.6, to: 7, thick: 0.6, high: 0.5 }], answers: ['jump'] },
        chop: { does: 'As before, quicker.', tell: 0.6, active: 0.12, recover: 1, harm: 1, danger: [{ kind: 'lane', long: 3.6, wide: 1, high: 1.6 }], answers: ['beat', 'away', 'behind'], beat: 0.25 },
      },
    },
  ],
  make: async (f) => make(f),
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'sm-wall', uv: 8, cell: 9 });
    mark('straw', 0, 0, -4, 0);
  },
  /** He stands where he stood. */
  after(r) {
    const { m } = r,
      { at, yaw } = r.mark('straw'),
      body = m.part(() => figure(m));
    m.place(body, 0, 0, 0);
    body.node.position.copy(at);
    body.node.rotation.y = yaw;
    return r.add({ ...thing('straw', body.node, [], at), radius: 0.6, height: 2.8, name: 'straw', update() {} });
  },
  again: {
    flag: '#straw-again',
    needs: '#straw',
    asks: 'You hit very evenly. Would you care to do it again?',
    wants: 'It has been practising while you were out.',
    owns: ['running'],
    phases: [
      {
        says: 'It knows what comes third.',
        hp: 260,
        rest: 0.35,
        poise: 50,
        daze: 1.8,
        moves: {
          chop: { does: 'Down in front, and round straight after.', tell: 0.6, active: 0.12, recover: 0, harm: 1, danger: [{ kind: 'lane', long: 3.6, wide: 1, high: 1.6 }], answers: ['beat', 'away', 'behind'], beat: 0.25, then: 'spin' },
          spin: { does: 'Once round at knee height.', tell: 0.6, active: 0.4, recover: 1, harm: 1, danger: [{ kind: 'sweep', long: 3.5, from: -90, to: 270, thick: 0.4, low: 0.3, high: 0.9 }], answers: ['jump', 'away', 'dash'] },
          hop: { does: 'On to where you were.', tell: 0.75, sure: 0.4, active: 0.4, recover: 0.8, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.5, high: 2 }], answers: ['away', 'dash'] },
        },
      },
    ],
  },
};
export default plan;
