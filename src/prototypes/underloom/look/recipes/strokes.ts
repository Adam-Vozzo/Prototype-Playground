/** Ways of laying a sheet that many recipes share: courses of blocks, scattered stones, boards, riveted plates, broken paint. */
import type * as T from 'three';
import { Easel } from '../easel';

/** A region's sheets: name -> metres one tile covers (0 = fitted to a face by corner UVs), how to paint it, and whether it has holes in. */
export type Sheets = Record<string, [metres: number, paint: () => T.DataTexture, holes?: boolean]>;

export interface Laid {
  /** Distance in texels from each texel to the edge of its block; below zero is joint. */
  d: Float32Array;
  /** Which block. */
  id: Int16Array;
  blocks: { x: number; y: number; w: number; h: number; tone: number; deep: number }[];
}
/** Lay blocks in courses with chipped corners and hand-cut edges. Widths always add up, so the sheet tiles. */
export function lay(e: Easel, courses: number[], min: number, max: number, joint: number, chip: number, rough: number, stagger = 0.5): Laid {
  const { w, h, r } = e,
    d = new Float32Array(w * h).fill(-9),
    id = new Int16Array(w * h),
    blocks: Laid['blocks'] = [],
    wob = e.noise(Math.round(w / 5)),
    fine = e.noise(Math.round(w / 2.2));
  let y = 0;
  courses.forEach((ch, row) => {
    const widths: number[] = [];
    let left = w;
    while (left > 0) {
      let k = Math.round(min + r() * (max - min));
      if (left - k < min) k = left;
      if (k > max && left > min * 2) k = Math.round(left / 2);
      widths.push(k);
      left -= k;
    }
    let x = stagger ? Math.round((row % 2 ? stagger : 0) * min + r() * min * 0.4) : 0;
    for (const bw of widths) {
      const n = blocks.length,
        cut = [0, 1, 2, 3].map(() => (r() < 0.6 ? 1 + r() * chip : 0.5 + (r() < 0.2 ? chip * 1.6 * r() : 0)));
      blocks.push({ x, y, w: bw, h: ch, tone: r() - 0.5, deep: r() });
      e.rect(x, y, bw, ch, (i, dx, dy) => {
        const l = dx + 0.5,
          q = bw - l,
          t = dy + 0.5,
          b = ch - t;
        const corner = Math.min(l + t - cut[0], q + t - cut[1], l + b - cut[2], q + b - cut[3]) * 0.72;
        d[i] = Math.min(l, q, t, b, corner) - joint / 2 + (wob[i] + fine[i] * 0.6) * rough;
        id[i] = n;
      });
      x += bw;
    }
    y += ch;
  });
  return { d, id, blocks };
}
/** Irregular cells (rubble, cobbles): distance to the border between a stone and its neighbour. */
export function scatter(e: Easel, nx: number, ny: number, loose: number, rough: number, stretch = 1) {
  const { w, h, r } = e,
    cw = w / nx,
    ch = h / ny,
    pts = Array.from({ length: nx * ny }, (_, i) => {
      const j = (i / nx) | 0;
      return { x: ((i % nx) + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * loose) * cw, y: (j + 0.5 + (r() - 0.5) * loose) * ch, k: 0.8 + r() * 0.45, tone: r() - 0.5 };
    }),
    d = new Float32Array(w * h),
    id = new Int16Array(w * h),
    wx = e.noise(Math.round(w / 7)),
    wy = e.noise(Math.round(w / 7));
  e.each((i, x, y) => {
    let a = 1e9,
      b = 1e9,
      n = 0;
    const px = x + wx[i] * rough,
      py = y + wy[i] * rough;
    pts.forEach((p, k) => {
      let dx = Math.abs(px - p.x) % w,
        dy = Math.abs(py - p.y) % h;
      dx = Math.min(dx, w - dx) / stretch;
      dy = Math.min(dy, h - dy);
      const q = Math.sqrt(dx * dx + dy * dy) / p.k;
      if (q < a) {
        b = a;
        a = q;
        n = k;
      } else if (q < b) b = q;
    });
    d[i] = (b - a) * 0.5;
    id[i] = n;
  });
  return { d, id, pts };
}

/** Boards side by side with grain that bends round knots. `across` runs over the boards, `along` down them. */
export function boards(e: Easel, widths: number[], upright: boolean, knots: number, grainy: number) {
  const { r } = e,
    long = upright ? e.h : e.w,
    a = upright ? e.noise(52, 5) : e.noise(5, 52),
    b = upright ? e.noise(96, 9) : e.noise(9, 96);
  let at = 0;
  for (const wide of widths) {
    const tone = (r() - 0.5) * 0.2,
      butt = (r() * long) | 0,
      flip = (r() - 0.5) * 0.1,
      eyes = Array.from({ length: r() < knots ? 1 : 0 }, () => ({ s: wide * (0.3 + r() * 0.4), t: r() * long, k: 1.6 + r() * 1.4 }));
    for (let t = 0; t < long; t++)
      for (let s = 0; s < wide; s++) {
        const i = upright ? e.at(at + s, t) : e.at(t, at + s);
        let bend = 0,
          eye = 9;
        for (const k of eyes) {
          let dt = Math.abs(t - k.t);
          dt = Math.min(dt, long - dt);
          const q = Math.hypot((s - k.s) * 1.5, dt * 0.6) / k.k;
          eye = Math.min(eye, q);
          bend += (Math.sign(s - k.s) * 3) / (1 + q * q * 0.5);
        }
        const g = upright ? e.at(at + s + bend, t) : e.at(t, at + s + bend);
        const past = t > butt ? flip : -flip;
        e.tone[i] = 0.6 + tone + past + (a[g] * 0.8 + b[g] * 0.5) * grainy;
        e.z[i] = 0.7;
        if (eye < 1) e.tone[i] = 0.3 + eye * 0.06;
        else if (eye < 1.9) e.tone[i] -= 0.1;
        if (s === 0) (e.tone[i] = 0.2), (e.z[i] = -0.4);
        else if (s === 1) e.tone[i] += 0.07;
        else if (s === wide - 1) e.tone[i] -= 0.08;
        if (t === butt) (e.tone[i] = 0.22), (e.z[i] = -0.2);
      }
    // Two nails either side of a butt joint, weeping.
    for (const dt of [-4, 4])
      for (const s of [0.28, 0.72]) {
        const p = Math.round(wide * s),
          i = upright ? e.at(at + p, butt + dt) : e.at(butt + dt, at + p);
        e.tone[i] = 0.16;
        if (upright) e.drip(at + p + 0.5, butt + dt + 1, 4 + r() * 9, 1, -0.13);
        else e.drip(butt + dt + 0.5, at + p + 1, 3 + r() * 5, 1, -0.13);
      }
    at += wide;
  }
  return e;
}
/** Paint or plate broken away in patches: returns how far inside a patch each texel is. */
export function flaked(e: Easel, cover: number) {
  const a = e.noise(5),
    b = e.noise(16),
    c = e.noise(44),
    out = new Float32Array(a.length);
  for (let i = 0; i < out.length; i++) out[i] = a[i] * 0.9 + b[i] * 0.5 + c[i] * 0.22 - (0.5 - cover);
  return out;
}
export function plates(e: Easel, w: number, h: number, lap: number) {
  e.each((i, x, y) => {
    const s = ((x + (((y / h) | 0) % 2) * (w >> 1)) % w) + 0.5,
      t = (y % h) + 0.5;
    e.z[i] = t < lap ? 0.9 : s < 1 ? -0.7 : 0.4;
    if (t > h - 1.2) e.tone[i] -= 0.17;
    if (s < 1) e.tone[i] -= 0.16;
  });
}
export function rivets(e: Easel, w: number, h: number, every: number, bleed: number) {
  for (let y = 0; y < e.h; y += h)
    for (let x = every / 2; x < e.w; x += every) {
      for (const [dx, dy, t] of [
        [0, 0, 0.88],
        [1, 0, 0.7],
        [0, 1, 0.66],
        [1, 1, 0.4],
        [0, 2, 0.24],
        [1, 2, 0.24],
        [2, 1, 0.28],
      ])
        e.tone[e.at(x + dx, y + 2 + dy)] = t;
      if (e.r() < 0.75) e.drip(x + 1, y + 5, 6 + e.r() * 18, 2, -0.13, bleed);
    }
  void w;
}
