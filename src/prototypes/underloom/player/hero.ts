import * as T from 'three';
import { focusOf } from '../game/registry';
import type { Entity, Game, Player } from '../game/types';
import { Skin } from '../look/materials';
import { chemistry } from '../sim/elements';
import { SIZE } from './me';
import { act, cue, seam, type Scene } from './hero/acting';
import { Body } from './hero/body';
import { Dangle, Ribbon, Skirt, type Surroundings } from './hero/cloth';
import { fuse } from './hero/fuse';
import { Gait } from './hero/gait';
import { body, source } from './hero/model';
import { Worn } from './hero/notions';
import { FUSS, LAND, upgrades, type Grown, type Kind } from './hero/upgrades';
import { Lead } from './hero/lead';
import { CrookHead, unhook } from './hero/crook';
import { Feather } from './hero/feather';
import { clamp, damp, MoveBlend, Pose, smooth, UP, wrap } from './hero/pose';
import { blobShadow, type Blob } from './hero/shadow';
import { temper } from '../people/figure';
import { stitches } from '../world/plan/stitches';
import { still } from '../ui/still';

export interface Hero {
  node: T.Object3D;
  /** Hook of the Crook, for trails, and the left hand, which throws pins and holds the line. */
  tip: T.Object3D;
  hand: T.Object3D;
  /** The bell: its middle, at the brim. */
  hat: T.Object3D;
  skin: Skin;
  /** Pull the hem taut on a fast take-off. */
  spring(strength: number): void;
  /** Call once a step, after everything about the player is settled. */
  update(dt: number, p: Player, game: Game): void;
  dispose(): void;
}
const SAFFRON = new T.Color(0xffca5c);
const LINEN = new T.Color(0xffefd1);
const DOWN = new T.Vector3(0, -1, 0);
/** Where each kind of find is worn: joint, and how far up it. What the thread winds towards, and where it holds. */
const PLACE: Record<Kind, [joint: 'crook' | 'hat' | 'chest' | 'hips', up: number]> = {
  tempers: ['crook', 0.72],
  patches: ['hips', -0.06],
  spools: ['hips', 0.05],
  pockets: ['chest', 0.08],
  pins: ['hat', 0.14],
  bell: ['hat', 0.1],
  toll: ['hat', 0.02],
  stitches: ['chest', 0.2],
};
const a = new T.Vector3(),
  b = new T.Vector3(),
  flow = new T.Vector3(),
  left = new T.Vector3(),
  turn = new T.Quaternion();

/** Ravel, moved entirely from what `Player` says: nothing here decides anything. */
export async function makeHero(): Promise<Hero> {
  const node = new T.Group(),
    skin = new Skin(),
    { root, joints: j } = await body(),
    from = await source();
  node.name = 'Ravel';
  skin.uniforms.uLift.value = 1.5; // a little brighter than the room, so the eye finds her

  /* one mesh, with the cloth bending between its own joints */
  skin.dress(root);
  const material = (root.getObjectByName('hat_m') as T.Mesh).material as T.ShaderMaterial;
  const skirt = new Skirt(j.hips);
  const tails = [
    new Ribbon(root, j.tailA.position.clone(), 0.84, 9, 1),
    new Ribbon(root, j.tailB.position.clone(), 0.64, 8, 1.17),
  ];
  const hook = unhook(j);
  const kit = upgrades(j, material, hook);
  const grown: Grown = { patches: 0, tempers: 0, pockets: 0, spools: 0, pins: 0, stitches: 0, bell: 0, toll: 0 };
  const meshes = fuse(root, { ...kit.shares, skirt_m: skirt.share, tailA_m: tails[0].share, tailB_m: tails[1].share });
  node.add(...meshes);
  for (const t of tails) t.loosen();
  const figure = new Body(node, root, j),
    worn = new Worn(node, j, from, material),
    lead = new Lead(j, skin),
    head = new CrookHead(j, hook, skin),
    plume = new Feather(j, skin);
  const dangles = [
    new Dangle(j.clapper, 0.13, 26, 0.7, 1.2),
    new Dangle(j.hairBack, 0.17, 260, 3, 0.36),
    new Dangle(j.hairL, 0.16, 240, 3, 0.45),
    new Dangle(j.hairR, 0.16, 240, 3, 0.45),
  ];
  temper(node, skin); // or the sun burns her face out

  /* what is remembered between frames */
  const pose = new Pose(),
    gait = new Gait(),
    slip = new MoveBlend(),
    veer = new MoveBlend();
  let was = '',
    game: Game | null = null,
    shadow: Blob | null = null,
    yaw = 0,
    give = 0,
    giving = 0,
    spring = 0,
    spin = 0,
    started = false,
    /** How big the body is drawn, 1 = as built. */
    size = SIZE,
    flame = false;
  const lastPos = new T.Vector3(),
    aboard = new T.Vector3(),
    /** How far the last frame went: on a fast lift that is far every time, and no jolt. */
    lastGo = new T.Vector3(),
    lastVel = new T.Vector3(),
    lastHips = new T.Vector3();
  const stops: (() => void)[] = [];
  const heel = new T.Vector3(), away = new T.Vector3(), rush = new T.Vector3();
  // A few recent positions of the fringe, including the run-up so the first frame has a tail.
  const fringe = tails[0].bones[tails[0].bones.length - 1],
    path = Array.from({ length: 9 }, () => new T.Vector3());
  let sample = 0;

  const s: Scene = {
    p: null as unknown as Player,
    gait,
    time: 0,
    vel: new T.Vector3(),
    push: new T.Vector3(),
    wind: new T.Vector3(),
    give: 0,
    flip: 9,
    kick: 9,
    lit: 9,
    still: 0,
    lead: 0,
    near: (world, out) => out.copy(world).sub(node.position).applyAxisAngle(UP, -yaw).divideScalar(size),
    ground(x, z) {
      a.set(x * size, 0, z * size).applyAxisAngle(UP, yaw).add(node.position).y += 0.4;
      const hit = game!.solids.ray(a, DOWN, 0.75);
      return hit && hit.normal.y > 0.5 ? (hit.point.y - node.position.y) / size : 0;
    },
  };
  const air: Surroundings = {
    dt: 0,
    time: 0,
    wind: new T.Vector3(),
    low: new T.Vector3(),
    high: new T.Vector3(),
    girth: 0.172,
    hat: new T.Vector3(),
    brim: 0.2,
    floor: -1e9,
  };

  /* ---------- where to look ---------- */
  const gaze = {
    yaw: 0,
    pitch: 0,
    of: null as Entity | null,
    check: 0,
    idle: new T.Vector2(),
    next: 1.5,
    blink: 2,
    shut: 0,
  };
  function look(p: Player, g: Game, dt: number) {
    if ((gaze.check -= dt) < 0) {
      gaze.check = 0.25;
      gaze.of = null;
      for (const e of g.things.near(p.pos, 5)) {
        if (e === p || e === p.carrying) continue;
        const usable = e.interact && e.interact.ready?.() !== false;
        if (!usable && !e.tags.has('creature') && !e.tags.has('npc') && !e.tags.has('pickup')) continue;
        s.near(focusOf(e, a), b);
        if (b.z < Math.abs(b.x) * -0.2) continue;
        gaze.of = e;
        break;
      }
    }
    if ((gaze.next -= dt) < 0) {
      // Left alone, Ravel looks round: mostly ahead, now and then well to the side.
      gaze.next = 1.2 + Math.random() * 2.6;
      const far = Math.random() < 0.55 ? 0.9 : 0.2;
      gaze.idle.set((Math.random() * 2 - 1) * far, (Math.random() - 0.6) * 0.35);
    }
    let at: T.Vector3 | null = null;
    if (p.lock) at = focusOf(p.lock, a);
    else if (p.aiming || p.lens || p.attack?.kind === 'throw') at = a.copy(p.aim);
    else if (gaze.of && !gaze.of.gone) at = focusOf(gaze.of, a);
    let y = gaze.idle.x * (1 - gait.moving),
      x = gaze.idle.y * (1 - gait.moving);
    if (at) {
      s.near(at, b);
      b.y -= 1.05 + pose.hipsAt.y;
      const flat = Math.hypot(b.x, b.z);
      y = clamp(Math.atan2(b.x, b.z), -1.15, 1.15);
      if (Math.abs(Math.atan2(b.x, b.z)) > 2.3) y = 0;
      x = clamp(Math.atan2(-b.y, Math.max(flat, 0.3)), -0.7, 0.6);
    } else if (gait.moving > 0.5 && p.wish.lengthSq() > 0.1) {
      y = clamp(wrap(Math.atan2(p.wish.x, p.wish.z) - yaw), -0.7, 0.7);
    }
    const k = damp(p.lock || p.aiming ? 16 : 7, dt);
    gaze.yaw += (y * pose.look - gaze.yaw) * k;
    gaze.pitch += (x * pose.look - gaze.pitch) * k;
    pose.neck.y += gaze.yaw * 0.35;
    pose.neck.x += gaze.pitch * 0.3;
    pose.head.y += gaze.yaw * 0.65;
    pose.head.x += gaze.pitch * 0.7;
    if ((gaze.blink -= dt) < 0) gaze.blink = 1.6 + Math.random() * 3.4;
    if (gaze.blink < 0.11) pose.lids = 1;
  }

  /* ---------- every step ---------- */
  function meet(g: Game) {
    game = g;
    shadow = blobShadow(g.scene);
    stops.push(
      g.bus.on('dash', ({ dir }) => {
        rush.copy(dir);
        spring = 1;
      }),
      g.bus.on('jump', ({ kind, at }) => {
        if (kind === 'wall') {
          s.kick = 0;
          away.copy(g.player.vel).setY(0).normalize();
          heel.copy(at).addScaledVector(away, -0.19);
        } else if (kind === 'air') s.flip = 0;
        s.lead = 1 - s.lead;
      }),
    );
  }
  function update(dt: number, p: Player, g: Game) {
    if (!game) meet(g);
    s.p = p;
    s.time += dt;
    s.flip += dt;
    s.kick += dt;
    s.lit += dt;
    if (!!p.flame !== flame) s.lit = 0;
    flame = !!p.flame;
    s.still = p.move === 'ground' && !p.crouch && !p.attack && gait.speed < 0.3 ? s.still + dt : 0;

    /* where: smooth over snaps to walls, bars and lips, but not over being put somewhere else */
    a.copy(p.pos).y -= p.stepped ?? 0;
    // A fast lift goes further in one step than anybody stumbles: count from where its floor has taken them.
    if (gait.on) lastPos.copy(aboard).applyMatrix4(gait.on.matrix);
    const flew = a.distanceTo(lastPos),
      far = !started || flew > 2.2,
      go = b.copy(a).sub(lastPos),
      jolt = !far && flew > p.vel.length() * dt * 1.6 + 0.12 && go.distanceTo(lastGo) > 0.12;
    lastGo.copy(go);
    lastPos.copy(a);
    if (far) {
      sample = 0;
      s.kick = 9;
      spring = 0;
      slip.snap();
      veer.snap();
      figure.snap();
      gait.lose();
      lastVel.copy(p.vel);
      was = '';
    }
    node.scale.setScalar(size);
    for (const t of tails) t.size = size;
    node.position.copy(slip.step(a, jolt, 0.035, dt));
    const before = yaw;
    spin += wrap(p.yaw - spin);
    yaw = veer.step(b.set(0, spin, 0), Math.abs(spin - lastYaw) > 0.5, 0.045, dt).y;
    lastYaw = spin;
    node.rotation.y = yaw;
    started = true;

    /* how: speed and push as the body feels them */
    a.copy(p.vel).applyAxisAngle(UP, -yaw);
    if (far) s.vel.copy(a);
    else s.vel.lerp(a, damp(20, dt));
    if (dt > 0) {
      a.subVectors(p.vel, lastVel).divideScalar(dt).applyAxisAngle(UP, -yaw).clampLength(0, 60);
      // Turning on the run leans into the bend.
      a.x += clamp(((yaw - before) / dt) * gait.speed * 0.6, -45, 45);
      s.push.lerp(a, damp(9, dt));
    }
    lastVel.copy(p.vel);
    if (p.wind) a.copy(p.wind).applyAxisAngle(UP, -yaw);
    else a.set(0, 0, 0);
    s.wind.lerp(a, damp(6, dt));
    // Off a jump the knees give 13 cm; off a roof, 24 and a hand on the floor.
    if (p.landed > 2) giving += 0.9 + 6.6 * smooth(p.landed, 2, 14) + 7.2 * smooth(p.landed, 16, 26);
    // A critically damped knee: down fast, up slower.
    giving += (-give * 169 - giving * 26) * dt;
    give = Math.max(0, give + giving * dt);
    s.give = give;

    const walking = p.move === 'ground' || (p.move === 'stagger' && p.grounded);
    if (walking && !p.seizedBy) gait.update(dt, p, g.solids, size);
    else gait.lose();
    if (gait.on) aboard.copy(lastPos).applyMatrix4(gait.on.inverse);

    /* the pose */
    const now = cue(s);
    act(s, pose);
    look(p, g, dt);
    figure.apply(pose, now !== was, seam(now, was), dt);
    was = now;
    worn.update(p.notions);
    wind(dt, p, g);
    lead.update(dt, !!p.deep);
    head.update(p.crook);
    plume.update(dt, !!p.lent || p.stitches.has('bias'), s);

    /* what hangs off it */
    node.updateMatrixWorld(true);
    loose(dt, p, g);
    accents(p, g);
    const flat = p.move === 'dead' ? smooth(p.moveTime, 0.2, 0.6) : 0;
    shadow?.update(p.pos, (0.27 + flat * 0.1) * size, g.solids, yaw, 1 + flat * 0.8);
  }
  let lastYaw = 0;
  // A kick leaves its mark at the wall. A dash pulls two ends of thread taut
  // behind the moving coat. Both use the same ink as the scarf's fringe.
  function accents(p: Player, g: Game) {
    if (s.kick < 0.2) {
      const t = s.kick / 0.2, { strokes } = chemistry(g);
      for (let i = -1; i <= 1; i++) {
        const d = (0.45 + i * 0.28) * 1.5;
        a.copy(heel).addScaledVector(away, t * d).y += 0.18 - t * (0.54 - i * 0.4) * 1.5;
        b.copy(a).addScaledVector(away, d * (1 - t)).y -= (0.52 - i * 0.39) * (1 - t) * 1.5;
        strokes.line(a, b, (i ? 0.085 : 0.13) * 1.5, 'streak', 0, i ? LINEN : SAFFRON, 1 - t * t, 0.35);
      }
    }
    if (p.move === 'dash') {
      const { strokes } = chemistry(g), span = Math.min(2, 0.65 + 14 * p.moveTime);
      a.copy(air.high);
      b.copy(a).addScaledVector(rush, -span);
      strokes.line(a, b, 0.13, 'streak', 0, SAFFRON, 0.95, 0.35);
      a.copy(air.low).addScaledVector(rush, -0.25);
      b.copy(a).addScaledVector(rush, -span * 0.73);
      strokes.line(a, b, 0.07, 'streak', 0, LINEN, 0.9, 0.25);
    }
    if (p.move === 'glide' && p.moveTime < 0.29) {
      // The air spills off both sides of the bell as it takes the weight.
      const t = p.moveTime / 0.29, { strokes } = chemistry(g);
      left.set(1, 0, 0).applyQuaternion(g.camera.quaternion);
      for (let side = -1; side <= 1; side += 2) {
        for (let k = 0; k <= 9; k++) {
          const angle = k * (0.41 + side * 0.035) + t;
          b.copy(air.hat).addScaledVector(left, side * (0.29 + 0.36 * Math.sin(angle) + 0.045 * k + t * 0.4));
          b.y += 0.21 * (1 - Math.cos(angle)) + t * 0.46 - 0.1 + k * side * 0.009;
          if (k) strokes.line(a, b, 0.094 - k * 0.008, 'thread', 0, LINEN, 0.9 * (1 - t), 0.28);
          a.copy(b);
        }
      }
    }
  }
  /** What has been found shows. Something new is wound on with a turn on the heel, if they are standing about; the hero is the player's all the while. */
  function wind(dt: number, p: Player, g: Game) {
    const own = g.save?.kit;
    grown.patches = own?.patches ?? 0;
    grown.tempers = own?.tempers ?? 0;
    grown.pockets = own?.pockets ?? 0;
    grown.spools = own?.spools ?? 0;
    grown.pins = Math.max(p.pinsMax ?? 0, own?.pins ?? 0);
    grown.stitches = p.lent ? Object.keys(stitches).length : p.stitches.size;
    grown.bell = +(!!p.lent || p.stitches.has('bell'));
    grown.toll = +(!!p.lent || p.stitches.has('toll'));
    const m = kit.update(dt, grown, p.attack, !p.learning && !g.director?.on && !p.seizedBy && p.move !== 'dead');
    if (!m) return void (turned = 0);
    const idle = p.move === 'ground' && !p.attack && !p.crouch && !p.carrying && gait.speed < 0.6 && !still.matches;
    turned += ((idle ? 1 : 0) - turned) * damp(m.t < 0.05 ? 60 : 14, dt);
    const k = smooth(m.t, 0.08, FUSS - 0.1);
    node.rotation.y = yaw + k * Math.PI * 2 * turned;
    node.position.y += Math.sin(k * Math.PI) * 0.09 * turned;
    const [joint, up] = PLACE[m.kind];
    j[joint].updateWorldMatrix(true, false);
    const at = a.set(0, up, 0).applyMatrix4(j[joint].matrixWorld);
    if (m.landed) {
      g.sound.play('get.sewn', at, { gain: 0.8, pitch: 1.06 });
      g.fx.burst('notion', at, { count: 22, color: 0xffca5c, speed: 3.4 });
      g.fx.burst('ring', at, { size: 0.75, color: 0xffca5c });
      g.hitstop(0.07);
      if (!still.matches) g.shake(0.07);
    } else if (m.t < LAND) {
      // Twice round, closing in on where it goes.
      const { strokes } = chemistry(g),
        n = 14,
        head = m.t / LAND;
      for (let i = 0; i <= n; i++) {
        const q = head - (i / n) * 0.55;
        if (q < 0) break;
        const turn = q * Math.PI * 4 + yaw,
          r = (0.62 - 0.5 * q) * size;
        b.set(at.x + Math.sin(turn) * r, at.y + (1 - q) * (p.pos.y + 0.1 - at.y), at.z + Math.cos(turn) * r);
        if (i) strokes.line(from0, b, 0.055 * (1 - i / (n + 1)), 'thread', 0, SAFFRON, 1 - i / (n + 1), 0.35);
        from0.copy(b);
      }
    }
  }
  /** How much of the turn on the heel there is to see. */
  let turned = 0;
  const from0 = new T.Vector3();
  function loose(dt: number, p: Player, g: Game) {
    air.dt = dt;
    air.girth = 0.172 * size;
    air.brim = 0.2 * size;
    air.time = s.time;
    const gust = 0.5 + 0.5 * Math.sin(s.time * 0.37 + p.pos.x * 0.06 - p.pos.z * 0.05);
    air.wind.set(Math.sin(s.time * 1.1 + p.pos.x) * 0.7 * gust, 0, Math.cos(s.time * 0.8) * 0.5 * gust);
    if (p.wind) air.wind.addScaledVector(p.wind, 0.75);
    if (p.move === 'swim') air.wind.y = 5.5; // floats
    else if (p.deep) air.wind.y = 3.4;
    air.low.setFromMatrixPosition(j.hips.matrixWorld);
    air.high.setFromMatrixPosition(j.neck.matrixWorld);
    air.hat.set(0, 0.1, 0).applyMatrix4(j.hat.matrixWorld);
    air.floor = p.grounded ? p.pos.y : -1e9;
    if (!p.grounded) {
      const hit = g.solids.ray(a.copy(p.pos).setY(p.pos.y + 0.5), DOWN, 1.6);
      if (hit) air.floor = hit.point.y;
    }
    for (const d of dangles) d.update(air);
    for (const cord of kit.cords) cord.update(air);
    j.neck.getWorldQuaternion(turn);
    left.set(1, 0, 0).applyQuaternion(turn);
    for (const [i, t] of tails.entries()) {
      a.set(i ? 0.012 : 0.042, 0.004, -0.158).applyMatrix4(j.neck.matrixWorld);
      b.set(i ? -0.25 : 0.25, -0.1, -1).applyQuaternion(turn);
      b.y = Math.min(b.y, 0.1);
      b.normalize();
      const { scarf } = kit.out;
      t.update(air, a, b, left, i ? 0.3 + scarf * 0.8 : 0.4 + scarf * 1.1, 0.92 + scarf * 0.6);
    }
    if (dt > 0) {
      b.subVectors(air.low, lastHips).divideScalar(-dt).clampLength(0, 30).add(air.wind);
      j.hips.getWorldQuaternion(turn);
      flow.lerp(b.applyQuaternion(turn.invert()), damp(16, dt));
      a.setFromMatrixPosition(fringe.matrixWorld);
      if (!sample) for (const q of path) q.copy(a);
      if (s.time >= sample) {
        path.unshift(path.pop()!.copy(a));
        sample = s.time + 0.016;
      }
      skirt.update(dt, figure.thighs, flow, s.time, air.floor, size, spring, kit.out.coat);
      if (spring > 0) {
        const { strokes } = chemistry(g);
        // Wind the loose end back in, fading and tapering towards its tip.
        for (let i = 0; i < path.length; i++) {
          const k = spring - i / (path.length + 1);
          if (k <= 0) break;
          b.copy(path[i]);
          const curl = 0.095 * (1 - k) * Math.sin(0.9 * i + s.time * 22);
          b.x += Math.cos(yaw) * curl;
          b.z -= Math.sin(yaw) * curl;
          if (a.distanceToSquared(b) > 0.0001) strokes.line(a, b, 0.012 + 0.095 * k, 'thread', 0, SAFFRON, Math.sqrt(k), 0.35);
          a.copy(b);
        }
        spring = Math.max(0, spring - dt * 3);
      }
    }
    lastHips.copy(air.low);
    // The hem and the hair moved after the matrices were made.
    j.hips.updateMatrixWorld(true);
    j.hat.updateMatrixWorld(true);
  }
  return {
    node,
    tip: j.tip,
    hand: figure.palm,
    hat: j.hat,
    skin,
    spring(strength) {
      spring = strength;
    },
    update,
    dispose() {
      for (const stop of stops) stop();
      shadow?.dispose();
      worn.clear();
      kit.dispose();
      lead.dispose();
      head.dispose();
      plume.dispose();
      for (const m of meshes) {
        m.geometry.dispose();
        m.skeleton.dispose();
      }
      skin.dispose();
    },
  };
}
