/**
 * Out of doors, for every region: ground that goes on under you, what is left of the mill, and the edge of the lake. Heights are the
 * ground's own (you stand on y), and everything goes `deep` metres down from there, so that nothing ends in the air.
 *
 *   turf      any w x d                  a flat piece of ground: grass over cloth, torn at its brink, earth sides `deep` down
 *   meadow    any w x d                  ground that rolls by `rough`; no sides, let it run into a bank or a wall
 *   brink     any line, any depth        the face under an edge: earth in layers, grass and thread hanging over it
 *   slope     any two points             a grassed ramp with sides
 *   road      any line of points         setts or rough stone with kerbs, laid on the ground; follows its rises
 *   terrace   any line, 0.5-3 m a step   the west slope: folded linen in steps with moss on top
 *   ruin      any line, 1-14 m high      a brick wall come down to a ragged top with grass on it; `holes` leaves windows
 *   pier      1.4-6 m thick, any height  a pillar of the mill with stone bands, grown over
 *   chimney   2-9 m thick, any height    round, tapering, its top broken off
 *   viaduct   any length, 3-30 m high    brick arches with a road on top and low parapets: how to carry a path across a drop
 *   shore     any line                   silt running down under the water from a land edge, with froth along it
 *   tufts     any w x d                  grass and button-flowers that move; `n` cards
 *   suncoins  any w x d                  round patches of late sun under leaves, lace or a broken roof
 *
 * Coats: `grass`, `earth`, `brick`, `stone`, `setts`, `rough`, `silt`. Textures: turf setts ruinbrick bankearth shoresilt folded
 * roughway lapping suncoin meadowstalk overhang. See them: tools/underloom/kit-sheet.mjs ground pieces
 */
import { chance, deco, decal, dist, lie, mix, mixP, shade, sign, tau, turned, type Coat, type Kit, type Mason, type P } from './line';
import { archway, rubble } from './common';
export { deco, shade } from './line';

export const hue = { grass: 0xecebcf, earth: 0xe4d4bc, brick: 0xecd2bc, stone: 0xe2d8c8, linen: 0xeee6d6, sun: 0xffe0ac };
export const grass: Coat = { tex: 'turf', tint: hue.grass, solid: 'earth' };
export const earth: Coat = { tex: 'bankearth', tint: hue.earth, solid: 'earth', foot: 0 };
export const brick: Coat = { tex: 'ruinbrick', tint: hue.brick, solid: 'stone', foot: 0.3 };
export const stone: Coat = { tex: 'gablestone', tint: hue.stone, solid: 'stone', foot: 0.3 };
export const setts: Coat = { tex: 'setts', tint: 0xf0e6d4, solid: 'stone' };
export const rough: Coat = { tex: 'roughway', tint: 0xece0ce, solid: 'earth' };
export const silt: Coat = { tex: 'shoresilt', tint: 0xe6dac4, solid: 'earth' };
const linen: Coat = { tex: 'folded', tint: hue.linen, solid: 'cloth', foot: 0.2 };

/** Heading of the way from a to b, for a frame whose +x runs along it. */
const along = (a: P, b: P) => Math.atan2(-(b[2] - a[2]), b[0] - a[0]);

/** Grass and torn cloth hanging over an edge, from a to b (left to right seen from below, both on the edge). */
export function fringe(m: Mason, a: P, b: P, o: { h?: number; tint?: number } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / 2.2)),
    r = chance(m, ...a, 41);
  m.at(a[0], a[1], a[2], along(a, b), () => {
    for (let i = 0; i < n; i++) {
      const w = long / n,
        h = (o.h ?? 0.9) * (0.75 + r() * 0.5),
        x0 = i * w - 0.06,
        x1 = (i + 1) * w + 0.06,
        flip = r() < 0.5,
        out = 0.05 + r() * 0.05;
      m.quad([x0, 0.02 - h, out], [x1, 0.02 - h, out], [x1, 0.02, out + 0.03], [x0, 0.02, out + 0.03], deco({ tex: 'overhang', tint: o.tint ?? hue.grass, double: true, cell: 4 }), flip ? [[1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  });
}
/** Top middle at (x,y,z). Sides in `join` ('nsew') run into something else and get neither face nor fringe. */
export function turf(m: Mason, x: number, y: number, z: number, w: number, d: number, o: { deep?: number; join?: string; top?: Coat; side?: Coat; over?: number } = {}) {
  const deep = o.deep ?? 3,
    join = o.join ?? '';
  m.box(x, y - deep, z, w, deep, d, o.side ?? earth, join, o.top ?? grass);
  const [l, r_, n, s] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2],
    f = (a: P, b: P) => fringe(m, a, b, { h: Math.min(deep * 0.9, o.over ?? 0.9) });
  if (!join.includes('s')) f([l, y, s], [r_, y, s]);
  if (!join.includes('n')) f([r_, y, n], [l, y, n]);
  if (!join.includes('e')) f([r_, y, s], [r_, y, n]);
  if (!join.includes('w')) f([l, y, n], [l, y, s]);
}
export function meadow(m: Mason, x: number, y: number, z: number, w: number, d: number, o: { rough?: number; coat?: Coat; each?: number; flat?: number } = {}) {
  const c = chance(m, x, y, z, 43),
    [a, b, e] = [c() * 6, c() * 6, c() * 6],
    k = o.rough ?? 0.5,
    step = o.each ?? 2.4,
    // Level at its rim, so that it meets what is beside it.
    rim = o.flat ?? 0.16;
  lie(m, x, z, w, d, Math.max(2, Math.round(w / step)), Math.max(2, Math.round(d / step)), (u, v) => {
    const px = (u * w) / 2,
      pz = (v * d) / 2,
      edge = Math.min(1, (1 - Math.max(Math.abs(u), Math.abs(v))) / rim);
    return y + k * edge * (0.5 * Math.sin(px * 0.21 + a) * Math.cos(pz * 0.17 + b) + 0.3 * Math.sin(px * 0.47 + pz * 0.39 + e) + 0.2);
  }, o.coat ?? grass);
}
/** Along an edge a -> b (left to right seen from the drop). The face leans out by `lean` metres at its foot. */
export function brink(m: Mason, a: P, b: P, deep: number, o: { lean?: number; coat?: Coat; over?: number; rough?: number } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / 3)),
    rows = Math.max(1, Math.round(deep / 3)),
    c = chance(m, ...a, 47),
    lean = o.lean ?? deep * 0.12,
    k = o.rough ?? Math.min(0.7, deep * 0.12),
    coat: Coat = { cell: 99, ...earth, ...o.coat },
    grid = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i): P => [(long * i) / n, (-deep * j) / rows, (lean * j) / rows + (j ? (c() - 0.35) * k : 0)]));
  m.at(a[0], a[1], a[2], along(a, b), () => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) m.quad(grid[j + 1][i], grid[j + 1][i + 1], grid[j][i + 1], grid[j][i], coat);
  });
  if (o.over !== 0) fringe(m, a, b, { h: o.over ?? 1 });
}
/** From a to b (middles of its ends, on the surface). */
export function slope(m: Mason, a: P, b: P, w: number, o: { deep?: number; coat?: Coat } = {}) {
  const deep = o.deep ?? 2,
    flat = Math.hypot(b[0] - a[0], b[2] - a[2]),
    rise = b[1] - a[1],
    n = Math.max(1, Math.round(flat / 3)),
    s = 4;
  m.at(a[0], a[1], a[2], along(a, [b[0], a[1], b[2]]), () => {
    const y = (t: number) => rise * t;
    for (let i = 0; i < n; i++) {
      const [t0, t1] = [i / n, (i + 1) / n],
        [x0, x1] = [flat * t0, flat * t1];
      m.quad([x0, y(t0), w / 2], [x1, y(t1), w / 2], [x1, y(t1), -w / 2], [x0, y(t0), -w / 2], { cell: 3, ...(o.coat ?? grass) }, [[x0 / s, 0], [x1 / s, 0], [x1 / s, w / s], [x0 / s, w / s]]);
      m.quad([x0, Math.min(0, rise) - deep, w / 2], [x1, Math.min(0, rise) - deep, w / 2], [x1, y(t1), w / 2], [x0, y(t0), w / 2], earth);
      m.quad([x1, Math.min(0, rise) - deep, -w / 2], [x0, Math.min(0, rise) - deep, -w / 2], [x0, y(t0), -w / 2], [x1, y(t1), -w / 2], earth);
    }
  });
}
/** Through points on the ground. `kerb` false for none; `up` lifts it off what it lies on. */
export function road(m: Mason, pts: P[], w: number, o: { coat?: Coat; kerb?: boolean; up?: number; worn?: number } = {}) {
  const up = o.up ?? 0.05,
    c: Coat = { cell: 3, ...(o.coat ?? setts) },
    s = c.tex === 'roughway' ? 4 : 3,
    r = chance(m, ...pts[0], 53),
    // Mitred, so that bends have no gaps.
    side = pts.map((_p, i): [number, number] => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
      return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l];
    });
  let v = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      long = dist(a, b),
      at = (p: P, k: number, q: number, h: number): P => [p[0] + side[k][0] * q, p[1] + h, p[2] + side[k][1] * q],
      h = w / 2;
    m.quad(at(a, i - 1, h, up), at(a, i - 1, -h, up), at(b, i, -h, up), at(b, i, h, up), c, [[0, v / s], [w / s, v / s], [w / s, (v + long) / s], [0, (v + long) / s]]);
    if (o.kerb ?? true)
      for (const q of [-1, 1]) {
        const n = Math.max(1, Math.round(long / 1.5));
        for (let k = 0; k < n; k++) {
          if (r() < 0.12) continue;
          const lo = (t: number, out: number, hh: number): P => mixP(at(a, i - 1, q * (h + out), hh), at(b, i, q * (h + out), hh), t),
            [t0, t1] = [(k + 0.03) / n, (k + 0.97) / n],
            hh = up + 0.07 + r() * 0.05,
            stone_ = deco({ tex: 'gablestone', tint: shade(hue.stone, 0.95 + r() * 0.2) }),
            four = q > 0 ? [lo(t0, 0.26, hh), lo(t0, -0.02, hh), lo(t1, -0.02, hh), lo(t1, 0.26, hh)] : [lo(t0, -0.02, hh), lo(t0, 0.26, hh), lo(t1, 0.26, hh), lo(t1, -0.02, hh)];
          m.quad(...(four as [P, P, P, P]), stone_);
          const f = q > 0 ? [lo(t0, -0.02, 0), lo(t1, -0.02, 0), lo(t1, -0.02, hh), lo(t0, -0.02, hh)] : [lo(t1, -0.02, 0), lo(t0, -0.02, 0), lo(t0, -0.02, hh), lo(t1, -0.02, hh)];
          m.quad(...(f as [P, P, P, P]), stone_);
        }
      }
    v += long;
  }
}
/** Steps of folded linen going up away from the line a -> b (left to right seen from below), each `rise` high and `run` deep. */
export function terrace(m: Mason, a: P, b: P, steps: number, rise: number, run: number, o: { tint?: number; moss?: boolean } = {}) {
  const long = dist(a, b),
    r = chance(m, ...a, 59),
    side: Coat = { ...linen, tint: o.tint ?? hue.linen };
  m.at(a[0], a[1], a[2], along(a, b), () => {
    for (let i = 0; i < steps; i++) {
      const n = Math.max(1, Math.round(long / 9));
      for (let k = 0; k < n; k++) {
        // No two folds come out equally far.
        const out = r() * Math.min(0.7, run * 0.3),
          h = rise * (i + 1) + (r() - 0.5) * 0.12;
        // Each step stands on the last one, its ends a finger further in, so that no two faces share a plane.
        const base = Math.max(0, rise * i - 0.1),
          [x0, x1] = [(long * k) / n + (k ? 0 : 0.02 * i), (long * (k + 1)) / n - (k < n - 1 ? 0 : 0.02 * i)];
        m.box((x0 + x1) / 2, base, -run * i - (run * (steps - i)) / 2 + out / 2, x1 - x0, h - base, run * (steps - i) + out, side, 'b', o.moss === false ? { ...side } : grass);
        if (o.moss !== false) fringe(m, [(long * k) / n, h, -run * i + out], [(long * (k + 1)) / n, h, -run * i + out], { h: Math.min(0.7, rise * 0.7) });
      }
    }
  });
}
/** Along a -> b on the ground. The top falls from `h` at one end to `end` (default 0.3 of it) at the other, in broken steps. */
export function ruin(m: Mason, a: P, b: P, h: number, o: { end?: number; thick?: number; coat?: Coat; holes?: number; deep?: number; grown?: boolean; rubble?: boolean } = {}) {
  const long = dist(a, b),
    t = o.thick ?? 0.7,
    c = { ...brick, ...o.coat },
    end = o.end ?? h * 0.3,
    deep = o.deep ?? 0,
    r = chance(m, ...a, 61),
    holes = o.holes ?? 0,
    each = holes ? long / holes : 0;
  m.at(a[0], a[1], a[2], along(a, b), () => {
    const top = (x: number, hh: number, w: number) => {
      if (o.grown === false) return;
      fringe(m, [x - w / 2, hh, t / 2], [x + w / 2, hh, t / 2], { h: 0.55 });
      fringe(m, [x + w / 2, hh, -t / 2], [x - w / 2, hh, -t / 2], { h: 0.55 });
    };
    const lid = o.grown === false ? c : grass;
    if (deep) m.box(long / 2, -deep, 0, long, deep, t * 1.15, c, 'tb');
    let x = 0;
    while (x < long - 0.05) {
      const k = holes ? Math.floor(x / each) : 0,
        mid = holes ? (k + 0.5) * each : 0,
        w0 = Math.min(1.9, each * 0.5);
      let w = Math.min(long - x, 0.9 + r() * 1.5);
      if (holes && Math.abs(x - (mid - w0 / 2)) < 0.02) {
        const hh = mix(h, end, mid / long) * (0.94 + r() * 0.12),
          high = Math.min(3.4, hh * 0.62);
        if (hh > high + 1) {
          m.arch(mid, 1, 0, w0, hh - 1, w0 * 0.86, high - 0.4, t, { ...c, foot: 0 }, 6);
          m.box(mid, 0, 0, w0, 1, t, c, 'bew', { ...stone, foot: 0 });
          top(mid, hh, w0);
        } else m.box(mid, 0, 0, w0, 1, t, c, 'b', lid);
        x = mid + w0 / 2;
        continue;
      }
      if (holes && x < mid - w0 / 2) w = Math.min(w, mid - w0 / 2 - x);
      const q = (x + w / 2) / long,
        hh = Math.max(0.35, mix(h, end, q) * (0.8 + r() * 0.3) - (r() < 0.14 ? h * 0.18 : 0));
      m.box(x + w / 2, 0, 0, w, hh, t, c, 'b', lid);
      top(x + w / 2, hh, w);
      x += w;
    }
  });
  if (o.rubble ?? true) for (let i = 0; i < long / 6; i++) {
    const p = mixP(a, b, (i + 0.5 + (r() - 0.5) * 0.6) / Math.max(1, long / 6));
    rubble(m, p[0] + (r() - 0.5) * 1.6, p[1], p[2] + (r() < 0.5 ? 1 : -1) * (t / 2 + 0.7), 0.9, { ...brick, foot: 0 }, { n: 5, big: 0.5 });
  }
}
/** Foot middle at (x,y,z); goes `deep` further down. */
export function pier(m: Mason, x: number, y: number, z: number, thick: number, h: number, o: { deep?: number; yaw?: number; grown?: boolean; cap?: boolean; coat?: Coat } = {}) {
  const c = { ...brick, ...o.coat, cell: 4 },
    deep = o.deep ?? 0,
    r = chance(m, x, y, z, 67);
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, -deep, 0, thick * 1.16, deep + Math.min(1.2, h * 0.14), thick * 1.16, { ...stone, cell: 4 }, 'b');
    m.box(0, 0, 0, thick, h, thick, c, 'b', o.cap === false ? c : grass);
    // Panels sunk in the faces make a big pier look built and not extruded.
    for (let k = 0; k < Math.floor(h / 6); k++) m.box(0, 5.2 + k * 6, 0, thick * 1.1, 0.42, thick * 1.1, { ...stone, foot: 0, solid: thick > 2 ? 'stone' : false });
    if (o.grown ?? true) for (const a of [0, 1, 2, 3]) if (r() < 0.8) m.at(0, h, 0, (a * tau) / 4, () => fringe(m, [-thick / 2, 0, thick / 2], [thick / 2, 0, thick / 2], { h: 0.8 + r() * 0.8 }));
  });
}
export function chimney(m: Mason, x: number, y: number, z: number, thick: number, h: number, o: { deep?: number; broken?: boolean } = {}) {
  const R = thick / 2,
    n = thick > 4 ? 14 : 10,
    c = { ...brick, cell: 99 },
    k = Math.max(2, Math.round(h / 6)),
    r = chance(m, x, y, z, 71);
  m.box(x, y - (o.deep ?? 0), z, thick * 1.3, (o.deep ?? 0) + Math.min(3, h * 0.12), thick * 1.3, brick, 'b', { ...stone, foot: 0 });
  turned(m, x, y, z, Array.from({ length: k + 1 }, (_, i): [number, number] => [(h * i) / k, R * (1 - 0.32 * (i / k))]), n, c, { caps: false });
  turned(m, x, y, z, [[h * 0.94, R * 0.67], [h, R * 0.68]], n, { ...c, tint: 0x5a4a44 }, { inner: true, caps: false });
  for (const t of [0.3, 0.62, 0.95]) turned(m, x, y + h * t, z, [[0, R * (1 - 0.32 * t) * 1.04], [0.4, R * (1 - 0.32 * t) * 1.1], [0.7, R * (1 - 0.32 * t) * 1.03]], n, deco({ ...stone, foot: 0 }), { caps: false });
  if (o.broken ?? true) for (let i = 0; i < n; i++) {
    if (r() < 0.45) continue;
    const a = ((i + 0.5) / n) * tau,
      q = R * 0.66;
    m.at(x + Math.sin(a) * q, y + h - 0.1, z + Math.cos(a) * q, a, () => m.box(0, 0, -0.12, (tau * q) / n + 0.05, 0.4 + r() * 1.8, 0.36, { ...brick, foot: 0 }, 'b'));
  }
}
/** A road from a to b (on its surface) carried on arches `h` high. Parapets are low enough to step on. */
export function viaduct(m: Mason, a: P, b: P, w: number, h: number, o: { span?: number; coat?: Coat; parapet?: number; miss?: number; top?: Coat } = {}) {
  const long = dist(a, b),
    n = Math.max(1, Math.round(long / (o.span ?? Math.max(5, h * 0.7)))),
    each = long / n,
    c = { ...brick, ...o.coat },
    r = chance(m, ...a, 73),
    rise = b[1] - a[1];
  m.at(a[0], a[1], a[2], along(a, b), () => {
    for (let i = 0; i < n; i++) {
      const x = each * (i + 0.5),
        y = rise * ((i + 0.5) / n);
      archway(m, x, y - h, 0, each, h - 0.4, each * 0.76, h * 0.86, w, c, { ring: { ...brick, foot: 0, tint: shade(c.tint ?? 0xffffff, 1.15) } });
      m.box(x, y - 0.4, 0, each, 0.4, w + 0.3, { ...stone, foot: 0 }, 'b' + (i ? 'w' : '') + (i < n - 1 ? 'e' : ''), o.top ?? setts);
      const p = o.parapet ?? 0.7;
      if (p > 0)
        for (const s of [-1, 1]) {
          const m_ = Math.max(1, Math.round(each / 2.4));
          for (let k = 0; k < m_; k++) {
            if (r() < (o.miss ?? 0.16)) continue;
            m.box(each * (i + (k + 0.5) / m_), y, s * (w / 2 - 0.1), each / m_, p * (0.75 + r() * 0.4), 0.42, { ...c, foot: 0.2 }, 'b', grass);
          }
        }
    }
  });
}
/** Along the water's edge a -> b (left to right seen from the water, at the height of the water). Silt goes `out` metres and `drop` down. */
export function shore(m: Mason, a: P, b: P, out: number, drop: number, o: { up?: number; froth?: boolean; coat?: Coat; reeds?: number } = {}) {
  const long = dist(a, b),
    up = o.up ?? 0.5,
    c = { ...silt, ...o.coat },
    r = chance(m, ...a, 79);
  m.at(a[0], a[1], a[2], along(a, b), () => {
    const back = out * 0.4;
    lie(m, long / 2, (out - back) / 2, long, out + back, Math.max(2, Math.round(long / 3)), 5, (_u, v) => {
      const z = -back + ((v + 1) / 2) * (out + back);
      return z < 0 ? (up * -z) / back : -drop * (z / out) ** 1.5;
    }, c);
    if (o.froth ?? true) for (let i = 0; i < Math.round(long / 2); i++) {
      const w = long / Math.round(long / 2);
      m.quad([i * w, 0.035, 0.5], [(i + 1) * w, 0.035, 0.5], [(i + 1) * w, 0.035, -0.1], [i * w, 0.035, -0.1], deco({ tex: 'lapping', tint: 0xf4eee0, glow: 0.2, double: true }), [[0, 1], [1, 1], [1, 0], [0, 0]]);
    }
    for (let i = 0; i < (o.reeds ?? Math.round(long / 5)); i++) m.card(r() * long, -0.1, r() * 1.4 - 0.4, 1.5, 1.4 + r() * 0.8, r() * 3, { tex: 'reed', tint: 0xdcdcb8, glow: 0.12, sway: true });
  });
}
export function tufts(m: Mason, x: number, y: number, z: number, w: number, d: number, n: number, o: { h?: number; tint?: number; flowers?: number } = {}) {
  const r = chance(m, x, y, z, 83);
  for (let i = 0; i < n; i++) {
    const s = (o.h ?? 0.7) * (0.6 + r() * 0.8),
      flower = r() < (o.flowers ?? 0.35),
      px = x + (r() - 0.5) * w,
      pz = z + (r() - 0.5) * d,
      yaw = r() * 3;
    for (const k of [0, 1.4]) m.card(px, y - 0.03, pz, s * 1.2, s, yaw + k, { tex: flower ? 'meadowstalk' : 'grass', tint: shade(o.tint ?? hue.grass, 0.9 + r() * 0.25), glow: 0.14, sway: true });
  }
}
/** Lit patches on a floor at y, drawn out towards the north-east as the low sun does it. `power` lights whoever stands among them. */
export function suncoins(m: Mason, x: number, y: number, z: number, w: number, d: number, n: number, o: { size?: number; tint?: number; power?: number } = {}) {
  const r = chance(m, x, y, z, 89);
  for (let i = 0; i < n; i++) {
    const s = (o.size ?? 1) * (0.14 + r() ** 2 * 0.75);
    decal(m, x + (r() - 0.5) * w, y + 0.0035 * (i % 9), z + (r() - 0.5) * d, s, s * 1.5, 2.42 + (r() - 0.5) * 0.12, { tex: 'suncoin', tint: shade(o.tint ?? hue.sun, 0.62 + r() * 0.38), glow: 0.4 });
  }
  if (o.power !== 0) m.lamp(x, y + 2.4, z, o.tint ?? hue.sun, Math.max(w, d) * 0.7 + 3, o.power ?? 0.5);
}
/** A milestone, or any small upright stone with a number of the Posts' on it. Kept for paths, which should say how far it is home. */
export function milestone(m: Mason, _r: Kit | null, x: number, y: number, z: number, n: number, o: { yaw?: number } = {}) {
  m.at(x, y, z, o.yaw ?? 0, () => {
    m.box(0, -0.2, 0, 0.62, 1.15, 0.3, { ...stone, cell: 99 }, 'b');
    turned(m, 0, 0.95, 0, [[0, 0.31], [0.12, 0.28], [0.2, 0.14]], 8, { ...stone, foot: 0, solid: false });
    String(n).split('').forEach((c, i, all) => sign(m, (i - (all.length - 1) / 2) * 0.2, 0.42, 0.13, 0.2, 0.34, 0, { tex: 'numeral', tint: 0x4e463e }, [[+c / 10, 0], [(+c + 1) / 10, 0], [(+c + 1) / 10, 1], [+c / 10, 1]]));
  });
}
