/** The Harness: lime plaster, marble, felt, and wires with eyes in them. Pale, and drawn with a fine pencil. */
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import { boards, lay, type Sheets } from './strokes';

const tau = Math.PI * 2;

/** 4 m. Lime plaster, trowelled in arcs, patched, with a ruled line somebody set out and never painted to. */
function boneplaster() {
  const e = new Easel(144, 144, 601, 0.74),
    { r } = e,
    big = e.noise(3),
    mid = e.noise(12),
    fine = e.noise(52);
  e.each((i) => ((e.tone[i] = 0.74 + big[i] * 0.14 + mid[i] * 0.08 + fine[i] * 0.05), (e.z[i] = mid[i] * 1.4 + fine[i] * 0.4), (e.pig[i] = clamp((big[i] - 0.1) * 2) * 0.5)));
  for (let n = 0; n < 60; n++) {
    const x = r() * 144,
      y = r() * 144,
      q = 6 + r() * 12,
      a = r() * tau,
      up = r() < 0.5 ? 0.05 : -0.05;
    for (let t = 0; t < 1.6; t += 0.05) e.tone[e.at(x + Math.cos(a + t) * q, y + Math.sin(a + t) * q)] += up;
  }
  // Patches where the top coat is gone.
  const gone = e.noise(5),
    rag = e.noise(24);
  e.each((i) => {
    const k = gone[i] + rag[i] * 0.3;
    if (k > 0.46) (e.tone[i] = 0.62 + fine[i] * 0.2), (e.z[i] -= 1.4);
  });
  for (let n = 0; n < 6; n++) e.crack(r() * 144, r() * 144, 1.57 + (r() - 0.5) * 1.6, 20 + r() * 44, 0.2);
  for (let x = 0; x < 144; x++) if (r() < 0.8) e.tone[e.at(x, 71)] -= 0.13;
  return e.relief(0.08, 0.06).grime(0.09, 3, 2).level(0.7, 0.085).done(ramps.bone, ramps.sand);
}
/** 3 m. Grey felt laid as a floor so that nothing sounds: seams tacked, two worn lanes. */
function greyfelt() {
  const e = new Easel(112, 112, 607, 0.58),
    { r } = e,
    big = e.noise(4),
    lie = e.noise(26),
    fuzz = e.noise(48);
  e.each((i, x) => {
    const lane = Math.exp(-(((x - 36) / 13) ** 2)) + Math.exp(-(((x - 82) / 11) ** 2));
    e.tone[i] = 0.5 + big[i] * 0.14 + lie[i] * 0.13 + fuzz[i] * 0.1 + lane * 0.1;
    e.z[i] = fuzz[i] * 0.7;
  });
  for (let n = 0; n < 700; n++) {
    const up = r() < 0.5 ? 0.06 : -0.06;
    e.walk(r() * 112, r() * 112, r() * tau, 2 + r() * 3, 1, (i) => (e.tone[i] += up));
  }
  e.rect(0, 0, 1, 112, (i) => (e.tone[i] = 0.24));
  for (let y = 0; y < 112; y += 7) e.rect(1, y, 3, 1, (i) => ((e.tone[i] = 0.84), (e.z[i] = 1)));
  e.rect(0, 55, 112, 1, (i) => (e.tone[i] -= 0.18));
  return e.relief(0.08).grime(0.1, 3).level(0.56, 0.1).done(ramps.cloth);
}
/** 4 m. Pale marble in two sizes of slab, veined, worn hollow; gilt lost from the joints. */
function palemarble() {
  const e = new Easel(144, 144, 613),
    { r } = e,
    L = lay(e, [48, 24, 48, 24], 34, 60, 1.4, 1, 0.3),
    big = e.noise(4),
    v1 = e.noise(5),
    v2 = e.noise(12),
    fine = e.noise(50);
  e.each((i, x, y) => {
    const d = L.d[i],
      b = L.blocks[L.id[i]];
    if (d < 0) {
      (e.tone[i] = 0.36 + fine[i] * 0.2), (e.pig[i] = fine[i] > -0.06 ? 1 : 0), (e.z[i] = -0.6);
      return;
    }
    const vein = Math.abs(Math.sin((x * 0.05 + y * (b.tone > 0 ? 0.07 : -0.05) + v1[i] * 9 + b.deep * 6) * 1.3 + v2[i] * 2));
    e.tone[i] = 0.74 + b.tone * 0.16 + big[i] * 0.12 + fine[i] * 0.04 - (vein < 0.05 ? 0.2 : vein < 0.13 ? 0.08 : 0) + (d < 2 ? 0.08 : 0);
    e.z[i] = 0.4;
  });
  for (let n = 0; n < 4; n++) e.crack(r() * 144, r() * 144, r() * tau, 16 + r() * 26, 0.22);
  return e.relief(0.05).grime(0.1, 4).level(0.7, 0.1).done(ramps.marble, ramps.brass);
}
/** 3 m. A wall that is strings: wires close together over a pale board, each with an eye, the eyes in two rows. */
function strungwall() {
  const e = new Easel(120, 120, 617, 0.3),
    { r } = e,
    dust = e.noise(5),
    fine = e.noise(40);
  e.each((i) => (e.tone[i] = 0.36 + dust[i] * 0.16 + fine[i] * 0.05));
  for (let k = 0; k < 20; k++) {
    if (k === 13) continue;
    const x = k * 6 + 2,
      tone = 0.74 + (r() - 0.5) * 0.16,
      eye = k % 2 ? 54 : 64;
    for (let y = 0; y < 120; y++) {
      const near = Math.abs(y - eye),
        i = e.at(x, y);
      if (near < 5) {
        const w = near < 4 ? 1.6 : 0.8;
        for (const s of [-1, 1]) (e.tone[e.at(x + s * w, y)] = tone + 0.06), (e.pig[e.at(x + s * w, y)] = 1);
        if (near < 3) e.tone[i] = 0.16;
      } else (e.tone[i] = tone), (e.tone[e.at(x + 1, y)] -= 0.2), (e.z[i] = 1);
    }
  }
  e.each((i) => (e.tone[i] += dust[i] * 0.1));
  return e.grime(0.12, 3, 2).level(0.54, 0.17).done(ramps.bone, ramps.gilt);
}
/** 1.5 m by 1.5. The same wires with nothing behind them. */
function heald() {
  const e = new Easel(72, 72, 619).clear(),
    { r } = e;
  for (let k = 0; k < 9; k++) {
    if (k === 6) continue;
    const x = k * 8 + 3,
      tone = 0.7 + (r() - 0.5) * 0.16,
      eye = k % 2 ? 30 : 41;
    for (let y = 0; y < 72; y++) {
      const near = Math.abs(y - eye);
      for (const dx of near < 5 ? [-1, 1] : [0]) {
        const i = e.at(x + dx, y);
        (e.solid[i] = 1), (e.tone[i] = tone), (e.pig[i] = near < 6 ? 1 : 0);
      }
    }
  }
  return e.done(ramps.bone, ramps.gilt);
}
/** 2 m. Bell bronze, U round: cast rings, a band of lettering, green where rain has run. */
function bellmetal() {
  const e = new Easel(96, 96, 631),
    { r } = e,
    big = e.noise(4),
    small = e.noise(24),
    wet = e.noise(9, 2);
  e.each((i, _x, y) => {
    const ring = [6, 8, 34, 60, 62, 88].includes(y) ? 1 : 0;
    e.z[i] = small[i] * 0.8 + ring * 1.6;
    e.tone[i] = 0.52 + big[i] * 0.2 + small[i] * 0.1 + ring * 0.12;
    e.pig[i] = clamp((wet[i] + big[i] * 0.3 - 0.2) * 4) * 0.55;
  });
  for (let x = 2; x < 94; x += 5 + r() * 4) {
    if (r() < 0.12) continue;
    for (let k = 0; k < 3; k++) e.walk(x + r() * 3, 42 + r() * 6, r() < 0.6 ? 1.57 : r() * tau, 4 + r() * 5, 0.1, (i) => ((e.z[i] = 2.4), (e.tone[i] += 0.1), (e.pig[i] = 0)));
  }
  for (let n = 0; n < 12; n++) e.drip(r() * 96, 62 + r() * 20, 10 + r() * 24, 2 + r() * 3, 0.06, 0.6);
  return e.relief(0.12, 0.1).grime(0.13, 3).level(0.5, 0.12).done(ramps.brass, ramps.verdigris);
}
/** 2 m. Limed oak: grey-gold boards with white in the grain. Boards run up V. */
function limewood() {
  const e = new Easel(80, 80, 641),
    grain = e.noise(40, 4);
  boards(e, [20, 20, 20, 20], true, 0.2, 0.16);
  e.each((i) => {
    if (grain[i] > 0.12) (e.pig[i] = 0.75), (e.tone[i] = Math.min(0.9, e.tone[i] + 0.2));
  });
  return e.relief(0.07).grime(0.1, 3).level(0.72, 0.09).done(ramps.wood, ramps.chalk);
}
/** Long boards in the offices. One thin lime wash across the grain,
 * leaving the joints legible in the half light. */
function washedOak() {
  const e = new Easel(144, 144, 6431);
  boards(e, [17, 18, 20, 17, 18, 19, 17, 18], true, 0.13, 0.062);
  e.each((i) => (e.pig[i] = 0.5));
  return e.relief(0.028).grime(0.03, 4).level(0.76, 0.039).done(ramps.wood, ramps.chalk, 32);
}
/** Fitted. One tall light: three panes across, a pointed head, plain glass of slightly different whites. Use with a glow. */
function lancet() {
  const e = new Easel(48, 160, 643, 0.9),
    { r } = e,
    old = e.noise(10),
    tones = Array.from({ length: 200 }, () => (r() - 0.5) * 0.24);
  e.each((i, x, y) => {
    const u = Math.abs(x - 23.5),
      // The head: two arcs.
      open = y > 34 ? 21 : Math.sqrt(Math.max(0, 1 - ((34 - y) / 32) ** 1.7)) * 21;
    if (u > open) {
      e.tone[i] = 0.44 + old[i] * 0.14;
      e.pig[i] = 0;
      return;
    }
    const pane = ((x / 15.9) | 0) + ((y / 15) | 0) * 3,
      lead = x % 16 === 15 || y % 15 === 14 || u > open - 1.6;
    e.pig[i] = 1;
    e.tone[i] = lead ? 0.2 : 0.86 + tones[pane] + old[i] * 0.12 - (y / 160) * 0.1;
    if (pane % 17 === 5 && !lead) e.tone[i] = 0.4;
  });
  return e.done(ramps.bone, ramps.sand);
}
/** Fitted, 4 by 1.5: the word over the porch, cut in stone. */
function hush() {
  const e = new Easel(160, 60, 647),
    fine = e.noise(50),
    big = e.noise(5),
    glyph: Record<string, string[]> = { H: ['1001', '1001', '1111', '1001', '1001'], U: ['1001', '1001', '1001', '1001', '0110'], S: ['0111', '1000', '0110', '0001', '1110'] };
  e.each((i, x, y) => ((e.tone[i] = 0.66 + fine[i] * 0.12 + big[i] * 0.16), (e.z[i] = x < 3 || y < 3 || x > 156 || y > 56 ? 2 : 0)));
  [...'HUSH'].forEach((c, n) =>
    glyph[c].forEach((row, j) => [...row].forEach((b, k) => b === '1' && e.rect(16 + n * 34 + k * 6.6, 10 + j * 8, 7, 8, (i, dx, dy) => ((e.z[i] = -3), (e.tone[i] = 0.3 + (dy > 5 ? 0.1 : 0) + dx * 0.012))))),
  );
  return e.relief(0.1, 0.05).grime(0.12, 4, 2).done(ramps.marble);
}
/** 0.8 m. Pigeonholes with a pair of felt slippers in most of them. */
function cubby() {
  const e = new Easel(64, 48, 653, 0.2),
    fine = e.noise(30);
  e.each((i, x, y) => {
    const X = x % 32,
      Y = y % 24,
      cell = ((y / 24) | 0) * 2 + ((x / 32) | 0);
    if (X < 2 || Y < 2) (e.tone[i] = 0.62 + fine[i] * 0.2 - (Y === 1 || X === 1 ? 0.12 : 0)), (e.z[i] = 2);
    else {
      e.tone[i] = 0.12 + (Y / 24) * 0.12;
      if (cell === 2) return;
      for (const c of [10, 22]) {
        const q = Math.hypot((X - c) / 4.6, (Y - 18) / 6);
        if (q < 1) (e.pig[i] = 1), (e.tone[i] = q < 0.52 && Y < 18 ? 0.16 : 0.62 - (X - c) * 0.03 + fine[i] * 0.2);
      }
    }
  });
  return e.done(ramps.bone, ramps.cloth);
}

export const harness: Sheets = {
  boneplaster: [4, boneplaster],
  greyfelt: [3, greyfelt],
  palemarble: [4, palemarble],
  strungwall: [3, strungwall],
  heald: [1.5, heald, true],
  bellmetal: [2, bellmetal],
  limewood: [2, limewood],
  washedoak: [4.8, washedOak],
  lancet: [0, lancet],
  hush: [0, hush],
  cubby: [0.8, cubby],
};
