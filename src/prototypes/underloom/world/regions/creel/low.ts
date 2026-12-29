/** Scenery of the lower Creel: where the belt comes in, the long aisle, the Counting House, the crabs' shelf and the last Reacher. */
import type { Coat, Mason, P } from '../../../areas/mason';
import { CHAMFER } from '../../frame';
import type { ShapeKit, Shapes } from '../../types';
import { beam, chance, clutter, deco, ledge, pillar, railing, sag, shade, sign, stair, tilted, tube, turned } from '../../kits/common';
import { soft } from '../../kits/drifts';
import { bobbin, hue, kept, nook, quills, RED, shelf, stood, threads, turnedWood, wood } from '../../kits/creel';
import { hanger } from '../../kits/bearers';
import { socket } from '../../kits/joinery';
import { bleached, cracks, curvedRunner, day, doorways, drift, DYES, gangway, gapped, ground, racked, rafters, boards, brace, darker, deck, iron, lampHung, lampOn, lines, offPosts, panels, payBoard, post, press, rails, ringArm, runner, shoe, spot, stack, strap, tie, uprights, walling, warp } from './scaffold';
import { hank, lit, litter, skeins, slung, stub, trolley, worn } from './dress';
import { bufferBeam, onLedger } from './landings';
import { bank, hopper } from './fleece';
import { BELTS, BELT_WIDE, CRAB, QUEUE, QUEUE_SIZE, GAUGE, NEST, ROADS, type Run } from './sites';
import { bays } from './bays';

const W = Math.PI / 2;
const at = (q: Run, t: number): P => [q.a[0] + (q.b[0] - q.a[0]) * t, q.a[1] + (q.b[1] - q.a[1]) * t, q.a[2] + (q.b[2] - q.a[2]) * t];

/** What carries a belt: two cheeks, rollers, legs to the floor, a drum and a comb at the head of it. The belt itself moves, so `live` makes it. */
function bed(m: Mason, q: Run, legs: number[], spill = false) {
  const long = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]),
    yaw = Math.atan2(q.b[0] - q.a[0], q.b[2] - q.a[2]),
    pitch = Math.asin((q.b[1] - q.a[1]) / long),
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    off = (p: P, x: number, y = 0): P => [p[0] + c * x, p[1] + y, p[2] - s * x];
  for (const x of [-1, 1]) beam(m, off(at(q, 0), x * (BELT_WIDE / 2 + 0.14), 0.02), off(at(q, 1), x * (BELT_WIDE / 2 + 0.14), 0.02), 0.22, 0.5, { ...wood, cell: 4 });
  for (let i = 1; i < long / 1.6; i++) {
    const p = at(q, (i * 1.6) / long);
    tube(m, [off(p, -BELT_WIDE / 2 - 0.1, -0.36), off(p, BELT_WIDE / 2 + 0.1, -0.36)], 0.13, deco({ tex: 'iron', tint: 0x9a8468 }), { n: 6 });
  }
  for (const t of legs) {
    const p = at(q, t);
    for (const x of [-1, 1]) m.box(...off([p[0], 0, p[2]], x * (BELT_WIDE / 2 + 0.14)), 0.34, p[1] - 0.2, 0.34, { ...post, foot: 0.3 }, 'tb');
    beam(m, off([p[0], p[1] - 0.9, p[2]], -BELT_WIDE / 2 - 0.3), off([p[0], p[1] - 0.9, p[2]], BELT_WIDE / 2 + 0.3), 0.26, 0.3, deco(post));
  }
  // Only the gallery has a fixed comb to step onto. At the hopper the cloth runs clear of the drum.
  const head = at(q, 1);
  m.at(head[0], head[1], head[2], yaw, () => {
    if (!spill) beam(m, [0, 0.01 - Math.tan(pitch) * 0.95, -0.95], [0, 0.03, 0.05], BELT_WIDE, 0.05, { tex: 'iron', tint: 0xb0987a, solid: 'metal', cell: 99 });
    const y = spill ? -1 : -0.42, z = spill ? -1.1 : 0;
    tube(m, [[-BELT_WIDE / 2, y, z], [BELT_WIDE / 2, y, z]], 0.42, { tex: 'iron', tint: 0x9a8468, solid: 'metal' }, { n: 10 });
  });
}

/**
 * A piece of the street's side, `w` long: racks by twos and threes, each as high and as deep as whoever built it had wood for, and none quite upright any
 * more. On the shelves within reach stand real bobbins, back against the painted ones; the run of the shelf in front of them stays open.
 */
function street(m: Mason, x: number, z: number, yaw: number, w: number, rows: number, deep: number, real = 2) {
  const c = chance(m, x, rows, z, 71);
  m.at(x, 0, z, yaw, () => {
    for (let u = -w / 2; u < w / 2 - 1; ) {
      const left = w / 2 - u,
        long = left < 14 ? left : 8 + Math.floor(c() * 2) * 4,
        n = Math.max(2, rows - Math.floor(c() ** 1.5 * 3)),
        // As the kit's rack divides itself: three to a bay, none through an upright.
        bays = Math.round((long - 0.16) / 4),
        bay = (long - 0.16) / bays,
        lean = (c() - 0.5) * 0.035;
      tilted(m, u + long / 2, 0, c() * (rows > 4 ? 0.3 : 0.12), 0, 0, lean, () => {
        stack(m, 0, 0, 0, long - 0.16, n, { deep });
        for (let j = 0; j < Math.min(n, real); j++)
          for (let i = 0; i < bays * 3; i++) {
            const gone = c() - j * 0.16;
            if (gone < 0.26) continue;
            const tall = 1.5 + c() * 0.9;
            if (gone < 0.26 + j * 0.12) continue;
            const px = (Math.floor(i / 3) - bays / 2) * bay + 0.17 + ((i % 3) + 0.5) * ((bay - 0.34) / 3),
              q = m.world(px, j * 3.2, -0.72);
            if (offPosts(q.x, q.z, 0.42)) stood(m, px, j * 3.2 + 0.12, -0.72, 0.42, tall, kept(q.x, q.y, q.z), j ? 5 : 6);
          }
        // Higher up nobody has been for so long that the front of every shelf is still full.
        if (n > real) panels(m, 3.2, () => m.quad([0.08 - long / 2, real * 3.2 + 0.12, -0.5], [long / 2 - 0.08, real * 3.2 + 0.12, -0.5], [long / 2 - 0.08, n * 3.2, -0.5], [0.08 - long / 2, n * 3.2, -0.5], { tex: 'spools', solid: 'wood', cell: 4, glow: 0.3 }));
      });
      u += long;
    }
  });
}

/** Strings of shells from a hoop under the ceiling, with a lamp among them: everything here that somebody once queued for. Longest in the middle. */
function outgrown(m: Mason, x: number, top: number, z: number) {
  const c = chance(m, x, top, z, 93),
    rope = deco({ tex: 'twist', uv: 0.5, tint: hue.dust }),
    y = top - 1.6;
  for (const [R, h] of [[2.3, y], [1.2, y - 0.5]]) tube(m, Array.from({ length: 13 }, (_, i): P => [x + Math.sin((i / 6) * Math.PI) * R, h, z + Math.cos((i / 6) * Math.PI) * R]), 0.07, deco({ tex: 'iron', tint: 0x6a5658 }), { n: 5 });
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (Math.PI / 2);
    tube(m, [[x, top, z], [x + Math.sin(a) * 2.3, y, z + Math.cos(a) * 2.3]], 0.03, rope, { n: 3 });
  }
  for (let i = 0; i < 12; i++) {
    const inner = i > 8,
      a = inner ? ((i - 9) / 3) * Math.PI * 2 + 0.3 : (i / 9) * Math.PI * 2,
      R = inner ? 1.2 : 2.3,
      [px, pz] = [x + Math.sin(a) * R, z + Math.cos(a) * R],
      from = y - (inner ? 0.5 : 0),
      long = (inner ? 8.5 : 3.4) + c() * 4.5;
    tube(m, [[px, from, pz], [px, from - long, pz]], 0.025, rope, { n: 3 });
    for (let d = long; d > 1; d -= 1.7 + c() * 1.7) {
      const h = 0.65 + c() * 0.85,
        q = m.world(px * 4, from - d, pz * 4);
      stood(m, px, from - d, pz, h * 0.42, h, kept(q.x, q.y, q.z), 5, false);
    }
  }
}
/** The end of a rail: a post let in beside it, and on that, face to whatever comes rolling, a bobbin sawn in half with its thread still on, for a cushion. */
function buffer(m: Mason, x: number, y: number, z: number, s: number) {
  m.clip(x, y, z, 0.34, 0.8, 0.4, 'wood');
  const plate = deco({ tex: 'iron', tint: 0x6a5658 });
  m.box(x, y - 0.34, z + s * 0.22, 0.24, 1.1, 0.24, deco(post), 'b');
  m.box(x, y + 0.5, z + s * 0.2, 0.32, 0.09, 0.34, plate, '');
  m.at(x, y + 0.42, z + s * 0.1, s > 0 ? Math.PI : 0, () =>
    tilted(m, 0, 0, 0, 0, Math.PI / 2, 0, () => {
      turned(m, 0, 0, 0, [[0, 0.3], [0.05, 0.34], [0.3, 0.32]], 7, deco({ tex: 'wound', tint: RED, uv: 0.8 }), { caps: false });
      turned(m, 0, 0.27, 0, [[0, 0.38], [0.1, 0.38], [0.13, 0.33]], 7, deco({ ...turnedWood, tint: 0xf0d4a8 }));
    }),
  );
}

/** A sack of dyed fleece as big as a cart, hung by its neck from `top`, its bottom at `y`: corded round, and bulging between the cords. */
function sack(m: Mason, x: number, top: number, z: number, y: number, s: number, tint: number) {
  const n = 11,
    rope = deco({ tex: 'twist', uv: 0.5, tint: 0xd8b888 }),
    [low, mid] = [1.5, 3.1];
  m.at(x, y, z, x * 1.7, () => {
    turned(m, 0, 0, 0, ([[0, 0.05], [0.12, 0.8], [0.7, 1.4], [low, 1.3], [2.2, 1.5], [mid, 1.12], [3.7, 1], [4.3, 0.34], [4.5, 0.26], [4.9, 0.5]] as [number, number][]).map(([h, R]) => [h * s, R * s]), n, { tex: 'cloth', tint, solid: false, cell: 99, glow: 0.38, uv: 1.1 }, { caps: false });
    for (const [h, R] of [[low, 1.34], [mid, 1.16], [4.36, 0.34]]) tube(m, Array.from({ length: n + 1 }, (_, i): P => [Math.sin((i / n) * Math.PI * 2) * R * s, h * s, Math.cos((i / n) * Math.PI * 2) * R * s]), 0.09, rope, { n: 4, caps: false });
  });
  tube(m, [[x, top, z], [x, y + 4.3 * s, z]], 0.08, rope, { n: 5 });
  sign(m, x, y + 2.2 * s, z - 1.53 * s, 0.9, 0.6, Math.PI, { tex: 'label', tint: 0xf0dcb0 });
}
/** Scales for whole loads, on the upright at (x, z). What came up on the belt lies on the one pan, on the floor; the weights hang in the air on the other. */
function scales(m: Mason, x: number, z: number) {
  const [arm, tip, pivot, long] = [4.3, 0.2, 7.1, 6.05],
    brass: Coat = { tex: 'iron', tint: 0xe0a850, solid: 'metal' },
    end = (s: number): P => [x, pivot + s * Math.sin(tip) * arm, z + s * Math.cos(tip) * arm];
  m.box(x - 0.3, pivot - 1.1, z, 0.9, 2.2, 1.5, post);
  tube(m, [[x - 0.3, pivot, z], [x + 0.45, pivot, z]], 0.3, deco(brass), { n: 8 });
  beam(m, end(-1), end(1), 0.34, 0.5, deco({ ...wood, foot: 0, tint: 0xe8bc80 }));
  // A tongue that says how far out it is, over an arc with a mark for even.
  beam(m, [x + 0.24, pivot, z], [x + 0.24, pivot + 2 * Math.cos(tip), z - 2 * Math.sin(tip)], 0.1, 0.16, deco(brass));
  tube(m, Array.from({ length: 7 }, (_, i): P => [x + 0.1, pivot + 2.1 * Math.cos((i - 3) * 0.16), z + 2.1 * Math.sin((i - 3) * 0.16)]), 0.07, deco(strap), { n: 4 });
  for (const s of [-1, 1]) {
    const [px, top, pz] = end(s),
      y = top - long;
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * (Math.PI / 2);
      tube(m, [[px, top, pz], [px + Math.sin(a) * 1.72, y + 0.3, pz + Math.cos(a) * 1.72]], 0.045, deco(strap), { n: 4, caps: false });
    }
    turned(m, px, y, pz, [[0, 1.1], [0.1, 1.6], [0.32, 1.86], [0.34, 1.76], [0.2, 1.5]], 14, brass);
    if (s > 0) for (const [dx, dz, R] of [[-0.6, 0.1, 0.52], [0.55, 0.5, 0.42], [0.35, -0.65, 0.34]]) turned(m, px + dx, y + 0.2, pz + dz, [[0, R], [R * 1.5, R], [R * 1.7, R * 0.4], [R * 2, R * 0.4], [R * 2.3, R * 0.6]], 9, { ...strap, solid: 'metal' });
    // A roll folded back on itself, packed down between the four cords.
    else soft(m, px, pz, 2.42, 2.42, 18, 18, (u, v) => {
      const fold = v + 0.17 * Math.sin(3 * u);
      return y + 0.18 + ((1 - u * u) * (1 - v * v)) ** 0.52 * (1.94 + 0.2 * Math.sin(fold * 9) + 0.1 * Math.cos(u * 6));
    }, { tex: 'lint', tint: 0xf1c999, solid: 'cloth', glow: 0.06, uv: 1.9 });
  }
}

/**
 * The way on through the Low Racks, for whoever stands on the floor of it with a dozen ways out: a reel as big as a cart over the door to the Turning Stair, and its
 * red thread, which runs back over all three roads to the chute by the town hoist, from arm to arm along the uprights. Red carries you, here as well.
 */
function redline(m: Mason) {
  const eye: P[] = [[-5, 6.045, 28.26], [-5, 8.2, 20], [-5, 8.9, 8], [-5, 10.4, -4], [-5, 11.2, -16], [-5, 12.7, -28], [5, 13.2, -28], [5, 14.8, -16], [5, 16.4, -4], [-5, 17.2, -4]],
    reel: P = [-15.9, 20.6, -7.7],
    red = deco({ tex: 'twist', uv: 0.5, tint: RED, glow: 0.3 }),
    all: P[] = [...eye, [reel[0] + 1.6, reel[1] + 0.9, reel[2]]];
  // The first end winds onto the chute's cross strap, clear of the packers and the wire.
  m.bar([-5, 5.79, 28.45], [-5, 5.79, 28.12], 0.16, strap, 8);
  m.bar([-5, 5.79, 28.17], [-5, 5.79, 28.1], 0.24, deco({ tex: 'brass', tint: hue.brass }), 8);
  for (let i = 1; i < all.length; i++) {
    const [a, b] = [all[i - 1], all[i]],
      far = Math.hypot(b[0] - a[0], b[2] - a[2]),
      line = sag(a, b, far * 0.055, 7);
    tube(m, line, 0.1, red, { n: 5, caps: false });
    // Every few metres a hank of the same hangs on it, or one would take it for a rope. Over the floor between the presses they reach down to where one looks.
    for (const k of far > 9 ? [2, 5] : [3]) if (i < all.length - 1) skeins(m, [line[k][0], line[k][1], line[k][2]], [line[k][0] + (b[0] - a[0]) * 0.02, line[k][1], line[k][2] + (b[2] - a[2]) * 0.02], 1, { long: i === 4 ? 5.6 : 1.5, rod: false, tints: [RED] });
  }
  // Two draws have run slack. First from the bobbin in the sling, then all the way down to the one on the boards.
  for (const [z, x, y, end, drop] of [[20, -11.38, 9.92, 20, 6.14], [8, -11.15, 2.35, -1.5, 1.94]]) {
    const slung = z === 20;
    m.bar([-6.35, 7.4, z], [-7.08, 7.4, z], 0.13, strap, 7);
    m.bar([-7.03, 7.4, z], [-7.13, 7.4, z], 0.23, deco({ tex: 'brass', tint: hue.brass }), 8);
    for (const [i, slack] of [0, 0.51, 0.8, 1.01, 1.17].entries()) {
      const off = (i - 2) * 0.065;
      // More samples in the deep bight. Fan the strands along the reel, the ends buried inside the winding.
      const draw = sag([-6.82 + off, 7.4, z + off * 0.5], [x - off * 0.6, y + off, end + off], drop - slack, slung ? 30 : 16);
      if (slung) {
        draw.at(-1)![1] -= 0.16;
        draw.push([-11.46, y + off - 0.045, end + off], [-11.58, y + off, end + off], [-11.84, y + off, end + off]);
      }
      tube(m, draw, i === 0 ? 0.046 : 0.094, { ...red, tint: i % 2 ? 0xc5240d : RED }, { n: 5, smooth: true, caps: false });
    }
  }
  // The other end of the floor bobbin runs back towards the belt. The draw goes slack
  // between the blue post and the next one, low enough to see from the north door.
  const north: P[] = [[-8.86, 5.2, -28], [-8, 5.7, -16], [-10.94, 2.13, -2.48]];
  for (const [x, y, z] of north.slice(0, 2)) {
    beam(m, [-6.1, y + 0.25, z], [x - 0.18, y + 0.25, z], 0.22, 0.22, deco(post));
    beam(m, [-6.3, y + 1.44, z], [x + 0.23, y + 0.35, z], 0.14, 0.16, deco(strap));
    m.bar([x, y, z - 0.28], [x, y, z + 0.28], 0.23, deco({ tex: 'brass', tint: hue.brass }), 9);
  }
  for (let i = -1; i <= 1; i++) {
    const [a, b, end] = north.map(([x, y, z]): P => [x + 0.22, y + i * 0.065, z]);
    const yarn: Coat = { ...red, tint: i ? RED : 0xff6a30, glow: 0.43 };
    tube(m, [...sag(a, b, 2.65 - i * 0.2, 22), ...sag(b, end, 1.16 + i * 0.19, 22).slice(1)], 0.074, yarn, { n: 6, smooth: true, caps: false });
  }
  // An arm with an eye in it wherever it touches a post.
  for (const [x, y, z] of eye.slice(1)) {
    const s = Math.sign(x);
    m.bar([s * 5.65, y + 0.02, z], [x, y + 0.02, z], 0.07, deco(strap), 5);
    tube(m, Array.from({ length: 8 }, (_, i): P => [x + Math.sin((i / 7) * Math.PI * 2) * 0.2, y + Math.cos((i / 7) * Math.PI * 2) * 0.2, z]), 0.05, deco({ tex: 'brass', tint: hue.brass }), { n: 4, caps: false });
  }
  bobbin(m, reel[0], reel[1] - 1.9, reel[2], 5, { tint: RED, wide: 0.38, lie: true, yaw: W, full: 0.9, n: 14, solid: false });
  for (const s of [-1, 1]) {
    beam(m, [-17.5, reel[1], reel[2] + s * 2.9], [reel[0] + 0.4, reel[1], reel[2] + s * 2.9], 0.34, 0.5, deco({ ...wood, foot: 0 }));
    beam(m, [-17.5, reel[1] - 2.6, reel[2] + s * 2.9], [reel[0], reel[1] - 0.2, reel[2] + s * 2.9], 0.26, 0.34, deco({ ...wood, foot: 0 }));
  }
  m.bar([reel[0], reel[1], reel[2] - 3.1], [reel[0], reel[1], reel[2] + 3.1], 0.16, deco(strap), 7);
}

/**
 * Where the bales went down the chute they tore the wire, and the packers nailed what they had over it: the sides of crates, one over the other from the floor to the
 * lip, each as long as it happened to be. Dry, rough and close to the Post's own upright, so whoever stands between the two has a wall for either foot.
 */
function crated(m: Mason, wide: number, high: number) {
  const c = chance(m, wide, high, 3),
    coat = (tint: number) => deco({ ...wood, tex: 'roving', foot: 0, cell: 1.6, tint, glow: 0.1 });
  for (let y = 0.05, i = 0; y < high - 0.1; i++) {
    const h = Math.min(high - y, 0.34 + c() * 0.3),
      long = wide * (0.9 + c() * 0.12),
      x = (c() - 0.5) * (wide - long) * 1.6,
      out = 0.04 + (i % 3) * 0.022,
      tint = [0xe0b888, 0xcfa474, 0xf0cc9c, 0xb8946c, 0xdcb07c][Math.floor(c() * 5)];
    tilted(m, x, y, out, 0, 0, (c() - 0.5) * 0.035, () => {
      m.box(0, 0.012, 0, long, h - 0.03, 0.06, coat(tint));
      for (const s of [-1, 1]) for (const q of [0.3, 0.72]) m.box(s * wide * 0.4 - x, h * q, 0.034, 0.035, 0.035, 0.012, deco({ tex: 'iron', tint: 0x7a6250 }), 'nwetb');
      // Two of them have had boots on their top edge for years.
      if (i === 3 || i === 8) m.box(long * 0.08, h - 0.075, 0.036, 0.62, 0.07, 0.012, coat(0xe8cfa4));
    });
    y += h;
  }
}

/** Whatever it has cut in a lifetime, trodden round into a ring, with the bright things stuck in upright so that they can be counted. */
function lair(m: Mason, x: number, y: number, z: number) {
  const c = chance(m, x, y, z, 5);
  for (let i = 0; i < 7; i++) {
    const wide = 0.98 - (i % 3) * 0.13,
      // Trodden flat: it is stood in, not climbed into.
      lift = 0.02 + Math.floor(i / 3) * 0.035,
      turn = c() * 6.28,
      round = Array.from({ length: 11 }, (_, k): P => [x + Math.sin(turn + k * 0.6) * wide * (0.94 + c() * 0.12), y + lift + c() * 0.03, z + Math.cos(turn + k * 0.6) * wide * (0.94 + c() * 0.12)]);
    tube(m, round, 0.075 + c() * 0.03, deco({ tex: 'twist', uv: 0.5, tint: [DYES[4], DYES[0], hue.dust, DYES[2], DYES[1], 0xe9dcc0, DYES[3]][i] }), { n: 5, caps: true });
  }
  for (let i = 0; i < 6; i++) {
    const a = 0.5 + i * 1.04 + c() * 0.3,
      lean = 0.2 + c() * 0.25;
    m.bar([x + Math.sin(a) * 0.86, y + 0.1, z + Math.cos(a) * 0.86], [x + Math.sin(a) * (0.9 + lean), y + 0.85 + c() * 0.4, z + Math.cos(a) * (0.9 + lean)], 0.035, deco({ tex: 'brass', tint: 0xf0cc80, glow: 0.12 }), 5);
  }
  // Cut ends all round it, as far as a snip flies.
  for (let i = 0; i < 9; i++) {
    const a = c() * 6.28,
      d = 1.3 + c() * 1.5,
      p: P = [x + Math.sin(a) * d, y + 0.03, z + Math.cos(a) * d];
    if (Math.abs(p[0]) > 5.2 || p[2] < -6.7) continue;
    tube(m, [p, [p[0] + c() * 0.3, y + 0.04, p[2] + 0.25], [p[0] + c() * 0.5 - 0.2, y + 0.03, p[2] + 0.5]], 0.035, deco({ tex: 'twist', uv: 0.5, tint: DYES[i % 5] }), { n: 3, caps: false });
  }
}

/** In the first two halls the uprights are painted, every row in a colour of its own: soft ones, for the red to be loud beside. */
const rows = { coat: { ...post, tint: 0x9c6a58 }, band: (_: number, z: number) => [0x4c9a94, 0xe0ac50, 0x9078b8, 0x78a868, 0xd88478, 0x5c8cb8][Math.abs(Math.round((32 - z) / 12)) % 6] };

/** One bead of the big abacus, on a wire that runs along x. */
const bead = (m: Mason, x: number, y: number, z: number, R: number, tint: number) =>
  tube(m, [-1, -0.62, -0.3, 0, 0.3, 0.62, 1].map((k): P => [x + k * R * 0.95, y, z]), (t) => R * (0.36 + 0.64 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.7), { ...turnedWood, tint, solid: 'wood', cell: 99 }, { n: 12 });

/**
 * The pay hatch, in the wall between the office and the foot of the Turning Stair. The wages were counted on to the good plate and pushed through
 * here, to whoever stood in line on the other side. When there was nobody in the line any more the plate was hooked up in the hole.
 * Both rooms' walls and what is between them belong to this one.
 */
function hatch(m: Mason, r: ShapeKit, low: Coat, high: Coat) {
  const [X0, X1, H, Z] = [0, 3, 3.1, 9.4],
    pale: Coat = { ...wood, tint: 0xd0a070, solid: 'wood', cell: 3 },
    gilt = deco({ tex: 'brass', tint: hue.brass, glow: 0.12 }),
    red = deco({ ...wood, foot: 0, tint: 0xb8604c, glow: 0.1 });
  // The office's south wall, cut round it, and a wall's thickness behind that.
  m.at(0, 0, Z, Math.PI, () => {
    const put = (a: number, b: number, y0: number, y1: number, coat: Coat) => m.quad([-b, y0, 0], [-a, y0, 0], [-a, y1, 0], [-b, y1, 0], coat);
    for (const [a, b] of [[-9.4, X0], [X1, 9.4]]) put(a, b, 0, 2.4, low), put(a, b, 2.4, r.h - 0.5, high);
    put(X0, X1, H, r.h - 0.5, high);
  });
  r.wall('s', { ...walling, cell: 6 }, { reveal: boards });
  // The trough: polished by what was pushed along it. On its west side, straight behind the plate, a pocket for what is not to be given out yet.
  m.box(X1 + 0.15, 0, 11.4, 0.3, H + 0.1, 3.98, pale, 'btens');
  m.box(X0 - 0.15, 0, Z + 0.3, 0.3, H + 0.1, 0.6, pale, 'btwn');
  m.box(X0 - 0.15, 0, 12.94, 0.3, H + 0.1, 0.88, pale, 'btws');
  m.box(X0 - 0.15, 2.35, 11.25, 0.3, H + 0.1 - 2.35, 2.5, pale, 'twns');
  m.box((X0 + X1) / 2, H, 11.4, X1 - X0 + 0.6, 0.2, 3.98, pale, 'tewns');
  m.box(-1.75, 0, 9.85, 2.9, 2.55, 0.3, pale, 'btnwe');
  m.box(-1.75, 0, 12.65, 2.9, 2.55, 0.3, pale, 'btswe');
  m.box(-3.05, 0, 11.25, 0.3, 2.55, 2.5, pale, 'btwns');
  m.box(-1.6, 2.35, 11.25, 2.7, 0.2, 2.5, pale, 'tewns');
  for (const s of [X0 + 0.02, X1 - 0.02]) m.box(s, 0.02, 11.4, 0.16, 0.14, 3.9, deco({ ...wood, foot: 0, tint: 0xf0c890 }), 'b');
  lampHung(m, r, 1.5, H, 11.6, 0.5, { reach: 9, power: 1.2, size: 0.7 });
  // The red thousand rolled up against the lip of the trough. Its bore
  // faces into the passage. The wages only come loose when the china breaks.
  tilted(m, -0.49, 0.75, 11.27, 0, 0, -Math.PI / 2, () => {
    turned(m, 0, 0, 0, [[-0.69, 0.29], [-0.69, 0.4], [-0.54, 0.57], [-0.23, 0.73], [0, 0.75], [0.23, 0.73], [0.54, 0.57], [0.69, 0.4], [0.69, 0.29]], 16, { ...turnedWood, tint: RED, solid: 'wood', glow: 0.14 }, { caps: false });
    turned(m, 0, 0, 0, [[-0.69, 0.29], [0.69, 0.29]], 16, deco(darker(wood)), { caps: false, inner: true });
    turned(m, 0, 0, 0, [[0.58, 0.54], [0.68, 0.43], [0.704, 0.37], [0.704, 0.29]], 16, gilt, { caps: false });
  });
  for (const s of [-1, 1]) m.box(-0.58, 0.02, 11.27 + s * 0.58, 0.6, 0.18, 0.25, pale, 'b');
  r.mark('pay', 0.33, 0.4, 11.27);

  /* Its front, in the office: made for the plate, with a lip to stand it on and two hooks to hold it by. */
  for (const s of [-1, 1]) {
    const x = (X0 + X1) / 2 + s * 2.08;
    m.box(x, 0, Z - 0.2, 0.34, 3.85, 0.4, pale, 'bs');
    m.box(x, 0.4, Z - 0.42, 0.14, 3.1, 0.05, red, 's');
  }
  m.box((X0 + X1) / 2, 3.85, Z - 0.26, 4.9, 0.36, 0.52, pale, 's');
  m.box((X0 + X1) / 2, 4.21, Z - 0.32, 5.2, 0.12, 0.66, deco({ ...wood, foot: 0, tint: 0xf0c890 }), 's');
  m.box((X0 + X1) / 2, 0.02, Z - 0.3, 3.8, 0.1, 0.6, { ...gilt, solid: 'metal' }, 'bs');
  m.box((X0 + X1) / 2, 0.1, Z - 0.54, 3.8, 0.15, 0.12, gilt, 'b');
  for (const s of [-1, 1]) {
    const x = (X0 + X1) / 2 + s * 0.72;
    tube(m, [[x, 3.95, Z - 0.5], [x, 3.95, Z - 0.62], [x, 3.6, Z - 0.6], [x, 3.28, Z - 0.52]], () => 0.065, gilt, { n: 6 });
  }
  // Who it was for, over it on both sides.
  payBoard(m, (X0 + X1) / 2, 4.42, Z, Math.PI);
  r.mark('plate', (X0 + X1) / 2, 0.13, Z - 0.29, Math.PI);
}

/** What stands in the Counting House, counted from the middle of the office. */
function office(m: Mason, r: ShapeKit) {
  // A desk for somebody who sat five metres tall. Three drawers left open are a stair.
  const dx = -6.4,
    top = 4.9,
    oak = { ...wood, tint: 0x8a5c38, cell: 3 };
  ledge(m, dx, top - 0.4, -1.4, 6.6, 0.4, 17, oak, { top: { ...oak, tint: 0x9c6c44 }, lip: 0xe0b07c, open: 'w' });
  m.box(dx, 0, -7.2, 6, top - 0.4, 4.8, oak, 'tb');
  m.box(dx, 1.5, 4.4, 6, top - 1.9, 4.8, oak, 't');
  for (const s of [-1, 1]) m.box(dx, 0, 4.4 + s * 2.3, 6, 1.5, 0.2, oak, 'b');
  m.box(-9.2, 0, 4.4, 0.3, 1.5, 4.6, oak, 'b');
  const drawer = (z: number, y: number, h: number, out: number, wide: number, tint: number) => {
    const x0 = -3.4,
      side = { ...oak, tint: 0xa87a50 };
    m.box(x0 + out / 2, y, z, out, 0.14, wide, oak, 'we', { ...boards, tint: 0xb89a70 });
    for (const s of [-1, 1]) m.box(x0 + out / 2, y, z + (s * wide) / 2, out, h, 0.16, side, 'bwe');
    m.box(x0 + out, y - 0.05, z, 0.2, h + 0.15, wide + 0.3, oak, '');
    // What one sees of a drawer from beside it: a worn edge, the tails its front is held by, and a band in the colour of what it is for.
    for (const s of [-1, 1]) {
      const w = z + s * (wide / 2 + 0.1),
        away = s > 0 ? 'new' : 'sew';
      m.box(x0 + out / 2, y + h - 0.05, w, out - 0.24, 0.07, 0.05, deco({ ...wood, foot: 0, tint: 0xe8c898 }), away);
      m.box(x0 + out / 2, y + 0.06, w, out - 0.24, 0.13, 0.04, deco({ ...wood, foot: 0, tint, glow: 0.12 }), away);
      for (let k = 0; k < 2; k++) m.box(x0 + out - 0.23, y + h * (0.36 + k * 0.28), w, 0.22, h * 0.13, 0.045, deco({ ...wood, foot: 0, tint: 0xd8b480 }), away + 'tb');
    }
    m.box(x0 + out + 0.115, y + 0.08, z, 0.03, h - 0.12, wide - 0.1, deco({ ...wood, foot: 0, tint, glow: 0.12 }), 'w');
    m.box(x0 + out + 0.16, y + h * 0.35, z, 0.14, 0.2, 0.7, deco({ tex: 'brass', tint: hue.brass }));
  };
  drawer(4.4, 0.12, 0.62, 4.6, 4, 0x4f8f8c);
  bobbin(m, -1.7, 0.26, 5.6, 1, { tint: 0x4f8f8c, wide: 0.36, lie: true, yaw: 0.3 });
  drawer(4.4, 1.4, 0.6, 3, 4, 0xc8903c);
  drawer(4.4, 2.85, 0.6, 1.5, 4, 0xb8604c);
  m.box(-2, 1.5, 4.4, 0.2, 1.4, 3.8, oak, 'b');
  for (let i = 0; i < 3; i++) {
    m.box(-3.3, 0.25 + i * 1.5, -7.2, 0.2, 1.3, 4.2, oak, 'w');
    m.box(-3.18, 0.4 + i * 1.5, -7.2, 0.05, 1, 3.8, deco({ ...wood, foot: 0, tint: [0x7a6aa8, 0xb8604c, 0x4f8f8c][i], glow: 0.12 }), 'w');
    if (i !== 1) m.box(-3.08, 0.8 + i * 1.5, -7.2, 0.14, 0.2, 0.9, deco({ tex: 'brass', tint: hue.brass }));
  }
  // It was a good desk. Every end of it is framed and painted, with a foot to it and a turned post at each corner: from down here they are the fronts of houses.
  const front = (z: number, yaw: number, tints: number[]) =>
    m.at(dx, 0, z, yaw, () => {
      const pale = deco({ ...wood, foot: 0, tint: 0xc89868 }),
        n = tints.length,
        each = 5.7 / n;
      m.box(0, 0, 0.06, 5.9, 0.34, 0.12, pale, 'nbew');
      for (const [v, h] of [[1.42, 0.16], [4.2, 0.26]]) m.box(0, v, 0.05, 5.8, h, 0.1, pale, 'new');
      for (let i = 0; i <= n; i++) m.box((i - n / 2) * each, 0.34, 0.04, 0.2, 3.86, 0.08, pale, 'ntb');
      tints.forEach((tint, i) => {
        const u = (i + 0.5 - n / 2) * each;
        for (const [v, h] of [[0.42, 0.92], [1.68, 2.42]]) m.box(u, v, 0.02, each - 0.36, h, 0.05, deco({ ...wood, foot: 0, tint, glow: 0.14 }), 'ntbew');
      });
    });
  front(2, Math.PI, [0x4f8f8c, 0xc8903c, 0x4f8f8c]);
  front(-4.8, 0, [0xb8604c, 0xd8b070, 0xb8604c]);
  front(6.8, 0, [0xc8903c, 0x4f8f8c, 0xc8903c]);
  front(-9.6, Math.PI, [0x7a6aa8, 0xd8b070]);
  for (const z of [2.05, -4.85]) turned(m, -3.4, 0.01, z, [[0, 0.24], [0.32, 0.25], [0.4, 0.13], [1.3, 0.19], [2.6, 0.11], [3.8, 0.2], [4.48, 0.22]], 7, deco({ ...turnedWood, foot: 0, tint: 0xe0b07c }));
  // Whoever sleeps in the bottom drawer has let a window into the side of it, and another above, for the look of the thing.
  lit(m, dx, 0.48, 1.94, Math.PI, 0xc06a58, { w: 1.1, h: 0.82, reach: 6 });
  lit(m, dx - 1.9, 2, 1.94, Math.PI, 0x7e66b4, { w: 1.2, h: 1.6, reach: 8 });
  // Across from it: the keys to all of it on hooks, and the pages that did not fit in the ledger.
  m.at(dx, 0, -4.68, 0, () => {
    m.box(1.6, 2.7, 0.06, 2.3, 0.16, 0.08, deco({ ...wood, foot: 0, tint: 0xe8c898 }), 'n');
    for (let i = 0; i < 4; i++) {
      const [u, long] = [0.8 + i * 0.52, 0.34 + ((i * 0.618) % 1) * 0.34],
        key = deco({ tex: 'brass', tint: i % 3 ? hue.brass : 0xb8a890 });
      m.box(u, 2.58 - long * 0.1, 0.14, 0.2, 0.14, 0.05, key, 'ntb');
      m.box(u, 2.58 - long, 0.14, 0.05, long, 0.045, key, 'ntb');
      m.box(u + 0.06, 2.58 - long, 0.14, 0.12, 0.1, 0.03, key, 'n');
    }
    for (const [u, v, tilt, w, h] of [[-2.1, 2.3, 0.05, 0.9, 1.2], [-1, 2.7, -0.06, 0.8, 0.6], [-1.1, 1.8, 0.03, 0.7, 0.8], [0.1, 2, -0.04, 0.8, 1.1]])
      m.quad([u - w / 2, v - tilt, 0.09], [u + w / 2, v + tilt, 0.11], [u + w / 2 - tilt, v + h + tilt, 0.09], [u - w / 2 - tilt, v + h - tilt, 0.08], { tex: 'tally', tint: 0xf4e4bc, solid: false, cell: 99, glow: 0.2 });
  });
  // At the back, under the top of it, somebody counted in wool instead: a hank for each hundred, and a shelf of what was left over.
  skeins(m, [-9.1, 3.7, -4.2], [-9.1, 3.7, 1.4], 5, { long: 1.6, tints: [0x4f8f8c, 0xc8903c, 0xb8604c, 0x7a6aa8, 0xe8d0a0] });
  ledge(m, -9.02, 0.86, -1.4, 0.7, 0.09, 4.6, { ...wood, foot: 0, tint: 0xa87a50 }, { top: boards, lip: 0xe8c898 });
  for (const z of [-3.4, 0.6]) beam(m, [-9.36, 0.3, z], [-8.84, 0.86, z], 0.09, 0.09, wood);
  m.hand(-9.1, 0.95, -2.4, 0, () => bobbin(m, 0, 0, 0, 0.5, { tint: 0xb8604c, wide: 0.22, solid: false }));
  stub(m, -9.1, 0.95, 1, 7);
  lampHung(m, r, dx, top - 0.42, -1.4, 1.1, { reach: 12, power: 1.5 });
  runner(m, [[-3.2, -1.2], [-8, -1.6]], 1.7, 0x3f6a94);
  sign(m, -3.2, 1.9, -7.2, 1.2, 0.6, W, { tex: 'label', tint: 0xffffff });
  // The bell one sleeps in is three metres high: it stands on the floor by the rack. In the drawer the one above went through it, and nobody got to the quilt.
  r.mark('bed', 6.9, 0, -5.9, -0.35);
  // On the desk: the ledger, a pen as tall as a mast, an ink bottle, and the lamp the whole room is lit by.
  m.at(-6.9, top, -2.2, 0.12, () => {
    m.box(0, 0, 0, 3.6, 0.34, 2.8, { tex: 'plaster', tint: 0xe8dcb8, solid: 'cork', cell: 99 }, 'b');
    m.box(0, 0, 0, 3.9, 0.1, 3.1, { ...wood, tint: 0x7a3a30 }, 'b');
    for (const s of [-1, 1]) m.quad([s * 0.95 - 0.8, 0.35, 1.2], [s * 0.95 + 0.8, 0.35, 1.2], [s * 0.95 + 0.8, 0.35, -1.2], [s * 0.95 - 0.8, 0.35, -1.2], { tex: 'tally', tint: 0xf0e2bc, solid: false, cell: 99 });
  });
  spot(r, 'cr-page-count', -6, top + 0.36, -2.2);
  turned(m, -8, top, 3.6, [[0, 0.8], [0.9, 0.85], [1.2, 0.4], [1.5, 0.4], [1.6, 0.52]], 10, { tint: 0x3a3038, solid: 'stone' });
  tube(m, [[-8, top + 1.4, 3.6], [-7.2, top + 5.6, 4.6]], (t) => 0.06 + 0.05 * t, deco({ tint: 0xd8c4a0 }), { n: 5, hold: 'pole' });
  for (const s of [-1, 1]) m.tri([-7.62, top + 3.4, 4.08], [-7.2, top + 5.9, 4.6], [-7.4 + s * 0.9, top + 4.8, 4.3 - s * 0.3], deco({ tint: 0xe6d6b2, double: true }));
  pillar(m, -8.2, top, -7.6, 0.4, 2.2, { ...turnedWood, tint: hue.brass });
  turned(m, -8.2, top + 2.2, -7.6, [[0, 1.5], [0.2, 1.45], [1.2, 0.6]], 12, { tint: 0x7a5a30, solid: false, double: true });
  turned(m, -8.2, top + 1.95, -7.6, [[0, 0.3], [0.3, 0.36], [0.5, 0.2]], 8, { tint: hue.lamp, glow: 1, solid: false });
  m.lamp(-7.4, top + 1.6, -6.8, hue.lamp, 21, 2.5);
  r.halo(-8.2, top + 2, -7.6, hue.lamp, 3, 0.6);
  // The stool that goes with it, and what the Reachers counted on.
  turned(m, -0.6, 3, -2.4, [[0, 1.6], [0.3, 1.7], [0.45, 1.5]], 12, { ...turnedWood, tint: 0xa87c50 });
  for (let i = 0; i < 3; i++) {
    const a = i * 2.09 + 0.4;
    beam(m, [-0.6 + Math.sin(a) * 0.7, 3.05, -2.4 + Math.cos(a) * 0.7], [-0.6 + Math.sin(a) * 1.7, 0, -2.4 + Math.cos(a) * 1.7], 0.26, 0.26, { ...turnedWood, tint: 0xa87c50 });
  }
  // The bottom wire is for thousands, and one of those is missing: where it hung the wire is still bright (it is in the hatch).
  for (const x of [4.2, 9.35]) m.box(x, 0.86, 10.76, 0.24, 0.24, 0.6, wood, 'n');
  m.bar([4.2, 0.98, 10.62], [9.35, 0.98, 10.62], 0.06, deco({ tex: 'iron', tint: 0x9a8468 }), 5);
  m.bar([5.5, 0.98, 10.62], [7.05, 0.98, 10.62], 0.075, deco({ tex: 'iron', tint: 0xf4e4c8, glow: 0.25 }), 5);
  for (const x of [4.88, 7.6, 8.68]) bead(m, x, 0.98, 10.62, 0.54, threads[0]);
  for (let k = 0; k < 4; k++) {
    const y = 2 + k * 1.5;
    m.bar([4.5, y, 11.2], [9.3, y, 11.2], 0.05, deco({ tex: 'iron', tint: 0x9a8468 }), 5);
    for (let i = 0; i < 7; i++) turned(m, 4.9 + i * 0.42 + (i > (k * 2 + 2) % 7 ? 1.4 : 0), y - 0.3, 11.2, [[0, 0.1], [0.3, 0.34], [0.6, 0.1]], 7, deco({ ...turnedWood, tint: threads[i === 3 ? 2 : 0] }));
  }
  for (const x of [4.2, 9.35]) m.box(x, 0, 11.2, 0.24, 7.8, 0.4, wood, 'b');
  m.box(6.8, 7.8, 11.2, 5.4, 0.3, 0.4, wood);
  // The rope ladder's landing.
  stair(m, 0.3, 0, -7.3, 2.8, 2, 2.4, { ...wood, cell: 3 }, {});
  ledge(m, 0.3, 0, -10.6, 3.6, 2, 1.6, { ...wood, cell: 3 }, { top: boards, open: 'ns' });
  stack(m, 6.6, 0, -9.9, 5.6, 3, { deep: 1.4, shelf: 2.2, each: 1.3, flat: false });
  quills(m, 8.6, 0, 2.4, { n: 4, wide: 1.4, size: 0.8 });
  clutter(m, 3.5, 0, -8.6, 0.4, ['crate', 'book', 'book', 'jar'], { tint: 0xa8845a, wide: 2, n: 4 });
  lampHung(m, r, 4.6, 11.4, 1.4, 5.4, { reach: 15, power: 1.9, size: 1.3 });
  // A round of blue cloth, for whoever is far from home, and the way they have been so far, on a string along the wall.
  for (const [R, up, tint] of [[2.7, 0.03, 0x3f6a94], [2.35, 0.045, 0xe8cfa4], [2.2, 0.06, 0x3f6a94], [1.2, 0.075, 0xd89a48], [1, 0.09, 0x2f4f78]]) m.poly(Array.from({ length: 16 }, (_, i): P => [4.6 + Math.sin((i / 8) * Math.PI) * R, up, -0.6 + Math.cos((i / 8) * Math.PI) * R]), { tex: 'cloth', tint, solid: false, cell: 99 });
  skeins(m, [9.1, 7.4, -7.6], [9.1, 7.4, 5.6], 5, { long: 2.8 });
  for (const [z, k] of [[-8, 0], [-3.5, 3], [1, 4]]) lit(m, 9.35, 8.2, z, -W, DYES[k], { w: 1.3, h: 1.5 });
  r.mark('quillon', 4.6, 0, -0.6, -W);
  warp(m, r, 1, 9, 10.7, 10.7, { n: 8, z0: -11.45, z1: 11.45 });
  worn(m, [[8.8, 7], [3.4, 5], [2.6, -4.6], [0.4, -6.8]]);
}

const shapes: Shapes = {
  beltfoot(m, r) {
    doorways(m, r, { long: { 'cr-1': 0 } });
    r.mark('spawn.cr-belt', 12.08, 0.04, -3, -1.19);
    r.mark('spawn.cr-1', 6.3, 12.04, 15.8, -2.22);
    r.floor({ ...ground, tint: 0xdaac89, glow: 0.045 });
    r.walls(walling, { reveal: boards });
    r.ceiling(darker(walling));
    uprights(m, r, rows);
    // The head of the second belt is a storey of its own: the gallery to the way out, on ties from wall to wall.
    deck(m, -13.4, 11.6, 13.4, 17.4, 12, { open: 'sew' });
    for (const x of lines(r, 0)) tie(m, [x, 11.6, 11.6], [x, 11.6, 17.4]);
    for (const x of [-12.9, -2, 10]) brace(m, [x, 11.6, 11.8], [x, 7.6, 17.2]);
    railing(m, [[-9.4, 12, 11.8], [13.2, 12, 11.8]], { style: 'wood', tint: 0x9a7e58 });
    // Halfway, where one belt hands over to the other.
    deck(m, -13.4, -11.9, -1.5, -7.2, 6.4, { open: 'w' });
    tie(m, [-13.4, 5.7, -10], [-2.4, 5.7, -10]);
    for (const x of [-12.4, -7]) brace(m, [x, 6, -7.6], [x, 2.6, -11.8]);
    for (const x of [-12.4, -7]) m.box(x, 0, -11.6, 0.4, 6.1, 0.4, post, 'tb');
    railing(m, [[-8.6, 6.4, -7.4], [-1.8, 6.4, -7.4], [-1.8, 6.4, -11.7]], { style: 'wood', tint: 0x9a7e58 });
    bed(m, BELTS[0], [0.26, 0.51, 0.8], true);
    bed(m, BELTS[1], [0.32, 0.62, 0.9]);
    // Board in the low end. Below head height there is no way under the rollers.
    const toe = BELTS[0].a, knee = at(BELTS[0], 0.26);
    for (const side of [-1, 1]) {
      const z = toe[2] + side * (BELT_WIDE / 2 + 0.14);
      const [a, b] = side > 0 ? [toe, knee] : [knee, toe];
      m.quad([a[0], 0, z], [a[0], a[1], z], [b[0], b[1], z], [b[0], 0, z], wood);
    }
    m.box(knee[0], 0, knee[2], 0.2, knee[1] - 0.2, BELT_WIDE, post, 'b');
    // Whoever stays on the first one goes where lint goes.
    hopper(m);
    m.zone('trigger', -12.3, 0, -14, 2.2, 0.9, 6, { id: 'lint' });
    sign(m, -9.4, 7.6, -17.36, 1.6, 0.8, 0, { tex: 'label', tint: hue.brass });
    r.mark('hopper', -12.3, 0.16, -14);
    // The wheel that drives them hangs on the far wall, straight across from the way in.
    r.mark('wheel', -11.64, 5, 2.6, W);
    m.bar([-13.3, 5, 2.6], [-11, 5, 2.6], 0.29, strap, 10);
    m.box(-12.94, 4.64, 2.6, 0.86, 0.72, 6.25, { ...post, solid: false });
    for (const z of [-0.4, 5.6]) beam(m, [-12.9, 1.6, z], [-12.9, 4.74, 2.6], 0.42, 0.54, { ...post, solid: false });
    m.box(-13.1, 4.2, 2.6, 0.7, 1.6, 1.6, post);
    for (const z of [-0.4, 5.6]) m.box(-13, 0, z, 0.7, 10, 0.5, post, 'b');
    m.box(-13, 9.6, 2.6, 0.7, 0.6, 6.6, post);
    lampOn(m, r, -12.68, 7.4, -0.4, W, { reach: 10, power: 1.45 });
    stack(m, 11.7, 0, 6.6, 8, 4, { yaw: -W, deep: 1.6, shelf: 2.6 });
    stack(m, -4, 0, 15.6, 15, 4, { yaw: Math.PI, deep: 1.6, shelf: 2.6, flat: false });
    nook(m, r, 6.6, 0, 9.6, 'baskets', { s: 3.2, yaw: 2.6 });
    bobbin(m, 11, 0, -9.4, 2.4, { tint: threads[0], loose: true });
    bobbin(m, 2.4, 0, 12, 1.8, { tint: threads[2], lie: true, yaw: 0.4 });
    lampOn(m, r, 13.3, 4.4, -5.6, -W, { reach: 10 });
    lampOn(m, r, -2, 9.2, -9.55, 0, { reach: 12, power: 1.2 });
    lampHung(m, r, 6.3, 23.4, 14.4, 4.6, { reach: 14, power: 1.5 });
    lampHung(m, r, -9, 23.4, 6, 4, { reach: 15, power: 1.1 });
    lampOn(m, r, -2, 3.4, 13.61, Math.PI, { reach: 9, power: 0.9 });
    warp(m, r, -7, 9, 21.6, 21.6, { n: 16, tint: 0xe9dcc0 });
    r.mark('den', 12, 0, 13);
    r.mark('den', 3, 0, 14);
    // The racks begin here, and so does the walk to them. Over the belt it is light, for whoever once picked the bits out of it.
    bays(m, r, 'n', -13, 13, 20);
    bays(m, r, 'w', -16.62, -1, 20, 2.65);
    bays(m, r, 'w', 6.2, 17, 20);
    bays(m, r, 'e', -16.62, -7, 20);
    // What the belt shakes off lies where it fell, and against everything it was swept to.
    bank(m, [
      [-2, -17.5, -17, -16.6, -0.03], [1, -17.5, -16.9, -15.9, 0.74], [4.5, -17.5, -16.6, -15.6, 1.25],
      [7, -17.5, -16.8, -15.7, 1.06], [10, -17.5, -16.5, -15.3, 1.54], [12.1, -17.5, -16.2, -14.6, 1.31], [13.5, -17.5, -16.5, -13.7, 0.82],
    ], true);
    // Turn the arriving feet round the low end of the belt, clear of its legs.
    bank(m, [
      [-8.4, -6.9, -6.3, -5.9, -0.03], [-6.4, -7.9, -6.6, -5, 0.66], [-3.1, -8.6, -6.9, -4.7, 1.02],
      [-0.8, -9.4, -7.7, -5.1, 1.21], [1.7, -10.7, -8.3, -5.7, 1.49], [4.3, -11.5, -9.3, -6.8, 1.65],
      [5.9, -11.5, -9.7, -7.5, 1.28], [6.9, -11.1, -9.8, -8.5, 0.69], [7.5, -10.5, -9.9, -9.4, -0.03],
    ]);
    for (const [a, b] of [[[-13.2, -3], [-13.2, -16]], [[13.2, -14], [13.2, -7]], [[-7, -17.2], [-2, -17.2]], [[3, 15.5], [-11, 15.5]], [[-13.2, 16], [-13.2, 7]]] as [[number, number], [number, number]][]) drift(m, a, b, 0.5);
    litter(m, 3, 0, 2, 4, 12);
    litter(m, 8.6, 0, -11, 1, 7);
    worn(m, [[-9, 9], [2, 7], [8, 1], [9.4, -6]]);
    // What comes up is weighed, on the first upright one sees.
    scales(m, -1.15, 2);
    // Warm metal at the balance, then the same colour stitched along the turn between belts.
    for (const s of [-1, 1]) {
      const z = 2 + s * Math.cos(0.2) * 4.3, y = 1.05 + s * Math.sin(0.2) * 4.3;
      turned(m, -1.15, y + 0.26, z, [[0, 1.84], [0.04, 1.89], [0.09, 1.87]], 22, deco({ tex: 'iron', tint: 0xffca7c, glow: 0.45 }), { caps: false });
    }
    m.lamp(0.7, 4.8, -1.8, 0xffcf87, 9, 2.3);
    runner(m, [[-11.6, -11.68], [-11.5, -10.55], [-11, -8.55]], 1.7, 0xa25038, 6.4);
    curvedRunner(m, [[10.46, -3], [9.2, -3.9], [8.92, -5.7], [9.65, -8.6], [9.4, -12], [8.6, -13.5]], 0, 0x883e34, 1.5);
    // Each belt sits in a pair of iron cheeks, strapped to the bearers.
    for (const { a, b } of BELTS) {
      const alongX = a[2] === b[2];
      for (const s of [-1, 1]) {
        const lip = (p: P): P => [p[0] + (alongX ? 0 : s * 1.26), p[1] - 0.03, p[2] + (alongX ? s * 1.26 : 0)];
        beam(m, lip(a), lip(b), 0.09, 0.16, { ...strap, solid: false, tint: 0xd79456, glow: 0.21 });
      }
    }
    lampOn(m, r, -1.52, 11, 2, W, { reach: 13, power: 2 });
    // And over the way out hangs what it was all picked and dyed into: a year of it in five sacks, and somebody's windows behind.
    beam(m, [-13.6, 22.6, 15.7], [13.6, 22.6, 15.7], 0.6, 0.6, { ...post, solid: false });
    for (const [x, y, s, tint] of [[-11.4, 16.2, 1, 0xf08c94], [-6.7, 15.4, 1.05, 0xffbe3c], [1.7, 15.8, 1.05, 0x2cb4a8], [6.6, 17.6, 0.85, 0x88b858], [12, 16, 0.95, 0x9468d8]]) sack(m, x, 22.4, 15.7, y, s, tint);
    for (const [x, k] of [[-9, 1], [-4.2, 3], [3.9, 0]]) lit(m, x, 14.2, 17.4, Math.PI, DYES[k]);
    bays(m, r, 's', 4.6, 13.2, 11);
    slung(m, 7.4, 23.4, -2, 14.5, DYES[3], 'basket');
    slung(m, 4.8, 23.4, 5, 17.5, DYES[1]);
    slung(m, -9.4, 23.4, 9, 16, DYES[4], 'basket');
    // The hanks hang below the gallery, on a rail strapped to the joists.
    m.box(0, 10.77, 12.2, 26.9, 0.19, 0.2, { ...post, solid: false }, 'we');
    for (const x of lines(r, 0)) m.box(x, 10.75, 12.2, 0.16, 0.66, 0.25, strap, 't');
    skeins(m, [-13, 10.9, 12.2], [12, 10.9, 12.2], 13, { long: 2.4, rod: false });
    lampHung(m, r, 5.4, 23.4, 1, 15.4, { reach: 16, power: 1.7, size: 1.3 });
    worn(m, [[12.6, -3.4], [9.4, -6], [8.8, -11.6]], 0.006);
    runner(m, [[-10.6, 14], [-5.6, 12.8], [2.4, 12.8], [5.6, 14.6], [6.3, 17.3]], 1.6, 0xe8826a, 12.02);
    // Up there the boards have shrunk, and the afternoon gets as far as the scales.
    cracks(m, r, 's', -13, 13, 14.6, 21, 8, { power: 0.8 });
    day(m, r, 3.4, 0, -1.6, 3.6, { strips: 4, long: 9, seen: false });
    day(m, r, -6.6, 0, 2.2, 2, { strips: 2, long: 7, seen: false });
    // The carrier's upright backboard comes to the bar under the handle.
    m.hand(3.4, 0, -4.6, 1.45, () => m.box(0, 0.65, -1.24, 1.3, 1.02, 0.08, wood, 'b'));
    trolley(m, 3.4, 0, -4.6, 1.45, { load: [DYES[2], DYES[2], DYES[1]] });
    for (const x of [5, -4]) lampHung(m, r, x, 23.4, -12.4, 13.6 - (x < 0 ? 3 : 0), { reach: 12, power: 1.6 });
  },

  lowracks(m, r) {
    bleached(m, 0.85);
    r.floor({ ...ground, tint: 0xf0b47c, glow: 0.06 });
    // Keep the sill lamp to the jamb, clear of the thread coming down beyond it.
    doorways(m, r, { lampX: { 'cr-thrums': 0.96 } });
    // The south end and the south-west side are only boarded as high as somebody could be bothered. Over that it is uprights, and the afternoon.
    const face = { ...walling, cell: 4 };
    for (const s of ['n', 'e'] as const) r.wall(s, face, { reveal: boards });
    gapped(m, r, 'w', face, 4.4, 36, 7.9, r.h);
    gapped(m, r, 's', face, -18, 18, 8.6, r.h);
    r.outlook();
    r.daylight();
    rafters(m, r, { ...darker(walling), cell: 5 }, 20);
    uprights(m, r, rows);
    const X = lines(r, 0),
      Z = lines(r, 2);
    // Ties across at the level every room of the Creel has them.
    for (const z of Z) tie(m, [-17.4, 20, z], [17.4, 20, z], 0.6);
    for (const z of [-28, -16, -4]) tie(m, [-17.4, 13.7, z], [-6, 13.7, z], 0.5);
    // Headroom over the chute's lookout. The last length bears on the same posts, one storey higher.
    for (const x of X) {
      if (x !== -6) tie(m, [x, 19.4, -35.4], [x, 19.4, 35.4], 0.5);
      else {
        tie(m, [x, 19.4, -35.4], [x, 19.4, 20], 0.5);
        tie(m, [x, 22.6, 20], [x, 22.6, 32], 0.5);
        tie(m, [x, 19.4, 32], [x, 19.4, 35.4], 0.5);
      }
    }
    // Shelves to the vanishing point. Those within reach are real, the rest are painted on boards that are real.
    stack(m, -15.4, 0, -22, 26, 4, { yaw: W, deep: 1.9, each: 2.5, full: 0.34, flat: false });
    // Under the gallery it would be night, and that is the side one goes up on.
    for (const z of [-12.5, -24]) m.lamp(-11.6, 5.4, z, 0xffb878, 13, 1.7);
    street(m, -15.46, 9.4, W, 33, 2, 1.8, 1);
    street(m, 15.4, -5.5, -W, 37, 9, 1.9, 1);
    street(m, 15.4, 24.5, -W, 21, 9, 1.9, 1);
    // Thread that was being drawn when it stopped: whole hanks of it, slack, from one side of the street to the other and on up to the roof.
    for (const [a, b, sag_, n] of [[[-17.2, 18.6, 20], [14.9, 23, 13], 5.6, 4], [[14.9, 25, 2], [-5.6, 19.2, -3.8], 1.8, 4], [[-5.6, 28, -15.8], [14.9, 21, -13], 5, 4], [[14.9, 24, -22], [6, 27, -28], 3, 3], [[-17.2, 23, 8], [5.6, 29.6, 31.7], 5, 3]] as [P, P, number, number][]) hank(m, a, b, sag_, n);
    // The gallery the two western doors open on.
    deck(m, -17.4, -35.4, -11.4, 3.6, 14, { open: 'wn' });
    // A ledger runs behind all the knees, with struts back to the west wall.
    m.box(-15.23, 9.49, -16, 0.62, 0.65, 37.6, { ...post, solid: false });
    for (const z of [-33, -24, -13, -1]) beam(m, [-15.23, 9.81, z], [-17.51, 8.3, z], 0.48, 0.54, { ...post, solid: false });
    for (const z of [-34, -28, -22, -16, -10, -4, 2]) brace(m, [-11.7, 13.6, z], [-15.2, 9.8, z]);
    railing(m, [[-11.6, 14, -29.4], [-11.6, 14, -21.6]], { style: 'wood', tint: 0x9a7e58 });
    railing(m, [[-11.6, 14, -18.4], [-11.6, 14, -6.6]], { style: 'wood', tint: 0x9a7e58 });
    onLedger(m);
    // Six metres of it are gone, before the door and in full view of it: a dash. Whoever hasn't got it in them comes down three metres lower, on
    // the boards that fell, and gets up again by a bobbin.
    deck(m, -5.5, -6.4, 1.8, -2.2, 14, { open: 'w' });
    railing(m, [[-5, 14, -2.4], [1.6, 14, -2.4]], { style: 'wood', tint: 0x9a7e58 });
    tie(m, [-17.4, 11, -4], [-6, 11, -4], 0.5);
    deck(m, -11.6, -7.6, -5.2, -0.8, 11.3, { open: 'w' });
    // The sheave block still hangs under the broken end of the gallery. One
    // cheek has split away. The soft wood of the other will take a pin.
    const winding = deco({ tex: 'twist', tint: 0x62d59b, uv: 0.5, glow: 0.38 });
    m.box(-5.52, 9.14, -2.4, 0.54, 1.86, 1.94, { ...wood, tint: 0xf3c38a }, 't');
    for (const z of [-3.18, -1.62]) {
      m.box(-5.5, 9.07, z, 0.64, 2, 0.16, strap, 't');
      beam(m, [-5.59, 9.32, z], [-7.47, 10.99, z], 0.18, 0.23, deco(wood));
    }
    // The slack end lies on the press within sight of the first reel.
    m.bar([-5.81, 9.75, -2.4], [-6.18, 9.75, -2.4], 0.69, winding, 12);
    m.bar([-6.18, 9.75, -2.4], [-6.28, 9.75, -2.4], 0.75, deco(turnedWood), 12);
    for (const y of [9.26, 10.58]) m.bar([-5.24, y, -3.14], [-5.24, y, -1.66], 0.057, winding, 6);
    tube(m, [[-6, 9.75, -1.73], [-5.05, 4.32, -0.1], [-4.8, 4.27, 0.14], [-3.3, 4.27, 0.38],
      [-2.67, 4.27, 0.32], [-2.35, 4.27, 0.15], [-2.28, 4.27, -0.14], [-2.52, 4.27, -0.39],
      [-3.3, 4.27, -0.46], [-3.8, 4.27, 0.1]], 0.061, winding, { n: 5 });
    for (const z of [-7.2, -1.2]) for (const x of [-11, -6.4]) hanger(m, [x, 11, z], [x < -8 ? -11.8 : x, x < -8 ? 13.4 : 19.4, x < -8 ? z : -4 + (z + 4.2) * 0.2], { hold: false });
    bobbin(m, -10.4, 11.3, -5.4, 1.1, { tint: RED, wide: 0.66 });
    // Where it broke off, on both sides, and what of it is lying down there.
    [0.5, 0.18, 0.72, 0.3, 0.1, 0.62, 0.42, 0.24].forEach((k, i) => {
      const z = -6.13 + i * 0.52;
      m.box(-5.5 - k / 2, 13.9, z, k, 0.09, 0.44, { ...boards, solid: false }, '');
      m.box(-11.4 + (0.8 - k) / 2, 13.9, z, 0.8 - k, 0.09, 0.44, boards, '');
    });
    for (const [x, z, yaw, long] of [[-7.4, -6.3, 1.2, 2.2], [-8.6, -1.8, 1.9, 1.7], [-6.9, -2.2, 0.5, 1.3]]) m.at(x, 11.31, z, yaw, () => m.box(0, 0, 0, 0.44, 0.09, long, { ...boards, solid: false }, 'b'));
    // First road: on the ground, straight ahead of whoever comes up from the town, where nothing can go wrong. It ends against a
    // cupboard one can't get up without it.
    for (const q of ROADS) {
      rails(m, q.a, q.b, GAUGE);
      for (const [p, k] of [[q.a, -1], [q.b, 1]] as const) {
        const s = Math.sign(q.b[2] - q.a[2]) * k;
        bufferBeam(m, p[1], p[2], s);
        for (const x of [-1, 1]) buffer(m, p[0] + (x * GAUGE) / 2, p[1], p[2] + s * 0.2, s);
      }
    }
    bobbin(m, 2.7, 0, 24.6, 1.2, { tint: RED, wide: 0.6 });
    press(m, 0, 0, -1, 11, 4.2, 12);
    // Sliding doors on the track under the lip of the first press.
    for (const s of [-1, 1]) {
      for (const [x, z, yaw, span] of [[0, -1 + s * 6, s > 0 ? 0 : Math.PI, 10.6], [s * 5.5, -1, s * W, 11.6]]) {
        m.at(x, 0, z, yaw, () => {
          const oak = { ...post, solid: false as const }, trim = darker(oak, 0.68);
          for (const y of [0, 3.66]) m.box(0, y, 0.08, span, 0.34, 0.21, trim, 'n');
          for (const dx of [-span / 6, span / 6]) m.box(dx, 0.32, 0.07, 0.2, 3.39, 0.18, trim, 'ntb');
          const cx = x ? s * span / 3 : 0;
          m.box(cx, 0.31, 0.06, span / 3 - 0.12, 3.38, 0.12, oak, 'ntb');
          for (const y of [0.54, 3.15]) m.box(cx, y, 0.14, span / 3 - 0.22, 0.24, 0.09, trim, 'n');
          sign(m, cx, 1.64, 0.12, 1.44, 0.82, 0, { tex: 'label', tint: hue.beech });
        });
      }
    }
    // Second road: the same thing with four metres under it.
    press(m, 2.4, 0, -30.4, 11.4, 6.1, 5.4);
    press(m, 6, 6.1, -30.4, 4.2, 2.2, 5.42);
    deck(m, -2.8, -34, 3.9, -30.5, 10.1);
    // As at the first one, something to get up on it by, and the same between the first and the second.
    bobbin(m, 0.2, 10.1, -31.3, 1, { tint: RED, wide: 0.72 });
    bobbin(m, 0, 4.2, -6, 1, { tint: RED, wide: 0.72 });
    for (const x of [-2.4, 3.5]) for (const z of [-30.9, -33.6]) m.box(x, 6.1, z, 0.4, 3.7, 0.4, post, 'tb');
    for (const x of [-2.4, 3.5]) {
      m.box(x, 5.64, -33.21, 0.49, 0.51, 1.4, { ...post, solid: false });
      beam(m, [x, 4.45, -33.05], [x, 5.85, -33.75], 0.29, 0.34, { ...post, solid: false });
    }
    // The middle road spans the gap between the two presses. Its sleepers bear on
    // two long timbers, scarfed over the crossbeam between the painted posts.
    const stock = { ...post, solid: false as const, tint: 0x825342 };
    for (const s of [-1, 1]) {
      const x = s * GAUGE / 2;
      m.box(x, 3.29, -17.35, 0.36, 0.4, 20.88, stock, 'ns');
      for (const [z, dir] of [[-27.7, 1], [-7, -1]]) {
        m.box(x, 2.82, z + dir * 0.16, 0.56, 0.48, 0.4, stock);
        beam(m, [x, 1.82, z], [x, 3.34, z + dir * 1.78], 0.26, 0.31, stock);
      }
      beam(m, [s * 6, 1.42, -16], [s * 3.25, 2.93, -16], 0.27, 0.32, stock);
      m.box(x, 3.24, -16, 0.42, 0.48, 0.22, strap);
    }
    m.box(0, 2.8, -16, 12, 0.5, 0.5, stock, 'we');
    // Third road: back the way one came, over the first two, hung between the uprights.
    for (const [z, to] of [[-28, -28], [-16, -16], [-4, -7.8]]) for (const x of [-6, 6]) tie(m, [x, 9.7, z], [x > 0 ? 0.6 : -0.6, 9.7, to]);
    // The goods chute to the Thrums. Seventeen metres of iron bolted to the Post, and the way in is at the top.
    const w0 = -10,
      e0 = -4.2,
      cx = (w0 + e0) / 2,
      z0 = 28.6,
      dz = 35.4 - z0,
      zm = (z0 + 35.4) / 2;
    // No gate here. The wire guard and its steel crown both turn the needle. Go over by the rings or Ladder.
    const head = 10.1;
    const wires = (x: number, z: number, yaw: number, span: number, count: number) => m.at(x, 0, z, yaw, () => {
      const wire = deco({ tex: 'iron', tint: 0xdaab65, glow: 0.18 });
      const step = span / count;
      for (let i = 0; i < count; i++) {
        const x0 = i * step - span / 2;
        for (const side of [0, 1]) {
          const mesh: P[] = Array.from({ length: 5 }, (_, j) => [x0 + ((side + j) % 2) * step, 0.2 + j * (head - 0.2) / 4, side ? 0.016 : -0.016]);
          tube(m, mesh, 0.016, wire, { n: 3, caps: false });
        }
      }
      m.box(0, 0, 0, span, 0.29, 0.19, strap, 'b');
      m.box(0, head, 0, span, 17 - head, 0.2, { ...iron, cell: 4 });
    });
    wires(cx, z0, 0, e0 - w0, 10);
    wires(e0, zm, W, dz, 12);
    for (const [x, z] of [[w0, z0], [e0, z0], [e0, 35.4]]) m.box(x, 0, z, 0.24, head, 0.24, strap, 'tb');
    m.clip(e0, 0, zm, 0.2, head, dz, 'metal');
    m.clip(cx, 0, z0, e0 - w0, head, 0.2, 'metal');
    // The Post begins at 30 on plan, but the corner is cut off. Seat the return on the flat beyond the bevel.
    const seat = 30 + CHAMFER, cheek = (z0 + seat) / 2;
    m.box(w0, 0, cheek, 0.2, 17, seat - z0, { ...iron, cell: 4 }, 'b');
    m.box(w0, 0, seat, 0.29, 17.03, 0.38, strap, 'b');
    m.box(w0, 0, cheek, 0.27, 0.3, seat - z0 - 0.12, strap, 'b');
    // Behind the packers the next wall is only inches away. Line that bay right up to the tie.
    m.box(-5.9, 8.6, 35.52, 8.1, 10.8, 0.24, walling, 'b');
    for (const x of [-9.87, -6, -1.93]) m.box(x, 8.56, 35.42, 0.26, 10.86, 0.33, post);
    for (const y of [11.31, 16.56, 19.13]) m.box(-5.9, y, 35.32, 8.15, 0.27, 0.2, post);
    // Somebody could not see that much bare iron without putting shelves on it.
    m.at(e0 + 0.1, 0, zm, W, () => {
      const wide = dz - 0.5, frame = deco({ ...post, foot: 0, cell: 6 });
      panels(m, 3.2, () => m.quad([-wide / 2, head, 0.06], [wide / 2, head, 0.06], [wide / 2, 16.5, 0.06], [-wide / 2, 16.5, 0.06], { tex: 'spools', solid: false, cell: 4, glow: 0.3 }));
      // The backs of the three empty bays now show through the wire.
      for (let j = 0; j <= 5; j++) m.box(0, 0.42 + j * 3.2, 0.2, wide + 0.3, 0.14, 0.4, frame, j < 3 ? '' : 'n');
      for (const s of [-1, 0, 1]) {
        const x = (s * wide) / 2;
        m.box(x, 0, 0.17, 0.24, 16.6, 0.34, frame, 'nb');
        socket(m, x, 0, 0.17, 0.34, strap, { h: 0.22, out: 0.075 });
        m.quad([x + 0.12, 0, 0.01], [x - 0.12, 0, 0.01], [x - 0.12, head, 0.01], [x + 0.12, head, 0.01], { ...frame, solid: false });
      }
    });
    for (const y of [5.6, 11, 16.6]) {
      m.box(cx, y + 0.02, z0, e0 - w0 + 0.34, 0.34, 0.4, strap);
      m.box(w0, y + 0.04, cheek, 0.33, 0.3, seat - z0 + 0.32, strap);
      beam(m, [w0, y + 0.19, seat - 0.07], [w0 - CHAMFER, y + 0.19, 29.93], 0.16, 0.24, strap);
    }
    sign(m, cx, 12.2, z0 - 0.12, 4.2, 2.1, Math.PI, { tex: 'label', tint: hue.brass });
    day(m, r, -8.6, 0, 22, 4.4, { long: 8, seen: false });
    day(m, r, -9.2, 0, 5, 3.4, { long: 8, seen: false });
    // One purchase on each side, then the same high ring over the lip. Neither pull crosses the iron.
    ringArm(m, r, [-6, 21.6, 32], [-7.8, 19.6, z0]);
    ringArm(m, r, [w0, 8.3, 30.1], [-8.55, 7.45, 30.1]);
    // Beside the upright the wire is patched, all the way up, and at the top is where the packers stood: their boards, their lamp, and a bale that never went down.
    const patch = 3.6, zp = 32.1;
    for (const z of [30.66, 33.54]) m.box(e0 - 0.015, 0, z, 0.112, 17.1, 0.22, deco(post), 'b');
    m.at(e0 - 0.02, 0, zp, -W, () => crated(m, patch, 17.1));
    m.clip(e0 - 0.03, 0, zp, 0.2, 17.1, patch, 'wood');
    // Three short flights round the post. The next floor is always beside the climber.
    // Turn on the boards, then come back the other way. A missed kick only costs this flight.
    const tread = { ...boards, tint: 0xf1bb80, foot: 0, cell: 2 },
      bolt = deco({ tex: 'brass', tint: hue.brass });
    for (const z of [28.83, 35.26]) m.box(-4.29, 0, z, 0.23, 16.97, 0.22, post, 'b');
    for (const [i, y] of [0, 5.75, 11.5].entries()) {
      const south = i === 1, inner = south ? 32.5 : 31.48, outer = south ? 35.26 : 28.83;
      for (const z of [inner, outer]) {
        m.box(-5.36, y, z, 2.08, 5.75, 0.2, tread, y ? '' : 'b');
        for (const h of [0.13, 2.85, 5.47]) {
          m.box(-5.36, y + h, z, 2.11, 0.12, 0.24, strap);
          for (const x of [-6.24, -4.48]) m.box(x, y + h + 0.022, z, 0.07, 0.076, 0.27, bolt);
        }
        // Cap the exposed end grain.
        m.box(-6.4, y, z, 0.08, 5.75, 0.215, deco(post));
      }
      if (i === 2) break;
      const z1 = south ? 28.73 : 32.4, z2 = south ? 31.6 : 35.38, top = y + 5.75;
      deck(m, -6.4, z1, -4.31, z2, top, { open: 'w', joist: false });
      deck(m, -7.72, south ? z1 : 29.45, -6.4, south ? 34.6 : z2, top, { open: 'e', joist: false });
      for (const z of [31.73, 32.27]) brace(m, [-7.49, top - 0.49, z], [-6.35, top - 1.7, z]);
      // The landing's underside, bright enough to pick out from the shutter.
      const lining = deco({ ...boards, tint: 0xffcf91, cell: 0.58, glow: 0.09 }),
        lampZ = south ? 30.56 : 33.66;
      m.box(-6.88, top - 0.38, south ? 31.67 : 32.41, 0.98, 0.08, 5.19, lining, 't');
      m.box(-5.36, top - 0.38, (z1 + z2) / 2, 1.43, 0.08, z2 - z1 - 0.68, lining, 't');
      lampHung(m, r, -6.94, top - 0.37, lampZ, 1.13, { reach: 8, power: 2.4, size: 1.28, color: 0xffb348 });
    }
    lampOn(m, r, -6.43, 2.3, 31.5, -W, { reach: 6, power: 1.45 });
    // Step out on the hall side with the red draw and the first reel straight ahead.
    deck(m, -7.55, 27.04, -4.28, 28.73, 17.25, { open: 's', joist: false });
    for (const x of [-7.31, -4.56]) brace(m, [x, 16.77, 27.29], [x, 15.22, 28.56]);
    // Outside, the two ends of the empty bay stand a kick apart. Only the full bay has a floor overhead.
    const end = -1.82, back = -3.76, span = end - back, middle = (end + back) / 2;
    for (const z of [28.85, 32, 35.15]) {
      const top = z === 28.85 ? 17.25 : 16.59;
      m.box(end - 0.16, 0, z, 0.32, top, 0.32, post, 'b');
      socket(m, end - 0.16, 0, z, 0.32, strap, { h: 0.3, out: 0.055 });
      const side = z === 32 ? -1 : 1;
      if (z !== 35.15) m.box(middle, 0, z + side * 0.2, span, top, 0.12, { ...boards, tint: 0xdc7854, cell: 2.5 }, 'b');
      for (let i = 0; i < 6; i++) {
        const y = 0.42 + i * 3.2;
        m.box(middle - 0.16, y, z, span - 0.25, 0.14, 0.31, deco(post));
        m.box(end, y, z, 0.035, 0.14, 0.19, strap);
        if (z === 35.15) continue;
        m.box(middle, y, z + side * 0.264, span, 0.14, 0.018, strap);
        for (const x of [back + 0.12, end - 0.16]) m.box(x, y + 0.03, z + side * 0.28, 0.08, 0.08, 0.04, bolt);
      }
    }
    for (let i = 0; i < 6; i++) {
      const y = 0.42 + i * 3.2;
      m.box(middle, y, 33.575, span, 0.14, 2.84, post);
      if (i < 5) for (const [j, z] of [33.04, 34.35].entries())
        bobbin(m, middle, y + 0.14, z, 1.8 + ((i + j) % 3) * 0.35, { wide: 0.24, tint: DYES[(i + 2 * j) % DYES.length], n: 7 });
    }
    deck(m, e0 - 0.3, 31.74, end + 0.1, 35.35, 17.25, { open: 'w', joist: false });
    m.at(-2.68, 17.25, 34.5, 0.12, () => {
      m.box(0, 0, 0, 1.1, 0.8, 1, { tex: 'lint', tint: 0xf0dcb4, solid: 'cloth', cell: 2 });
      for (const s of [-0.28, 0.28]) tube(m, [[s, 0, 0.52], [s, 0.8, 0.52], [s, 0.83, 0], [s, 0.8, -0.52], [s, 0, -0.52]], 0.035, deco({ tex: 'twist', tint: DYES[1] }), { n: 4, caps: false });
    });
    lampOn(m, r, -6.4, 15.9, 32, -W, { reach: 11, power: 2.25 });
    ringArm(m, r, [-6, 11.4, 20], [-8, 11.4, 24]);
    // Where the chimney lets you out: high on the north wall, and down from there by two shelves.
    deck(m, -6.4, -35.4, 3.4, -30.6, 22, { open: 'n' });
    for (const x of [-5.4, 2.4]) brace(m, [x, 21.6, -31], [x, 17.6, -35.2]);
    shelf(m, -9.2, 18, -33.4, 4.6, 4, { brackets: 2 });
    // The sun comes in over the low boarding on the south and west, across the whole width of the street.
    day(m, r, 5, 0, 15, 6.4, { from: 31 });
    day(m, r, 9.6, 0, -9, 5.2, { from: 37 });
    worn(m, [[-9.7, -34.5], [-10.36, -28], [-9.2, -19], [-8.8, -13], [-9.8, -6.7]], 0.018, 1.54);
    for (const [a, b] of [[[15.4, -23], [15.4, 13]], [[-15.4, 3], [-15.4, -34]], [[15.4, 16], [15.4, 34]], [[-6, 5], [-6, -7]], [[6, -33.2], [6, -27.7]]] as [[number, number], [number, number]][]) drift(m, a, b, 0.42);
    drift(m, [-3, -27.6], [8, -27.6], 0.5);
    litter(m, 11, 0, 5, 3.4, 9);
    litter(m, 4, 0, -20, 3, 7);
    // Everybody has always gone round by the east, and it shows.
    worn(m, [[0, 35], [2.6, 29.4], [8, 21], [8, -22], [16.6, -26.7]]);
    worn(m, [[8, -22], [-9.7, -22.6], [-9.7, -35.4]], 0.012);
    worn(m, [[-7.7, 28.2], [2.6, 29.4]], 0.024, 1.8);
    trolley(m, 13, 0, -21.6, 0.5, { load: [DYES[1], DYES[4], DYES[2]] });
    trolley(m, -11.6, 0, 18, 2.9, { load: [DYES[3], DYES[2]] });
    skeins(m, [-6, 7.6, 8.4], [-6, 7.6, 19.6], 8, { long: 2.6 });
    skeins(m, [6, 7.6, -15.6], [6, 7.6, -4.4], 6, { long: 2.2 });
    for (const [x, z, y, k] of [[-12, 20, 9.4, 1], [12, 8, 11.6, 4], [-1.4, 20, 13, 5]]) slung(m, x, 19.4, z, y, k === 1 ? RED : DYES[k], k === 3 ? 'basket' : 'bobbin');
    // Down here the crabs.
    nook(m, r, 11, 0, -14, 'bobbins', { s: 4 });
    bobbin(m, -11.4, 0, -2, 3.4, { tint: RED, loose: true });
    bobbin(m, 11.6, 0, 1, 3, { tint: threads[2], lie: true, yaw: 1.3, full: 0.5 });
    lampOn(m, r, -5.55, 5, 20, W, { reach: 13, power: 1.3 });
    // An arm on the post at the end of the first road, for a basket.
    beam(m, [5.8, 8.4, 8], [3.9, 8.4, 8], 0.24, 0.3, deco(post));
    beam(m, [5.7, 7.2, 8], [4.6, 8.3, 8], 0.16, 0.2, deco(post));
    r.mark('basket', 4.3, 7.9, 8, 0.5);
    // On the first press, in the corner by the step to the second road: what a Snips calls home, with what it calls its own.
    lair(m, NEST[0], NEST[1], NEST[2]);
    spot(r, 'cr-lint-nest', NEST[0], NEST[1] + 0.12, NEST[2]);
    for (const [x, y, z] of [[-3.4, 9.2, -4], [-3.4, 9.2, -16], [3.4, 9.2, -4], [3.4, 9.2, -16]]) r.mark('perch', x, y, z);
    lampOn(m, r, -6.45, 5, -16, -W, { reach: 13, power: 1.2 });
    lampOn(m, r, 3, 13, -35.3, 0, { reach: 10, power: 1.1 });
    lampOn(m, r, -17.3, 17.6, -27.4, W, { reach: 11, power: 1.3 });
    lampOn(m, r, -17.3, 17.6, -11, W, { reach: 11, power: 1.3 });
    lampHung(m, r, 0, 19.3, -16, 2.6, { reach: 16, power: 1 });
    // Low over where one stands between the presses and doesn't know where to: the crab that is late comes by under it.
    lampHung(m, r, 4.4, 19.3, -11.4, 13.4, { reach: 15, power: 1.9, size: 1.2 });
    lampHung(m, r, 6, 19.3, 32, 2.4, { reach: 15, power: 1.2 });
    lampOn(m, r, 17.3, 4.4, -24, -W, { reach: 10, power: 1.2 });
    warp(m, r, -14, 14, 29.5, 29.5, { n: 17 });
    for (const [x, z] of [[12, -9], [-12, 24], [12, 20], [-11, -13]]) r.mark('den', x, 0, z);
    for (const [x, z] of [[-9, -20], [9, 6], [-9, 6], [2, 20]]) r.mark('haunt', x, 0, z);
    r.mark('ladder', -11.3, 14, -20, W);
    r.mark('stall', 12.6, 0, -19.6, -W);
    racked(m, r, 'n', 4.4, 17, 8.4, 28.4);
    racked(m, r, 'w', -27, -12, 14, 30);
    redline(m);
    m.lamp(-13.4, 19.4, -7.7, 0xffb070, 15, 2.6);
  },

  counting(m, r) {
    // The runner at the ladder's door stops at the edge of its landing.
    doorways(m, r, { long: { 'cr-13': 2.1 } });
    r.floor(boards);
    // They counted on the walls as well, up from a painted dado, each wall for something else: the colour is what of.
    const dado = (tint: number): Coat => ({ tex: 'plaster', tint, solid: 'wood', foot: 0.4, cell: 3, glow: 0.08 }),
      tally = (high: number): Coat => ({ tex: 'tally', tint: high ? 0xf0cc90 : 0xc8a878, solid: 'wood', foot: high ? 0 : 0.4, cell: 3, glow: 0.06 });
    for (const [s, high, tint] of [['n', 2.4, 0x3f8f88], ['w', 0, 0x3f8f88], ['e', 2.4, 0xc87848]] as const) {
      if (high) r.wall(s, dado(tint), { to: high, reveal: boards });
      r.wall(s, tally(high), { from: high, reveal: boards });
    }
    r.ceiling(darker(walling));
    uprights(m, r);
    hatch(m, r, dado(0x8a6ab8), tally(2.4));
    // The office itself lies as it did before there was a hatch at its south end: two metres further north than the middle of the box.
    m.at(0, 0, -2, 0, () => office(m, r));
  },

  crabshelf(m, r) {
    // Down from the door to the best shell runs one strip of blue-green cloth, to and fro round a string of all the shells that were grown out of.
    const cloth = 0x2f8c88;
    doorways(m, r, { long: { 'cr-4': 0 } });
    r.floor(ground);
    r.walls({ ...walling, cell: 4 }, { reveal: boards });
    r.ceiling(darker(walling));
    cracks(m, r, 's', -14, 14, 6, 22, 7, { power: 0.9 });
    racked(m, r, 'w', -1.6, 17.2, 0, 12, 3);
    racked(m, r, 's', -15, 15, 0, 4.4, 2.2);
    uprights(m, r, { skip: (x, z) => Math.hypot(x, z) < 6 });
    const y0 = 18;
    // The way in is at the top of the queue, or the bottom, depending on who you ask.
    deck(m, -15.4, 5.6, -8, 17.4, y0, { open: 'ws' });
    for (const z of [6.4, 12, 16.6]) brace(m, [-8.4, y0 - 0.4, z], [-15, y0 - 5, z]);
    railing(m, [[-8.2, y0, 9.8], [-8.2, y0, 17]], { style: 'wood', tint: 0x9a7e58 });
    for (let i = 1; i < CRAB.length; i++) {
      const [x0, y1, z0] = CRAB[i - 1],
        [x1, y2, z1] = CRAB[i];
      gangway(m, [x0, y1, z0], [x1, y2, z1], 3.4, { cloth, landing: i === 1 ? 1.6 : 1.9, toFloor: y2 < 1 });
      if (y2 < 1) continue;
      ledge(m, x1, y2 - 0.3, z1, 3.8, 0.31, 3.8, wood, { top: boards });
      for (const s of [-1, 1]) m.box(x1 + s * 1.22, y2 - 0.6, z1, 0.2, 0.3, 4.1, deco({ ...post, foot: 0 }));
      // A round patch covers the join. Half lies flat on the landing, half turns up the incoming boards.
      const angle = Math.atan2(x0 - x1, z0 - z1), slope = (y1 - y2) / Math.hypot(x0 - x1, z0 - z1);
      for (const [radius, up, tint] of [[1.36, 0.075, cloth], [1.16, 0.088, 0xe8cfa4], [1.04, 0.101, cloth]])
        for (const half of [-W, W]) m.poly(Array.from({ length: 7 }, (_, k): P => {
          const a = half + k * Math.PI / 6;
          return [x1 + Math.sin(angle + a) * radius, y2 + up + radius * slope * Math.max(0, Math.cos(a)), z1 + Math.cos(angle + a) * radius];
        }), { tex: 'cloth', tint, solid: false, cell: 99 });
      // Each bend stands on a post of its own.
      m.box(x1, 0, z1, 0.6, y2 - 0.3, 0.6, post, 'tb');
      shoe(m, x1, 0, z1, 0.6);
      if (y2 > 3) for (const s of [-1, 1]) beam(m, [x1 + s * 1.7, y2 - 0.34, z1], [x1, y2 - 2.2, z1], 0.24, 0.26, deco(post));
    }
    curvedRunner(m, [[-15.95, 9.3], [-14.95, 9.3], [-12.3, 7.6], [-10.6, 7.1], [-9.6, 7.6]], y0, cloth, 1.5);
    curvedRunner(m, [[-8.449, 0.89], [-8.8, 0.1], [-8.15, -2.7], [-7.3, -7]], 0, cloth, 1.5);
    outgrown(m, 0, 23.2, 0.4);
    // There were days when the queue was longer than the room. For those there are cords on bobbins, to and fro, a dye to each lane; nobody has had to go
    // round them for years, and nobody has liked to take them away.
    for (let i = 0; i < 5; i++) {
      const z = 3.3 - i * 2.15,
        from = i % 2 ? -5.4 : -3.6,
        tint = [0xff9a6a, 0xffd070, 0x5cb0a0, 0xff8fa8, 0x9a84c8][i],
        stand = (k: number): P => [from + k * 3, 0, z + Math.sin(k * 2.3 + i) * 0.12];
      for (let k = 0; k < 4; k++) {
        const a = stand(k);
        turned(m, a[0], 0, a[2], [[0, 0.34], [0.09, 0.34], [0.12, 0.13], [0.78, 0.13], [0.8, 0.23], [0.88, 0.23]], 7, { ...turnedWood, tint: 0xf0d4a8, solid: 'wood' });
        turned(m, a[0], 0.3, a[2], [[0, 0.13], [0.04, 0.23], [0.34, 0.23], [0.38, 0.13]], 7, deco({ tex: 'wound', tint, uv: 0.8, glow: 0.4 }), { caps: false });
        if (!k) continue;
        const b = stand(k - 1);
        tube(m, sag([b[0], 0.72, b[2]], [a[0], 0.72, a[2]], 0.34, 6), 0.055, deco({ tex: 'twist', uv: 0.5, tint, glow: 0.4 }), { n: 5 });
      }
    }
    // What the queue is for: the best shell in the Creel, at the bottom, not quite big enough. A reacher's pole runs along it for a rail.
    r.mark('best', -7.2, 0, -8.6, 0);
    r.mark('gaff', -5.88, 0, -6.97);
    r.mark('bigger', -12.4, y0 + 0.5, 15);
    for (const [x, z] of QUEUE) r.mark('queue', x, 0, z);
    lampHung(m, r, 0, 23.2, 0, 4, { reach: 19, power: 1.3, size: 1.6 });
    lampOn(m, r, -15.3, 20.6, 13, W, { reach: 11, power: 1.4 });
    lampOn(m, r, 13.9, 8, -4, -W, { reach: 12, power: 1.1 });
    lampOn(m, r, 6, 3.4, 17.3, Math.PI, { reach: 13, power: 2 });
    lampHung(m, r, 7.6, 23.2, 10.4, 18.4, { reach: 11, power: 1.7 });
    // One hangs over the best shell alone, low, so that nobody in the queue can think of anything else.
    lampHung(m, r, -7.2, 23.2, -8.2, 18.2, { reach: 9, power: 2.6, size: 1.3 });
    lampHung(m, r, 0, 23.2, 0.4, 14.6, { reach: 17, power: 1.6, size: 1.3 });
    lampHung(m, r, 4.6, 8, -11.4, 2.2, { reach: 9, power: 1.3 });
    lampHung(m, r, 9.8, 12.8, 7.4, 2.6, { reach: 11, power: 1.4 });
    worn(m, [[-3.4, -8.6], [8, -8.6], [9.4, -7.2], [9.4, 13]]);
    // Everybody's place is painted on the boards, down to the smallest, and it has been painted again whenever there was one more.
    QUEUE.forEach(([x, z], i) => {
      const R = QUEUE_SIZE[i] * 0.56;
      for (const [k, up, tint] of [[1, 0.03, 0xf0d8a8], [0.84, 0.037, 0x5c4440]]) m.poly(Array.from({ length: 12 }, (_, j): P => [x + Math.sin((j / 6) * Math.PI) * R * k, up, z + Math.cos((j / 6) * Math.PI) * R * k]), { ...boards, tint, solid: false, cell: 99, glow: 0.12 });
    });
    // The cracks in the south wall reach as far as the middle of the floor, for an hour a day. It is that hour.
    day(m, r, -2.6, 0, 7.6, 3.4, { strips: 4, long: 12, seen: false });
    day(m, r, 4.2, 0, 3.4, 2, { strips: 2, long: 9, seen: false });
    day(m, r, 4.6, 0, 11.6, 3, { strips: 3, long: 6, seen: false });
    litter(m, -3, 0, -1, 3, 8);
    drift(m, [8, 15.6], [-12, 15.6], 0.45);
    street(m, 13.9, 0, -W, 26, 6, 1.4, 1);
    street(m, 3, -15.9, 0, 20, 6, 1.4, 1);
    warp(m, r, -10, 10, 22.8, 22.8, { n: 16 });
    nook(m, r, 11, 0, 12.5, 'bobbins', { s: 4, yaw: 2.4 });
    quills(m, -11, 0, 12, { n: 8, wide: 4, size: 1 });
    // The Reacher's door stands in a press of sheet iron. The only way in is a slot six metres up, and what faces it is the top of the
    // rack on the other side of the room: a long fall and then a long way across.
    const plate: Coat = { ...iron, tex: 'rust', tint: 0x7fa89c },
      fx = -11.2,
      [a, b] = [-13.2, -2.2],
      [sa, sb] = [-12.9, -9.9];
    m.box(fx, 0, (a + b) / 2, 0.24, 6, b - a, { ...plate, cell: 3 }, 'b');
    m.box(fx, 6, (sb + b) / 2, 0.24, 3.4, b - sb, { ...plate, cell: 3 }, 'b');
    m.box(fx, 6, (a + sa) / 2, 0.24, 3.4, sa - a, { ...plate, cell: 3 }, 'b');
    m.box(fx, 9.4, (a + b) / 2, 0.24, 6, b - a, { ...plate, cell: 3 }, 'b');
    for (const z of [a, b]) m.box((fx - 15.4) / 2, 0, z, 15.4 + fx, 15.4, 0.24, { ...plate, cell: 3 }, 'b');
    m.box((fx - 15.4) / 2, 15.4, (a + b) / 2, 15.6 + fx, 0.24, b - a + 0.3, { ...plate, cell: 3 });
    for (const y of [5.74, 9.36]) m.box(fx, y, (a + b) / 2, 0.42, 0.28, b - a + 0.3, strap);
    // It is the press the Reachers' tools were kept in: iron drawers from the floor to the top, all shut, and their names on them.
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 6; i++) {
        const [z, y, w] = [-16.1 + i * 2.52, 0.2 + j * 1.9, 2.3];
        if (z + w / 2 > sa - 0.1 && z - w / 2 < sb + 0.1 && y + 1.7 > 5.9 && y < 9.6) continue;
        const k = ((i * 7 + j * 5) % 5) / 5;
        m.box(fx + 0.17, y, z, 0.1, 1.68, w, deco({ tex: 'plain', tint: shade(0x6f9a90, 0.72 + k * 0.42) }), 'w');
        m.box(fx + 0.27, y + 0.42, z, 0.12, 0.14, 0.8, deco({ tex: 'iron', tint: hue.brass }), 'w');
        if ((i + j * 2) % 3) sign(m, fx + 0.2, y + 0.86, z, 0.7, 0.42, W, { tex: 'label', tint: 0xf0dcb0 });
      }
    // Iron on to the north wall as well, and a hood over the slot: nobody comes at it down the front.
    m.box(fx, 0, (a - 17.4) / 2, 0.24, 15.4, 17.4 + a, { ...plate, cell: 3 }, 'b');
    // Steep, so that hands don't stay on it: whoever comes in a little high should slip under, not end up on the roof.
    m.quad([fx, 11.9, b - 7], [fx, 11.9, -17.2], [fx + 1.9, 9.8, -17.2], [fx + 1.9, 9.8, b - 7], { ...plate, cell: 3, double: true });
    for (const z of [b - 7.1, -13.2]) beam(m, [fx + 0.1, 8.2, z], [fx + 1.8, 9.76, z], 0.12, 0.14, strap);
    // Inside the press the way back up is by the tool chests and the shelf
    // between them. The same brass pulls as on the outside, within reach here.
    const oak = { ...wood, tint: 0x916042, cell: 3 },
      brass = deco({ tex: 'iron', tint: 0xe1ad62 }),
      rail = { ...oak, tint: 0x613932, solid: false as const };
    for (const [x, z, w, h, depth, rows] of [[-13.4, -11.4, 3.4, 5.9, 3, 5], [-12.4, -8.9, 2, 1.7, 1.8, 2]]) {
      ledge(m, x, 0, z, w, h, depth, oak, { top: boards });
      const front = z + depth / 2, pitch = (h - 0.28) / rows;
      for (const side of [-1, 1]) {
        m.box(x + side * (w / 2 - 0.06), 0, front, 0.16, h - 0.06, 0.15, rail, 'nb');
        for (const y of [0, h - 0.23])
          m.box(x + side * w / 2, y, z, 0.08, 0.18, depth + 0.06, strap, y ? '' : 'b');
      }
      for (let i = 0; i < rows; i++) {
        const y = 0.13 + i * pitch;
        m.box(x, y, front, w - 0.18, 0.09, 0.12, rail, 'n');
        for (const u of rows > 2 ? [-0.82, 0.82] : [0]) {
          const v = y + pitch * 0.45;
          for (const dx of [-0.25, 0.25]) m.box(x + u + dx, v, front + 0.05, 0.085, 0.11, 0.14, brass, 'ns');
          m.box(x + u, v, front + 0.13, 0.65, 0.1, 0.09, brass);
        }
        if (rows > 2) sign(m, x, y + pitch * 0.62, front + 0.02, 0.66, 0.31, 0, { tex: 'label', tint: 0xebd3a4 });
      }
      m.box(x, h - 0.18, front, w + 0.06, 0.15, 0.18, rail);
    }
    shelf(m, -14.3, 3.7, -8.8, 1.9, 1.9, { thick: 0.4, brackets: 1, yaw: W });
    m.box(-15.3, 2.23, -8.8, 0.32, 1.34, 0.39, rail);
    lampHung(m, r, -13.2, 15.4, -7.7, 7.5, { reach: 12, power: 1.46 });
  },

  reacher(m, r) {
    doorways(m, r);
    r.mark('spawn.cr-14', 7.75, 4.04, 1.7, -1.91);
    r.floor({ ...boards, tint: 0xb29485 });
    r.walls(walling, { reveal: boards });
    r.ceiling(darker(walling));
    deck(m, 6, -9.4, 9.4, 9.4, 4, { open: 'nes' });
    const frame = { ...darker(post), solid: false as const };
    for (const z of [-8.6, 0.8, 8.6]) {
      m.box(6.7, 0, z, 0.4, 3.4, 0.4, post, 'tb');
      m.box(6.7, 0, z, 0.62, 0.52, 0.62, frame, 'b');
      m.box(6.72, 3.12, z, 0.76, 0.61, 1.1, frame);
      for (const s of [-1, 1]) if (Math.abs(z + s * 2) < 9) beam(m, [6.62, 1.88, z], [6.29, 3.56, z + s * 2], 0.36, 0.4, frame);
    }
    // A boarded loft with a single high light behind the chair.
    for (const z of [-8.92, -3.2, 3.2, 8.92]) {
      m.box(0, 10.48, z, 18.85, 0.96, 0.64, frame, 't');
      for (const s of [-1, 1]) {
        m.box(s * 9.08, 0, z, 0.69, 10.51, 0.7, frame, 'tb');
        beam(m, [s * 9, 8.15, z], [s * 6.2, 10.62, z], 0.48, 0.61, frame);
      }
    }
    for (const s of [-1, 1]) {
      m.box(s * 9.19, 0, 0, 0.46, 0.68, 18.8, frame, 'b');
      m.box(s * 9.02, 9.64, 0, 0.8, 0.81, 18.8, frame);
      m.box(0, 0, s * 9.15, 18.8, 0.69, 0.53, { ...frame, solid: 'wood' }, 'b');
      m.box(0, 8.02, s * 9.13, 18.8, 0.56, 0.57, frame);
    }
    m.at(-2.1, 0, 9.4, Math.PI, () => {
      for (const x of [-3.4, 3.4]) m.box(x, 0, 0.4, 0.65, 10.6, 0.78, frame, 'tb');
      for (const y of [2.55, 7.95]) m.box(0, y, 0.48, 7.7, 0.48, 1.01, frame);
      m.box(0, 2.9, 0.1, 6.2, 5.17, 0.12, deco({ tint: hue.day, glow: 0.68 }));
      for (const x of [-2.65, -1.48, -0.43, 0.46, 1.66, 2.7]) m.box(x, 2.97, 0.39, 0.7, 5.07, 0.49, frame, 'tb');
      m.box(0, 6.52, 0.69, 6.45, 0.24, 0.24, frame);
    });
    r.mark('shine', -4.12, 6.1, 8.66);
    r.mark('chink', -2.1, 7.2, 8.66);
    m.box(-5.2, 0, 1.2, 4.3, 0.19, 4.3, { ...frame, tint: 0x493837 }, 'b');
    // A chair by a full bobbin, and somebody in it.
    bobbin(m, -5.2, 0, 1.2, 7.6, { tint: 0xceb99b, wide: 0.3, n: 24, full: 1 });
    turned(m, -5.2, 0.5, 1.2, [[0, 0.96], [6.6, 0.96]], 14, { ...turnedWood, solid: false }, { caps: false });
    const oak = { ...wood, tint: 0x7a5434, cell: 99 },
      coat: Coat = { tex: 'cloth', tint: 0x557578, solid: 'cloth', cell: 99 },
      hand = deco({ tint: 0xcdb692, double: true });
    // He turned the chair to the window. The fingertip still lies under the same thread.
    m.at(-1.1, 0, -2.57, -1.12, () => {
      // The chair: four metres to the top of its back, and that is what one sees from the door.
      m.box(0, 1.5, 0, 1.7, 0.18, 1.6, oak, '');
      for (const x of [-0.75, 0.75]) for (const z of [-0.7, 0.7]) m.box(x, 0, z, 0.16, z < 0 ? 4.1 : 1.5, 0.16, oak, 'b');
      for (let i = 0; i < 5; i++) m.box(-0.5 + i * 0.25, 1.7, -0.7, 0.1, 2.2, 0.08, oak, 'tb');
      m.box(0, 3.8, -0.7, 1.7, 0.3, 0.14, oak);
      // The coat spreads on the seat. The shoes just reach the boards.
      for (const s of [-1, 1]) {
        m.bar([s * 0.21, 1.83, -0.23], [s * 0.24, 1.86, 0.97], 0.245, coat, 8, 0.19);
        m.bar([s * 0.24, 1.88, 0.91], [s * 0.24, 0.13, 1.05], 0.19, coat, 8, 0.116);
        m.bar([s * 0.24, 0.15, 0.93], [s * 0.24, 0.12, 1.46], 0.153, deco({ tint: 0x3a2c22 }), 8, 0.11);
        m.box(s * 0.75, 0.53, 0, 0.12, 0.16, 1.4, { ...oak, solid: false }, 'ns');
      }
      turned(m, 0, 1.68, -0.22, [[0, 0.46], [0.21, 0.49], [0.87, 0.31], [1.32, 0.44], [1.51, 0.25], [1.62, 0.16]], 10, coat);
      // A bowed head in a high collar. The cap shades the closed eyes.
      const trim = deco({ tex: 'cloth', tint: 0xb97a46 }),
        felt = deco({ tex: 'cloth', tint: 0x593b32 });
      turned(m, 0, 3.08, -0.1, [[0, 0.21], [0.16, 0.31], [0.22, 0.3], [0.25, 0.255]], 10, trim);
      tilted(m, 0, 3.45, 0.04, 0, 0.24, 0, () => {
        turned(m, 0, -0.22, 0, [[0, 0.09], [0.12, 0.19], [0.28, 0.23], [0.48, 0.14]], 10, { ...hand, solid: 'cloth' });
        m.bar([0, 0.05, 0.16], [0, -0.07, 0.3], 0.072, hand, 6, 0.036);
        for (const s of [-1, 1]) {
          m.bar([s * 0.055, 0.032, 0.205], [s * 0.143, 0.049, 0.15], 0.019, felt, 5);
          m.bar([s * 0.19, 0.036, 0], [s * 0.235, -0.05, 0], 0.055, hand, 6);
        }
        turned(m, 0, 0.11, -0.025, [[0, 0.34], [0.037, 0.35], [0.059, 0.23], [0.18, 0.245], [0.24, 0.175], [0.26, 0.02]], 10, { ...felt, solid: 'cloth' });
        turned(m, 0, 0.17, -0.025, [[0, 0.24], [0.046, 0.25]], 10, trim, { caps: false });
      });
      // One hand in the lap. The other has been out on the thread long enough to wear a groove.
      m.bar([-0.36, 3, -0.2], [-0.5, 2.04, 0.2], 0.16, coat, 7, 0.11);
      m.bar([-0.5, 2.1, 0.2], [-0.135, 2.06, 0.56], 0.118, coat, 7, 0.095);
      m.bar([-0.16, 2.06, 0.54], [0.08, 2.06, 0.64], 0.102, hand, 7, 0.073);
      m.bar([0.36, 3, -0.2], [0.66, 2.26, 0.75], 0.16, coat, 7, 0.11);
      m.bar([0.66, 2.3, 0.67], [0.5, 2.7, 2.1], 0.14, coat, 7, 0.086);
      m.bar([0.523, 2.64, 1.89], [0.506, 2.686, 2.055], 0.12, trim, 8, 0.118);
      m.bar([0.5, 2.68, 2.04], [0.52, 2.64, 2.2], 0.09, hand, 7, 0.11);
      // One finger under the thread, the rest curled into the palm.
      m.bar([0.46, 2.69, 2.14], [0.42, 2.76, 2.9], 0.054, hand, 6, 0.038);
      for (let i = 0; i < 3; i++) {
        const u = 0.47 + i * 0.066;
        tube(m, [[u, 2.63, 2.18], [u, 2.54, 2.39], [u, 2.43, 2.32], [u, 2.45, 2.21]], 0.035, hand, { n: 5 });
      }
    });
    tube(m, [[-5.2, 2.78, -0.7], [-3.53, 2.79, -0.93], [-4.8, 10.57, -3.2]], 0.044, deco({ tint: 0xe85b37, glow: 0.45 }), { n: 5, caps: false });
    lampHung(m, r, -2.65, 10.57, -3.2, 5.84, { reach: 7, power: 1.88 });
    lampHung(m, r, 5, 11.4, -4, 2, { reach: 12, power: 0.9 });
    m.lamp(-1, 6, 3, hue.day, 14, 1.4);
    spot(r, 'cr-notion-magpie', -1.6, 0, 3.6);
    spot(r, 'cr-page-reach', 1.6, 0, -5);
    // One can walk in under the top step. Leave the back open and show the underside of the treads.
    stair(m, 4.2, 0, 5.4, 3.4, 4, 5.6, { ...wood, double: true, cell: 3 });
    const plank: Coat = { ...wood, solid: false, cell: 4, tint: 0x976848 },
      edge = { ...plank, tint: 0xc38e5d };
    m.box(4.2, 3.75, -0.25, 3.72, 0.265, 0.18, edge, 'bs');
    // Each upright plank dies under the stringer, which sits in the toe block.
    for (const side of [-1, 1]) {
      const x = 4.2 + side * 1.75;
      m.box(x, 0, -0.17, 0.22, 3.8, 0.25, plank, 'b');
      for (let i = 0; i < 12; i++) {
        const z = 5.4 - (i + 0.5) * 5.6 / 12;
        m.box(x, 0, z, 0.14, (i + 0.5) / 3, 0.45, { ...plank, tint: [0x946448, 0xa57252, 0xa06b4e, 0x895c44][i % 4] }, 'b');
      }
      m.box(x, 0, 2.6, 0.21, 0.22, 5.5, plank, 'b');
      beam(m, [x, 0.2, 5.36], [x, 3.84, -0.16], 0.25, 0.43, edge);
      for (const [y, z] of [[0, 5.25], [3.56, -0.11]]) {
        m.box(x, y, z, 0.32, 0.46, 0.54, plank, y ? '' : 'b');
        m.box(x, y - (y ? 0.015 : 0), z, 0.35, 0.49, 0.22, strap, y ? '' : 'b');
        m.box(x + side * 0.18, y + 0.17, z, 0.07, 0.12, 0.12, edge);
      }
    }
    bays(m, r, 'n', -9, 9, 8);
    // Nothing behind his hand but the dark boards. Each turn of the red yarn
    // leads back to the thread caught on his finger.
    for (const y of [1.82, 2.27, 2.48, 2.74, 5.42]) {
      const radius = 2.068 - 0.0235 * Math.abs(3.8 - y);
      turned(m, -5.2, y, 1.2, [[0, radius], [0.085, radius]], 24, deco({ tex: 'wound', tint: 0xb94330, glow: 0.26 }), { caps: false });
    }
    m.lamp(-3.2, 3.35, -1.8, 0xffc681, 4.4, 3.7);
    m.lamp(-1.2, 4.1, 0.3, 0xffdbad, 4.8, 1.6);
    runner(m, [[-4.7, -1.6], [-1.4, -2.48], [0.96, -3.6]], 2.55, 0x614d54, 0);
  },
};
export default shapes;
