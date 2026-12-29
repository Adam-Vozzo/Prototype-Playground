/**
 * The Snarl. A knot of rope the size of a cart that has tied itself round a loose end, and can't let go of it.
 *
 * Arena: 14 m of flat clear floor round the mark 'snarl', nothing overhead under 14 m, and a stump or two at the edge to jump from.
 *   'snarl'       the middle of it, turned to face the way in
 *   'snarl-tie'   x4, about 12 m up, boxing in the circle: something that would really hold it
 *   'snarl-door'  the middle of the doorway it is tied across when first seen, facing the room
 *   'stitch'      where the loose end is left lying
 */
import * as T from 'three';
import { Body as Rig, type Joint } from '../fauna/rigs/kit';
import { thing } from '../game/registry';
import type { V3 } from '../game/types';
import url from '../models/Snarl.glb?url';
import { blobShadow } from '../player/hero/shadow';
import { Rope, Wave } from './bits';
import { Clay } from './clay';
import { clamp, damp, turnTo, type Body, type BossPlan, type Fight } from './fight';
import { bodyOf, Cords, goldOf, heapOf, HUE, strewn } from './snarl-rope';
import { Under } from './under';

/** How much bigger than its model it stands. */
const S = 1.3,
  SEG = 0.42 * S,
  END = 0.34 * S,
  /** Middle of the knot above the floor: hanging, up out of reach, and lying. */
  HANG = 2.15,
  HIGH = 6.6,
  LIE = 1.22;
/**
 * For whoever only hits: blows that don't go in shake it all the same. So much of that, `need` in damage and forgotten at `fades` a second, and it
 * lets go of itself for `lies` seconds and hangs open. Aloft it is lower down in `need`, since one seldom gets at it.
 */
export const LOOSE = { need: [48, 24, 140], fades: 1.5, lies: [2.1, 2.1, 2.1] };
const ease = (k: number) => k * k * (3 - 2 * k),
  mix = (a: number, b: number, k: number) => a + (b - a) * k;

async function make(f: Fight): Promise<Body> {
  const { ring, game } = f,
    { m } = ring,
    home = ring.mark('snarl'),
    breath = ring.breath && (() => ring.breath!()),
    rig = await Rig.make(url, 5, 9, S),
    // Of its model only the bones are used. What is on them is laid here, a few milliseconds at a time.
    bare = rig.root.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh,
    dress = async (work: typeof bodyOf) => {
      const c = new Clay();
      await c.knead(work(c, bare.skeleton), breath);
      return c.dress(rig.skin, bare.skeleton);
    },
    rope = [...(await dress(bodyOf)), ...(await dress(goldOf))],
    ties = ring.marks('snarl-tie').map((t) => t.at),
    cords = await Cords.make(m, home.at.clone().setY(home.at.y + 4), ties.length, 0.15, 17, HUE.tie, breath);
  for (const o of rope) o.boundingSphere = bare.boundingSphere;
  bare.parent!.add(...rope);
  bare.removeFromParent();
  rig.scale = S;
  rig.root.scale.setScalar(S);
  rig.skin.uniforms.uTint.value.setRGB(1, 1, 1);
  // Next to none: it is dark, and its hall isn't.
  rig.skin.uniforms.uRim.value = 0.1;
  // When the near turns fill the lens, leave a sightline to the hero inside them.
  rig.skin.uniforms.uThin.value = 1;
  game.scene.add(rig.node);
  const J = (n: string) => rig.joint(n),
    line = (n: string, k: number) => Array.from({ length: k }, (_, i) => J(n + i)),
    core = J('Core'),
    turns = line('C', 7),
    crown = J('Crown'),
    fist = line('K', 3),
    heart = J('Heart'),
    end = new Rope(line('G', 8), END),
    arms = ['A', 'B'].map((n, i) => ({
      n,
      s: i ? -1 : 1,
      root: J(n + 0),
      rope: new Rope(line(n, 9), SEG),
      fist: J(n + 'Fist'),
      fingers: [0, 1, 2, 3].map((k) => [J(`${n}F${k}A`), J(`${n}F${k}B`)] as [Joint, Joint]),
      open: 0.2,
      wince: 0,
      tired: 0,
    })),
    lies = turns.map((c, i) => {
      const { at, q } = strewn(i);
      return { at: at.add(c.at.clone().applyQuaternion(q)), q };
    }),
    hooks = ties.map(() => new T.Vector3()),
    wave = new Wave(m, { tex: 'twist', tint: 0xb9b48c }),
    shade = blobShadow(game.scene),
    under = new Under(game),
    mid = new T.Object3D(),
    top = new T.Object3D(),
    tail = new T.Object3D(),
    grip = new T.Object3D();
  game.scene.add(mid, top, tail, grip);

  // Where it is and how it holds itself. Set by the stage, reached by easing.
  let high = HANG,
    squash = 1,
    gape = 0, // how far the fist over the top has come open
    lean = 0,
    side = 0,
    spin = 0,
    out = 0, // how much of the loose end is showing
    held = 1, // are the cords still tied to it
    arm = 0,
    time = 0,
    slack = 0,
    burst = 0,
    pop = 0, // the gold has been struck, and jumps
    pinch = 0, // the outside has, and is a turn tighter
    /** Its hands have shut on somebody who kept still, and so on nothing: it has no other way of knowing where anybody is. */
    missed = false,
    shaken = 0; // by what didn't go in, against LOOSE.need
  /** The swing that is going through it: when, and what it shakes. It goes through several parts at once, and if one of them gave, it shakes nothing. */
  const swing = { time: -9, by: 0 };
  const from = new T.Vector3(),
    to = new T.Vector3(),
    fwd = new T.Vector3(),
    left = new T.Vector3(),
    H = new T.Vector3(),
    bend = new T.Vector3(),
    C = new T.Vector3(),
    R = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3();
  const low = () => f.stage === 'spent' && (f.id === 'bulge' || f.id === 'swing');

  const knot = f.part({
    name: 'knot',
    on: mid,
    radius: 1.45,
    height: 1.9,
    lock: true,
    wall: true,
    // Down on to the top of it, when the hand up there is open: that is what was meant, and it goes where it was meant.
    struck: (hit) => (hit.kind === 'plunge' && f.on ? (crowned.find((e) => e.hit && Math.hypot(e.pos.x - f.hero.pos.x, e.pos.z - f.hero.pos.z) < 1.35)?.hit!(hit, game)) : undefined),
    // Hitting the outside of a knot tightens it.
    soft: (hit) => (f.stage === 'down' ? 1.2 : f.phase === 1 && low() ? (hit.kind === 'plunge' ? 0.5 : 0.22) : f.phase === 2 ? 0.2 : f.open ? 0.3 : 0.14),
  });
  knot.skin = rig.skin;
  // Never look at the ceiling for it: it is what is under it that matters.
  knot.focus = (o) => o.copy(knot.pos).setY(Math.min(knot.pos.y + 0.9, f.floor + 3.4));
  for (const [i, a] of arms.entries())
    for (const [k, node] of [9, 6].entries())
      f.part({
        name: `${a.n.toLowerCase()}${k}`,
        on: (o) => o.copy(a.rope.P[node]),
        radius: k ? 0.5 : 0.62,
        height: k ? 0.7 : 0.9,
        lock: !k,
        // Only while it is lying there. In the air it is a rope: it gives. What was done with both leaves both lying there.
        soft: () => (f.open && f.stage !== 'down' && !low() && (arm === i || f.id === 'twist' || f.id === 'clap' || f.id === 'pound') ? 1 : 0.12),
      });
  const crowned = [
    f.part({ name: 'crown', on: top, radius: 0.85, height: 0.7, pogo: true, lock: true, live: () => f.phase === 1 && low() && gape > 0.4, soft: (hit) => (hit.kind === 'plunge' ? 2.6 : 0.9) }),
    f.part({ name: 'heart', on: top, radius: 0.95, height: 0.7, pogo: true, lock: true, live: () => f.phase === 2 && f.stage === 'down', soft: (hit) => (hit.kind === 'plunge' ? 2.4 : 1.4) }),
  ];
  f.part({ name: 'end', on: tail, radius: 0.75, height: 0.8, lock: true, live: () => f.phase === 2 && f.stage !== 'down' && out > 0.8, soft: () => 1 });

  const dirs = (yaw: number) => {
    fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
    left.set(Math.cos(yaw), 0, -Math.sin(yaw));
  };
  /** A place measured from its own ground point: forward, to its left, up from the floor. */
  const at = (o: V3, on: number, l: number, up: number) => o.copy(f.at).addScaledVector(fwd, on).addScaledVector(left, l).setY(f.floor + up);

  function reach(i: number, dt: number) {
    const a = arms[i],
      { rope, s } = a,
      mine = i === arm;
    let open = 0.15;
    rope.loose();
    rope.pull = 20;
    R.setFromMatrixPosition(a.root.o.matrixWorld);
    dirs(f.stage === 'warn' || f.stage === 'blow' || f.stage === 'spent' ? f.way : f.yaw);
    const { stage, id, k } = f;
    const busy = stage === 'warn' || stage === 'blow',
      p = ease(clamp(k * 1.6));
    if (stage === 'asleep' && held && ring.has('snarl-door')) {
      // Across the door, with a hand on either side of it.
      at(H, 0.6, s * 4.2, high + 1.2);
      at(C, 0.8, s * 2.4, high + 0.2);
      rope.along(R, C, H, 120);
    } else if (busy && id === 'slap') {
      if (!mine) return rest(a, i, dt);
      if (stage === 'warn') {
        // Up, over and behind its own head, and it creaks.
        at(H, mix(1, -1.4, p), s * 0.5, mix(1.5, high + 4.2, p));
        at(C, mix(1.5, 1.2, p), s * 0.8, high + 3.4 * p);
        rope.along(R, C, H, 160);
        open = 0.9;
      } else {
        at(H, 5.6, 0, 0.3);
        at(C, 3, s * 0.2, mix(2.4, 0.4, clamp(k * 3)));
        rope.along(R, C, H, 1500);
      }
    } else if (busy && id === 'sweep') {
      if (!mine) return rest(a, i, dt);
      const turn = stage === 'warn' ? mix(40, 118, p) : mix(118, -118, k),
        r = (turn * s * Math.PI) / 180;
      w.set(0, 0, 0).addScaledVector(fwd, Math.cos(r)).addScaledVector(left, Math.sin(r));
      H.copy(f.at).addScaledVector(w, stage === 'warn' ? 4.8 : 5.5).setY(f.floor + 0.55);
      C.copy(f.at).addScaledVector(w, 2.6).setY(f.floor + (stage === 'warn' ? 1.3 : 0.7));
      rope.along(R, C, H, stage === 'warn' ? 150 : 2400);
      open = 0.7;
    } else if (busy && id === 'clap') {
      // Wide as a gate, then shut on whoever is standing in it.
      if (stage === 'warn') {
        at(H, 2.6, s * mix(2, 4.4, p), mix(1.4, 2.6, p));
        at(C, 0.8, s * 3.4, 2.8);
        rope.along(R, C, H, 170);
        open = 1.1;
      } else {
        // Nothing there that moves: they meet over the hat of whoever it was, and feel about.
        H.copy(f.aim).addScaledVector(left, s * (missed ? 0.3 : 0.55)).y = f.floor + (missed ? 2.75 : 0.95);
        at(C, 1.2, s * 1.9, 1.7);
        rope.along(R, C, H, 1500);
        open = 0.4;
      }
    } else if (f.stage === 'holds') {
      H.copy(grip.position).addScaledVector(left, s * 0.5).y += 0.5;
      at(C, 1, s * 1.9, 2.4);
      rope.along(R, C, H, 700);
      open = -0.6;
    } else if (busy && id === 'twist') {
      // Its own turning throws them out.
      const a0 = spin + f.yaw + (s > 0 ? 0 : Math.PI),
        far = stage === 'warn' ? mix(2.4, 1.6, p) : 5.4;
      w.set(Math.sin(a0), 0, Math.cos(a0));
      H.copy(f.at).addScaledVector(w, far).setY(f.floor + (stage === 'warn' ? 2.4 : 1.45));
      C.copy(f.at).addScaledVector(w, far * 0.5).setY(f.floor + 1.9);
      rope.along(R, C, H, stage === 'warn' ? 160 : 2600);
    } else if (busy && id === 'swing') {
      // Both hands out ahead of it, at whoever it is coming for: they stay in the picture when the rest of it has gone out over the top.
      w.subVectors(f.aim, stage === 'warn' ? f.at : from).setY(0);
      if (w.lengthSq() < 0.01) w.copy(fwd);
      w.normalize();
      left.set(w.z, 0, -w.x);
      const on = stage === 'warn' ? 4.4 * p : mix(4.4, 1.9, clamp(k * 3));
      H.copy(f.at).addScaledVector(w, on).addScaledVector(left, s * mix(1.5, 0.75, p)).y = stage === 'warn' ? f.floor + mix(high - 3.6, 2.5 + 0.25 * Math.sin(time * 7 + i * 2), p) : Math.max(f.floor + 0.5, f.floor + high - 1.7);
      C.copy(f.at).addScaledVector(w, on * 0.45).addScaledVector(left, s * 1.3).y = f.floor + high - 0.8;
      rope.along(R, C, H, stage === 'warn' ? 170 : 2000);
      open = 1.1;
    } else if (busy && id === 'fish') {
      if (!mine) return rest(a, i, dt);
      // A hand comes down out of the dark and feels about for you.
      H.copy(f.aim).y = f.floor + (stage === 'warn' ? mix(4, 1.5, p) : 0.35);
      if (stage === 'warn') H.addScaledVector(left, Math.sin(time * 5) * 0.35);
      C.copy(R).lerp(H, 0.5);
      rope.along(R, C, H, stage === 'warn' ? 140 : 1600);
      open = 1.1;
    } else if (busy && id === 'haul') {
      // Hand over hand: throws both past you, takes hold, and pulls itself along.
      H.copy(to).addScaledVector(left, s * 1.1).y = f.floor + (stage === 'warn' ? mix(2.4, 0.3, clamp(k * 1.6 - 0.6)) : 0.3);
      C.copy(R).lerp(H, 0.5).y = f.floor + (stage === 'warn' ? 3 : 0.9);
      rope.along(R, C, H, stage === 'warn' ? 260 : 900);
      open = 0.2;
    } else if (busy && id === 'pound') {
      if (stage === 'warn') {
        at(H, mix(1, -0.4, p), s * 1.1, mix(1, 5.4, p));
        at(C, 1.6, s * 1.4, 3.8);
        rope.along(R, C, H, 170);
      } else {
        at(H, 3.6, s * 0.9, 0.3);
        at(C, 2.6, s * 1.1, 1);
        rope.along(R, C, H, 1500);
      }
      open = -0.3;
    } else if (stage === 'spent' && !low()) {
      // Lies where it fell. This is when to hit it.
      if (id === 'slap' && mine) rope.want(9, at(H, 5.2, 0, 0.25), 60);
      else if (id === 'pound') rope.want(9, at(H, 3.6, s * 0.9, 0.25), 60);
      else if (id === 'fish' && mine) rope.want(9, H.copy(f.aim).setY(f.floor + 0.3), 90);
      else if (id === 'haul') return rest(a, i, dt);
      open = 0.9 + 0.1 * Math.sin(time * 11);
      rope.drag = 4;
    } else if (stage === 'ends' || stage === 'over') {
      // Lets go. First time in its life.
      open = 1.3;
      rope.drag = 3;
    } else if (stage === 'down' || low() || id === 'bulge') {
      open = 0.7;
      rope.drag = 3;
      const r = i * 2.4 + 0.7;
      rope.want(9, at(H, Math.cos(r) * 3, s * 2.6, 0.25), 40);
    } else return rest(a, i, dt);
    close(a, open, dt);
  }
  /** Between things: hanging, one hand always feeling about on the floor. */
  function rest(a: (typeof arms)[number], i: number, dt: number) {
    const { rope, s } = a,
      t = time * 1.1 + i * 2.6;
    dirs(f.yaw);
    if (f.phase === 1 && f.stage !== 'turns') {
      // Hanging down out of the dark, out of reach, and that is how you know where the rest of it is. Pulled in before it drops.
      const in_ = f.id === 'drop' && f.stage === 'warn' ? 3.8 * ease(clamp(f.k * 2)) : 0;
      at(H, 0.9 * Math.sin(t), s * 1.5, high - 3.8 + in_ + 0.3 * Math.sin(t * 1.7));
      at(C, 0.4, s * 1.6, high - 1.6 + in_ * 0.7);
    } else {
      at(H, 2.4 + 0.7 * Math.sin(t), s * (1.7 + 0.4 * Math.cos(t * 0.7)), 0.3 + 0.25 * Math.max(0, Math.sin(t * 2)));
      // Somebody is sewing. It has only ever wanted a thread: the hand comes across the floor towards that one, shaking, and doesn't quite dare.
      const sews = f.on ? ease(clamp((f.hero.mending ?? 0) * 1.6)) : 0;
      if (sews > 0 && f.apart < 9) {
        w.subVectors(f.hero.pos, f.at).setY(0);
        const far = w.length() || 1;
        w.multiplyScalar(Math.max(0, Math.min(far - 1.7, rope.long * 0.9)) / far).add(f.at).setY(f.floor + 0.35 + 0.06 * Math.sin(time * 31 + i));
        w.addScaledVector(left, s * 0.55);
        H.lerp(w, sews);
      }
      at(C, 1.4, s * 2.5, 1.7);
    }
    rope.along(R, C, H, 45);
    rope.drag = 2;
    close(a, 0.35 + 0.3 * Math.sin(t * 2), dt);
  }
  /** 0..1, how near it is to letting go. */
  const loose = () => clamp(shaken / LOOSE.need[f.phase]);
  function close(a: (typeof arms)[number], open: number, dt: number) {
    a.wince *= Math.exp(-dt * 7);
    // The more it has had, the less it can keep it shut, and it shakes: one sees it coming that it will let go.
    if (f.stage === 'down' || f.stage === 'turns') a.tired = 0;
    open += Math.max(a.tired, 0.9 * loose()) * (0.55 + 0.12 * Math.sin(time * 23));
    a.open += (open + 0.9 * a.wince - a.open) * damp(a.wince > 0.3 ? 40 : 12, dt);
    a.fingers.forEach(([one, two], n) => {
      const j = Math.sin(time * 6 + n * 1.9) * 0.07;
      one.turn(a.open * 0.8 - 0.25 + j);
      two.turn(-0.55 + a.open * 0.45 + j);
    });
  }

  return {
    core: knot,
    grip,
    pale: 1.5,
    struck(part, hit, soft) {
      const gold = part === 'crown' || part === 'heart' || part === 'end',
        a = arms.find((o) => part[0] === o.n.toLowerCase() && part.length === 2),
        big = hit.kind === 'plunge' && soft > 1;
      if (swing.time !== game.time) Object.assign(swing, { time: game.time, by: hit.damage });
      if (soft > 0.5 || f.stage === 'down') swing.by = 0;
      w.copy(hit.dir).setY(hit.dir.y + 0.5).normalize();
      if (soft <= 0.5) {
        // Only tighter: a little dust out of the lay of it.
        if (part === 'knot') pinch = 1;
        a?.rope.jolt(hit.dir, 2.5);
        return game.fx.burst('lint', hit.at, { dir: w.negate(), count: 3, color: HUE.worn, speed: 1.6, size: 0.7 });
      }
      // The right place: it comes out of it by the thread, and what was struck goes where the blow went.
      game.fx.burst('thread', hit.at, { dir: w, count: Math.round(5 + 6 * soft), color: gold ? HUE.gold : 0x8f9a9c, speed: 2.4 + soft });
      if (a) {
        a.wince = 1;
        a.tired = Math.min(1, a.tired + 0.14);
        a.rope.jolt(w, 7);
      }
      if (part === 'end') end.jolt(w, 8);
      if (gold) pop = Math.max(pop, big ? 1 : 0.55);
      if (!big) return;
      // From above, into the open hand of it: the best blow there is in this fight, and nothing else in it looks, sounds or stops like this.
      squash *= 0.7;
      game.hitstop(0.12);
      game.fx.burst('lint', hit.at, { count: 14, color: HUE.worn, speed: 5 });
      game.sound.play('snap', hit.at, { gain: 0.6, pitch: 0.55 });
      f.shake(0.35, hit.at);
    },
    next(could) {
      // First twice each what is seen coming from across the room: an arm from above, an arm along the floor. With three stitches, four new things in a row
      // are more than anybody can learn. Being taken hold of, and the wild one, come after.
      if (f.phase === 0 && f.moves < 4) {
        const plain = could.filter((id) => id === 'slap' || id === 'sweep');
        if (plain.length) return plain[Math.floor(f.rand() * plain.length)];
      }
      const { x, z } = f.hero.pos,
        off = Math.abs(turnTo(f.yaw, Math.atan2(x - f.at.x, z - f.at.z)));
      // Somebody at its back has hold of what it is dragging.
      if (f.phase === 2 && off > 1.7 && could.includes('whip') && f.id !== 'whip') return 'whip';
      return null;
    },
    roam(dt) {
      const p = f.hero.pos;
      if (f.phase === 0) {
        f.yaw += clamp(turnTo(f.yaw, Math.atan2(p.x - f.at.x, p.z - f.at.z)), -1.7 * dt, 1.7 * dt);
        // It won't leave its place, but it leans out on its cords, further than you'd think.
        v.set(p.x - f.at.x, 0, p.z - f.at.z);
        const far = v.length() - 4.4;
        if (far > 0) f.at.addScaledVector(v.normalize(), Math.min(far, 2.6 * dt));
        else f.at.lerp(w.copy(home.at).setY(f.at.y), damp(0.25, dt));
        f.within(f.at, 12);
        // It begins nothing while somebody is sewing themselves up, and gives whoever is down to their last stitch, and has thread, the time to think of it.
        const { hp, thread, mending } = f.hero;
        return !mending && !(hp === 1 && thread >= (game.tuning.combat?.mendCost ?? 6) && f.t < 2.2);
      } else if (f.phase === 1) {
        // Goes along up there above you.
        v.set(p.x - f.at.x, 0, p.z - f.at.z);
        f.at.addScaledVector(v.normalize(), Math.min(f.apart, 4.4 * dt));
        f.within(f.at, 14);
        f.yaw += clamp(turnTo(f.yaw, Math.atan2(v.x, v.z)), -1.5 * dt, 1.5 * dt);
        return high > HIGH - 1.4;
      } else {
        // Off with it, away from you. It can only look one way at a time.
        const go = f.apart < 7 ? Math.atan2(f.at.x - p.x, f.at.z - p.z) : Math.atan2(p.x - f.at.x, p.z - f.at.z);
        f.yaw += clamp(turnTo(f.yaw, go), -1.3 * dt, 1.3 * dt);
        f.at.addScaledVector(v.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)), dt * (1.6 + 1.5 * Math.max(0, Math.sin(time * 5))));
        f.within(f.at, 13);
      }
    },
    warns(id) {
      from.copy(f.at);
      if (id === 'fish') arm = f.rand() < 0.5 ? 0 : 1;
      // The one they are standing at, so that it goes up out from under their stick. The other would go up where nobody is looking.
      if (id === 'slap') arm = arms[0].rope.P[9].distanceTo(f.hero.pos) < arms[1].rope.P[9].distanceTo(f.hero.pos) ? 0 : 1;
      if (id === 'sweep') arm = 0;
      if (id === 'drop' || id === 'swing') game.sound.play('snap', v.copy(f.at).setY(f.floor + high), { gain: 0.5, pitch: 0.6 });
      if (id === 'swing') {
        // As far to one side of you as the cords let it.
        v.set(f.at.x - f.hero.pos.x, 0, f.at.z - f.hero.pos.z);
        if (v.lengthSq() < 1) v.set(Math.sin(f.yaw), 0, Math.cos(f.yaw));
      }
    },
    sheds: (id) => id === 'clap' && missed,
    lands(id) {
      from.copy(f.at);
      missed = id === 'clap' && f.hero.grounded && f.hero.vel.length() < 0.5 && Math.hypot(f.hero.pos.x - f.aim.x, f.hero.pos.z - f.aim.z) < 1.4;
      const heavy = id === 'drop' || id === 'pound' || id === 'bulge';
      if (id === 'drop') {
        f.at.copy(f.aim);
        f.within(f.at, 12);
      }
      if (heavy || id === 'slap' || id === 'fish') {
        const p = id === 'slap' ? at(v, 5, 0, 0) : id === 'fish' ? v.copy(f.aim) : at(v, id === 'pound' ? 3 : 0, 0, 0);
        dirs(f.way);
        game.fx.burst('dust', p, { count: heavy ? 26 : 10, speed: heavy ? 5 : 3 });
        f.shake(heavy ? 0.55 : 0.25, p);
        if (id === 'drop') squash = 0.5;
      }
      if (id === 'swing') to.copy(f.aim).multiplyScalar(2).sub(f.at);
      if (id === 'haul') game.fx.burst('dust', f.at, { count: 12, speed: 4 });
    },
    turns(phase) {
      if (phase === 2) {
        // The cords go, one after another.
        burst = 0;
        f.shake(0.4);
      }
    },
    hits(id) {
      if (id === 'clap') grip.position.copy(f.aim).y = f.floor + 0.5;
    },
    update(dt) {
      if (missed && f.stage === 'spent') (missed = false), f.down(2.4);
      rig.skin.light(game.light, v.copy(f.at).setY(f.floor + 2), dt);
      time += dt;
      shaken = f.on && f.stage !== 'down' ? Math.max(0, shaken - LOOSE.fades * dt) : 0;
      if (swing.by && game.time !== swing.time) {
        shaken += swing.by;
        swing.by = 0;
        if (f.on && shaken >= LOOSE.need[f.phase]) {
          game.sound.play('snap', v.copy(f.at).setY(f.floor + 2), { gain: 0.5, pitch: 0.7 });
          f.down(LOOSE.lies[f.phase]);
        }
      }
      const { stage, id, k, phase } = f,
        p = ease(clamp(k * 1.4));
      let H1 = phase === 0 ? HANG : phase === 1 ? HIGH : LIE,
        sq = 1,
        fast = 3.5,
        g = 0.05 + 0.05 * Math.sin(time * 2),
        L = 0.05 * Math.sin(time * 0.9),
        D = 0.05 * Math.sin(time * 0.7 + 1),
        o = phase === 2 ? 1 : 0,
        sl = 0;
      if (stage === 'warn' || stage === 'blow') f.yaw += turnTo(f.yaw, id === 'whip' ? f.yaw : f.way) * damp(id === 'haul' ? 7 : 5, dt);
      if (stage === 'asleep' || stage === 'talks') {
        const door = ring.has('snarl-door') ? ring.mark('snarl-door') : null;
        if (door) {
          f.at.copy(door.at);
          f.yaw = door.yaw;
          high = H1 = door.at.y - f.floor + 2.3;
        }
      } else if (stage === 'wakes') {
        // Lets go of the door and comes down on its cords.
        const door = ring.has('snarl-door') ? ring.mark('snarl-door').at : home.at,
          q = ease(k);
        f.at.lerpVectors(door, home.at, q);
        f.yaw += turnTo(f.yaw, Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z)) * damp(3, dt);
        high = H1 = mix(door.y - f.floor + 2.3, HANG, clamp(q * 1.25)) - Math.sin(q * Math.PI) * 1.2;
        if (k > 0.8) L = 0.2 * Math.sin(k * 30);
      }
      if (id === 'slap' && stage === 'warn') [L, H1] = [-0.32 * p, HANG + 0.35 * p];
      if (id === 'slap' && (stage === 'blow' || stage === 'spent')) [L, H1, fast] = [0.34, HANG - 0.35, 14];
      if (id === 'sweep' && stage === 'warn') [D, H1] = [0.3 * p, HANG - 0.25];
      if (id === 'clap' && stage === 'warn') [L, g] = [-0.22 * p, 0.6 * p];
      if (id === 'twist') {
        // Winds itself up on its cords; what is wound up comes undone.
        if (stage === 'warn') [spin, H1] = [-2.6 * p, HANG + 0.55 * p];
        else if (stage === 'blow') [spin, H1] = [-2.6 + (Math.PI * 4 + 2.6) * k, HANG - 0.1];
        else spin = 0;
      }
      if (phase === 1 && stage === 'warn') {
        if (id === 'drop') {
          // Bunches itself up; then the last of the warning is it falling.
          const fall = clamp((f.t - (f.dur - 0.26)) / 0.26);
          H1 = fall > 0 ? mix(HIGH + 0.7, LIE, fall * fall) : HIGH + 0.7 * p;
          fast = fall > 0 ? 60 : 6;
          L = 0.12 * Math.sin(time * 26) * p * (1 - fall);
          v.copy(f.aim);
          f.within(v, 12);
          f.at.lerp(v, damp(5, dt));
        } else if (id === 'swing') {
          // Out to one side of you, and up.
          v.set(from.x - f.aim.x, 0, from.z - f.aim.z);
          if (v.lengthSq() < 1) v.set(Math.sin(f.yaw), 0, Math.cos(f.yaw));
          v.normalize().multiplyScalar(8).add(f.aim);
          f.within(v, 13);
          // And as far again on the other side: that is where it will stop.
          to.copy(f.aim).multiplyScalar(2).sub(v);
          f.at.lerp(v, damp(3.4, dt));
          [H1, D] = [6, 0.35 * p];
        }
      }
      if (id === 'bulge' && stage === 'warn') [H1, sq, fast] = [LIE * 0.62, 0.5 - 0.06 * p, 20];
      if (stage === 'blow') {
        if (id === 'drop') [H1, high, sq] = [LIE * 0.7, LIE * 0.7, 0.5];
        if (id === 'bulge') [H1, sq, fast] = [LIE, 1.12, 16];
        if (id === 'swing') {
          f.at.lerpVectors(from, to, k);
          f.within(f.at, 13);
          high = H1 = mix(6, 1.5, Math.sin(Math.min(1, k * 1.6) * (Math.PI / 2)));
          D = mix(0.35, -0.35, k);
        }
        if (id === 'haul') {
          const q = 1 - (1 - k) ** 2;
          f.at.lerpVectors(from, to, q);
          [H1, fast, L] = [LIE + 0.35 * Math.sin(k * 6.3), 20, 0.35];
        }
      }
      if (id === 'haul' && stage === 'warn') {
        if (f.t < f.dur - (f.move.sure ?? 0.25) || to.lengthSq() === 0) {
          v.set(f.aim.x - f.at.x, 0, f.aim.z - f.at.z).normalize();
          to.copy(f.aim).addScaledVector(v, 2.6);
          f.within(to, 13);
        }
        L = -0.25 * p;
      }
      if (id === 'pound' && stage === 'warn') [L, H1] = [-0.35 * p, LIE + 0.3 * p];
      if (id === 'pound' && stage !== 'warn') L = 0.3;
      if (id === 'whip' && stage === 'warn') [L, o] = [0.3 * p, 1];
      if (low()) {
        // Down in a heap, and it has to let its fist open to breathe.
        [H1, sq, fast, sl] = [LIE * 0.62, 0.62, 12, 1];
        g = clamp(f.t * 4) * (1 - clamp((f.t - f.dur + 0.5) * 2));
        L = 0.1 * Math.sin(time * 5);
      }
      if (stage === 'down') [H1, sq, g, L, fast, sl] = [phase === 1 ? LIE : phase === 2 ? 0.8 : 1.5, phase === 2 ? 0.6 : 0.78, 1, 0.16, 9, phase === 2 ? 0 : 1];
      if (stage === 'turns') {
        if (phase === 1) [H1, fast, g] = [mix(HANG, HIGH, ease(k)), 9, 0];
        else {
          [H1, fast, L] = [mix(HIGH * 0.7, LIE, clamp(k * 3)), 14, 0.2 * Math.sin(time * 18) * (1 - k)];
          o = clamp(k * 2 - 0.6);
        }
      }
      if (stage === 'ends' || stage === 'over') {
        // The turns slip off one by one, and the loose end goes up like a lark.
        const q = stage === 'over' ? 1 : k;
        [H1, sq, g, fast, o, L, D] = [mix(1, 0.6, q), mix(0.8, 0.35, ease(q)), 1.4, 5, 1, 0, 0];
      }
      if (stage !== 'warn' && stage !== 'blow') spin = 0;
      high += (H1 - high) * damp(fast, dt);
      squash += (sq - squash) * damp(id === 'bulge' && stage !== 'spent' ? 22 : 6, dt);
      gape += (g - gape) * damp(8, dt);
      lean += (L - lean) * damp(id === 'slap' && stage === 'blow' ? 24 : 9, dt);
      side += (D - side) * damp(8, dt);
      out += (o - out) * damp(5, dt);
      slack += (sl - slack) * damp(6, dt);
      pop *= Math.exp(-dt * 6);
      pinch *= Math.exp(-dt * 9);
      // In a heap it is a low thing, and one gets up on it with a jump: the open hand is on top.
      knot.height = 1.9 * (low() || (stage === 'down' && phase === 2) ? clamp(squash, 0.5, 1) : 1);
      if (held && phase === 2 && stage !== 'asleep') burst += dt;

      rig.rest(dt);
      const { node } = rig;
      node.position.set(f.at.x, f.floor + high - 1.18 * S, f.at.z);
      node.rotation.set(0, f.yaw + spin, 0);
      const kick = f.flinch * 0.22;
      core.turn(lean + kick * (f.flinchTo.x * Math.sin(f.yaw) + f.flinchTo.z * Math.cos(f.yaw)), 0, side + kick * 0.5);
      // 0 tied .. 1 undone. Once it is over it stays undone.
      const loosed = stage === 'over' ? 1.5 : stage === 'ends' ? (f.t / f.plan.ends) * 1.5 : 0;
      turns.forEach((c, i) => {
        const e = ease(clamp(loosed - i * 0.07)),
          b = 1 + 0.018 * Math.sin(time * 1.7 + i) + loose() * (0.07 + 0.025 * Math.sin(time * 27 + i * 2)) - 0.07 * pinch + f.flinch * 0.05 * (i % 2 ? 1 : -1) + (1 - squash) * 0.3,
          wide = mix(b, 1, e);
        c.o.position.multiplyScalar(squash);
        c.o.scale.set(wide, mix(squash, 1, e), wide);
        // Rope falls and lies; it doesn't go flat.
        if (e) {
          c.o.position.lerp(v.copy(lies[i].at).setY(lies[i].at.y - high / S), e);
          c.o.quaternion.slerp(lies[i].q, e);
        }
      });
      crown.o.position.y *= squash;
      fist.forEach((c, i) => {
        const r = (i * Math.PI * 2) / 3;
        c.move(Math.sin(r) * 0.42 * gape, -0.1 * gape, Math.cos(r) * 0.42 * gape).turn(0.75 * gape);
        c.o.scale.setScalar(1 + 0.03 * Math.sin(time * 3 + i));
      });
      // The end: wound up inside, or trailing out at the back.
      // It wells up when the fist comes open: that is the place to hit.
      const up = clamp(gape * 1.5 - 0.3);
      heart.move(0, mix(mix(0, -0.35, out), 0.36, up), mix(0, -0.75, out * (1 - up)));
      heart.o.scale.setScalar(1 + 0.08 * Math.sin(time * 4) + 0.45 * pop);
      let lump = 1;
      if (loosed) {
        // The dark in the middle was only the shape of what was tied round it: it goes as they do, and nobody is to see a hole.
        const q = 1 - 0.94 * ease(clamp(loosed * 1.1));
        core.o.scale.setScalar(q);
        for (const o of core.o.children) {
          o.position.divideScalar(q);
          o.scale.divideScalar(q);
        }
        // What was tied up in there sinks with the turns and lies among them: the end comes out of the pile, not out of the air over it.
        node.updateMatrixWorld(true);
        const sunk = ease(clamp(loosed));
        v.set(0, 0, 0).applyMatrix4(heart.o.matrixWorld);
        w.set(f.at.x, f.floor + 0.42, f.at.z);
        heart.o.position.copy(heart.o.parent!.worldToLocal(v.lerp(w, sunk)));
        lump = 1 - 0.45 * sunk;
        heart.o.scale.multiplyScalar(lump);
      }
      node.updateMatrixWorld(true);

      dirs(f.yaw);
      R.setFromMatrixPosition(end.P.length ? J('G0').o.matrixWorld : heart.o.matrixWorld);
      end.loose();
      end.drag = 2.4;
      end.pull = 16;
      if (stage === 'ends' || stage === 'over') {
        end.along(R, at(C, Math.sin(time * 3) * 0.5, 0.6, 2.4), at(H, Math.sin(time * 5) * 0.5, Math.cos(time * 4) * 0.5, 4.6), 120);
      } else if (id === 'whip' && (stage === 'warn' || stage === 'blow')) {
        const r = Math.PI + ((stage === 'warn' ? mix(0, 100, p) : mix(100, -100, k)) * Math.PI) / 180;
        w.set(0, 0, 0).addScaledVector(fwd, Math.cos(r)).addScaledVector(left, Math.sin(r));
        H.copy(f.at).addScaledVector(w, 5).setY(f.floor + (stage === 'warn' ? 1.1 * p + 0.3 : 0.5));
        C.copy(f.at).addScaledVector(w, 2.6).setY(f.floor + 0.5);
        end.along(R, C, H, stage === 'warn' ? 130 : 2200);
      } else if (out > 0.5) end.want(2, at(C, -2.1, 0, 0.5), 60);
      end.step(dt, R, f.floor + 0.1);
      end.pose();
      // Put away until it is wanted.
      J('G0').o.scale.setScalar(Math.max(0.02, out / lump));
      for (const [i, a] of arms.entries()) {
        reach(i, dt);
        R.setFromMatrixPosition(a.root.o.matrixWorld);
        a.rope.step(dt, R, f.floor + 0.2);
        a.rope.pose();
      }
      node.updateMatrixWorld(true);

      mid.position.setFromMatrixPosition(core.o.matrixWorld);
      top.position.setFromMatrixPosition(crown.o.matrixWorld);
      top.position.y -= 0.05;
      tail.position.copy(end.P[5]).lerp(end.P[7], 0.5);
      for (const o of [mid, top, tail, grip]) o.updateMatrixWorld();

      ties.forEach((t, i) => {
        const h = hooks[i].copy(t).sub(home.at).setY(0).normalize().multiplyScalar(1);
        h.x += mid.position.x;
        h.z += mid.position.z;
        h.y = mid.position.y + 0.55 * squash;
        const gone = held && phase === 2 ? clamp((burst - 0.18 * i) * 2.2) : 0;
        if (gone > 0 && gone - dt * 2.2 <= 0) {
          game.sound.play('snap', t, { pitch: 0.7 + 0.1 * i });
          game.fx.burst('lint', h, { count: 12 });
        }
        // Snapped: what is left hangs down from the tie and sways.
        w.set(t.x + Math.sin(time * 0.9 + i) * 0.4, t.y - 5, t.z + Math.cos(time * 0.8 + i) * 0.4);
        cords.set(i, t, h.lerp(w, ease(gone)), (0.5 + 2.6 * slack) * (1 - gone));
      });
      // What it will come through: a shadow with an edge, from under it through the one it means and on to where it stops, or whoever runs straight
      // away from it is caught on a floor that told them nothing. All of it is there once it has made up its mind.
      const swings = id === 'swing' && (stage === 'warn' || stage === 'blow');
      if (swings) {
        const blow = stage === 'blow',
          grown = blow ? 1 : ease(clamp(f.t / Math.max(0.1, f.dur - (f.move.sure ?? 0.25))));
        v.set(f.at.x, f.floor, f.at.z);
        w.subVectors(blow ? to : f.aim, blow ? from : f.at).setY(0);
        if (w.lengthSq() < 0.01) w.copy(fwd);
        w.normalize();
        // Straight on as far as its cords let it, and what is left of the way it slides along there.
        C.subVectors(v, home.at).setY(0);
        const b = C.dot(w),
          rim = Math.sqrt(Math.max(0, b * b - C.lengthSq() + 13 * 13)) - b,
          goes = C.subVectors(to, v).setY(0).dot(w),
          straight = clamp(goes, 0, rim);
        bend.copy(v).addScaledVector(w, straight);
        f.within(H.copy(to), 13).y = f.floor;
        const slides = goes > rim ? bend.distanceTo(H) : 0,
          near = Math.min(v.distanceTo(C.copy(f.aim).setY(f.floor)), straight),
          on = mix(near, straight + slides, grown) - straight;
        if (on > 0.01) H.lerpVectors(bend, C.copy(H), clamp(on / slides));
        else H.copy(v).addScaledVector(w, straight + on);
        // Once it is there: only what is under it.
        if (v.distanceTo(H) < 0.4) H.copy(v).addScaledVector(w, 0.4);
        under.set(v, mix(1.2, 1.9, p), blow ? 1 : mix(0.15, 0.9, k), H, on > 0.01 && straight > 0.4 ? bend : undefined);
      } else if (id === 'drop' && (stage === 'warn' || stage === 'blow')) under.set(v.set(f.at.x, f.floor, f.at.z), mix(1.2, 2.15, p), stage === 'blow' ? 1 : mix(0.15, 0.9, k));
      // Near to it one sees neither the arm over its head nor the gate opening on both sides: the floor says it, in the words of what comes later.
      else if (id === 'slap' && (stage === 'warn' || stage === 'blow')) dirs(f.way), under.set(at(v, 1.9, 0, 0), mix(0.5, 0.9, p), stage === 'blow' ? 1 : mix(0.1, 0.8, k), at(w, 5.4, 0, 0));
      else if (id === 'clap' && (stage === 'warn' || stage === 'blow')) under.set(v.copy(f.aim).setY(f.floor), mix(1.7, 1.2, p), stage === 'blow' ? 1 : mix(0.1, 0.8, k));
      else under.hide();
      // What it will land on.
      if (swings) shade.hide();
      else if (phase === 1 && high > 2 && stage !== 'turns') {
        const near = id === 'drop' && stage === 'warn';
        // Things come out of it as it bunches up, all over the place where it will land.
        if (near && f.rand() < dt * 34) {
          const r = f.rand() * 6.28,
            d = Math.sqrt(f.rand()) * 1.7;
          game.fx.burst('lint', v.set(f.at.x + Math.sin(r) * d, f.floor + 2.6 + f.rand(), f.at.z + Math.cos(r) * d), { count: 1, color: 0xc9b27a, speed: 0.4 });
        }
        v.set(f.at.x, f.floor + 0.6, f.at.z);
        if (near) shade.hide();
        else shade.update(v, 1.2, game.solids, 0, 1, 0.4);
      } else shade.hide();
      const ringy = stage === 'blow' && (id === 'bulge' || id === 'pound') ? f.move.danger.find((d) => d.kind === 'ring') : null;
      if (ringy && 'from' in ringy && 'high' in ringy) wave.set(v.copy(f.at).setY(f.floor), mix(ringy.from, ringy.to, k), ringy.high);
      else wave.hide();
    },
    reset() {
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      high = HANG;
      squash = 1;
      gape = lean = side = spin = out = slack = burst = pop = pinch = 0;
      held = 1;
      end.loose(true);
      for (const a of arms) (a.rope.loose(true), (a.wince = a.tired = 0));
    },
    dispose() {
      rig.dispose();
      cords.dispose();
      for (const o of rope) o.geometry.dispose();
      wave.dispose();
      shade.dispose();
      under.dispose();
      for (const o of [mid, top, tail, grip]) o.removeFromParent();
    },
  };
}

const plan: BossPlan = {
  id: 'snarl',
  name: 'The Snarl',
  flag: '#snarl',
  wants: 'It has got hold of a loose end, and it can’t let go.',
  owns: [],
  wakes: 2.8,
  turns: 1.9,
  ends: 3,
  keeps: 16,
  palette: 'thrums',
  phases: [
    {
      says: 'It won’t move, and nobody else is to come near.',
      hp: 200,
      rest: 0.9,
      // Eight or nine good blows on the hands, over as many goes as it takes, and it is down: enough to learn where, and none of them for nothing.
      poise: 42,
      wears: true,
      daze: 2.4,
      moves: {
        slap: { does: 'One arm goes up over its head, creaking, and comes down flat in front. Then it lies there.', tell: 0.85, active: 0.14, recover: 1.7, harm: 1, danger: [{ kind: 'lane', long: 5.9, wide: 1.3, high: 1.2 }], answers: ['beat', 'away'], beat: 0.28, far: 6.2 },
        sweep: { does: 'An arm is drawn back along the floor and goes round at the knees.', tell: 0.85, active: 0.42, recover: 1.1, harm: 1, danger: [{ kind: 'sweep', long: 5.9, from: 118, to: -118, thick: 0.5, low: 0.1, high: 0.85, inner: 1.7 }], answers: ['jump', 'away'], far: 6.2 },
        twist: { does: 'Winds itself up on its cords, and comes undone, both arms out at the height of a hat.', tell: 1, active: 1, recover: 1.4, harm: 1, danger: [{ kind: 'sweep', long: 5.8, from: 0, to: 720, thick: 0.5, low: 0.95, high: 2.2 }], answers: ['duck', 'away'], far: 5.5, weight: 0.8 },
        clap: { does: 'Both arms open like a gate and shut on where you are. If they have you, they squeeze. They only feel what moves.', tell: 0.95, sure: 0.32, active: 0.16, recover: 1.3, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 0.95, high: 2 }], answers: ['away'], holds: { every: 1.3, long: 2.2 }, near: 2.2, far: 5.2 },
      },
    },
    {
      says: 'It goes up where you can’t follow, and comes down on whatever is under it.',
      hp: 130,
      rest: 0.7,
      moves: {
        drop: { does: 'Its shadow comes after you and darkens; then it lets go. The floor jumps. It lies in a heap, open at the top.', tell: 1.15, sure: 0.45, active: 0.12, recover: 0, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.75, high: 2 }], answers: ['away'], weight: 1.4, then: 'bulge' },
        bulge: { does: 'What fell so hard is flat for a moment, and then isn’t: the floor jumps.', tell: 0.45, active: 0.55, recover: 2.9, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 1.6, to: 8, thick: 0.4, high: 0.55 }], answers: ['jump'], only: 'then' },
        swing: { does: 'Hauls itself off to one side and swings through you to the other, and lands badly.', tell: 1.15, sure: 0.5, active: 0.8, recover: 2.2, harm: 1, danger: [{ kind: 'body', r: 1.45, high: 3.2, speed: 17 }], answers: ['away'], far: 14 },
        fish: { does: 'A hand comes down on its own and feels about over your head, then slaps flat.', tell: 0.95, sure: 0.36, active: 0.14, recover: 1.5, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1, high: 2.4 }], answers: ['beat', 'away'], beat: 0.26, far: 7 },
      },
    },
    {
      says: 'It has let go of everything else, and is leaving with it.',
      hp: 320,
      rest: 1,
      poise: 34,
      wears: true,
      daze: 3.4,
      moves: {
        haul: { does: 'Throws both hands past you, takes hold of the floor, and pulls itself along. The end is left lying behind it.', tell: 0.95, sure: 0.35, active: 0.5, recover: 1.5, harm: 1, danger: [{ kind: 'body', r: 1.6, high: 2.4, speed: 17 }], answers: ['away'], near: 2.5, far: 10 },
        whip: { does: 'The end comes up behind it and goes round at the ankles.', tell: 0.75, active: 0.34, recover: 1, harm: 1, danger: [{ kind: 'sweep', long: 5.3, from: 280, to: 80, thick: 0.4, low: 0.1, high: 0.9, inner: 1.3 }], answers: ['jump', 'away'], far: 5.6 },
        pound: { does: 'Both arms up, both arms down, and the floor jumps.', tell: 0.95, active: 0.6, recover: 1.4, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 1.8, to: 7.6, thick: 0.4, high: 0.55 }], answers: ['beat', 'jump'], beat: 0.26, far: 6.5 },
      },
    },
  ],
  make,
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'plank', tint: 0x7b7f63, cell: 6 });
    // Two beams from wall to wall, on posts, and what it is tied to on them.
    for (const z of [-13, 13]) {
      m.box(0, 12.2, z, 46, 0.7, 0.7, { tex: 'plank', tint: 0x54452f, cell: 4 });
      for (const x of [-14, 14]) {
        m.box(x, 0, z, 0.9, 12.2, 0.9, { tex: 'plank', tint: 0x54452f, cell: 4 });
        mark('snarl-tie', x * 0.93, 12, z * 0.93);
      }
    }
    for (const [x, z] of [[15, 0], [-15, 3]]) m.lathe(x, 0, z, [[0, 1.6], [1.8, 1.3]], 9, { tex: 'twist', tint: 0x7d8464 });
    m.box(0, 9, -20.5, 9, 0.6, 3, { tex: 'plank', tint: 0x54452f, cell: 4 });
    mark('snarl', 0, 0, 0, 0);
    mark('stitch', 0, 0, 0);
    mark('snarl-door', 0, 9.6, -20.2, 0);
  },
  /** Rope, lying about, tied to nothing. And one very small Tangle that holds on to people if they like. */
  async after(r) {
    const { m } = r,
      { at } = r.mark('snarl'),
      c = new Clay();
    await c.knead(heapOf(c, S), r.breath && (() => r.breath!()));
    const heap = c.cast(m);
    heap.node.position.copy(at);
    r.add({ ...thing('scenery', heap.node, [], at.clone()), radius: 2, height: 0.5, name: 'snarl-heap', update() {} });
  },
};
export default plan;
