/**
 * The Treadler, an old woman the size of a house, sitting on the bottom with one foot down. She won't hit you. She only stamps, and the
 * water does the rest, and she would brush off anything that size without thinking. She is deaf in one ear. Climb to the other.
 *
 * Arena: she needs a floor 14 m wide and 22 m long, and 18 m of height, all of it under water: one walks here in lead soles. Two or three
 * places on the floor where air comes up. She keeps a hatful of it herself, by the ear that works. Whoever lets go of the lead and floats is
 * carried off: the water in here goes round and round with her foot.
 *   'treadler'  where she sits, turned the way she faces. Her feet are 8 m in front of it. The way in should be in front of her
 * Everything one climbs is part of her, and each step up is 1.7 m: the hems of her skirt, her lap, her arms, her shawl. No line is
 * needed, but anybody with one gets up quicker, and it finds plenty to hold.
 */
import * as T from 'three';
import type { Coat, Mason, P } from '../areas/mason';
import { thing } from '../game/registry';
import type { Entity, V3 } from '../game/types';
import { away, likeness, piece, put, Wave } from './bits';
import type { Zone } from '../game/solids';
import { clamp, damp, middle, type Body, type BossPlan, type Fight, type Ring } from './fight';
import { under } from './moves';

const cloth = (tint: number) => ({ tex: 'silk', tint, cell: 6, solid: 'cloth' }) as const satisfies Coat,
  skin = { tex: 'plain', tint: 0xd9b8a6, cell: 99, solid: false } as const satisfies Coat,
  white = { tex: 'greyfelt', tint: 0xf4f2ee, cell: 99, solid: false } as const satisfies Coat,
  shoe = { tex: 'greyfelt', tint: 0xb06a70, cell: 99, solid: false } as const satisfies Coat,
  iron = { tex: 'treadplate', tint: 0x9aa39c, cell: 4 } as const satisfies Coat,
  stone = { tex: 'quaystone', tint: 0x9aa79c, cell: 99, solid: false } as const satisfies Coat,
  foam = { tex: 'plain', tint: 0xcfe6de, cell: 99, solid: false } as const satisfies Coat,
  /** Her ring over the floor: red, as everything is that the weight of her holds down. Pale on pale it could not be told from the floor. */
  warn = { tex: 'twist', tint: 0xe0201c, glow: 0.36, cell: 99, solid: false } as const satisfies Coat;
/** The hems: how far out, and how high the top of each is. The last is her lap. */
const HEMS = [
    [6.2, 1.7],
    [5, 3.4],
    [3.9, 5.1],
    [3, 6.8],
  ] as const,
  LAP = 6.8,
  /** The steps after that, in her own frame: side, up, ahead. A forearm, an elbow's worth of shawl, and her shoulder. */
  STEPS = [
    [2.1, 8.4, 0.55],
    [2.2, 10, -0.75],
    [1.75, 11.6, -1.75],
  ] as const,
  EAR = 11.6,
  /** The last of the steps. */
  TOP = HEMS.length + STEPS.length,
  /** Seconds there before she has heard. */
  LISTEN = 15,
  /** How she turns her head to be told: the good ear to you. */
  ASIDE = -0.3;
/** Ripples: how much further out each is than the last. As that is the same for all of them they can run outwards for ever. */
const NEXT = 1.34;
/** What runs over the floor from under the slipper while it is up: low red ripples, all the way to the walls, so that a back turned to her sees them too. */
const ripples = (m: Mason) =>
  piece(m, () => {
    const N = 40,
      at = (i: number, r: number, y: number): P => [Math.sin((i * Math.PI * 2) / N) * r, y, Math.cos((i * Math.PI * 2) / N) * r];
    for (let r = 2.4; r < 22; r *= NEXT)
      for (let i = 0; i < N; i++) {
        m.quad(at(i, r * 1.02, 0), at(i + 1, r * 1.02, 0), at(i + 1, r, 1), at(i, r, 1), { ...warn, glow: 0.5 });
        m.quad(at(i, r, 1), at(i + 1, r, 1), at(i + 1, r * 0.98, 0), at(i, r * 0.98, 0), { ...warn, glow: 0.5 });
      }
  });
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k);

/** Her. What one can stand on is laid down once and doesn't move. Her head, her hand and her left foot do. */
function woman(ring: Ring, at: V3, yaw: number) {
  const { m } = ring,
    /** One round of cloth, from `h0` up to `h1`. What one bumps into leans in as it goes up, so that nobody jumps into the underside of a hem; the hem itself is only to look at. */
    layer = (x: number, z: number, h0: number, h1: number, r: number, tint: number, n: number) => {
      const h = h1 - h0;
      m.lathe(x, h0, z, [[0, r + 0.1], [h, r + 0.02], [h, 0]], n, cloth(tint), false);
      m.lathe(x, h0, z, [[h - 0.26, r + 0.04], [h - 0.2, r + 0.17], [h - 0.02, r + 0.15], [h + 0.015, r + 0.05], [h + 0.015, r - 0.1]], n, { ...cloth(tint), solid: false }, false);
    },
    still = [
      // Skirts, with a hem to each that hangs a little proud.
      m.part(() => {
        HEMS.forEach(([r, y], i) => layer(0, 0, i ? HEMS[i - 1][1] : 0, y, r, [0x7f98b8, 0x93abc6, 0x7f98b8, 0xf0ebe0][i], 22));
      }, true),
      m.part(() => {
        // What she has on over it: a bodice, and a shawl that comes down over each arm in three laps, like the skirt, on to the skirt, so that there is no going under it.
        m.lathe(0, LAP - 0.1, -1.6, [[0, 2], [2, 1.75], [4.2, 1.85], [4.9, 1.5], [5.3, 0.7]], 16, cloth(0xa87a88), false);
        for (const s of [-1, 1]) STEPS.forEach(([x, top, z], i) => layer(s * x, z, HEMS[2][1] - 0.1, top, 1.08 + i * 0.05, [0xa87a88, 0xd8a684, 0xe8bc94][i], 14));
        m.lathe(0, 11.2, -1.6, [[0, 1.5], [0.5, 1.1], [0.9, 0.75]], 14, cloth(0xe8bc94), false);
      }, true),
      // One hand in her lap, palm up. The other belongs there as well.
      m.part(() => {
        m.lathe(-0.75, 0, 1.9, [[0, 0.55], [0.3, 0.85], [0.9, 0.8], [1.1, 0.5], [1.1, 0]], 12, skin);
        for (let i = 0; i < 4; i++) m.bar([-0.2 + i * -0.34, 0.6, 2.4], [-0.1 + i * -0.36, 0.9, 3.2 - Math.abs(i - 1.4) * 0.14], 0.2, skin, 7, 0.17);
      }),
      // The board, and the foot that has held it down.
      m.part(() => {
        m.box(-1.8, 0, 8, 3, 0.35, 4.6, iron);
        m.box(1.9, 0, 8, 3, 0.35, 4.6, iron);
        m.bar([-1.7, 1.2, 5.2], [-1.8, 0.95, 7], 0.62, { ...shoe, solid: 'cloth' }, 9, 0.6);
        m.bar([-1.8, 1, 6.9], [-1.8, 0.85, 9.3], 0.72, { ...shoe, solid: 'cloth' }, 10, 0.56);
        m.lathe(-1.8, 1.42, 8.9, [[0, 0.2], [0.18, 0.34], [0.4, 0.28], [0.5, 0]], 9, white);
      }, true),
    ],
    head = piece(m, () => {
      m.lathe(0, 0, 0, [[0, 0.5], [0.35, 1.05], [1, 1.32], [1.75, 1.2], [2.35, 0.7], [2.5, 0]], 16, skin);
      // A bun, a parting, two ears, one with a finger's width of cotton in it.
      m.lathe(0, 0.95, -0.16, [[0, 1.4], [0.8, 1.36], [1.45, 0.85], [1.65, 0]], 16, white, false);
      m.lathe(0, 2.35, -0.7, [[0, 0.5], [0.35, 0.72], [0.8, 0.5], [0.95, 0]], 12, white);
      for (const s of [-1, 1]) {
        m.box(s * 1.36, 0.8, 0, 0.22, 0.72, 0.5, skin);
        // Round eyes, and a brow to each.
        m.lathe(s * 0.47, 1.12, 1, [[0, 0], [0.05, 0.17], [0.2, 0.26], [0.35, 0.17], [0.4, 0]], 10, { ...skin, tint: 0xfbf6ea, glow: 0.25 });
        m.box(s * 0.47, 1.6, 1.08, 0.5, 0.09, 0.2, { ...white, tint: 0xc8c4bc });
      }
      m.box(-1.5, 1.02, 0.05, 0.2, 0.26, 0.26, white);
      m.bar([0, 1.1, 1.18], [0, 0.78, 1.46], 0.2, skin, 7, 0.24);
      m.box(0, 0.42, 1.12, 0.5, 0.06, 0.14, { ...skin, tint: 0x8a4a4a });
    }),
    eyes = piece(m, () => {
      for (const s of [-1, 1]) m.lathe(s * 0.47, 1.2, 1.15, [[0, 0], [0.03, 0.09], [0.12, 0.14], [0.21, 0.09], [0.24, 0]], 8, { ...skin, tint: 0x2c3440 });
    }),
    // Holding her breath: two cheeks.
    cheeks = piece(m, () => {
      for (const s of [-1, 1]) m.lathe(s * 0.72, 0.28, 0.72, [[0, 0], [0.08, 0.34], [0.36, 0.5], [0.64, 0.34], [0.72, 0]], 10, { ...skin, tint: 0xe0a094 });
    }),
    foot = piece(m, () => {
      m.bar([0, 0.65, -1.1], [0, 0.5, 1.3], 0.72, shoe, 10, 0.56);
      m.lathe(0, 1.07, 0.9, [[0, 0.2], [0.18, 0.34], [0.4, 0.28], [0.5, 0]], 9, white);
      m.bar([0, 0.8, -1.1], [0, 1.5, -3.2], 0.6, white, 9, 0.62);
    }),
    hand = piece(m, () => {
      m.lathe(0, 0, 0, [[0, 0.5], [0.2, 0.82], [0.55, 0.84], [0.8, 0.5], [0.8, 0]], 12, skin);
      for (let i = 0; i < 4; i++) m.bar([-0.6 + i * 0.4, 0.4, 0.6], [-0.62 + i * 0.41, 0.28, 1.65 - Math.abs(i - 1.4) * 0.14], 0.2, skin, 7, 0.17);
      m.bar([0.7, 0.4, -0.1], [1.35, 0.35, 0.5], 0.21, skin, 7, 0.18);
    }),
    sleeve = piece(m, () => m.bar([0, 0, 0], [0, 0, 1], 0.62, { ...cloth(0xa87a88), solid: false }, 9, 0.42)),
    all = [head, eyes, cheeks, foot, hand, sleeve],
    elbow = new T.Vector3(),
    wrist = new T.Vector3();
  for (const q of still) {
    m.place(q, 0, 0, 0);
    q.node.position.copy(at);
    q.node.rotation.set(0, yaw, 0);
    q.node.updateMatrixWorld(true);
  }
  // One can't be shown through by the camera: she is what one is climbing.
  for (const q of still) q.skin.uniforms.uThin.value = 0;
  still[2].node.position.y += LAP - 0.3;
  return {
    still,
    head,
    /** What she is known by. */
    likes: [head, eyes, cheeks],
    /** The middle of her face. */
    face: (o: V3) => o.set(0, 1.05, 0.9).applyMatrix4(head.node.matrixWorld),
    foot,
    hand,
    /** `lift`: her left foot. `h`: where her right hand is, in the world, and which way its fingers point. `look`: where her eyes go, -1 to 1. */
    pose(lift: number, h: V3, turn: number, nod: number, shake: number, puff: number, look = 0) {
      put(head.node, at, yaw, 0, 11.9 + nod * -0.2, -1.4, nod, shake, 0);
      eyes.node.quaternion.copy(head.node.quaternion);
      eyes.node.position.set(look * 0.13, 0, 0).applyQuaternion(head.node.quaternion).add(head.node.position);
      cheeks.node.position.copy(head.node.position);
      cheeks.node.quaternion.copy(head.node.quaternion);
      cheeks.node.scale.set(1, 1, 0.8 + puff * 0.25);
      put(foot.node, at, yaw, 1.9, 0.35 + lift, 8, -Math.min(0.35, lift * 0.12));
      hand.node.position.copy(h);
      hand.node.rotation.set(0, turn, 0);
      hand.node.scale.set(1.12, 0.62, 1.12);
      put(sleeve.node, at, yaw, 2.5, 9.2, -0.2);
      elbow.copy(sleeve.node.position);
      wrist.copy(h).sub(elbow);
      const long = wrist.length();
      sleeve.node.quaternion.setFromUnitVectors(FORE, wrist.normalize());
      sleeve.node.scale.set(1, 1, long);
    },
    dispose() {
      away(...all);
      for (const q of still) {
        q.node.removeFromParent();
        if (q.mover) ring.game.solids.removeMover(q.mover);
      }
    },
  };
}
const FORE = new T.Vector3(0, 0, 1);

function make(f: Fight): Body {
  const { ring, game } = f,
    seat = middle(ring, 'treadler'),
    she = woman(ring, seat.at, seat.yaw),
    wave = new Wave(ring.m, warn),
    ripple = ripples(ring.m),
    rock = piece(ring.m, () => m3(ring)),
    s = Math.sin(seat.yaw),
    c = Math.cos(seat.yaw),
    /** A place in her frame. */
    of = (o: V3, side: number, up: number, on: number) => o.set(seat.at.x + side * c + on * s, seat.at.y + up, seat.at.z - side * s + on * c),
    face = new T.Object3D(),
    palm = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3();
  let lift = 0,
    nod = 0,
    shake = 0,
    puff = 0,
    turn = 0,
    eyes = 0,
    time = 0,
    by = 0,
    level = 0,
    first = true,
    said = 0,
    dur0 = 0;
  const knuckles = new T.Object3D(),
    // What she has been breathing. It is kept in her shawl.
    breath: Zone = { kind: 'air', box: new T.Box3().setFromCenterAndSize(of(new T.Vector3(), 1.9, EAR + 1.4, -1.6), new T.Vector3(3, 2.8, 3)), on: true };
  game.solids.zones.push(breath);
  game.scene.add(face, knuckles);
  /** How high the hero has got, as the number of the step they are on. 0 the floor. */
  const stepOf = (y: number) => {
    const up = y - seat.at.y;
    let n = 0;
    for (const [, top] of HEMS) if (up > top - 0.35) n++;
    for (const [, top] of STEPS) if (up > top - 0.35) n++;
    return n;
  };
  const core = f.part({
    name: 'face',
    on: face,
    radius: 1.5,
    height: 2.6,
    lock: true,
    // Nothing one does to her with a stick is anything to her.
    soft: () => 0,
    struck() {
      if (game.time - said > 6) (said = game.time), f.voice?.says('seen');
      return 'clink';
    },
  });
  f.part({ name: 'hand', on: knuckles, radius: 1.1, height: 1.6, live: () => f.id === 'pat' && f.stage === 'warn', soft: () => 0 });
  core.skin = she.head.skin;
  core.focus = (o) => (f.stage === 'talks' ? she.face(o) : o.copy(face.position));
  core.face = 1.7;
  ring.off(likeness(game, () => core, she.likes));

  return {
    core,
    climb(o) {
      const p = f.hero.pos,
        n = stepOf(p.y);
      if (n < HEMS.length) {
        // Straight in from here, on the side that is towards the front. On to her lap only from the front: to either side of that is an arm.
        const x = p.x - seat.at.x,
          z = p.z - seat.at.z,
          at = x * c - z * s,
          side = clamp(at, -6, 6),
          on = Math.max(1.5, x * s + z * c),
          d = Math.hypot(side, on),
          r = HEMS[n][0] - 0.55;
        if (n === 3) return Math.abs(at) > 1.3 ? of(o, Math.sign(at) * 1.1, HEMS[2][1], 3.35) : of(o, clamp(at, -0.7, 0.7), HEMS[3][1], 2.3);
        return of(o, (side / d) * r, HEMS[n][1], (on / d) * r);
      }
      const k = n - HEMS.length;
      // From the lap: over to her left arm first.
      if (k < STEPS.length) return of(o, STEPS[k][0], STEPS[k][1], STEPS[k][2]);
      return of(o, 1.6, EAR, -1.2);
    },
    next() {
      const n = stepOf(f.hero.pos.y),
        there = n === 0 ? ['stamp', 'draw', 'stones'] : n >= TOP ? ['shrug', 'pat', 'stones'] : f.phase === 0 ? ['flap', 'puff', 'stones'] : n >= HEMS.length ? ['pat', 'brush', 'puff'] : ['brush', 'puff', 'flap', 'pat'],
        could = there.filter((id) => f.now.moves[id]),
        fit = could.filter((id) => id !== f.id);
      const list = fit.length ? fit : could.length ? could : ['stamp'];
      return list[Math.floor(f.rand() * list.length)];
    },
    warns(id) {
      // The floor of a blow is whatever the hero is standing on.
      const n = stepOf(f.hero.pos.y),
        tops = [0, ...HEMS.map((h) => h[1]), ...STEPS.map((q) => q[1])];
      f.floor = seat.at.y + (id === 'stamp' || id === 'draw' ? 0 : tops[n]);
      if (id === 'stamp' || id === 'draw') (of(f.at, 1.9, 0, 8.2), f.voice?.says('stamp'));
      else if (id === 'shrug') of(f.at, 0, 0, -1.6);
      else f.at.copy(seat.at);
      f.yaw = f.way = Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z);
      by = f.rand() < 0.5 ? 1 : -1;
    },
    lands(id) {
      if (id === 'stamp' || id === 'draw') {
        f.shake(0.8);
        game.fx.burst('dust', f.at, { count: 30, speed: 7 });
        game.sound.play('door.shutter-down', f.at, { pitch: 0.5 });
      } else if (id === 'stones') {
        game.fx.burst('dust', f.aim, { count: 14, speed: 4 });
        f.shake(0.3, f.aim);
      } else if (id === 'pat') f.shake(0.3, f.aim);
    },
    turns(phase) {
      f.voice?.says(phase === 1 ? 'half' : 'low');
      if (f.hero.pos.y < seat.at.y + 1) return;
      // Smooths her skirt, and everything that was on it is on the floor. Or shrugs, and it is in her lap.
      if (phase === 1) f.hero.launch(v.set(f.hero.pos.x - seat.at.x, 0, f.hero.pos.z - seat.at.z).normalize().multiplyScalar(9).setY(4).clone());
      else f.hero.launch(of(v, 0.4, 0, 2.6).sub(f.hero.pos).setY(0).normalize().multiplyScalar(5).setY(2.5).clone());
    },
    update(dt) {
      time += dt;
      const { stage, id, k, t, dur } = f,
        warn = stage === 'warn',
        blow = stage === 'blow',
        spent = stage === 'spent',
        busy = warn || blow,
        p = ease(clamp(k * 1.4)),
        p0 = f.hero.pos,
        dead = /ends|over|settles/.test(stage);

      /* how far up, which is all that counts */
      const n = stepOf(p0.y),
        near = Math.hypot(p0.x - seat.at.x, p0.z - seat.at.z) < 7.5;
      if (f.on && f.hero.grounded && near && n !== level) level = n;
      if (f.on && near && f.hero.grounded) {
        const total = f.now.hp,
          done = f.phase === 0 ? n / HEMS.length : Math.max(0, n - HEMS.length) / STEPS.length,
          left = total * (1 - clamp(done));
        if (f.phase === 2) {
          // Said straight into it, as long as you can stay.
          if (n >= TOP && f.hp - (total * dt) / LISTEN <= 1) {
            // Whoever films her, and draws her beside her words, has to know where her face is: ahead of her, not at whoever sits at her ear.
            f.yaw = core.yaw = seat.yaw + ASIDE;
            f.hear();
          } else if (n >= TOP) f.wound((total * dt) / LISTEN);
        } else if (done >= 1) f.wound(9999);
        else if (left < f.hp - 1) f.wound(f.hp - Math.max(1, left));
      }

      if (f.on && f.hero.move === 'swim' && Math.hypot(p0.x - seat.at.x, p0.z - seat.at.z) < 13) {
        // Anything that floats goes where the water goes, and that is not towards her.
        w.set(p0.x - seat.at.x, 0, p0.z - seat.at.z).normalize();
        palm.set(w.z, 0, -w.x).multiplyScalar(0.6).add(w).multiplyScalar(5.4 * dt);
        game.solids.move(p0, palm, f.hero.radius, f.hero.height);
        if (f.rand() < dt * 20) game.fx.streaks(v.copy(p0).setY(p0.y + f.rand()), w.clone(), 2, 0xcfe6de);
      }
      if (f.on && f.rand() < dt * 5) game.fx.burst('splash', of(v, 1.9 + (f.rand() - 0.5) * 1.4, EAR + 0.6 + f.rand(), -1.6), { count: 1, speed: 0.6 });
      let up = 0,
        fast = 6,
        tn = 0.12,
        ts = 0,
        tp = 1 + 0.12 * Math.sin(time * 1.1);
      // Where her hand is when it has nothing to do: in her lap, with the other.
      of(v, 0.95, LAP + 0.1, 2);
      let ht = seat.yaw - 0.9;
      if (id === 'stamp' && (busy || spent)) {
        up = warn ? 2.7 * p : 0;
        fast = blow ? 60 : 6;
        tn = 0.25;
      } else if (id === 'draw' && (busy || spent)) {
        up = warn ? 3.7 * ease(clamp(k * 1.15)) : 0;
        fast = blow ? 60 : 5;
        tn = 0.25;
        if (warn && f.rand() < dt * 40) {
          const a = f.rand() * 6.28,
            r = 4 + f.rand() * 7;
          game.fx.streaks(w.set(f.at.x + Math.sin(a) * r, seat.at.y + 0.3 + f.rand(), f.at.z + Math.cos(a) * r), palm.set(-Math.sin(a), 0, -Math.cos(a)).clone(), 2, 0xcfe6de);
        }
      } else if (id === 'pat' && (busy || spent)) {
        // She has felt something. The hand comes up, and thinks, and comes down flat where it was.
        const go = clamp((t - (dur - 0.3)) / 0.3);
        v.copy(f.aim).y = f.floor + (warn ? mix(3.6 * p, 0.5, go * go) : blow ? 0.05 : 0.05 + 1.8 * k);
        ht = f.way + Math.PI;
        if (warn) f.omen(f.aim, mix(0.5, 1.3, p), k);
        tn = 0.45;
        fast = 14;
      } else if (id === 'brush' && busy) {
        const a = f.way + (((warn ? 100 * p : mix(100, -100, k)) * Math.PI) / 180) * 1;
        v.set(seat.at.x + Math.sin(a) * 4, f.floor + 0.12, seat.at.z + Math.cos(a) * 4);
        ht = a;
        tn = 0.4;
        fast = blow ? 60 : 9;
      } else if (id === 'puff' && (busy || spent)) {
        tp = warn ? 1 + 1.8 * p : blow ? 0.2 : 0.6;
        tn = 0.55;
        fast = 12;
        if (blow && f.rand() < dt * 70) game.fx.streaks(w.copy(face.position), palm.copy(p0).sub(face.position).normalize().clone(), 3, 0xe6f4ee);
      }
      if (id === 'shrug' && busy) tn = warn ? 0.1 + 0.06 * Math.sin(time * 30) * p : 0.5;
      if (id === 'flap' && busy && warn && f.rand() < dt * 30) game.fx.burst('lint', w.copy(p0).add(palm.set((f.rand() - 0.5) * 3, 0.1, (f.rand() - 0.5) * 3)), { count: 1, speed: 1 });
      if (stage === 'turns') [ts, tn] = [0.22 * Math.sin(time * 5) * (1 - k), 0.4];
      if (dead) [tn, ts, tp] = [0.2, ASIDE, stage === 'settles' ? 1.6 * (1 - k) : 0];
      if (stage === 'talks') [ts, tn] = [ASIDE, 0.25];
      // She looks at whatever it is, as well as she can.
      if (f.on && !ts) ts = clamp(Math.atan2((p0.x - seat.at.x) * c - (p0.z - seat.at.z) * s, Math.max(1, (p0.x - seat.at.x) * s + (p0.z - seat.at.z) * c)) * 0.4, -0.5, 0.5);
      if (first) palm.copy(v), hand.copy(v);
      first = false;
      lift += (up - lift) * damp(blow ? 60 : fast, dt);
      hand.lerp(v, damp(id === 'brush' && blow ? 70 : id === 'pat' && busy ? 26 : 5, dt));
      turn = ht;
      nod += (tn - nod) * damp(3, dt);
      shake += (ts - shake) * damp(3.4, dt);
      puff += (tp - puff) * damp(fast, dt);
      // While she is being told she looks to one side, and then to the other. Otherwise at whoever it is.
      eyes += ((stage === 'talks' ? Math.sin(time * 1.5) * 1.6 : f.on ? shake * 2 : 0) - eyes) * damp(7, dt);
      she.pose(lift, hand, turn, nod, shake, puff, clamp(eyes, -1, 1));
      face.position.copy(she.head.node.position).y += 1.2;
      face.updateMatrixWorld();
      knuckles.position.copy(hand).y += 0.4;
      knuckles.updateMatrixWorld();

      const falls = id === 'stones' && busy;
      rock.node.visible = falls || (id === 'stones' && spent && k < 0.5);
      if (falls) {
        const g = warn ? clamp((t - (dur - 0.55)) / 0.55) : 1;
        rock.node.position.copy(f.aim).setY(f.floor + 0.4 + 15 * (1 - g * g));
        rock.node.rotation.set(g * 3, 1, g * 2);
        f.omen(f.aim, mix(0.5, 1.6, p), k);
        if (warn && f.rand() < dt * 24) game.fx.burst('dust', w.copy(f.aim).setY(f.floor + 2.5 + f.rand() * 2), { count: 1, speed: 0.6 });
      }
      const d0 = blow && (id === 'stamp' || id === 'flap' || id === 'shrug') ? f.move.danger[0] : null;
      if (d0 && d0.kind === 'ring') wave.set(w.copy(f.at).setY(f.floor), mix(d0.from, d0.to, k), d0.high);
      else if (id === 'stamp' && warn && t > dur - 0.4) {
        // It has begun under the slipper before that is down.
        const g = clamp((t - dur + 0.4) / 0.4);
        wave.set(w.copy(f.at).setY(f.floor), mix(0.8, 2.4, g), 0.6 * g);
      } else wave.hide();
      // They run on until the ridge has gone by whoever it is meant for.
      const on = warn ? t : dur0 + t;
      if (warn) dur0 = dur;
      ripple.node.visible = id === 'stamp' && (warn ? k > 0.12 : d0?.kind === 'ring' && mix(d0.from, d0.to, k) < Math.hypot(p0.x - f.at.x, p0.z - f.at.z));
      if (ripple.node.visible) {
        const g = NEXT ** ((on * 1.6) % 1);
        ripple.node.position.copy(f.at).setY(seat.at.y + 0.03);
        ripple.node.scale.set(g, warn ? 0.05 + 0.17 * k : 0.24, g);
      }
      void by;
    },
    reset() {
      f.floor = seat.at.y;
      of(f.at, 1.9, 0, 8.2);
      f.yaw = f.way = seat.yaw;
      level = 0;
      lift = shake = 0;
      first = true;
    },
    dispose() {
      she.dispose();
      away(rock, ripple);
      wave.dispose();
      face.removeFromParent();
      knuckles.removeFromParent();
      if (game.solids.zones.includes(breath)) game.solids.zones.splice(game.solids.zones.indexOf(breath), 1);
    },
  };
}
const hand = new T.Vector3();
const m3 = ({ m }: Ring) => {
  m.lathe(0, 0, 0, [[-0.7, 0.3], [-0.45, 0.75], [0.1, 0.9], [0.55, 0.6], [0.75, 0]], 7, stone);
};

const stones = { does: 'It shakes something loose from the roof, and it comes down where you are.', active: 0.14, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'aim' as const, r: 1, high: 3 }], answers: ['away' as const] },
  // Slow enough to be seen coming by somebody who has it behind them: it is past the camera half a second before it is at their heels.
  stamp = { active: 1.75, harm: 1 as const, danger: [{ kind: 'ring' as const, on: 'it' as const, from: 2.4, to: 24, thick: 0.5, high: 0.8 }], answers: ['jump' as const], far: 24 },
  draw = { active: 0.2, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'it' as const, r: 3.2, high: 4 }], answers: ['away' as const], pulls: 1, far: 5 },
  puff = { active: 0.4, harm: 1 as const, sure: 0.9, danger: [{ kind: 'lane' as const, long: 8, wide: 1.8, high: 4 }], answers: ['behind' as const, 'away' as const], far: 8 },
  flap = { active: 0.6, harm: 1 as const, danger: [{ kind: 'ring' as const, on: 'it' as const, from: 0, to: 8, thick: 0.5, high: 0.55 }], answers: ['jump' as const], far: 8 },
  pat = { active: 0.16, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'aim' as const, r: 0.75, high: 2.4 }], answers: ['beat' as const, 'away' as const], beat: 0.32 },
  brush = { active: 0.6, harm: 1 as const, danger: [{ kind: 'sweep' as const, long: 7, from: 100, to: -100, thick: 0.9, low: 0, high: 0.8 }], answers: ['jump' as const], far: 7 };
const plan: BossPlan = {
  id: 'treadler',
  name: 'The Treadler',
  flag: '#treadler',
  wants: 'She has held the last step down for eleven generations and she is not going to stop now because something has got on to her skirt.',
  owns: ['plumb'],
  legs: under,
  eager: ['stamp', 'flap', 'brush', 'puff', 'shrug'],
  level: 40,
  wakes: 2.6,
  turns: 1,
  keeps: 24,
  ends: 3,
  palette: 'treadles',
  phases: [
    {
      says: 'She stamps, to keep things off the floor.',
      hp: 200,
      rest: 1.6,
      moves: {
        stamp: { ...stamp, does: 'The slipper goes up, and comes down, and the water that was under it goes out along the floor in a ridge.', tell: 1.4, recover: 0.9 },
        draw: { ...draw, does: 'It goes up further, and the water runs in under it, with you, and then it comes down.', tell: 2.0, recover: 1.6 },
        stones: { ...stones, tell: 1.6, sure: 0.9, recover: 1 },
        flap: { ...flap, does: 'Shakes out her skirt, with you on it.', tell: 1.2, recover: 1.1 },
        puff: { ...puff, does: 'Lets out a very little breath, at you. Go round the side of her.', tell: 1.3, recover: 1.1 },
      },
    },
    {
      says: 'Something is on her. She brushes it off, as you would a wasp.',
      hp: 200,
      rest: 1.4,
      moves: {
        pat: { ...pat, does: 'The hand comes up, and thinks, and comes down flat on you. Rap it on the knuckles and it goes away.', tell: 1.45, sure: 0.6, recover: 1.2 },
        brush: { ...brush, does: 'Brushes her lap, all the way round in front.', tell: 1.25, recover: 1.1 },
        puff: { ...puff, does: 'Another breath. She can\'t have many.', tell: 1.2, recover: 1.1 },
        stamp: { ...stamp, does: 'If you are down there again.', tell: 1.3, recover: 0.8 },
        flap: { ...flap, does: 'As before, sooner.', tell: 1.1, recover: 1 },
      },
    },
    {
      says: 'You are at her good ear, and it tickles.',
      hp: 200,
      rest: 1.4,
      moves: {
        shrug: { does: 'Shrugs. It goes from her neck to the end of her shoulder.', tell: 1.2, active: 0.4, recover: 1.1, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 0, to: 5, thick: 0.5, high: 0.6 }], answers: ['jump'], far: 5 },
        pat: { ...pat, does: 'The hand comes up to see what it is.', tell: 1.45, sure: 0.6, recover: 1.2 },
        stones: { ...stones, tell: 1.6, sure: 0.9, recover: 1 },
        brush: { ...brush, does: 'If you are in her lap again.', tell: 1.2, recover: 1.1 },
        stamp: { ...stamp, does: 'If you are down there again.', tell: 1.2, recover: 0.8 },
      },
    },
  ],
  make: async (f) => make(f),
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'algaetile', tint: 0xa8b4a8, cell: 6 });
    m.zone('water', 0, 0, -0.6, 44, 23, 42, { color: 0x4f8a80 });
    for (const [x, z] of [[-17, 7], [17, 7], [-17, -14], [17, -14]]) {
      m.zone('air', x, 0, z, 2.6, 7, 2.6);
      m.lathe(x, 0, z, [[0, 0.5], [0.12, 0.42], [0.16, 0.2]], 10, { ...iron, tint: 0xe9b84a });
      for (let i = 0; i < 11; i++) m.lathe(x + Math.sin(i * 2.1) * 0.3, 0.5 + i * 0.6, z + Math.cos(i * 1.7) * 0.3, [[0, 0], [0.06, 0.07], [0.12, 0]], 6, foam);
    }
    mark('treadler', 0, 0, -11, 0);
  },
  /** Both feet up on the board, and her breath let out. */
  after(r) {
    const { at, yaw } = middle(r, 'treadler'),
      she = woman(r, at, yaw),
      h = new T.Vector3(at.x + 0.95 * Math.cos(yaw) + 2 * Math.sin(yaw), at.y + LAP + 0.1, at.z - 0.95 * Math.sin(yaw) + 2 * Math.cos(yaw));
    let t = 0;
    r.off(() => she.dispose());
    r.off(likeness(r.game, () => e, she.likes));
    const e: Entity = r.add({
      ...(thing('scenery', new T.Group(), [], at.clone()) as Entity),
      name: 'treadler',
      yaw,
      face: 1.7,
      focus: (o) => she.face(o),
      radius: 6.4,
      height: 14,
      update(dt: number) {
        t += dt;
        she.pose(0.5, h, yaw - 0.9, 0.3 + 0.03 * Math.sin(t * 0.7), 0.05 * Math.sin(t * 0.3), 0.1 * Math.sin(t * 0.7), 0.7 * Math.sin(t * 0.23));
      },
    });
    return e;
  },
};
export default plan;
