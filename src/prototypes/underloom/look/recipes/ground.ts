/** Out of doors, for every region: grass that grew over cloth, setts, brick come down and grown over, banks, the water's edge, and light on the ground. */
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import { lay, scatter, type Sheets } from './strokes';

const tau = Math.PI * 2;

/** 4 m. Short combed grass, all lying one way, and where it is thin the weave of the cloth it grew over. */
function turf() {
  const e = new Easel(128, 128, 1501),
    { r } = e,
    big = e.noise(3),
    mid = e.noise(9),
    fine = e.noise(40);
  e.each((i, x, y) => {
    const bare = big[i] * 0.9 + mid[i] * 0.7 + fine[i] * 0.2;
    e.tone[i] = 0.5 + mid[i] * 0.3 + fine[i] * 0.16;
    if (bare > 0.36) {
      e.pig[i] = clamp((bare - 0.3) * 7);
      e.tone[i] = 0.62 + ((x >> 1) % 2 === (y >> 1) % 2 ? 0.07 : -0.07) + mid[i] * 0.12;
      e.z[i] = -0.6;
    }
  });
  for (let n = 0; n < 900; n++) {
    const x = r() * 128,
      y = r() * 128,
      i = e.at(x, y);
    if (e.pig[i] > 0.6 && r() < 0.8) continue;
    const tone = 0.36 + r() * 0.36;
    e.walk(x, y, -1.2 + mid[i] * 1.6, 3 + r() * 5, 0.3, (k, t) => ((e.tone[k] = tone + t * 0.18), (e.z[k] = 0.5 + t)));
  }
  return e.relief(0.05).grime(0.1, 3).level(0.52, 0.12).done(ramps.moss, ramps.cloth);
}
/** 3 m. Setts, worn round, moss and lint in the joints. */
function setts() {
  const e = new Easel(128, 128, 1511),
    { d, id, blocks } = lay(e, Array(9).fill(14).concat(2).slice(0, 9).map((h, i) => (i < 2 ? h + 1 : h)), 11, 19, 1.8, 3.4, 0.7),
    fine = e.noise(48),
    damp = e.noise(4);
  e.each((i) => {
    const b = blocks[id[i]];
    if (d[i] < 0 || !b) {
      e.tone[i] = 0.3 + fine[i] * 0.3;
      e.pig[i] = damp[i] > -0.12 ? 0.8 : 0.2;
      return;
    }
    const dome = Math.min(1, d[i] / 4);
    e.z[i] = 0.6 + dome * 1.5;
    e.tone[i] = 0.5 + b.tone * 0.22 + dome * 0.1 + fine[i] * 0.16;
  });
  return e.relief(0.1).grime(0.1, 4).level(0.54, 0.135).done(ramps.stone, ramps.moss);
}
/** 4 m. The mill's brick after its roof went: soot below the pale lime, faces blown off, green coming down from the top of every course. */
function ruinbrick() {
  const e = new Easel(160, 160, 1523),
    { r } = e,
    { d, id, blocks } = lay(e, Array(32).fill(5), 9, 11, 1, 0.8, 0.35),
    big = e.noise(3),
    mid = e.noise(10),
    fine = e.noise(60);
  e.each((i, x, y) => {
    const b = blocks[id[i]],
      lime = big[i] * 0.8 + mid[i] * 0.5;
    if (d[i] < 0 || !b) {
      e.tone[i] = 0.6 + fine[i] * 0.2 - (lime < -0.1 ? 0.18 : 0);
      e.pig[i] = 0.7;
      return;
    }
    const blown = b.deep > 0.93;
    e.z[i] = blown ? -1 : 0.8;
    e.tone[i] = (blown ? 0.36 : 0.52) + b.tone * 0.26 + fine[i] * 0.18 - (y % 5 === 4 ? 0.08 : 0);
    if (lime > 0.24) (e.pig[i] = clamp((lime - 0.2) * 5) * 0.9), (e.tone[i] += 0.1);
    void x;
  });
  for (let n = 0; n < 7; n++) e.crack(r() * 160, r() * 160, 1.57 + (r() - 0.5), 14 + r() * 20, 0.2);
  for (let n = 0; n < 18; n++) e.drip(r() * 160, r() * 160, 12 + r() * 30, 2 + r() * 3, -0.1);
  return e.relief(0.07).grime(0.14, 3, 2).level(0.5, 0.13).done(ramps.rust, ramps.chalk);
}
/** 4 m. A bank cut open: earth in layers, and it is all lint and rag under the topmost hand; stones, thread ends hanging out. */
function bankearth() {
  const e = new Easel(128, 128, 1531),
    { r } = e,
    bend = e.noise(4),
    mid = e.noise(12),
    fine = e.noise(48);
  e.each((i, x, y) => {
    const k = (y + bend[i] * 22) / 128,
      band = Math.floor((((k % 1) + 1) % 1) * 7);
    e.tone[i] = [0.4, 0.54, 0.46, 0.62, 0.42, 0.5, 0.58][band] + mid[i] * 0.26 + fine[i] * 0.2;
    e.pig[i] = band === 3 || band === 6 ? 0.6 + mid[i] : 0;
    e.z[i] = mid[i] * 2 + fine[i];
    void x;
  });
  for (let n = 0; n < 26; n++) {
    const q = 1.4 + r() * 3.4;
    e.dab(r() * 128, r() * 128, q, 0.5 + r() * 0.24, true, 1.6);
  }
  for (let n = 0; n < 22; n++) {
    const tone = 0.62 + r() * 0.2;
    e.walk(r() * 128, r() * 128, 1.57, 8 + r() * 22, 0.5, (i) => ((e.tone[i] = tone), (e.pig[i] = 1), (e.z[i] = 2)));
  }
  return e.relief(0.09).grime(0.12, 4).level(0.48, 0.13).done(ramps.wool, ramps.cloth);
}
/** 4 m. The bed of the shallows and the wet strip above them: silt in ripples along U, shells of buttons, drowned thread. */
function shoresilt() {
  const e = new Easel(128, 128, 1543),
    { r } = e,
    bend = e.noise(5),
    slow = e.noise(3),
    fine = e.noise(40);
  e.each((i, x, y) => {
    const s = Math.sin((y / 128) * tau * 11 + bend[i] * 9);
    e.tone[i] = 0.52 + s * 0.09 + slow[i] * 0.24 + fine[i] * 0.12;
    e.z[i] = s * 0.8;
    e.pig[i] = clamp(slow[i] * 3 - 0.1) * 0.7;
    void x;
  });
  for (let n = 0; n < 14; n++) e.dab(r() * 128, r() * 128, 0.9 + r() * 1.4, 0.76, true, 1);
  for (let n = 0; n < 18; n++) e.walk(r() * 128, r() * 128, r() * 0.6, 8 + r() * 20, 0.5, (i) => (e.tone[i] -= 0.2));
  return e.relief(0.06).grime(0.1, 3).level(0.54, 0.09).done(ramps.wool, ramps.moss);
}
/** 4 m. The west slope: linen by the thousand folds, seen from the edge, with moss on the ledges. */
function folded() {
  const e = new Easel(128, 128, 1553),
    { r } = e,
    bend = e.noise(3, 5),
    mid = e.noise(14, 6),
    fine = e.noise(50);
  const rows: number[] = [];
  for (let y = 0; y < 128; ) {
    const h = 3 + Math.floor(r() * 5);
    for (let k = 0; k < h && y + k < 128; k++) rows.push(k / h);
    y += h;
  }
  const tones = rows.map(() => 0);
  for (let y = 0, t = 0; y < 128; y++) {
    if (rows[y] === 0) t = (r() - 0.5) * 0.22;
    tones[y] = t;
  }
  e.each((i, x, y) => {
    const yy = (((y + Math.round(bend[i] * 10)) % 128) + 128) % 128,
      f = rows[yy];
    // Each fold is a round lip with a dark line under it.
    e.tone[i] = 0.62 + tones[yy] + (f < 0.34 ? 0.12 : 0) - (f > 0.7 ? 0.24 : 0) + mid[i] * 0.16 + fine[i] * 0.1;
    e.z[i] = Math.sin(f * Math.PI) * 1.6;
    if (f < 0.4 && mid[i] > 0.12) (e.pig[i] = 0.8), (e.tone[i] -= 0.1);
    void x;
  });
  return e.relief(0.07).grime(0.11, 3).level(0.56, 0.13).done(ramps.cloth, ramps.moss);
}
/** Cutout, 2 by 0.5 m, u along the water's edge, v out over the land: a wet line, a scallop of froth. */
function lapping() {
  const e = new Easel(96, 24, 1559).clear();
  e.each((i, x, y) => {
    const a = (x / 96) * tau,
      line = 9 + Math.sin(a * 2) * 3 + Math.sin(a * 5 + 1) * 1.6 + Math.sin(a * 11 + 2) * 0.8,
      d = y - line;
    if (Math.abs(d) < 0.8 + (Math.sin(a * 7) > 0.3 ? 0.9 : 0)) (e.solid[i] = 1), (e.tone[i] = 0.88);
    else if (d > 5.6 && d < 6.6 && Math.sin(a * 3 + 2) > -0.1) (e.solid[i] = 1), (e.tone[i] = 0.76);
  });
  return e.done(ramps.chalk);
}
/** Fitted cutout: one coin of sun that came through a hole, its edge broken up like a dry brush. */
function suncoin() {
  const e = new Easel(48, 48, 1567).clear(),
    fine = e.noise(20),
    mid = e.noise(7);
  e.each((i, x, y) => {
    const q = Math.hypot(x - 23.5, y - 23.5) / 23 + fine[i] * 0.3 + mid[i] * 0.16;
    if (q < 0.86) (e.solid[i] = 1), (e.tone[i] = q < 0.6 ? 0.96 : 0.84);
  });
  return e.done(ramps.sand);
}
/** Fitted cutout, 1 by 1 m: grass in seed, and three stalks of button-flower. */
function meadowstalk() {
  const e = new Easel(64, 64, 1571).clear(),
    { r } = e;
  for (let n = 0; n < 34; n++) {
    const x = 6 + r() * 52,
      h = 14 + r() * 34,
      lean = (r() - 0.5) * 16,
      tone = 0.34 + r() * 0.34;
    e.curve((t) => [x + lean * t * t, 63 - h * t], h, (t) => 0.9 - t * 0.5, (t) => tone + t * 0.2, false);
    if (n % 3 === 0) for (let k = 0; k < 5; k++) e.dab(x + lean * 0.95 + (k % 2 ? 1 : -1), 63 - h + k * 1.6, 0.8, 0.74, false, 2);
  }
  for (const [x, h, t] of [[18, 50, 0], [34, 56, 1], [47, 44, 0]]) {
    e.curve((k) => [x + Math.sin(k * 2) * 3, 63 - h * k], h, () => 0.6, 0.4, false);
    const X = x + Math.sin(2) * 3,
      Y = 63 - h;
    for (let a = 0; a < 7; a++) e.dab(X + Math.cos((a / 7) * tau) * 3, Y + Math.sin((a / 7) * tau) * 3, 1.6, 0.86, false, 2);
    e.dab(X, Y, 1.5, t ? 0.3 : 0.4, false, 4);
    e.each((i, px, py) => Math.hypot(px - X, py - Y) < 5.4 && (e.pig[i] = 1));
  }
  return e.done(ramps.moss, ramps.chalk);
}
/** Fitted cutout, 2 by 1 m, hangs from its top edge: turf and torn cloth over a brink, with the threads coming out of it. */
function overhang() {
  const e = new Easel(96, 48, 1579).clear(),
    { r } = e,
    n1 = e.noise(9, 1),
    n2 = e.noise(30, 1);
  e.each((i, x, y) => {
    const l = 12 + n1[e.at(x, 0)] * 16 + n2[e.at(x, 0)] * 9;
    if (y < l) (e.solid[i] = 1), (e.tone[i] = 0.44 + (1 - y / l) * 0.2 + n2[i] * 0.2), (e.pig[i] = y > l * 0.55 ? 1 : 0);
  });
  for (let k = 0; k < 40; k++) {
    const x = r() * 96,
      l = 10 + r() * 34,
      cloth = r() < 0.5;
    e.walk(x, 3, 1.57, l, 0.3, (i, _t, _x, py) => {
      if (py >= 47) return;
      e.solid[i] = 1;
      e.tone[i] = 0.4 + r() * 0.24;
      e.pig[i] = cloth ? 1 : 0;
    });
  }
  return e.done(ramps.moss, ramps.cloth);
}
/** 4 m. Loose stone and broken brick with weeds through it: roads that nobody mends, the tops of banks, the bottom of a scree. */
function roughway() {
  const e = new Easel(128, 128, 1583),
    { r } = e,
    { d, id, pts } = scatter(e, 13, 13, 0.9, 1.4),
    mid = e.noise(7),
    fine = e.noise(48);
  e.each((i) => {
    const p = pts[id[i]];
    if (p.k < 0.98 || d[i] < 0.6) {
      e.tone[i] = 0.44 + mid[i] * 0.3 + fine[i] * 0.24;
      e.pig[i] = mid[i] > 0.05 ? 0.9 : 0;
      return;
    }
    e.z[i] = 1 + Math.min(1.4, d[i] * 0.5);
    e.tone[i] = 0.58 + p.tone * 0.24 + fine[i] * 0.12;
  });
  for (let n = 0; n < 120; n++) {
    const x = r() * 128,
      y = r() * 128;
    if (e.pig[e.at(x, y)] > 0.5) e.walk(x, y, -1.3 + r() * 0.8, 3 + r() * 4, 0.3, (i, t) => ((e.tone[i] = 0.5 + t * 0.2), (e.pig[i] = 1), (e.z[i] = 1.4)));
  }
  return e.relief(0.09).grime(0.12, 3).level(0.52, 0.13).done(ramps.stone, ramps.moss);
}

export const ground: Sheets = {
  turf: [4, turf],
  setts: [3, setts],
  ruinbrick: [4, ruinbrick],
  bankearth: [4, bankearth],
  shoresilt: [4, shoresilt],
  folded: [4, folded],
  roughway: [4, roughway],
  lapping: [2, lapping, true],
  suncoin: [0, suncoin, true],
  meadowstalk: [0, meadowstalk, true],
  overhang: [0, overhang, true],
};
