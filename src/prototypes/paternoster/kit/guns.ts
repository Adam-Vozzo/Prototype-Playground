/**
 * Shoulder-mounted things that throw other things. Origin at the swivel, barrel along +Z.
 *
 * The rivet gun is the yardstick: ×1, 3.2 a second, 24 rounds. Slower throwers hit harder or wider, and a full load is
 * always worth roughly the same number of rivets. GunSpec has no room for behaviour, so a gun dresses its own shots in
 * the trait's shoot hook and steers them in tick.
 */
import * as THREE from 'three';
import { dist, Spring, wrapAngle, yawOf } from '../core/math';
import type { Game, ItemDef, KitMotion, Shot, Spot } from '../core/types';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { ALONG_X, ALONG_Z, C, Clock, Dangle, dress, group, knock, put, thrown, tumble, useStage } from './held';

/** Swivel post and plate: every gun sits on the same bright bracket. */
const mount = (h = 0.08): Shape =>
  new Shape().box(0.2, 0.05, 0.22, { at: [0, 0.0, 0], color: C.yellow, tile: 'steel' }).cyl(0.05, 0.075, h, { at: [0, h / 2 + 0.02, 0], color: C.dark, tile: 'steel', sides: 5 });

/** Everything above the swivel kicks back when it fires. */
class Kick {
  private s = new Spring(0, 320, 15);
  private was = 0;
  readonly o: THREE.Group;
  constructor(
    parts: THREE.Object3D[],
    private back = 0.16,
    private up = 0.25,
  ) {
    this.o = new THREE.Group().add(...parts);
  }
  step(dt: number, m: KitMotion): void {
    if (m.shoot > this.was + 0.05) this.s.kick(14);
    this.was = m.shoot;
    const x = this.s.step(0, dt);
    this.o.position.z = -x * this.back;
    this.o.rotation.x = -x * this.up;
  }
}

// State a trait shares with its model.
/** Handsets out on their cords right now. */
const line = { out: 0 };
const flareLamp = 0xff7a4a;
const hoseShort = new Clock();

/** Live shots of one kind. No allocation: call from tick. */
const each = (g: Game, kind: string, fn: (s: Shot, o: THREE.Object3D) => void): void => {
  for (const s of g.shots) if (!s.dead && s.object?.name === kind) fn(s, s.object);
};

// ───────────── projectiles, larger than life ─────────────

const rivet = thrown('rivet', [
  () => new Shape().cyl(0.055, 0.055, 0.34, { rot: ALONG_Z, color: C.hot, glow: 1, tile: 'plain', sides: 5 }).ball(0.12, { at: [0, 0, 0.18], cut: 0.5, rot: ALONG_Z, seg: 6, color: 0xffd27a, glow: 1, tile: 'plain' }),
]);
const letter = thrown('letter', [() => new Shape().box(0.44, 0.035, 0.3, { color: C.white, glow: 0.45, tile: 'plain' }).box(0.11, 0.045, 0.1, { at: [0.13, 0, 0.07], color: C.red, glow: 0.4 }).box(0.24, 0.045, 0.03, { at: [-0.05, 0, -0.04], color: C.navy, glow: 0.3 })], tumble(2.2));
const bulb = thrown('bulb', [() => new Shape().ball(0.2, { color: C.lamp, glow: 1, tile: 'plain', seg: 7 }).cyl(0.13, 0.09, 0.1, { at: [0, -0.2, 0], color: 0xffe9b0, glow: 0.9, tile: 'plain', sides: 6 }).cyl(0.09, 0.07, 0.13, { at: [0, -0.3, 0], color: C.brass, sides: 6 })], tumble(1.4));
const plate = thrown('plate', [() => new Shape().cyl(0.3, 0.17, 0.055, { color: C.white, glow: 0.45, tile: 'plain', sides: 9 }).cyl(0.2, 0.2, 0.012, { at: [0, 0.03, 0], color: C.chalk, glow: 0.4, tile: 'plain', sides: 9 }).cyl(0.13, 0.13, 0.012, { at: [0, 0.037, 0], color: C.white, glow: 0.45, tile: 'plain', sides: 7 })]);
const broomHead = thrown('broomhead', [
  () => {
    const s = new Shape().box(0.95, 0.12, 0.15, { color: C.red, glow: 0.3, tile: 'plank' });
    for (let i = 0; i < 5; i++) s.box(0.15, 0.13, 0.24, { at: [-0.38 + i * 0.19, -0.02, 0.18], color: C.pale, glow: 0.25, tile: 'fur', taper: [0.8, 1] });
    return s;
  },
]);
const hotPipe = thrown('hotpipe', [
  () => new Shape().bar([0, 0, -0.38], [0, 0, 0.2], 0.095, { color: 0xff8a34, glow: 1, tile: 'plain', sides: 6 }).bar([0, 0, 0.18], [0.24, 0, 0.3], 0.095, { color: 0xffb054, glow: 1, tile: 'plain', sides: 6 }).cyl(0.13, 0.13, 0.09, { at: [0, 0, -0.36], rot: ALONG_Z, color: C.iron, glow: 0.3, sides: 6 }).cyl(0.13, 0.13, 0.09, { at: [0, 0, 0.12], rot: ALONG_Z, color: C.iron, glow: 0.3, sides: 6 }),
], tumble(3.2, 'z'));
const handsetShape = (): Shape =>
  new Shape()
    .box(0.52, 0.09, 0.1, { at: [0, 0.07, 0], color: C.cream, glow: 0.3, tile: 'plain' })
    .cyl(0.1, 0.13, 0.13, { at: [-0.24, -0.02, 0], color: C.cream, glow: 0.3, tile: 'plain', sides: 7 })
    .cyl(0.1, 0.13, 0.13, { at: [0.24, -0.02, 0], color: C.cream, glow: 0.3, tile: 'plain', sides: 7 });
const handset = thrown('handset', [handsetShape, () => new Shape().box(0.06, 0.06, 1, { at: [0, 0, 0.5], color: C.oxblood, glow: 0.35, tile: 'cable' })], ([h], m) => (h.rotation.y = m * 1.3));
const steam = thrown('steam', [() => new Shape().lump(0.24, { color: 0xe6eeee, glow: 0.75, tile: 'plain' }).lump(0.18, { at: [0.12, 0.08, -0.2], color: 0xd2dfe0, glow: 0.6, tile: 'plain' }).lump(0.15, { at: [-0.14, 0.02, -0.24], color: 0xc4d4d8, glow: 0.5, tile: 'plain' })], tumble(1.1, 'z'));
const water = thrown('water', [() => new Shape().lump(0.13, { scale: [1, 1, 2.4], color: 0xa8d4e4, glow: 0.7, tile: 'plain' }).lump(0.07, { at: [0.06, 0.05, -0.34], color: 0xd8f0f6, glow: 0.8, tile: 'plain' })]);
const flare = thrown('flare', [() => new Shape().lump(0.2, { color: 0xffd8a0, glow: 1, tile: 'plain' }).cone(0.17, 0.5, { at: [0, 0, -0.34], rot: [-Math.PI / 2, 0, 0], color: 0xff6a3a, glow: 1, tile: 'plain', sides: 5 })]);
const BALLS = [
  [C.red, C.cream],
  [C.yellow, C.navy],
  [C.chalk, C.cream],
] as const;
/** Two-tone, so you can see it roll. */
const ball = (r: number, i: number, glow = 0, seg = 7): Shape =>
  new Shape().ball(r, { color: BALLS[i][0], glow, tile: 'plain', seg }).cyl(r * 1.03, r * 1.03, r * 0.5, { color: BALLS[i][1], glow, tile: 'plain', sides: seg, open: true });
const football = thrown('football', [() => ball(0.27, 0, 0.5)], tumble(3));
const mothBody = (): Shape => new Shape().ball(0.075, { scale: [1, 1, 2.4], color: 0xb59a72, glow: 0.6, tile: 'plain', seg: 5 }).slab([[-0.12, 0.32], [0, 0.14], [0.12, 0.32], [0, 0.18]], 0.015, { at: [0, 0.05, 0], rot: [Math.PI / 2, 0, 0], color: C.pale, glow: 0.6 });
const mothWing = (k: number) => (): Shape => new Shape().slab(k > 0 ? [[0.02, -0.1], [0.3, -0.24], [0.42, 0.02], [0.4, 0.22], [0.02, 0.12]] : [[-0.02, 0.12], [-0.4, 0.22], [-0.42, 0.02], [-0.3, -0.24], [-0.02, -0.1]], 0.02, { rot: [-Math.PI / 2, 0, 0], color: 0xf2e4c0, glow: 0.8, tile: 'plain' }).box(0.09, 0.035, 0.09, { at: [k * 0.27, 0, 0], rot: [0, 0.78, 0], color: C.oxblood, glow: 0.5 });
const moth = thrown('moth', [mothBody, mothWing(1), mothWing(-1)], ([, l, r], m) => {
  l.rotation.z = Math.sin(m * 4.2) * 0.85 + 0.15;
  r.rotation.z = -l.rotation.z;
});

/** Shorthand for the models: remembers the stage for the projectiles. */
const built = (stage: Stage, kick: Kick, extra?: (dt: number, m: KitMotion) => void) => {
  useStage(stage);
  return {
    object: group(kick.o),
    update: (dt: number, m: KitMotion) => {
      kick.step(dt, m);
      extra?.(dt, m);
    },
  };
};

export const GUNS: ItemDef[] = [
  {
    id: 'rivetgun', slot: 'gun', name: 'Rivet gun', grade: 'issue', blurb: 'Fastens most problems to the wall behind them.',
    gun: { dmg: 1, rate: 3.2, speed: 22, range: 14, push: 3, max: 24, sound: 'rivet', shot: rivet },
    model: (stage) => {
      const s = mount();
      s.box(0.18, 0.2, 0.36, { at: [0.02, 0.2, 0], color: C.sage, top: 0xa1b49a, tile: 'grime' });
      s.cyl(0.085, 0.085, 0.13, { at: [0.02, 0.2, 0.24], rot: ALONG_Z, color: C.iron, tile: 'steel', sides: 7 });
      // the snap: a dished nose that fits over the rivet head
      s.cyl(0.045, 0.045, 0.22, { at: [0.02, 0.2, 0.38], rot: ALONG_Z, color: C.chrome, tile: 'steel', sides: 6 });
      s.cyl(0.085, 0.05, 0.08, { at: [0.02, 0.2, 0.5], rot: ALONG_Z, color: C.oxblood, tile: 'steel', sides: 6 });
      s.cyl(0.13, 0.07, 0.17, { at: [0.02, 0.38, -0.04], color: C.zinc, tile: 'steel', sides: 6 });
      for (const [x, z] of [[-0.03, -0.02], [0.07, -0.08], [0.04, 0.02]] as const) s.lump(0.045, { at: [x, 0.47, z], color: C.brass });
      s.tube([[0.02, 0.17, -0.17], [0.03, 0.1, -0.32], [-0.04, -0.08, -0.3]], 0.035, { color: C.dark, tile: 'rubber', sides: 4, steps: 4 });
      return built(stage, new Kick([stage.mesh(s)]));
    },
  },
  {
    id: 'pigeonhole', slot: 'gun', name: 'Pigeonhole', grade: 'issue', from: 1, blurb: 'Second post. Third post. All the posts.',
    gun: { dmg: 0.42, rate: 2, speed: 17, count: 5, spread: 32, range: 9, push: 3, max: 15, sound: 'pop', shot: letter },
    trait: { text: 'Five letters at a time, fanned over 32°.' },
    model: (stage) => {
      const s = mount();
      const w = new Shape();
      w.box(0.58, 0.44, 0.3, { color: 0x8a6238, top: C.wood, tile: 'plank' });
      for (let x = 0; x < 3; x++)
        for (let y = 0; y < 2; y++) {
          w.box(0.15, 0.16, 0.03, { at: [-0.18 + x * 0.18, -0.1 + y * 0.2, 0.145], color: 0x2c201a });
          if ((x + y) % 3 !== 1) w.box(0.12, 0.09, 0.14, { at: [-0.18 + x * 0.18, -0.13 + y * 0.2, 0.16], rot: [0.1, 0.1, (x - 1) * 0.15], color: x === 1 ? C.cream : C.white, tile: 'paper' });
        }
      w.box(0.64, 0.05, 0.36, { at: [0, 0.24, 0], color: C.wood, tile: 'plank' });
      w.box(0.26, 0.09, 0.2, { at: [-0.1, 0.31, 0], rot: [0, 0.3, 0], color: C.white, tile: 'paper' }).box(0.28, 0.03, 0.05, { at: [-0.1, 0.36, 0], rot: [0, 0.3, 0], color: C.red });
      const box = put(stage.mesh(w), 0.1, 0.33, 0);
      return built(stage, new Kick([stage.mesh(s), box], 0.12, 0.3), (_dt, m) => {
        box.scale.set(1 + m.shoot * 0.05, 1 - m.shoot * 0.08, 1);
      });
    },
  },
  {
    id: 'bulbmortar', slot: 'gun', name: 'Bulb mortar', grade: 'issue', from: 1, blurb: 'Replaces bulbs in rooms you are not in yet.',
    gun: { dmg: 1.05, rate: 1.6, speed: 12, lob: true, splash: 1.8, range: 11, push: 6, max: 14, sound: 'thump', shot: bulb },
    trait: {
      text: 'Lobbed. Bursts over 1.8 m and dazzles ordinary foes for 0.4 s.',
      hooks: {
        shoot: (g) =>
          dress(g, 'bulb', (s) => {
            s.onLand = (q, at) => {
              q.fx.ring(at.x, at.z, 1.8, C.lamp, 0.25);
              q.fx.burst('glass', at.x, at.y + 0.5, at.z, { power: 0.8, n: 10 });
              q.fx.burst('star', at.x, at.y + 0.8, at.z, { power: 0.5, n: 3 });
              for (const f of q.foesIn(at.x, at.z, 1.8)) if (f.def.role !== 'boss' && !f.promoted) q.afflict(f, 'dizzy', 0.4);
            };
          }),
      },
    },
    model: (stage) => {
      const s = mount();
      const t = new Shape();
      t.cyl(0.2, 0.15, 0.42, { at: [0, 0.18, 0], color: C.navy, top: 0x5b7793, tile: 'grime', sides: 8 });
      t.cyl(0.235, 0.235, 0.07, { at: [0, 0.38, 0], color: C.yellow, tile: 'steel', sides: 8 });
      t.cyl(0.18, 0.18, 0.05, { at: [0, -0.04, 0], color: C.dark, sides: 7 });
      const tube = put(stage.mesh(t), 0.06, 0.16, 0);
      tube.rotation.x = 0.7;
      const b = new Shape().ball(0.19, { color: C.lamp, top: 0xffe8b8, glow: 1, tile: 'plain', seg: 7 }).cyl(0.09, 0.07, 0.12, { at: [0, -0.21, 0], color: C.brass, sides: 6 });
      const next = put(stage.mesh(b), 0, 0.5, 0);
      tube.add(next);
      // spares on a rail
      s.box(0.05, 0.06, 0.42, { at: [0.3, 0.12, -0.04], color: C.iron });
      for (const z of [-0.18, -0.02]) s.ball(0.09, { at: [0.3, 0.24, z], color: 0xe8dcb4, seg: 5, glow: 0.3, tile: 'plain' });
      return built(stage, new Kick([stage.mesh(s), tube], 0.14, 0.35), (dt, m) => {
        const k = m.shoot > 0.2 ? 0.01 : 1;
        next.scale.setScalar(next.scale.x + (k - next.scale.x) * Math.min(1, dt * (k < 1 ? 60 : 9)));
      });
    },
  },
  {
    id: 'platerack', slot: 'gun', name: 'Canteen plate rack', grade: 'issue', from: 1, blurb: 'Lunch is served to the first three in the queue.',
    gun: { dmg: 0.9, rate: 2.8, speed: 18, range: 13, pierce: 2, push: 3, max: 24, sound: 'whirr', shot: plate },
    trait: { text: 'Each plate goes through two foes and into a third.' },
    model: (stage) => {
      const s = mount(0.1);
      s.box(0.4, 0.05, 0.62, { at: [0.08, 0.12, 0.02], color: C.zinc, tile: 'steel' });
      for (const x of [-0.12, 0.28]) s.bar([x, 0.3, -0.28], [x, 0.3, 0.34], 0.025, { color: C.chrome }).bar([x, 0.12, -0.28], [x, 0.3, -0.28], 0.025, { color: C.chrome });
      s.cyl(0.13, 0.13, 0.06, { at: [0.08, 0.15, 0.38], color: C.oxblood, tile: 'rubber', sides: 8 });
      const rack: THREE.Mesh[] = [];
      const dish = new Shape().cyl(0.25, 0.25, 0.045, { rot: ALONG_Z, color: 0x9fa39a, tile: 'enamel', sides: 7 }).cyl(0.18, 0.18, 0.055, { rot: ALONG_Z, color: 0x5f7f98, tile: 'enamel', sides: 4 });
      for (let i = 0; i < 4; i++) {
        const d = put(stage.mesh(dish), 0.08, 0.37, -0.22 + i * 0.15);
        d.rotation.x = -0.28;
        rack.push(d);
      }
      return built(stage, new Kick([stage.mesh(s), ...rack]), (dt, m) => {
        // the rack shuffles up to fill the gap
        rack.forEach((d, i) => {
          d.position.z = -0.22 + i * 0.15 - m.shoot * 0.15;
          d.rotation.x += (-0.28 - m.shoot * 0.2 + Math.sin(m.t * 7 + i) * 0.03 * Math.min(1, m.speed) - d.rotation.x) * Math.min(1, dt * 20);
        });
      });
    },
  },
  {
    id: 'springbroom', slot: 'gun', name: 'Spring-loaded broom', grade: 'issue', from: 1, blurb: 'Sweeps the far end of the corridor from this end.',
    gun: { dmg: 1.25, rate: 1.25, speed: 15, range: 8, pierce: 9, push: 15, max: 14, sound: 'twang', shot: broomHead },
    trait: {
      text: 'Shoves everyone in a path 1.4 m wide.',
      hooks: { shoot: (g) => dress(g, 'broomhead', (s) => ((s.r = 0.7), (s.y = g.hero.y + 0.7))) },
    },
    model: (stage) => {
      const s = mount(0.1);
      s.box(0.13, 0.1, 0.62, { at: [0.05, 0.17, 0.02], color: C.wood, tile: 'plank' });
      s.box(0.26, 0.16, 0.12, { at: [0.05, 0.2, -0.26], color: C.iron, tile: 'steel' });
      const coil = new Shape();
      for (let i = 0; i < 5; i++) coil.cyl(0.095, 0.095, 0.03, { at: [0, 0, 0.05 + i * 0.075], rot: [Math.PI / 2 + 0.2, 0, 0], color: C.chrome, tile: 'steel', sides: 6 });
      const c = put(stage.mesh(coil), 0.05, 0.28, -0.22);
      const h = new Shape().bar([0, 0, -0.42], [0, 0, 0], 0.035, { color: C.pale, tile: 'plank' }).box(0.78, 0.12, 0.13, { color: C.red, tile: 'plank' });
      for (let i = 0; i < 4; i++) h.box(0.16, 0.12, 0.17, { at: [-0.29 + i * 0.193, -0.02, 0.13], color: C.pale, tile: 'fur', taper: [0.8, 1] });
      const head = put(stage.mesh(h), 0.05, 0.28, 0.44);
      let z = 0.44;
      return built(stage, new Kick([stage.mesh(s), c, head], 0.2, 0.15), (dt, m) => {
        // it leaves, then a new one is cranked back in
        z = m.shoot > 0.85 ? -0.12 : z + (0.44 - z) * Math.min(1, dt * 7);
        head.position.z = z;
        c.scale.z = 0.35 + 0.65 * Math.max(0, (z + 0.12) / 0.56);
      });
    },
  },
  {
    id: 'boilerorgan', slot: 'gun', name: 'Hot-pipe organ', grade: 'issue', from: 2, blurb: 'Knows one tune. It is mostly the low notes.',
    gun: { dmg: 2.3, rate: 1.35, speed: 16, range: 12, pierce: 1, push: 9, max: 12, sound: 'thump', shot: hotPipe },
    trait: { text: 'Red-hot pipe: ×2.3, and it carries on through the first foe.' },
    model: (stage) => {
      const s = mount(0.08);
      s.cyl(0.17, 0.17, 0.3, { at: [0.1, 0.24, -0.12], rot: ALONG_Z, color: C.oxblood, top: C.red, tile: 'rust', sides: 8 });
      s.cyl(0.19, 0.19, 0.05, { at: [0.1, 0.24, 0.02], rot: ALONG_Z, color: C.yellow, tile: 'steel', sides: 8 });
      const pipe = (x: number, y: number, l: number, r: number) => {
        s.cyl(r, r, l, { at: [x, y, 0.04 + l / 2], rot: ALONG_Z, color: C.brass, tile: 'pipe', sides: 6, open: true });
        s.cyl(r + 0.025, r + 0.025, 0.06, { at: [x, y, 0.04 + l], rot: ALONG_Z, color: C.iron, sides: 6 });
        s.cone(r * 0.8, 0.02, { at: [x, y, 0.08 + l], rot: ALONG_Z, color: C.hot, glow: 1, tile: 'plain', sides: 4 });
      };
      pipe(0.0, 0.19, 0.3, 0.075);
      pipe(0.2, 0.19, 0.42, 0.075);
      pipe(0.1, 0.36, 0.56, 0.08);
      s.cyl(0.05, 0.05, 0.2, { at: [0.1, 0.46, -0.16], color: C.iron, sides: 5 }).cyl(0.09, 0.06, 0.06, { at: [0.1, 0.58, -0.16], color: C.dark, sides: 6 });
      return built(stage, new Kick([stage.mesh(s)], 0.24, 0.3));
    },
  },
  {
    id: 'partyline', slot: 'gun', name: 'Party line', grade: 'offbook', from: 1, blurb: 'Hang up. No, you hang up.',
    gun: { dmg: 0.85, rate: 1.7, speed: 20, range: 9, pierce: 99, push: 3, max: 10, sound: 'whirr', shot: handset },
    trait: {
      text: 'The handset hits everyone on the way out and again on the way back. Catch it and the round is free.',
      hooks: {
        shoot: (g) =>
          dress(g, 'handset', (s, o) => {
            s.r = 0.34;
            s.life = 3;
            o.userData.out = 9 / 20;
            s.onLand = (_q, at) => {
              // a wall only sends it home early
              at.dead = false;
              o.userData.out = 0;
            };
          }),
        tick(g, dt) {
          line.out = 0;
          const h = g.hero;
          each(g, 'handset', (s, o) => {
            line.out++;
            const d = dist(s.x, s.z, h.x, h.z);
            const cord = o.children[1];
            if (o.userData.out > 0) {
              if ((o.userData.out -= dt) <= 0) s.hits.clear();
            } else {
              if (!o.userData.home) s.hits.clear();
              o.userData.home = true;
              // moved by hand, so that corners can't stop it coming back
              const go = Math.min(d, 26 * dt);
              const [dx, dz] = [(h.x - s.x) / (d || 1), (h.z - s.z) / (d || 1)];
              s.x += dx * go;
              s.z += dz * go;
              s.vx = dx * 0.001;
              s.vz = dz * 0.001;
              s.y += (h.y + 1.35 - s.y) * Math.min(1, dt * 12);
              if (d < 0.8) {
                s.dead = true;
                h.ammo = Math.min(h.ammoMax, h.ammo + 1);
                h.pulse.shoot = Math.max(h.pulse.shoot, 0.4);
                g.fx.burst('star', h.x, h.y + 1.6, h.z, { power: 0.3, n: 2 });
              }
            }
            cord.rotation.y = wrapAngle(yawOf(h.x - s.x, h.z - s.z) - yawOf(s.vx, s.vz));
            cord.scale.z = Math.max(0.1, d);
          });
        },
      },
    },
    model: (stage) => {
      const s = mount(0.08);
      s.box(0.42, 0.22, 0.4, { at: [0.08, 0.2, 0], color: 0x6e2a24, top: C.oxblood, tile: 'grime', taper: [0.72, 0.6] });
      // the dial faces up, so the camera can read it
      s.cyl(0.15, 0.17, 0.05, { at: [0.08, 0.33, -0.02], rot: [-0.25, 0, 0], color: C.cream, tile: 'enamel', sides: 9 });
      s.cyl(0.05, 0.05, 0.03, { at: [0.08, 0.36, -0.03], rot: [-0.25, 0, 0], color: C.red, sides: 6 });
      for (let i = 0; i < 4; i++) s.box(0.045, 0.03, 0.045, { at: [0.08 + Math.sin(i * 1.2 + 0.8) * 0.105, 0.355 + Math.cos(i * 1.2 + 0.8) * 0.026, -0.02 + Math.cos(i * 1.2 + 0.8) * 0.1], color: C.dark });
      for (const x of [-0.07, 0.23]) s.box(0.05, 0.12, 0.08, { at: [x, 0.35, 0.17], color: C.brass, tile: 'steel' });
      const hs = stage.mesh(handsetShape());
      put(hs, 0.08, 0.42, 0.19);
      const c = new Shape().tube([[0, 0, 0], [0.07, -0.08, 0], [-0.03, -0.17, 0.04], [0.06, -0.26, 0], [0, -0.36, 0]], 0.03, { color: C.oxblood, tile: 'cable', sides: 3, steps: 6 });
      const cord = put(stage.mesh(c), 0.28, 0.16, -0.1);
      const dang = new Dangle(cord, 0.3, 2);
      return built(stage, new Kick([stage.mesh(s), hs, cord], 0.12, 0.35), (dt, m) => {
        hs.visible = !line.out;
        // it rings now and then, hoping
        const ring = m.t % 9 < 0.9 && m.t % 0.45 < 0.3;
        hs.rotation.z = ring ? Math.sin(m.t * 70) * 0.09 : 0;
        dang.step(dt);
      });
    },
  },
  {
    id: 'firehose', slot: 'gun', name: 'Fire hose', grade: 'offbook', from: 2, blurb: 'In case of fire. In case of anything.',
    gun: { dmg: 0.26, rate: 12, speed: 15, range: 7, spread: 9, push: 6, status: 'damp', max: 130, sound: 'hose', shot: water },
    trait: {
      text: 'Soaks foes and holds them off. A live foe shorts out: ×2 to everyone within 2.5 m.',
      hooks: {
        hit(g, h) {
          const { foe: f } = h;
          if (h.via !== 'gun' || f.status.live <= 0 || !hoseShort.ready(g, 0.3)) return;
          f.status.live = 0;
          g.fx.ring(f.x, f.z, 2.5, 0x9fe8ff, 0.3);
          g.fx.burst('bolt', f.x, f.y + f.h * 0.6, f.z, { power: 1, n: 12 });
          g.blast(f.x, f.z, 2.5, 'hero', g.base('gun') * 2, { push: 8, via: 'implant' });
          g.impact(0.45);
        },
      },
    },
    model: (stage) => {
      const s = mount(0.08);
      const reel = new Shape();
      reel.cyl(0.25, 0.25, 0.04, { at: [-0.1, 0, 0], rot: ALONG_X, color: C.red, tile: 'grime', sides: 8 }).cyl(0.25, 0.25, 0.04, { at: [0.1, 0, 0], rot: ALONG_X, color: C.red, tile: 'grime', sides: 8 });
      reel.cyl(0.19, 0.19, 0.17, { rot: ALONG_X, color: 0xc9bd98, tile: 'canvas', sides: 8, open: true });
      reel.box(0.26, 0.07, 0.07, { color: C.dark }).box(0.24, 0.42, 0.05, { color: C.oxblood }).box(0.24, 0.05, 0.42, { color: C.oxblood });
      const r = put(stage.mesh(reel), 0.24, 0.3, -0.08);
      s.box(0.05, 0.34, 0.12, { at: [0.08, 0.2, -0.08], color: C.iron, tile: 'steel' });
      s.tube([[0.22, 0.12, 0.06], [0.1, 0.1, 0.16], [0, 0.2, 0.18], [-0.01, 0.22, 0.32]], 0.055, { color: 0xc9bd98, tile: 'canvas', sides: 5, steps: 5 });
      s.cyl(0.06, 0.09, 0.3, { at: [-0.01, 0.22, 0.46], rot: ALONG_Z, color: C.brass, tile: 'steel', sides: 7 });
      s.cyl(0.085, 0.06, 0.09, { at: [-0.01, 0.22, 0.62], rot: ALONG_Z, color: C.brass, sides: 7 }).cyl(0.11, 0.11, 0.06, { at: [-0.01, 0.22, 0.32], rot: ALONG_Z, color: C.red, sides: 7 });
      return built(stage, new Kick([stage.mesh(s), r], 0.03, 0.02), (dt, m) => {
        r.rotation.x += dt * (m.shoot * 14 + m.speed * 0.15);
      });
    },
  },
  {
    id: 'steamiron', slot: 'gun', name: 'Steam iron, outsize', grade: 'offbook', from: 2, blurb: 'Set to linen. Has been set to linen since 1961.',
    gun: { dmg: 0.85, rate: 1.8, speed: 9, range: 7, pierce: 99, push: 4, status: 'rusty', max: 18, sound: 'pop', shot: steam },
    trait: {
      text: 'Steam goes through everyone and doubles in size as it flies. It leaves foes rusty: they take 30% more.',
      hooks: {
        shoot: (g) => dress(g, 'steam', (s) => ((s.r = 0.35), (s.y = g.hero.y + 1.1))),
        tick: (g, dt) =>
          each(g, 'steam', (s, o) => {
            s.r = Math.min(0.7, s.r + dt * 0.5);
            o.scale.setScalar(s.r / 0.33);
          }),
      },
    },
    model: (stage) => {
      const s = mount(0.08);
      const o: [number, number][] = [[-0.22, -0.3], [0.22, -0.3], [0.23, 0.02], [0.13, 0.32], [0, 0.48], [-0.13, 0.32], [-0.23, 0.02]];
      const small = o.map(([x, y]) => [x * 0.82, y * 0.8] as const);
      const k = new Shape();
      const flat = [Math.PI / 2, 0, 0] as const;
      k.slab(o, 0.07, { rot: flat, color: C.chrome, tile: 'steel' });
      k.slab(small, 0.16, { at: [0, 0.11, 0], rot: flat, color: 0x5f86a0, tile: 'enamel' });
      k.box(0.09, 0.2, 0.09, { at: [0, 0.27, -0.2], color: C.rubber }).box(0.09, 0.16, 0.09, { at: [0, 0.25, 0.14], color: C.rubber });
      k.box(0.11, 0.09, 0.5, { at: [0, 0.37, -0.02], color: C.red, top: 0xdc5a44, tile: 'plank' });
      k.cyl(0.07, 0.08, 0.05, { at: [0, 0.21, 0.02], color: C.cream, tile: 'dial', sides: 7 });
      const iron = put(stage.mesh(k), 0.1, 0.18, 0);
      const f = new Shape().tube([[0, 0, 0], [0.04, -0.13, -0.06], [-0.05, -0.26, 0.02], [0.02, -0.38, 0]], 0.03, { color: C.cream, tile: 'cable', sides: 3, steps: 5 });
      const flex = put(stage.mesh(f), 0.1, 0.5, -0.27);
      const dang = new Dangle(flex, 0.35, 2);
      return built(stage, new Kick([stage.mesh(s), iron, flex], 0.14, 0.45), (dt, m) => {
        // the thermostat ticks it up and down
        iron.position.y = 0.18 + Math.max(0, Math.sin(m.t * 11)) * 0.008;
        dang.step(dt);
      });
    },
  },
  {
    id: 'chimneyflare', slot: 'gun', name: 'Chimney flare', grade: 'offbook', from: 2, blurb: 'For finding lost tenants. Some of them wave back.',
    gun: { dmg: 1.05, rate: 0.85, speed: 11, lob: true, splash: 2, range: 13, push: 4, max: 11, sound: 'thump', shot: flare },
    trait: {
      text: 'Burns for 4 s where it lands, ×0.14 each half second over 2 m. The sparks lean towards lost tenants.',
      hooks: {
        shoot: (g) =>
          dress(g, 'flare', (s) => {
            s.onLand = (q, at) => burn(q, at.x, at.z);
          }),
      },
    },
    model: (stage) => {
      const s = mount(0.08);
      const p = new Shape();
      // a chimney pot, still with a bit of chimney
      p.box(0.34, 0.1, 0.34, { at: [0, 0.0, 0], color: 0x8a4a3a, tile: 'brick' });
      p.lathe([[0.17, 0.05], [0.13, 0.2], [0.13, 0.42], [0.18, 0.46], [0.18, 0.52]], { color: 0xa85c40, top: 0xd08a64, tile: 'grime', sides: 8 });
      for (let i = 0; i < 4; i++) p.box(0.09, 0.1, 0.05, { at: [Math.sin(i * 1.571) * 0.17, 0.56, Math.cos(i * 1.571) * 0.17], rot: [0, i * 1.571, 0], color: 0xd08a64, taper: [0.5, 1] });
      p.cyl(0.13, 0.13, 0.03, { at: [0, 0.48, 0], color: C.hot, glow: 1, tile: 'ember', sides: 7 });
      const pot = put(stage.mesh(p), 0.08, 0.16, -0.06);
      pot.rotation.x = 0.75;
      s.box(0.05, 0.2, 0.05, { at: [0.08, 0.18, 0.12], color: C.iron });
      const e = new Shape().cone(0.1, 0.22, { color: 0xffd08a, glow: 1, tile: 'plain', sides: 5, base: true });
      const flame = put(stage.mesh(e), 0, 0.48, 0);
      pot.add(flame);
      return built(stage, new Kick([stage.mesh(s), pot], 0.2, 0.3), (_dt, m) => {
        flame.scale.set(1, 0.9 + Math.sin(m.t * 9) * 0.12 + Math.sin(m.t * 5.3) * 0.12 + m.shoot * 1.2, 1);
      });
    },
  },
  {
    id: 'lostballs', slot: 'gun', name: 'Confiscated balls', grade: 'oneoff', from: 1, blurb: 'Taken from the courtyard since 1958. Returned at speed.',
    gun: { dmg: 0.95, rate: 1.9, speed: 15, range: 26, bounce: 4, pierce: 2, push: 5, max: 18, sound: 'twang', shot: football },
    trait: {
      text: 'Balls bounce off walls four times, 25% harder after each bounce, and hit up to three times.',
      hooks: {
        shoot: (g) => dress(g, 'football', (s, o) => ((s.r = 0.32), (s.y = g.hero.y + 0.6), (o.userData.dmg = s.dmg), (o.userData.left = s.bounce))),
        tick: (g) =>
          each(g, 'football', (s, o) => {
            if (s.bounce === o.userData.left) return;
            o.userData.left = s.bounce;
            s.dmg = o.userData.dmg * (1 + 0.25 * (4 - s.bounce));
            o.scale.setScalar(1 + (4 - s.bounce) * 0.14);
            g.fx.burst('dust', s.x, s.y, s.z, { power: 0.5, n: 6 });
          }),
      },
    },
    model: (stage) => {
      const s = mount(0.08);
      // a wire bin, a gutter, and somebody's boot on a spring
      const rim = (y: number, r: number) => s.torus(r, 0.022, { at: [0.12, y, -0.12], rot: [Math.PI / 2, 0, 0], color: C.zinc, tile: 'steel', seg: 7, sides: 3 });
            rim(0.4, 0.25);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        s.bar([0.12 + Math.sin(a) * 0.17, 0.12, -0.12 + Math.cos(a) * 0.17], [0.12 + Math.sin(a) * 0.25, 0.42, -0.12 + Math.cos(a) * 0.25], 0.016, { color: C.zinc, sides: 3 });
      }
      s.box(0.2, 0.04, 0.34, { at: [0.12, 0.13, 0.24], rot: [0.12, 0, 0], color: C.yellow, tile: 'steel' });
      const b = new Shape();
      b.add(ball(0.17, 0, 0, 5), { at: [0.02, 0.36, -0.2], rot: [0.5, 0, 0.6] }).add(ball(0.17, 1, 0, 5), { at: [0.24, 0.38, -0.06], rot: [0.3, 0, -0.5] }).add(ball(0.18, 2, 0, 5), { at: [0.12, 0.6, -0.12], rot: [0.9, 0, 0.2] });
      const pile = stage.mesh(b);
      const boot = new Shape();
      boot.box(0.05, 0.3, 0.05, { at: [0, -0.1, 0], color: C.iron, tile: 'steel' }).box(0.13, 0.15, 0.15, { at: [0, -0.24, 0], color: C.rubber, tile: 'leather' }).box(0.13, 0.11, 0.17, { at: [0, -0.3, 0.12], color: C.rubber, tile: 'leather' }).box(0.14, 0.035, 0.32, { at: [0, -0.37, 0.05], color: C.cream });
      const kick = put(stage.mesh(boot), -0.08, 0.5, 0.2);
      const spr = new Spring(0.5, 260, 12);
      let was = 0;
      return built(stage, new Kick([stage.mesh(s), pile, kick], 0.1, 0.12), (dt, m) => {
        if (m.shoot > was + 0.05) spr.kick(-34);
        was = m.shoot;
        kick.rotation.x = spr.step(0.5, dt);
        pile.position.y = m.shoot * 0.07 + Math.abs(Math.sin(m.t * 9)) * 0.012 * Math.min(1, m.speed);
      });
    },
  },
  {
    id: 'porchlight', slot: 'gun', name: 'Porch light', grade: 'oneoff', from: 3, blurb: 'The bulb is extra. The moths come with it.',
    gun: { dmg: 1.05, rate: 2.4, speed: 11, range: 20, spread: 60, homing: 2.2, push: 3, max: 22, sound: 'whirr', shot: moth },
    trait: {
      text: 'Moths find foes by themselves. One hit in three brings the moth back to be sent again.',
      hooks: {
        shoot: (g) =>
          dress(g, 'moth', (s) => {
            s.r = 0.28;
            s.onHit = (q, at, f) => {
              if (!f) return;
              q.fx.burst('dust', at.x, at.y, at.z, { power: 0.4, n: 5, color: 0xf2e4c0 });
              if (q.rng() < 1 / 3) q.hero.ammo = Math.min(q.hero.ammoMax, q.hero.ammo + 1);
            };
          }),
      },
    },
    model: (stage) => {
      const s = mount(0.08);
      s.tube([[0.04, 0.08, -0.12], [0.06, 0.46, -0.18], [0.14, 0.62, -0.02], [0.16, 0.52, 0.12]], 0.04, { color: C.navy, tile: 'steel', sides: 5, steps: 6 });
      s.box(0.16, 0.24, 0.06, { at: [0.05, 0.22, -0.2], color: C.navy, tile: 'grime' });
      const d = new Shape();
      d.lathe([[0.34, -0.12], [0.3, -0.04], [0.12, 0.06], [0.07, 0.13], [0, 0.15]], { color: 0x4f6d62, top: 0x6f9082, tile: 'enamel', sides: 9 });
      d.torus(0.335, 0.03, { at: [0, -0.12, 0], rot: [Math.PI / 2, 0, 0], color: C.cream, seg: 9, sides: 3 });
      d.ball(0.17, { at: [0, -0.18, 0], color: C.lamp, top: 0xffe8b8, glow: 1, tile: 'plain', seg: 7 });
      const shade = put(stage.mesh(d), 0.17, 0.42, 0.18);
      shade.rotation.x = -0.55;
      // two regulars
      const [bodyG, left, right] = [mothBody(), mothWing(1)(), mothWing(-1)()];
      const flock = [0, 1].map(() => {
        const m = group(stage.mesh(bodyG), stage.mesh(left), stage.mesh(right));
        m.scale.setScalar(0.75);
        return m;
      });
      const place = (t: number) =>
        flock.forEach((m, i) => {
          const a = t * (1.3 + i * 0.25) + i * 3.1;
          const r = 0.46 + Math.sin(t * 2.1 + i * 4) * 0.07;
          m.position.set(0.17 + Math.sin(a) * r, 0.42 + Math.sin(t * 2.7 + i * 2) * 0.16, 0.18 + Math.cos(a) * r);
          m.rotation.set(0, a + Math.PI / 2, 0.25);
          m.children[1].rotation.z = Math.sin(t * 23 + i) * 0.8;
          m.children[2].rotation.z = -m.children[1].rotation.z;
        });
      place(0);
      return built(stage, new Kick([stage.mesh(s), shade, ...flock], 0.1, 0.25), (_dt, m) => {
        place(m.t);
        flock[0].visible = m.shoot < 0.2;
        shade.scale.setScalar(1 + m.shoot * 0.12);
      });
    },
  },
];

/** A patch of fire that shows the way. */
function burn(g: Game, x: number, z: number): void {
  g.fx.mark('scorch', x, z, 1.8);
  g.fx.ring(x, z, 2, flareLamp, 0.3);
  const y = g.land.heightAt(x, z);
  const lamp = g.stage.addLamp(x, y + 1.1, z, 6, flareLamp, 0.25);
  let lost: Spot | null = null;
  let best = 60;
  for (const p of g.land.props) {
    const d = dist(p.x, p.z, x, z);
    if (p.kind === 'tenant' && !p.used && d < best) {
      best = d;
      lost = p;
    }
  }
  const [dx, dz] = lost ? [(lost.x - x) / best, (lost.z - z) / best] : [0, 0];
  const land = g.land;
  for (let i = 1; i <= 8; i++)
    g.after(i * 0.5, () => {
      if (g.land !== land) return;
      g.fx.burst('ember', x, y + 0.3, z, { dx: dx * 2.4, dz: dz * 2.4, power: 0.6, n: 7 });
      for (const f of g.foesIn(x, z, 2)) knock(g, f, (0.14 * g.base('gun')) / g.base(), x, z);
      if (i === 8) g.stage.lamps.delete(lamp);
      else lamp.on = 1 - i * 0.07;
    });
}
