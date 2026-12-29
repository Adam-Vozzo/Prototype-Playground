/**
 * The Reader. Very thin, very old, a card in every hand. It reads you out loud half a second before you do it, because it is reading
 * what you did last time. So never do a thing twice.
 *
 * Arena: 15 m of flat floor round the mark 'reader', clear, 6 m of air.
 *   'reader'  the middle of it, turned to face the way in
 * It answers the last thing you did: jump over one, and the next is where a jump would be. Every time it reads you wrong it loses a card,
 * and when the hand is empty it has to stop and gather them up. In the end there is one left, and it doesn't want to read it.
 */
import * as T from 'three';
import type { Coat } from '../areas/mason';
import { thing } from '../game/registry';
import type { Entity, V3 } from '../game/types';
import { away, likeness, limb, piece, put, Wave } from './bits';
import { clamp, damp, middle, turnTo, type Body, type BossPlan, type Fight, type Ring } from './fight';
import type { Move } from './moves';
import { collarOf, foreOf, gaze, handOf, headOf, irisOf, LENS, lidsOf, lightOf, PALM, shineOf, shutLids, upperOf } from './reader-head';
import { Clay, type Slow } from './clay';

const robe = { tex: 'dyed', tint: 0x8573a0, cell: 99, solid: false } as const satisfies Coat,
  lining = { tex: 'dyed', tint: 0xb4715a, cell: 99, solid: false } as const satisfies Coat,
  brass = { tex: 'bellmetal', tint: 0xd8b063, cell: 99, solid: false } as const satisfies Coat,
  card = { tex: 'punched', tint: 0xb9a888, cell: 99, solid: false, double: true } as const satisfies Coat;
const HANDS = 6,
  L1 = 1.15,
  L2 = 1.25;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k);
/** The brass line on the floor. It begins to read when somebody steps over it. */
const LINE = 14.4;
/** Every five seconds or so, and now and then twice. Nobody rolls for it: the fight's own dice stay where they are. */
const blink = (t: number) => (t % 5.3 < 0.13 || (t % 15.9 > 5.5 && t % 15.9 < 5.64) ? 1 : 0);
/** Where each empty hand is when it has reached for somebody (side, up, on), and which way its back is turned: away from the middle. */
const GRASP: Record<number, [[number, number, number], [number, number, number]]> = {
  1: [[-0.1, 2.35, 2.05], [0, 1, 0]],
  2: [[0.95, 1.75, 2.15], [1, 0.4, 0]],
  3: [[-0.95, 1.75, 2.15], [-1, 0.4, 0]],
  4: [[0.6, 0.75, 2.25], [0.6, -1, 0]],
  5: [[-0.6, 0.75, 2.25], [-0.6, -1, 0]],
};
type Did = 'jump' | 'duck' | 'dash' | 'away' | 'close' | 'nothing';

/** Made while the hero is on the way here, so in small pieces: none of them may be felt. */
async function reader(ring: Ring) {
  const { m } = ring,
    model = async (...work: ((c: Clay) => Slow)[]) => {
      const c = new Clay();
      for (const w of work) await c.knead(w(c), ring.breath && (() => ring.breath!()));
      const part = c.cast(m);
      await ring.breath?.();
      return part;
    },
    body = piece(m, () => {
      // A gown that reaches the floor and goes on along it.
      m.lathe(0, 0, 0, [[0, 0.95], [0.06, 0.98], [0.5, 0.62], [1.6, 0.4], [2.6, 0.36], [3, 0.5], [3.2, 0.22]], 14, robe, false);
      m.poly([[-0.16, 0.05, 0.94], [0.16, 0.05, 0.94], [0.1, 2.9, 0.44], [-0.1, 2.9, 0.44]], lining);
      for (let i = 0; i < 4; i++) m.box(0, 0.7 + i * 0.5, 0.62 - i * 0.07, 0.09, 0.09, 0.07, brass);
    }),
    collar = await model(collarOf),
    head = await model(headOf),
    // One great reading-glass, and what you see in it is an eye. It is lit, it looks, and it can be shut.
    lens = await model(lightOf, shineOf),
    iris = await model(irisOf),
    lids = await model(lidsOf),
    limbs = async (s: number) => {
      const arm = {
        one: await model((c) => upperOf(c, L1)),
        two: await model((c) => foreOf(c, L2)),
        /** With something in it, and with nothing. */
        full: await model((c) => handOf(c, true)),
        bare: await model((c) => handOf(c, false)),
        card: piece(m, () => m.quad([-0.42, -0.1, 0], [0.42, -0.1, 0], [0.42, 1.1, 0], [-0.42, 1.1, 0], card, [[0, 0], [1, 0], [1, 1], [0, 1]])),
        /** From the middle of the card, where it is held. */
        hold: new T.Vector2(),
      };
      arm.full.node.scale.x = arm.bare.node.scale.x = s;
      arm.full.node.name = arm.bare.node.name = 'hand';
      arm.card.node.name = 'card';
      return arm;
    },
    arms: Awaited<ReturnType<typeof limbs>>[] = [];
  for (let i = 0; i < HANDS; i++) arms.push(await limbs(i % 2 ? -1 : 1));
  const all = [body, collar, head, lens, iris, lids, ...arms.flatMap((a) => [a.one, a.two, a.full, a.bare, a.card])],
    root = new T.Vector3(),
    down = new T.Vector3(),
    wrist = new T.Vector3(),
    on = new T.Vector3(),
    out = new T.Vector3(),
    side = new T.Vector3(),
    spin = new T.Matrix4();
  let first = true,
    lidded = -1;
  /** A hand at its wrist, fingers along `on`, its back to `out`. */
  const lay = (node: T.Object3D) => {
    out.addScaledVector(on, -out.dot(on)).normalize();
    node.quaternion.setFromRotationMatrix(spin.makeBasis(side.crossVectors(on, out), on, out));
    node.position.copy(wrist).addScaledVector(on, PALM);
  };
  return {
    body,
    head,
    lens,
    arms,
    all,
    /** What it is known by. */
    likes: [body, collar, head, lens, iris, lids],
    /** The middle of its head, bowed or not. */
    face: (o: V3) => o.set(0, 0.42, 0.34).applyMatrix4(head.node.matrixWorld),
    /** `to`: what it looks at, in the world. `shut`: how far the eye is, 0 to 1. */
    see(to: V3, shut: number) {
      for (const part of [lens, iris, lids]) part.node.quaternion.copy(head.node.quaternion);
      lens.node.position.copy(LENS).applyMatrix4(head.node.matrixWorld);
      lids.node.position.copy(lens.node.position);
      gaze(iris.node, head.node.worldToLocal(on.copy(to)));
      iris.node.position.add(LENS).applyMatrix4(head.node.matrixWorld);
      iris.node.quaternion.premultiply(head.node.quaternion);
      if (Math.abs(shut - lidded) > 0.004) shutLids(lids.node, (lidded = shut));
    },
    /** `hands`: where each hand is wanted, in the world. `cards`: how many of them have one. `backs`: which way the back of an empty one is turned. `aims`: how far it is bent at the wrist, and where to. */
    stand(at: V3, yaw: number, bend: number, sway: number, nod: number, look: number, hands: V3[], cards: number, tips: number[], backs?: V3[], aims?: V3[]) {
      put(body.node, at, yaw, 0, 0, 0, bend, 0, sway);
      body.node.updateMatrixWorld(true);
      collar.node.position.copy(body.node.position);
      collar.node.quaternion.copy(body.node.quaternion);
      head.node.position.set(0, 3.3, 0.08).applyMatrix4(body.node.matrixWorld);
      head.node.rotation.set(bend + nod, yaw + look, sway, 'YXZ');
      head.node.updateMatrixWorld(true);
      arms.forEach((a, i) => {
        const s = i % 2 ? -1 : 1,
          row = Math.floor(i / 2),
          full = i < cards,
          { node } = a.card;
        root.set(s * 0.36, 2.92 - row * 0.3, 0).applyMatrix4(body.node.matrixWorld);
        down.set(s * Math.cos(yaw), -0.7, -s * Math.sin(yaw));
        node.position.copy(hands[i]);
        node.rotation.set(0.1, yaw, -s * (0.5 - row * 0.32) + tips[i], 'YXZ');
        node.visible = a.full.node.visible = full;
        a.bare.node.visible = !full;
        if (first) a.two.node.position.copy(root);
        if (full) {
          // It has hold of the card by whichever edge the arm comes from.
          node.updateMatrixWorld(true);
          on.copy(root).lerp(a.two.node.position, 0.75);
          node.worldToLocal(on);
          const x = on.x / 0.42,
            y = (on.y - 0.5) / 0.6 - 0.35,
            far = Math.max(0.01, Math.abs(x), Math.abs(y)),
            goal = [(x / far) * 0.36, (y / far) * 0.54];
          if (first) a.hold.set(goal[0], goal[1]);
          else a.hold.x += (goal[0] - a.hold.x) * 0.2, (a.hold.y += (goal[1] - a.hold.y) * 0.2);
          const long = a.hold.length() || 1;
          on.set(-a.hold.x / long, -a.hold.y / long, 0).applyQuaternion(node.quaternion);
          out.set(0, 0, 1).applyQuaternion(node.quaternion);
          wrist.set(a.hold.x, 0.5 + a.hold.y, 0).applyMatrix4(node.matrixWorld).addScaledVector(on, -PALM);
        } else {
          on.copy(hands[i]).sub(root).normalize();
          wrist.copy(hands[i]).addScaledVector(on, -PALM * 0.7);
        }
        limb(a.one.node, a.two.node, L1, L2, root, wrist, down);
        // Where the arm is too short for it, it and what it holds stay on the arm.
        side.set(0, 0, L2).applyQuaternion(a.two.node.quaternion).add(a.two.node.position).sub(wrist);
        wrist.add(side);
        node.position.add(side);
        if (full) lay(a.full.node);
        else {
          on.set(0, 0, 1).applyQuaternion(a.two.node.quaternion);
          // Palms towards each other, down, and towards itself.
          if (aims) on.add(aims[i]).normalize();
          if (backs) out.copy(backs[i]);
          else out.set(s * Math.cos(yaw) + Math.sin(yaw), 0.6, Math.cos(yaw) - s * Math.sin(yaw));
          lay(a.bare.node);
        }
      });
      first = false;
    },
  };
}

async function make(f: Fight): Promise<Body> {
  const { ring, game } = f,
    { m } = ring,
    home = middle(ring, 'reader'),
    b = await reader(ring),
    // Once out of their hands, the same six cards flutter down round the hem.
    loose = b.arms.map(() => ({ at: new T.Vector3(), yaw: 0, tilt: 0 })),
    wave = new Wave(m, card),
    // What it deals: a fan held out at arm's length, a fence of them, a row that stands up, and the whole pack at once.
    fan = piece(m, () => {
      for (let i = 0; i < 9; i++) m.quad([-0.05, 1.05, 1 + i], [0.05, 1.05, 2.02 + i], [0.05, 2.15, 2.02 + i], [-0.05, 2.15, 1 + i], card, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      m.bar([0, 1.6, 0.4], [0, 1.6, 10], 0.05, brass, 5);
    }),
    fence = piece(m, () => {
      for (let i = 0; i < 11; i++) m.quad([-0.05, 0.02, 3 + i], [0.05, 0.02, 3.96 + i], [0.05, 2.7, 3.96 + i], [-0.05, 2.7, 3 + i], card, [[0, 0], [1, 0], [1, 2.4], [0, 2.4]]);
      m.bar([0, 0.1, 0.4], [0, 0.1, 14], 0.05, brass, 5);
    }),
    row = Array.from({ length: 12 }, () => piece(m, () => m.quad([-0.75, 0, 0], [0.75, 0, 0], [0.75, 2.1, 0], [-0.75, 2.1, 0], card, [[0, 0], [1, 0], [1, 1.4], [0, 1.4]]))),
    pack = piece(m, () => {
      for (let i = 0; i < 6; i++) m.at(0, i * 0.12, 0, i * 0.13, () => m.box(0, 0, 0, 2.1, 0.1, 1.5, { ...card, double: false }));
    }),
    mid = new T.Object3D(),
    hands = Array.from({ length: HANDS }, () => new T.Vector3()),
    tips = Array.from({ length: HANDS }, () => 0),
    backs = hands.map(() => new T.Vector3()),
    aims = hands.map(() => new T.Vector3()),
    start = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3(),
    fwd = new T.Vector3(),
    left = new T.Vector3(),
    offs = [
      game.bus.on('jump', () => note('jump')),
      game.bus.on('dash', () => note('dash')),
      game.bus.on('hit', ({ hit }) => hit.from === f.hero && f.stage === 'roam' && (last = 'strike')),
      game.bus.on('toll', ({ at, radius, call }) => {
        // Hands over its ears, and it has only the six.
        if (call || !f.on || f.stage === 'down' || deaf > 0 || at.distanceTo(f.at) > radius) return;
        deaf = 14;
        f.voice?.says('toll');
        drop(1);
        f.down(2.6);
      }),
    ];
  /** What they did last time, and what they are doing about this one. */
  let last: Did | 'strike' = 'nothing',
    did: Did = 'nothing',
    touched = false,
    cards = HANDS,
    read = f.hero.crook,
    surprised = false,
    spilled = 0,
    missed = 0,
    deaf = 0,
    bend = 0.12,
    sway = 0,
    nod = 0.2,
    look = 0,
    shut = 0,
    time = 0,
    step = 0,
    first = true;
  game.scene.add(mid);
  const note = (d: Did) => {
    if (f.stage === 'warn' || f.stage === 'blow') did = d;
  };
  const drop = (n: number) => {
    for (; n > 0 && cards > 0; n--) {
      cards--;
      game.fx.burst('lint', hands[cards], { count: 10, speed: 4 });
      if (n === 1 || !cards) game.sound.play('card-flip', hands[cards], { pitch: 0.92 + 0.04 * cards });
    }
  };
  // As wide as it looks, or the picture is taken from inside the gown.
  const gives = () => f.open || f.stage === 'blow' || (f.stage === 'warn' && f.dur - f.t <= (f.move.sure ?? 0.25));
  const core = f.part({
    name: 'gown', on: mid, radius: 1.1, height: 3.5, lock: true, wall: 0.8, pogo: true, shade: 1.3,
    // Once the hands are committed the gown is bare. The deal still comes.
    soft: () => f.stage === 'down' ? 1.5 : gives() ? 1 : 0.34,
  });
  for (const part of b.all) part.skin.uniforms.uThin.value = 1;
  core.skin = b.body.skin;
  // In a talk one looks it in the face; in the fight, at where to hit it.
  core.focus = (o) => (f.stage === 'talks' ? b.face(o) : o.copy(mid.position).setY(f.floor + 2.4));
  core.face = 0.8;
  // Its cap, and once it fights, as high as it lifts a card.
  core.tops = (o) => o.copy(mid.position).setY(f.floor + (f.on && f.stage !== 'down' ? 5.1 : 4.2));
  offs.push(likeness(game, () => core, b.likes));
  const dirs = (yaw: number) => (fwd.set(Math.sin(yaw), 0, Math.cos(yaw)), left.set(Math.cos(yaw), 0, -Math.sin(yaw)));

  return {
    core,
    pale: 1.4,
    // Not half way down the stair. It has all the time there is.
    sleeps: () => f.apart > LINE || f.hero.pos.y > f.floor + 1,
    roam(dt) {
      const p = f.hero.pos,
        d = f.apart,
        to = Math.atan2(p.x - f.at.x, p.z - f.at.z),
        // It would rather see all of you at once.
        go = d < 4 ? -2.6 : d > 8 ? 2.6 : 0;
      f.yaw += clamp(turnTo(f.yaw, to), -3 * dt, 3 * dt);
      const side = Math.sin(time * 0.5) * 1.2;
      f.at.x += (Math.sin(to) * go + Math.cos(to) * side) * dt;
      f.at.z += (Math.cos(to) * go - Math.sin(to) * side) * dt;
      f.within(f.at, 11);
      if (cards > 0 || f.phase === 2) return;
      // That was the last of them. It has to pick them all up.
      cards = HANDS;
      f.voice?.says('wrong');
      f.down(4);
      return false;
    },
    next(could) {
      if (f.phase === 2) return null;
      // Whatever you did about the last one is no use against this.
      const no = last === 'strike' || last === 'nothing' ? null : last,
        fit = could.filter((id) => id !== f.id && (!no || !f.now.moves[id].answers.includes(no as Move['answers'][number])));
      if (no === 'jump' || no === 'dash') f.voice?.says(no);
      else if (last === 'strike') f.voice?.says('strike');
      return fit.length ? fit[Math.floor(f.rand() * fit.length)] : null;
    },
    warns(id) {
      read = f.hero.crook;
      did = 'nothing';
      touched = false;
      start.copy(f.hero.pos);
      if (id !== 'grasp' && id !== 'flail' && id !== 'clap') game.sound.play('card-flip', mid.position);
    },
    hits() {
      touched = true;
    },
    lands(id) {
      if (id === 'pack') {
        game.fx.burst('dust', f.aim, { count: 18, speed: 5 });
        f.shake(0.4, f.aim);
      } else if (id === 'flail') f.shake(0.4);
      else if (id === 'clap') f.shake(0.35);
    },
    spent() {
      const p = f.hero;
      if (did === 'nothing') {
        const from = start.distanceTo(f.at),
          now = f.apart;
        if (p.height < 1) did = 'duck';
        else if (now < from - 1.4) did = 'close';
        else if (start.distanceTo(p.pos) > 1.2) did = 'away';
      }
      // That isn't what it says here.
      if (!touched && did !== 'nothing' && f.phase < 2) {
        drop(1);
        // A blow that has another behind it lands both: the next chapter doesn't know the second.
        missed = f.move.then ? Math.max(0, Math.min(9, f.hp - 1)) : 9;
        if (f.rand() < 0.4) f.voice?.says('wrong');
      }
      last = did;
    },
    turns(phase) {
      surprised = false;
      spilled = 0;
      f.voice?.says(phase === 1 ? 'half' : 'low');
      drop(9);
      cards = phase === 2 ? 1 : HANDS;
      last = 'nothing';
    },
    update(dt) {
      time += dt;
      // Finish the deal first. Otherwise the automatic recovery replaces the change of phase.
      if (missed) {
        f.wound(missed);
        missed = 0;
      }
      // The basket pauses play. Read the fitted head on return, once per hand of cards.
      if (f.stage === 'warn' && !surprised && cards && read !== f.hero.crook) {
        surprised = true;
        spilled = cards;
        for (let i = 0; i < spilled; i++) {
          const node = b.arms[i].card.node;
          loose[i].at.copy(node.position);
          loose[i].yaw = node.rotation.y;
          loose[i].tilt = node.rotation.z;
        }
        drop(cards);
        last = 'nothing';
        f.voice?.says('wrong');
        f.down(4.6);
        game.hitstop(0.09);
        game.fx.burst('spark', b.lens.node.position, { count: 12, speed: 5 });
        f.wound(18);
      }
      if (spilled && f.stage !== 'down') {
        spilled = 0;
        cards = f.phase === 2 ? 1 : HANDS;
      }
      const light = b.body.skin.uniforms.uLift;
      light.value += ((gives() ? 2.35 : 1.12) - light.value) * damp(14, dt);
      // It has been watching since the door.
      if (f.stage === 'asleep' || f.stage === 'talks') f.yaw += clamp(turnTo(f.yaw, Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z)), -1.6 * dt, 1.6 * dt);
      core.yaw = f.yaw;
      deaf = Math.max(0, deaf - dt);
      const { stage, id, k, t, dur } = f,
        warn = stage === 'warn',
        blow = stage === 'blow',
        busy = warn || blow,
        spent = stage === 'spent',
        p = ease(clamp(k * 1.4)),
        dead = /ends|over|settles/.test(stage),
        chain = busy && f.hero.height < 1;
      if (chain && did === 'nothing') did = 'duck';
      if (busy) f.yaw += turnTo(f.yaw, f.way) * damp(7, dt);
      dirs(busy || spent ? f.way : f.yaw);
      let bn = 0.12,
        sw = 0.03 * Math.sin(time * 1.3),
        nd = 0.22,
        lk = 0,
        quick = 7;
      const want = (i: number, side: number, up: number, on: number) => hands[i] && v.copy(f.at).addScaledVector(fwd, on).addScaledVector(left, side).setY(f.floor + up);
      // Its last card it holds out by itself; the other hand is before its eye.
      const deals = f.phase === 2 ? 1 : 2,
        cover: [number, number, number] = [0.6 * look - 0.34, 3.5, 1.42 + 0.05 * Math.sin(time * 2)];
      for (let i = 0; i < HANDS; i++) {
        const s = i % 2 ? -1 : 1,
          r = Math.floor(i / 2);
        // A hand of cards, held up to the light in a fan about its head.
        let side = s * (1.1 + r * 0.42),
          up = 3.9 - r * 0.95 + 0.08 * Math.sin(time * 1.7 + i),
          on = 0.55 + 0.1 * r,
          tip = 0.05 * Math.sin(time * 2 + i * 1.9),
          // Palms towards each other, down, and towards itself.
          back: [number, number, number] = [s, 0.6, 1],
          aim = 0;
        if (id === 'low' && busy) [side, up, on] = warn ? [s * (0.8 + r * 0.3), mix(up, 4.3, p), 0.5] : [s * 1.5, 0.5, 0.9];
        else if (id === 'low2' && busy) [side, up, on] = warn ? [s * (0.8 + r * 0.3), mix(up, 4.3, p), 0.5] : [s * 1.5, 0.5, 0.9];
        else if (id === 'pack' && busy) [side, up, on] = warn ? [s * 0.4, mix(up, 4.6, p), 0.7 + r * 0.1] : [s * 0.7, 1, 1.3];
        else if (id === 'row' && busy) [side, up, on] = warn ? [s * 0.5, mix(up, 1, p), mix(on, -0.4, p)] : [s * 0.35, 0.8, 1.9];
        else if ((id === 'fan' || id === 'fence') && busy) {
          const a = f.yaw + (warn ? -0.5 * p : k * Math.PI * 2);
          if (i < deals) v.set(f.at.x + Math.sin(a) * (1.2 - i * 0.45), f.floor + (id === 'fan' ? 1.7 : 0.9), f.at.z + Math.cos(a) * (1.2 - i * 0.45));
          else if (deals < 2 && i < 2) [side, up, on] = cover;
        } else if (id === 'grasp' && (busy || (spent && k < 0.6))) {
          // The one with the card keeps it well out of the way. The other five come round you from five sides, as if round a moth.
          if (i < 1) [side, up, on] = [1.25, 3.7, 0.2];
          else if (warn) [side, up, on] = [s * (1.5 - r * 0.2), 3.4 - r * 0.5, -0.9 * p];
          else [[side, up, on], back] = GRASP[i];
        }
        else if (id === 'flail' && busy) [side, up, on] = warn ? [s * (0.5 + 0.6 * r), 4.8 - 0.35 * r, 0.45 - 0.4 * r] : [s * Math.sin(0.52 + r * 1.05) * 1.9, 0.5, Math.cos(0.52 + r * 1.05) * 1.9];
        else if (id === 'clap' && (busy || (spent && k < 0.35))) {
          // Four of them clap. One has the card, and one is before its eye already.
          if (i < 2) [side, up, on] = i ? cover : [1.25, 3.7, 0.2];
          else [[side, up, on], back, aim] = [warn ? [s * mix(1, 2.2, p), 3 - r * 0.6, 0.5] : [s * (spent ? 0.8 : 0.27), 3 - r * 0.8, 1.3], [s, 0, 0], warn ? 0 : 1.6];
        }
        else if (spilled && t < 0.4) [side, up, on] = [s * (1.4 + r * 0.5), 4.8 - r * 1.28, 0.7];
        else if (stage === 'down') [side, up, on, tip] = [s * (0.7 + 0.3 * Math.sin(time * 7 + i)), 0.35 + 0.25 * Math.sin(time * 9 + i * 2), 1.1 + 0.4 * Math.cos(time * 5 + i), 0];
        else if (spent) [side, up, on, tip] = [s * (1.4 + r * 0.33), 2.85 - r * 0.95, -0.5, -s * 0.75];
        else if (deaf > 11.5) [side, up, on] = [s * 0.42, 3.5, 0.1];
        else if (dead) [side, up, on] = [s * 0.5, 1.7 - r * 0.2, 0.5];
        else if (f.phase === 2 && i > 0) [side, up, on] = r === 0 && stage !== 'talks' ? cover : [s * (0.9 + 0.1 * r), 2.2 - r * 0.4, 0.7 + 0.1 * Math.sin(time * 6 + i)];
        if (!((id === 'fan' || id === 'fence') && busy && i < deals)) want(i, side, up, on);
        aims[i].copy(fwd).multiplyScalar(aim);
        backs[i].copy(left).multiplyScalar(back[0]).addScaledVector(fwd, back[2]).y = back[1];
        if (first) hands[i].copy(v);
        hands[i].lerp(v, damp(blow ? 34 : quick, dt));
        tips[i] += (tip - tips[i]) * damp(8, dt);
      }
      if (busy && /low|pack/.test(id)) bn = warn ? -0.12 * p : 0.4;
      if (id === 'grasp' && blow) bn = 0.5;
      if (id === 'flail') bn = warn && busy ? -0.15 : busy ? 0.35 : 0.12;
      if (stage === 'down') [bn, nd, quick] = [0.62, 0.5, 9];
      if (spilled && t < 0.4) [bn, nd, quick] = [-0.2, 0.05, 14];
      if (stage === 'turns') [sw, lk] = [0.14 * Math.sin(time * 9) * (1 - k), 0.6 * Math.sin(time * 6) * (1 - k)];
      if (dead) [bn, nd] = [0.3, stage === 'over' ? 0.1 : 0.35];
      if (f.phase === 2 && !busy && !dead) lk = 0.5 * Math.sin(time * 0.9);
      first = false;
      const d = damp(quick, dt);
      bend += (bn + f.flinch * 0.1 - bend) * d;
      sway += (sw - sway) * d;
      nod += (nd - nod) * d;
      look += (lk - look) * d;
      step += dt;
      b.stand(v.copy(f.at).setY(f.floor), f.yaw, bend, sway, nod, look, hands, dead ? 1 : cards, tips, backs, aims);
      for (let i = 0; i < spilled; i++) {
        const { node } = b.arms[i].card, { at, yaw, tilt } = loose[i],
          s = i % 2 ? -1 : 1, fall = clamp(t / (1.15 - i * 0.065)), back = ease(clamp((t - dur + 0.65) / 0.65));
        node.visible = true;
        node.position.copy(at).addScaledVector(left, s * (1 + i * 0.23) * ease(fall)).addScaledVector(fwd, fall * (1.8 - i * 0.5));
        node.position.y = mix(at.y, f.floor + 0.045, fall * fall) + 0.7 * Math.sin(Math.PI * fall);
        node.position.lerp(hands[i], back);
        node.rotation.set(mix(0.1, Math.PI / 2, fall * (1 - back)), yaw + s * fall * 2 * (1 - back), tilt * (1 - fall) * (1 - back), 'YXZ');
      }
      // It has its eye on you, except when it can't bear to.
      const lid = id === 'flail' && busy ? 1 : stage === 'turns' ? 0.5 + 0.5 * Math.sin(time * 14) : dead ? 0.35 : stage === 'asleep' ? -0.2 : stage === 'down' || warn ? -0.16 : f.phase === 2 ? 0.25 : 0;
      shut += (Math.max(lid, blink(time), f.flinch * 0.7) - shut) * damp(26, dt);
      b.see(v.copy(f.hero.pos).setY(f.hero.pos.y + 0.8), shut);
      mid.position.copy(f.at).setY(f.floor + 1.75);
      mid.updateMatrixWorld();

      /* what it deals */
      const spin = f.way + (warn ? -0.5 * p : k * Math.PI * 2);
      for (const [part, name] of [[fan, 'fan'], [fence, 'fence']] as const) {
        part.node.visible = id === name && busy;
        if (!part.node.visible) continue;
        put(part.node, w.copy(f.at).setY(f.floor), spin, 0, 0, 0);
        // It opens outwards, one after another, so you can see how far it will go.
        part.node.scale.set(1, name === 'fence' ? mix(0.05, 1, warn ? ease(clamp(k * 1.2)) : 1) : 1, warn ? mix(0.12, 1, ease(clamp(k * 1.25))) : 1);
      }
      row.forEach((c, i) => {
        const on = id === 'row' && (busy || (spent && k < 0.5));
        c.node.visible = on;
        if (!on) return;
        // They lie down first, end to end, where they are going to stand up.
        const laid = warn ? clamp(p * 1.25 - i * 0.02) : 1,
          up = blow ? ease(clamp(k * 1.6 - i * 0.05)) : spent ? 1 - k * 2 : 0;
        put(c.node, w.copy(f.at).setY(f.floor + 0.04), f.way, 0, 0, 1.4 + i * 1.25, (1 - up) * (Math.PI / 2 - 0.02));
        c.node.scale.setScalar(Math.max(0.02, laid));
      });
      const falls = id === 'pack' && busy;
      pack.node.visible = falls || (id === 'pack' && spent && k < 0.55);
      if (falls) {
        const g = warn ? clamp((t - (dur - 0.42)) / 0.42) : 1;
        pack.node.position.copy(f.aim).setY(f.floor + 0.03 + 6.4 * (1 - g * g));
        pack.node.rotation.set(0, f.way + (warn ? k * 2 : 2), 0);
        pack.node.scale.setScalar(warn ? 0.4 + 0.6 * p : 1);
        f.omen(f.aim, mix(0.5, 1.7, p), k);
      }
      const d0 = blow && (id === 'low' || id === 'low2' || id === 'clap') ? f.move.danger[0] : null;
      if (d0 && d0.kind === 'ring') wave.set(w.copy(f.at).setY(f.floor), mix(d0.from, d0.to, k), d0.high);
      else wave.hide();
    },
    reset() {
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      cards = HANDS;
      surprised = false;
      spilled = missed = 0;
      last = 'nothing';
      deaf = 0;
      first = true;
    },
    dispose() {
      for (const o of offs) o();
      away(...b.all, fan, fence, pack, ...row);
      wave.dispose();
      mid.removeFromParent();
    },
  };
}

const low = { active: 0.85, harm: 1 as const, danger: [{ kind: 'ring' as const, on: 'it' as const, from: 1.2, to: 14, thick: 0.4, high: 0.62 }], answers: ['jump' as const], far: 13 },
  fan = { active: 0.7, harm: 1 as const, danger: [{ kind: 'sweep' as const, long: 10, from: 0, to: 360, thick: 0.3, low: 0.95, high: 2.3 }], answers: ['duck' as const], far: 10 },
  fence = { active: 0.7, harm: 1 as const, danger: [{ kind: 'sweep' as const, long: 14, from: 0, to: 360, thick: 0.3, low: 0, high: 2.9, inner: 2.9 }], answers: ['close' as const], near: 3.4, far: 8.4 },
  pack = { active: 0.14, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'aim' as const, r: 1.35, high: 2 }], answers: ['away' as const] },
  row = { active: 0.4, harm: 1 as const, danger: [{ kind: 'lane' as const, long: 16, wide: 1.5, high: 2.1, grows: true }], answers: ['away' as const], far: 15 };
const plan: BossPlan = {
  id: 'reader',
  name: 'The Reader',
  flag: '#reader',
  wants: 'It has read what you are going to do, and it is frightened of there being anything it has not read.',
  // Any one of a line, a bell of your own, or a skirt that opens. None of them can be needed.
  owns: ['catch'],
  wakes: 2.4,
  turns: 1.25,
  ends: 3,
  palette: 'cards',
  phases: [
    {
      says: 'It reads out what you did last, and deals the thing that would have caught it.',
      hp: 150,
      rest: 0.33,
      moves: {
        low: { ...low, does: 'You jump. (A ring of cards goes out along the floor.)', tell: 1.05, recover: 2.65 },
        fan: { ...fan, does: 'You stay on your feet. (A fan as long as the room goes round at the height of a hat.)', tell: 1.15, recover: 2.6 },
        pack: { ...pack, does: 'You stop there. (The whole pack comes down on it.)', tell: 1.2, sure: 0.42, recover: 2.5 },
        fence: { ...fence, does: 'You keep away from it. (A fence of them comes round, and the only place without any is at its feet.)', tell: 1.5, recover: 2.8 },
      },
    },
    {
      says: "It isn't going as it says, so it reads faster, and two at a time.",
      hp: 160,
      rest: 0.25,
      moves: {
        low: { ...low, does: 'You jump.', tell: 0.9, recover: 2.6 },
        fan: { ...fan, does: 'You duck, and then you jump.', tell: 1, recover: 0.5, then: 'low2' },
        low2: { ...low, does: 'And then you jump.', tell: 0.85, recover: 3.3, only: 'then' },
        row: { ...row, does: 'You come straight at it. (They stand up out of the floor, one after another.)', tell: 1.1, sure: 0.35, recover: 2.5 },
        pack: { ...pack, does: 'You stop there.', tell: 1.05, sure: 0.4, recover: 2.45 },
        fence: { ...fence, does: 'You keep away from it.', tell: 1.35, recover: 2.8 },
      },
    },
    {
      says: 'It has one card left and will not read it. It has to look at you, and all it has is hands.',
      hp: 170,
      rest: 0.3,
      moves: {
        flail: { does: 'All six come down round it, with its eyes shut.', tell: 0.95, active: 0.2, recover: 2.8, harm: 1, danger: [{ kind: 'disc', on: 'it', r: 3.2, high: 2.6 }], answers: ['away'], far: 3.4 },
        grasp: { does: 'Puts them all back, and reaches.', tell: 0.95, sure: 0.3, active: 0.2, recover: 2.8, harm: 1, danger: [{ kind: 'lane', long: 5.2, wide: 1.8, high: 2.4 }], answers: ['away', 'behind'], far: 5.4 },
        clap: { ...low, does: 'Claps, so as not to have to hear itself.', tell: 0.95, recover: 2.65 },
        fan: { ...fan, does: 'Holds the last one out at arm\'s length, and turns away from it.', tell: 1, recover: 2.65 },
      },
    },
  ],
  make,
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'parquet', tint: 0xb49a78, cell: 6 });
    mark('reader', 0, 0, 0, 0);
  },
  /** Still holding the one card, with its face to its chest. */
  async after(r) {
    const b = await reader(r),
      { at, yaw } = middle(r, 'reader'),
      hands = Array.from({ length: HANDS }, () => new T.Vector3()),
      tips = Array.from({ length: HANDS }, () => 0);
    const seen = new T.Vector3();
    let t = 0,
      shut = 0.4;
    r.off(() => away(...b.all));
    const e: Entity = r.add({
      ...(thing('scenery', new T.Group(), [], at.clone()) as Entity),
      name: 'reader',
      radius: 0.9,
      height: 3.6,
      yaw,
      face: 0.8,
      focus: (o) => b.face(o),
      update(dt: number) {
        t += dt;
        hands.forEach((h, i) => {
          const s = i % 2 ? -1 : 1,
            q = Math.floor(i / 2),
            side = s * (0.3 + q * 0.12),
            on = 0.62 + 0.03 * Math.sin(t + i);
          h.set(at.x + side * Math.cos(yaw) + on * Math.sin(yaw), at.y + 2.3 - q * 0.3, at.z - side * Math.sin(yaw) + on * Math.cos(yaw));
        });
        b.stand(at, yaw, 0.14 + 0.02 * Math.sin(t * 0.8), 0, 0.2, 0.3 * Math.sin(t * 0.3), hands, 1, tips);
        // It looks up at whoever comes near, and otherwise at the card.
        const p = r.game.player.pos,
          near = p.distanceTo(at) < 7;
        shut += (Math.max(near ? 0.12 : 0.4, blink(t)) - shut) * damp(14, dt);
        b.see(near ? seen.copy(p).setY(p.y + 0.8) : hands[0], shut);
      },
    });
    r.off(likeness(r.game, () => e, b.likes));
    return e;
  },
};
export default plan;
