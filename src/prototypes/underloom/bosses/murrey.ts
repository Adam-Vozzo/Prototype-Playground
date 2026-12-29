/**
 * Master Murrey, dyer, who has gone black from being dyed so often. He would like to explain, and he is stirring while he does it.
 *
 * Arena: 15 m of flat floor round the mark 'murrey' (or 'dyer'), clear, with a drain in it if you like: he floods it to the ankle.
 *   'murrey'      the middle of it
 *   'pot' x3      where the three pots of colour stand, 7.5 to 10 m from the middle: red, blue, yellow. Without marks he sets them out himself
 * He is up to the waist in his last vat, and punts it about. A pot of the wrong colour, knocked into it, curdles the lot.
 */
import * as T from 'three';
import type { Coat } from '../areas/mason';
import { thing } from '../game/registry';
import type { Entity, Hit, V3 } from '../game/types';
import { glow } from '../look/glow';
import { waterSheet } from '../look/water';
import { away, likeness, limb, piece, point, put, Wave } from './bits';
import { ARM, EYE, him, WRIST } from './murrey-body';
import { clamp, damp, middle, turnTo, type Body, type BossPlan, type Fight, type Ring } from './fight';

const COLOURS = [0xc2263a, 0x2f62c4, 0xe9b42c] as const,
  NAMES = ['red', 'blue', 'yellow'] as const;
const stave = { tex: 'stave', tint: 0x9a6a4c, cell: 99, solid: false } as const satisfies Coat,
  hoop = { tex: 'stainedcopper', tint: 0xc98a5a, cell: 99, solid: false } as const satisfies Coat,
  pole = { tex: 'plank', tint: 0xb98a5c, cell: 99, solid: false } as const satisfies Coat,
  wet = { tex: 'plain', tint: 0xffffff, cell: 99, solid: false } as const satisfies Coat;
const REACH = 6.4;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k),
  tint = new T.Color();

async function dyer(ring: Ring) {
  const { m } = ring,
    round = (r: number, y = 0, n = 18) => m.poly(Array.from({ length: n }, (_, i) => [Math.cos((-i * Math.PI * 2) / n) * r, y, Math.sin((-i * Math.PI * 2) / n) * r] as [number, number, number]), wet),
    vat = piece(m, () => {
      m.lathe(0, 0.32, 0, [[0, 1.45], [1.05, 1.78], [1.05, 1.62], [0.1, 1.3]], 18, stave, true);
      for (const [y, r] of [[0.42, 1.52], [1.12, 1.76]]) m.lathe(0, y, 0, [[0, r - 0.04], [0, r + 0.05], [0.14, r + 0.08], [0.14, r]], 18, hoop, false);
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.bar([x * 0.95 - 0.1, 0.24, z * 0.95], [x * 0.95 + 0.1, 0.24, z * 0.95], 0.24, hoop, 10);
    }),
    dye = piece(m, () => round(1.6)),
    paddle = piece(m, () => m.bar([0, 0, -1.4], [0, 0, 0], 0.075, pole, 7)),
    /** From his upper hand down: what is under when he stirs, or it would come out through the bottom of the vat. */
    blade = piece(m, () => {
      m.bar([0, 0, 0], [0, 0, 4.3], 0.075, pole, 7);
      m.box(0, -0.06, 5.1, 0.95, 0.12, 1.8, pole);
    }),
    soaked = piece(m, () => m.box(0, -0.08, 5.35, 1, 0.16, 1.36, wet));
  await ring.breath?.();
  const { body, shirt, head, lids, eyes, arms, steeping } = await him(m, ring.breath && (() => ring.breath!())),
    who = [body, shirt, head, lids, ...eyes, ...arms.flatMap((a) => [a.one, a.two, a.hand])],
    all = [vat, dye, paddle, blade, soaked, ...who];
  const shoulder = new T.Vector3(),
    grip = new T.Vector3(),
    along = new T.Vector3(),
    end = new T.Vector3(),
    back = new T.Vector3(),
    side = new T.Vector3(),
    turned = new T.Matrix4(),
    twist = new T.Quaternion(),
    tilt = new T.Euler(0, 0, 0, 'YXZ'),
    gaze = { yaw: 0, pitch: 0, shut: 0.3, clock: 0 },
    low = new T.Vector3(0, -1, 0),
    now = new T.Color(COLOURS[0]),
    up = new T.Vector3(),
    other = new T.Color(),
    linen = shirt.skin.materials[0].uniforms,
    /** What goes white with him when he is hit. Not the shirt and the eyes: they are white already, and would be lost in it. */
    struck = [head, lids, ...arms.flatMap((a) => [a.one, a.two, a.hand])];
  /** How much of it has run off, him and the vat. */
  let dry = 0,
    sunk = 0,
    gone = 0,
    shows = 0;
  return {
    vat,
    /** What he is known by: all of him that isn't vat. */
    him: who,
    /** The middle of his face, under the hat and over the beard. */
    face: (o: V3) => o.set(0, 0.3, 0.2).applyMatrix4(head.node.matrixWorld),
    liquid: dye.skin.uniforms.uTint.value,
    body,
    all,
    colour(i: number, k = 1, before = i) {
      now.setHex(COLOURS[before]).lerp(tint.setHex(COLOURS[i]), k);
    },
    /** Seconds since the drain was opened: it goes out of the room first (world/regions/dye/drain.ts), then off him, and out of the vat. `Infinity`: long ago. */
    drain(t: number) {
      dry = clamp((t - 4) / 6.5);
      sunk = ease(clamp((t - 5.5) / 5));
      // As long as there is a red lamp under him, whatever is white on him is a second one.
      gone = ease(clamp((t - 10.6) / 2.4));
      for (const p of who) p.skin.uniforms.uLift.value = 1.12 - 0.62 * dry * (1 - gone);
    },
    /** Where he looks, how far his eyes have closed (0 to 1), and his shirt: 0 in peace, 1 in the fight, 2 when it is time to strike there. */
    look(dt: number, at: V3 | null, shut: number, white: 0 | 1 | 2) {
      gaze.clock += dt;
      let [yaw, pitch] = [0, 0.35];
      if (at) {
        head.node.worldToLocal(side.copy(at)).sub(back.set(0, EYE.y, EYE.z));
        yaw = clamp(Math.atan2(side.x, Math.max(0.1, side.z)), -0.5, 0.5);
        pitch = clamp(-Math.atan2(side.y, Math.hypot(side.x, side.z)), -0.35, 0.45);
      }
      const e = damp(9, dt),
        // He blinks as the tired do: seldom, slowly, and now and then twice.
        c = gaze.clock % 5.3,
        blink = Math.max(1 - Math.abs(c - 0.16) / 0.16, gaze.clock % 15.9 > 10.6 ? 1 - Math.abs(c - 0.62) / 0.14 : 0, 0);
      gaze.yaw += (yaw - gaze.yaw) * e;
      gaze.pitch += (pitch - gaze.pitch) * e;
      gaze.shut += (shut - gaze.shut) * damp(6, dt);
      eyes.forEach((q, i) => {
        q.node.position.set(i ? -EYE.x : EYE.x, EYE.y, EYE.z).applyMatrix4(head.node.matrixWorld);
        q.node.quaternion.copy(head.node.quaternion).multiply(twist.setFromEuler(tilt.set(gaze.pitch, gaze.yaw, 0)));
      });
      lids.node.position.set(0, EYE.y, EYE.z).applyMatrix4(head.node.matrixWorld);
      lids.node.quaternion.copy(head.node.quaternion).multiply(twist.setFromEuler(tilt.set(mix(gaze.shut, 1, blink) * 0.75, 0, 0)));
      for (const p of struck) {
        p.skin.uniforms.uFlash.value = body.skin.uniforms.uFlash.value;
        p.skin.uniforms.uFlashAt.value.copy(body.skin.uniforms.uFlashAt.value);
      }
      // Into it and out of it slowly enough that it never is a flash.
      shows += (white - shows) * damp(7, dt);
      const open = Math.max(0, shows - 1);
      linen.uGlow.value = mix(0.25, 1, open);
      shirt.skin.uniforms.uTint.value.setScalar(mix(1, 2.1, open));
      shirt.skin.uniforms.uLift.value = mix(mix(0.62, 1.12, Math.min(1, shows)), 1.12, gone);
    },
    /** Him, at `at`, with the paddle from `hold` to `tip` (its far end), leaning `bend` forward. */
    stand(at: V3, yaw: number, rock: number, bend: number, hold: V3, tip: V3, nod: number) {
      const level = mix(1.22, 0.5, sunk);
      put(vat.node, at, yaw, 0, 0, 0, rock * 0.5, 0, rock);
      put(dye.node, at, yaw, 0, level, 0, -rock * 0.25, 0, -rock * 0.5);
      dye.node.scale.setScalar(mix(1, 0.83, sunk));
      put(body.node, at, yaw, 0, 0.9, 0, bend, 0, rock * 0.4);
      body.node.updateMatrixWorld(true);
      shirt.node.position.copy(body.node.position);
      shirt.node.quaternion.copy(body.node.quaternion);
      head.node.position.set(0, 1.86, 0.06).applyMatrix4(body.node.matrixWorld);
      head.node.rotation.set(bend * 0.4 + nod, yaw, 0, 'YXZ');
      head.node.updateMatrixWorld(true);
      // Either it stands in the vat, or it goes out over the rim: never through the staves.
      const out = Math.hypot(tip.x - at.x, tip.z - at.z),
        near = Math.hypot(hold.x - at.x, hold.z - at.z),
        rim = hold.y - ((hold.y - at.y - 1.56) * Math.max(0, out - near)) / Math.max(0.3, 1.85 - near);
      end.copy(tip).setY(Math.max(tip.y, mix(tip.y, rim, ease(clamp((out - 1.12) / 0.25)))));
      point(paddle.node, hold, end);
      along.copy(end).sub(hold).normalize();
      const inside = (1 - ease(clamp((out - 1.32) / 0.5))) * (1 - ease(clamp((tip.y - at.y - 1.3) / 1))),
        deep = clamp((hold.y - at.y - 0.64) / Math.max(0.2, -along.y), 1, 6);
      for (const p of [blade, soaked]) {
        p.node.position.copy(paddle.node.position);
        p.node.quaternion.copy(paddle.node.quaternion);
        p.node.scale.z = mix(1, deep / 6, inside);
      }
      arms.forEach((a, i) => {
        shoulder.set(i ? -0.58 : 0.58, 1.42, 0.02).applyMatrix4(body.node.matrixWorld);
        grip.copy(hold).addScaledVector(along, i ? 0.7 : -0.5);
        // The wrist is on the side he comes from, whichever way the pole lies.
        back.copy(shoulder).sub(grip).addScaledVector(along, -back.dot(along));
        if (back.lengthSq() < 0.01) back.set(-Math.sin(yaw), 0, -Math.cos(yaw)).addScaledVector(along, -back.dot(along));
        back.normalize();
        side.copy(along).multiplyScalar(-1).cross(back).normalize();
        a.hand.node.quaternion.setFromRotationMatrix(turned.makeBasis(side, up.copy(along).multiplyScalar(-1), back));
        a.hand.node.position.copy(grip);
        limb(a.one.node, a.two.node, ARM[0], ARM[1], shoulder, grip.addScaledVector(back, WRIST), low);
      });
      // What is in the vat, on the paddle and on him is one colour.
      dye.skin.uniforms.uTint.value.copy(now).lerp(other.setHex(0x4a2a30), sunk * 0.8);
      soaked.skin.uniforms.uTint.value.copy(now).lerp(other.setHex(0x7c5c48), sunk);
      steeping.paint(now, dry);
    },
  };
}
/** How his head hangs when there is nothing left to stir. */
const SAD = (t: number) => 0.14 + 0.06 * Math.sin(t * 0.5);
/** His three pots, set out round him: red, blue, yellow. They stay where they are when it is over. */
const potCan = (m: Ring['m'], i: number) =>
    piece(m, () => {
      m.lathe(0, 0, 0, [[0, 0.42], [0.8, 0.5], [0.8, 0.44], [0.5, 0.42]], 12, hoop);
      m.lathe(0, 0.7, 0, [[0, 0.44], [0.01, 0]], 12, { ...wet, tint: COLOURS[i] }, false);
      m.lathe(0, 0.24, 0, [[0, 0.46], [0.26, 0.5]], 12, { ...wet, tint: COLOURS[i] }, false);
    }),
  potAt = (ring: Ring, i: number, home: V3) => {
    const a = 0.6 + (i * Math.PI * 2) / 3;
    return ring.has('pot') ? ring.marks('pot')[i % ring.marks('pot').length].at.clone() : home.clone().add(new T.Vector3(Math.sin(a) * 7.7, 0, Math.cos(a) * 7.7));
  };

async function make(f: Fight): Promise<Body> {
  const { ring, game } = f,
    { m } = ring,
    home = ring.has('dyer') && !ring.has('murrey') ? ring.mark('dyer') : middle(ring, 'murrey'),
    d = await dyer(ring),
    film = waterSheet(new T.CircleGeometry(14.4, 96).rotateX(-Math.PI / 2), d.liquid, { murk: 0.25, mirror: 0x584e48, glow: 1 }),
    wave = new Wave(m, wet),
    blob = piece(m, () => m.lathe(0, 0, 0, [[-0.5, 0], [-0.36, 0.4], [0, 0.55], [0.36, 0.4], [0.5, 0]], 10, wet)),
    splash = piece(m, () => m.poly(Array.from({ length: 14 }, (_, i) => [Math.cos(-i * 0.449) * (i % 2 ? 1 : 1.25), 0, Math.sin(-i * 0.449) * (i % 2 ? 1 : 1.25)] as [number, number, number]), wet)),
    // Where a sample is going to land. The one thing on this floor that is no dye: a ring of limewash on wet black stone.
    chalk = piece(m, () => {
      const star = (r: number, y: number, tint: number, glow: number) => m.poly(Array.from({ length: 14 }, (_, i) => [Math.cos(-i * 0.449) * r * (i % 2 ? 1 : 1.25), y, Math.sin(-i * 0.449) * r * (i % 2 ? 1 : 1.25)] as [number, number, number]), { ...wet, tint, glow });
      star(1.16, 0, 0x0c0a0e, 0);
      star(1.02, 0.012, 0xd2dc9c, 0.62);
      star(0.8, 0.024, 0x1c1a20, 0);
      star(0.3, 0.036, 0xd2dc9c, 0.62);
    }),
    mid = new T.Object3D(),
    hold = new T.Vector3(),
    tip = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3(),
    fwd = new T.Vector3(),
    left = new T.Vector3(),
    pots = [0, 1, 2].map((i) => {
      const at = potAt(ring, i, home.at),
        can = potCan(m, i);
      return { i, at, can, pos: at.clone(), go: new T.Vector3(), back: 0, hop: 0, halo: glow(at, [0xff4050, 0x5a90ff, 0xffd040][i], 2.5, 0) };
    }),
    /** What runs over the floor from a pot to him: the floor falls that way, and he can't abide a drop of it. */
    run1 = piece(m, () => {
      const p = (i: number, s: number) => [0.05 * Math.sin(i * 1.3) + s * (0.17 + 0.06 * Math.sin(i * 2.1)), 0, i / 14] as [number, number, number];
      for (let i = 0; i < 14; i++) m.quad(p(i, -1), p(i + 1, -1), p(i + 1, 1), p(i, 1), { ...wet, glow: 0.9, double: true });
    }),
    drip = { of: 0, t: -1.2 };
  let time = 0,
    colour = 0,
    was = 0,
    run = 1,
    rock = 0,
    bend = 0,
    boil = 0,
    bow = 0,
    /** He has given up: where he was then, and which colour he was in. */
    won: { at: V3; yaw: number; colour: number } | null = null,
    first = true,
    /** Seconds since the drain was opened. */
    drained = 0,
    /** Something has got into his vat, or somebody has struck it: how much he minds, which pot he looks at for it, and how long. */
    sour = 0,
    eyed = 0,
    fears = 0,
    /** Somebody has come down on the far end of the paddle. */
    yank = 0;
  film.visible = false;
  m.group.add(film);
  game.scene.add(mid, ...pots.map((q) => q.halo));
  const dirs = (yaw: number) => (fwd.set(Math.sin(yaw), 0, Math.cos(yaw)), left.set(Math.cos(yaw), 0, -Math.sin(yaw))),
    at = (o: V3, on: number, side: number, up: number) => o.copy(f.at).addScaledVector(fwd, on).addScaledVector(left, side).setY(f.floor + up);
  // Once the paddle clears the rim he cannot parry, even while the dye is still in the air.
  const bare = () => f.open || f.stage === 'blow' || (f.stage === 'warn' && f.dur - f.t <= (f.move.sure ?? 0.25));
  const core = f.part({ name: 'vat', on: mid, radius: 1.5, height: 3, lock: true, wall: 1.75, shade: 2.5, pogo: true, soft: () => (bare() ? 1 : 0.25), struck: (hit) => void shy(hit) });
  /** Which would curdle him, and stands there ready. */
  const wrong = (q: (typeof pots)[number]) => q.i !== colour && q.back <= 0 && q.go.lengthSq() < 0.1;
  /** A blow on the vat goes round it and not in, but it slops, and it shakes the floor: and what he looks to then is what he is afraid of. */
  const shy = (hit: Hit) => {
    if (!f.on || bare() || fears > 0) return;
    const near = pots.filter(wrong).sort((a, b) => a.pos.distanceTo(f.hero.pos) - b.pos.distanceTo(f.hero.pos));
    if (!near.length) return;
    fears = 1.1;
    eyed = near[0].i;
    game.fx.burst('splash', hit.at, { count: 8, speed: 4, color: COLOURS[colour] });
    for (const q of near) {
      q.hop = 1;
      v.copy(f.at).sub(q.pos).setY(0).normalize();
      for (let n = 0; n < 3; n++) game.fx.streaks(w.copy(q.pos).addScaledVector(v, 0.8 + n * 1.2).setY(f.floor + 0.7), v, 1, COLOURS[q.i]);
    }
  };
  // The paddle is what he can't lift once it is down, and it is a long lever.
  f.part({
    name: 'paddle',
    on: (o) => o.lerpVectors(hold, tip, 0.76),
    radius: 0.95,
    height: 0.9,
    pogo: true,
    live: () => f.open && tip.y < f.floor + 0.35 && Math.hypot(tip.x - f.at.x, tip.z - f.at.z) > 3,
    soft: (hit) => (hit.kind === 'plunge' ? 2.4 : 0.4),
  });
  core.skin = d.body.skin;
  // In a talk one looks him in the face; in the fight, at where to hit him.
  core.focus = (o) => (f.stage === 'talks' ? d.face(o) : o.copy(f.at).setY(f.floor + 2.1));
  core.face = 0.85;
  ring.off(likeness(game, () => core, d.him));

  /** It is in. Is it the right one? */
  const mixes = (pot: (typeof pots)[number]) => {
    pot.back = 13;
    pot.go.set(0, 0, 0);
    game.fx.burst('splash', v.copy(f.at).setY(f.floor + 1.4), { count: 24, speed: 6, color: COLOURS[pot.i] });
    game.sound.play('splash', f.at);
    if (pot.i === colour || !f.on) return;
    f.voice?.says('wrong');
    boil = 4.8;
    sour = 1;
    eyed = pot.i;
    game.hitstop(0.11);
    f.down(boil);
    f.shake(0.65);
    game.sound.play('clink', f.at, { pitch: 0.45 });
    game.fx.burst('splash', v.copy(f.at).setY(f.floor + 3.5), { count: 32, speed: 9, color: COLOURS[pot.i] });
    game.fx.burst('ring', f.at, { size: 5, color: COLOURS[pot.i] });
    f.wound(48);
  };
  for (const pot of pots)
    f.part({
      name: 'pot' + pot.i,
      on: (o) => o.copy(pot.pos).setY(f.floor + 0.45),
      radius: 0.55,
      height: 0.95,
      live: () => pot.back <= 0 && f.on,
      struck(hit) {
        if (hit.kind !== 'strike' && hit.kind !== 'plunge' && hit.kind !== 'pin' && hit.kind !== 'throw') return 'none';
        // Near enough towards him, and it finds its way: the floor runs down to where he is.
        v.copy(f.at).sub(pot.pos).setY(0).normalize();
        w.copy(hit.dir).setY(0).normalize();
        pot.go.copy(v.dot(w) > 0.3 ? v : w).multiplyScalar(15);
        game.sound.play('clink', pot.pos, { pitch: 0.6 });
        return 'clink';
      },
    });

  return {
    core,
    pale: 1.2,
    sheds(id) {
      if ((id !== 'ladle' && id !== 'slop') || !f.hero.notions.has('wax')) return false;
      const at = v.copy(f.hero.pos).setY(f.hero.pos.y + 0.65);
      game.fx.burst('splash', at, { count: 14, speed: 5, color: COLOURS[colour] });
      game.fx.burst('ring', at, { size: 2, color: 0xffdf8b });
      game.sound.play('splash', at, { pitch: 1.6 });
      return true;
    },
    struck(part, hit) {
      if (part !== 'paddle' || hit.kind !== 'plunge') return;
      yank = 1;
      // It takes him off his feet, as far as he has any.
      if (f.stage === 'spent' && f.dur - f.t < 2.6) f.down(2.6);
      game.hitstop(0.12);
      game.fx.burst('dust', v.copy(hit.at).setY(f.floor + 0.1), { count: 12, speed: 4 });
      game.fx.burst('splash', v.copy(f.at).setY(f.floor + 1.5), { count: 20, speed: 6, color: COLOURS[colour] });
      game.sound.play('clink', hit.at, { pitch: 0.55, gain: 0.7 });
      f.shake(0.35);
    },
    roam(dt) {
      const p = f.hero.pos,
        to = Math.atan2(p.x - f.at.x, p.z - f.at.z),
        go = f.apart > 4.6 ? 2.3 : 0;
      f.yaw += clamp(turnTo(f.yaw, to), -2.2 * dt, 2.2 * dt);
      f.at.x += Math.sin(to) * go * dt;
      f.at.z += Math.cos(to) * go * dt;
      f.within(f.at, 12);
    },
    lands(id) {
      dirs(f.way);
      const c = { color: COLOURS[colour] };
      if (id === 'slap' || id === 'slap2') {
        game.fx.burst('splash', at(v, REACH - 0.6, 0, 0.1), { count: 26, speed: 7, ...c });
        f.shake(0.45, v);
      } else if (id === 'ladle') {
        game.fx.burst('splash', f.aim, { count: 22, speed: 5, ...c });
        f.shake(0.2, f.aim);
      } else if (id === 'slop') {
        game.fx.burst('splash', v.copy(f.at).setY(f.floor + 1), { count: 30, speed: 7, ...c });
        f.shake(0.3);
      } else if (id === 'steam') game.fx.burst('splash', v.copy(f.at).setY(f.floor + 1.4), { count: 40, speed: 10, ...c });
    },
    turns(phase) {
      boil = 0;
      was = colour;
      colour = phase;
      run = 0;
      f.voice?.says(phase === 1 ? 'half' : 'low');
      game.sound.play('splash', f.at, { pitch: 0.6 });
    },
    update(dt) {
      time += dt;
      const { stage, id, k, t, dur } = f,
        warn = stage === 'warn',
        blow = stage === 'blow',
        busy = warn || blow,
        spent = stage === 'spent',
        p = ease(clamp(k * 1.4)),
        dead = /ends|over|settles/.test(stage),
        idle = stage === 'asleep' || stage === 'talks';
      if (run < 1) {
        const r0 = run;
        run = Math.min(1, run + dt / 1.6);
        d.colour(colour, run, was);
        if (r0 < 0.5 && run >= 0.5) f.voice?.says(NAMES[colour]);
      } else if (first) d.colour(colour);
      if (boil > 0) {
        boil = Math.max(0, boil - dt);
        // The intruding colour takes the whole floor, then slowly separates again.
        d.colour(eyed, clamp(boil / 2) * 0.78, colour);
      }
      if (won && ring.flag('#dyer')) d.drain((drained += dt));
      if (stage === 'ends') won ??= { at: f.at.clone(), yaw: f.yaw, colour };
      // Once it has run off it doesn't come back for the last word.
      const deep = stage === 'asleep' || (won && stage === 'talks') ? 0 : dead ? 1 - clamp(k * 1.3) : 1;
      film.position.copy(home.at).setY(f.floor + 0.03);
      film.scale.setScalar(Math.max(0.01, stage === 'wakes' ? ease(k) : run < 1 ? mix(0.82, 1, ease(run)) : stage === 'over' ? 0.01 : deep));
      film.visible = film.scale.x > 0.02;

      if (won && stage === 'over') {
        // And he goes back to his place, in no hurry, and in the red he began with: there one finds him afterwards.
        const far = Math.hypot(won.at.x - home.at.x, won.at.z - home.at.z),
          back = ease(clamp((t - 5.4) / (3 + far * 0.55)));
        f.at.lerpVectors(won.at, home.at, back);
        f.yaw = won.yaw + turnTo(won.yaw, home.yaw) * back;
        d.colour(0, ease(clamp(t / 5)), won.colour);
      }
      if (busy) f.yaw += turnTo(f.yaw, f.way) * damp(7, dt);
      dirs(busy || spent ? f.way : f.yaw);
      // Idle hands: round and round in the vat.
      let to = 0,
        lean = 0.1,
        quick = 8,
        nod = 0;
      const a = time * 1.7;
      // While he talks he holds it lower and aslant: not in front of his face, and his hands over the rim.
      if (stage === 'talks') at(w, 0.95 + Math.cos(a) * 0.08, 0.5 + Math.sin(a) * 0.14, 2.02);
      else at(w, 0.95 + Math.cos(a) * 0.3, Math.sin(a) * 0.5, 2.55);
      if (stage === 'talks') at(v, 0.75 + Math.cos(a) * 0.15, -0.35 + Math.sin(a) * 0.25, 0.7);
      else at(v, 0.62 + Math.cos(a) * 0.28, Math.sin(a) * 0.62, 0.7);
      const grip = w.clone(),
        end = v.clone();
      if ((id === 'slap' || id === 'slap2') && (busy || spent)) {
        if (warn) {
          at(grip, 0.5 - 0.4 * p, 0, 2.7 + 0.5 * p);
          at(end, mix(3, -1.8, p), 0, mix(3.5, 8, p));
          lean = -0.2 * p;
        } else {
          at(grip, 1, 0, 2.1);
          at(end, REACH, 0, 0.12);
          [lean, quick] = [0.42, blow ? 45 : 12];
          if (spent && k > 0.75) lean = 0.2;
        }
      } else if ((id === 'stir' || id === 'wring') && busy) {
        const turn = ((warn ? mix(40, 104, p) : mix(104, -104, k)) * Math.PI) / 180,
          up = id === 'stir' ? 0.45 : 1.6;
        at(grip, Math.cos(turn) * 0.9, Math.sin(turn) * 0.9, id === 'stir' ? 2.2 : 2);
        at(end, Math.cos(turn) * REACH, Math.sin(turn) * REACH, warn ? up + 0.2 : up);
        [lean, quick] = [id === 'stir' ? 0.3 : 0.12, blow ? 70 : 8];
      } else if (id === 'ladle' && busy) {
        // Fills it, and over his shoulder it goes.
        const go = clamp((t - dur * 0.55) / (dur * 0.2));
        at(grip, 0.9, 0.2, 2.5);
        if (warn && go <= 0) at(end, 1, 0.2, 0.7);
        else at(end, mix(1, 4, go), 0, mix(0.7, 5.6, Math.sin(Math.min(1, go) * 1.9)));
        quick = go > 0 ? 24 : 9;
        lean = go > 0 ? -0.1 : 0.4;
      } else if (id === 'slop' && busy) {
        to = warn ? 0.2 * p * Math.sin(t * 7) : 0.26 * Math.cos(k * 9) * (1 - k);
      } else if (id === 'steam' && (busy || spent)) {
        at(grip, 0.6, 0, 2.9);
        at(end, 0.5, 0.3, 0.9);
        to = warn ? 0.05 * Math.sin(time * 34) * p : 0;
        lean = warn ? -0.1 : 0.25;
        if (busy && f.rand() < dt * 40) game.fx.burst('puff', v.copy(f.at).add(w.set((f.rand() - 0.5) * 2, 1.5, (f.rand() - 0.5) * 2)), { count: 1, speed: 2 });
      }
      // Whatever it was, it has gone out over the rim with him behind it, and lies there: he can't lift it yet, and that is when.
      if ((spent && k < 0.8 && id !== 'slap' && !(id === 'slap2')) || (stage === 'down' && k < 0.88)) {
        const turn = id === 'stir' || id === 'wring' ? -1.81 : 0.6;
        at(grip, Math.cos(turn) * 1.1, Math.sin(turn) * 1.1, 2.05);
        at(end, Math.cos(turn) * REACH * 0.86, Math.sin(turn) * REACH * 0.86, 0.12);
        [lean, quick] = [0.36, 11];
      }
      if (yank > 0.05) grip.y -= 0.5 * yank;
      yank *= Math.exp(-dt * 5);
      if (stage === 'down') [to, lean, nod] = [0.12 * Math.sin(time * 9) * (1 - k), 0.45, 0.4];
      if (dead) [lean, nod] = [0.35, 0.5];
      if (idle) nod = 0.12;
      if (won && stage === 'over') {
        // Leaning on it, and it isn't in front of his face any more.
        at(grip, 0.92, 0.5, 2.02);
        at(end, 0.85, -0.35 + 0.2 * Math.sin(time * 0.6), 0.65);
        [lean, nod, quick] = [0.12, SAD(time), 3];
      }
      bow += (nod - bow) * damp(9, dt);
      if (boil > 0 && f.rand() < dt * 30) game.fx.burst('splash', v.copy(f.at).add(w.set((f.rand() - 0.5) * 2, 1.4, (f.rand() - 0.5) * 2)), { count: 2, speed: 3, color: COLOURS[eyed] });
      if (first) hold.copy(grip), tip.copy(end);
      first = false;
      const e = damp(quick, dt);
      hold.lerp(grip, e);
      tip.lerp(end, e);
      sour *= Math.exp(-dt * 4);
      fears -= dt;
      rock += (to + f.flinch * 0.03 + 0.22 * yank + (f.still ? 0 : 0.07 * sour * Math.sin(time * 30)) - rock) * damp(14, dt);
      bend += (lean + 0.35 * yank - bend) * damp(9, dt);
      d.stand(v.copy(f.at).setY(f.floor), f.yaw, rock, bend, hold, tip, bow);
      // Asleep he looks into the vat. Otherwise at whoever is there; wide awake while he lifts it, and hardly at all when he is spent.
      d.look(dt, stage === 'asleep' ? null : fears > 0.2 && !busy ? w.copy(pots[eyed].pos).setY(f.floor + 0.5) : w.copy(f.hero.pos).setY(f.hero.pos.y + 0.9), fears > 0.2 ? 0 : stage === 'down' ? 0.7 : dead ? 0.65 : spent ? 0.45 : warn ? 0 : idle ? 0.3 : 0.15, bare() ? 2 : f.on ? 1 : 0);
      const red = id === 'steam' && warn ? p * 0.7 : 0;
      d.vat.skin.uniforms.uHeat.value += (red - d.vat.skin.uniforms.uHeat.value) * damp(8, dt);
      mid.position.copy(f.at).setY(f.floor + 1.5);
      mid.updateMatrixWorld();

      const go = clamp((t - (dur - 0.5)) / 0.5),
        fly = id === 'ladle' && ((warn && go > 0) || false);
      blob.node.visible = fly;
      if (fly) {
        blob.node.position.lerpVectors(v.copy(f.at).setY(f.floor + 5), f.aim, go).y = f.floor + mix(5, 0.3, go) + Math.sin(go * Math.PI) * 2.4;
        blob.node.scale.setScalar(1 + 0.12 * Math.sin(time * 30));
      }
      chalk.node.visible = id === 'ladle' && warn;
      if (chalk.node.visible) {
        chalk.node.position.copy(f.aim).setY(f.floor + 0.07);
        chalk.node.scale.set(0.35 + 1.1 * p, 1, 0.35 + 1.1 * p);
      }
      splash.node.visible = id === 'ladle' && (blow || spent);
      if (splash.node.visible) {
        splash.node.position.copy(f.aim).setY(f.floor + 0.06);
        splash.node.scale.setScalar(1.6 * (spent ? 1 - ease(k) * 0.9 : 1));
      }
      for (const q of [blob, splash]) q.skin.uniforms.uTint.value.copy(tint.setHex(COLOURS[colour]));
      const ringy = blow && id === 'slop' ? f.move.danger[0] : null;
      if (ringy && ringy.kind === 'ring') wave.set(v.copy(f.at).setY(f.floor), mix(ringy.from, ringy.to, k), ringy.high);
      else wave.hide();

      // One of the wrong ones after another has a run at him.
      const runs = f.on || stage === 'wakes';
      if (runs && stage !== 'down') {
        const before = drip.t;
        drip.t += dt;
        if (before < 0 && drip.t >= 0) {
          const next = [1, 2, 3].map((n) => pots[(drip.of + n) % 3]).find(wrong);
          if (next) drip.of = next.i;
          else drip.t = -1;
        }
        if (before < 1.4 && drip.t >= 1.4 && wrong(pots[drip.of])) {
          sour = 1;
          if (fears <= 0) (fears = 0.9), (eyed = drip.of);
          dirs(f.yaw);
          v.copy(pots[drip.of].pos).sub(f.at).setY(0).setLength(1.7).add(f.at).setY(f.floor + 0.3);
          game.fx.burst('splash', v, { count: 10, speed: 3, color: 0x5a3a24 });
          game.fx.burst('puff', v, { count: 5, speed: 1.6 });
          game.sound.play('splash', v, { pitch: 1.5, gain: 0.4 });
        }
        if (drip.t > 2.8) drip.t = -0.8;
      } else if (!runs) drip.t = -1.2;
      const from = pots[drip.of];
      run1.node.visible = drip.t > 0 && runs && stage !== 'down' && wrong(from);
      if (run1.node.visible) {
        const to = ease(clamp(drip.t / 1.4)),
          off = ease(clamp((drip.t - 1.9) / 0.9));
        v.copy(f.at).sub(from.pos).setY(0);
        const long = Math.max(0.1, v.length() - 1.9);
        v.normalize();
        run1.node.position.copy(from.pos).addScaledVector(v, 0.4 + long * off).setY(f.floor + 0.055);
        run1.node.rotation.set(0, Math.atan2(v.x, v.z), 0);
        run1.node.scale.set(1, 1, Math.max(0.02, long * (to - off)));
        run1.skin.uniforms.uTint.value.setHex([0xff4050, 0x5a90ff, 0xffd040][from.i]);
      }
      for (const q of pots) {
        const o = q.can.node;
        if (q.back > 0) {
          q.back -= dt;
          o.visible = q.back <= 0;
          if (q.back <= 0) q.pos.copy(q.at), game.fx.burst('dust', q.at, { count: 6, speed: 2 });
        } else o.visible = true;
        const fast = q.go.length();
        if (fast > 0.1) {
          // A little jet of its own colour leads the eye all the way to the rim.
          game.fx.streaks(v.copy(q.pos).setY(f.floor + 0.6), w.copy(q.go).normalize().negate(), 1, COLOURS[q.i]);
          q.pos.addScaledVector(q.go, dt);
          q.go.multiplyScalar(Math.exp(-dt * 0.5));
          if (Math.hypot(q.pos.x - f.at.x, q.pos.z - f.at.z) < 2.1) mixes(q);
          else if (Math.hypot(q.pos.x - home.at.x, q.pos.z - home.at.z) > 14.5) (q.back = 6), q.go.set(0, 0, 0), game.fx.burst('splash', q.pos, { count: 14, speed: 4, color: COLOURS[q.i] });
        } else q.go.set(0, 0, 0);
        q.hop = Math.max(0, q.hop - dt * 2.6);
        const leap = f.still ? 0 : Math.sin(q.hop * Math.PI);
        const { aAt, aInk } = q.halo.geometry.attributes as Record<string, T.InstancedBufferAttribute>;
        aAt.setXYZ(0, q.pos.x, f.floor + 0.95 + 0.3 * leap, q.pos.z).needsUpdate = true;
        aInk.setW(0, (runs && wrong(q)) || fast > 0.1 ? (q.i === 2 ? 0.5 : 0.75) + 0.3 * q.hop + 0.12 * Math.sin(time * 3 + q.i) : 0).needsUpdate = true;
        o.position.copy(q.pos).setY(f.floor + 0.35 * leap);
        o.rotation.set(fast > 0.1 ? 0.2 * Math.sin(time * 22) : 0.12 * leap, q.i, fast > 0.1 ? 0.2 * Math.cos(time * 22) : 0);
      }
    },
    reset() {
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      colour = was = 0;
      run = 1;
      boil = sour = fears = yank = 0;
      drip.t = -1.2;
      first = true;
      won = null;
      d.drain((drained = 0));
      for (const q of pots) (q.back = q.hop = 0), q.go.set(0, 0, 0), q.pos.copy(q.at);
    },
    dispose() {
      away(...d.all, blob, splash, chalk, run1, ...pots.map((q) => q.can));
      for (const q of pots) q.halo.removeFromParent();
      film.removeFromParent();
      film.geometry.dispose();
      film.material.dispose();
      wave.dispose();
      mid.removeFromParent();
    },
  };
}

const slap = { active: 0.16, harm: 1 as const, danger: [{ kind: 'lane' as const, long: 7, wide: 1.5, high: 2 }], answers: ['away' as const], far: 7.2 },
  stir = { active: 0.46, harm: 1 as const, danger: [{ kind: 'sweep' as const, long: 6.8, from: 104, to: -104, thick: 0.7, low: 0, high: 0.9 }], answers: ['jump' as const, 'away' as const], far: 7 },
  wring = { active: 0.42, harm: 1 as const, danger: [{ kind: 'sweep' as const, long: 6.8, from: 104, to: -104, thick: 0.7, low: 0.95, high: 2.3 }], answers: ['duck' as const, 'away' as const], far: 7 },
  ladle = { active: 0.16, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'aim' as const, r: 1.5, high: 1.8 }], answers: ['away' as const] },
  slop = { active: 0.9, harm: 1 as const, danger: [{ kind: 'ring' as const, on: 'it' as const, from: 1.8, to: 14, thick: 0.45, high: 0.62 }], answers: ['jump' as const], far: 13 };
const plan: BossPlan = {
  id: 'murrey',
  name: 'Master Murrey',
  flag: '#dyer',
  wants: 'He wants you to see the colours, and to stand still while they take.',
  owns: ['wick'],
  wakes: 2.4,
  turns: 2,
  ends: 3,
  palette: 'dye.red',
  phases: [
    {
      says: 'Red first. It is only madder. It goes on with a paddle.',
      hp: 135,
      rest: 0.35,
      moves: {
        slap: { ...slap, does: 'The paddle goes right up over his head, and comes down flat.', tell: 1, sure: 0.3, recover: 3.65 },
        stir: { ...stir, does: 'He stirs the floor instead of the vat, at the ankle.', tell: 1, recover: 3.45 },
        ladle: { ...ladle, does: 'He throws you a sample.', tell: 1.3, sure: 0.5, recover: 3.6 },
        wring: { ...wring, does: 'The paddle goes round at the height of a hat, dripping.', tell: 1.05, recover: 3.45, weight: 0.8 },
      },
    },
    {
      says: "Blue goes everywhere. That's the one that got out.",
      hp: 135,
      rest: 0.35,
      moves: {
        slop: { ...slop, does: 'He rocks the vat until it slops, and a ridge of blue goes out over the floor.', tell: 1.1, recover: 3.2 },
        wring: { ...wring, does: 'As before, sooner.', tell: 0.95, recover: 3.1 },
        slap: { ...slap, does: 'As before, sooner.', tell: 0.85, sure: 0.28, recover: 3.25 },
        ladle: { ...ladle, does: 'Another sample.', tell: 1.15, sure: 0.48, recover: 3.2 },
      },
    },
    {
      says: "Yellow boils. He'd forgotten that he had a white shirt, and he would like it finished now.",
      hp: 160,
      rest: 0.35,
      moves: {
        steam: { does: 'The vat glows and shakes, and then it is over the side on every side.', tell: 1.7, active: 0.35, recover: 2.65, harm: 2, danger: [{ kind: 'disc', on: 'it', r: 5.2, high: 4 }], answers: ['away'], far: 5.4, weight: 1.2 },
        slap: { ...slap, does: 'One side.', tell: 0.85, sure: 0.28, recover: 0.5, then: 'slap2' },
        slap2: { ...slap, does: 'And the other.', tell: 0.75, sure: 0.28, recover: 2.55, only: 'then' },
        stir: { ...stir, does: 'As before, sooner.', tell: 0.85, recover: 2.45 },
        wring: { ...wring, does: 'As before, sooner.', tell: 0.85, recover: 2.45 },
        slop: { ...slop, does: 'As before, sooner.', tell: 0.95, recover: 2.45 },
      },
    },
  ],
  make,
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'wetcobble', tint: 0xa89a90, cell: 6 });
    mark('murrey', 0, 0, 0, 0);
  },
  /** In a clean apron, in an empty vat, with nothing on the end of the paddle. */
  async after(r) {
    const d = await dyer(r),
      { at, yaw } = r.has('dyer') && !r.has('murrey') ? r.mark('dyer') : middle(r, 'murrey'),
      a = new T.Vector3(),
      b = new T.Vector3();
    d.colour(0);
    d.drain(Infinity);
    let t = 0;
    const cans = [0, 1, 2].map((i) => {
      const can = potCan(r.m, i);
      can.node.position.copy(potAt(r, i, at));
      can.node.rotation.y = i;
      return can;
    });
    r.off(() => away(...d.all, ...cans));
    r.off(likeness(r.game, () => e, d.him));
    const e: Entity = r.add({
      ...(thing('scenery', new T.Group(), [], at.clone()) as Entity),
      name: 'murrey',
      yaw,
      face: 0.85,
      focus: (o) => d.face(o),
      radius: 1.8,
      height: 3.2,
      update(dt: number) {
        t += dt;
        const s = Math.sin(yaw),
          c = Math.cos(yaw);
        const over = -0.35 + 0.2 * Math.sin(t * 0.6);
        a.set(at.x + s * 0.92 + c * 0.5, at.y + 2.02, at.z + c * 0.92 - s * 0.5);
        b.set(at.x + s * 0.85 + c * over, at.y + 0.65, at.z + c * 0.85 - s * over);
        d.stand(at, yaw, 0, 0.12, a, b, SAD(t));
        const { pos } = r.game.player;
        d.look(dt, pos.distanceTo(at) < 14 ? a.copy(pos).setY(pos.y + 0.9) : null, 0.4, 0);
      },
    });
    return e;
  },
};
export default plan;
