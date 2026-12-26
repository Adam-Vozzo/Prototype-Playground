/**
 * Master Murrey, dyer, who has gone black from being dyed so often. He would like to explain, and he is stirring while he does it.
 *
 * Arena: 15 m of flat floor round the mark 'murrey' (or 'dyer'), clear, with a drain in it if you like: he floods it to the ankle.
 *   'murrey'      the middle of it
 *   'pot' x3      where the three pots of colour stand, 8 to 10 m from the middle: red, blue, yellow. Without marks he sets them out himself
 * He is up to the waist in his last vat, and punts it about. A pot of the wrong colour, knocked into it, curdles the lot.
 */
import * as T from 'three';
import type { Coat } from '../areas/mason';
import { thing } from '../game/registry';
import type { Entity, V3 } from '../game/types';
import { waterSheet } from '../look/water';
import { away, likeness, limb, piece, point, put, Wave } from './bits';
import { clamp, damp, middle, turnTo, type Body, type BossPlan, type Fight, type Ring } from './fight';

const COLOURS = [0xc2263a, 0x2f62c4, 0xe9b42c] as const,
  NAMES = ['red', 'blue', 'yellow'] as const;
const stave = { tex: 'stave', tint: 0x9a6a4c, cell: 99, solid: false } as const satisfies Coat,
  hoop = { tex: 'stainedcopper', tint: 0xc98a5a, cell: 99, solid: false } as const satisfies Coat,
  black = { tex: 'dyed', tint: 0x2c2632, cell: 99, solid: false } as const satisfies Coat,
  apron = { tex: 'dyed', tint: 0x4a3c50, cell: 99, solid: false } as const satisfies Coat,
  shirt = { tex: 'dyed', tint: 0xf2ecdc, cell: 99, solid: false } as const satisfies Coat,
  pole = { tex: 'plank', tint: 0xb98a5c, cell: 99, solid: false } as const satisfies Coat,
  wet = { tex: 'plain', tint: 0xffffff, cell: 99, solid: false } as const satisfies Coat;
const REACH = 6.4;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k),
  tint = new T.Color();

function dyer(ring: Ring) {
  const { m } = ring,
    round = (r: number, y = 0, n = 18) => m.poly(Array.from({ length: n }, (_, i) => [Math.cos((-i * Math.PI * 2) / n) * r, y, Math.sin((-i * Math.PI * 2) / n) * r] as [number, number, number]), wet),
    vat = piece(m, () => {
      m.lathe(0, 0.32, 0, [[0, 1.45], [1.05, 1.78], [1.05, 1.62], [0.1, 1.3]], 18, stave, true);
      for (const [y, r] of [[0.42, 1.52], [1.12, 1.76]]) m.lathe(0, y, 0, [[0, r - 0.04], [0, r + 0.05], [0.14, r + 0.08], [0.14, r]], 18, hoop, false);
      for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.bar([x * 0.95 - 0.1, 0.24, z * 0.95], [x * 0.95 + 0.1, 0.24, z * 0.95], 0.24, hoop, 10);
    }),
    dye = piece(m, () => round(1.6)),
    body = piece(m, () => {
      m.lathe(0, 0, 0, [[0, 0.78], [0.5, 0.74], [1.1, 0.6], [1.5, 0.66], [1.75, 0.42], [1.85, 0]], 12, black);
      // The bib, and at the neck a finger's breadth of what the shirt was.
      m.poly([[-0.4, 0.1, 0.78], [0.4, 0.1, 0.78], [0.34, 1.35, 0.68], [-0.34, 1.35, 0.68]], apron);
      m.lathe(0, 1.72, 0, [[0, 0.4], [0.1, 0.3], [0.16, 0.26]], 10, { ...shirt, tint: 0xa89c8c }, false);
    }),
    head = piece(m, () => {
      m.lathe(0, 0, 0, [[0, 0.16], [0.1, 0.33], [0.32, 0.4], [0.55, 0.34], [0.68, 0]], 12, black);
      m.lathe(0, 0.42, 0, [[0, 0.42], [0.06, 0.48], [0.2, 0.44], [0.42, 0.3], [0.5, 0.05], [0.5, 0]], 12, apron, false);
      m.bar([0, 0.26, 0.36], [0, 0.16, 0.52], 0.1, black, 6, 0.07);
      // A beard you could wring out, and two eyes, the only things on him that never took.
      m.bar([0, 0.12, 0.24], [0, -0.42, 0.42], 0.24, apron, 7, 0.05);
      for (const s of [-1, 1]) m.box(s * 0.15, 0.31, 0.36, 0.1, 0.07, 0.06, { tex: 'plain', tint: 0xf6efdc, cell: 99, solid: false, glow: 0.7 });
    }),
    paddle = piece(m, () => {
      m.bar([0, 0, -1.4], [0, 0, 4.3], 0.075, pole, 7);
      m.box(0, -0.06, 5.1, 0.95, 0.12, 1.8, pole);
    }),
    soaked = piece(m, () => m.box(0, -0.08, 5.35, 1, 0.16, 1.36, wet)),
    arms = [0, 1].map(() => ({
      one: piece(m, () => m.bar([0, 0, 0], [0, 0, 1], 0.17, black, 8, 0.14)),
      two: piece(m, () => (m.bar([0, 0, 0], [0, 0, 1.05], 0.14, black, 8, 0.1), m.box(0, -0.12, 1.1, 0.2, 0.24, 0.24, black))),
    })),
    all = [vat, dye, body, head, paddle, soaked, ...arms.flatMap((a) => [a.one, a.two])];
  const shoulder = new T.Vector3(),
    grip = new T.Vector3(),
    along = new T.Vector3(),
    low = new T.Vector3(0, -1, 0);
  return {
    vat,
    /** What he is known by: all of him that isn't vat. */
    him: [body, head, ...arms.flatMap((a) => [a.one, a.two])],
    /** The middle of his face, under the hat and over the beard. */
    face: (o: V3) => o.set(0, 0.3, 0.2).applyMatrix4(head.node.matrixWorld),
    liquid: dye.skin.uniforms.uTint.value,
    body,
    all,
    colour(i: number, k = 1, was = i) {
      tint.setHex(COLOURS[was]).lerp(new T.Color(COLOURS[i]), k);
      for (const p of [dye, soaked]) p.skin.uniforms.uTint.value.copy(tint);
    },
    /** Him, at `at`, with the paddle from `hold` to `tip` (its far end), leaning `bend` forward. */
    stand(at: V3, yaw: number, rock: number, bend: number, hold: V3, tip: V3, nod: number) {
      put(vat.node, at, yaw, 0, 0, 0, rock * 0.5, 0, rock);
      put(dye.node, at, yaw, 0, 1.22, 0, -rock * 0.25, 0, -rock * 0.5);
      put(body.node, at, yaw, 0, 0.9, 0, bend, 0, rock * 0.4);
      body.node.updateMatrixWorld(true);
      head.node.position.set(0, 1.86, 0.06).applyMatrix4(body.node.matrixWorld);
      head.node.rotation.set(bend * 0.4 + nod, yaw, 0, 'YXZ');
      point(paddle.node, hold, tip);
      soaked.node.position.copy(paddle.node.position);
      soaked.node.quaternion.copy(paddle.node.quaternion);
      along.copy(tip).sub(hold).normalize();
      arms.forEach((a, i) => {
        shoulder.set(i ? -0.62 : 0.62, 1.5, 0.05).applyMatrix4(body.node.matrixWorld);
        grip.copy(hold).addScaledVector(along, i ? 0.7 : -0.5);
        limb(a.one.node, a.two.node, 1, 1.15, shoulder, grip, low);
      });
    },
  };
}

/** His three pots, set out round him: red, blue, yellow. They stay where they are when it is over. */
const potCan = (m: Ring['m'], i: number) =>
    piece(m, () => {
      m.lathe(0, 0, 0, [[0, 0.42], [0.8, 0.5], [0.8, 0.44], [0.5, 0.42]], 12, hoop);
      m.lathe(0, 0.7, 0, [[0, 0.44], [0.01, 0]], 12, { ...wet, tint: COLOURS[i] }, false);
      m.lathe(0, 0.24, 0, [[0, 0.46], [0.26, 0.5]], 12, { ...wet, tint: COLOURS[i] }, false);
    }),
  potAt = (ring: Ring, i: number, home: V3) => {
    const a = 0.6 + (i * Math.PI * 2) / 3;
    return ring.has('pot') ? ring.marks('pot')[i % ring.marks('pot').length].at.clone() : home.clone().add(new T.Vector3(Math.sin(a) * 9, 0, Math.cos(a) * 9));
  };

function make(f: Fight): Body {
  const { ring, game } = f,
    { m } = ring,
    home = ring.has('dyer') && !ring.has('murrey') ? ring.mark('dyer') : middle(ring, 'murrey'),
    d = dyer(ring),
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
      return { i, at, can, pos: at.clone(), go: new T.Vector3(), back: 0 };
    });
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
    first = true;
  film.visible = false;
  m.group.add(film);
  game.scene.add(mid);
  const dirs = (yaw: number) => (fwd.set(Math.sin(yaw), 0, Math.cos(yaw)), left.set(Math.cos(yaw), 0, -Math.sin(yaw))),
    at = (o: V3, on: number, side: number, up: number) => o.copy(f.at).addScaledVector(fwd, on).addScaledVector(left, side).setY(f.floor + up);
  const core = f.part({ name: 'vat', on: mid, radius: 1.5, height: 3, lock: true, wall: 1.75, shade: 2.5, pogo: true });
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
    boil = 3.4;
    f.down(3.4);
    f.shake(0.5);
    f.wound(38);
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
        pot.go.copy(v.dot(w) > 0.55 ? v : w).multiplyScalar(15);
        game.sound.play('clink', pot.pos, { pitch: 0.6 });
        return 'clink';
      },
    });

  return {
    core,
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
      boil = Math.max(0, boil - dt);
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
      at(w, 0.95 + Math.cos(a) * 0.3, Math.sin(a) * 0.5, stage === 'talks' ? 1.55 : 2.55); // Lower while he talks: not in front of his face.
      v.copy(w);
      at(v, 0.75 + Math.cos(a) * 0.95, Math.sin(a) * 0.95, -0.2 + 0.9);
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
      if (stage === 'down') [to, lean, nod] = [0.12 * Math.sin(time * 9) * (1 - k), 0.45, 0.4];
      if (dead) [lean, nod] = [0.35, 0.5];
      if (idle) nod = 0.12;
      if (won && stage === 'over') {
        at(grip, 0.95, 0, 2.5);
        at(end, 1.1, 0.6 * Math.sin(time * 0.6), 0.7);
        [lean, nod, quick] = [0.12, 0.1 * Math.sin(time * 0.5), 3];
      }
      bow += (nod - bow) * damp(9, dt);
      if (boil > 0 && f.rand() < dt * 30) game.fx.burst('splash', v.copy(f.at).add(w.set((f.rand() - 0.5) * 2, 1.4, (f.rand() - 0.5) * 2)), { count: 2, speed: 3, color: 0x5a3a24 });
      if (first) hold.copy(grip), tip.copy(end);
      first = false;
      const e = damp(quick, dt);
      hold.lerp(grip, e);
      tip.lerp(end, e);
      rock += (to + f.flinch * 0.03 - rock) * damp(14, dt);
      bend += (lean - bend) * damp(9, dt);
      d.stand(v.copy(f.at).setY(f.floor), f.yaw, rock, bend, hold, tip, bow);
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

      for (const q of pots) {
        const o = q.can.node;
        if (q.back > 0) {
          q.back -= dt;
          o.visible = q.back <= 0;
          if (q.back <= 0) q.pos.copy(q.at), game.fx.burst('dust', q.at, { count: 6, speed: 2 });
        } else o.visible = stage !== 'asleep' || true;
        const fast = q.go.length();
        if (fast > 0.1) {
          q.pos.addScaledVector(q.go, dt);
          q.go.multiplyScalar(Math.exp(-dt * 0.5));
          if (Math.hypot(q.pos.x - f.at.x, q.pos.z - f.at.z) < 2.1) mixes(q);
          else if (Math.hypot(q.pos.x - home.at.x, q.pos.z - home.at.z) > 14.5) (q.back = 6), q.go.set(0, 0, 0), game.fx.burst('splash', q.pos, { count: 14, speed: 4, color: COLOURS[q.i] });
        } else q.go.set(0, 0, 0);
        o.position.copy(q.pos).setY(f.floor);
        o.rotation.set(fast > 0.1 ? 0.2 * Math.sin(time * 22) : 0, q.i, fast > 0.1 ? 0.2 * Math.cos(time * 22) : 0);
      }
    },
    reset() {
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      colour = was = 0;
      run = 1;
      boil = 0;
      first = true;
      won = null;
      for (const q of pots) (q.back = 0), q.go.set(0, 0, 0), q.pos.copy(q.at);
    },
    dispose() {
      away(...d.all, blob, splash, chalk, ...pots.map((q) => q.can));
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
  eager: ['slap', 'stir', 'ladle', 'slap2'],
  wakes: 2.4,
  turns: 2,
  ends: 3,
  palette: 'dye.red',
  phases: [
    {
      says: 'Red first. It is only madder. It goes on with a paddle.',
      hp: 150,
      rest: 0.9,
      moves: {
        slap: { ...slap, does: 'The paddle goes right up over his head, and comes down flat.', tell: 1, sure: 0.3, recover: 1.6 },
        stir: { ...stir, does: 'He stirs the floor instead of the vat, at the ankle.', tell: 1, recover: 1.2 },
        ladle: { ...ladle, does: 'He throws you a sample.', tell: 1.3, sure: 0.5, recover: 1 },
        wring: { ...wring, does: 'The paddle goes round at the height of a hat, dripping.', tell: 1.05, recover: 1.2, weight: 0.8 },
      },
    },
    {
      says: "Blue goes everywhere. That's the one that got out.",
      hp: 150,
      rest: 0.8,
      moves: {
        slop: { ...slop, does: 'He rocks the vat until it slops, and a ridge of blue goes out over the floor.', tell: 1.1, recover: 1.2 },
        wring: { ...wring, does: 'As before, sooner.', tell: 0.95, recover: 1.2 },
        slap: { ...slap, does: 'As before, sooner.', tell: 0.85, sure: 0.28, recover: 1.5 },
        ladle: { ...ladle, does: 'Another sample.', tell: 1.15, sure: 0.48, recover: 0.9 },
      },
    },
    {
      says: "Yellow boils. He'd forgotten that he had a white shirt, and he would like it finished now.",
      hp: 180,
      rest: 0.7,
      moves: {
        steam: { does: 'The vat glows and shakes, and then it is over the side on every side.', tell: 1.7, active: 0.35, recover: 2.2, harm: 2, danger: [{ kind: 'disc', on: 'it', r: 5.2, high: 4 }], answers: ['away'], far: 5.4, weight: 1.2 },
        slap: { ...slap, does: 'One side.', tell: 0.85, sure: 0.28, recover: 0.5, then: 'slap2' },
        slap2: { ...slap, does: 'And the other.', tell: 0.75, sure: 0.28, recover: 1.6, only: 'then' },
        stir: { ...stir, does: 'As before, sooner.', tell: 0.85, recover: 1.1 },
        wring: { ...wring, does: 'As before, sooner.', tell: 0.85, recover: 1.1 },
        slop: { ...slop, does: 'As before, sooner.', tell: 0.95, recover: 1.1 },
      },
    },
  ],
  make: async (f) => make(f),
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'wetcobble', tint: 0xa89a90, cell: 6 });
    mark('murrey', 0, 0, 0, 0);
  },
  /** In a clean apron, in an empty vat, with nothing on the end of the paddle. */
  after(r) {
    const d = dyer(r),
      { at, yaw } = r.has('dyer') && !r.has('murrey') ? r.mark('dyer') : middle(r, 'murrey'),
      a = new T.Vector3(),
      b = new T.Vector3();
    d.colour(0);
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
        a.set(at.x + s * 0.95, at.y + 2.5, at.z + c * 0.95);
        b.set(at.x + s * 1.1 + c * 0.6 * Math.sin(t * 0.6), at.y + 0.7, at.z + c * 1.1 - s * 0.6 * Math.sin(t * 0.6));
        d.stand(at, yaw, 0, 0.12, a, b, 0.1 * Math.sin(t * 0.5));
      },
    });
    return e;
  },
};
export default plan;
