/** The Roll: a story woven the size of a hill, seen from the front, the back and the edge; gilt thread, stair carpet, velvet. */
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import { plates, rivets, type Sheets } from './strokes';

const tau = Math.PI * 2;
type Draw = (x: number, y: number) => number;

/** Small figures drawn as a weaver would: in blocks of two texels. Each returns a pigment (0 none) for a point in its own box, y down. */
const walker: Draw = (x, y) => {
    // Hat, head, coat, legs, a stick with a bundle.
    if (Math.abs(x) < 4 && y > -21 && y < -18) return 2;
    if (Math.hypot(x, y + 16) < 2.6) return 3;
    if (y > -13 && y < -4 && Math.abs(x) < 2.4 + (y + 13) * 0.34) return 1;
    if (y >= -4 && y < 1 && (Math.abs(x + 1.8) < 1 || Math.abs(x - 2.4) < 1)) return 2;
    if (Math.abs(x - 6 - (y + 10) * 0.2) < 0.9 && y > -20 && y < 1) return 3;
    return Math.hypot(x - 4, y + 20) < 2.4 ? 1 : 0;
  },
  tree: Draw = (x, y) => {
    if (Math.abs(x) < 1.2 && y > -12 && y < 1) return 2;
    for (const [cx, cy, q] of [[0, -20, 6], [-5, -14, 4.6], [5, -14, 4.6]]) if (Math.hypot(x - cx, y - cy) < q) return (Math.round(x) + Math.round(y)) % 5 === 0 ? 3 : 4;
    return 0;
  },
  bird: Draw = (x, y) => {
    if (Math.hypot(x * 0.7, y + 7) < 3.6) return 3;
    if (Math.hypot(x - 5, y + 11) < 2) return 3;
    if (x > 6 && x < 9 && Math.abs(y + 11) < 0.8) return 1;
    if (x < -3 && x > -9 && Math.abs(y + 8 + (x + 3) * 0.5) < 1.3) return 1;
    return Math.abs(x) < 0.6 && y > -4 && y < 1 ? 2 : 0;
  },
  house: Draw = (x, y) => {
    if (y > -11 && y < 1 && Math.abs(x) < 7) return Math.abs(x + 3) < 1.6 && y > -8 && y < -4 ? 3 : Math.abs(x - 3) < 1.6 && y > -6 ? 2 : 1;
    return y > -19 && y <= -11 && Math.abs(x) < (y + 19) * 1.1 ? 2 : 0;
  };
/** 6 m. Two rows of people going somewhere, over a border. Weft along U. Faded; one figure picked out to the bare warp. */
function tapestry(back = false) {
  const e = new Easel(192, 192, 1901),
    { r } = e,
    fade = e.noise(4),
    mid = e.noise(12),
    fine = e.noise(70, 40),
    order = [walker, tree, walker, bird, walker, house, tree, bird, walker, tree, bird, walker];
  e.each((i, X, Y) => {
    const x = X & ~1,
      y = Y & ~1,
      row = Math.floor(y / 96),
      yy = y % 96;
    let p = 0;
    if (yy > 78) {
      // The border: a running scroll between two gilt lines.
      const k = yy - 78;
      p = k < 3 || k > 14 ? 3 : Math.abs(k - 9 - Math.sin((x / 192) * tau * 8) * 3) < 1.4 ? 3 : Math.hypot((x % 24) - 12, k - 9) < 2.2 ? 1 : 2;
    } else {
      const n = Math.floor(x / 32) + row * 6,
        dx = (x % 32) - 16;
      p = order[n](row ? -dx : dx, (yy - 72) / 1.9);
      if (n === 8 && p) p = 9;
      // Tiny flowers between them.
      if (!p && Math.hypot((x % 32) - 3, (yy % 26) - 9) < 1.8) p = 3;
      if (!p && yy > 71) p = 4;
    }
    const thread = (Y % 2 ? -0.05 : 0.04) + ((X + (Y >> 1)) % 4 === 0 ? -0.05 : 0);
    e.tone[i] = [0.4, 0.6, 0.24, 0.66, 0.46][p] ?? 0.7;
    e.tone[i] += thread + mid[i] * 0.12 + fade[i] * 0.2 + fine[i] * 0.1;
    e.pig[i] = p === 3 || p === 1 ? (fade[i] > 0.22 ? 0.4 : 0.9) : p === 4 ? 1.7 : p === 9 ? 2.9 : 0;
    if (back) {
      // Nothing but colours running on to where they are wanted next.
      const run = mid[e.at(x * 0.25, Y)] > 0.02;
      if (run) e.pig[i] = Math.max(e.pig[i], 0.8);
    }
  });
  if (back)
    for (let n = 0; n < 170; n++) {
      const x = r() * 192,
        y = r() * 192,
        p = [0.9, 1.8, 0, 2.9][Math.floor(r() * 4)],
        tone = 0.4 + r() * 0.34;
      e.walk(x, y, r() < 0.6 ? 0 : 1.2 + r(), 5 + r() * 18, 0.35, (i) => ((e.tone[i] = tone), (e.pig[i] = p), (e.z[i] = 1.4)));
    }
  for (let n = 0; n < 5; n++) {
    const x = r() * 192,
      y = r() * 192,
      q = 3 + r() * 5;
    e.each((i, px, py) => {
      if (Math.hypot(px - x, (py - y) * 0.6) < q + fine[i] * 5) (e.pig[i] = 2.9), (e.tone[i] = 0.5 + (px % 3 ? 0.12 : -0.2));
    });
  }
  return e.relief(0.05).grime(0.1, 3).level(0.48, 0.14).done(ramps.rose, [ramps.gilt, ramps.moss, ramps.bone]);
}
/** 1 m. Gilt thread laid side by side, couched down every hand's breadth, some of the gold rubbed off. Runs up V. */
function giltthread() {
  const e = new Easel(64, 64, 1913),
    rub = e.noise(6),
    fine = e.noise(30);
  e.each((i, x, y) => {
    const k = x % 4,
      s = (y + (x >> 2) * 3) % 7;
    e.tone[i] = [0.5, 0.84, 0.66, 0.26][k] + (s < 1 ? -0.12 : 0) + fine[i] * 0.12;
    e.z[i] = k === 1 || k === 2 ? 1 : 0;
    if (y % 16 < 2) (e.tone[i] = 0.4 + (k === 1 ? 0.2 : 0)), (e.pig[i] = 0.9);
    if (rub[i] > 0.2) e.pig[i] = 0.6;
  });
  return e.relief(0.04).level(0.58, 0.18).done(ramps.gilt, ramps.rose);
}
/** 2 m wide, u across: a stair carpet, border and all, trodden to the string down the middle. */
function staircarpet() {
  const e = new Easel(80, 80, 1931),
    wear = e.noise(5, 8),
    fine = e.noise(48);
  e.each((i, x, y) => {
    const side = Math.min(x, 79 - x),
      foot = clamp(1 - Math.abs(x - 40) / 22) * 0.6 + wear[i];
    let p = 0,
      t = 0.44;
    if (side < 3) t = 0.3;
    else if (side < 5) (p = 0.9), (t = 0.66);
    else if (side < 12) (p = Math.hypot(side - 8, (y % 10) - 5) < 2.2 ? 0.9 : 0), (t = p ? 0.62 : 0.32);
    else if (side < 14) (p = 0.9), (t = 0.66);
    else if (Math.abs(((x - 40) % 14) + (x < 40 ? 14 : 0) - 7) + Math.abs((y % 20) - 10) < 4) (p = 0.9), (t = 0.56);
    if (foot > 0.56 && side > 13) (p = 1.8), (t = 0.6);
    e.pig[i] = p;
    e.tone[i] = t + ((x + y) % 2 ? 0.03 : -0.03) + fine[i] * 0.12;
  });
  return e.relief(0.04).grime(0.11, 3).level(0.46, 0.13).done(ramps.rose, [ramps.gilt, ramps.wool]);
}
/** 2 m. The edge of the wound cloth: hundreds of layers, no two quite the same, a gilt one now and then. Layers along U. */
function rolledge() {
  const e = new Easel(96, 96, 1933),
    { r } = e,
    bend = e.noise(4, 6),
    fine = e.noise(60, 30);
  const tone: number[] = [],
    pig: number[] = [];
  while (tone.length < 96) {
    const h = 1 + Math.floor(r() * 3),
      t = 0.36 + r() * 0.34,
      p = r() < 0.12 ? 0.9 : r() < 0.3 ? 1.8 : 0;
    for (let k = 0; k < h; k++) tone.push(t), pig.push(p);
    tone.push(0.16);
    pig.push(0);
  }
  e.each((i, x, y) => {
    const k = (((y + Math.round(bend[i] * 7)) % 96) + 96) % 96;
    e.tone[i] = tone[k] + fine[i] * 0.2;
    e.pig[i] = pig[k];
    e.z[i] = tone[k] > 0.2 ? 1 : -0.6;
    void x;
  });
  return e.relief(0.06).grime(0.12, 3).level(0.46, 0.15).done(ramps.rose, [ramps.gilt, ramps.wool]);
}
/** 3 m. Velvet, brushed two ways, worn along its folds. */
function velvet() {
  const e = new Easel(96, 96, 1949),
    { r } = e,
    nap = e.noise(4, 7),
    fold = e.noise(9, 2),
    fine = e.noise(46);
  e.each((i) => {
    e.tone[i] = 0.43 + clamp(nap[i] * 6 + fine[i] * 2 + 0.5) * 0.06 - 0.03 + fold[i] * 0.16 + fine[i] * 0.07;
    if (fold[i] + fine[i] * 0.4 > 0.3) (e.pig[i] = 0.4), (e.tone[i] += 0.06);
  });
  for (let n = 0; n < 14; n++) e.walk(r() * 96, r() * 96, 1.2 + r() * 0.8, 10 + r() * 18, 0.2, (i) => (e.tone[i] += 0.1));
  return e.grime(0.1, 3).level(0.54, 0.075).done(ramps.rose, ramps.wool);
}
/** 3 m. Finished cloth, plain, as it lies on the top of the Roll: twill in cream and rose, darned here and there. */
function finished() {
  const e = new Easel(108, 108, 1951),
    { r } = e,
    slow = e.noise(3),
    fine = e.noise(50);
  e.each((i, x, y) => {
    const band = y % 54 > 44;
    e.tone[i] = 0.6 + ((x + y) % 4 < 2 ? 0.05 : -0.05) + slow[i] * 0.2 + fine[i] * 0.1;
    e.pig[i] = band ? (y % 54 === 49 ? 1.9 : 0.8) : 0;
  });
  for (let n = 0; n < 4; n++) {
    const x = r() * 108,
      y = r() * 108;
    e.rect(x, y, 12, 10, (i, dx, dy) => ((e.pig[i] = 1.8), (e.tone[i] = 0.62 + ((dx >> 1) % 2 === (dy >> 1) % 2 ? 0.1 : -0.12))));
  }
  return e.grime(0.1, 3).level(0.56, 0.12).done(ramps.bone, [ramps.rose, ramps.gilt]);
}

/** Brushed wool, worn down to the diagonal of the twill. Keep the long runs quiet. */
function worsted() {
  const e = new Easel(192, 192, 1969),
    warp = e.noise(96, 5),
    nap = e.noise(17, 23),
    worn = e.noise(6, 4);
  e.each((i, x, y) => {
    const over = (x + y + Math.floor(x / 2)) % 4 < 2;
    e.tone[i] = (over ? 0.04 : -0.04) + warp[i] * 0.14 + nap[i] * 0.12 + worn[i] * 0.12 + e.r() * 0.07;
  });
  for (let j = 0; j < 85; j++) e.walk(e.r() * 192, e.r() * 192, 1.5, 2 + e.r() * 9, 0.15, (i) => (e.tone[i] += 0.09));
  return e.level(0.64, 0.059).done(ramps.bone);
}

/** Damask, a little sprig, and the broken chevrons of an older twill.
 * The nap has worn through in patches. Only where it remains does the old dye show. */
function oldCloth(kind: number) {
  const e = new Easel(288, 288, 1930 + kind),
    warp = e.noise(144, 5), nap = e.noise(18, 21), fade = e.noise(5, 4);
  e.each((i, x, y) => {
    const u = (x + (Math.floor(y / 72) % 2) * 36) % 72 - 36, v = y % 72 - 36,
      d = Math.abs(u) + Math.abs(v) * 0.83,
      twig = Math.abs(u - Math.sin(v / 9) * 3),
      leaf = Math.hypot((Math.abs(u) - 9) * 1.2, v % 20 + Math.abs(u) * 0.81 - (v > 0 ? 18 : 0)),
      motif = kind === 0 ? Math.abs(d - 25) < 1.9 || Math.abs(d - 20) < 1 || d < 6 :
        kind === 1 ? (twig < 1.5 || leaf < 5) && Math.abs(v) < 24 :
          (y + Math.abs(x % 48 - 24)) % 24 < 5,
      kept = clamp(0.58 + fade[i] * 1.5 + nap[i] * 0.66),
      over = (x + (y >> 1)) % 4 < 2;
    e.tone[i] = 0.66 + (over ? 0.054 : -0.057) + (y % 2 ? 0.035 : -0.034) + warp[i] * 0.14 + nap[i] * 0.1 + fade[i] * 0.09 + e.r() * 0.06;
    if (motif) {
      e.tone[i] -= kept * 0.14;
      e.pig[i] = kept * 0.34;
    }
  });
  return e.done(ramps.bone, [kind === 0 ? ramps.gilt : ramps.rose]);
}

// Rolled steel, scuffed down its length by the loads coming off the press.
function pressPlate() {
  const e = new Easel(192, 192, 1981),
    drag = e.noise(61, 3),
    scale = e.noise(13);
  e.each((i) => (e.tone[i] = 0.48 + drag[i] * 0.1 + scale[i] * 0.14 + e.r() * 0.07));
  plates(e, 96, 48, 2);
  rivets(e, 96, 48, 24, 0.12);
  return e.relief(0.05).level(0.5, 0.057).done(ramps.metal);
}

export const roll: Sheets = {
  pressPlate: [6, pressPlate],
  worsted: [6, worsted],
  rollDamask: [9, () => oldCloth(0)],
  rollSprig: [9, () => oldCloth(1)],
  rollTwill: [9, () => oldCloth(2)],
  tapestry: [6, () => tapestry()],
  clothback: [6, () => tapestry(true)],
  giltthread: [1, giltthread],
  staircarpet: [2, staircarpet],
  rolledge: [2, rolledge],
  velvet: [3, velvet],
  finished: [3, finished],
};
