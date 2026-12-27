/**
 * What people and animals have left lying about in the mill, and what they have worn away.
 *
 *   cart      3.4 m   the wool cart, on two wheels as tall as a man, shafts down
 *   skep      1.6 m   a wicker basket on castors, for carrying fleece about; `full` heaps it
 *   swept     2-4 m   boards somebody sweeps every morning, the ridge it makes, and the broom
 *   rubbed    column  a band polished by passing Fleeces, with their wool caught on it
 *   mitts     line    knitted things pegged out to dry between two points
 *   cans      1.2 m   tins as high as a chest, that the rope of combed wool coils down into; `from` hangs the rope of each one
 *   boots     a row   under coats: one pair each, none of them put straight
 *   bench     2-9 m   to sit on while you pull them on
 *   notices   a wall  papers with a pin through each, and paler squares where one came off
 *   clock     1.2 m   stopped when the loom did
 *   dial      9 m     the face of the turret clock, milk glass in iron, wherever it has got to
 *   desk      2.6 m   with the ledger open, a stool pushed back, and the lamp that was not turned down
 *   tram      a road  rails on sleepers along the floor, that the carts ran on before the lint; what lies over it is not its business
 *   sprouts   a bed   what forty years of seed does in the first week without wind
 *   scales    2.6 m   a beam with two pans: wool in one, somebody's idea of a pound in the other
 *   skin      any     lint over a net of points, one soft thing whatever it lies on or hangs from
 *   lodged    a line  what has come to rest along a wall, a step or the edge of a board, so that nothing stands on a bare line
 *   fringe    a ring  lint coming in over bare floor in tongues, round a place that is kept clear
 *   sheet     a floor lint in one piece that runs out where it gets thin, so that what is bare can have any shape
 *   clod      any     a loose bit of it
 *   tatters   a beam  lint hanging off the underside of something, thinner towards its ends, with the light in them
 *   bearing   a stand what holds one end of a great roller up: a block, two raking legs, a sill on timbers
 *   fallen    a heap  brick that came down from beside a gap and has sunk into the lint since
 *   hooves    a way   where the herd has gone, two toes to a print
 */
import { beam, c, chance, dark, deco, dist, iron, k, mix, mixP, old, smooth, tau, tube, turned, type Coat, type Ground, type Mason, type P } from './mill';

const spoke: Coat = { ...old, tint: 0x9a8472, solid: 'wood' },
  wicker: Coat = { tex: 'wool', tint: 0xb08a58, solid: 'wood' };

function wheel(m: Mason, x: number, y: number, z: number, R: number, n = 14) {
  const rim: P[] = Array.from({ length: n + 1 }, (_, i) => [x, y + Math.cos((i / n) * tau) * R, z + Math.sin((i / n) * tau) * R]);
  tube(m, rim, 0.09, { ...dark, solid: false, uv: 1 }, { n: 4, caps: false });
  tube(m, rim.map((q) => [q[0], y + (q[1] - y) * 0.92, z + (q[2] - z) * 0.92] as P), 0.1, { ...spoke, solid: false, uv: 1 }, { n: 4, caps: false });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI + 0.2;
    beam(m, [x, y + Math.cos(a) * R * 0.9, z + Math.sin(a) * R * 0.9], [x, y - Math.cos(a) * R * 0.9, z - Math.sin(a) * R * 0.9], 0.08, 0.1, { ...spoke, solid: false });
  }
  m.box(x, y - 0.18, z, 0.44, 0.36, 0.36, { ...spoke, tint: 0x7d6a5c, solid: false });
}
/** Its bed is 1.1 m up; `nose` tips it forward on to its shafts. Runs along z, shafts to +z. */
export function cart(m: Mason, x: number, y: number, z: number, yaw: number, o: { nose?: number; load?: number } = {}) {
  c.tilted(m, x, y, z, yaw, o.nose ?? 0.16, 0, () => {
    for (const s of [-1, 1]) {
      wheel(m, s * 1.25, 0.95, 0, 0.98);
      m.box(s * 0.86, 1.3, 0, 0.1, 0.75, 3.1, { ...spoke, tint: 0x8c5a4a });
      beam(m, [s * 0.62, 1.08, 1.5], [s * 0.5, 0.95, 4], 0.11, 0.13, spoke);
    }
    m.box(0, 1.02, 0, 1.8, 0.16, 3.2, spoke);
    m.box(0, 1.18, -1.55, 1.7, 0.6, 0.1, { ...spoke, tint: 0x8c5a4a });
    beam(m, [-1.3, 0.95, 0], [1.3, 0.95, 0], 0.14, 0.14, dark);
    for (let i = 0; i < (o.load ?? 1); i++) k.bale(m, 0.05, 1.18 + (i > 1 ? 0.9 : 0), -0.75 + (i % 2) * 1.35, 1.5, 0.9, 1.2, { yaw: 0.06 * (i % 2 ? 1 : -1) });
  });
}
export function skep(m: Mason, x: number, y: number, z: number, yaw = 0, full = true) {
  m.at(x, y, z, yaw, () => {
    turned(m, 0, 0.14, 0, [[0, 0.62], [0.5, 0.72], [0.95, 0.78], [1, 0.84], [1.06, 0.78]], 9, wicker, { caps: false });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box(a * 0.42, 0, b * 0.42, 0.14, 0.16, 0.14, { ...dark, solid: false }, 't');
    if (full) turned(m, 0, 0.8, 0, [[0, 0.62], [0.3, 0.64], [0.6, 0.38], [0.68, 0.02]], 8, { ...k.floor, tint: 0xe9dcc4 }, { caps: false });
    else turned(m, 0, 0.84, 0, [[0, 0.66], [0.06, 0.4], [0.02, 0.02]], 8, { ...k.floor, tint: 0xe9dcc4 }, { caps: false });
  });
}
/** A piece of bare floor w by d, level at `y`. The broom leans on whatever is `lean` from its middle. */
export function swept(m: Mason, x: number, y: number, z: number, w: number, d: number, yaw: number, lean: P) {
  const r = chance(m, x, y, z);
  m.at(x, y, z, yaw, () => {
    m.box(0, 0, 0, w, 0.05, d, { tex: 'plank', tint: 0xb9a690, solid: 'wood', foot: 0 }, 'b');
    // What was swept, along two sides of it.
    for (const s of [-1, 1]) {
      const q = r() * 9;
      k.soft(m, s * (w / 2 + 0.3), 0, 1.3, d + 1, 4, 8, (u, v) => (0.42 + 0.12 * Math.sin(v * 5 + q)) * (1 - u * u) * (1 - v ** 4) - 0.07, { ...k.floor, solid: false });
    }
  });
  const [a, b, e] = lean;
  m.bar([a, b, e], [a + (x - a) * 0.12, y + 0.3, e + (z - e) * 0.12], 0.035, { ...spoke, solid: false }, 5);
  m.at(a + (x - a) * 0.12, y + 0.04, e + (z - e) * 0.12, yaw, () => m.box(0, 0, 0, 0.5, 0.3, 0.16, { tex: 'wool', tint: 0xb59a62, solid: false }, 'b'));
}
/** What a column looks like where something woolly has leant on it for forty years. `y` is the ground. */
export function rubbed(m: Mason, x: number, y: number, z: number, R: number) {
  const r = chance(m, x, y, z);
  turned(m, x, y + 0.7, z, [[0, R * 1.02], [0.2, R * 1.05], [1.5, R * 1.05], [1.7, R * 1.02]], 8, { tex: 'iron', tint: 0xcfc8cc, solid: false }, { caps: false });
  for (let i = 0; i < 4; i++) {
    const a = r() * tau;
    m.card(x + Math.sin(a) * (R + 0.06), y + 0.6 + r() * 1.4, z + Math.cos(a) * (R + 0.06), 0.7, 0.5, a, { tex: 'wisps', tint: 0xe9dcc4, cell: 99 });
  }
}
const yarns = [0xb4503c, 0x3f5f8c, 0xd2a03a, 0x6d8b64, 0xa8648a];
export function mitts(m: Mason, a: P, b: P, n = 5) {
  const r = chance(m, ...a),
    L = dist(a, b),
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]),
    at = (t: number): P => {
      const p = mixP(a, b, t);
      return [p[0], p[1] - Math.sin(t * Math.PI) * L * 0.05, p[2]];
    };
  tube(m, [0, 0.25, 0.5, 0.75, 1].map(at), 0.018, { tex: 'plain', tint: 0xcabf9f, solid: false, uv: 1 }, { n: 4, caps: false });
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.7) / (n + 0.4)),
      h = 0.42 + r() * 0.5;
    m.at(p[0], p[1] - h, p[2], yaw, () => m.box(0, 0, 0, h * 0.55, h, 0.07, { tex: 'wool', tint: yarns[(i * 2 + Math.floor(r() * 2)) % 5], solid: false, cell: 0.7 }));
  }
}
export function scales(m: Mason, x: number, y: number, z: number, yaw: number) {
  m.at(x, y, z, yaw, () => {
    m.box(0, 0, 0, 0.9, 0.2, 0.9, old);
    m.box(0, 0.2, 0, 0.22, 2.5, 0.22, dark);
    beam(m, [-1.5, 2.45, 0], [1.5, 2.85, 0], 0.1, 0.14, { ...dark, tint: 0xb08c60 });
    for (const [u, v, d] of [[-1.45, 2.4, 1.9], [1.45, 2.78, 1.7]] as const) {
      for (const q of [-0.45, 0.45]) m.bar([u, v, 0], [u + q, v - d + 0.1, 0], 0.02, { ...dark, solid: false }, 4);
      turned(m, u, v - d, 0, [[0, 0.3], [0.05, 0.56], [0.14, 0.62]], 9, { ...dark, tint: 0xb08c60 }, { caps: true });
    }
    k.bale(m, -1.45, 0.62, 0, 0.8, 0.55, 0.7, { yaw: 0.3 });
    turned(m, 1.45, 1.2, 0, [[0, 0.18], [0.3, 0.2], [0.36, 0.08], [0.46, 0.1]], 7, dark);
  });
}

/** `at`: where each stands. */
export function cans(m: Mason, at: P[], o: { from?: P; spill?: number } = {}) {
  at.forEach(([x, y, z], i) => {
    const r = chance(m, x, y, z),
      R = 0.42 + r() * 0.05,
      h = 1.15 + r() * 0.1;
    turned(m, x, y, z, [[0, R], [0.05, R + 0.03], [0.1, R], [h - 0.06, R], [h, R + 0.04], [h - 0.12, R - 0.06]], 9, { ...dark, tint: [0x8f9aa0, 0x9a8a78, 0x7e8a86][i % 3] }, { caps: false });
    turned(m, x, y + h - 0.16, z, [[0, R - 0.02], [0.2, R - 0.12], [0.24, 0.05]], 8, { ...k.floor, tint: 0xf0e6d4 }, { caps: false });
    if (!o.from) return;
    const p: P[] = [];
    for (let j = 0; j <= 8; j++) {
      const u = j / 8,
        q = mixP([o.from[0] + (x - o.from[0]) * 0.3, o.from[1], o.from[2] + (z - o.from[2]) * 0.3], [x, y + h, z], u);
      p.push([q[0], q[1] - Math.sin(u * Math.PI) * 0.7, q[2]]);
    }
    tube(m, p, 0.055, { tex: 'wool', tint: 0xf0e6d4, solid: false, uv: 1 }, { n: 5, caps: false });
  });
}
const leather = [0x5a4338, 0x6e5a48, 0x4a4650, 0x7a4a3c];
/** Along the wall from a to b, toes to the left of that. `odd`: one of each pair is somewhere else. */
export function boots(m: Mason, a: P, b: P, n: number, odd = false) {
  const r = chance(m, ...a),
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]),
    L = dist(a, b);
  m.at(...a, yaw, () => {
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * L,
        coat: Coat = { ...dark, tex: 'plain', tint: leather[Math.floor(r() * 4)], solid: false };
      for (const s of odd ? [0] : [-1, 1])
        m.at(x + s * 0.15, 0, 0.2 + r() * 0.16, (r() - 0.5) * 0.8, () => {
          m.box(0, 0, 0.06, 0.19, 0.15, 0.42, coat, 'b');
          m.box(0, 0.15, -0.05, 0.18, 0.32 + r() * 0.1, 0.2, coat, 'b');
        });
    }
  });
}
export function bench(m: Mason, a: P, b: P) {
  const L = dist(a, b),
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]),
    n = Math.max(2, Math.round(L / 2.4) + 1);
  m.at(...a, yaw, () => {
    m.box(L / 2, 0.42, 0, L, 0.07, 0.42, { ...old, tint: 0xa8937e, foot: 0 });
    for (let i = 0; i < n; i++) m.box(0.2 + (i / (n - 1)) * (L - 0.4), 0, 0, 0.09, 0.42, 0.36, { ...old, tint: 0x85705f }, 'tb');
  });
}
/** On a wall standing at (x,y,z) and facing `yaw`, w wide and h high, from y up. */
export function notices(m: Mason, x: number, y: number, z: number, yaw: number, w: number, h: number, n: number) {
  const r = chance(m, x, y, z);
  m.at(x, y, z, yaw, () => {
    for (let i = 0; i < n; i++) {
      const s = 0.26 + r() * 0.3,
        gone = r() < 0.2,
        u = (((i + 0.2 + r() * 0.6) / n) - 0.5) * w,
        v = r() * (h - 0.6);
      c.tilted(m, u, v, 0.02 + (i % 5) * 0.012, 0, 0, gone ? 0 : (r() - 0.5) * 0.24, () => {
        m.quad([-s / 2, 0, 0], [s / 2, 0, 0], [s / 2, s * 1.4, 0], [-s / 2, s * 1.4, 0], { tex: 'plain', tint: gone ? 0xc9b48e : [0xe9dfc6, 0xdccfae, 0xe4d9d0][i % 3], solid: false });
        if (!gone) m.box(0, s * 1.28, 0.02, 0.05, 0.05, 0.05, { ...dark, tint: 0xb4503c, solid: false });
      });
    }
  });
}
export function clock(m: Mason, x: number, y: number, z: number, yaw: number, R = 0.6) {
  c.tilted(m, x, y, z, yaw, Math.PI / 2, 0, () => {
    turned(m, 0, 0, 0, [[0, R + 0.08], [0.2, R + 0.08], [0.24, R], [0.16, R - 0.04]], 16, { ...dark, tint: 0x8c6a4a, solid: false }, { caps: false });
    turned(m, 0, 0.12, 0, [[0, R], [0.02, 0.01]], 16, { tex: 'plain', tint: 0xe9dfc6, solid: false }, { caps: false });
  });
  // Ten to four, or thereabouts, in every room.
  m.at(x, y, z, yaw, () => {
    for (const [a, l, t] of [[-1.05, 0.8, 0.035], [2.05, 0.52, 0.05]] as const) m.bar([0, 0, 0.2], [Math.sin(a) * R * l, Math.cos(a) * R * l, 0.2], t, { ...dark, solid: false }, 4);
  });
}
/**
 * The mill's own clock, out of the turret: a skeleton of iron with milk glass in it, `R` to the rim, and the day comes through. In its own frame, face to +z,
 * middle at 0. `out`: which panes have gone (0 is the first after twelve; 12 and up are the inner ones). It says what all of them say.
 */
export function dial(m: Mason, R: number, tint: number, out: number[] = []) {
  const bone: Coat = { ...dark, tint: 0x34323e, cell: 99 },
    pen: Coat = { ...bone, solid: false },
    on = (a: number, q: number, z = 0): P => [Math.sin(a) * q, Math.cos(a) * q, z],
    step = tau / 12,
    mid = R * 0.6;
  const hoop = (q: number, r: number, n: number) => tube(m, Array.from({ length: n + 1 }, (_, i) => on((i / n) * tau, q)), r, { ...bone, uv: 2 }, { n: 5, caps: false });
  hoop(R, 0.26, 24);
  hoop(mid, 0.1, 24);
  for (let i = 0; i < 12; i++) {
    const a = i * step,
      b = a + step,
      h = a + step / 2,
      // Brighter to the middle, where the dirt of forty years has not got to.
      milk: Coat = { tex: 'plain', tint, glow: 0.8, solid: 'metal', double: true, cell: 99 };
    if (!out.includes(i)) for (const [p, q] of [[a, h], [h, b]] as const) m.quad(on(p, R - 0.1), on(p, mid), on(q, mid), on(q, R - 0.1), milk, undefined, { glow: [0.55, 0.82, 0.82, 0.55] });
    if (!out.includes(12 + i)) m.quad(on(a, mid), on(a, 0.3), on(b, 0.3), on(b, mid), milk, undefined, { glow: [0.86, 1, 1, 0.86] });
    beam(m, on(a, 0.5, -0.06), on(a, R, -0.06), 0.09, 0.12, pen);
    if (out.includes(i)) continue;
    // Its numeral, in strokes, feet to the middle.
    const [n, x, v] = [[0, 2, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0], [4, 0, 0], [0, 0, 1], [1, 0, 1], [2, 0, 1], [3, 0, 1], [1, 1, 0], [0, 1, 0], [1, 1, 0]][i],
      marks = [...Array(v).fill('v'), ...Array(x).fill('x'), ...Array(n).fill('i')],
      wide = marks.reduce((s, k) => s + (k === 'i' ? 0.3 : 0.62), 0);
    let u = -wide / 2;
    const at = (s: number, q: number): P => {
      const p = on(a, mid + 0.22 + q * (R - mid - 0.62), 0.07);
      return [p[0] + Math.cos(a) * s, p[1] - Math.sin(a) * s, p[2]];
    };
    for (const k of marks) {
      const w = k === 'i' ? 0.3 : 0.62;
      if (k === 'i') beam(m, at(u + 0.15, 0), at(u + 0.15, 1), 0.13, 0.13, pen, 'b');
      else {
        beam(m, at(u + (k === 'v' ? w / 2 : 0.08), 0), at(u + w - 0.08, 1), 0.07, 0.1, pen, 'b');
        beam(m, at(u + (k === 'v' ? w / 2 : w - 0.08), 0), at(u + 0.08, 1), 0.14, 0.12, pen, 'b');
      }
      u += w;
    }
  }
  // Ten to four.
  for (const [a, l, w, z] of [[(5 / 6) * tau, 0.93, 0.34, 0.36], [(3.83 / 12) * tau, 0.62, 0.5, 0.28]] as const) {
    const p = (q: number, s: number): P => {
      const e = on(a, q * R, z);
      return [e[0] + Math.cos(a) * s * w, e[1] - Math.sin(a) * s * w, z];
    };
    const steel: Coat = { ...pen, tex: 'plain', tint: 0x24222c, double: true };
    m.quad(p(-0.18, -0.5), p(-0.18, 0.5), p(l * 0.7, 1), p(l * 0.7, -1), steel);
    m.tri(p(l * 0.7, -1), p(l * 0.7, 1), p(l, 0), steel);
  }
  c.tilted(m, 0, 0, -0.3, 0, Math.PI / 2, 0, () => turned(m, 0, 0, 0, [[0, 0.5], [0.6, 0.5], [0.78, 0.3]], 10, { ...pen, tint: 0xb08c4a }));
}
export function desk(m: Mason, x: number, y: number, z: number, yaw: number) {
  const r = chance(m, x, y, z);
  m.at(x, y, z, yaw, () => {
    m.box(0, 0.72, 0, 2.6, 0.1, 1.3, { ...old, tint: 0xa38c78 });
    for (const s of [-1, 1]) m.box(s * 1.05, 0, 0, 0.36, 0.72, 1.1, { ...old, tint: 0x8d7768 }, 'tb');
    for (const s of [-1, 1]) c.tilted(m, -0.3 + s * 0.21, 0.84, 0.1, 0, 0, s * 0.1, () => m.box(0, 0, 0, 0.42, 0.03, 0.56, { tex: 'plain', tint: 0xe9dfc6, solid: false }, 'b'));
    m.box(0.8, 0.82, -0.2, 0.44, 0.1 + r() * 0.2, 0.32, { tex: 'plain', tint: 0x8c5a48, solid: false }, 'b');
    turned(m, 0.35, 0.82, -0.36, [[0, 0.07], [0.1, 0.07], [0.13, 0.03]], 7, dark, { caps: false });
    // The stool, where it was pushed back to.
    m.at(-0.5 + r(), 0, 1.2 + r() * 0.5, r() * 3, () => {
      turned(m, 0, 0.5, 0, [[0, 0.24], [0.07, 0.24]], 8, { ...old, tint: 0x9a8472 });
      for (let i = 0; i < 3; i++) m.bar([Math.sin(i * 2.1) * 0.12, 0.5, Math.cos(i * 2.1) * 0.12], [Math.sin(i * 2.1) * 0.24, 0, Math.cos(i * 2.1) * 0.24], 0.03, { ...spoke, solid: false }, 4);
    });
  });
}

export function tram(m: Mason, pts: P[], o: { gauge?: number } = {}) {
  const g = (o.gauge ?? 2.5) / 2;
  let odd = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      L = dist(a, b),
      yaw = Math.atan2(b[0] - a[0], b[2] - a[2]),
      n = Math.max(1, Math.round(L / 1.15));
    m.at(a[0], a[1], a[2], yaw, () => {
      for (const s of [-1, 1]) m.box(s * g, 0.06 + (i % 2) * 0.007, L / 2, 0.11, 0.1, L + 0.1, { ...dark, tint: 0xa09aa6, foot: 0 }, 'b');
      for (let j = 0; j < n; j++) m.box(0, 0.01, ((j + 0.5) / n) * L, g * 2 + 0.9, 0.055 + (odd++ % 2) * 0.004, 0.34, { ...old, tint: 0x6e5e54, foot: 0 }, 'b');
    });
  }
}
/** `y` is the ground. Green first, at the edges; then the teasels, which had been waiting. */
export function sprouts(m: Mason, at: [number, number, number][], y: (x: number, z: number) => number) {
  for (const [x, z, n] of at) {
    const r = chance(m, x, 0, z);
    for (let i = 0; i < n; i++) {
      const a = r() * tau,
        q = Math.sqrt(r()) * (1 + n * 0.16),
        [u, v] = [x + Math.sin(a) * q, z + Math.cos(a) * q],
        tall = r() < 0.3,
        h = tall ? 0.8 + r() * 0.5 : 0.35 + r() * 0.3;
      for (const t of [0, 1.5]) m.card(u, y(u, v) - 0.04, v, h * (tall ? 0.9 : 1.6), h, a + t, { tex: tall ? 'meadowstalk' : 'grass', tint: tall ? 0xd8c4dc : 0xb9cf8a, glow: 0.12, sway: true });
    }
  }
}
/** `net[j][i]`: rows from the bottom up, each from left to right for somebody who looks at it (or, lying down, from west to east, the southern row first). */
export function skin(m: Mason, net: P[][], coat: Coat, o: { tint?: (j: number, i: number) => number; glow?: (j: number, i: number) => number; flat?: boolean } = {}) {
  const [nj, ni] = [net.length - 1, net[0].length - 1],
    size = coat.uv ?? (coat.tex === 'lap' ? 1.5 : 4),
    run = (pts: P[]) => pts.reduce<number[]>((l, p, i) => [...l, i ? l[i - 1] + dist(pts[i - 1], p) : 0], []),
    U = run(net[nj >> 1]),
    V = run(net.map((row) => row[ni >> 1])),
    uv = (j: number, i: number): [number, number] => (o.flat ? [net[j][i][0] / size, -net[j][i][2] / size] : [(net[0][0][0] + net[0][0][2] + U[i]) / size, V[j] / size]),
    nor = (j: number, i: number): P => {
      const [a, b, e, f] = [net[j][Math.max(0, i - 1)], net[j][Math.min(ni, i + 1)], net[Math.max(0, j - 1)][i], net[Math.min(nj, j + 1)][i]],
        [p, q] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [f[0] - e[0], f[1] - e[1], f[2] - e[2]]],
        n: P = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
        l = Math.hypot(...n) || 1;
      return [n[0] / l, n[1] / l, n[2] / l];
    };
  for (let j = 0; j < nj; j++)
    for (let i = 0; i < ni; i++) {
      const at = [[j, i], [j, i + 1], [j + 1, i + 1], [j + 1, i]] as const,
        [a, b, e, g] = at.map(([v, u]) => net[v][u]);
      m.quad(a, b, e, g, { cell: 99, ...coat }, at.map(([v, u]) => uv(v, u)), { nor: at.map(([v, u]) => nor(v, u)), tint: o.tint && at.map(([v, u]) => o.tint!(v, u)), glow: o.glow && at.map(([v, u]) => o.glow!(v, u)) });
    }
}
/**
 * Lint along the line from a to b. `lean` 0 lies over it to both sides; 1 or -1 lies against something on the left or right of whoever goes from a to b.
 * `on` is the ground, if that isn't level. It comes and goes as it likes, and its edges go under what it lies on, so that no line of it is ever a line.
 */
export function lodged(m: Mason, a: P, b: P, wide: number, high: number, o: { lean?: -1 | 0 | 1; every?: number; bare?: number; tint?: number; solid?: boolean; on?: Ground } = {}) {
  const L = dist(a, b),
    n = Math.max(3, Math.round(L / (o.every ?? 0.55))),
    r = chance(m, a[0] + b[0], a[1], a[2] + b[2]),
    [p, q] = [r() * 9, r() * 9],
    lean = o.lean ?? 0,
    // To the right of a -> b.
    [ox, oz] = [-(b[2] - a[2]) / L, (b[0] - a[0]) / L],
    much = (i: number) => {
      const t = i / n,
        f = 1.5 / Math.max(0.6, wide),
        lump = 0.62 + 0.3 * Math.sin(t * L * f + p) + 0.16 * Math.sin(t * L * f * 2.3 + q) - (o.bare ?? 0);
      return Math.max(0, lump) * smooth(0, 0.6 / L, t) * smooth(1, 1 - 0.6 / L, t);
    },
    rows = lean ? [0, 0.25, 0.5, 0.75, 1] : [-1, -0.6, 0, 0.6, 1],
    net = rows.map((u) =>
      Array.from({ length: n + 1 }, (_, i): P => {
        const w = much(i),
          [x, y, z] = mixP(a, b, i / n),
          out = u * wide * (0.35 + 0.65 * Math.min(1.2, w)) * (lean || 1),
          up = lean ? high * w * (1 - smooth(-0.15, 1.05, u)) : high * w * (1 - u * u) ** 1.3;
        return [x + ox * out, y + (o.on?.(x + ox * out, z + oz * out) ?? 0) + up - 0.05 - (Math.abs(u) > 0.9 ? 0.04 : 0), z + oz * out];
      }),
    );
  // Seen from above, the row further right comes first.
  skin(m, lean < 0 ? net : net.reverse(), { ...k.floor, tint: o.tint ?? k.floor.tint, solid: o.solid ? 'earth' : false });
}
/** Hanging off the line a - b, seen from its right: tongues of lint, `low` the longest, each with a thick root and next to nothing at its tip. `lit` is the light behind them. */
export function tatters(m: Mason, a: P, b: P, low: number, o: { every?: number; lit?: number; thick?: number } = {}) {
  const L = dist(a, b),
    n = Math.round(L / (o.every ?? 0.5)),
    r = chance(m, ...a),
    [tx, tz] = [(b[0] - a[0]) / L, (b[2] - a[2]) / L],
    [ox, oz] = [-tz, tx],
    yaw = Math.atan2(-tz, tx),
    lit = o.lit ?? 0,
    rows = 5,
    across = [-1, -0.5, 0, 0.5, 1];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5 + (r() - 0.5) * 0.5) / n,
      root = mixP(a, b, t),
      long = low * (i % 3 === 1 ? 0.92 + 0.08 * r() : 0.55 + 0.4 * r()),
      w = 0.44 + 0.38 * r(),
      thick = (o.thick ?? 0.2) * (0.75 + 0.5 * r()),
      off = (r() - 0.5) * 0.16,
      drift = (r() - 0.5) * 0.3,
      // Pinched where it hangs, fattest a third of the way down, then torn to a point.
      wide = (v: number) => w * (v < 0.3 ? 0.82 + 0.6 * v : Math.max(0.05, 1 - ((v - 0.3) / 0.7) ** 1.7)) * (1 + 0.12 * Math.sin(v * 9 + i * 2)),
      fat = (v: number) => thick * (1 - v) ** 0.7 + 0.012,
      at = (v: number, u: number, face: 1 | -1): P => {
        const s = u * wide(v) + drift * v * v,
          d = off + face * fat(v) * (1 - u * u);
        return [root[0] + tx * s + ox * d, root[1] - long * v, root[2] + tz * s + oz * d];
      },
      // White at the root; warm where it is thin enough for the fire to come through.
      thin = (j: number, i: number) => Math.max((rows - j) / rows, Math.abs(across[i]) ** 3 * 0.75) ** 1.5,
      tint = (j: number, i: number) => (thin(j, i) > 0.6 && lit ? 0xffece0 : 0xf6f1f8),
      glow = (j: number, i: number) => lit * (0.3 + 0.7 * thin(j, i));
    for (const face of [1, -1] as const) {
      const line = face > 0 ? across : [...across].reverse();
      skin(m, Array.from({ length: rows + 1 }, (_, j) => line.map((u) => at(1 - j / rows, u, face))), { ...k.floor, uv: 2, solid: false }, { tint, glow });
    }
    const [x, y, z] = at(0.8, 0, 1);
    m.at(x, y - long * 0.3, z, yaw + (r() - 0.5) * 0.3, () => {
      const [q, h] = [w * 0.65, long * 0.55];
      m.quad([-q, 0, 0], [q, 0, 0], [q, h, 0], [-q, h, 0], { tex: 'wisps', tint: 0xfff6f0, glow: lit * 0.8, solid: false, double: true, cell: 99 }, [[0.02, 0.03], [0.98, 0.03], [0.98, 0.97], [0.02, 0.97]]);
    });
  }
}
/** Holds up a roller whose axle ends at (x, y, z), its axle along x. `floor` is what the timbers lie on; `spread` how far its legs stand apart, along z. */
export function bearing(m: Mason, x: number, y: number, z: number, floor: number, spread: number, R = 0.3) {
  const cast: Coat = { ...iron, tint: 0x716c7c },
    foot = floor + 0.46;
  // Two timbers across, a sill on them, and the legs let into it.
  for (const s of [-1, 1]) m.box(x, floor - 0.3, z + s * (spread - 0.3), 1.5, 0.52, 0.46, { ...old, tint: 0x8a7668 }, 'b');
  m.box(x, floor + 0.22, z, 0.42, 0.26, spread * 2 + 0.3, cast);
  for (const s of [-1, 1]) {
    beam(m, [x, foot - 0.06, z + s * (spread - 0.22)], [x, y - R - 0.1, z + s * 0.34], 0.34, 0.36, cast);
    m.box(x, foot, z + s * (spread - 0.24), 0.56, 0.12, 0.62, deco({ ...cast, tint: 0x5c5866 }), 'b');
  }
  if (y - foot > 2.6) beam(m, [x, mix(foot, y, 0.42), z - mix(spread, 0.3, 0.47)], [x, mix(foot, y, 0.42), z + mix(spread, 0.3, 0.47)], 0.2, 0.26, cast);
  // The block, in two halves, with the cap bolted down over the axle.
  m.box(x, y - R - 0.42, z, 0.62, 0.46, 1.36, cast);
  m.box(x, y - R + 0.04, z, 0.5, R * 2 + 0.1, R * 2 + 0.42, cast, 'b');
  m.box(x, y + R + 0.14, z, 0.56, 0.14, 0.7, deco({ ...cast, tint: 0x5c5866 }), 'b');
  for (const s of [-1, 1]) m.box(x, y - R + 0.04, z + s * 0.56, 0.16, 0.3, 0.14, deco({ ...cast, tint: 0x4a4654 }), 'b');
}
/** Four feet at a time, left and right of the way, each a pair of toes pressed into it. Nothing to step on. */
export function hooves(m: Mason, pts: P[], top: Ground, o: { gauge?: number; every?: number; size?: number; from?: number; seed?: number } = {}) {
  const r = chance(m, pts[0][0], o.seed ?? 3, pts[0][2]),
    way = c.spline(pts, pts.length * 12) as P[],
    [gauge, every, size] = [o.gauge ?? 0.85, o.every ?? 1.05, o.size ?? 0.42];
  let [run, next, odd] = [0, o.from ?? 0.3, 0];
  for (let i = 1; i < way.length; i++) {
    const [p, q] = [way[i - 1], way[i]],
      L = Math.hypot(q[0] - p[0], q[2] - p[2]),
      [tx, tz] = [(q[0] - p[0]) / (L || 1), (q[2] - p[2]) / (L || 1)];
    for (; run + L > next; next += (every / 2) * (0.8 + 0.4 * r())) {
      const t = (next - run) / L,
        s = odd++ % 2 ? 1 : -1,
        side = s * gauge * (0.7 + 0.5 * r()),
        [x, z] = [mix(p[0], q[0], t) - tz * side, mix(p[2], q[2], t) + tx * side],
        a = (r() - 0.5) * 0.5,
        [fx, fz] = [tx * Math.cos(a) - tz * Math.sin(a), tz * Math.cos(a) + tx * Math.sin(a)],
        S = size * (0.85 + 0.3 * r()),
        at = (f: number, g: number, up: number): P => {
          const [u, v] = [x + fx * f * S - fz * g * S, z + fz * f * S + fx * g * S];
          return [u, top(u, v) + up, v];
        };
      if (r() < 0.1) continue;
      // What it pushed up around itself, and the two toes, deepest in front.
      for (const e of [-1, 1]) {
        const toe = ([[-0.5, 0.1], [-0.42, 0.36], [0.05, 0.42], [0.42, 0.26], [0.56, 0.07], [0.1, 0.05]] as const).map(([f, g]) => at(f, g * e, 0.022));
        m.poly(e > 0 ? toe : toe.reverse(), { ...k.floor, tint: 0xb2aec8, solid: false, cell: 99 });
      }
    }
    run += L;
  }
}
/** `n` pieces of a wall about (x, z), the big ones first, `spread` along the wall and half that across it. */
export function fallen(m: Mason, x: number, z: number, top: Ground, n: number, spread: number, coat: Coat) {
  const r = chance(m, x, n, z);
  for (let i = 0; i < n; i++) {
    const [u, v] = [x + (r() - 0.5) * spread * 0.6, z + (r() - 0.5) * spread],
      s = 1.15 * (1 - (0.65 * i) / n) * (0.8 + 0.4 * r()),
      y = top(u, v);
    c.tilted(m, u, y - s * 0.2, v, r() * tau, (r() - 0.5) * 0.7, (r() - 0.5) * 0.6, () => m.box(0, -0.2, 0, s * 1.25, s * 0.5 + 0.2, s * 0.62, { ...coat, foot: 0 }, 'b'));
    if (i < 3) {
      const a = r() * 3;
      lodged(m, [u - Math.sin(a) * s, 0, v - Math.cos(a) * s], [u + Math.sin(a) * s, 0, v + Math.cos(a) * s], s * 0.95, s * 0.42, { on: top, every: 0.4 });
    }
  }
}
/** Round (cx, cz) from angle `a0` to `a1` (0 is +z, a quarter turn +x): `edge` is how far out the lint lies as it lies, `reach` how far its longest tongue comes in from there, `on` the ground under all of it. */
export function fringe(m: Mason, cx: number, cz: number, [a0, a1]: [number, number], edge: (a: number) => number, on: Ground, reach: number, o: { deep?: number; every?: number } = {}) {
  const n = Math.max(6, Math.round(((a1 - a0) * edge((a0 + a1) / 2)) / (o.every ?? 0.32))),
    deep = o.deep ?? 0.1,
    q = chance(m, cx, n, cz)() * 9,
    whole = a1 - a0 > tau - 0.01,
    /** 0..1: mostly a little, and now and then a long one. A ring of it has to meet itself. */
    tongue = (a: number) => {
      const w = (k: number, p: number) => 0.5 + 0.5 * Math.sin((whole ? Math.round(k) : k) * a + p);
      return Math.min(1, 0.1 + 0.55 * w(5, q) ** 2 + 0.45 * w(11, q * 2) ** 2 + 0.12 * w(19, q * 3));
    },
    // Its corners lie a finger above the ground, not in it: buried ones are baked dark and draw a line round the whole.
    rows = [-1, -0.4, 0, 0.35, 0.7, 0.92, 1],
    net = rows.map((t) =>
      Array.from({ length: n + 1 }, (_, i): P => {
        const a = mix(a0, a1, i / n),
          R = Math.max(0.2, edge(a) - (t < 0 ? t * (1.5 + 0.6 * Math.sin(a * 4 + q)) : t * reach * tongue(a))),
          [x, z] = [cx + Math.sin(a) * R, cz + Math.cos(a) * R];
        return [x, on(x, z) + (t === -1 ? 0.018 : t === 1 ? 0.004 : t < 0 ? 0.03 : 0.015 + deep * (1 - t ** 2.4) * (0.4 + 0.6 * tongue(a))), z];
      }),
    );
  skin(m, net, { ...k.floor, solid: false }, { flat: true });
}
/**
 * Lint as one sheet over a floor at height `y`, that runs out where it gets thin: `deep` is how thick it lies, below 0 where the floor is bare. Its edge is a line
 * of its own and not one of the grid's: cells it crosses are cut finer, and cut off. `box`: x0, z0, x1, z1.
 */
export function sheet(m: Mason, [x0, z0, x1, z1]: [number, number, number, number], y: number, deep: Ground, o: { step?: number; fine?: number; thin?: number } = {}) {
  const step = o.step ?? 0.7,
    F = o.fine ?? 3,
    [nx, nz] = [Math.round((x1 - x0) / step), Math.round((z1 - z0) / step)],
    [sx, sz] = [(x1 - x0) / nx, (z1 - z0) / nz],
    [X, Z] = [(i: number) => x0 + i * sx, (j: number) => z0 + j * sz],
    memo = new Map<number, number>(),
    /** In fine steps, so that cells beside each other ask for the same corner. */
    D = (u: number, v: number) => {
      const key = v * (nx * F + 1) + u;
      if (!memo.has(key)) memo.set(key, deep(X(u / F), Z(v / F)));
      return memo.get(key)!;
    },
    lies = (i: number, j: number) => {
      if (i < 0 || j < 0 || i >= nx || j >= nz) return 0;
      let [dry, laid] = [0, 0];
      for (let a = 0; a <= F; a++) for (let b = 0; b <= F; b++) D(i * F + a, j * F + b) > 0 ? laid++ : dry++;
      return dry ? (laid ? 1 : 0) : 2;
    },
    kind = Array.from({ length: nz }, (_, j) => Array.from({ length: nx }, (_, i) => lies(i, j))),
    whole = (i: number, j: number) => kind[j]?.[i] === 2,
    nor = (x: number, z: number): P => {
      const at = (a: number, b: number) => Math.max(0, deep(a, b)),
        [p, q] = [(at(x - 0.3, z) - at(x + 0.3, z)) / 0.6, (at(x, z - 0.3) - at(x, z + 0.3)) / 0.6],
        l = Math.hypot(p, 1, q);
      return [p / l, 1 / l, q / l];
    },
    // Where it is thin the floor comes through it.
    tint = (h: number) => [16, 8, 0].reduce((n, b) => n | (Math.round(mix(((o.thin ?? 0xc6b4b8) >> b) & 255, 255, smooth(0, 0.16, h))) << b), 0),
    // Never in the floor, always a finger over it: a buried corner is baked dark.
    put = (q: P): P => [q[0], y + Math.max(0.014, q[1]), q[2]],
    lay = (pts: P[]) => {
      for (let e = 1; e + 1 < pts.length; e += 2) {
        const f = [pts[0], pts[e], pts[e + 1], pts[Math.min(e + 2, pts.length - 1)]];
        m.quad(put(f[0]), put(f[1]), put(f[2]), put(f[3]), { ...k.floor, cell: 99, own: true }, f.map((q): [number, number] => [q[0] / 4, -q[2] / 4]), { nor: f.map((q) => nor(q[0], q[2])), tint: f.map((q) => tint(q[1])) });
      }
    };
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      if (!kind[j][i]) continue;
      const [u, v] = [i * F, j * F],
        h = (a: number, b: number) => D(u + a, v + b);
      if (whole(i, j)) {
        // Beside a finer cell it takes that one's corners as well: two pieces that only meet at every third take the light differently, and one sees the line.
        const at = (a: number, b: number): P => [X(i + a / F), h(a, b), Z(j + b / F)],
          cut = [kind[j + 1]?.[i], kind[j][i + 1], kind[j - 1]?.[i], kind[j][i - 1]].map((q) => q === 1),
          side = (n: number, t: number) => at(...([[t, F], [F, F - t], [F - t, 0], [0, t]][n] as [number, number]));
        if (!cut.some(Boolean)) lay([side(0, 0), side(1, 0), side(2, 0), side(3, 0)]);
        else {
          const ring = cut.flatMap((fine, n) => (fine ? Array.from({ length: F }, (_, t) => side(n, t)) : [side(n, 0)])),
            [x, z] = [X(i + 0.5), Z(j + 0.5)];
          lay([[x, deep(x, z), z], ...ring, ring[0]]);
        }
        continue;
      }
      for (let b = 0; b < F; b++)
        for (let a = 0; a < F; a++) {
          const ring = [[a, b + 1], [a + 1, b + 1], [a + 1, b], [a, b]].map(([u, v]): P => [X(i + u / F), h(u, v), Z(j + v / F)]),
            cut: P[] = [];
          ring.forEach((p, n) => {
            const q = ring[(n + 1) % 4];
            if (p[1] > 0) cut.push(p);
            if (p[1] > 0 !== q[1] > 0) {
              const t = p[1] / (p[1] - q[1]);
              cut.push([mix(p[0], q[0], t), 0, mix(p[2], q[2], t)]);
            }
          });
          if (cut.length > 2) lay(cut);
        }
    }
}
/** A loose bit of lint, as round as such a thing is, `s` across and `h` high, on the ground `on`. */
export function clod(m: Mason, x: number, z: number, s: number, h: number, on: Ground, r: () => number, tint = 0xf4f2fa) {
  const n = s > 0.2 ? 7 : 5,
    [turn, long] = [r() * tau, 0.65 + r() * 0.3],
    out = Array.from({ length: n }, () => 0.8 + r() * 0.4),
    ring = (k: number, up: number) =>
      Array.from({ length: n }, (_, i): P => {
        const a = (-i / n) * tau,
          [u, v] = [(Math.cos(a) * out[i] * k * s) / 2, (Math.sin(a) * out[i] * k * s * long) / 2],
          [px, pz] = [x + u * Math.cos(turn) - v * Math.sin(turn), z + u * Math.sin(turn) + v * Math.cos(turn)];
        return [px, on(px, pz) + up, pz];
      }),
    rows = [ring(1, 0.012), ring(0.78, h * 0.68), ring(0.34, h)],
    coat: Coat = { ...k.floor, tint, solid: false, cell: 99 },
    uv = (p: P): [number, number] => [p[0] / 4, -p[2] / 4],
    nor = (p: P, up: number): P => {
      const [a, b] = [p[0] - x, p[2] - z],
        l = Math.hypot(a, b) || 1,
        w = Math.sqrt(1 - up * up);
      return [(a / l) * w, up, (b / l) * w];
    };
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < n; i++) {
      const e = (i + 1) % n,
        f = [rows[j][i], rows[j][e], rows[j + 1][e], rows[j + 1][i]];
      m.quad(f[0], f[1], f[2], f[3], coat, f.map(uv), { nor: f.map((p, q) => nor(p, [[0.55, 0.75], [0.75, 0.97]][j][q > 1 ? 1 : 0])) });
    }
  m.poly(rows[2], coat);
}
