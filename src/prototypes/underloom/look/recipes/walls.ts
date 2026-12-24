/** Stone, plaster, concrete and roofs. Sizes in the comments are the metres one tile is painted for. */
import { Easel } from '../easel';
import { clamp, step } from '../noise';
import { ramps } from '../pigments';

interface Laid {
  /** Distance in texels from each texel to the edge of its block; below zero is joint. */
  d: Float32Array;
  /** Which block. */
  id: Int16Array;
  blocks: { x: number; y: number; w: number; h: number; tone: number; deep: number }[];
}
/** Lay blocks in courses with chipped corners and hand-cut edges. Widths always add up, so the sheet tiles. */
function lay(e: Easel, courses: number[], min: number, max: number, joint: number, chip: number, rough: number, stagger = 0.5): Laid {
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
function scatter(e: Easel, nx: number, ny: number, loose: number, rough: number, stretch = 1) {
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

/** 3 m. Coursed blocks, worn at the corners, stained where water finds the joints. */
export function stone() {
  const e = new Easel(128, 128, 5),
    b = lay(e, [16, 14, 18, 16, 13, 17, 16, 18], 17, 42, 1.7, 2.6, 1.3),
    dust = e.noise(26),
    pit = e.noise(48),
    tool = e.noise(9, 40);
  e.each((i) => {
    const k = b.blocks[b.id[i]],
      d = b.d[i];
    if (d < 0) {
      e.tone[i] = 0.3 + dust[i] * 0.18;
      e.z[i] = -0.2;
      return;
    }
    const pits = pit[i] > 0.26 ? 0.5 : 0;
    e.z[i] = clamp((d + 0.3) / 2.4) * (0.7 + k.deep * 0.5) - pits + dust[i] * 0.22;
    e.tone[i] = 0.62 + k.tone * 0.17 + tool[i] * 0.07;
  });
  e.relief(0.15, 0.1).grime(0.19, 3);
  for (let n = 0; n < 9; n++) {
    const k = b.blocks[(e.r() * b.blocks.length) | 0];
    e.drip(k.x + e.r() * k.w, k.y + k.h - 2, 14 + e.r() * 34, 3 + e.r() * 5, -0.09, 0.35);
  }
  for (let n = 0; n < 4; n++) e.crack(e.r() * 128, e.r() * 128, 1.2 + e.r(), 9 + e.r() * 9, 0.2);
  return e.level(0.6, 0.12).done(ramps.stone, ramps.moss);
}
/** 3 m. Irregular masonry, heavy joints, the wall a hill was turned into. */
export function rubble() {
  const e = new Easel(128, 128, 23),
    s = scatter(e, 6, 8, 0.95, 5, 1.45),
    facet = e.noise(13, 17),
    split = e.noise(24, 30),
    dust = e.noise(46);
  e.each((i) => {
    const d = s.d[i],
      p = s.pts[s.id[i]];
    if (d < 0.55 + facet[i] * 1.6) {
      e.tone[i] = 0.22 + dust[i] * 0.2;
      e.z[i] = -0.5;
      return;
    }
    // Broken faces: a few flat planes per stone, and the undersides fall away.
    e.z[i] = clamp(d / 3) * 0.8 + Math.round(facet[i] * 5) * 0.4 + split[i] * 0.9 + dust[i] * 0.4;
    e.tone[i] = 0.6 + p.tone * 0.18 + facet[i] * 0.16;
    if (split[i] > 0.24) e.pig[i] = 0.35;
  });
  e.relief(0.17, 0.12).grime(0.2, 4);
  return e.level(0.53, 0.145).done(ramps.stone, ramps.moss);
}
/** 2 m. Small soft bricks, some of them gone. */
export function brick() {
  const e = new Easel(96, 96, 31),
    b = lay(e, Array(12).fill(8), 14, 19, 1.4, 1.2, 1.3),
    dust = e.noise(32);
  e.each((i) => {
    const k = b.blocks[b.id[i]],
      d = b.d[i],
      gone = k.deep > 0.95;
    if (d < 0) {
      e.tone[i] = 0.44 + dust[i] * 0.24;
      return;
    }
    e.z[i] = gone ? -0.9 + dust[i] : 0.55 + dust[i] * 0.4 + k.deep * 0.2;
    e.tone[i] = gone ? 0.34 : 0.58 + k.tone * 0.24;
  });
  return e.relief(0.13, 0.12).grime(0.16, 3).level(0.58, 0.115).done(ramps.stone, ramps.rust);
}
/** 3 m. Setts, crowned by feet, dirt between them. */
export function cobble() {
  const e = new Easel(128, 128, 37),
    b = lay(e, [15, 17, 16, 15, 17, 16, 15, 17], 13, 20, 2.4, 4.2, 2.4),
    dust = e.noise(34);
  e.each((i) => {
    const k = b.blocks[b.id[i]],
      d = b.d[i];
    if (d < 0) {
      e.tone[i] = 0.3 + dust[i] * 0.16;
      e.pig[i] = dust[i] > 0.12 ? 0.6 : 0;
      return;
    }
    e.z[i] = Math.sqrt(clamp(d / 5.5)) * 1.1 + dust[i] * 0.18;
    e.tone[i] = 0.58 + k.tone * 0.2;
  });
  return e.relief(0.15, 0.08).grime(0.15, 3).level(0.56, 0.125).done(ramps.stone, ramps.moss);
}
/** 4 m. Big worn flags with a polished middle where everyone walks. */
export function slab() {
  const e = new Easel(192, 192, 41),
    b = lay(e, [44, 52, 48, 48], 38, 72, 2.2, 3.4, 1.3),
    dust = e.noise(40),
    dish = e.noise(6);
  e.each((i) => {
    const k = b.blocks[b.id[i]],
      d = b.d[i];
    if (d < 0) {
      e.tone[i] = 0.3 + dust[i] * 0.16;
      e.pig[i] = dust[i] > 0.05 ? 0.5 : 0;
      return;
    }
    e.z[i] = clamp((d + 0.4) / 2.2) * 0.75 + dust[i] * 0.2;
    e.tone[i] = 0.6 + k.tone * 0.12 + step(4, 16, d) * 0.05 + dish[i] * 0.1;
  });
  e.relief(0.13, 0.09).grime(0.17, 3);
  for (let n = 0; n < 7; n++) e.crack(e.r() * 192, e.r() * 192, e.r() * 6.3, 16 + e.r() * 26, 0.2);
  return e.level(0.6, 0.095).done(ramps.stone, ramps.moss);
}
/** 6 m. Poured in lifts against boards: the print of every plank, tie holes, lime and rust weeping out. */
export function concrete() {
  const e = new Easel(256, 256, 47),
    r = e.r;
  let y = 0;
  const grain = e.noise(14, 256),
    fine = e.noise(60, 128),
    cloud = e.noise(5);
  while (y < 256) {
    const lift = (y / 128) | 0,
      h = Math.min(11 + Math.round(r() * 4), (lift + 1) * 128 - y),
      tone = (r() - 0.5) * 0.17,
      proud = r() * 0.4;
    const butt = (r() * 256) | 0;
    e.rect(0, y, 256, h, (i, dx, dy) => {
      e.tone[i] = 0.61 + tone * (dx < butt ? 1 : -0.5) + grain[i] * 0.07 + fine[i] * 0.05 + cloud[i] * 0.16;
      e.z[i] = proud + (dy === 0 ? -0.8 : 0) + (dx === butt ? -0.4 : 0);
    });
    y += h;
  }
  // Lift joints: a lip where one day's pour ended, and what has run from it since.
  for (const j of [0, 128])
    e.rect(0, j, 256, 4, (i, _x, dy) => {
      e.z[i] = dy < 2 ? 1.1 : -0.7;
      e.tone[i] += dy < 2 ? 0.05 : -0.16;
    });
  for (const x of [0, 128]) e.rect(x, 0, 2, 256, (i, dx) => ((e.z[i] = dx ? 0.3 : -0.8), (e.tone[i] -= dx ? 0 : 0.14)));
  for (const x of [22, 106, 150, 234])
    for (const j of [36, 100, 164, 228]) {
      e.rect(x - 2, j - 2, 5, 5, (i, dx, dy) => {
        const c = Math.hypot(dx - 2, dy - 2);
        if (c > 2.3) return;
        e.z[i] = c < 1.5 ? -1.6 : 0.1;
        if (c < 1.5) e.tone[i] = 0.14;
      });
      if (r() < 0.7) e.drip(x + 0.5, j + 3, 18 + r() * 40, 2 + r() * 2, -0.12, r() < 0.5 ? 0.8 : 0.2);
    }
  e.relief(0.1, 0.09);
  for (let n = 0; n < 34; n++) {
    const pale = r() < 0.38;
    e.drip(r() * 256, (r() < 0.5 ? 0 : 128) + 4, 14 + r() * (pale ? 40 : 96), 2 + r() * (pale ? 4 : 9), pale ? 0.1 : -0.08 - r() * 0.05, pale ? 0 : r() * 0.3);
  }
  for (let n = 0; n < 70; n++) {
    const i = e.at(r() * 256, r() * 256);
    e.tone[i] -= 0.2;
  }
  return e.grime(0.08, 4).level(0.61, 0.085).done(ramps.stone, ramps.rust, 24);
}
/** 6 m. A poured floor: trowel sweeps, hairlines, puddle marks, one expansion joint. */
export function screed() {
  const e = new Easel(256, 256, 53),
    r = e.r,
    sweep = e.noise(7, 10),
    ring = e.noise(6),
    fine = e.noise(90);
  e.each((i) => {
    // Old puddles leave a dark rim round a pale middle.
    const p = ring[i];
    e.tone[i] = 0.62 + sweep[i] * 0.12 + fine[i] * 0.07 + (p > 0.17 ? 0.04 : 0) - (p > 0.15 && p < 0.18 && sweep[i] > 0 ? 0.06 : 0);
    e.z[i] = fine[i] * 0.25;
  });
  for (let n = 0; n < 9; n++) e.crack(r() * 256, r() * 256, r() * 6.3, 26 + r() * 46, 0.22);
  for (const k of [0, 128]) {
    e.rect(0, k, 256, 2, (i, _x, dy) => (e.tone[i] = dy ? 0.72 : 0.26));
    e.rect(k, 0, 2, 256, (i, dx) => (e.tone[i] = dx ? 0.7 : 0.26));
  }
  for (let n = 0; n < 60; n++) e.rect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 1.6, (i) => (e.tone[i] -= 0.16));
  return e.relief(0.07).grime(0.17, 3).level(0.62, 0.075).done(ramps.stone, ramps.rust, 24);
}
/** 4 m. Limewash over old plaster: soft clouds, hairlines, a few places it let go of the wall. */
export function plaster() {
  const e = new Easel(192, 192, 59, 0.72),
    r = e.r,
    wash = e.noise(5, 4),
    brush = e.noise(26, 60),
    lose = e.noise(5),
    ragged = e.noise(30),
    under = e.noise(24, 40);
  e.each((i, _x, y) => {
    const gone = lose[i] + ragged[i] * 0.2;
    if (gone > 0.44) {
      e.tone[i] = 0.42 + under[i] * 0.2 - (y % 8 < 1 ? 0.12 : 0);
      e.z[i] = -0.9;
      return;
    }
    e.tone[i] = 0.72 + wash[i] * 0.16 + brush[i] * 0.07;
    e.z[i] = 0.15 + brush[i] * 0.2;
    // Damp stops at a tidemark.
    const damp = lose[i] * -1 + ragged[i] * 0.12 + brush[i] * 0.1;
    if (damp > 0.29) {
      e.tone[i] -= 0.05 + (damp < 0.315 ? 0.035 : 0);
      e.pig[i] = 0.4;
    }
  });
  e.relief(0.13, 0.12);
  for (let n = 0; n < 8; n++) e.crack(r() * 192, r() * 192, 1.57 + (r() - 0.5) * 1.6, 18 + r() * 34, 0.2);
  for (let n = 0; n < 16; n++) e.drip(r() * 192, r() * 192, 20 + r() * 50, 2 + r() * 6, -0.05, 0.15);
  return e.grime(0.15, 3).level(0.71, 0.075).done(ramps.chalk, ramps.wood);
}
/** 4 m. Plaster panels in a tarred frame, one brace per bay. */
export function timbered() {
  const e = new Easel(192, 192, 61, 0.7),
    r = e.r,
    wash = e.noise(6),
    brush = e.noise(30, 50),
    grain = e.noise(80, 12),
    long = e.noise(12, 80);
  e.each((i) => {
    e.tone[i] = 0.72 + wash[i] * 0.16 + brush[i] * 0.08;
    e.z[i] = brush[i] * 0.2;
  });
  for (let n = 0; n < 5; n++) e.crack(r() * 192, r() * 192, r() * 6.3, 14 + r() * 24, 0.18);
  const timber = (i: number, side: number, wide: number, up: boolean) => {
    const edge = Math.min(side, wide - 1 - side);
    e.z[i] = edge < 1 ? 1.1 : 1.8;
    e.tone[i] = 0.24 + (up ? grain[i] : long[i]) * 0.2 + (edge < 1 ? -0.06 : 0);
    e.pig[i] = 1;
  };
  for (const [x, w] of [
    [0, 12],
    [97, 9],
  ])
    e.rect(x, 0, w, 192, (i, dx) => timber(i, dx, w, true));
  for (const [y, h] of [
    [0, 12],
    [112, 10],
  ])
    e.rect(0, y, 192, h, (i, _dx, dy) => timber(i, dy, h, false));
  // Braces stop at the posts.
  for (const [x0, x1, dir] of [
    [12, 97, 1],
    [106, 192, -1],
  ] as const)
    for (let k = 0; k < 44; k++) for (let j = 0; j < 11; j++) timber(e.at(dir > 0 ? x0 + k : x1 - 1 - k, 112 - 44 + k + j - 6), j, 11, false);
  e.relief(0.1, 0.13).grime(0.13, 4);
  for (const x of [4, 100]) for (const y of [4, 116]) e.rect(x, y, 2, 2, (i) => (e.tone[i] = 0.6));
  return e.done(ramps.chalk, ramps.wood);
}
/** 3 m. Two clays, laid by someone careful and walked on by everyone else. */
export function tile() {
  const e = new Easel(128, 128, 67),
    b = lay(e, Array(8).fill(16), 16, 16, 1.5, 1.6, 1.1, 0),
    dust = e.noise(40),
    wear = e.noise(5);
  e.each((i) => {
    const k = b.blocks[b.id[i]],
      d = b.d[i],
      gone = k.deep > 0.955;
    if (d < 0 || gone) {
      e.tone[i] = 0.34 + dust[i] * 0.2;
      e.z[i] = -0.3;
      return;
    }
    const dark = (k.x / 16 + k.y / 16) % 2;
    e.z[i] = clamp((d + 0.5) / 1.6) * 0.7;
    e.tone[i] = (dark ? 0.5 : 0.66) + k.tone * 0.12 + wear[i] * 0.12;
  });
  return e.relief(0.1, 0.08).grime(0.15, 3).level(0.58, 0.115).done(ramps.stone);
}
/** 3 m. Split shingles, each with its own idea of straight. */
export function shingle() {
  const e = new Easel(128, 128, 71, 0.3),
    r = e.r,
    grain = e.noise(64, 14);
  // From the bottom row up, so upper rows lie over lower ones and shade them.
  for (let j = 8; j >= -1; j--) {
    let x = (j & 1) * 6;
    const end = x + 128;
    while (x < end) {
      let w = 9 + Math.round(r() * 5);
      if (end - x - w < 8) w = end - x;
      const slip = r() < 0.08 ? 5 : r() * 2,
        tone = (r() - 0.5) * 0.24,
        cut = r() * 2.5;
      e.rect(x, j * 16 + slip, w, 20, (i, dx, dy) => {
        const edge = Math.min(dx, w - 1 - dx);
        if (dy > 19 - cut * (edge < 2 ? 1 : 0)) return;
        if (edge === 0) {
          e.tone[i] = 0.24;
          e.z[i] = 0;
          return;
        }
        e.tone[i] = 0.58 + tone + grain[i] * 0.2 - step(12, 0, dy) * 0.24;
        e.z[i] = 0.4 + dy * 0.05 + (dy > 17 ? 0.6 : 0);
      });
      x += w;
    }
  }
  return e.relief(0.13, 0.12).grime(0.15, 4).level(0.52, 0.125).done(ramps.wood, ramps.moss);
}
/** 3 m. Ridged roof sheet, rust creeping down from the laps. */
export function corrugate() {
  const e = new Easel(128, 128, 73),
    r = e.r,
    lap = e.noise(24, 3),
    wear = e.noise(6, 4);
  e.each((i, x, y) => {
    const p = (x % 8) / 8;
    e.z[i] = Math.sin(p * Math.PI * 2) * 0.8;
    e.tone[i] = 0.58 + Math.sin(p * Math.PI * 2 + 1.1) * 0.13 + wear[i] * 0.12 + (((x / 32) | 0) % 2 ? 0.03 : -0.02);
    const from = (y + 64 - lap[i] * 14) % 64;
    if (from < 12) e.pig[i] = step(13, 2, from) * 0.9;
    if (y % 64 < 2) e.tone[i] -= y % 64 ? 0.05 : 0.2;
  });
  e.relief(0.09, 0.1);
  for (let x = 2; x < 128; x += 24) for (const y of [4, 68]) (e.tone[e.at(x, y)] = 0.86), e.drip(x, y + 1, 10 + r() * 34, 2, -0.12, 1);
  for (let n = 0; n < 12; n++) e.drip(r() * 128, r() * 128, 14 + r() * 40, 2 + r() * 3, -0.08, 0.7);
  return e.grime(0.15, 4, 2).level(0.55, 0.125).done(ramps.metal, ramps.rust);
}
