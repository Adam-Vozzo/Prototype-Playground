/**
 * What the Provost is: bronze four metres tall, cast thick, cracked from the lip to above the waist and open enough to look in. Whoever stands
 * in front of it, and whoever sees its likeness, finds a face there, and nobody made one: two rivets with a cramp across the crack between
 * them, two of the listeners on the band who bend down over those, and round what would be a mouth the felt that somebody meant kindly.
 *
 * Its own frame: the middle of its mouth at 0, the front along +z.
 */
import * as T from 'three';
import type { Coat } from '../areas/mason';
import { texture } from '../look/paint';
import type { V3 } from '../game/types';
import { bronzeMaterial } from './bronze';
import type { Ring } from './fight';
import { egg, hoop, hump, mixed, model, sheet, strand, tau, v3, type Slow } from './forms';
import type { Clay } from './treadler-head';

const { clamp, lerp, smoothstep } = T.MathUtils;
const metal = { tex: 'bellmetal', cell: 99, solid: false } as const satisfies Coat,
  /** Where no sheen is: inside, with what light there is painted on. */
  inside = { tex: 'plain', cell: 99, solid: false, glow: 0.92 } as const satisfies Coat,
  felt = { tex: 'felt', cell: 99, solid: false } as const satisfies Coat,
  cord = { tex: 'twist', cell: 99, solid: false } as const satisfies Coat;
const BRONZE = 0xdc9a4a,
  BROWN = 0x8e5a30,
  GREEN = 0x9ccbb6,
  BRIGHT = 0xffdc96,
  /** Broken, and not old enough yet to have gone brown. */
  RAW = 0xffc58c,
  DARK = 0x0d0908,
  LIGHT = 0xe8a653;

/** How far out it is, so high up. */
const PROFILE: [number, number][] = [[0, 1.68], [0.06, 1.75], [0.2, 1.76], [0.4, 1.66], [0.65, 1.49], [0.95, 1.33], [1.3, 1.21], [1.7, 1.12], [2.1, 1.06], [2.5, 1.02], [2.85, 0.98], [3.06, 0.9], [3.22, 0.74], [3.33, 0.5], [3.39, 0.24], [3.4, 0.02]],
  /** What was turned into the mould: how high, how thick, how far it stands out. */
  BEADS: [number, number, number][] = [[0.4, 0.035, 0.05], [0.49, 0.02, 0.03], [1.98, 0.03, 0.045], [2.44, 0.035, 0.05], [2.53, 0.02, 0.03], [2.94, 0.03, 0.04]],
  spline = new T.SplineCurve(PROFILE.map(([y, r]) => new T.Vector2(y, r))),
  TABLE = (() => {
    const t: number[] = [],
      pts = spline.getPoints(400);
    for (let i = 0, k = 0; i <= 340; i++) {
      const y = i / 100;
      while (k < pts.length - 2 && pts[k + 1].x < y) k++;
      t.push(lerp(pts[k].y, pts[k + 1].y, clamp((y - pts[k].x) / Math.max(1e-4, pts[k + 1].x - pts[k].x), 0, 1)));
    }
    return t;
  })();
const plainR = (y: number) => {
    const k = clamp(y, 0, 3.399) * 100,
      i = Math.floor(k);
    return lerp(TABLE[i], TABLE[i + 1], k - i);
  },
  radius = (y: number) => BEADS.reduce((r, [at, w, up]) => r + up * hump(y - at, w) - 0.012 * (hump(y - at - w * 2, w * 0.7) + hump(y - at + w * 2, w * 0.7)), plainR(y)),
  /** Rows where something happens, and as few as will do in between. */
  ROWS = [...new Set([...Array.from({ length: 30 }, (_, i) => +((i / 29) * 3.4).toFixed(3)), 0.03, 0.06, 3.3, 3.37, ...BEADS.flatMap(([y, w]) => [-2, -1, -0.4, 0.4, 1, 2].map((k) => +(y + k * w).toFixed(3)))])].sort((a, b) => a - b);

/** Where the crack goes, so high up: how far round, and half of how wide it is, in metres. It ends under the shoulder. */
const CRACK: [number, number, number][] = [[0, 0.2, 0.15], [0.16, 0.24, 0.135], [0.34, 0.13, 0.12], [0.5, 0.17, 0.105], [0.74, 0.06, 0.095], [0.95, 0.1, 0.09], [1.18, 0, 0.08], [1.36, 0.05, 0.078], [1.55, -0.045, 0.072], [1.74, 0.02, 0.064], [1.93, -0.05, 0.05], [2.12, 0.03, 0.04], [2.32, -0.01, 0.026], [2.5, 0.07, 0.014], [2.72, 0.05, 0]],
  TOP = 2.72;
const crack = (y: number) => {
  let i = 1;
  while (i < CRACK.length - 1 && CRACK[i][0] < y) i++;
  const [y0, a0, w0] = CRACK[i - 1],
    [y1, a1, w1] = CRACK[i],
    k = clamp((y - y0) / (y1 - y0), 0, 1);
  return { a: lerp(a0, a1, k), w: lerp(w0, w1, k) / plainR(y) };
};
/** Round it from one edge of the crack to the other. Far from the crack it is no different from any bell. */
const round = (u: number, y: number, gap = 1) => {
  const { a, w } = crack(y),
    near = 1 - smoothstep(u, 0, 0.16),
    far = smoothstep(u, 0.84, 1);
  return u * tau + near * (a + w * gap) + far * (a - w * gap);
};
/** It didn't only part there, it sprang: both edges stand out a little, the one side more. */
const sprung = (a: number, y: number) => {
  const { a: c, w } = crack(y),
    d = Math.atan2(Math.sin(a - c), Math.cos(a - c));
  return y > TOP ? 0 : (d > 0 ? 0.062 : 0.03) * hump(Math.max(0, Math.abs(d) - w), 0.16) * smoothstep(TOP - y, 0, 0.6);
};
const on = (a: number, y: number, lift = 0): V3 => {
  const r = radius(y) + lift;
  return v3(Math.sin(a) * r, y, Math.cos(a) * r);
};
const noise = (a: number, y: number) => 0.5 + 0.25 * Math.sin(a * 5 + 1.3 * Math.sin(y * 4)) + 0.25 * Math.sin(a * 13 + y * 3 + 2 * Math.sin(a * 3));

/** How the years went over it: green where the wet stood and where it ran, brown for the most part, bright where hands were. */
function patina(a: number, y: number) {
  let c = mixed(BRONZE, BROWN, 0.25 + 0.6 * noise(a, y * 0.7) * (0.5 + 0.5 * noise(a + 2, y * 2)));
  for (const [at, w] of BEADS) {
    // In both grooves of a bead, and down from it in runs.
    const run = Math.max(0, Math.sin(a * 17 + at * 9) * Math.sin(a * 7 + at * 5)) * smoothstep(y, at - 0.55, at) * (y < at ? 1 : 0);
    c = mixed(c, GREEN, Math.max(0.95 * hump(y - at - w * 2, w), 0.95 * hump(y - at + w * 2, w), 0.8 * run));
    c = mixed(c, BRIGHT, 0.65 * hump(y - at, w * 0.8));
  }
  // The lip, which has been taken hold of all round to turn it, and two places at the sides, where arms go round it.
  c = mixed(c, BRIGHT, 0.85 * hump(y - 0.13, 0.13) * smoothstep(noise(a * 1.7, 1), 0.2, 0.75));
  c = mixed(c, BRIGHT, 0.75 * hump(Math.abs(a - Math.PI) - Math.PI + 0.85, 0.2) * hump(y - 0.78, 0.2));
  // Clear of the top, where what it was hung by rubbed it.
  c = mixed(c, BRIGHT, 0.5 * smoothstep(y, 3.18, 3.38) * noise(a * 2, 3));
  // Beside the crack, polished: people can't help it.
  const { a: at, w } = crack(y),
    d = Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at)));
  if (y < TOP) c = mixed(c, BRIGHT, 0.55 * hump(Math.max(0, d - w), 0.07) + 0.3 * hump(d, 0.28) * hump(y - 0.75, 0.3));
  return c;
}

const THICK = 0.17;
function* shell(m: Clay): Slow {
  const n = ROWS.length - 1,
    rowOf = (v: number) => {
      const k = clamp(v, 0, 1) * n,
        i = Math.min(n - 1, Math.floor(k));
      return lerp(ROWS[i], ROWS[i + 1], k - i);
    };
  yield* sheet(
    m,
    104,
    n,
    metal,
    (u, v) => {
      const y = rowOf(v),
        a = round(u, y);
      return on(a, y, sprung(a, y));
    },
    { uv: (u, v) => [(round(u, rowOf(v)) / tau) * 5, rowOf(v) / 2], tint: (u, v) => patina(round(u, rowOf(v)), rowOf(v)) },
  );
  // Broken: from the edge outside, over a small worn bevel, to the edge inside, which didn't break in quite the same line.
  for (const s of [-1, 1])
    yield* sheet(
      m,
      4,
      54,
      metal,
      (u, v) => {
        const y = v * TOP,
          { a, w } = crack(y),
          k = s > 0 ? 1 - u : u,
          deep = [0, 0.02, 0.075, 0.13, THICK][Math.round(k * 4)],
          ragged = (0.018 * Math.sin(y * 31 + s) + 0.012 * Math.sin(y * 67 + s * 2)) * Math.sin(k * Math.PI),
          b = a + s * (w * (k === 0 ? 1 : 1 - 0.06 * k) + (ragged + (k > 0 ? -0.008 : 0)) / plainR(y) * smoothstep(TOP - y, 0, 0.3));
        return on(b, y, sprung(a + s * w, y) - deep);
      },
      { uv: [0.09, 1.3], tint: (u, v) => { const k = s > 0 ? 1 - u : u; return mixed(k < 0.3 ? BRIGHT : mixed(RAW, BROWN, 0.35 * Math.max(0, Math.sin(v * 40 + k * 5))), 0x3a2216, smoothstep(k, 0.4, 1) * 0.9); } },
    );
  // Under the lip, from outside to inside.
  yield* sheet(m, 72, 2, metal, (u, v) => {
    const a = round(u, 0),
      r = lerp(plainR(0) - THICK, plainR(0) + sprung(a, 0), v);
    return v3(Math.sin(a) * r, 0.012 * Math.sin(v * Math.PI), Math.cos(a) * r);
  }, { uv: [4, 0.1], nor: () => v3(0, -1, 0), tint: () => mixed(BRONZE, BRIGHT, 0.4) });
  // Hair cracks that left the big one and thought better of it.
  for (const [y, s, l] of [[0.74, 1, 0.22], [1.93, -1, 0.17], [0.34, -1, 0.2]] as const) {
    const { a, w } = crack(y),
      at = (k: number) => on(a + s * (w + k * l), y + 0.16 * k + 0.03 * Math.sin(k * 11), sprung(a + s * (w + k * l), y) + 0.004);
    yield* strand(m, [0, 0.3, 0.6, 1].map(at), (t) => 0.011 * (1 - t) + 0.001, { ...inside, tint: DARK }, { bits: 7, n: 4, flat: 0.3, out: () => on(a, y).setY(0) });
  }
}
/** The dark in it. Light comes down through the holes that it was hung by, and stands on the far side. */
function* hollow(m: Clay): Slow {
  yield* sheet(
    m,
    56,
    18,
    inside,
    (u, v) => {
      const y = v * 3.2,
        a = round(1 - u, y),
        r = Math.max(0.02, plainR(y) - THICK);
      return v3(Math.sin(a) * r, y, Math.cos(a) * r);
    },
    {
      tint: (u, v) => {
        const a = (1 - u) * tau - Math.PI,
          y = v * 3.2;
        return mixed(mixed(DARK, 0x5a2c12, 0.8 * hump(a, 0.9) * smoothstep(y, 0.1, 1.4)), LIGHT, 0.95 * hump(a - 0.12 * Math.sin(y * 3), 0.27) * smoothstep(y, 0.35, 1.7));
      },
    },
  );
}

/* ---------- what is on it ---------- */
/** Those who listen: all the way round, turned to the crack, a hand behind the ear. The two over the rivets have come nearest and bend down. */
function* listeners(m: Clay): Slow {
  const N = 20;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * tau,
      s = a < Math.PI ? -1 : 1,
      first = i === 0 || i === N - 1,
      c = first ? -s * 0.33 : a,
      low = 0.015 * Math.sin(i * 5),
      // `x` towards the crack, `y` up from the band's floor.
      p = (x: number, y: number, up: number) => on(c + (s * x) / 1.05, 2.03 + y, up),
      out = () => v3(Math.sin(c), 0, Math.cos(c)),
      tint = (k: number) => mixed(mixed(GREEN, BRONZE, 0.25 + k), BRIGHT, k * 0.75);
    yield* strand(m, first ? [p(-0.2, 0.05, 0.005), p(-0.15, 0.19, 0.03), p(-0.04, 0.27, 0.045), p(0.08, 0.25, 0.05)] : [p(-0.03, 0.01, 0.005), p(-0.035, 0.1, 0.02), p(-0.02, 0.19, 0.03), p(0.012, 0.25, 0.03)], (t) => (first ? 0.085 : 0.075) * (1 - 0.45 * t), metal, { n: 6, bits: 5, flat: 0.55, out, tint: (t, u) => tint(t * 0.6 + 0.4 * Math.max(0, Math.sin(u * tau))) });
    const h = first ? p(0.155, 0.215, 0.06) : p(0.03, 0.32 - low, 0.035);
    yield* egg(m, h.toArray(), [0.054, 0.062, 0.05], metal, { n: 9, tint: (d) => mixed(BRONZE, BRIGHT, 0.5 + 0.5 * d.y) });
    yield* strand(m, first ? [p(-0.02, 0.24, 0.08), p(0.04, 0.12, 0.09), p(0.12, 0.17, 0.1)] : [p(-0.05, 0.2, 0.05), p(-0.11, 0.26, 0.05), p(-0.04, 0.33, 0.06)], 0.02, metal, { n: 4, bits: 4, out, tint: () => mixed(BRONZE, BRIGHT, 0.5) });
  }
}
/** An iron cramp across the crack, and a rivet at either end of it, hammered round over a plate. */
const EYES = 1.64,
  APART = 0.33;
function* rivets(m: Clay): Slow {
  for (const s of [-1, 1]) {
    const a0 = s * APART,
      disc = (R: number, high: (k: number) => number) => (u: number, v: number) => {
        const k = 1 - v,
          t = u * tau;
        return on(a0 + (Math.cos(t) * k * R) / plainR(EYES), EYES + Math.sin(t) * k * R, high(k));
      };
    // The plate has gone green to its edge; it was cut by eye, and so were the blows that spread the rivet.
    yield* sheet(m, 22, 5, metal, disc(0.24, (k) => sprung(a0, EYES) + (k > 0.95 ? 0.002 : 0.026 + 0.01 * hump(k - 0.85, 0.1))), { uv: [0.6, 0.12], tint: (u, v) => mixed(mixed(0x4a3226, GREEN, 0.85 * smoothstep(1 - v, 0.78, 1) * (0.55 - 0.45 * Math.sin(u * tau))), 0x1c110d, 0.9 * hump(1 - v - 0.6, 0.13)) });
    yield* sheet(m, 28, 7, metal, disc(0.142, (k) => sprung(a0, EYES) + 0.03 + 0.062 * Math.sqrt(Math.max(0, 1 - k ** 3))), {
      // Out of the painted sheet, where nothing was turned or written.
      uv: (u, v) => [0.1 + 0.05 * Math.cos(u * tau) * (1 - v), 0.78 + 0.05 * Math.sin(u * tau) * (1 - v)],
      // Flat where the hammer was: a round one would have the whole room in it, and look back at whoever comes.
      nor: (u, v) => {
        const side = (Math.floor(u * 7 + 0.5) / 7) * tau,
          tilt = v > 0.5 ? 0.16 : v > 0.2 ? 0.55 : 1;
        return v3(Math.cos(side) * tilt, Math.sin(side) * tilt + (v > 0.5 ? 0.1 : 0), 1).normalize().applyAxisAngle(v3(0, 1, 0), a0);
      },
      tint: (u, v) => {
        // Struck flat above, and in shadow under that: worn on the crown of it and nowhere else.
        const [x, y] = [Math.cos(u * tau) * (1 - v), Math.sin(u * tau) * (1 - v)];
        return mixed(mixed(BRONZE, BRIGHT, 0.2 + 0.2 * Math.sin(u * tau * 7)), 0xffe9b8, 1.1 * hump(Math.hypot(x + 0.12 * s, (y - 0.12) * 1.25), 0.55));
      },
    });
    // What the wet has brought down from it in eleven generations.
    for (const [x, l, w] of [[-0.03, 0.12, 0.026]]) yield* strand(m, [0, 0.35, 0.7, 1].map((k) => on(a0 + x + 0.012 * Math.sin(k * 5 + s), EYES - 0.2 - k * l, 0.004 + sprung(a0, EYES - 0.2))), (t) => w * (1 - 0.8 * t), metal, { n: 5, bits: 5, flat: 0.12, out: () => v3(Math.sin(a0), 0, Math.cos(a0)), tint: () => GREEN });
  }
  yield* strand(m, [-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => on(k * APART * 0.62, EYES + 0.035 * (1 - k * k), 0.075)), (t) => 0.044 + 0.02 * Math.abs(t * 2 - 1), metal, { n: 8, bits: 10, flat: 0.42, out: () => v3(0, 0, 1), tint: (t, u) => mixed(mixed(BROWN, 0x3c2a22, 0.4), BRIGHT, 0.6 * Math.max(0, Math.sin(u * tau)) * (0.5 + 0.5 * Math.sin(t * 9))) });
}
/** What it was hung by, and isn't. The ropes have been over it: it is bright along the top. */
function* crown(m: Clay): Slow {
  yield* hoop(m, v3(0, 3.36, 0), v3(0, 1, 0), 0.5, 0.055, metal, { n: 7, tint: (_, u) => mixed(GREEN, BRONZE, 0.4 + 0.6 * Math.sin(u * tau)) });
  for (const k of [0, 1, 2]) {
    const a = (k * Math.PI) / 3 + 0.3,
      p = (x: number, y: number) => v3(Math.cos(a) * x, y, Math.sin(a) * x);
    yield* strand(m, [p(-0.44, 3.26), p(-0.43, 3.52), p(-0.33, 3.75), p(-0.12, 3.87 - k * 0.012), p(0.12, 3.87 - k * 0.012), p(0.33, 3.75), p(0.43, 3.52), p(0.44, 3.26)], (t) => 0.085 + 0.045 * Math.abs(t * 2 - 1) ** 2, metal, { n: 9, bits: 20, out: () => v3(-Math.sin(a), 0, Math.cos(a)), uv: [0.3, 0.8], tint: (t) => mixed(mixed(BRONZE, GREEN, 0.75 * Math.abs(t * 2 - 1) ** 3), BRIGHT, 0.95 * hump(t - 0.5, 0.17)) });
    // Between them, the holes the light goes down by.
    for (const s of [0, Math.PI]) {
      const b = a + Math.PI / 6 + s;
      yield* egg(m, [Math.cos(b) * 0.3, 3.36, Math.sin(b) * 0.3], [0.065, 0.02, 0.065], { ...inside, tint: DARK }, { n: 8 });
    }
  }
}
/** Two trumpets, for listening down. */
function* ears(m: Clay): Slow {
  for (const s of [-1, 1]) {
    const pts = [v3(s * 0.88, 2.24, 0.16), v3(s * 1.2, 2.42, 0.3), v3(s * 1.5, 2.74, 0.5), v3(s * 1.76, 3.08, 0.74), v3(s * 1.96, 3.36, 0.96)],
      line = new T.CatmullRomCurve3(pts),
      wide = (t: number) => 0.125 + 0.1 * t + 0.31 * t ** 5.5,
      end = line.getPoint(1),
      axis = line.getTangent(1),
      fwd = () => v3(0, 0.3, 1);
    yield* strand(m, pts, wide, metal, { n: 20, bits: 22, out: fwd, uv: [1, 0.9], tint: (t, u) => mixed(mixed(mixed(BRONZE, BROWN, 0.55 * noise(u * tau, t * 6)), GREEN, 0.8 * smoothstep(0.16 - t, 0, 0.16) + 0.45 * hump(t - 0.59, 0.05)), BRIGHT, 0.8 * smoothstep(t, 0.86, 1)) });
    // Down it, where it soon gets dark.
    yield* sheet(
      m,
      20,
      8,
      inside,
      (u, v) => {
        const t = 1 - v * 0.62,
          c = line.getPoint(t),
          x = line.getTangent(t),
          q = x.clone().cross(fwd()).normalize(),
          p = x.clone().cross(q),
          r = wide(t) * 0.94;
        return c.addScaledVector(q, Math.cos(u * tau) * r).addScaledVector(p, Math.sin(u * tau) * r);
      },
      { tint: (_, v) => mixed(0x8a5a30, DARK, smoothstep(v, 0, 0.45)) },
    );
    yield* hoop(m, end, axis, wide(1) * 0.985, 0.042, metal, { n: 8, tint: (t) => mixed(BRONZE, BRIGHT, 0.55 + 0.45 * Math.sin(t * tau * 2 + s)) });
    for (const [t, r] of [[0.09, 0.05], [0.56, 0.026], [0.62, 0.026]]) yield* hoop(m, line.getPoint(t), line.getTangent(t), wide(t) + r * 0.3, r, metal, { n: 6, bits: 18, tint: (_, u) => mixed(BRONZE, BRIGHT, 0.5 + 0.5 * Math.cos(u * tau)) });
  }
}
/** A mouth's worth of felt, tied on by somebody who meant it kindly. */
function* gag(m: Clay): Slow {
  const LOW = 0.93,
    HIGH = 1.33,
    folds = (a: number, k: number) => 0.022 * Math.sin(a * 9 + k * 5) + 0.014 * Math.sin(a * 23 - k * 7),
    hem = (a: number, k: number) => lerp(LOW, HIGH, k) + 0.022 * Math.sin(a * 7 + 1) + 0.016 * Math.sin(a * 11 + k * 2) - 0.05 * hump(Math.atan2(Math.sin(a), Math.cos(a)), 0.5);
  yield* sheet(m, 88, 10, felt, (u, v) => {
    const a = u * tau,
      y = hem(a, v),
      full = Math.sin(clamp(v, 0, 1) * Math.PI) ** 0.45,
      tied = 0.04 * (hump(v - 0.27, 0.07) + hump(v - 0.75, 0.07));
    return on(a, y, 0).setY(y).addScaledVector(v3(Math.sin(a), 0, Math.cos(a)), 0.006 + full * (0.095 + folds(a, v)) - tied);
  }, { uv: [4, 0.2], tint: (u, v) => mixed(mixed(0xe6dcda, 0x9a949e, 0.5 + 9 * folds(u * tau, v)), 0x6a6470, 0.7 * (hump(v, 0.09) + hump(v - 1, 0.09)) + 0.5 * (hump(v - 0.27, 0.1) + hump(v - 0.75, 0.1))) });
  const KNOT = 0.62;
  for (const k of [0.27, 0.75]) yield* strand(m, Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * tau; return on(a, hem(a, k), 0.085 + folds(a, k)); }), 0.027, cord, { n: 5, bits: 72, closed: true, out: (t) => v3(Math.sin(t * tau), 0, Math.cos(t * tau)), uv: [0.3, 16], tint: () => 0xf0e2c0 });
  // Its knot, and what was left over.
  const p = (a: number, y: number, up: number) => on(KNOT + a, y, up);
  yield* egg(m, p(0, 1.11, 0.14).toArray(), [0.075, 0.095, 0.07], { ...cord, tint: 0xe6d6b0 }, { n: 10, uv: [0.5, 0.6] });
  for (const [x, l] of [[-0.09, 0.44], [0.07, 0.56]]) yield* strand(m, [p(0, 1.1, 0.15), p(x * 0.8, 1.02, 0.17), p(x * 1.2, 1.1 - l * 0.6, 0.11), p(x * 1.3, 1.1 - l, 0.06)], (t) => 0.026 + 0.02 * smoothstep(t, 0.9, 1), cord, { n: 5, bits: 10, uv: [0.3, 1.4], tint: () => 0xe6d6b0 });
}

/** The bell with its two ears, and its tongue. Both stand at the middle of its mouth. */
export async function bellOf(ring: Pick<Ring, 'm' | 'breath'>) {
  const shell_ = await model(ring, function* (c) {
      yield* shell(c);
      yield* hollow(c);
      yield* listeners(c);
      yield* rivets(c);
      yield* crown(c);
      yield* ears(c);
      yield* gag(c);
    }),
    tongue = await model(ring, function* (c) {
      const lit = (d: number) => mixed(BROWN, LIGHT, d);
      yield* strand(c, [v3(0, 0, 0), v3(0, -0.8, 0), v3(0, -1.6, 0), v3(0, -2.35, 0)], (t) => 0.075 + 0.03 * t, { ...metal, glow: 0.12 }, { n: 9, bits: 6, tint: (t) => lit(0.25 - t * 0.2), out: () => v3(0, 0, 1) });
      yield* egg(c, [0, -2.42, 0], [0.38, 0.36, 0.38], { ...metal, glow: 0.12 }, { n: 18, tint: (d) => mixed(BRONZE, BRIGHT, hump(d.y, 0.5)) });
      yield* egg(c, [0, -2.72, 0], [0.12, 0.14, 0.12], { ...metal, glow: 0.12 }, { n: 10, tint: () => BROWN });
    });
  for (const part of [shell_, tongue])
    part.node.traverse((o) => {
      const mesh = o as T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
      if (mesh.isMesh && mesh.material.uniforms.map.value === texture('bellmetal')) {
        const glow = mesh.material.uniforms.uGlow.value;
        mesh.material = bronzeMaterial(part.skin, texture('bellmetal'));
        mesh.material.uniforms.uGlow.value = glow;
      }
    });
  return { shell: shell_, tongue };
}
