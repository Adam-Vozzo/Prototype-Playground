import * as T from 'three';
import type { RigMaker, RigState } from '../../game/types';
import url from '../../models/Tatter.glb?url';
import { Blink, Body, Chain, clamp, Gaze, Legs, mix, Pose, pulse, ramp, reach, Spring, type Gait } from './kit';

const STEP: Gait = { stance: 0.24, duty: 0.6, lift: 0.045, swing: [0.12, 0.3] };
const RUN: Gait = { stance: 0.34, duty: 0.4, lift: 0.09, swing: [0.12, 0.28] };
const middle = new T.Vector3(0, 0.3, 0);
/** Where the holes in the button are, from its middle, in metres. */
const HOLE = { x: 0.0328, y: 0.029 };
const tmp = new T.Vector3(),
  pole = new T.Vector3(),
  dir = new T.Vector3(),
  side = new T.Vector3(),
  q = new T.Quaternion(),
  q0 = new T.Quaternion(),
  e = new T.Euler(),
  inv = new T.Matrix4();
/** Going about with the needle out. */
const armed = new Set(['guard', 'warn', 'windup', 'stab', 'sneak', 'charge']);

/**
 * The Tatter: a knotted bundle that looks at you through a coat button. There are four holes and only two eyes, and it moves them.
 * What it thinks of you is in the ends of its knot: up for a friend, flat for a stranger, straight out to the sides for a fight.
 */
const tatter: RigMaker = async (seed) => {
  const body = await Body.make(url, seed, 1.5),
    { rand } = body;
  const j = (n: string) => body.joint(n);
  const torso = j('Body'),
    chest = j('Chest'),
    head = j('Head'),
    button = j('Button'),
    spear = j('Spear'),
    stow = j('Stow'),
    pack = j('Pack'),
    ruff = j('Ruff');
  // One hood and one cape out of the two of each.
  const hood = rand() < 0.5 ? 'A' : 'B',
    cape = rand() < 0.5 ? 'A' : 'B',
    laced = rand() < 0.35,
    packed = rand() < 0.6,
    leftie = rand() < 0.5 ? 1 : -1;
  body.root.traverse((o) => {
    if (/^hood[AB]$/.test(o.name)) o.visible = o.name.endsWith(hood);
    if (/^cape[AB]$/.test(o.name)) o.visible = o.name.endsWith(cape);
  });
  const sides = [1, -1].map((s) => {
    const k = s > 0 ? 'L' : 'R';
    return { s, k, eye: j('Eye' + k), arm: j('Arm' + k), fore: j('Fore' + k), hand: j('Hand' + k), foot: j('Foot' + k), hole: { x: new Spring(s), y: new Spring(1) }, row: 1, flick: 0, goal: new T.Vector3() };
  });
  const knots = sides.map(({ k }) => new Chain(body, [j(`Knot${k}1`), j(`Knot${k}2`)], 0.095, { stiff: [260, 150], damp: 9, gravity: 5 }));
  const hems = ['FL', 'BL', 'BR', 'FR'].map((n) => new Chain(body, [j('Hem' + n)], 0.2, { stiff: 90, damp: 6, gravity: 9 }));
  const legs = new Legs(
    body,
    sides.map(({ s, k, foot }, i) => ({ hip: j('Thigh' + k), knee: j('Shin' + k), foot, flat: true, home: new T.Vector3(s * 0.062, 0, 0), pole: new T.Vector3(s * 0.22, 0.1, 1), group: i, sole: 0.026 })),
    0.42,
  );
  const pose = new Pose(
    {
      y: 0,
      z: 0,
      lean: 0,
      roll: 0,
      twist: 0,
      headX: 0,
      headY: 0,
      headZ: 0,
      knot: 0.15,
      out: 0,
      // Hands, in centimetres from the hips: left, then right.
      lx: 13,
      ly: -3,
      lz: 5,
      rx: -13,
      ry: -3,
      rz: 5,
      arm: 0,
      two: 0,
      aimX: 0,
      aimY: 0,
      shut: 0,
      wide: 0,
      row: 0,
      free: 0,
      footY: 0.03,
      footZ: 0,
      hug: 0,
      held: 0,
      dead: 0,
    },
    {
      y: [15, 0.7],
      lean: [13, 0.7],
      roll: [12, 0.65],
      twist: [15, 0.7],
      headX: [14, 0.65],
      headZ: [12, 0.55],
      knot: [15, 0.5],
      out: [17, 0.5],
      lx: [16, 0.8],
      ly: [16, 0.8],
      lz: [16, 0.8],
      rx: [18, 0.8],
      ry: [18, 0.8],
      rz: [20, 0.75],
      arm: [30, 1],
      aimX: [18, 0.75],
      aimY: [18, 0.75],
      shut: [26, 1],
      free: [24, 1],
      dead: [6, 0.85],
    },
  );
  const blink = new Blink(rand),
    gaze = new Gaze(rand),
    bob = new Spring(),
    rock = new Spring();
  let breath = rand() * 9,
    act = '',
    wasGrounded = true,
    shuffle = rand() * 4,
    drawn = 0;

  const update = (s: RigState) => {
    const dt = Math.min(s.dt, 1 / 20),
      speed = Math.hypot(s.vel.x, s.vel.z),
      t = s.actTime,
      a = s.act;
    const dead = s.dead || a === 'dead',
      loose = a === 'held' || a === 'struggle',
      asleep = a === 'sleep';
    const running = !dead && !loose && s.grounded && speed > 2.1,
      air = !s.grounded && !loose && !dead;
    if (a !== act) {
      if (a === 'alert') pose.kick('y', 0.5), pose.kick('knot', 9);
      if (a === 'stagger') pose.kick('lean', -8), pose.kick('headX', -9);
      if (a === 'stab') pose.kick('rz', 420), pose.kick('lean', 5);
      act = a;
    }
    if (s.grounded && !wasGrounded) {
      legs.plant();
      pose.kick('y', -clamp(-s.vel.y * 0.14, 0.3, 1.3));
      pose.kick('knot', -7);
    }
    wasGrounded = s.grounded;
    breath += dt * (asleep ? 1.3 : 2.4 + s.mood * 6 + speed);

    body.rest(s.dt);
    pose.clear();
    const calm = !running && !air && !dead && !loose;
    if (speed > 0.1 && !running) pose.set({ lean: 0.07, ly: -4, ry: -4, lz: 4, rz: 4 });
    if (running) pose.set({ lean: 0.24, headX: -0.14, knot: -0.35, lx: 14, ly: 4, lz: 7, rx: -14, ry: 4, rz: 7 });
    if (air) {
      const up = clamp(s.vel.y / 5, -1, 1);
      pose.set({ free: 1, footY: mix(0.02, -0.02, up * 0.5 + 0.5), footZ: up > 0 ? -0.05 : 0.06, lean: 0.15 * up, lx: 21, ly: 12, rx: -21, ry: 12, knot: -0.5 * up });
    }
    if (s.carrying && !armed.has(a)) pose.set({ lx: 7, ly: 9, lz: 14, rx: -7, ry: 9, rz: 14, lean: -0.05 + (running ? 0.2 : 0) });
    switch (a) {
      case 'idle':
        // Weight on one foot, then the other. One hand on the garter, being somebody.
        pose.set({ roll: Math.sin(s.time * 0.5 + breath * 0.02) * 0.05, lx: leftie > 0 ? 9.6 : 13, ly: leftie > 0 ? 5 : -3, lz: leftie > 0 ? 5.5 : 5, rx: leftie < 0 ? -9.6 : -13, ry: leftie < 0 ? 5 : -3, rz: leftie < 0 ? 5.5 : 5 });
        break;
      case 'skip': // walking with somebody it likes
        pose.set({ knot: 0.95, headZ: Math.sin(s.time * 6) * 0.07, lz: 5 + Math.sin(s.time * 8) * 6, rz: 5 - Math.sin(s.time * 8) * 6 });
        break;
      case 'alert':
        pose.set({ y: 0.018, lean: -0.06, headX: -0.06, knot: 0.7, wide: 0.12, lx: 11, ly: 2, rx: -11, ry: 2 });
        break;
      case 'work': {
        // On its knees between the rows: scrape, scrape, pat.
        const w = t * 5.2,
          pat = t % 3.2 > 2.3;
        pose.set({ y: -0.085, z: -0.01, lean: 0.62, headX: -0.12, knot: -0.25 + 0.12 * Math.sin(w), row: -1, lx: 6 + Math.sin(w) * 2.4, ly: -9 + (pat ? Math.abs(Math.sin(w * 1.6)) * 3 : 0), lz: 19 + (pat ? 0 : Math.cos(w) * 3.4), rx: -5 + Math.sin(w + 2) * 2.4, ry: -9 + (pat ? Math.abs(Math.cos(w * 1.6)) * 3 : 0), rz: 19 + (pat ? 0 : Math.cos(w + 2) * 3.4) });
        break;
      }
      case 'pick':
      case 'lay': {
        // Down with both hands, and up again.
        const k = pulse(s.actPhase, 0, 0.42, 0.58, 1);
        pose.set({ y: -0.1 * k, lean: 0.75 * k, headX: -0.2 * k, row: -1, lx: 7, ly: mix(9, -11, k), lz: 16, rx: -7, ry: mix(9, -11, k), rz: 16 });
        break;
      }
      case 'offer':
        // Sat back on its heels behind the goods, palms up.
        pose.set({ y: -0.105, lean: 0.12, headX: 0.1 + Math.sin(t * 1.4) * 0.04, knot: 0.45, lx: 11, ly: 1 + Math.sin(t * 1.4) * 0.8, lz: 15, rx: -11, ry: 1 + Math.sin(t * 1.4) * 0.8, rz: 15, row: (t % 5) > 3.4 ? -1 : 1 });
        break;
      case 'point': {
        // At what it wants. Twice, because you are slow.
        const k = ramp(t, 0, 0.25) * (1 - 0.35 * pulse(t % 1.6, 0.7, 0.85, 0.9, 1.05));
        const d = s.look ? body.node.worldToLocal(tmp.copy(s.look)).multiplyScalar(100) : tmp.set(-20, 40, 60);
        d.y -= 44;
        d.setLength(30 * k);
        pose.set({ y: -0.03, lean: 0.1, headZ: -0.14, knot: 0.4, twist: clamp(Math.atan2(d.x, d.z) * 0.35, -0.4, 0.4), rx: -7 + d.x, ry: 17 + d.y, rz: d.z, lx: 8, ly: 2, lz: 9 });
        break;
      }
      case 'nod': {
        const k = Math.sin(t * 11) * (1 - ramp(s.actPhase, 0.6, 1));
        pose.set({ headX: 0.16 + 0.24 * k, knot: 0.95, y: 0.008 * k });
        break;
      }
      case 'refuse': {
        const k = Math.sin(t * 13) * (1 - ramp(s.actPhase, 0.7, 1));
        pose.set({ headY: 0.42 * k, headX: 0.05, knot: -0.4, out: 0.2, lx: 1 + 5 * k, ly: 14, lz: 13, rx: -1 + 5 * k, ry: 11, rz: 14 });
        break;
      }
      case 'bow': {
        const k = pulse(s.actPhase, 0, 0.35, 0.55, 1);
        pose.set({ lean: 0.72 * k, headX: 0.25 * k, y: -0.02 * k, knot: 0.6, lx: 8, ly: 6, lz: 12, rx: -13 - 8 * k, ry: 2 + 9 * k, rz: 5 - 10 * k });
        break;
      }
      case 'tell': {
        // Leaning in, hands doing the voices. The other one's height; how fast it ran; what it hit.
        const w = t * 4.1;
        pose.set({ lean: 0.16, headZ: 0.12 * Math.sin(w * 0.5), headX: 0.08, knot: 0.35 + 0.4 * Math.sin(w * 0.7), wide: 0.1, lx: 9 + 6 * Math.sin(w), ly: 14 + 6 * Math.sin(w * 1.3), lz: 13, rx: -9 - 6 * Math.sin(w * 0.8 + 1), ry: 14 + 6 * Math.cos(w * 1.1), rz: 13 });
        break;
      }
      case 'listen':
        pose.set({ lean: 0.12, headZ: 0.22, knot: 0.6 + 0.15 * Math.sin(t * 3), lx: 6, ly: 3, lz: 10, rx: -6, ry: 3, rz: 10 });
        break;
      case 'wave':
        pose.set({ knot: 1, y: 0.012, rx: -14 + Math.sin(t * 14) * 5, ry: 38, rz: 6, headZ: 0.1 });
        break;
      case 'warm':
        pose.set({ y: -0.13, lean: 0.22, knot: 0, hug: 0.7, lx: 5, ly: 5 + Math.sin(t * 0.9), lz: 15, rx: -5, ry: 5 - Math.sin(t * 0.9), rz: 15 });
        break;
      case 'sneak': // walking, but not pleased
        pose.set({ arm: 1, y: -0.028, lean: 0.16, headX: -0.1, knot: -0.75, two: 1, rx: -7, ry: 7, rz: 7, aimX: 0.16, aimY: 0.12, wide: -0.12 });
        break;
      case 'guard':
        // Needle up and across. It hasn't decided.
        pose.set({ arm: 1, y: -0.014, lean: -0.02, headX: 0.12, knot: -0.6 + Math.sin(t * 9) * 0.03, two: 1, rx: -8, ry: 6, rz: 9, aimX: -0.9, aimY: 0.7, wide: -0.15 });
        break;
      case 'warn': {
        // Butt of the needle on the floor, three times, and the knot straight out: bigger than it is.
        const k = Math.abs(Math.sin(t * 7.5));
        pose.set({ arm: 1, y: 0.02, lean: -0.1, headX: 0.14, knot: 0.1, out: 1, rx: -15, ry: 4 + 7 * k, rz: 9, aimX: -1.45, aimY: 0, lx: 19, ly: 13, lz: 6, wide: 0.12 });
        break;
      }
      case 'charge':
        pose.set({ arm: 1, lean: 0.34, headX: -0.2, knot: -0.95, two: 1, rx: -8, ry: 6, rz: 6, aimX: 0.02, wide: -0.1 });
        break;
      case 'windup': {
        // Up on its toes, needle over its head like a clothes prop, knot straight out: half as tall again as it was.
        const k = ramp(s.actPhase, 0, 0.45);
        pose.set({ arm: 1, y: 0.034 * k, z: -0.03 * k, lean: -0.3 * k, twist: -0.5 * k, headY: 0.4 * k, headX: 0.2 * k, knot: 0.2, out: 1.15 * k, rx: -13, ry: 27 + 20 * k, rz: -7, aimX: 0.34, lx: 12, ly: 22, lz: 18, wide: 0.15 });
        break;
      }
      case 'stab':
        pose.set({ arm: 1, y: -0.05, z: 0.05, lean: 0.55, twist: 0.4, headX: -0.32, knot: -0.8, rx: -5, ry: 13, rz: 33, aimX: 0.1, lx: 15, ly: 4, lz: -8 });
        break;
      case 'stagger':
        pose.set({ lean: -0.4 * (1 - ramp(s.actPhase, 0.3, 1)), y: -0.03, headZ: Math.sin(t * 9) * 0.25, shut: 1 - ramp(s.actPhase, 0.5, 0.8), knot: -0.6, lx: 21, ly: 10, rx: -21, ry: 10 });
        break;
      case 'cower':
        pose.set({ y: -0.12, lean: 0.4, headX: 0.2, knot: -1, shut: Math.sin(t * 5) > 0.2 ? 0.7 : 0.2, hug: 1, lx: 7, ly: 26, lz: 15, rx: -7, ry: 26, rz: 15 });
        break;
      case 'flee':
        pose.set({ knot: -1, wide: 0.2, lx: 13, ly: 19, lz: 8, rx: -13, ry: 19, rz: 8 });
        break;
      case 'sleep':
        pose.set({ y: -0.15, lean: 0.34, headX: 0.42, headZ: 0.16 + Math.sin(breath * 0.2) * 0.03, knot: -0.5, shut: 1, hug: 1, lx: 6, ly: 2, lz: 13, rx: -6, ry: 2, rz: 13 });
        break;
      case 'dance': {
        const w = t * 6.4;
        pose.set({ y: Math.abs(Math.sin(w)) * 0.03, roll: Math.sin(w) * 0.14, twist: Math.sin(w * 0.5) * 0.5, headZ: -Math.sin(w) * 0.16, knot: 0.9, lx: 18, ly: 22 + 6 * Math.sin(w), lz: 5, rx: -18, ry: 22 - 6 * Math.sin(w), rz: 5 });
        break;
      }
      case 'held':
        pose.set({ held: 1, free: 1, footY: -0.05, footZ: 0.03, knot: -0.3, wide: 0.14, lx: 8, ly: 2, lz: 8, rx: -8, ry: 2, rz: 8 });
        break;
      case 'struggle':
        pose.set({ held: 1, free: 1, footY: -0.03 + Math.sin(t * 19) * 0.03, footZ: Math.cos(t * 16) * 0.06, knot: Math.sin(t * 12) * 0.6, wide: 0.2, roll: Math.sin(t * 14) * 0.2, lx: 18, ly: 14 + Math.sin(t * 17) * 8, rx: -18, ry: 14 + Math.cos(t * 19) * 8 });
        break;
      case 'dead':
        pose.set({ dead: 1, free: 1, shut: 1, knot: -1, lx: 20, ly: -10, lz: 8, rx: -20, ry: -10, rz: 2 });
        break;
    }
    pose.step(dt);
    const g = (k: Parameters<typeof pose.get>[0]) => pose.get(k);
    const gone = clamp(g('dead')),
      held = g('held');

    body.root.position.y = -0.4 * held * body.scale;
    legs.walk(s, running ? RUN : STEP, middle);
    const [lf, rf] = legs.legs;
    const sway = calm && speed > 0.08 ? (lf.swinging ? -1 : 0) + (rf.swinging ? 1 : 0) : 0;
    const flight = running ? Math.max(0, legs.aloft()) : 0;
    const rise = bob.to(running ? 0.035 * Math.sin(flight * Math.PI) - 0.02 : sway ? 0.008 : 0, dt, 30, 0.8);
    const tilt = rock.to(sway * 0.06, dt, 14, 0.7);
    gaze.step(body.node, tmp.set(0, 0.6, 0), dead || asleep || loose || a === 'work' ? null : s.look, dt, 1.05, 0.55, calm && !asleep ? 0.9 : 0);

    const breathe = Math.sin(breath) * (asleep ? 0.005 : 0.0025);
    const ground = legs.ground.y * (1 - g('free')) * (1 - gone);
    torso.move(tilt * 0.12, g('y') + rise + ground - 0.17 * gone, g('z') - 0.02 * Math.max(0, -g('y')) * 3);
    torso.turn(g('lean') * 0.55 + 1.1 * gone, g('twist') * 0.4 + gaze.yaw.x * 0.18 * (1 - gone), tilt + g('roll'));
    chest.turn(g('lean') * 0.45 + breathe * 2 + 0.25 * gone, g('twist') * 0.6 + gaze.yaw.x * 0.22 * (1 - gone), -tilt * 0.6);
    chest.move(0, breathe, 0);
    const live = 1 - gone;
    head.turn(g('headX') + gaze.pitch.x * 0.8 * live - g('lean') * 0.62 * live + 0.5 * gone, g('headY') + gaze.yaw.x * 0.6 * live, g('headZ') - tilt * 0.5 + 0.3 * gone);

    /* ---- the button, and who is behind it ---- */
    // Eyes sit in the top two holes, or the bottom two to look down, or one of each when it can't make you out.
    shuffle -= dt;
    if (shuffle < 0) {
      shuffle = 1.2 + rand() * 4;
      const odd = rand();
      sides[0].row = odd < 0.2 ? -1 : 1;
      sides[1].row = odd > 0.82 ? -1 : 1;
    }
    const shut = clamp(Math.max(blink.step(dt, s.mood), g('shut'))),
      wide = 1 + g('wide');
    for (const o of sides) {
      const row = g('row') < -0.5 || gaze.pitch.x > 0.34 ? -1 : g('row') > 0.5 ? 1 : calm && s.mood < 0.5 ? o.row : 1;
      const x = o.hole.x.to(o.s, dt, 16, 0.8) * HOLE.x + clamp(gaze.yaw.x, -0.7, 0.7) * 0.006,
        y = o.hole.y.to(row, dt, 17, 0.8) * HOLE.y - gaze.pitch.x * 0.005;
      o.eye.o.position.set(x, y, o.eye.at.z);
      o.eye.o.scale.set(wide, Math.max(0.04, wide * (1 - shut)), gone > 0.5 ? 0.01 : 1);
    }
    if (gone > 0.02) {
      // Nobody left to wear it: the button comes off and lies on its back.
      torso.o.updateMatrix();
      chest.o.updateMatrix();
      head.o.updateMatrix();
      const off = ramp(gone, 0.3, 0.95);
      inv.copy(torso.o.matrix).multiply(chest.o.matrix).multiply(head.o.matrix);
      q0.setFromRotationMatrix(inv).invert();
      tmp.set(0.13, 0.014 + 0.14 * Math.sin(off * Math.PI), 0.4).applyMatrix4(inv.invert());
      button.o.position.lerp(tmp, off);
      button.o.quaternion.slerp(q0.multiply(q.setFromEuler(e.set(-1.5, 0.5 + off * 2, 0, 'YXZ'))), off);
    }

    /* ---- odds and ends ---- */
    ruff.o.scale.setScalar(laced ? 1 : 0.001);
    pack.o.scale.setScalar(packed ? 1 : 0.001);
    const has = g('arm');
    // The hand goes back over the shoulder first, then the needle is in it.
    drawn = clamp(drawn + (has > 0.5 ? dt : -dt) / 0.16);
    const out = drawn >= 0.5 && !dead;
    spear.o.scale.setScalar(out ? 1 : 0.001);
    stow.o.scale.setScalar(out ? 0.001 : 1);

    for (const [i, o] of sides.entries()) {
      const leg = legs.legs[i];
      leg.free = clamp(g('free'));
      leg.local.set(o.s * 0.055, g('footY') * (i ? 1 : 0.7), g('footZ') * (i ? 1 : -1));
      if (gone > 0.001) leg.local.lerp(tmp.set(o.s * 0.13, 0.03, 0.1 - i * 0.2), gone);
    }
    legs.place();
    const reachOver = 1 - Math.abs(drawn - 0.5) * 2;
    for (const o of sides) {
      const right = o.s < 0;
      const swing = speed > 0.1 && calm && !s.carrying && has < 0.3 ? (o.s > 0 ? rf : lf) : null;
      tmp.set(right ? g('rx') : g('lx'), right ? g('ry') : g('ly'), (right ? g('rz') : g('lz')) + (swing ? (swing.swinging ? mix(-4, 7, swing.u) : mix(7, -4, clamp(swing.down * 3))) : 0));
      if (running && has < 0.3 && !s.carrying) tmp.z += Math.sin(s.time * 17 + (right ? Math.PI : 0)) * 9;
      if (g('hug') > 0.02) tmp.lerp(dir.set(o.s * 5, 8, 11), g('hug') * 0.5);
      if (right && reachOver > 0.02 && !dead) tmp.lerp(dir.set(-7, 33, -9), reachOver);
      torso.o.localToWorld(tmp.multiplyScalar(0.01));
      o.goal.copy(tmp);
    }
    // Which way the needle points, in the world.
    dir.set(0, 0, 1).applyEuler(e.set(g('aimX'), g('aimY'), 0, 'YXZ')).transformDirection(body.node.matrixWorld);
    const [l, r] = sides;
    // Its left hand holds it further along.
    if (out && g('two') > 0.02) l.goal.lerp(side.copy(r.goal).addScaledVector(dir, 0.15 * body.scale), clamp(g('two')));
    for (const o of sides) {
      pole.set(o.s * 0.9, -0.55, -0.5).transformDirection(torso.o.matrixWorld);
      reach(o.arm.o, o.fore.o, 0.15 * body.scale, 0.15 * body.scale, o.goal, pole);
    }
    if (out) {
      r.hand.o.updateWorldMatrix(true, false);
      r.hand.world(q0).invert();
      side.crossVectors(tmp.set(0, 1, 0), dir).normalize();
      if (side.lengthSq() < 0.5) side.set(1, 0, 0);
      q.setFromRotationMatrix(inv.makeBasis(side, tmp.crossVectors(dir, side), dir));
      spear.o.quaternion.copy(q0.multiply(q));
    }
    body.tell(a === 'windup' && out ? ramp(s.actPhase, 0.1, 0.4) : a === 'stab' && t < 0.12 ? 1 : 0, dt);

    /* ---- cloth ---- */
    for (const o of sides) {
      if (rand() < dt * 0.16) o.flick = 1;
      o.flick *= Math.exp(-dt * 8);
      const k = clamp(g('knot') + o.flick * 0.5 * Math.sin(o.flick * 12), -1.2, 1.1),
        root = j(`Knot${o.k}1`);
      // Up is a turn towards the middle, down is back and out over the shoulder.
      root.swing(k < 0 ? k * 1.15 : 0, 0, o.s * (k > 0 ? k * 0.42 : k * 0.5) - o.s * g('out') * 0.75);
    }
    head.o.updateWorldMatrix(true, true);
    knots.forEach((c) => c.step(dt));
    const hug = g('hug');
    for (const [i, n] of ['FL', 'BL', 'BR', 'FR'].entries()) j('Hem' + n).swing(-g('lean') * 0.5 - (i === 0 || i === 3 ? hug * 0.3 : -hug * 0.2), 0, (i < 2 ? -1 : 1) * hug * 0.25);
    chest.o.updateWorldMatrix(false, true);
    hems.forEach((c) => c.step(dt));
  };

  return {
    node: body.node,
    skin: body.skin,
    mouth: body.point('Mouth', 0, 0, 0, 'mouth'),
    eye: body.point('Look', 0, 0, 0, 'eye'),
    size: { radius: 0.2 * body.scale, height: 0.9 * body.scale, length: 0.42 * body.scale },
    update,
    flash: (v) => body.struck(v, 0.16),
    dispose: () => body.dispose(),
    world: (solids) => void (legs.solids = solids),
    feet: sides.map(({ k }) => body.point('Foot' + k, 0, -2.6, 0)),
    get onStep() {
      return legs.onStep;
    },
    set onStep(f) {
      legs.onStep = f;
    },
  };
};
export default tatter;
