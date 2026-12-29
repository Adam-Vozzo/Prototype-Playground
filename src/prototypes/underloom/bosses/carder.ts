/**
 * The Carder. A combing engine that thinks you are tangled. It stands on a turntable, and won't be told.
 *
 * Arena: 14 m of flat floor round the mark 'carder', open above to where its flue goes out. Walls it can throw wool at do no harm.
 *   'carder'  the middle of it, turned to face the way in
 */
import * as T from 'three';
import type { Coat, Mason, P } from '../areas/mason';
import { thing } from '../game/registry';
import type { Entity, Hit, V3 } from '../game/types';
import { glow } from '../look/glow';
import { away, limb, piece, pinsIn, Wave } from './bits';
import { clamp, damp, turnTo, type Body, type BossPlan, type Fight, type Ring } from './fight';
import { Clay, egg, mixed, sheet, strand, turned, v3, type Slow } from './clay';

// Four things, and one can tell which is which from across the room: black iron, old wood, white wool, and what turns, which is brass with red lead on it.
const iron = { tex: 'reediron', tint: 0x5e667c, cell: 99, solid: false } as const satisfies Coat,
  dull = { tex: 'iron', tint: 0x5f6272, cell: 99, solid: false } as const satisfies Coat,
  steel = { tex: 'plain', tint: 0xc4cad8, cell: 99, solid: false } as const satisfies Coat,
  brass = { tex: 'bellmetal', tint: 0xe0b878, cell: 99, solid: false } as const satisfies Coat,
  /** The one loud thing about it: where to strike. */
  lead = { tex: 'bellmetal', tint: 0xff6a26, cell: 99, solid: false } as const satisfies Coat,
  oak = { tex: 'plank', tint: 0x94715a, cell: 99, solid: false } as const satisfies Coat,
  ash = { tex: 'limewood', tint: 0xd8c4a4, cell: 99, solid: false } as const satisfies Coat,
  wire = { tex: 'wire', tint: 0x9a9cb0, cell: 99, solid: false } as const satisfies Coat,
  wool = { tex: 'wool', tint: 0xf0ead8, cell: 99, solid: false } as const satisfies Coat,
  fluff = { tex: 'lint', cell: 99, solid: false } as const satisfies Coat,
  red = { tex: 'plain', tint: 0xff4a26, cell: 99, solid: false, glow: 1 } as const;
const L1 = 3.6,
  L2 = 4.1,
  /** Where an arm is hung, and how high the drum. */
  SHOULDER = [2.15, 2.35, 0.2] as const,
  DRUM = 2.15;
/** One full swing of the Loom Weight into a wheel: what it takes off by itself, seconds the wheel is stopped for, and seconds all of it stands there. */
const STAVED = 36,
  STUCK = 9,
  STUNNED = 3.6;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k),
  UP = new T.Vector3(0, 1, 0);

/** A wheel of it, flat across z: a brass web let in between a hub and a rim, and the rim and every tooth of it red. As wide as `cog` would make it. */
function wheel(m: Mason, r: number, thick: number, teeth: number) {
  const n = teeth * 2,
    t = thick / 2,
    p = (i: number, q: number, z: number, of = n): P => [Math.cos((i * Math.PI * 2) / of) * q, Math.sin((i * Math.PI * 2) / of) * q, z],
    /** From one circle to a smaller one, on both faces. */
    ring = (r0: number, z0: number, r1: number, z1: number, coat: Coat, of = 36) => {
      for (let i = 0; i < of; i++) {
        m.quad(p(i, r0, z0, of), p(i + 1, r0, z0, of), p(i + 1, r1, z1, of), p(i, r1, z1, of), coat);
        m.quad(p(i + 1, r0, -z0, of), p(i, r0, -z0, of), p(i, r1, -z1, of), p(i + 1, r1, -z1, of), coat);
      }
    };
  for (let i = 0; i < n; i++) {
    const out = i % 2 ? r : r * 1.16,
      bed = i % 2 ? { ...lead, tint: 0x9c3a1c } : lead;
    for (const s of [1, -1]) {
      const f = [p(i, r * 0.8, s * t), p(i, out, s * t), p(i + 1, out, s * t), p(i + 1, r * 0.8, s * t)];
      m.poly(s > 0 ? f : f.reverse(), lead);
    }
    m.quad(p(i, out, t), p(i, out, -t), p(i + 1, out, -t), p(i + 1, out, t), bed);
    if (i % 2 === 0) {
      m.quad(p(i, r, t), p(i, r, -t), p(i, out, -t), p(i, out, t), lead);
      m.quad(p(i + 1, out, t), p(i + 1, out, -t), p(i + 1, r, -t), p(i + 1, r, t), lead);
    }
  }
  // Down off the rim, across the web, up on to the boss, and the nut.
  ring(r * 0.8, t, r * 0.74, t * 0.45, { ...lead, tint: 0xb84a20 });
  ring(r * 0.74, t * 0.45, r * 0.42, t * 0.45, brass);
  ring(r * 0.42, t * 0.45, r * 0.38, t * 1.15, dull);
  ring(r * 0.38, t * 1.15, r * 0.2, t * 1.3, dull);
  ring(r * 0.2, t * 1.3, r * 0.17, t * 1.9, lead, 6);
  ring(r * 0.17, t * 1.9, 0.001, t * 2, lead, 6);
  // Six ribs over the web, so that one sees it go round.
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) m.bar([Math.cos(i * 1.0472) * r * 0.36, Math.sin(i * 1.0472) * r * 0.36, s * t * 0.45], [Math.cos(i * 1.0472) * r * 0.78, Math.sin(i * 1.0472) * r * 0.78, s * t * 0.45], r * 0.05, { ...brass, tint: 0xf4d49a }, 5);
}
/** Lumps, but always the same ones. */
const lumps = (a: number, b: number) => 0.5 + 0.25 * Math.sin(a * 5.1 + 2 * Math.sin(b * 2.3)) + 0.25 * Math.sin(b * 6.7 + a * 3.1),
  fleece = (k: number) => mixed(0x8f8ca0, 0xfff8ea, k);
/** What has stuck to the drum: torn off in pieces. Everywhere else it is under the wire, and one sees the needles. */
const torn = (x: number, a: number) => 0.5 + 0.25 * Math.sin(x * 2.9 + 2 * Math.sin(a * 2)) + 0.25 * Math.sin(a * 4 + x * 1.7) + 0.05 * Math.sin(x * 7 + a * 5) + 0.04 * Math.sin(x * 13 - a * 11),
  fleeceOf = (m: Clay): Slow =>
  sheet(m, 44, 90, fluff, (u, v) => {
    const a = v * Math.PI * 2,
      x = (u - 0.5) * 2.9,
      r = 1.39 + 0.3 * (torn(x, a) - 0.64);
    return v3(x, Math.cos(a) * r, -Math.sin(a) * r);
  }, { uv: [2, 5], tint: (u, v) => fleece(3 * torn((u - 0.5) * 2.9, v * Math.PI * 2) - 1.6) }),
  /** The little one on top takes the wool off, and is all wool. */
  fancyOf = (m: Clay): Slow =>
    sheet(m, 24, 14, fluff, (u, v) => {
      const a = v * Math.PI * 2,
        x = (u - 0.5) * 2.96,
        r = (0.35 + 0.08 * lumps(x * 1.4, Math.sin(a) * 1.5)) * Math.min(1, 12 * Math.min(u, 1 - u) + 0.3);
      return v3(x, Math.cos(a) * r, -Math.sin(a) * r);
    }, { uv: [2.4, 1.6], tint: (u, v) => fleece(0.35 + 0.7 * lumps(u * 4, Math.sin(v * Math.PI * 2) * 1.5)) });
/** Forty years of it have settled wherever there is a ledge. */
function* lintOf(m: Clay): Slow {
  const lie = (x: number, y: number, z: number, w: number, h: number, d: number): Slow =>
    // Torn at the edge, thick in the middle, and in handfuls.
    sheet(m, 22, 7, fluff, (u, v) => {
      const a = u * Math.PI * 2,
        r = (1 - v) * (1 + 0.16 * Math.sin(a * 3 + x * 5) + 0.12 * Math.sin(a * 7 + z * 9)),
        px = Math.sin(a) * r * w,
        pz = Math.cos(a) * r * d;
      return v3(x + px, y - 0.03 + h * Math.min(1, 2.6 * v) ** 0.6 * (0.45 + 0.9 * lumps((x + px) * 2.2, (z + pz) * 2.4)), z + pz);
    }, { uv: [1.2, 0.3], tint: (_, v) => fleece(0.3 + 0.8 * Math.min(1, v * 1.6)) });
  yield* lie(-1.15, 4.34, 0.55, 0.75, 0.17, 0.36);
  yield* lie(-0.65, 4.34, 0.35, 0.5, 0.24, 0.42);
  yield* lie(1.5, 4.34, -0.2, 0.42, 0.2, 0.8);
  yield* lie(1.72, 4.08, 1.05, 0.24, 0.12, 0.4);
  yield* lie(-1.74, 4.08, -0.9, 0.24, 0.14, 0.5);
  yield* lie(-1.6, 0.46, 1.75, 0.55, 0.26, 0.4);
  yield* lie(-0.9, 0.46, 1.95, 0.6, 0.18, 0.32);
  yield* lie(1.35, 0.46, 1.8, 0.75, 0.22, 0.36);
}
/** Its lamp: an iron pot, a brass rim, and well down inside, in a dish as bright as it was the day it was hung, a flame behind bars. It lies along +z and its glass is at LAMP. */
const LAMP = 0.42;
function* lampOf(m: Clay): Slow {
  yield* turned(m, [0, 0, 0], [[-0.42, 0.02], [-0.42, 0.2], [-0.34, 0.24], [-0.32, 0.34], [-0.24, 0.4], [0, 0.42], [0.26, 0.42]], 28, dull, { uv: [1.6, 0.8], tint: (_, v) => mixed(0x3c3e4c, 0x7a8094, v) });
  yield* turned(m, [0, 0, 0], [[0.22, 0.42], [0.23, 0.47], [0.3, 0.485], [0.38, 0.475], [0.42, 0.44], [0.41, 0.395], [0.36, 0.38]], 36, brass, { uv: [2, 0.4], tint: (_, v) => mixed(0x8a6430, 0xf0cc88, Math.sin(Math.min(1, v * 1.15) * Math.PI)) });
  for (let i = 0; i < 6; i++) yield* egg(m, [Math.cos(0.52 + i * 1.047) * 0.435, Math.sin(0.52 + i * 1.047) * 0.435, 0.4], [0.03, 0.03, 0.025], { ...dull, tint: 0x4a4c58 }, { n: 6, uv: [0.4, 0.2] });
  // The bars bow out over the glass.
  for (const [x, y] of [[1, 0], [0, 1]]) yield* strand(m, [-1, -0.6, 0, 0.6, 1].map((k) => v3(x * k * 0.42, y * k * 0.42, 0.4 + 0.13 * (1 - k * k))), () => 0.021, { ...dull, tint: 0x3a3c48 }, { n: 6, bits: 12, out: () => v3(y, x, 0), uv: [0.1, 0.3] });
}
function* flameOf(m: Clay): Slow {
  const lit = { tex: 'plain', cell: 99, solid: false, glow: 0.92 } as const satisfies Coat;
  // The dish: deep, and dimmer the further it is from the flame.
  yield* sheet(m, 32, 7, lit, (u, v) => {
    const r = 0.385 - 0.31 * v;
    return v3(Math.cos(u * Math.PI * 2) * r, Math.sin(u * Math.PI * 2) * r, 0.37 - 0.2 * Math.sqrt(Math.max(0, 1 - (r / 0.39) ** 2)));
  }, { nor: () => v3(0, 0, 1), tint: (u, v) => mixed(mixed(0x8a4a26, 0xe8a04c, v * 2.4), 0xffdc94, v * 1.5 - 0.45 + 0.12 * Math.sin(u * Math.PI * 2 * 12)) });
  yield* egg(m, [0, -0.01, 0.27], [0.1, 0.13, 0.09], { ...lit, tint: 0xfffbea }, { n: 14, tint: (q) => mixed(0xffd070, 0xfffdf2, 0.45 + 0.6 * q.z + 0.2 * q.y) });
  // And what shines on the glass.
  const on = (a: number, r: number) => v3(Math.cos(a) * r, Math.sin(a) * r, 0.4 + 0.1 * (1 - (r / 0.4) ** 2));
  yield* strand(m, [1.85, 2.1, 2.4, 2.7, 2.95].map((a) => on(a, 0.29)), (t) => 0.028 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))), { ...lit, tint: 0xfffcf0 }, { n: 5, bits: 8, flat: 0.15, out: () => v3(0, 0, 1) });
}
/** What a comb has pulled and not let go of. */
function* tuftsOf(m: Clay, i: number): Slow {
  for (const [x, y, r] of i ? [[-0.92, -0.16, 0.15], [-0.7, -0.12, 0.11], [0.35, -0.14, 0.13], [1.0, -0.2, 0.14]] : [[-0.5, -0.15, 0.14], [-0.28, -0.22, 0.12], [0.75, -0.13, 0.12], [0.98, -0.18, 0.16]])
    yield* sheet(m, 16, 9, fluff, (u, v) => {
      const a = u * Math.PI * 2,
        b = (v - 0.5) * Math.PI,
        k = r * (0.85 + 0.16 * Math.sin(a * 2 + b * 3 + x * 9) + 0.1 * Math.sin(a * 4 - b * 5));
      return v3(x + Math.sin(a) * Math.cos(b) * k * 1.3, y + Math.sin(b) * k * 0.9 - 0.06 * Math.cos(a) ** 2, 0.04 + Math.cos(a) * Math.cos(b) * k);
    }, { uv: [0.6, 0.3], tint: (_, v) => fleece(0.2 + 0.8 * v) });
}

/** Every loose piece of it, standing at the origin. Used by the fight, and by what is left standing afterwards. Made while somebody is on the way there, so a little at a time. */
async function engine(ring: Pick<Ring, 'm' | 'breath'>) {
  const { m } = ring,
    rest = async <A,>(o: A) => (await ring.breath?.(), o),
    model = async (work: (c: Clay) => Slow) => {
      const c = new Clay();
      await c.knead(work(c), ring.breath && (() => ring.breath!()));
      return rest(c.cast(m));
    },
    hang = (what: { node: T.Object3D }, on: { node: T.Object3D }) => void (on.node.add(what.node), what.node.position.set(0, 0, 0)),
    build = (make: () => void) => rest(piece(m, make));
  const drum = (r: number, long: number, coat: Coat) => {
    // Along x, with a rim at either end.
    const n = 20,
      p = (i: number, x: number, q = r): [number, number, number] => [x, Math.cos((i * Math.PI * 2) / n) * q, Math.sin((i * Math.PI * 2) / n) * q];
    for (let i = 0; i < n; i++) m.quad(p(i + 1, -long / 2), p(i + 1, long / 2), p(i, long / 2), p(i, -long / 2), coat, [[0, (i + 1) / 4], [2, (i + 1) / 4], [2, i / 4], [0, i / 4]]);
    for (const s of [-1, 1]) {
      const ring = Array.from({ length: n }, (_, i) => p(i, (s * long) / 2));
      m.poly(s > 0 ? ring : ring.reverse(), dull);
    }
  };
  const base = await build(() => {
      m.lathe(0, 0, 0, [[0, 2.75], [0.22, 2.75], [0.5, 2.3]], 24, dull);
      for (let i = 0; i < 10; i++) m.at(0, 0, 0, i * 0.628, () => m.box(0, 0.22, 2.5, 0.22, 0.14, 0.22, iron));
    }),
    frame = await build(() => {
      for (const s of [-1, 1]) {
        m.box(s * 1.72, 0.5, 0, 0.36, 3.5, 2.7, oak);
        m.box(s * 1.72, 3.7, 0, 0.5, 0.4, 3, dull);
        m.box(s * 1.72, 0.5, 1.45, 0.5, 2, 0.24, dull);
        m.bar([s * 1.5, 0.6, -1.3], [s * 1.5, 3.7, 1.2], 0.09, iron, 6);
      }
      // The hood, its brow, and the flue that carries off what it has combed.
      m.box(0, 4, -0.3, 3.9, 0.36, 2.6, oak);
      m.box(0, 3.35, 1.42, 3.3, 0.72, 0.3, dull);
      m.lathe(0, 4.3, -0.5, [[0, 1.2], [0.7, 0.8], [1.2, 0.75], [24, 0.75]], 14, iron, false);
      for (const y of [6.2, 10, 14, 18]) m.lathe(0, y, -0.5, [[0, 0.75], [0, 0.9], [0.3, 0.9], [0.3, 0.75]], 14, dull, false);
      m.box(0, 0.5, -1.4, 2.6, 1.1, 0.4, oak);
    }),
    lint = await model(lintOf),
    // It has one window, to see how the work is coming on.
    lamp = await model(lampOf),
    eye = await model(flameOf),
    big = await build(() => drum(1.4, 2.96, wire)),
    web = await model(fleeceOf),
    lick = await build(() => drum(0.55, 2.96, wire)),
    fancy = await model(fancyOf),
    glow = await build(() => m.box(0, -0.16, 0, 2.8, 0.32, 0.06, red)),
    gears = [await build(() => wheel(m, 0.78, 0.3, 9)), await build(() => wheel(m, 0.78, 0.3, 9)), await build(() => wheel(m, 0.95, 0.3, 11))],
    limbs = async (i: number) => {
      const a = {
        // Its arms are iron, with brass at the elbow; what it holds at the end of them has a back of ash.
        one: await build(() => {
          m.box(0, -0.17, L1 / 2, 0.34, 0.34, L1, iron);
          for (const z of [0.4, L1 - 0.3]) m.box(0, -0.22, z, 0.44, 0.44, 0.24, dull);
        }),
        two: await build(() => {
          m.box(0, -0.13, L2 / 2, 0.26, 0.26, L2, iron);
          m.box(0, -0.24, 0, 0.5, 0.48, 0.4, brass);
        }),
        comb: await build(() => {
          m.box(0, 0, 0, 2.5, 0.34, 0.4, ash);
          m.box(0, 0.34, 0, 2.1, 0.12, 0.3, dull);
          for (const x of [-1.12, 1.12]) m.box(x, -0.02, 0, 0.12, 0.38, 0.44, dull);
          for (let i = 0; i < 12; i++) m.bar([-1.15 + i * 0.21, 0, 0], [-1.15 + i * 0.21, -0.85, 0.12], 0.055, steel, 5, 0.012);
        }),
        tufts: await model((c) => tuftsOf(c, i)),
      };
      hang(a.tufts, a.comb);
      return a;
    },
    arms = [await limbs(0), await limbs(1)],
    thin = arms.flatMap((a) => [a.one, a.two, a.comb, a.tufts]),
    all = [base, frame, lint, lamp, eye, big, web, lick, fancy, glow, ...gears, ...thin];
  hang(web, big);
  // Somebody was here before, and got one arm of it. What they did it with is made like the hero's own, so that it says where those go.
  const needle = await build(() => {
    m.lathe(0, 0, 0, [[0, 0.004], [0.3, 0.032], [1.9, 0.04]], 6, brass, false);
    m.lathe(0, 0, 0, [[1.55, 0.03], [1.57, 0.07], [1.85, 0.07], [1.87, 0.03]], 7, { ...lead, tint: 0xe9a83c }, false);
    m.lathe(0, 0, 0, [[1.86, 0.02], [1.9, 0.1], [2, 0.145], [2.1, 0.1], [2.15, 0.01]], 8, { ...lead, tex: 'plain', tint: 0x6fd0c8, glow: 0.55 }, false);
  });
  all.push(needle);
  // They come between the camera and the hero all the time.
  for (const p of thin) p.skin.uniforms.uThin.value = 1;
  return { base, frame, lint, lamp, eye, big, web, lick, fancy, glow, gears, arms, needle, all };
}
type Engine = Awaited<ReturnType<typeof engine>>;
/** What of it is as good as a wall once it has stopped: nobody walks through the rollers then, and no picture is taken from in between them. */
const block = (m: Mason) => {
  const part = m.part(() => {
    // Round, and well inside the 2.3 m it kept people off at: whoever struck the last blow stands outside.
    m.lathe(0, 0, 0, [[0, 2.05], [4.4, 2.05], [4.45, 0.02]], 12, { ...oak, solid: 'wood' });
    m.box(0, 4.45, -0.5, 1.6, 16, 1.6, { ...iron, solid: 'metal' });
  }, true);
  part.node.visible = false;
  return part;
};

/** Where the pieces that turn with it go. */
function stand(e: Engine, at: V3, yaw: number, roll: number, shake: number, peer: number) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    put = (o: T.Object3D, x: number, y: number, z: number) => {
      o.position.set(at.x + x * c + z * s + (Math.random() - 0.5) * shake, at.y + y + (Math.random() - 0.5) * shake, at.z - x * s + z * c);
      o.rotation.set(0, yaw, 0, 'YXZ');
    };
  put(e.base.node, 0, 0, 0);
  put(e.frame.node, 0, 0, 0);
  put(e.lint.node, 0, 0, 0);
  put(e.lamp.node, 0.5, 4.1, 1.5);
  e.lamp.node.rotation.set(0.25 + peer * 0.3, yaw + peer * 0.4, 0, 'YXZ');
  e.eye.node.position.copy(e.lamp.node.position);
  e.eye.node.rotation.copy(e.lamp.node.rotation);
  put(e.big.node, 0, DRUM, 0);
  e.big.node.rotation.x = roll;
  put(e.lick.node, 0, 1.15, 1.45);
  e.lick.node.rotation.x = -roll * 2.4;
  put(e.fancy.node, 0, 3.72, 0.55);
  e.fancy.node.rotation.x = -roll * 3;
  put(e.glow.node, 0, 1.78, 1.36);
  e.gears.forEach((g, i) => {
    if (i < 2) put(g.node, (i ? -1 : 1) * SHOULDER[0], SHOULDER[1], SHOULDER[2]);
    else put(g.node, 0, 2.1, -1.72);
    if (i < 2) g.node.rotation.y = yaw + Math.PI / 2;
  });
}

function make(f: Fight, e: Engine): Body {
  const { ring, game } = f,
    { m } = ring,
    home = ring.mark('carder'),
    wave = new Wave(m, wool),
    bale = piece(m, () => {
      m.lathe(0, 0, 0, [[-1, 0.5], [-0.9, 0.62], [0.9, 0.62], [1, 0.5]], 10, wool);
    }),
    /** What its lamp does to the dust. */
    halo = glow(home.at, 0xffc987, 2.6, 0.5),
    /** And one for each wheel: it is lit where the teeth are open. */
    lure = [0, 1, 2].map(() => glow(home.at, 0xff8038, 1.7, 0)),
    mid = new T.Object3D(),
    hold = [0, 1, 2].map(() => new T.Object3D()),
    /** Of each wheel: seconds it is still jammed for, how fast it turns, how far round it is. And the arm: is it gone? */
    wheel = [0, 1, 2].map(() => ({ jam: 0, spin: 0, turn: 0, off: false, /** How often it has been stopped, and what is left of having been pointed at. */ times: 0, call: 0, /** Knocked out of true by the Weight, 0..1, and seconds until its arm has come down. */ bent: 0, drops: 0 })),
    /** What somebody left in the left one: how many more blows it takes, seconds it has held since the fighting began, and where it flies when it goes. */
    old = { in: true, holds: 4, t: 0, v: new T.Vector3(), lies: false },
    hand = [0, 1].map(() => ({ at: new T.Vector3(), tip: 0 })),
    v = new T.Vector3(),
    w = new T.Vector3(),
    pole = new T.Vector3(),
    fwd = new T.Vector3(),
    left = new T.Vector3(),
    still = block(m);
  // While it moves it keeps people off by itself (`wall`, below).
  still.mover!.solid = false;
  m.place(still, 0, 0, 0);
  let arm = 0,
    /** Have both its hands been in the picture, and its eye? Until then it goes on turning over, and lifts neither. */
    met = false,
    shown = 0,
    stood = false,
    last = 0,
    roll = 0,
    pace = 1,
    heat = 0,
    time = 0,
    fresh = true;
  /** What a blow on the drum still has to carry them along by, and which way. */
  let slip = 0;
  const along = new T.Vector3();
  /** Has it been said what a wheel wants? Once is enough. */
  let taught = false;
  const owns = () => f.hero.crook === 'weight' || !!game.save.kit?.crooks.includes('weight'),
    /** A wheel somebody can still stop. */
    runs = (i: number) => live(i) && (wheel[i].jam <= 0 || (i === 1 && old.in));
  /** The Weight goes into the teeth and stays in them: the wheel stands, its arm drops, and the whole engine with it. */
  const stave = (i: number, hit: Hit) => {
    const q = wheel[i];
    if (i === 1 && old.in) spit();
    last = i;
    q.times++;
    q.jam = STUCK;
    q.bent = 1;
    q.drops = 0.34;
    q.call = 1;
    game.hitstop(0.2);
    f.shake(0.9);
    f.say('jam', 0.72);
    game.sound.play('carder.arm-off', hold[i].position, { pitch: 1.15, gain: 0.8 });
    game.sound.play('clink', hit.at, { pitch: 0.42, gain: 1 });
    game.fx.burst('spark', hold[i].position, { dir: hit.dir.clone().negate(), count: 40, speed: 10 });
    game.fx.burst('ring', hold[i].position.clone(), { count: 1, size: 2.2 });
    game.fx.burst('lint', hold[i].position, { count: 16, speed: 6 });
    e.gears[i].skin.flash(0.42);
    f.down(STUNNED);
    f.wound(STAVED);
    return 'hurt' as const;
  };
  game.scene.add(mid, halo, ...lure, ...hold);
  bale.node.visible = false;
  const dirs = (yaw: number) => {
    fwd.set(Math.sin(yaw), 0, Math.cos(yaw));
    left.set(Math.cos(yaw), 0, -Math.sin(yaw));
  };
  const at = (o: V3, on: number, l: number, up: number) => o.copy(f.at).addScaledVector(fwd, on).addScaledVector(left, l).setY(f.floor + up);
  /** In the picture, with nothing in front of it. */
  const inSight = (o: V3) => {
    const { camera, solids } = game;
    if (!solids.sight(camera.position, o)) return false;
    pole.copy(o).project(camera);
    return pole.z < 1 && Math.abs(pole.x) < 0.94 && Math.abs(pole.y) < 0.94;
  };
  const armed = (id: string) => id === 'rake' || id === 'card',
    ready = (i: number) => !wheel[i].off && wheel[i].jam <= 0,
    live = (i: number) => (i === 2 ? f.phase === 2 : !wheel[i].off);
  /** It grinds out what somebody left in it. */
  const spit = () => {
    if (!old.in) return;
    old.in = false;
    wheel[1].jam = 0;
    dirs(f.yaw);
    old.v.copy(left).multiplyScalar(-4.5).addScaledVector(fwd, 1.5).y = 6;
    game.sound.play('clink', hold[1].position, { pitch: 0.8 });
    game.fx.burst('spark', hold[1].position, { count: 18, speed: 7 });
  };
  /** Nothing goes into the drum: it goes round, and carries off to the side whatever is laid on it, to where the teeth are. */
  const slides = (hit: Hit) => {
    met = true;
    if (!f.on) return;
    const i = [0, 1, 2].filter(live).sort((a, b) => hold[a].position.distanceTo(hit.at) - hold[b].position.distanceTo(hit.at))[0];
    if (i === undefined) return;
    dirs(f.yaw);
    // The one at the back is round the corner, by whichever way is shorter.
    if (i === 2) {
      v.copy(hit.at).sub(f.at);
      const a = Math.atan2(v.dot(left), v.dot(fwd));
      along.copy(left).multiplyScalar(Math.cos(a)).addScaledVector(fwd, -Math.sin(a)).multiplyScalar(a < 0 ? -1 : 1);
    } else along.copy(left).multiplyScalar(i ? -1 : 1);
    slip = 0.16;
    wheel[i].call = 1;
    game.fx.burst('spark', hit.at, { dir: along, count: 9, color: 0xffb468, speed: 8 });
    for (let n = 0; n < 3; n++) game.fx.streaks(v.copy(hit.at).addScaledVector(along, n * 0.5), w.copy(along).setY(0.12 * n), 1, 0xffd8a0);
  };

  const trunk = f.part({ name: 'trunk', on: mid, radius: 1.2, height: 4.4, lock: true, wall: 2.3, shade: 3.6, pogo: true, soft: () => 0, struck: slides });
  trunk.skin = e.frame.skin;
  // Pins don't hold in that, and the mark says so.
  trunk.traits = undefined;
  trunk.focus = (o) => at(o, 0, 0, 2.2);
  const gears = [0, 1, 2].map((i) =>
    f.part({
      name: 'gear' + i,
      on: hold[i],
      radius: i === 2 ? 1 : 0.85,
      height: 2.2,
      lock: true,
      live: () => live(i),
      // While it turns there is nothing to get hold of. A comb with its teeth in the floor holds its own wheel still, a little.
      soft: (hit) => (hit.from === f.hero && hit.kind !== 'pin' && owns() && runs(i) ? 1 : i === 1 && old.in ? 0.7 : wheel[i].jam > 0 ? (f.hero.crook === 'weight' ? 0.75 : 1) : f.stage === 'spent' && (i === 2 || i === arm) ? 0.45 : 0.08),
      struck(hit) {
        met = true;
        last = i;
        if (!f.on) return;
        const q = wheel[i];
        if (hit.kind !== 'pin') {
          if (hit.from === f.hero && f.hero.crook === 'weight' && runs(i)) return stave(i, hit);
          // Every blow loosens what somebody left in there.
          if (i === 1 && old.in && --old.holds <= 0) old.t = 99;
          if (q.jam <= 0 && !taught && f.stage !== 'down') {
            taught = true;
            game.ui.toast('The teeth throw the blow back. A pin would stop that wheel for a while. Something heavy would do more.');
          }
          return;
        }
        if (i === 1 && old.in) spit();
        // The teeth take it in: it is seen to stick between them, and not beside.
        dirs(f.yaw);
        v.copy(hit.at).sub(hold[i].position).addScaledVector(i === 2 ? fwd : left, -v.dot(i === 2 ? fwd : left));
        hit.at.copy(hold[i].position).addScaledVector(v.normalize(), i === 2 ? 0.85 : 0.72);
        if (q.jam > 0) {
          // One more holds it longer.
          q.jam = Math.min(12, q.jam + 3.5);
          return 'hurt';
        }
        // It learns: what stopped it for a good while the first time is ground out sooner the next, and it has another hand.
        const n = q.times++;
        q.jam = Math.max(4, 8.5 - 1.5 * n);
        f.say('jam');
        game.fx.burst('spark', hit.at, { count: 22, speed: 7 });
        f.shake(0.4);
        // The first time all of it stands and wonders. After that only what hangs on that wheel does, and the rest of it goes on with what it was doing.
        if (!n) f.down(i === 2 ? 3.8 : 3);
        else if (arm === i && armed(f.id) && (f.stage === 'warn' || f.stage === 'blow')) f.down(1);
        f.wound(10);
        return 'hurt';
      },
    }),
  );
  // An arm whose wheel stands still has come down on its comb. Come down on that, and it goes up the arm and into the teeth.
  [0, 1].forEach((i) =>
    f.part({
      name: 'comb' + i,
      on: (o) => o.copy(hand[i].at).setY(hand[i].at.y - 0.14),
      radius: 0.95,
      height: 1.2,
      pogo: true,
      live: () => !wheel[i].off && (wheel[i].jam > 0 || (f.stage === 'spent' && f.id === 'rake' && arm === i)),
      soft: (hit) => (hit.kind !== 'plunge' ? 0.3 : wheel[i].jam > 0 ? 2.4 : 1.6),
    }),
  );

  return {
    core: trunk,
    pale: 1.5,
    struck(part, hit, soft) {
      const i = +part.slice(-1);
      if (part.startsWith('gear')) {
        if (soft > 0.4) e.gears[i].skin.flash(0.34);
        return;
      }
      if (hit.kind !== 'plunge') {
        // It rings, and one sees it run up the arm to the wheel.
        wheel[i].call = 1;
        w.copy(hold[i].position).sub(hit.at);
        for (let n = 0; n < 4; n++) game.fx.streaks(v.copy(hit.at).addScaledVector(w, n * 0.24), along.copy(w).normalize(), 1, 0xffb468);
        return;
      }
      last = i;
      hand[i].at.y -= 0.3;
      wheel[i].call = 1;
      e.gears[i].skin.flash(0.4);
      if (i === 1 && old.in) old.t = 99;
      game.hitstop(0.12);
      game.fx.burst('dust', v.copy(hit.at).setY(f.floor + 0.1), { count: 12, speed: 4 });
      game.fx.burst('spark', hold[i].position, { count: 18, speed: 7 });
      game.sound.play('clink', hit.at, { pitch: 0.55, gain: 0.7 });
      f.shake(0.35);
    },
    // One comes in behind forty years of rolls, and may stay there as long as one likes.
    sleeps: () => !met,
    pin: () => (f.stage === 'down' ? null : gears
            .filter((g, i) => g.hit && (wheel[i].jam <= 0 || (i === 1 && old.in)) && (i !== 2 || Math.cos(Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z) - f.yaw) < -0.1))
            .sort((a, b) => a.pos.distanceTo(f.hero.pos) - b.pos.distanceTo(f.hero.pos))[0] ?? null),
    stand: (o) => (f.phase === 2 ? (dirs(f.yaw), at(o, -4, 0, 0)) : null),
    next(could) {
      const can = could.filter((id) => !armed(id) || ready(0) || ready(1));
      if (!can.length) return 'lap';
      return can.length < could.length ? can[Math.floor(f.rand() * can.length)] : null;
    },
    roam(dt) {
      const p = f.hero.pos,
        // Without its arms it can't push itself round so fast, and its last wheel is at the back.
        most = f.phase === 2 ? 0.85 : 1.7;
      f.yaw += clamp(turnTo(f.yaw, Math.atan2(p.x - f.at.x, p.z - f.at.z)), -most * dt, most * dt);
    },
    warns(id) {
      if (armed(id)) {
        const off = turnTo(f.yaw, Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z));
        arm = !ready(0) ? 1 : !ready(1) ? 0 : off > 0.1 ? 0 : off < -0.1 ? 1 : f.rand() < 0.5 ? 0 : 1;
      }
    },
    lands(id) {
      dirs(f.way);
      if (id === 'rake') {
        game.fx.burst('dust', at(v, 6, 0, 0.1), { count: 18, speed: 4 });
        f.shake(0.35, v);
      }
      if (id === 'burst') game.fx.burst('lint', at(v, 0, 0, 1), { count: 30, speed: 9 });
      if (id === 'bale') {
        game.fx.burst('lint', f.aim, { count: 18, speed: 4 });
        f.shake(0.3, f.aim);
      }
    },
    turns(phase) {
      // The arm whose wheel gave way comes off.
      const i = phase === 1 ? (last < 2 ? last : 0) : wheel[0].off ? 1 : 0;
      if (i === 1 || phase === 2) spit();
      wheel[i].off = true;
      wheel[i].jam = 0;
      for (const pin of pinsIn(game, gears[i])) pin.recall();
      game.sound.play('carder.arm-off', hold[i].position);
      game.fx.burst('spark', hold[i].position, { count: 26, speed: 8 });
      f.shake(0.7);
    },
    update(dt) {
      time += dt;
      const { stage, id, k, phase } = f,
        busy = stage === 'warn' || stage === 'blow',
        p = ease(clamp(k * 1.5)),
        dead = stage === 'ends' || stage === 'over' || stage === 'settles',
        idle = stage === 'asleep' || stage === 'talks';
      f.at.copy(home.at);
      if (stage === 'asleep' && !met && !fresh) {
        shown = inSight(v.copy(hand[0].at)) && inSight(v.copy(hand[1].at)) && inSight(at(v, 1.8, 0.5, 4)) ? shown + dt : 0;
        met = shown > 0.35;
      }
      if (stage === 'over' && !stood) {
        stood = true;
        still.node.position.copy(f.at).setY(f.floor);
        still.node.rotation.y = f.yaw;
        still.mover!.solid = true;
      }
      if (stage === 'warn' && f.id !== 'whirl') f.yaw += clamp(turnTo(f.yaw, f.way), -2.4 * dt, 2.4 * dt);
      if (busy && armed(id)) f.yaw += turnTo(f.yaw, f.way) * damp(6, dt);
      if (id === 'whirl' && busy) f.yaw += dt * (stage === 'warn' ? -1.4 * p : (Math.PI * 5 + 1.4 * 0.55) / f.dur);
      dirs(f.yaw);
      // Whoever fixes their eye on it has it on a wheel, which is where pins ought to go.
      if (f.hero.lock === trunk && phase < 2) f.hero.lock = [0, 1].filter(live).map((i) => gears[i]).sort((a, b) => a.pos.distanceTo(f.hero.pos) - b.pos.distanceTo(f.hero.pos))[0] ?? trunk;
      if (slip > 0) {
        slip -= dt;
        game.solids.move(f.hero.pos, w.copy(along).multiplyScalar(dt * 2.6), f.hero.radius, f.hero.height);
      }
      // What somebody left in there: it holds until it has begun in earnest, and then it goes.
      if (old.in) {
        wheel[1].jam = 9;
        if (f.on) old.t += dt;
        if (old.t > 9 && (stage === 'roam' || old.t > 99.3)) spit();
      }
      // The wheels. A pin in one holds until it is taken out, or ground out.
      wheel.forEach((q, i) => {
        q.call *= Math.exp(-dt * 3);
        // Whoever owns the Weight has it on for a blow at a wheel that turns, as for china (player/combat.ts, `fit`).
        gears[i].wants = f.on && runs(i) ? 'weight' : undefined;
        if (q.jam <= 0) q.bent *= Math.exp(-dt * 5);
        if (q.drops > 0 && (q.drops -= dt) <= 0 && i < 2 && !q.off) {
          game.fx.burst('dust', v.copy(hand[i].at).setY(f.floor + 0.1), { count: 22, speed: 6 });
          game.sound.play('clink', hand[i].at, { pitch: 0.5, gain: 0.9 });
          f.shake(0.6, hand[i].at);
        }
        if (q.jam > 0 && !(i === 1 && old.in)) {
          q.jam -= dt;
          const pins = pinsIn(game, gears[i]);
          if (!pins.length && !(q.bent > 0.5) && q.jam < 3.9) q.jam = 0;
          else if (q.jam <= 0) {
            for (const pin of pins) pin.recall();
            game.fx.burst('clink', hold[i].position, { count: 12, speed: 6 });
          }
        }
        const want = q.jam > 0 || dead ? 0 : idle ? 1 : q.call > 0.3 ? 9 : busy && (i === arm || i === 2) ? 7 : 2.6;
        q.spin += (want - q.spin) * damp(q.jam > 0 ? 30 : 4, dt);
        q.turn += q.spin * dt * (i % 2 ? -1 : 1);
      });
      const want = dead ? 0 : idle ? 0.25 : stage === 'down' ? 0.15 : id === 'draw' && busy ? 5 : phase === 2 ? 3 : 1.6;
      pace += (want - pace) * damp(dead ? 1.6 : 3, dt);
      roll += pace * dt * 2;
      heat += ((id === 'draw' && busy ? 1 : 0) - heat) * damp(8, dt);
      const shake = f.still ? 0 : (stage === 'down' ? 0.05 : stage === 'turns' ? 0.08 * (1 - k) : id === 'draw' && busy ? 0.03 : 0) + f.flinch * 0.03;
      stand(e, f.at, f.yaw, roll, shake, Math.sin(time * 0.7) * 0.5);
      e.gears.forEach((g, i) => {
        g.node.rotation.z = wheel[i].turn;
        // Staved in: it hangs crooked on its shaft for as long as it stands.
        g.node.rotation.x = 0.3 * wheel[i].bent;
        // It shudders against what holds it: worse and worse before that goes.
        const { jam } = wheel[i],
          frets = i === 1 && old.in ? (idle ? 0.25 : clamp((old.t - 7) / 2, 0.6, 2)) : jam < 1.2 ? 2 : 1;
        if (jam > 0) g.node.rotation.z += Math.sin(time * 50) * 0.03 * frets;
        hold[i].position.copy(g.node.position);
        hold[i].updateMatrixWorld();
        // Red lead is where to strike, so it is only bright on what can be struck: dull on a wheel that is done with, or that it hasn't come to yet, and brightest on one that is stuck.
        const loud = dead || (idle && !wheel[i].jam) ? 0.75 : !live(i) ? 0.4 : wheel[i].jam > 0 ? 1.35 : 1 + 0.4 * wheel[i].call;
        g.skin.uniforms.uTint.value.setScalar(mix(g.skin.uniforms.uTint.value.r, loud, damp(6, dt)));
        const { aAt, aInk } = lure[i].geometry.attributes as Record<string, T.InstancedBufferAttribute>,
          sill = i === 2 ? w.copy(fwd).multiplyScalar(-0.5) : w.copy(left).multiplyScalar(i ? -0.5 : 0.5);
        sill.add(g.node.position);
        aAt.setXYZ(0, sill.x, sill.y, sill.z).needsUpdate = true;
        aInk.setW(0, dead || !live(i) ? 0 : Math.min(0.75, (jam > 0 ? 0.42 : stage === 'spent' && (i === 2 || i === arm) ? 0.4 : idle ? 0.1 : 0.2) + 0.5 * wheel[i].call)).needsUpdate = true;
        // And they take in whatever is about: that is what teeth are for.
        if (f.on && live(i) && jam <= 0 && f.rand() < dt * 5) {
          v.set(f.rand() - 0.5, f.rand() - 0.5, f.rand() - 0.5).multiplyScalar(2).add(sill).addScaledVector(w.copy(sill).sub(g.node.position), 2.4);
          game.fx.streaks(v, w.copy(g.node.position).sub(v).normalize(), 1, 0xf0ead8);
        }
      });
      const lit = dead ? mix(1, 0.15, stage === 'over' ? 1 : clamp(k * 1.6)) : 1;
      e.eye.skin.uniforms.uTint.value.setScalar(lit);
      const haze = halo.geometry.attributes as Record<string, T.InstancedBufferAttribute>;
      e.lamp.node.updateMatrixWorld();
      e.lamp.node.localToWorld(w.set(0, 0, LAMP));
      haze.aAt.setXYZ(0, w.x, w.y, w.z).needsUpdate = true;
      haze.aInk.setW(0, 0.5 * (lit - 0.15)).needsUpdate = true;
      for (const q of [e.big, e.web, e.lick]) q.skin.uniforms.uHeat.value = heat;
      e.glow.node.visible = heat > 0.04;
      e.glow.node.scale.set(1, heat * (0.9 + 0.1 * Math.sin(time * 18)), 1);
      mid.position.copy(f.at).y = f.floor + 2.2;
      mid.updateMatrixWorld();

      // It breathes in, and you are in the way of the air.
      if (id === 'draw' && stage === 'warn' && f.hero.hp > 0) {
        if (f.rand() < dt * 30) {
          const q = f.yaw + (f.rand() - 0.5) * 2.4,
            r = 5 + f.rand() * 7;
          game.fx.streaks(v.set(f.at.x + Math.sin(q) * r, f.floor + 0.4 + f.rand() * 2, f.at.z + Math.cos(q) * r), w.set(-Math.sin(q), 0.1, -Math.cos(q)), 2, 0xf0ead8);
        }
      }

      // The needle.
      const n = e.needle.node;
      if (old.in) {
        dirs(f.yaw);
        w.copy(left).multiplyScalar(-0.62).addScaledVector(fwd, 0.4).y = 0.62;
        n.quaternion.setFromUnitVectors(UP, w.normalize());
        n.position.copy(hold[1].position).addScaledVector(fwd, 0.45).addScaledVector(w, -0.35).y += 0.2 + (idle || f.still ? 0 : Math.sin(time * 50) * 0.015);
      } else if (!old.lies) {
        old.v.y -= 16 * dt;
        n.position.addScaledVector(old.v, dt);
        n.rotateX(dt * 9);
        if (n.position.y < f.floor + 0.25 && old.v.y < 0) {
          old.lies = true;
          n.position.y = f.floor - 0.3;
          n.rotation.set(0.35, f.yaw, 0.3);
          game.sound.play('pin-stick', n.position);
          game.fx.burst('dust', n.position, { count: 6, speed: 2 });
        }
      }

      // The arms.
      dirs(busy || stage === 'spent' ? f.way : f.yaw);
      e.arms.forEach((a, i) => {
        const s = i ? -1 : 1,
          h = hand[i],
          mine = arm === i,
          q = wheel[i];
        let tip = 0,
          fast = 6;
        pole.set(0, 1, 0).addScaledVector(left, s * 0.6);
        if (q.off && id === 'whirl' && busy) {
          // What is left of it flies out as it goes round.
          dirs(f.yaw);
          at(v, 0.6, s * mix(3, 7, stage === 'warn' ? p * 0.4 : 1), 1.45);
          [tip, fast] = [1.4, 60];
        } else if (q.off || dead) {
          // Hangs from its last bolt.
          at(v, 3.2, s * 3, q.off ? 0.55 : 0.75);
          [tip, fast] = [1.2, 5];
        } else if (q.jam > 0) {
          // Down on its teeth beside it, and there it stands.
          dirs(f.yaw);
          at(v, 3, s * 3.7, 0.82 + (idle || f.still ? 0 : Math.sin(time * 40) * 0.02));
          [tip, fast] = [0, q.bent > 0.5 ? 13 : 7];
        } else if (mine && busy && id === 'rake') {
          if (stage === 'warn') {
            // Up before its own face, teeth over the drum: from right under it as well as from ten metres off one sees it hang there until it falls.
            at(v, mix(3.5, 2.35, p), s * 0.5, 2.95 + 0.9 * Math.sin(Math.PI * p));
            tip = -0.35 * p;
          } else {
            at(v, mix(7.2, 6.3, k), 0, 0.75);
            fast = 45;
          }
        } else if (mine && stage === 'spent' && id === 'rake') {
          // Teeth in the floor, and it pulls.
          at(v, 6.2 + 0.1 * Math.sin(time * 23), 0, 0.7);
          fast = 20;
        } else if (mine && busy && id === 'card') {
          const turn = ((stage === 'warn' ? mix(60, 105, p) : mix(105, -105, k)) * s * Math.PI) / 180;
          v.copy(f.at).addScaledVector(fwd, Math.cos(turn) * 6.6).addScaledVector(left, Math.sin(turn) * 6.6).y = f.floor + (stage === 'warn' ? 1.2 : 0.86);
          tip = stage === 'warn' ? -0.5 : 0;
          fast = stage === 'warn' ? 7 : 70;
        } else {
          at(v, 2.4 + 0.4 * Math.sin(time * 1.3 + i * 2), s * (4 + 0.3 * Math.sin(time * 0.9)), idle ? 0.9 : 2.7 + 0.5 * Math.sin(time * 1.7 + i * 2.6));
          tip = 0.2 + 0.3 * Math.sin(time * 2.1 + i);
        }
        if (fresh) h.at.copy(v);
        h.at.lerp(v, damp(fast, dt));
        h.tip += (tip - h.tip) * damp(9, dt);
        w.copy(hold[i].position).addScaledVector(left, s * 0.35);
        limb(a.one.node, a.two.node, L1, L2, w, h.at, pole);
        a.comb.node.position.copy(h.at);
        const facing = id === 'card' && mine && busy ? Math.atan2(h.at.x - f.at.x, h.at.z - f.at.z) + Math.PI / 2 : busy || stage === 'spent' ? f.way : f.yaw;
        a.comb.node.rotation.set(h.tip, facing, 0, 'YXZ');
      });
      fresh = false;

      // What it throws.
      const lap = id === 'lap' && busy,
        toss = id === 'bale' && busy;
      bale.node.visible = lap || toss;
      if (lap) {
        const far = stage === 'warn' ? 2 + 0.6 * p : mix(2.6, 30, k);
        dirs(f.way);
        at(bale.node.position, far, 0, stage === 'warn' ? mix(1.4, 0.7, p) : 0.62);
        bale.node.scale.setScalar(stage === 'warn' ? 0.3 + 0.7 * p : 1);
        bale.node.rotation.set(0, f.way + Math.PI / 2, Math.PI / 2, 'YXZ');
        bale.node.rotateY(far * 1.6);
      } else if (toss) {
        const up = stage === 'warn' ? clamp((f.t - f.dur * 0.3) / (f.dur * 0.7)) : 1;
        v.copy(f.at).setY(f.floor + 6);
        bale.node.position.lerpVectors(v, f.aim, up).y = f.floor + 0.7 + Math.max(0, 5.3 * (1 - up) + Math.sin(up * Math.PI) * 5);
        bale.node.scale.setScalar(1.5);
        bale.node.rotation.set(up * 7, f.way, up * 3);
        if (stage === 'warn' && f.rand() < dt * 24) game.fx.burst('lint', w.copy(f.aim).setY(f.floor + 1.5 + f.rand()), { count: 1, speed: 0.6 });
      }
      const ringy = stage === 'blow' && id === 'burst' ? f.move.danger[0] : null;
      if (ringy && ringy.kind === 'ring') wave.set(v.copy(f.at).setY(f.floor), mix(ringy.from, ringy.to, k), ringy.high);
      else wave.hide();
      if (dead && stage === 'ends' && f.rand() < dt * 20) game.fx.burst('lint', at(v, 0, (f.rand() - 0.5) * 3, 1 + f.rand() * 3), { count: 2, speed: 1 });
    },
    reset() {
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      for (const q of wheel) Object.assign(q, { jam: 0, spin: 0, off: false, times: 0, call: 0, bent: 0, drops: 0 });
      Object.assign(old, { in: true, holds: 4, t: 0, lies: false });
      arm = last = heat = shown = slip = 0;
      met = false;
      pace = 0.2;
      fresh = true;
    },
    dispose() {
      still.mover!.solid = false;
      away(...e.all, bale, still);
      wave.dispose();
      for (const o of [mid, halo, ...lure, ...hold]) o.removeFromParent();
    },
  };
}

const plan: BossPlan = {
  id: 'carder',
  name: 'The Carder',
  flag: '#carder',
  wants: 'It has found a tangle, and it is going to comb it out. The tangle is you.',
  owns: ['tacking'],
  wakes: 2.6,
  turns: 2,
  ends: 3,
  palette: 'drifts',
  phases: [
    {
      says: 'It has two hands, and it means to do this properly.',
      hp: 140,
      rest: 1,
      moves: {
        rake: { does: 'A comb goes up before its face and comes down in front with its teeth in the floor, and has to be pulled out.', tell: 1, sure: 0.35, active: 0.16, recover: 1.9, harm: 1, danger: [{ kind: 'lane', long: 7.6, wide: 2.4, high: 1.7 }], answers: ['stitch', 'away'], far: 7.8 },
        card: { does: 'A comb is drawn back along the floor and goes round at the knees.', tell: 0.95, active: 0.5, recover: 1.2, harm: 1, danger: [{ kind: 'sweep', long: 7.4, from: 105, to: -105, thick: 0.7, low: 0, high: 0.95, inner: 2.6 }], answers: ['jump', 'stitch', 'away'], far: 7.8 },
        lap: { does: 'What it has combed so far comes out of the front as a roll and goes bowling off across the room.', tell: 1, active: 1.5, recover: 1, harm: 1, danger: [{ kind: 'lane', long: 30, wide: 2, high: 1.25, grows: true }], answers: ['away', 'jump'], near: 4 },
      },
    },
    {
      says: 'With only one hand it needs you to come nearer, so it breathes in.',
      hp: 115,
      rest: 1,
      moves: {
        draw: { does: 'The rollers race and glow, and the air goes in, and so does whatever is in it. Then the rollers close.', tell: 1.9, sure: 0.2, active: 0.3, recover: 2, harm: 2, danger: [{ kind: 'disc', on: 'it', r: 4.2, high: 4 }], answers: ['away'], pulls: 2.6, far: 7.8, weight: 1.3 },
        rake: { does: 'As before, sooner.', tell: 0.85, sure: 0.3, active: 0.16, recover: 1.7, harm: 1, danger: [{ kind: 'lane', long: 7.6, wide: 2.4, high: 1.7 }], answers: ['stitch', 'away'], far: 7.8 },
        card: { does: 'As before, sooner.', tell: 0.8, active: 0.46, recover: 1.1, harm: 1, danger: [{ kind: 'sweep', long: 7.4, from: 105, to: -105, thick: 0.7, low: 0, high: 0.95, inner: 2.6 }], answers: ['jump', 'stitch', 'away'], far: 7.8 },
        lap: { does: 'The roll again.', tell: 1, active: 1.5, recover: 1, harm: 1, danger: [{ kind: 'lane', long: 30, wide: 2, high: 1.25, grows: true }], answers: ['away', 'jump'], near: 6 },
        burst: { does: 'Clears its throat: a ridge of lint runs out along the floor on every side.', tell: 0.9, active: 0.8, recover: 1.1, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 2.6, to: 13, thick: 0.45, high: 0.6 }], answers: ['jump'], far: 13 },
      },
    },
    {
      says: 'It has no hands left, so it does it all at once, and at the back there is one wheel that does everything.',
      hp: 105,
      rest: 1.1,
      moves: {
        whirl: { does: 'Winds back on its table and goes round twice and a half, with what is left of its belts out at the height of a hat. It ends with its back to you.', tell: 1.1, active: 1.2, recover: 2.8, weight: 1.8, harm: 1, danger: [{ kind: 'sweep', long: 7.6, from: 0, to: 900, thick: 0.6, low: 0.95, high: 2.2 }], answers: ['duck', 'away'], far: 7.8 },
        bale: { does: 'Coughs a whole bale up out of the hood, and it comes down on you.', tell: 1.1, sure: 0.4, active: 0.16, recover: 1, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.5, high: 2 }], answers: ['away'] },
        burst: { does: 'The ridge of lint again, on every side.', tell: 0.75, active: 0.8, recover: 1, harm: 1, danger: [{ kind: 'ring', on: 'it', from: 2.6, to: 13, thick: 0.45, high: 0.6 }], answers: ['jump'], far: 13 },
      },
    },
  ],
  make: async (f) => make(f, await engine(f.ring)),
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'plank', tint: 0x8a7d78, cell: 6 });
    m.box(0, 24, 0, 46, 0.6, 46, { tex: 'plank', tint: 0x6e6264, cell: 9 });
    mark('carder', 0, 0, 0, 0);
  },
  /** Stands where it stood, with its hands down. */
  async after(r) {
    const e = await engine(r),
      { at, yaw } = r.mark('carder'),
      v = new T.Vector3(),
      w = new T.Vector3();
    stand(e, at, yaw, 0, 0, 0);
    r.m.place(block(r.m), 0, 0, 0, yaw).node.position.copy(at);
    e.glow.node.visible = e.needle.node.visible = false;
    e.eye.skin.uniforms.uTint.value.setScalar(0.15);
    for (const g of e.gears) g.skin.uniforms.uTint.value.setScalar(0.5);
    e.arms.forEach((a, i) => {
      const s = i ? -1 : 1,
        side = (out: V3, on: number, l: number, up: number) => out.set(at.x + Math.sin(yaw) * on + Math.cos(yaw) * l, at.y + up, at.z + Math.cos(yaw) * on - Math.sin(yaw) * l);
      side(v, 3.2, s * 3, 0.55);
      limb(a.one.node, a.two.node, L1, L2, side(w, SHOULDER[2], s * (SHOULDER[0] + 0.35), SHOULDER[1]), v, new T.Vector3(0, 1, 0));
      a.comb.node.position.copy(v);
      a.comb.node.rotation.set(1.2, yaw, 0, 'YXZ');
    });
    r.add({ ...(thing('scenery', new T.Group(), [], at.clone()) as Entity), radius: 2.3, height: 4, name: 'carder-stopped', update() {} });
  },
};
export default plan;
