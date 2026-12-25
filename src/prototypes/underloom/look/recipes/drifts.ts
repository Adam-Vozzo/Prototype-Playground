/** The Drifts: lint, wool and brick with lint on it. Everything pale is a little lilac underneath; the only brown is the sheep's. */
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import { lay, type Sheets } from './strokes';

const tau = Math.PI * 2;

/** 4 m. Lint a winter deep: soft hollows, wind ripples, hairs lying on it. Very little contrast, all of it in big shapes. */
function lint() {
  const e = new Easel(144, 144, 401, 0.8),
    { r } = e,
    big = e.noise(3),
    mid = e.noise(9, 12),
    rip = e.noise(6),
    small = e.noise(40);
  e.each((i, x, y) => {
    const ripple = Math.sin(((y + rip[i] * 26 + Math.sin((x / 144) * tau) * 5) / 144) * tau * 11);
    e.z[i] = big[i] * 5 + mid[i] * 2.6 + ripple * 0.32 * clamp(0.5 + rip[i] * 2) + small[i] * 0.5;
    e.tone[i] = 0.8 + big[i] * 0.22 + mid[i] * 0.12 + small[i] * 0.05;
  });
  for (let n = 0; n < 90; n++) {
    const dark = r() < 0.5;
    e.walk(r() * 144, r() * 144, r() * tau, 4 + r() * 11, 0.7, (i) => (e.tone[i] += dark ? -0.09 : 0.08));
  }
  for (let n = 0; n < 9; n++) e.dab(r() * 144, r() * 144, 1 + r() * 1.6, 0.93, true, 1);
  return e.relief(0.085, 0.05).level(0.77, 0.07).done(ramps.lint);
}
/** 3 m. The same trodden hard: a path. Prints of small feet, going one way more than the other. */
function trodden() {
  const e = new Easel(112, 112, 409, 0.7),
    { r } = e,
    big = e.noise(5),
    small = e.noise(34);
  e.each((i) => {
    e.z[i] = big[i] * 2.4 + small[i] * 1.1;
    e.tone[i] = 0.68 + big[i] * 0.2 + small[i] * 0.12;
    e.pig[i] = clamp((big[i] - 0.06) * 3) * 0.7;
  });
  for (let n = 0; n < 34; n++) {
    const x = r() * 112,
      y = r() * 112,
      s = 2.4 + r() * 2;
    e.rect(x - s, y - s * 1.6, s * 2, s * 3.2, (i, dx, dy) => {
      const q = Math.hypot((dx - s) / s, (dy - s * 1.6) / (s * 1.6));
      if (q < 1) (e.z[i] -= (1 - q) * 3), (e.tone[i] -= 0.06);
    });
  }
  return e.relief(0.1, 0.07).grime(0.08, 3).level(0.66, 0.1).done(ramps.lint, ramps.wool);
}
/** 2 m. Chimney brick with lint lying on every course and packed into the joints. */
function rime() {
  const e = new Easel(96, 96, 419),
    { r } = e,
    L = lay(e, Array(8).fill(12), 20, 28, 2, 2.4, 1.6),
    grit = e.noise(44),
    where = e.noise(5),
    ragged = e.noise(20);
  e.each((i, x, y) => {
    const d = L.d[i],
      b = L.blocks[L.id[i]];
    if (d < 0) (e.tone[i] = 0.72 + grit[i] * 0.2), (e.pig[i] = 1), (e.z[i] = 0.4);
    else (e.tone[i] = 0.42 + b.tone * 0.2 + grit[i] * 0.16), (e.z[i] = Math.min(1.6, d) + grit[i] * 0.5);
    // It settles on the upper edge of each brick and hangs down a bit.
    const t = y % 12,
      deep = 1.2 + (where[i] + 0.22) * 9 + ragged[(((y / 12) | 0) * 12) * 96 + x] * 7;
    if (t < deep) (e.pig[i] = 1), (e.tone[i] = 0.86 - (t / Math.max(1, deep)) * 0.16 + grit[i] * 0.1), (e.z[i] = 2.6 - t * 0.12);
  });
  for (let n = 0; n < 10; n++) e.drip(r() * 96, r() * 96, 6 + r() * 16, 2 + r() * 2, 0.1, 0.6);
  return e.relief(0.1, 0.08).grime(0.1, 3).level(0.55, 0.17).done(ramps.wool, ramps.lint);
}
/** 1.5 m. Fleece: locks curling over one another. */
function wool() {
  const e = new Easel(72, 72, 421, 0.34),
    { r } = e,
    big = e.noise(4),
    fine = e.noise(30);
  e.each((i) => (e.tone[i] = 0.3 + fine[i] * 0.1));
  for (let n = 0; n < 210; n++) {
    const x = r() * 72,
      y = (n / 210) * 72 * 3,
      s = 3 + r() * 3.4,
      from = r() * tau,
      way = r() < 0.5 ? 1 : -1,
      tone = (r() - 0.5) * 0.14;
    e.curve((t) => [x + Math.cos(from + way * t * 5) * s * (1 - t * 0.75), y + Math.sin(from + way * t * 5) * s * (1 - t * 0.75)], s * 4, (t) => 1.5 - t * 0.7, (t) => 0.42 + t * 0.26 + tone, true);
  }
  e.each((i) => (e.tone[i] += big[i] * 0.16 + fine[i] * 0.06));
  return e.relief(0.08, 0.09).grime(0.08, 3).level(0.6, 0.13).done(ramps.cloth, ramps.lint);
}
/** 1.5 m. Wool lap: batting laid on batting. Runs along U, layers stack up V. The side of a bale, the edge of a roll. */
function lap() {
  const e = new Easel(72, 72, 431),
    { r } = e,
    pull = e.noise(5, 30),
    fluff = e.noise(34),
    wave = e.noise(4, 2);
  const rows = [9, 7, 10, 8, 11, 8, 9, 10];
  let y0 = 0;
  for (const h of rows) {
    const tone = (r() - 0.5) * 0.14;
    for (let x = 0; x < 72; x++)
      for (let k = 0; k < h; k++) {
        const y = y0 + k + Math.round(wave[(y0 % 72) * 72 + x] * 5),
          i = e.at(x, y),
          s = (k + 0.5) / h;
        e.z[i] = Math.sin(s * Math.PI) * 2.2 + fluff[i] * 1.4;
        e.tone[i] = 0.7 + tone - (k === h - 1 ? 0.26 : 0) + pull[i] * 0.16;
      }
    y0 += h;
  }
  for (let n = 0; n < 60; n++) e.walk(r() * 72, r() * 72, (r() - 0.5) * 0.7, 4 + r() * 9, 0.5, (i) => (e.tone[i] += 0.1));
  return e.relief(0.1, 0.08).grime(0.1, 3).level(0.62, 0.13).done(ramps.cloth, ramps.lint);
}
/** 1 m. Card clothing: bent wire set in leather, thousands of them. What the rollers wear. */
function wire() {
  const e = new Easel(48, 48, 433, 0.3),
    { r } = e,
    rust = e.noise(6),
    grain = e.noise(24);
  e.each((i) => ((e.tone[i] = 0.26 + grain[i] * 0.12), (e.pig[i] = 0)));
  for (let y = 0; y < 48; y += 4)
    for (let x = 0; x < 48; x += 4) {
      if (r() < 0.05) continue;
      const X = x + ((y / 4) % 2) * 2,
        k = rust[e.at(X, y)];
      e.rect(X, y, 1, 3, (i, _d, dy) => ((e.tone[i] = 0.86 - dy * 0.2 - k * 0.3), (e.z[i] = 1.4)));
      e.rect(X + 1, y, 1, 1, (i) => (e.tone[i] = 0.92));
      e.rect(X + 1, y + 2, 2, 2, (i) => (e.tone[i] -= 0.08));
    }
  // Lint caught in it.
  for (let n = 0; n < 7; n++) e.walk(r() * 48, r() * 48, (r() - 0.5) * 0.6, 8 + r() * 14, 0.4, (i) => ((e.tone[i] = 0.8), (e.pig[i] = 1)));
  return e.grime(0.14, 3).level(0.46, 0.21).done(ramps.metal, ramps.lint);
}
/** 3 m. Roof of wooden shingles with lint lying in the laps. */
function shingle() {
  const e = new Easel(112, 112, 439),
    { r } = e,
    grain = e.noise(34, 6),
    where = e.noise(4),
    rag = e.noise(22);
  for (let row = 0; row < 7; row++) {
    let x = (row % 2) * 7;
    const end = x + 112;
    while (x < end) {
      let w = 9 + Math.round(r() * 7);
      if (end - x - w < 9) w = end - x;
      const tone = (r() - 0.5) * 0.2,
        drop = Math.round(r() * 2.4);
      e.rect(x, row * 16, w, 16 + drop, (i, dx, dy) => {
        e.tone[i] = 0.5 + tone + grain[i] * 0.24 - (dx === 0 ? 0.24 : 0) - (dy >= 14 + drop ? 0.2 : 0) - (dy < 3 ? 0.14 : 0);
        e.z[i] = dy * 0.1;
        const lie = 3 + (where[i] + 0.1) * 26 + rag[i] * 9;
        e.pig[i] = dy < lie ? 1 : 0;
        if (dy < lie) (e.tone[i] = 0.84 + rag[i] * 0.1 - (dy > lie - 1.4 ? 0.14 : 0)), (e.z[i] = 2.4);
      });
      x += w;
    }
  }
  return e.relief(0.08, 0.07).grime(0.1, 3).level(0.56, 0.17).done(ramps.wood, ramps.lint);
}
/** Fitted. A window with somebody's stove behind it: lit panes, lint grown over the glass from its corners. Use with a little glow. */
function frostpane() {
  const e = new Easel(64, 80, 443, 0.75),
    { r } = e,
    fern = e.noise(26),
    big = e.noise(5);
  e.each((i, x, y) => {
    const px = (x - 4) % 19,
      py = (y - 4) % 24,
      bar = x < 4 || x >= 60 || y < 4 || y >= 76 || px >= 17 || py >= 22;
    if (bar) {
      e.tone[i] = 0.24 + fern[i] * 0.14;
      return;
    }
    const u = (px / 17) * 2 - 1,
      v = (py / 22) * 2 - 1,
      edge = Math.max(Math.abs(u), Math.abs(v)) + fern[i] * 0.5 + big[i] * 0.4 + v * 0.18;
    if (edge > 0.74) (e.tone[i] = 0.72 + fern[i] * 0.24), (e.pig[i] = 1);
    else e.tone[i] = 0.82 - (v + 1) * 0.12 + big[i] * 0.2;
  });
  for (let n = 0; n < 2; n++) e.rect(4 + ((r() * 3) | 0) * 19, 4 + ((r() * 3) | 0) * 24, 17, 22, (i) => !e.pig[i] && (e.tone[i] -= 0.34));
  return e.done(ramps.amber, ramps.lint);
}
/** Fitted, like `frostpane`, but nobody is home: grey day behind roof glass and mill windows. Lint lies along the bars, one pane is boarded, one cracked. */
function daypane() {
  const e = new Easel(64, 80, 457, 0.75),
    { r } = e,
    fern = e.noise(26),
    big = e.noise(5);
  e.each((i, x, y) => {
    const px = (x - 4) % 19,
      py = (y - 4) % 24,
      n = (((x - 4) / 19) | 0) + (((y - 4) / 24) | 0) * 3;
    if (x < 4 || x >= 60 || y < 4 || y >= 76 || px >= 17 || py >= 22) {
      e.tone[i] = 0.2 + fern[i] * 0.14;
      e.pig[i] = 0;
      return;
    }
    e.pig[i] = 1;
    const u = (px / 17) * 2 - 1,
      v = (py / 22) * 2 - 1,
      edge = Math.abs(u) * Math.abs(v) * 1.1 + Math.max(Math.abs(u), Math.abs(v)) * 0.45 + fern[i] * 0.6 + big[i] * 0.4;
    e.tone[i] = 0.72 - (v + 1) * 0.05 + big[i] * 0.16 + (n % 5 === 1 ? -0.14 : 0);
    if (edge > 0.7) e.tone[i] = 0.86 + fern[i] * 0.3;
    // Lint settled on the bar under it.
    if (py > 17.5 + fern[i] * 9 && n % 3) e.tone[i] = 0.5 + fern[i] * 0.2;
    if (n === 7) (e.pig[i] = 0), (e.tone[i] = 0.34 + fern[i] * 0.16 - (py % 7 < 1 ? 0.16 : 0));
  });
  const crack = (x: number, y: number, a: number, l: number) => e.walk(x, y, a, l, 0.35, (i) => e.pig[i] && (e.tone[i] = 0.34));
  for (const a of [0.4, 1.9, 3.3, 5.1]) crack(32, 13, a, 10 + r() * 4);
  return e.done(ramps.wood, ramps.lint);
}
/** Card, 0.8 by 1.4 m: a coat on a hook, seen from the front. Somebody's height. */
function coat() {
  const e = new Easel(40, 68, 449).clear(),
    { r } = e,
    cloth = e.noise(18),
    fold = e.noise(9, 3);
  const half = (y: number) => (y < 3 ? 2 : y < 9 ? 5 + (y - 3) * 1.6 : y < 14 ? 15 : 13.5 + (y - 14) * 0.08);
  e.each((i, x, y) => {
    const w = half(y) + fold[i] * 2,
      dx = x - 19.5;
    if (Math.abs(dx) > w || y > 63 + fold[i] * 6) return;
    e.solid[i] = 1;
    e.tone[i] = 0.5 + cloth[i] * 0.14 + fold[i] * 0.5 - (Math.abs(dx) > w - 1.2 ? 0.16 : 0);
    // Sleeves are a line down either side; lapels; a row of buttons; one pocket.
    if (y > 13 && y < 48 && Math.abs(Math.abs(dx) - 9.5) < 0.6) e.tone[i] = 0.2;
    if (y > 4 && y < 24 && Math.abs(Math.abs(dx) - (24 - y) * 0.26) < 0.7) e.tone[i] = 0.24;
    if (y >= 24 && Math.abs(dx) < 0.6) e.tone[i] = 0.24;
    if (y > 40 && y < 42 && dx > 2 && dx < 8) e.tone[i] = 0.22;
    if (y < 4 || (y < 12 && y - Math.abs(dx) * 0.55 < 3)) e.pig[i] = 1;
  });
  for (let k = 0; k < 4; k++) e.dab(22, 27 + k * 7, 1, 0.85, false);
  e.rect(19, 0, 2, 3, (i) => ((e.solid[i] = 1), (e.tone[i] = 0.3)));
  if (r() < 2) e.rect(8, 9, 24, 2, (i, _x, dy) => e.solid[i] && ((e.pig[i] = 1), (e.tone[i] = 0.85 - dy * 0.1)));
  return e.grime(0.08, 3).done(ramps.cloth, ramps.lint);
}
/** Card, 1.6 by 0.8 m. The edge of a bank or the underside of a drift: wisps. Solid at the top. */
function wisps() {
  const e = new Easel(80, 40, 457).clear(),
    { r } = e,
    puff = e.noise(10, 5),
    fine = e.noise(34);
  e.each((i, x, y) => {
    const end = Math.min(1, Math.min(x, 79 - x) / 12),
      d = 15 + puff[i] * 26 + fine[i] * 9;
    if (y < d * end) (e.solid[i] = 1), (e.tone[i] = 0.86 - (y / 40) * 0.2 + fine[i] * 0.12);
  });
  for (let n = 0; n < 34; n++) {
    const x = 6 + r() * 68,
      len = 14 + r() * 24,
      lean = (r() - 0.5) * 12,
      curl = (r() - 0.5) * 8;
    e.curve((t) => [x + lean * t + curl * Math.sin(t * 5) * t, 4 + len * t], len, () => 0.6, (t) => 0.82 - t * 0.12, false);
  }
  return e.done(ramps.lint);
}

export const drifts: Sheets = {
  lint: [4, lint],
  trodden: [3, trodden],
  rime: [2, rime],
  wool: [1.5, wool],
  lap: [1.5, lap],
  wire: [1, wire],
  snowroof: [3, shingle],
  frostpane: [0, frostpane],
  daypane: [0, daypane],
  coat: [0, coat, true],
  wisps: [0, wisps, true],
};
