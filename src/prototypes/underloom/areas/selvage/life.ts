/** Who lives in the town, what lies about in it, and what changes: the gate, the Beat, and jobs done well. */
import * as T from 'three';
import type { Entity, Game, V3 } from '../../game/types';
import { thing } from '../../game/registry';
import type { Loom } from '../../game/game';
import type { SpawnOptions } from '../../fauna/creature';
import { spawn } from '../../fauna/fauna';
import { air, calm as still, type Mist } from '../../look/air';
import { person } from '../../people/people';
import { board, pickup, prop } from '../../sim/props';
import type { Coat, Mason, P } from '../mason';
import { GATE } from './gates';
import { bridgeY, gap, SEAT, SUMMIT, TOP, loft } from './heights';
import { half, wire } from './hull';
import { tint, type Kit } from './kit';
import { cell } from './paint';
import { bells, BOBBIN, pull } from './square';
import { tales } from './tales';

type Part = ReturnType<Mason['part']>;
const v = (p: P): V3 => new T.Vector3(...p);

/** Flags of finished jobs, set when they are paid for. */
const jobs = ['mend.nib', 'mend.lenses', 'mend.bells', 'mend.flag'];
const mended = (game: Game) => jobs.reduce((n, f) => n + (game.save.flags[f] ? 1 : 0), 0);

/** Something done to the town that is not there until it is earned. */
interface Mend {
  when(game: Game): boolean;
  part: Part;
  /** Halos that come on with it, and how bright. */
  halos: [number, number][];
  /** Lamp that comes on with it. */
  lamp?: { at: V3; color: number; radius: number; power: number };
  on: boolean;
}

export async function life(k: Kit, gate: Part, breath: Mist) {
  const { game, m } = k;
  const mends = repairs(k);
  const lever = levers(k, game);
  await people(k, game);
  const small = belongings(game);
  for (const t of tales)
    game.things.add<Entity>({ ...thing(
      'tale', new T.Object3D(), [], v(t.at)
    ), radius: t.r, height: t.h, scan: () => t.card, update() {} });

  let open = game.save.flags['gate.sampler'] ? 1 : 0,
    shut = 0,
    puff = 0,
    left = false,
    nib = false;
  gate.node.position.y = open * GATE.h;
  const storm = haze(k);
  const smoke = new T.Vector3(),
    spout = v([13.5, 9.35, -1.3]),
    up = new T.Vector3(0.1, 1, 0.05);

  return (dt: number) => {
    // From one end of town to the other they are a few pixels each, and not worth drawing.
    for (const e of small) if (!e.gone) e.node.visible = e.pos.distanceToSquared(game.camera.position) < 45 * 45;
    const phase = game.cycle.phase,
      force = game.cycle.force;
    // Shutters go to with the first bells and don't open until the all-clear.
    const want = phase === 'beat' || (phase === 'toll' && game.cycle.left < game.tuning.toll.warn * 0.75) ? 1 : 0;
    shut += Math.min(dt * 0.7, Math.max(-dt * 0.3, want - shut));
    k.leaves.update(game, m.group, 0, shut);
    k.lamps.update(game, m.group, still ? 0.015 : 0.03 + force * 0.42, 0);

    storm(dt, phase === 'toll' ? want * 0.5 : phase === 'beat' ? 1 : 0, force);

    // The Shaft breathes in fours. When the Beat comes it holds its breath.
    const b = Math.sin((game.time * Math.PI) / 4);
    breath.amount += ((force > 0.05 ? 0.01 : 0.065 + b * 0.045) - breath.amount) * Math.min(1, dt * 1.5);

    // Hob says yes once, and after that it is up to the lever.
    if (game.save.flags['gate.sampler'] && !lever.asked) lever.asked = lever.up = true;
    const was = open;
    open += Math.min(dt / 2, Math.max(-dt / 1.4, (lever.up ? 1 : 0) - open));
    if (open !== was) {
      const ease = open * open * (3 - 2 * open);
      gate.node.position.y = ease * (GATE.h - 0.1);
      lever.arm.rotation.x = 0.7 - 1.4 * ease;
      if ((was === 0 || was === 1) && game.time > 1) game.sound.play('gate', smoke.set(GATE.x, 2, GATE.z));
    }
    const p = game.player.pos;
    if (!left && p.z < GATE.z - 3.5 && p.z > -50 && Math.abs(p.x - GATE.x) < 4 && p.y > -3 && p.y < 8) {
      left = true;
      void game.go('sampler');
    }

    // Chimneys, and the long kettle.
    puff -= dt;
    if (puff < 0) {
      puff = 0.12;
      const at = Math.random() < 0.55 ? spout : k.flues[Math.floor(Math.random() * k.flues.length)];
      if (at.distanceToSquared(game.camera.position) < 48 * 48) game.fx.steam(smoke.copy(at), up, at === spout ? 2.2 : 1.1);
    }

    for (const w of mends)
      if (w.on !== w.when(game)) {
        w.on = !w.on;
        w.part.node.visible = w.on;
        if (w.part.mover) w.part.mover.solid = w.on;
        for (const [i, level] of w.halos) k.halos.level(i, w.on ? level : 0);
        if (w.on && w.lamp) (game as Loom).light.lamp(w.lamp.at, w.lamp.color, w.lamp.radius, w.lamp.power).live = true;
      }
    // Oakum's Nib comes back every morning. It isn't the same one, but nobody says so.
    if (!nib && game.save.flags['mend.nib']) {
      nib = true;
      const at = v([10.6, 0.1, -1.7]);
      if (!game.things.near(at, 6).some((e) => e.kind === 'nib')) void neighbour(game, 'Supper', at, { mood: 'tame', den: at });
    }
  };
}

/** The Beat from indoors, as it were: the air beyond the rail goes dark, and whatever is falling falls past. */
function haze(k: Kit) {
  const tones = [
    air.uFog, air.uSkyLow, air.uFogHigh, air.uLowTone, air.uSunGlow
  ].map((u) => ({ now: u.value, calm: u.value.clone() }));
  const g = new T.InstancedBufferGeometry(),
    n = 110,
    at = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const z = k.pick(-46, 44),
      side = i % 2 ? 1 : -1;
    // Nearest ones just past the gunwale, thinning out to the wires.
    at.set([side * (half(z) + 3 + k.r() ** 2 * 26), k.r(), z, k.pick(0.7, 1.4)], i * 4);
  }
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setAttribute('aAt', new T.InstancedBufferAttribute(at, 4));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.instanceCount = n;
  const uniforms = { uTime: air.uTime, uFog: air.uFog, uFogRange: air.uFogRange, level: { value: 0 }, pace: { value: still ? 0.35 : 1.5 } };
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec4 aAt; uniform float uTime, pace; uniform vec2 uFogRange; varying vec3 p;
        void main(){
          float fall = fract(aAt.y + uTime * pace * aAt.w * .5), len = 5. + aAt.w * 7.;
          vec3 at = vec3(aAt.x, 46. - fall * 86. + position.y * len, aAt.z);
          vec2 to = normalize(cameraPosition.xz - at.xz);
          at.xz += vec2(to.y, -to.x) * position.x * .1 * aAt.w;
          p = vec3(position.xy, exp(-distance(at, cameraPosition) / uFogRange.y * 1.4));
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform float level; uniform vec3 uFog; varying vec3 p;
        void main(){
          gl_FragColor = vec4(uFog * 1.9 + .1, level * p.z * smoothstep(
            1., .5, abs(p.x)
          ) * smoothstep(0., .12, p.y) * (1. - p.y));
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.visible = false;
  mesh.name = 'falling';
  k.m.group.add(mesh);
  let dark = 0;
  return (dt: number, want: number, force: number) => {
    if (dark < 0.001 && !want) return;
    dark += (want - dark) * (1 - Math.exp(-dt * 0.9));
    if (dark < 0.001) dark = 0;
    for (const t of tones) t.now.copy(t.calm).multiplyScalar(1 - 0.62 * dark);
    uniforms.level.value = Math.max(0, dark - 0.45) * (0.8 + force * 2);
    mesh.visible = uniforms.level.value > 0.01;
  };
}

/* ---------- people, and a few who aren't ---------- */
/** A Nib of the town's own. Not for giving away. */
async function neighbour(game: Game, name: string, at: V3, opts: SpawnOptions) {
  (await spawn(game, 'nib', at, { ...opts, name })).resident = true;
}
async function people(k: Kit, game: Game) {
  const solid = (x: number, y: number, z: number, r: number, h: number) => k.m.clip(x, y, z, r * 1.6, h, r * 1.6, 'cloth');
  solid(7.83, 0.4, 11.65, 0.4, 1.3);
  solid(-11.4, TOP + 0.05, -19.6, 0.35, 2.4);
  solid(6.6, 0, -27.3, 0.45, 2.2);
  const tame = { mood: 'tame', home: new T.Box3(new T.Vector3(-19, -1, -27), new T.Vector3(17, 9, 26)) };
  const hutch = v([-15.6, 0.1, 13.6]),
    stair = v([-5.4, 0.1, -3.2]);
  await Promise.all([
    person(game, 'oakum', v([13.4, 0.05, 0.6]), -Math.PI / 2),
    person(game, 'threes', v([7.83, 0.4, 11.65]), -Math.PI / 2),
    person(game, 'quillon', v([-11.4, TOP + 0.05, -19.6]), -0.25),
    person(game, 'hob', v([6.6, 0, -27.3]), -0.35),
    neighbour(
      game, 'Penny', v([-1.5, 0.3, 5.6]),
      { ...tame, den: hutch, haunts: [v([-3, 0.2, 5]), v([3, 0.2, 4.8]), v([-14, 0, 15])] }
    ),
    neighbour(
      game, 'Tuppence', v([-14.2, 0.1, 15.2]),
      { ...tame, den: hutch, haunts: [v([-14, 0, 16]), v([-10, 0, 12]), v([0, 0.2, 9])] }
    ),
    neighbour(
      game, 'The Tenant', v([-4.4, 0.1, -2.2]),
      { ...tame, den: stair, haunts: [v([-4.6, 0, -3]), v([-1, 0, -6]), v([3, 0, -12])] }
    ),
  ]);
}

/** Things you can pick up, ring, roll, burn, or keep. Returns the small ones. */
function belongings(game: Game): Entity[] {
  const small: Entity[] = [];
  board(game, v([-3.6, 0, 7.4]), 0.55);
  bells.forEach(([x, , z], i) => {
    const id = 'mooring-' + (i + 1),
      pitch = 0.1 + i * 0.2;
    // Number four is where it fell. Somebody down there has built it a frame.
    if (i === 3) prop(game, 'bell', v([8.6, -7.6, -8.2]), { id, pitch, yaw: 0.4 });
    else prop(game, 'bell', v([x, 2.6, z]), { id, pitch, yaw: Math.PI / 2, drop: 0.22 });
  });
  for (const [kind, x, y, z, yaw] of [
    ['crate', -8.3, 0, 9.7, 0.2],
    ['crate', 9.1, 0, -14.9, 0.5],
    ['crate', 15.6, 0, -11.4, 0.1],
    ['oil', 8.9, 0, 15.2, 0],
    ['oil', 9.4, 0, 15.5, 1],
    ['water', 3.4, 0.2, 2.9, 0],
    ['water', -3.6, 0.2, -2.7, 2],
    ['water', -9.2, TOP, 1.2, 0],
    ['spark', -9.6, TOP + 0.05, -16.9, 0],
    ['bobbin', 5.8, 0, -18.5, 0.4],
    ['bobbin', -9.3, 0, 23.4, 1.2],
    ['drum', -17.2, 0, 11.3, 0],
    ['brazier', -11.2, 0, 14.4, 0],
    ['brazier', -1.9, 0, -27.4, 0],
    ['lint', -13.9, 0, 15.9, 0],
    ['lint', -13.2, TOP + 0.05, -5.4, 0],
    ['lint', -15.6, TOP + 0.05, -4.9, 0],
    ['lint', 14.6, 0.05, 4.4, 0],
    // For the line: over the main street, over the square, off the loft, and one under the keel.
    ['ring', 3.6, 11.5, 20, 0],
    ['ring', 1.5, 13.5, 6, 0],
    ['ring', -3.5, 14.5, -8.5, 0],
    ['ring', 6.6, -6.4, 7.5, 0],
    ['ring', 13.5, -4.6, -3.5, 0],
  ] as ['crate' | 'oil' | 'water' | 'spark' | 'bobbin' | 'drum' | 'brazier' | 'lint' | 'ring', number, number, number, number][])
    small.push(prop(game, kind, v([x, y, z]), { yaw }));

  const [ex, ez] = wire(0);
  pickup(game, 'button', v([0.95, BOBBIN + 0.6, 0.55]));
  pickup(game, 'eyelet', v([ex + 1.1, SEAT + 0.3, ez + 0.3]));
  small.push(pickup(game, 'food', v([-0.4, -3.6, 9.8])), pickup(game, 'stitch', v([13.8, 3, 4.4])));
  for (const [x, y, z, n] of [
    [-1.2, -4.2, 4.4, 6], // the lodger's corner
    [-12.6, -7.4, 19.4, 5], // west net
    [6.4, -7.6, -5, 5], // east net
    [1.7, -7.4, 0.6, 4], // crown of the keel bell
    [20.3, -2.9, -19.9, 3], // stages
    [11.3, 15, -14.4, 8], // ridge of the drying house
    [13.9, 2.9, 5.6, 5], // Oakum's sleeping shelf
    [-17.2, 0.2, 3, 4], // the alley
    [-5.6, 0.2, -32.4, 6], // the prow, outside the fence
    [4, 6.2, 27.6, 4], // over the arch
    [loft.x - 0.8, SUMMIT + 0.3, loft.z + 0.6, 6], // the thimble
    [-15.4, TOP + 0.3, -23.2, 4], // behind the loft
  ])
    small.push(pickup(game, 'lint', v([x, y, z]), n));
  return small;
}

/** Things that are worked by hand: the gate lever, the bell-pull, and the bars of the Shaft. */
function levers(k: Kit, game: Game) {
  const { m } = k,
    at = v([5.35, 0, -27.7]),
    iron: Coat = { tex: 'iron', tint: 0x7a6e60, solid: false, cell: 9 };
  m.at(at.x, 0, at.z, 0, () => {
    m.box(0, 0, 0, 0.7, 0.62, 0.8, { tex: 'slab', tint: tint.pale, cell: 9 }, 'b');
    for (const s of [-1, 1]) m.box(s * 0.13, 0.62, 0, 0.08, 0.34, 0.42, iron, 'b');
  });
  const arm = m.place(
    m.part(() => {
      m.bar([0, -0.1, 0], [0, 1.15, 0], 0.045, iron, 5);
      m.lathe(0, 1.1, 0, [[0, 0.03], [0.05, 0.085], [0.15, 0.085], [0.2, 0.03]], 7, { ...iron, tint: 0xa8503c });
    }),
    at.x,
    0.78,
    at.z,
  ).node;
  const state = { arm, asked: false, up: false };
  state.asked = state.up = !!game.save.flags['gate.sampler'];
  arm.rotation.x = state.up ? -0.7 : 0.7;

  const work = (kind: string, spot: V3, label: () => string, radius: number, use: () => void, ready?: () => boolean) =>
    game.things.add<Entity>({
      ...thing(kind, new T.Object3D(), ['interact'], spot),
      height: 1.6,
      interact: { get label() { return label(); }, radius, use, ready },
      update() {},
    });
  work('lever', at, () => (!state.asked ? 'Try the lever' : state.up ? 'Lower the gate' : 'Raise the gate'), 1.5, () => {
    if (!state.asked) {
      game.sound.play('clink', at);
      return game.ui.toast('It moves a finger’s width and stops. Sexton Hob is looking at your hand.');
    }
    state.up = !state.up;
    game.sound.play('lift', at);
  });
  work('bell-pull', v([pull[0] - 0.85, 0, pull[2]]), () => 'Pull the rope to call the Toll', 1.5, () => {
    game.sound.play('bell-low', v([pull[0] - 0.9, 3.2, pull[2]]));
    game.cycle.call();
  }, () => game.cycle.phase === 'calm' || game.cycle.phase === 'hush');
  let looks = 0;
  const bars = v([-8.6, 0, -8.7]);
  work('shaft-gate', bars, () => 'Look through the bars', 2, () => {
    game.sound.play('steam', bars, { gain: 0.5, pitch: 0.6 });
    game.ui.toast([
      'The Shaft. Not today.',
      'Wet stone, going down. Something a long way below is counting, and loses its place.',
      'You could swear the plank has been moved since you last looked. It is still not today.',
    ][looks++ % 3]);
  });
  return state;
}

/* ---------- what gets mended ---------- */
function repairs(k: Kit): Mend[] {
  const { m } = k,
    out: Mend[] = [];
  /** Build round (x,y,z) as if it were the origin. */
  const mend = (x: number, y: number, z: number, when: Mend['when'], build: () => void, solid = false, halos: Mend['halos'] = [], lamp?: Mend['lamp']) => {
    const part = m.place(m.part(build, solid), x, y, z) as Part;
    part.node.visible = false;
    if (part.mover) part.mover.solid = false;
    out.push({ when, part, halos, lamp, on: false });
  };
  const flag = (name: string) => (g: Game) => !!g.save.flags[name];
  const dark = (at: P, color: number, size: number) => k.halos.add(v(at), color, size, 0);
  const wood: Coat = { tex: 'plank', tint: 0xb99a70, solid: 'wood', cell: 9 };

  // Two jobs done and somebody finds the time to finish the bridge.
  const mid = (gap.x0 + gap.x1) / 2,
    y = bridgeY(mid),
    reach = (gap.x1 - gap.x0) / 2 + 0.12;
  mend(mid, y, gap.z, (g) => mended(g) >= 2, () => {
    m.box(0, -0.14, 0, reach * 2, 0.15, 2, wood);
    for (const s of [-1, 1]) {
      k.beam([-reach, -0.1, s * 0.98], [reach, -0.1, s * 0.98], 0.18, 0.3, { ...wood, solid: false });
      k.beam([-reach, 0.92, s], [reach, 0.92, s], 0.1, 0.09, { ...wood, solid: false });
      m.clip(0, 0, s, reach * 2, 1, 0.08, 'wood');
    }
  }, true);

  // Quillon's new lens, hung out over the stall where people can be looked at.
  mend(8.6, 4.75, 14.2, flag('mend.lenses'), () => {
    const n = 14,
      p = (r: number, i: number, d: number): P => [d, Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r],
      brass: Coat = { tex: 'sv-town', tint: 0xf0c884, solid: false, double: true };
    for (let i = 0; i < n; i++)
      for (const [a, b, c, d] of [
        [0.62, 0.1, 0.78, 0],
        [0.78, 0, 0.62, -0.1],
      ])
        m.quad(p(a, i, b), p(c, i, d), p(c, i + 1, d), p(a, i + 1, b), brass, cell('shutter'));
    const g: Coat = { tex: 'sv-town', solid: false, double: true, glow: 1 };
    m.quad([0, -0.63, -0.63], [0, -0.63, 0.63], [0, 0.63, 0.63], [0, 0.63, -0.63], g, cell('lens'));
    m.bar([0, 0.78, 0], [0, 1.5, 0], 0.025, { ...brass, tint: 0x3a322a }, 4);
    m.bar([0, 1.5, 0], [2.4, 1.2, 0], 0.05, { ...brass, tint: 0x6a5238 }, 4);
  }, false, [[dark([8.5, 4.75, 14.2], 0xf6e2b0, 3.4), 0.6]], { at: v([7.9, 4.5, 14.2]), color: 0xf3dcae, radius: 8, power: 0.9 });

  // Five small bells on a cord over the lace gate, for luck, or for warning. Hob says it is the same cord.
  mend(GATE.x, 6.1, GATE.z + 0.75, flag('mend.bells'), () => {
    const at = (t: number): P => [-3.6 + 7.2 * t, -0.5 * 4 * t * (1 - t), 0],
      cast: Coat = { tex: 'verdigris', tint: 0x9cb8a4, solid: false };
    for (let i = 0; i < 8; i++) m.bar(at(i / 8), at((i + 1) / 8), 0.025, { ...cast, tint: 0x4a4034 }, 3);
    for (let i = 0; i < 5; i++) {
      const [x, q] = at((i + 0.5) / 5),
        s = 0.8 + ((i * 3) % 5) * 0.12;
      m.lathe(
        x, q - 0.46 * s, 0,
        [[0, 0.2 * s], [0.06 * s, 0.16 * s], [0.28 * s, 0.11 * s], [0.38 * s, 0.03 * s], [0.46 * s, 0.02]], 7, cast,
        false
      );
      m.lathe(x, q - 0.54 * s, 0, [[0, 0.01], [0.06, 0.05], [0.12, 0.01]], 5, { ...cast, tint: 0x4a4034 });
    }
  });

  // The Three raise their flags. All of the Three wanted a different one.
  mend(11.6, 3.2, 10.4, flag('mend.flag'), () => {
    m.bar([0, 0, 0], [0, 6.2, 0], 0.09, { tex: 'sv-town', tint: 0x4a3a2c, solid: false, double: true }, 5, 0.06);
    const flags: [string, number, number, number][] = [
      ['nib', 5.9, 1.1, 2.4],
      ['bell', 4.1, 0.9, 2],
      ['comb', 2.6, 0.75, 1.6],
    ];
    flags.forEach(([name, y, w, h], i) => {
      const s = i % 2 ? 1 : -1;
      m.quad(
        [-0.1, y - h, s * (0.15 + w)], [0.05, y - h - 0.1, s * 0.15], [0, y, s * 0.1], [0, y, s * (0.1 + w)],
        { tex: 'sv-town', solid: false, double: true }, cell(name)
      );
    });
  });

  // Every job lights another string of lamps over the square.
  for (const [n, a, b] of [
    [1, [6.9, 4.1, 11], [0.4, 7.1, 0.3]],
    [3, [-2.2, 7.3, -14], [0.1, 7.1, -0.4]],
  ] as [number, P, P][]) {
    const bulbs = 9,
      at = (t: number): P => [
        a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.7 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t
      ],
      c = at(0.5);
    const halos: Mend['halos'] = Array.from({ length: bulbs }, (_, i) => {
      const [x, y, z] = at((i + 0.5) / bulbs);
      return [dark([x, y - 0.14, z], tint.lamp, 0.95), 0.5];
    });
    mend(...c, (g) => mended(g) >= n, () => {
      const rel = (t: number, d = 0): P => at(t).map((q, i) => q - c[i] - (i === 1 ? d : 0)) as P;
      for (let i = 0; i < 12; i++) m.bar(rel(i / 12), rel((i + 1) / 12), 0.018, { tint: 0x2f2820, solid: false }, 3);
    }, false, halos, { at: v([c[0], c[1] - 0.3, c[2]]), color: tint.lamp, radius: 8, power: 0.7 });
  }
  return out;
}
