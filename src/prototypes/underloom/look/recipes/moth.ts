/** Mothwood: good cloth, eaten; what grows on it; what the grubs would not eat. */
import { Easel } from '../easel';
import { clamp } from '../noise';
import { ramps } from '../pigments';
import type { Sheets } from './strokes';

const tau = Math.PI * 2;

/** Damask ornament in a repeat of p texels: 1 on the figure, 0 on the ground. */
const figure = (x: number, y: number, p: number) => {
  const X = ((x + (Math.floor(y / p) % 2) * (p / 2)) % p) / p - 0.5,
    Y = (y % p) / p - 0.5,
    u = Math.abs(X),
    q = Math.hypot(u * 1.5, Y),
    a = Math.atan2(Y, u),
    petal = 0.3 + 0.11 * Math.cos(a * 6);
  if (q < 0.07) return 0;
  if (q < petal && Math.abs(q - petal + 0.07) > 0.025) return 1;
  // Leaves curling off to the sides.
  if (Math.abs(Math.hypot(u - 0.36, Y - 0.34) - 0.1) < 0.034 && Y < 0.42) return 1;
  if (Math.abs(Math.hypot(u - 0.4, Y + 0.32) - 0.08) < 0.03) return 1;
  return 0;
};
function cloth(holes: boolean) {
  const e = new Easel(144, 144, holes ? 709 : 701),
    { r } = e,
    fold = e.noise(5, 2),
    warp = e.noise(60, 8),
    fade = e.noise(3),
    eat = e.noise(7),
    nib = e.noise(30);
  if (holes) e.solid.fill(1);
  e.each((i, x, y) => {
    // Worn off in places, so that it is a pattern somebody wove and not a wallpaper.
    const f = fade[i] > -0.2 ? figure(x, y, 72) : 0;
    e.tone[i] = 0.5 + f * 0.11 + warp[i] * 0.1 + fold[i] * 0.3 + (y % 2 ? 0.02 : -0.02) + fade[i] * 0.12;
    e.pig[i] = f ? 0.4 : 0;
    const k = eat[i] + nib[i] * 0.34;
    if (k > (holes ? 0.31 : 0.42)) {
      if (holes) e.solid[i] = 0;
      else (e.tone[i] = 0.09 + nib[i] * 0.1), (e.pig[i] = 0), (e.z[i] = -1);
    } else if (k > (holes ? 0.24 : 0.37)) {
      // Its edge is bare warp: the weft went first.
      e.tone[i] = x % 2 ? 0.7 : 0.18;
      e.pig[i] = 0;
      if (holes && x % 2 === 0) e.solid[i] = 0;
    }
  });
  for (let n = 0; n < 24; n++) {
    const x = r() * 144,
      y = r() * 144,
      s = 0.8 + r() * 2.4;
    e.rect(x - s, y - s, s * 2 + 1, s * 2 + 1, (i, dx, dy) => {
      if (Math.hypot(dx - s, dy - s) > s) return;
      if (holes) e.solid[i] = 0;
      else e.tone[i] = 0.2;
    });
  }
  return e.grime(0.12, 3, 1.6).level(0.56, 0.12).done(ramps.night, ramps.slate);
}
const damask = () => cloth(false);
const eaten = () => cloth(true);
/** 2 m. Silk hanging in folds: soft bright backs, deep valleys, all the way down. */
function silk() {
  const e = new Easel(80, 80, 719),
    { r } = e,
    wander = e.noise(3, 2),
    weft = e.noise(6, 44),
    sheen = e.noise(4, 3);
  e.each((i, x) => {
    const p = (x / 80) * tau,
      s = Math.sin(p * 5 + wander[i] * 9) * 0.6 + Math.sin(p * 2 + 1 + wander[i] * 5) * 0.4;
    e.tone[i] = 0.52 + s * 0.24 + (s > 0.62 ? 0.12 : 0) + weft[i] * 0.06 + sheen[i] * 0.1;
  });
  for (let n = 0; n < 9; n++) e.walk(r() * 80, r() * 80, 1.57, 8 + r() * 18, 0.1, (i) => (e.tone[i] -= 0.14));
  return e.grime(0.08, 3, 2).level(0.52, 0.16).done(ramps.slate);
}
/** 1 m. Gills: U round, V out from the stem. Use with a glow and an orange tint. */
function gill() {
  const e = new Easel(48, 48, 727),
    { r } = e,
    tones = Array.from({ length: 16 }, () => (r() - 0.5) * 0.16),
    fine = e.noise(20);
  e.each((i, x, y) => {
    const k = (x / 3) | 0;
    e.tone[i] = 0.66 + tones[k] + [0.1, 0, -0.3][x % 3] + fine[i] * 0.08 - (y > 42 ? 0.14 : 0) - (k % 2 && y < 18 ? 0.24 : 0);
  });
  return e.done(ramps.gill);
}
/** 1 m. The top of a mushroom: skin, warts, a slug's opinion of it. */
function capskin() {
  const e = new Easel(48, 48, 733),
    { r } = e,
    big = e.noise(4),
    fine = e.noise(22);
  e.each((i) => (e.tone[i] = 0.5 + big[i] * 0.24 + fine[i] * 0.12));
  for (let n = 0; n < 16; n++) e.dab(r() * 48, r() * 48, 0.8 + r() * 1.9, 0.88, true, 2);
  for (let n = 0; n < 5; n++) e.dab(r() * 48, r() * 48, 1 + r() * 1.6, 0.2, true, -1.4);
  return e.relief(0.12, 0.1).grime(0.12, 3).level(0.54, 0.14).done(ramps.gill);
}
/** 1.5 m. Button horn: layers of it, polished once, cloudy now. */
function buttonhorn() {
  const e = new Easel(72, 72, 739),
    { r } = e,
    a = e.noise(4),
    b = e.noise(9),
    fine = e.noise(34);
  e.each((i, x, y) => {
    const s = Math.sin(((x + y) / 72) * tau * 2 + a[i] * 10 + b[i] * 4);
    e.tone[i] = 0.55 + s * 0.13 + (Math.abs(s) < 0.1 ? -0.14 : 0) + fine[i] * 0.08;
    e.pig[i] = clamp(a[i] * 2 + 0.2) * 0.7;
  });
  for (let n = 0; n < 12; n++) e.walk(r() * 72, r() * 72, r() * tau, 6 + r() * 16, 0.1, (i) => (e.tone[i] += 0.13));
  return e.grime(0.12, 3).level(0.54, 0.13).done(ramps.wood, ramps.bone);
}
/** 4 m. The floor: scraps lying on scraps, crumbs the grubs leave, and one pale thread through all of it. */
function scraps() {
  const e = new Easel(144, 144, 743, 0.3),
    { r } = e,
    big = e.noise(4),
    fine = e.noise(48);
  e.each((i) => (e.tone[i] = 0.28 + fine[i] * 0.12));
  for (let n = 0; n < 110; n++) {
    const x = r() * 144,
      y = r() * 144,
      w = 7 + r() * 15,
      h = 6 + r() * 12,
      a = r() * tau,
      tone = 0.38 + r() * 0.24,
      kind = r(),
      c = Math.cos(a),
      s = Math.sin(a),
      R = Math.ceil(Math.hypot(w, h) / 2) + 2;
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        const u = dx * c + dy * s,
          v = -dx * s + dy * c,
          i = e.at(x + dx, y + dy),
          edge = Math.max(Math.abs(u) / (w / 2), Math.abs(v) / (h / 2)) + fine[i] * 0.7;
        if (edge < 1) {
          e.tone[i] = tone + (kind < 0.3 ? (Math.round(u) % 4 === 0 ? -0.1 : 0.02) : kind < 0.5 ? figure(u + 60, v + 60, 24) * 0.12 : ((Math.round(u) + Math.round(v)) % 2) * 0.05) + (edge > 0.86 ? 0.1 : 0);
          e.z[i] = (n / 110) * 3;
          e.pig[i] = kind > 0.86 ? 0.8 : 0;
        } else if (edge < 1.16 && dy > 0) e.tone[i] -= 0.12;
      }
  }
  for (let n = 0; n < 70; n++) e.dab(r() * 144, r() * 144, 0.6 + r() * 0.8, 0.62, true, 0.5);
  e.walk(0, r() * 144, 0.2, 170, 0.5, (i) => (e.tone[i] = 0.78));
  e.each((i) => (e.tone[i] += big[i] * 0.16));
  return e.relief(0.05, 0.05).grime(0.12, 3).level(0.46, 0.125).done(ramps.night, ramps.gill);
}
/** 1 m. A grub's wall: bits of other things, each chosen, stuck on overlapping like slates. */
function grubcase() {
  const e = new Easel(64, 64, 751, 0.2),
    { r } = e,
    fine = e.noise(34);
  for (let row = 8; row >= 0; row--)
    for (let k = 0; k < 7; k++) {
      const x = k * 9.14 + (row % 2) * 4.5,
        y = row * 7.1,
        w = 4.4 + r() * 1.6,
        h = 7 + r() * 5,
        tone = 0.42 + r() * 0.3,
        kind = r(),
        pig = (r() * 3) | 0;
      e.rect(x - w, y - 1, w * 2, h, (i, dx, dy) => {
        const u = (dx - w) / w,
          round = kind < 0.4 ? Math.hypot(u, (dy - h * 0.55) / (h * 0.5)) : Math.max(Math.abs(u), dy / h);
        if (round > 0.98) return;
        e.tone[i] = tone + fine[i] * 0.2 - (round > 0.8 ? 0.18 : 0) + (dy < 1 ? 0.12 : 0);
        e.z[i] = 1 + dy * 0.16;
        e.pig[i] = pig + 0.9;
        if (kind < 0.16 && Math.hypot(Math.abs(u) - 0.24, (dy - h * 0.55) / h) < 0.1) e.tone[i] = 0.12;
      });
    }
  return e.relief(0.09, 0.08).grime(0.1, 3).done(ramps.night, [ramps.slate, ramps.bone, ramps.gill]);
}
/** Card, 0.9 by 0.7 m: one wing, joined at its left edge. An eye on it, so that things think twice. */
function wing() {
  const e = new Easel(52, 40, 757).clear(),
    { r } = e,
    dust = e.noise(20);
  e.each((i, x, y) => {
    const u = x / 52,
      v = y / 40,
      top = 0.34 - 0.3 * Math.sin(u * 2.6),
      low = 0.46 + 0.46 * Math.sin(Math.min(1, u * 1.25) * Math.PI) ** 0.7;
    if (v < top || v > low || u > 0.98) return;
    const near = Math.min(v - top, low - v),
      eye = Math.hypot((u - 0.6) * 1.3, v - 0.42);
    e.solid[i] = 1;
    e.tone[i] = 0.62 + dust[i] * 0.2 - u * 0.1 + (Math.sin(u * 22 + v * 7) > 0.7 ? -0.1 : 0) - (near < 0.05 ? 0.14 : 0);
    if (eye < 0.15) (e.tone[i] = eye < 0.06 ? 0.14 : eye < 0.1 ? 0.8 : 0.3), (e.pig[i] = eye < 0.1 && eye > 0.06 ? 1 : 0);
  });
  void r;
  return e.done(ramps.bone, ramps.gill);
}

/** 2 m. Clear glass: nothing but where the light catches it, in long strokes, and dust along the bottom. */
function clearglass() {
  const e = new Easel(80, 80, 787).clear(),
    { r } = e;
  for (let n = 0; n < 9; n++) {
    const x = r() * 80,
      y = r() * 80,
      l = 10 + r() * 34;
    for (let k = 0; k < (n % 3 ? 1 : 3); k++) e.line(x + k * 2, y, x + k * 2 + l * 0.12, y + l, 0.5, 0.8 - k * 0.12);
  }
  for (let n = 0; n < 60; n++) e.dab(r() * 80, r() * 80, 0.5, 0.6);
  return e.done(ramps.slate);
}

/* Plain cloth for big quiet things: one weave to a garment, seen from close by and gone a few steps away. A giant wove it, so a stripe is as wide as a hand. */
/** Down the left edge of a sheet: a seam pressed open, with its stitches either side. */
function seamed(e: Easel, every: number, long: number) {
  for (let y = 0; y < e.h; y++) {
    e.tone[e.at(0, y)] -= 0.2;
    e.tone[e.at(1, y)] += 0.05;
    for (const x of [-5, 5]) {
      const on = (y + (x < 0 ? every / 2 : 0)) % every < long;
      if (on) (e.tone[e.at(x, y)] += 0.2), (e.tone[e.at(x + 1, y)] -= 0.09);
      else e.tone[e.at(x, y)] -= 0.05;
    }
  }
}
/** 2.6 m. Herringbone: the rows lean one way and then the other. */
function herringbone() {
  const e = new Easel(112, 112, 1201),
    { r } = e,
    big = e.noise(4),
    fine = e.noise(50),
    wander = e.noise(8);
  e.each((i, x, y) => {
    const row = (x / 14) | 0,
      u = x % 14,
      s = (((row % 2 ? u : 14 - u) + y + Math.round(wander[i] * 1.6)) % 7 + 7) % 7;
    e.tone[i] = 0.6 + (s < 3 ? 0.1 : s < 4 ? 0.02 : -0.09) + (u === 0 ? -0.09 : 0) + fine[i] * 0.12 + big[i] * 0.1;
    e.pig[i] = s < 3 ? 0.25 : 0;
  });
  // Slubs, as in all good tweed.
  for (let n = 0; n < 40; n++) e.walk(r() * 112, r() * 112, 1.57 + (r() - 0.5) * 0.3, 2 + r() * 3, 0.2, (i) => (e.tone[i] += 0.13));
  return e.grime(0.06, 3).level(0.62, 0.1).done(ramps.cloth, ramps.wool);
}
/** 3 m. Flannel, and a line of tailor's chalk every so often. */
function chalkstripe() {
  const e = new Easel(120, 120, 1213),
    big = e.noise(4),
    lie = e.noise(30, 9),
    fine = e.noise(50),
    worn = e.noise(3, 14);
  e.each((i, x, y) => {
    const u = x % 24;
    e.tone[i] = 0.55 + ((x + y) % 4 < 2 ? 0.022 : -0.022) + big[i] * 0.12 + lie[i] * 0.09 + fine[i] * 0.09;
    if (u === 11 || u === 12) e.tone[i] += (u === 11 ? 0.2 : 0.11) * clamp(0.85 + worn[i] * 1.6);
  });
  return e.grime(0.06, 3, 2).level(0.6, 0.09).done(ramps.cloth);
}
/** 2 m. Corduroy: soft round ribs, rubbed bald here and there. */
function corduroy() {
  const e = new Easel(90, 90, 1217),
    big = e.noise(3, 4),
    fine = e.noise(40, 14),
    bald = e.noise(6, 4);
  e.each((i, x) => {
    const u = (x % 9) / 9;
    e.tone[i] = 0.6 + Math.sin(u * tau) * 0.11 * clamp(1.1 - Math.max(0, bald[i]) * 3) - (x % 9 === 7 ? 0.09 : 0) + fine[i] * 0.12 + big[i] * 0.12;
    e.pig[i] = bald[i] > 0.14 ? 0.3 : 0;
  });
  return e.grime(0.05, 3, 2).level(0.6, 0.1).done(ramps.cloth, ramps.wool);
}
/** 3.6 m. Felted wool, as a floor: it lies in every direction at once, and one breadth of it is sewn to the next. */
function heather() {
  const e = new Easel(144, 144, 1223),
    { r } = e,
    big = e.noise(4),
    mid = e.noise(13),
    fuzz = e.noise(60);
  e.each((i) => {
    e.tone[i] = 0.6 + big[i] * 0.16 + mid[i] * 0.12 + fuzz[i] * 0.16;
    e.pig[i] = mid[i] > 0.1 ? 0.35 : 0;
  });
  for (let n = 0; n < 900; n++) {
    const up = r() < 0.55 ? 0.075 : -0.075;
    e.walk(r() * 144, r() * 144, r() * tau, 2 + r() * 5, 1, (i) => (e.tone[i] += up));
  }
  e.level(0.6, 0.08);
  seamed(e, 12, 7);
  return e.done(ramps.cloth, ramps.wool);
}
/** 3.2 m. Satin quilted in one big diamond a repeat: puckered along its seams, and drawn right in where they cross. */
function quilting() {
  const e = new Easel(144, 144, 1229),
    sheen = e.noise(5, 9),
    pucker = e.noise(26),
    fine = e.noise(56);
  e.each((i, x, y) => {
    const near = (v: number) => {
        const f = ((v % 144) + 144) % 144;
        return Math.min(f, 144 - f) / 144;
      },
      [a, b] = [near(x + y), near(x - y)],
      d = Math.min(a, b),
      along = d === a ? x : y;
    e.tone[i] = 0.5 + 0.2 * Math.min(1, d * 3.4) ** 0.6 + sheen[i] * 0.12 + fine[i] * 0.04 + pucker[i] * 0.34 * clamp(1 - d * 7);
    if (d < 0.012) e.tone[i] = 0.24;
    else if (d < 0.026 && along % 8 < 5) e.tone[i] += 0.16;
    if (a + b < 0.09) e.tone[i] = 0.16;
  });
  return e.grime(0.05, 3, 2).level(0.6, 0.12).done(ramps.cloth);
}
/** 2 m. Plain knitting, close to: one V above the other, column by column. */
function stockinet() {
  const e = new Easel(100, 100, 1231),
    big = e.noise(4),
    fuzz = e.noise(48),
    pull = e.noise(9);
  e.each((i, x, y) => {
    const u = (x % 10) / 10,
      arm = Math.abs(u - 0.5) * 2,
      // Its arms go up and out from the middle of the column.
      v = ((y + arm * 5 + pull[i] * 1.4 + 1000) % 10) / 10;
    e.tone[i] = 0.52 + 0.13 * Math.sin(v * Math.PI) ** 0.6 - (arm < 0.12 ? 0.03 : 0) - 0.07 * clamp((arm - 0.7) * 3.3) + fuzz[i] * 0.16 + big[i] * 0.1;
    e.pig[i] = fuzz[i] > 0.12 ? 0.3 : 0;
  });
  return e.grime(0.04, 3, 2).level(0.62, 0.1).done(ramps.cloth, ramps.wool);
}

export const moth: Sheets = {
  damask: [3, damask],
  eaten: [3, eaten, true],
  silk: [2, silk],
  gill: [1, gill],
  capskin: [1, capskin],
  buttonhorn: [1.5, buttonhorn],
  scraps: [4, scraps],
  grubcase: [1, grubcase],
  wing: [0, wing, true],
  clearglass: [2, clearglass, true],
  herringbone: [2.6, herringbone],
  chalkstripe: [3, chalkstripe],
  corduroy: [2, corduroy],
  heather: [3.6, heather],
  quilting: [3.2, quilting],
  stockinet: [2, stockinet],
};
