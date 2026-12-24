/** Cutouts: hard-edged holes, dark at the root, seen from both sides. */
import { Easel } from '../easel';
import { step } from '../noise';
import { ramps } from '../pigments';

const tau = Math.PI * 2;
type At = (t: number) => [number, number];
/** A curl: from radius r0 to r1 round (x,y), `turns` round, starting at angle `a`. */
const curl =
  (x: number, y: number, r0: number, r1: number, a: number, turns: number): At =>
  (t) => {
    const r = r0 * (r1 / r0) ** t,
      q = a + turns * tau * t;
    return [x + Math.cos(q) * r, y + Math.sin(q) * r];
  };
const bend =
  (a: [number, number], b: [number, number], c: [number, number], d: [number, number]): At =>
  (t) => {
    const u = 1 - t,
      k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [0, 1].map((i) => a[i] * k[0] + b[i] * k[1] + c[i] * k[2] + d[i] * k[3]) as [number, number];
  };

/** 1 m. Flat bars, riveted where they cross. */
export function grate() {
  const e = new Easel(32, 32, 3).clear();
  for (let i = 0; i < 32; i += 8) {
    e.rect(i, 0, 2, 32, (k, dx) => ((e.solid[k] = 1), (e.tone[k] = dx ? 0.42 : 0.58)));
    e.rect(0, i, 32, 2, (k, _x, dy) => ((e.solid[k] = 1), (e.tone[k] = dy ? 0.44 : 0.7)));
  }
  for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) e.tone[e.at(x, y)] = 0.86;
  return e.grime(0.14, 3).done(ramps.metal, ramps.rust);
}
/** 2 m, or fitted. Black ironwork: a bobbin on a spindle, scrolls either side, eyelets along the rail. */
export function lace() {
  const e = new Easel(96, 96, 163).clear(),
    both = (at: At, len: number, r: (t: number) => number, tone = 0.42) => {
      e.curve(at, len, r, tone);
      e.curve((t) => [96 - at(t)[0], at(t)[1]], len, r, tone);
    };
  for (const [y, r] of [
    [2, 1.6],
    [14, 1],
    [84, 1],
    [94, 1.8],
  ])
    e.line(0, y, 96, y, r, 0.44);
  for (let x = 4; x < 96; x += 8) {
    e.curve(curl(x, 8, 3, 3, 0, 1), 19, () => 0.7, 0.42);
    e.dab(x + 4, 89, 1.3, 0.5);
  }
  // Spindle, with the thread still on it.
  e.line(48, 14, 48, 84, 0.9, 0.44);
  e.curve((t) => [48, 40 + t * 18], 18, (t) => 2.4 + 3 * Math.sin(t * Math.PI) ** 0.6, (t) => ((t * 18) | 0) % 2 ? 0.52 : 0.3);
  for (const y of [38, 60]) e.line(43, y, 53, y, 1.3, 0.5);
  e.line(0, 14, 0, 84, 1.2, 0.44);
  for (const y of [32, 50, 68]) e.dab(0, y, 2.2, 0.52);
  // Big scroll and its smaller echo, leaves where they part.
  const taper = (a: number, b: number) => (t: number) => a + (b - a) * t;
  both(curl(24, 37, 17, 2.6, 1.9, -1.55), 88, taper(1.5, 0.8));
  both(curl(25, 66, 14, 2.4, -1.7, 1.45), 68, taper(1.4, 0.8));
  both(bend([47, 22], [38, 16], [30, 17], [22, 20]), 28, taper(0.8, 1.3));
  both(bend([47, 79], [38, 86], [28, 82], [22, 80]), 28, taper(0.8, 1.2));
  both(bend([10, 48], [4, 50], [3, 54], [2, 60]), 16, taper(1.4, 0.6));
  both(bend([39, 50], [34, 48], [30, 52], [33, 56]), 14, taper(1.6, 0.6));
  both(bend([9, 28], [5, 24], [4, 21], [6, 17]), 14, taper(1.5, 0.6));
  for (const [x, y] of [
    [24, 37],
    [25, 66],
  ])
    e.dab(x, y, 2, 0.55), e.dab(96 - x, y, 2, 0.55);
  return e.relief(0.16, 0.05).grime(0.1, 4).done(ramps.ink, ramps.rust);
}
/** Hanging threads. The top is the top edge; ends are frayed, knotted, or hold a bead. */
export function threads() {
  const e = new Easel(64, 128, 167).clear(),
    r = e.r;
  for (let x = 1; x < 64; x += 2 + ((r() * 3.4) | 0)) {
    const len = 44 + r() ** 0.7 * 78,
      tone = 0.5 + r() * 0.3,
      drift = (r() - 0.5) * 3;
    e.curve(
      (t) => [x + drift * t * t, t * len],
      len,
      () => 0.5,
      (t) => tone - 0.16 * step(0.12, 0, t) + ((t * len) % 7 < 1 ? -0.1 : 0),
    );
    const end = r();
    if (end < 0.22) e.dab(x + drift, len, 1.6, 0.74);
    else if (end < 0.4) for (const k of [-1, 0, 1]) e.line(x + drift, len, x + drift + k * 1.5, Math.min(127, len + 5), 0.5, tone - 0.08);
  }
  return e.done(ramps.cloth);
}
/** 0.5 m tall. Tassels under a corded edge, tiling sideways. */
export function fringe() {
  const e = new Easel(64, 32, 173).clear();
  e.line(0, 1.5, 64, 1.5, 1.5, 0.66).line(0, 5, 64, 5, 0.8, 0.44);
  for (let x = 4; x < 64; x += 8) {
    e.dab(x, 9, 2.3, 0.68);
    for (let k = -3; k <= 3; k++) {
      const len = 17 + e.r() * 5 - Math.abs(k);
      e.line(x + k * 0.7, 11, x + k, 11 + len, 0.5, 0.5 + (k % 2 ? 0.12 : -0.05) - Math.abs(k) * 0.02);
    }
    e.line(x - 2, 12, x + 2, 12, 0.6, 0.34);
  }
  return e.relief(0.08, 0.04).grime(0.1, 4).done(ramps.cloth);
}
/** 2 m. Knotted cord net, hanging a little out of square. */
export function net() {
  const e = new Easel(64, 64, 179).clear();
  const p = (i: number, j: number): [number, number] => [i * 8 + (j % 2) * 4 + Math.sin(j * 1.57 + i) * 0.8, j * 8 + Math.sin(i * 1.57) * 0.8];
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 8; i++) {
      const [x, y] = p(i, j);
      for (const s of [0, 1]) {
        const [a, b] = p(i + s - (j % 2 ? 0 : 1), j + 1);
        e.line(x, y, a, b, 0.5, 0.52);
      }
      e.dab(x, y, 1.3, 0.72);
    }
  return e.relief(0.1, 0.04).done(ramps.wood);
}
/** Fitted. A web that something has been through once. */
export function web() {
  const e = new Easel(96, 96, 181).clear(),
    r = e.r,
    cx = 44,
    cy = 42,
    n = 15;
  const spokes = Array.from({ length: n }, (_, i) => ({ a: (i / n) * tau + (r() - 0.5) * 0.22, l: 44 + r() * 26 }));
  for (const s of spokes) e.line(cx, cy, cx + Math.cos(s.a) * s.l, cy + Math.sin(s.a) * s.l, 0.5, 0.7, false);
  for (let k = 1; k < 14; k++)
    for (let i = 0; i < n; i++) {
      if (r() < 0.1 || (k > 7 && i > 3 && i < 6)) continue;
      const s = spokes[i],
        q = spokes[(i + 1) % n],
        d = 3 + k * 3.3 + i * 0.22,
        e1 = d + (i === n - 1 ? 0 : 0.22);
      const a: [number, number] = [cx + Math.cos(s.a) * d, cy + Math.sin(s.a) * d],
        b: [number, number] = [cx + Math.cos(q.a) * e1, cy + Math.sin(q.a) * e1],
        m: [number, number] = [(a[0] + b[0]) / 2 * 0.93 + cx * 0.07, (a[1] + b[1]) / 2 * 0.93 + cy * 0.07];
      e.curve(bend(a, m, m, b), Math.hypot(a[0] - b[0], a[1] - b[1]), () => 0.5, 0.62 + r() * 0.16, false);
    }
  for (let k = 0; k < 9; k++) e.dab(20 + r() * 56, 20 + r() * 50, 1.2 + r(), 0.8, false);
  return e.done(ramps.chalk);
}
/** Card, about 2 by 1.3 m. A tussock: dark at the root, pale where it has gone to seed. */
export function grass() {
  const e = new Easel(96, 64, 191).clear(),
    r = e.r;
  for (let n = 0; n < 96; n++) {
    const x = 48 + (r() + r() - 1) * 44,
      out = (x - 48) / 48,
      len = (22 + r() * 36) * (1 - Math.abs(out) * 0.45),
      lean = out * 13 + (r() - 0.5) * 12,
      tone = (r() - 0.5) * 0.14;
    e.curve(
      (t) => [x + lean * t * t, 63.5 - len * (t - 0.16 * t * t * Math.abs(lean) * 0.08)],
      len,
      (t) => 1.05 * (1 - t) + 0.4,
      (t) => 0.2 + t * 0.44 + tone,
      false,
    );
    if (r() < 0.13) for (let k = 0; k < 5; k++) e.dab(x + lean + (r() - 0.5) * 2, 63.5 - len + 2 + k * 1.5, 0.9, 0.84, false);
  }
  return e.done(ramps.moss);
}
/** Card, about 1.5 by 3 m. Reeds whose heads have wound themselves like bobbins. */
export function reed() {
  const e = new Easel(64, 128, 193).clear(),
    r = e.r;
  for (let n = 0; n < 34; n++) {
    const x = 32 + (r() + r() - 1) * 28,
      len = 46 + r() * 62,
      lean = (x - 32) * 0.5 + (r() - 0.5) * 12,
      tone = (r() - 0.5) * 0.12,
      snap = r() < 0.12 ? 0.6 : 2;
    e.curve(
      (t) => (t < snap ? [x + lean * t * t, 127.5 - len * t] : [x + lean * t * t + (t - snap) * len * 0.8, 127.5 - len * (snap - (t - snap) * 0.35)]),
      len,
      (t) => 1.3 - t * 0.8,
      (t) => 0.2 + t * 0.42 + tone,
      false,
    );
    if (r() < 0.4 && snap > 1) {
      const y = 127.5 - len;
      e.curve((t) => [x + lean, y + t * 11], 11, (t) => 1 + 1.4 * Math.sin(t * Math.PI), (t) => ((t * 11) | 0) % 2 ? 0.36 : 0.24, false);
      e.line(x + lean, y - 4, x + lean, y, 0.5, 0.7, false);
    }
  }
  return e.done(ramps.moss, ramps.rust);
}
/** Card. A clump hanging from its top edge: stems, then small coins of leaves, lightest at the tips. */
export function leaf() {
  const e = new Easel(96, 96, 197).clear(),
    r = e.r;
  for (let n = 0; n < 30; n++) {
    const x = 48 + (r() + r() - 1) * 42,
      len = (34 + r() * 60) * (1 - Math.abs(x - 48) / 90),
      sway = (r() - 0.5) * 12,
      at: At = (t) => [x + Math.sin(t * 3) * sway * t, t * len];
    e.curve(at, len, () => 0.55, 0.24, false);
    for (let k = 0.08; k < 1; k += 3.2 / len) {
      const [px, py] = at(k),
        side = r() < 0.5 ? -1 : 1,
        s = 1.3 + r() * 1.5,
        tone = 0.26 + k * 0.36 + (r() - 0.5) * 0.2;
      e.dab(px + side * (s + 0.4), py, s, tone, false, 1.4 + k);
    }
  }
  return e.relief(0.1, 0.05).done(ramps.moss, ramps.rust);
}
/** Fitted, laid on a floor. Something leaked here, or lived here. The edge breaks into texels. */
export function stain() {
  const e = new Easel(96, 96, 199, 0.4),
    a = e.noise(5),
    b = e.noise(14),
    c = e.noise(46);
  e.each((i, x, y) => {
    const d = Math.hypot((x - 47.5) / 47, (y - 47.5) / 47),
      k = 0.72 - d + a[i] * 0.75 + b[i] * 0.32 + c[i] * 0.3;
    e.solid[i] = k > 0.16 && d < 0.98 ? 1 : 0;
    e.tone[i] = 0.44 - step(0.16, 0.5, k) * 0.12 + c[i] * 0.16 + b[i] * 0.1;
  });
  return e.done(ramps.stone);
}
/** Fitted. Leaded diamonds, most of them still glazed. */
export function glasspane() {
  const e = new Easel(64, 96, 211, 0.6),
    smear = e.noise(9, 20),
    r = e.r,
    seen = new Map<string, { tone: number; gone: boolean; dye: number }>();
  e.each((i, x, y) => {
    const u = (x + y * 0.66) / 16,
      v = (x - y * 0.66 + 128) / 16,
      key = `${Math.floor(u)},${Math.floor(v)}`,
      p = seen.get(key) ?? { tone: (r() - 0.5) * 0.24, gone: r() < 0.1, dye: r() < 0.14 ? 1 : 0 };
    seen.set(key, p);
    const fu = u - Math.floor(u),
      fv = v - Math.floor(v),
      lead = fu < 0.1 || fv < 0.1,
      frame = x < 3 || x > 60 || y < 3 || y > 92 || y === 47 || y === 48;
    if (frame || lead) {
      e.tone[i] = frame && (x === 0 || y === 0 || y === 47) ? 0.36 : 0.14;
      e.pig[i] = 0;
    } else if (p.gone) e.solid[i] = 0;
    else {
      e.tone[i] = 0.62 + p.tone + smear[i] * 0.22 + (fu + fv > 1.55 ? 0.16 : 0);
      e.pig[i] = p.dye;
    }
  });
  return e.done(ramps.copper, ramps.brass);
}
