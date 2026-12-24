/** Wood, metal, cloth, ground and bone. Sizes in the comments are the metres one tile is painted for. */
import { Easel } from '../easel';
import { clamp, step } from '../noise';
import { ramps } from '../pigments';

/** Boards side by side with grain that bends round knots. `across` runs over the boards, `along` down them. */
function boards(e: Easel, widths: number[], upright: boolean, knots: number, grainy: number) {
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
/** 3 m. Scrubbed boards, grain running up the sheet. */
export function plank() {
  const e = new Easel(128, 128, 79);
  return boards(e, [15, 13, 17, 14, 12, 16, 13, 15, 13], true, 0.55, 0.26).relief(0.08).grime(0.12, 3, 2).level(0.57, 0.115).done(ramps.wood);
}
/** 3 m. Clinker boards under tar: each lap throws a shadow, runs have set along the lower edges. */
export function tar() {
  const e = new Easel(128, 128, 83),
    r = e.r;
  boards(e, Array(8).fill(16), false, 0.2, 0.16);
  e.each((i, _x, y) => {
    const s = y % 16;
    e.z[i] = 0.3 + s * 0.06;
    e.tone[i] += s < 3 ? -0.2 + s * 0.05 : s > 13 ? 0.13 : 0;
  });
  for (let n = 0; n < 26; n++) e.drip(r() * 128, ((r() * 8) | 0) * 16 + 12, 6 + r() * 12, 2 + r() * 2, r() < 0.4 ? 0.16 : -0.12);
  e.pig.fill(0.5);
  return e.relief(0.1).grime(0.17, 4).level(0.4, 0.12).done(ramps.wood, ramps.ink);
}
/** Paint or plate broken away in patches: returns how far inside a patch each texel is. */
function flaked(e: Easel, cover: number) {
  const a = e.noise(5),
    b = e.noise(16),
    c = e.noise(44),
    out = new Float32Array(a.length);
  for (let i = 0; i < out.length; i++) out[i] = a[i] * 0.9 + b[i] * 0.5 + c[i] * 0.22 - (0.5 - cover);
  return out;
}
function plates(e: Easel, w: number, h: number, lap: number) {
  e.each((i, x, y) => {
    const s = ((x + (((y / h) | 0) % 2) * (w >> 1)) % w) + 0.5,
      t = (y % h) + 0.5;
    e.z[i] = t < lap ? 0.9 : s < 1 ? -0.7 : 0.4;
    if (t > h - 1.2) e.tone[i] -= 0.17;
    if (s < 1) e.tone[i] -= 0.16;
  });
}
function rivets(e: Easel, w: number, h: number, every: number, bleed: number) {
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
/** 3 m. Riveted plate that has been painted, and has been losing it. */
export function rust() {
  const e = new Easel(128, 128, 89),
    f = flaked(e, 0.4),
    bloom = e.noise(30);
  plates(e, 64, 32, 5);
  e.each((i) => {
    if (f[i] > 0) {
      e.pig[i] = clamp(0.5 + f[i] * 2.4);
      e.tone[i] += -0.1 + bloom[i] * 0.24;
      e.z[i] -= 0.35;
    } else if (f[i] > -0.03) e.tone[i] += 0.09;
  });
  e.relief(0.12, 0.1);
  rivets(e, 64, 32, 16, 1);
  return e.grime(0.15, 4, 1.5).level(0.55, 0.12).done(ramps.metal, ramps.rust);
}
/** 3 m. Cast plate gone black, rubbed bright where shoulders pass. */
export function iron() {
  const e = new Easel(128, 128, 97, 0.44),
    hammer = e.noise(20),
    rub = e.noise(6),
    scour = e.noise(40, 12);
  plates(e, 64, 64, 6);
  e.each((i, x, y) => {
    e.z[i] += hammer[i] * 0.5;
    e.tone[i] += step(0.08, 0.4, rub[i] + scour[i] * 0.5) * 0.14;
    // A raised rib down the middle of each plate.
    const s = (x + (((y / 64) | 0) % 2) * 32) % 64;
    if (s > 28 && s < 36) (e.z[i] = 1.1), (e.tone[i] += 0.03);
  });
  e.relief(0.13, 0.12);
  rivets(e, 64, 64, 16, 0.5);
  return e.grime(0.16, 4, 1.6).level(0.42, 0.1).done(ramps.metal, ramps.rust);
}
/** 2 m. Beaten copper. The green lives in the creases; the high places are still brown from being touched. */
export function verdigris() {
  const e = new Easel(96, 96, 101),
    dent = e.noise(9),
    small = e.noise(20),
    run = e.noise(22, 5),
    crust = e.noise(40);
  e.each((i, x, y) => {
    let z = dent[i] * 1.5 + small[i] * 0.7;
    const seam = x % 48;
    if (seam < 4) z = seam === 1 || seam === 2 ? 1.5 : 0.7;
    if (y % 96 < 2) z -= 0.8;
    e.z[i] = z;
    e.tone[i] = 0.58 + run[i] * 0.16 - z * 0.06 + (crust[i] > 0.26 ? 0.14 : 0);
    e.pig[i] = clamp((z - 0.24) * 1.5) * (seam < 4 ? 0.6 : 1);
    if (e.pig[i] > 0.3) e.tone[i] -= 0.12;
  });
  e.relief(0.1, 0.12);
  for (let n = 0; n < 10; n++) e.drip(e.r() * 96, e.r() * 96, 12 + e.r() * 26, 2 + e.r() * 3, 0.1);
  return e.grime(0.1, 4, 1.5).level(0.58, 0.105).done(ramps.copper, ramps.brass);
}
/** 1.5 m. Sheet brass, tarnished in blooms, fingered clean at the edges of them. */
export function brass() {
  const e = new Easel(64, 64, 103),
    dent = e.noise(7),
    bloom = e.noise(5),
    ragged = e.noise(22);
  e.each((i) => {
    const t = bloom[i] + ragged[i] * 0.6;
    e.z[i] = dent[i] * 1.6;
    e.tone[i] = 0.66 - step(0, 0.36, t) * 0.17;
    if (t > 0.3) e.pig[i] = 0.4;
  });
  for (let n = 0; n < 16; n++) e.walk(e.r() * 64, e.r() * 64, e.r() * 6.3, 3 + e.r() * 9, 0.05, (i) => (e.tone[i] += 0.08));
  return e.relief(0.12, 0.1).grime(0.17, 3).level(0.62, 0.105).done(ramps.brass, ramps.copper);
}

/** 1.5 m. Warp and weft you can count, slubs, and one honest darn. */
export function cloth() {
  const e = new Easel(64, 64, 107),
    slub = e.noise(6, 32),
    fall = e.noise(4),
    fade = e.noise(20);
  e.each((i, x, y) => {
    const over = ((x >> 1) + (y >> 1)) % 2;
    e.z[i] = over ? 0.6 : 0;
    e.tone[i] = 0.62 + (over ? 0.05 : -0.07) + (x % 2 && !over ? -0.04 : 0) + slub[i] * 0.12 + fall[i] * 0.12 + fade[i] * 0.08;
  });
  e.rect(38, 22, 11, 13, (i, dx, dy) => {
    if ((dx < 1 || dx > 9) && (dy < 1 || dy > 11)) return;
    e.tone[i] = 0.44 + (dx % 2 ? 0.16 : 0) + (dy % 4 === 0 ? -0.08 : 0);
  });
  return e.level(0.61, 0.09).done(ramps.cloth);
}
/** 2 m. Pressed felt: no weave, just lint, moth and a running seam. */
export function felt() {
  const e = new Easel(96, 96, 109),
    a = e.noise(12),
    b = e.noise(38);
  e.each((i) => (e.tone[i] = 0.6 + a[i] * 0.14 + b[i] * 0.12));
  for (let n = 0; n < 900; n++) {
    const lit = e.r() < 0.5 ? 0.05 : -0.05;
    e.walk(e.r() * 96, e.r() * 96, e.r() * 6.3, 2 + e.r() * 2, 1, (i) => (e.tone[i] += lit));
  }
  for (let y = 0; y < 96; y += 6) e.rect(47, y, 2, 3, (i, dx) => (e.tone[i] = dx ? 0.42 : 0.82));
  e.rect(50, 0, 1, 96, (i) => (e.tone[i] -= 0.13));
  for (let n = 0; n < 7; n++) e.dab(e.r() * 96, e.r() * 96, 1 + e.r() * 0.8, 0.34, true, 0);
  return e.grime(0.1, 3).level(0.58, 0.075).done(ramps.cloth);
}
/** 2 m. Market stripes, sun-faded, dirty where they are gathered. Stripes run up the sheet. */
export function awning() {
  const e = new Easel(96, 96, 113),
    weave = e.noise(48),
    fall = e.noise(12, 2),
    dirt = e.noise(16, 4);
  e.each((i, x, y) => {
    const s = (x / 16) % 2 < 1;
    e.pig[i] = s ? 1 : 0;
    e.tone[i] = (s ? 0.52 : 0.74) + fall[i] * 0.2 + dirt[i] * 0.12 + weave[i] * 0.09 + ((x + y) % 2 ? 0.015 : -0.015);
    if (x % 16 === 0) e.tone[i] -= 0.09;
  });
  for (let n = 0; n < 9; n++) e.drip(e.r() * 96, e.r() * 96, 16 + e.r() * 40, 2 + e.r() * 4, -0.09);
  return e.done(ramps.chalk, ramps.cloth);
}
/** 2 m. Patches with their own patterns, tacked together in a hurry. */
export function quilt() {
  const e = new Easel(96, 96, 127),
    r = e.r,
    puff = e.noise(12);
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 4; k++) {
      const kind = (r() * 5) | 0,
        base = 0.4 + r() * 0.34;
      e.rect(k * 24, j * 24, 24, 24, (i, x, y) => {
        const edge = Math.min(x, y, 23 - x, 23 - y);
        const mark = [x % 6 < 2, (x + y) % 8 < 2, x % 6 < 2 && y % 6 < 2, false, (x >> 2) % 2 === (y >> 2) % 2][kind];
        e.tone[i] = base + (mark ? (base > 0.56 ? -0.13 : 0.16) : 0) + puff[i] * 0.12;
        e.z[i] = Math.sqrt(clamp(edge / 7)) * 1.2 + puff[i] * 0.4;
        e.pig[i] = kind === 1 || kind === 4 ? 0.5 : 0;
        if (edge < 1) e.tone[i] = 0.26;
        else if (edge === 2 && (x + y) % 4 < 2) e.tone[i] = 0.86;
      });
    }
  return e.relief(0.1, 0.06).grime(0.12, 3).done(ramps.cloth, ramps.rust);
}
/** 0.5 m. Three-strand rope lying along v. */
export function rope() {
  const e = new Easel(30, 30, 131);
  e.each((i, x, y) => {
    const lay = ((((x + y) % 10) + 0.5) / 10) * 2 - 1;
    e.z[i] = Math.sqrt(1 - lay * lay) * 1.7;
    e.tone[i] = 0.56 + ((x * 2 + y + 60) % 5 < 1 ? -0.1 : 0.02);
  });
  return e.relief(0.16, 0.12).grime(0.2, 4).level(0.56, 0.14).done(ramps.wood);
}
/** 1.5 m. Cork, all holes and little burnt flecks. */
export function cork() {
  const e = new Easel(64, 64, 137),
    lump = e.noise(11),
    fine = e.noise(28);
  e.each((i) => {
    e.z[i] = lump[i] * 1.3 + fine[i] * 0.7;
    e.tone[i] = 0.6 + lump[i] * 0.1;
  });
  for (let n = 0; n < 120; n++) {
    const dark = e.r() < 0.62,
      w = 1 + e.r() * 3;
    e.rect(e.r() * 64, e.r() * 64, w, 1 + e.r() * 1.7, (i) => {
      e.tone[i] += dark ? -0.2 : 0.14;
      e.z[i] -= dark ? 0.7 : 0;
    });
  }
  return e.relief(0.11, 0.09).level(0.57, 0.115).done(ramps.wood);
}

/** 4 m. Trodden ground: stones, a root or two, the ghost of puddles. */
export function earth() {
  const e = new Easel(192, 192, 139),
    r = e.r,
    a = e.noise(7),
    b = e.noise(20),
    c = e.noise(64);
  e.each((i) => {
    e.z[i] = b[i] * 1.3 + c[i] * 0.8;
    e.tone[i] = 0.54 + a[i] * 0.16;
    if (a[i] + c[i] * 0.4 + b[i] * 0.3 > 0.26) e.pig[i] = 0.5;
  });
  for (let n = 0; n < 110; n++) {
    const x = r() * 192,
      y = r() * 192,
      s = 0.8 + r() ** 4 * 3,
      t = 0.46 + r() * 0.16;
    for (let k = 0; k < 3; k++) e.dab(x + r() * s, y + r() * s * 0.6, s * (0.6 + r() * 0.4), t, true, 1);
  }
  for (let n = 0; n < 5; n++) e.walk(r() * 192, r() * 192, r() * 6.3, 26 + r() * 30, 0.7, (i) => ((e.z[i] = 1.6), (e.tone[i] = 0.5)));
  return e.relief(0.1, 0.07).grime(0.13, 4).level(0.55, 0.1).done(ramps.wood, ramps.moss);
}
/** 3 m. Cushions of moss, light on their crowns and nearly black between. */
export function moss() {
  const e = new Easel(128, 128, 149, 0.22),
    fuzz = e.noise(60);
  const { w, h, r } = e;
  const tufts = Array.from({ length: 620 }, () => ({ x: r() * w, y: r() * h, s: 2.5 + r() ** 2 * 5, t: (r() - 0.5) * 0.14 }));
  for (const p of tufts)
    for (let y = -Math.ceil(p.s); y <= p.s; y++)
      for (let x = -Math.ceil(p.s); x <= p.s; x++) {
        const d = Math.hypot(x, y * 1.15) / p.s;
        const i = e.at(p.x + x, p.y + y);
        if (d > 1 + fuzz[i] * 0.5) continue;
        const z = Math.sqrt(Math.max(0, 1 - d * d)) * p.s * 0.3;
        if (z < e.z[i]) continue;
        e.z[i] = z;
        e.tone[i] = 0.42 + p.t + fuzz[i] * 0.3 + step(1, 0, d) * 0.12;
      }
  return e.relief(0.1, 0.07).grime(0.22, 3).level(0.52, 0.11).done(ramps.moss, ramps.rust);
}
/** 2 m. Old bone, pored along its length. */
export function bone() {
  const e = new Easel(96, 96, 151, 0.7),
    long = e.noise(30, 5),
    wide = e.noise(5),
    pore = e.noise(48, 24);
  e.each((i) => {
    e.tone[i] = 0.7 + long[i] * 0.14 + wide[i] * 0.16;
    if (pore[i] > 0.36) (e.tone[i] -= 0.13), (e.z[i] = -0.5);
  });
  for (let n = 0; n < 7; n++) e.crack(e.r() * 96, e.r() * 96, 1.57 + (e.r() - 0.5) * 0.4, 16 + e.r() * 30, 0.2);
  return e.relief(0.09).grime(0.1, 3, 2).level(0.68, 0.09).done(ramps.bone);
}
/** 1 m across. Boxwood rule: a mark every 10 cm, longer at the half, right across at the metre. */
export function ruler() {
  const e = new Easel(80, 80, 157, 0.7),
    grain = e.noise(4, 40);
  e.each((i, x, y) => {
    e.tone[i] = 0.7 + grain[i] * 0.16;
    const up = 80 - y,
      n = x >> 3,
      long = n === 0 ? 80 : n === 5 ? 40 : 22;
    if (x % 8 < (n === 0 ? 2 : 1) && up <= long) e.tone[i] = 0.16;
    if (n === 5 && Math.hypot((x % 8) - 0.5, up - 46) < 2.2) e.tone[i] = 0.16;
  });
  return e.grime(0.13, 3).done(ramps.bone);
}
