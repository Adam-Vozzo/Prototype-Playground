/** The Thrums: cord, ends of cord, felt that moss has got into, wet wood, lead, clay and one tea service. */
import { Easel } from '../easel';
import { clamp, step } from '../noise';
import { ramps } from '../pigments';
import { boards, type Sheets } from './strokes';

const tau = Math.PI * 2;

/** 1.2 m. Laid cord for tubes: strands wind round, their own fibres run the other way. U goes round, V along. */
function twist() {
  const e = new Easel(64, 64, 301),
    slub = e.noise(6),
    fluff = e.noise(26),
    wear = e.noise(3);
  e.each((i, x, y) => {
    const s = ((((x + y) % 16) + 16) % 16) / 16,
      k = Math.floor(((x + y) % 64) / 16),
      lay = s * 2 - 1,
      fibre = (x * 2 - y * 3 + 640 + Math.round(slub[i] * 5)) % 7;
    e.z[i] = Math.sqrt(Math.max(0, 1 - lay * lay * 0.98)) * 2.4 + slub[i] * 0.7;
    e.tone[i] = 0.6 + (fibre < 1.5 ? -0.12 : fibre > 5 ? 0.05 : 0) + (k % 2 ? 0.035 : -0.03) + fluff[i] * 0.13 + wear[i] * 0.12;
    if (Math.abs(lay) > 0.9) e.tone[i] = 0.25;
  });
  for (let n = 0; n < 26; n++) {
    // Broken fibres stand off it.
    e.walk(e.r() * 64, e.r() * 64, e.r() * tau, 3 + e.r() * 4, 0.9, (i) => (e.tone[i] += 0.16));
  }
  return e.relief(0.13, 0.12).grime(0.13, 3).level(0.55, 0.14).done(ramps.cloth, ramps.moss);
}
/** 3 m. The floor of the place: snipped ends, a hand deep, trodden together. */
function thrum() {
  const e = new Easel(128, 128, 307, 0.26),
    { r } = e,
    big = e.noise(4),
    dust = e.noise(50);
  e.each((i) => (e.tone[i] = 0.24 + dust[i] * 0.12));
  for (let n = 0; n < 1250; n++) {
    const x = r() * 128,
      y = r() * 128,
      a = r() * tau,
      len = 5 + r() * 13,
      bend = (r() - 0.5) * 0.36,
      up = (n / 1250) * 2.2,
      tone = 0.4 + (n / 1250) * 0.2 + (r() - 0.5) * 0.2,
      dye = r() < 0.13 ? 0.75 : 0,
      thick = r() < 0.3 ? 2 : 1;
    let px = x,
      py = y,
      q = a;
    for (let k = 0; k < len; k++) {
      for (let j = 0; j < thick; j++) {
        const i = e.at(px + (j ? -Math.sin(q) : 0), py + (j ? Math.cos(q) : 0));
        e.tone[i] = tone + (j ? -0.08 : 0) + (k % 3 === 0 ? -0.05 : 0);
        e.z[i] = up + 0.5;
        e.pig[i] = dye;
      }
      const under = e.at(px + 1, py + 1);
      if (e.z[under] < up) e.tone[under] -= 0.05;
      q += bend;
      px += Math.cos(q);
      py += Math.sin(q);
    }
  }
  e.each((i) => (e.tone[i] += big[i] * 0.2));
  return e.relief(0.05, 0.04).grime(0.1, 3).level(0.5, 0.115).done(ramps.cloth, ramps.rust);
}
/** 1.5 m by 2.25. Threads hanging straight in hanks, for the skirts of tassels and anything combed. */
function skein() {
  const e = new Easel(64, 96, 311),
    { r } = e,
    fall = e.noise(10, 3),
    sheen = e.noise(4, 3);
  let x = 0;
  while (x < 64) {
    let w = 3 + ((r() * 4) | 0);
    if (64 - x - w < 3) w = 64 - x;
    const tone = (r() - 0.5) * 0.18,
      sway = r() * tau;
    for (let y = 0; y < 96; y++)
      for (let k = 0; k < w; k++) {
        const i = e.at(x + k + Math.round(Math.sin((y / 96) * tau + sway) * 0.7), y),
          s = (k + 0.5) / w;
        e.z[i] = Math.sin(s * Math.PI) * 1.5;
        e.tone[i] = 0.58 + tone + (k % 2 ? 0.05 : -0.03) - (k === 0 ? 0.24 : 0);
      }
    x += w;
  }
  e.each((i) => (e.tone[i] += fall[i] * 0.14 + sheen[i] * 0.2));
  for (let n = 0; n < 12; n++) e.walk(r() * 64, r() * 96, 1.57 + (r() - 0.5) * 0.5, 20 + r() * 40, 0.12, (i) => (e.tone[i] += 0.13));
  return e.relief(0.12, 0.08).grime(0.1, 3, 3).level(0.55, 0.13).done(ramps.cloth, ramps.rust);
}
/** 4 m. Cloth seen by something very small: threads as thick as an arm, each going over two and under two. */
function weave() {
  const e = new Easel(160, 160, 313),
    { r } = e,
    S = 20,
    n = 160 / S,
    slub = e.noise(14),
    fuzz = e.noise(60),
    damp = e.noise(3);
  const tones = Array.from({ length: n * 2 }, () => (r() - 0.5) * 0.15),
    worn = Array.from({ length: n * n }, () => r());
  e.each((i, x, y) => {
    const a = Math.floor(x / S),
      b = Math.floor(y / S),
      k = (a + b) % 4,
      warp = k < 2, // upright thread on top
      s = (((warp ? x : y) % S) + 0.5) / S,
      // How far along its two-crossing float we are.
      t = warp ? (((y % S) + 0.5) / S + k) / 2 : (((x % S) + 0.5) / S + (k - 2)) / 2,
      lay = s * 2 - 1 + slub[i] * 0.14,
      edge = 1 - Math.abs(lay),
      dive = Math.min(1, Math.sin(clamp(t) * Math.PI) * 2.2);
    if (edge < 0.12 + (1 - dive) * 0.2) {
      e.tone[i] = 0.17 + fuzz[i] * 0.1;
      e.z[i] = -1.2;
      return;
    }
    const fibre = (warp ? x * 2 + y : x + y * 2 + 3) % 6;
    e.z[i] = Math.sqrt(edge) * 3 + dive * 2.4;
    e.tone[i] = 0.42 + dive * 0.17 + (warp ? 0.06 : -0.05) + tones[warp ? a : n + b] + (fibre < 1 ? -0.1 : fibre > 4 ? 0.05 : 0) + fuzz[i] * 0.12;
    if (worn[b * n + a] < 0.07 && fibre < 2.4) e.tone[i] -= 0.22;
    e.pig[i] = clamp((damp[i] + fuzz[i] * 0.2 - 0.12) * 4);
  });
  for (let k = 0; k < 30; k++) e.walk(r() * 160, r() * 160, r() * tau, 5 + r() * 9, 0.8, (i) => (e.tone[i] += 0.14));
  return e.relief(0.075, 0.05).grime(0.12, 3).level(0.5, 0.135).done(ramps.cloth, ramps.moss);
}
/** 3 m. Felt that has been a floor long enough for moss to take an interest. */
function mossfelt() {
  const e = new Easel(128, 128, 317),
    { r } = e,
    a = e.noise(11),
    b = e.noise(44),
    lie = e.noise(4),
    ragged = e.noise(26);
  e.each((i) => (e.tone[i] = 0.6 + a[i] * 0.13 + b[i] * 0.11));
  for (let n = 0; n < 1200; n++) {
    const lit = r() < 0.5 ? 0.05 : -0.055;
    e.walk(r() * 128, r() * 128, r() * tau, 2 + r() * 3, 1, (i) => (e.tone[i] += lit));
  }
  for (let y = 0; y < 128; y += 8) e.rect(63, y, 2, 4, (i, dx) => (e.tone[i] = dx ? 0.36 : 0.8));
  e.rect(66, 0, 1, 128, (i) => (e.tone[i] -= 0.14));
  e.each((i) => {
    const k = lie[i] + ragged[i] * 0.42;
    if (k < 0.07) return;
    e.pig[i] = clamp(0.4 + k * 3);
    e.z[i] = k * 6 + b[i] * 2.4;
    e.tone[i] = 0.44 + b[i] * 0.34 + k * 0.2;
  });
  return e.relief(0.1, 0.08).grime(0.12, 3).level(0.52, 0.11).done(ramps.cloth, ramps.moss);
}
/** 3 m. Stair wood that is always wet: grain lifted, green at the joints. Boards run across. */
function wetwood() {
  const e = new Easel(128, 128, 331),
    { r } = e,
    soak = e.noise(3),
    algae = e.noise(24);
  boards(e, [21, 22, 20, 22, 21, 22], false, 0.35, 0.28);
  e.each((i, _x, y) => {
    const s = y % 21.3;
    e.tone[i] += soak[i] * 0.2;
    const k = algae[i] + (s < 4 ? 0.3 - s * 0.05 : 0) + soak[i] * 0.4;
    if (k > 0.26) (e.pig[i] = clamp(k * 1.6)), (e.tone[i] -= 0.05);
  });
  for (let n = 0; n < 14; n++) e.drip(r() * 128, r() * 128, 10 + r() * 26, 2 + r() * 3, 0.07, 0.4);
  return e.relief(0.09).grime(0.13, 3).level(0.44, 0.125).done(ramps.wood, ramps.moss);
}
/** 2 m. Cast lead: soft, dented, scratched by ropes, with a white bloom where it has been wet. */
function lead() {
  const e = new Easel(96, 96, 337),
    { r } = e,
    dent = e.noise(8),
    small = e.noise(26),
    bloom = e.noise(5),
    ragged = e.noise(30);
  e.each((i, x) => {
    e.z[i] = dent[i] * 2.2 + small[i] * 0.6 + (x % 48 < 3 ? 1.1 : 0);
    const b = bloom[i] + ragged[i] * 0.4;
    e.tone[i] = 0.5 + small[i] * 0.08 + (b > 0.22 ? 0.17 : 0) + (b > 0.18 && b < 0.22 ? -0.06 : 0);
  });
  for (let n = 0; n < 34; n++) e.walk(r() * 96, r() * 96, (r() - 0.5) * 0.7, 6 + r() * 24, 0.04, (i) => (e.tone[i] += r() < 0.8 ? 0.13 : -0.1));
  return e.relief(0.12, 0.1).grime(0.14, 3, 1.5).level(0.5, 0.1).done(ramps.metal, ramps.copper);
}
/** 1 m. Fired clay, thumbed smooth, with names scratched in it before it was dry. */
function clay() {
  const e = new Easel(64, 64, 347),
    { r } = e,
    thumb = e.noise(7),
    grit = e.noise(30),
    fire = e.noise(3);
  e.each((i) => {
    e.z[i] = thumb[i] * 1.8;
    e.tone[i] = 0.6 + fire[i] * 0.24 + grit[i] * 0.1;
    if (grit[i] > 0.36) e.tone[i] -= 0.16;
    e.pig[i] = clamp(0.5 + fire[i] * 1.6);
  });
  // Three lines of writing in nobody's alphabet.
  for (let row = 0; row < 3; row++)
    for (let x = 5; x < 58; x += 4 + r() * 3) {
      if (r() < 0.14) continue;
      const y = 12 + row * 20;
      for (let k = 0; k < 2 + r() * 2; k++) e.walk(x + r() * 3, y + r() * 7, r() < 0.6 ? 1.57 : r() * tau, 3 + r() * 5, 0.1, (i) => ((e.tone[i] = 0.24), (e.z[i] = -1)));
    }
  return e.relief(0.1, 0.1).grime(0.12, 3).level(0.56, 0.11).done(ramps.stone, ramps.rust);
}
/** Fitted round a cup: rim at the top, foot at the bottom, repeats sideways. A border of loops and little bells. */
function china() {
  const e = new Easel(96, 64, 353, 0.8),
    { r } = e,
    glaze = e.noise(5),
    craze = e.noise(22);
  e.each((i, _x, y) => {
    e.tone[i] = 0.8 + glaze[i] * 0.1 - step(40, 64, y) * 0.12;
    if (Math.abs(craze[i]) < 0.012) e.tone[i] -= 0.1;
    if (y < 2) e.tone[i] = 0.92;
    if (y === 3 || y === 20 || y === 58) (e.tone[i] = 0.46), (e.pig[i] = 1);
    if (y === 21) (e.tone[i] = 0.62), (e.pig[i] = 0.6);
  });
  for (let x = 0; x < 96; x += 12) {
    e.curve((t) => [x + 6 + Math.cos(t * Math.PI) * 6, 6 + Math.sin(t * Math.PI) * 6], 19, () => 0.5, 0.36);
    for (const [dx, dy, s] of [
      [0, 5, 1.3],
      [6, 14, 1.7],
      [6, 16.5, 1],
    ])
      e.dab(x + dx, dy, s, 0.4, true, 0.4);
    e.rect(x + 4, 16, 5, 1, (i) => (e.tone[i] = 0.4));
    e.rect(x, 5, 12, 13, (i) => e.tone[i] < 0.6 && (e.pig[i] = 1));
  }
  // One chip, tea down the inside of it.
  for (let n = 0; n < 5; n++) e.drip(r() * 96, 2, 14 + r() * 40, 1 + r() * 2, -0.1);
  e.dab(63, 1, 3.4, 0.5, true, 0.2);
  return e.grime(0.07, 3).done(ramps.chalk, ramps.rust);
}
/** Card, about 1.4 by 0.9 m. Loose ends standing up like grass, some of them knotted. */
function tuft() {
  const e = new Easel(80, 52, 359).clear(),
    { r } = e;
  for (let n = 0; n < 62; n++) {
    const x = 40 + (r() + r() - 1) * 36,
      out = (x - 40) / 40,
      len = (16 + r() * 32) * (1 - Math.abs(out) * 0.4),
      lean = out * 13 + (r() - 0.5) * 14,
      curl = (r() - 0.5) * 9,
      tone = (r() - 0.5) * 0.18,
      dye = r() < 0.2 ? 1 : 0;
    e.curve((t) => [x + lean * t * t + curl * Math.sin(t * 5) * t * t, 51.5 - len * (t - 0.24 * t * t)], len, () => 0.7, (t) => 0.24 + t * 0.42 + tone, false);
    if (dye) e.each((i, px, py) => e.solid[i] && !e.pig[i] && Math.abs(px - (x + lean * ((51.5 - py) / len) ** 2)) < 1 && py < 48 && (e.pig[i] = 0.8));
    if (r() < 0.18) e.dab(x + lean * 0.9, 51.5 - len * 0.74, 1.6, 0.7, false);
  }
  return e.done(ramps.cloth, ramps.rust);
}
/** Card, 1 by 1.5 m. What the cut end of a cord turns into: it hangs from its top edge. */
function frayed() {
  const e = new Easel(64, 96, 367).clear(),
    { r } = e;
  for (let n = 0; n < 54; n++) {
    const x = 32 + (r() + r() - 1) * 20,
      out = (x - 32) / 20,
      len = 46 + r() * 48,
      spread = out * (10 + r() * 12),
      curl = (r() - 0.5) * 10,
      tone = (r() - 0.5) * 0.18;
    e.curve((t) => [32 + (x - 32) * (0.75 + t * 0.4) + spread * t * t + curl * Math.sin(t * 4.5) * t * t, t * len], len, (t) => 1.2 - t * 0.7, (t) => 0.3 + t * 0.34 + tone + (((t * len) | 0) % 5 ? 0 : -0.08), false);
  }
  return e.done(ramps.cloth, ramps.moss);
}
/** 4 m. Drain brick, stained by whatever was being made that year: red over blue over yellow, each to its own height. */
function runoff() {
  const e = new Easel(192, 192, 373),
    { r } = e,
    dust = e.noise(60),
    wob = e.noise(9, 3),
    fine = e.noise(40, 10),
    soak = e.noise(20, 5);
  e.each((i, x, y) => {
    const row = (y / 12) | 0,
      s = (x + (row % 2) * 12) % 24,
      t = y % 12,
      joint = s < 1 || t < 1;
    e.tone[i] = joint ? 0.3 + dust[i] * 0.2 : 0.58 + dust[i] * 0.16 + (((row * 7 + ((x + (row % 2) * 12) / 24) * 13) | 0) % 5) * 0.03;
    e.z[i] = joint ? -0.4 : 0.5 + dust[i] * 0.5;
    const h = y + wob[i] * 13 + fine[i] * 5,
      band = h < 58 ? 0 : h < 118 ? 1 : h < 180 ? 2 : 0,
      edge = Math.min(...[0, 58, 118, 180].map((q) => Math.abs(h - q)));
    e.pig[i] = band + clamp(0.62 + soak[i] * 0.7 + (edge < 3 ? 0.35 : 0), 0, 0.95);
    if (edge < 2) e.tone[i] -= 0.1;
  });
  e.relief(0.12, 0.1);
  for (let n = 0; n < 24; n++) {
    const x = r() * 192,
      y = [58, 118, 180][(r() * 3) | 0];
    e.drip(x, y, 10 + r() * 30, 2 + r() * 4, -0.07);
  }
  return e.grime(0.13, 4).level(0.5, 0.12).done(ramps.stone, [ramps.madder, ramps.woad, ramps.weld]);
}

/** 3 m. The rag bag: thin plain cloth washed for years. Quiet on purpose, so that light and folds do the talking and not the sheet. */
function rag() {
  const e = new Easel(128, 128, 353),
    { r } = e,
    slack = e.noise(3),
    sag = e.noise(7, 5),
    slub = e.noise(40, 9),
    thin = e.noise(5);
  e.each((i, x, y) => {
    // Threads over and under, one texel each: seen only from close by.
    e.tone[i] = 0.62 + ((x + y) % 2 ? 0.012 : -0.012) + slub[i] * 0.07 + thin[i] * 0.1;
    // Soft creases, all falling much the same way.
    e.z[i] = Math.sin((y / 128) * tau * 3 + slack[i] * 9 + (x / 128) * tau) * 1.1 + sag[i] * 3.4;
  });
  // Where it was folded in somebody's drawer.
  for (const at of [31, 95]) e.rect(0, at, 128, 1, (i) => (e.tone[i] += 0.05)), e.rect(0, at + 1, 128, 1, (i) => (e.tone[i] -= 0.05));
  for (const at of [47]) e.rect(at, 0, 1, 128, (i) => (e.tone[i] -= 0.045)), e.rect(at + 1, 0, 1, 128, (i) => (e.tone[i] += 0.035));
  // One darn, by somebody patient.
  e.rect(84, 58, 13, 11, (i, x, y) => ((e.tone[i] = 0.6 + ((x >> 1) + (y >> 1)) % 2 * 0.09), (e.pig[i] = 0.25)));
  for (let n = 0; n < 26; n++) e.walk(r() * 128, r() * 128, r() * tau, 4 + r() * 12, 0.7, (i) => (e.tone[i] += 0.055));
  return e.relief(0.034, 0.022).grime(0.05, 3).level(0.62, 0.062).done(ramps.cloth, ramps.wool);
}
/** 3 m. What the heap is under its rags: strips and selvedges torn off and thrown down, as wide as a hand, one over the other. */
function ragend() {
  const e = new Easel(128, 128, 359, 0.4),
    { r } = e,
    big = e.noise(4);
  for (let n = 0; n < 120; n++) {
    let x = r() * 128,
      y = r() * 128,
      a = r() * tau;
    const wide = 7 + ((r() * 9) | 0),
      len = 34 + r() * 40,
      bend = (r() - 0.5) * 0.05,
      tone = 0.5 + (r() - 0.5) * 0.1,
      up = (n / 120) * 2,
      dye = r() < 0.1 ? 0.35 : 0;
    for (let k = 0; k < len; k++) {
      const [s, c] = [Math.sin(a), Math.cos(a)];
      for (let j = -1; j <= wide; j += 0.5) {
        const i = e.at(x - s * j, y + c * j),
          rim = j < 0 || j > wide - 0.6;
        if (j < 0) {
          // Its shadow on what it lies on.
          if (e.z[i] < up) e.tone[i] -= 0.05;
          continue;
        }
        e.tone[i] = tone + (rim ? -0.07 : 0) + Math.sin((k / len) * 9 + n) * 0.03;
        e.z[i] = up;
        e.pig[i] = dye;
      }
      a += bend;
      x += c;
      y += s;
    }
  }
  e.each((i) => (e.tone[i] += big[i] * 0.12));
  return e.relief(0.03, 0.03).grime(0.07, 3).level(0.56, 0.042).done(ramps.cloth, ramps.rose);
}
/** 2 m by 4, upright. A blade that has been sharpened by hand for longer than it has been lost: drawn steel, scratches the long way, rust from the edge of the paint in. */
function shear() {
  const e = new Easel(96, 192, 367),
    { r } = e,
    drawn = e.noise(48, 3),
    broad = e.noise(9, 2),
    rust = e.noise(4),
    ragged = e.noise(26);
  e.each((i) => {
    e.tone[i] = 0.62 + drawn[i] * 0.05 + broad[i] * 0.1;
    const k = rust[i] + ragged[i] * 0.45;
    if (k > 0.44) (e.pig[i] = clamp(k * 1.1)), (e.tone[i] -= 0.05);
  });
  for (let n = 0; n < 24; n++) e.walk(r() * 96, r() * 192, 0.5 + (r() - 0.5) * 0.3, 10 + r() * 30, 0.02, (i) => (e.tone[i] += n % 4 ? 0.07 : -0.05));
  for (let n = 0; n < 9; n++) e.walk(r() * 96, r() * 192, r() * tau, 8 + r() * 16, 0.05, (i) => (e.tone[i] += 0.12));
  return e.relief(0.05).grime(0.05, 3, 2).level(0.66, 0.06).done(ramps.metal, ramps.rust);
}
/** 3 m. The one cloth nobody has washed: turkey red, with a sprig on it in cream, still as it came off the block. */
function turkey() {
  const e = new Easel(128, 128, 373),
    { r } = e,
    fade = e.noise(4),
    slub = e.noise(40, 9),
    sag = e.noise(6, 4);
  e.each((i, x, y) => {
    e.tone[i] = 0.47 + ((x + y) % 2 ? 0.014 : -0.014) + slub[i] * 0.08 + fade[i] * 0.14;
    e.z[i] = Math.sin((y / 128) * tau * 2 + sag[i] * 8) + sag[i] * 2;
  });
  for (let k = 0; k < 8; k++) {
    // Five petals and a leaf, half dropped, and the block never quite hit its mark.
    const cx = 16 + (k % 4) * 32 + (r() - 0.5) * 2,
      cy = 32 + (k >> 2) * 64 + ((k % 4) % 2) * 32 + (r() - 0.5) * 2,
      put = (dx: number, dy: number, q: number) => {
        for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) if (a * a + b * b <= q * q + 0.5) (e.pig[e.at(cx + dx + a, cy + dy + b)] = 1), (e.tone[e.at(cx + dx + a, cy + dy + b)] = 0.76 + (r() - 0.5) * 0.06);
      };
    for (let j = 0; j < 5; j++) put(Math.round(Math.sin((j / 5) * tau) * 4.2), Math.round(Math.cos((j / 5) * tau) * 4.2), 2);
    for (let j = 0; j < 7; j++) put(5 + (j >> 1), 6 + j, j > 3 ? 1 : 0);
    e.dab(cx, cy, 1.4, 0.3);
  }
  return e.relief(0.04, 0.03).grime(0.06, 3).level(0.5, 0.11).done(['#2a0c0c', '#5a1512', '#8f2018', '#bb2f20', '#d4452f', '#e2674a', '#f0a07e'], ramps.wool);
}
/** 3 m. Wool that has been combed and not yet spun: every hair lies nearly the same way, along the roll. Next to nothing in it, so that light does the talking. */
function roving() {
  const e = new Easel(128, 128, 379),
    { r } = e,
    lock = e.noise(9, 1),
    fine = e.noise(40, 3),
    cloud = e.noise(4),
    drift = e.noise(3);
  e.each((i, x, y) => {
    // Locks lie side by side and wander a little.
    const s = Math.sin((x / 128) * tau * 6 + drift[i] * 8 + Math.sin((y / 128) * tau) * 0.8);
    e.z[i] = s * 0.9 + lock[i] * 2 + cloud[i] * 3;
    e.tone[i] = 0.66 + fine[i] * 0.06 + lock[i] * 0.05 + cloud[i] * 0.07;
    e.pig[i] = 0.3;
  });
  // Hairs that would not lie down.
  for (let n = 0; n < 46; n++) e.walk(r() * 128, r() * 128, 1.57 + (r() - 0.5) * 1.1, 6 + r() * 16, 0.3, (i) => (e.tone[i] += n % 4 ? 0.045 : -0.03));
  return e.relief(0.024, 0.014).grime(0.028, 3).level(0.7, 0.036).done(ramps.cloth, ramps.wool);
}

/** Card, 2 m by 1, standing on its long edge. What wool does at its edges: hairs so fine and so many that it has no edge. Nothing grows out of its lowest
 *  rows: a sheet goes round, and what stood there showed again as crumbs along the top of every card. */
function fluff() {
  const e = new Easel(96, 48, 383).clear(),
    { r } = e;
  for (let n = 0; n < 150; n++) {
    const x = 48 + (r() + r() - 1) * 40,
      out = (x - 48) / 48,
      len = (9 + r() * 30) * (1 - Math.abs(out) * 0.7),
      lean = out * 16 + (r() - 0.5) * 22,
      curl = (r() - 0.5) * 15,
      tone = 0.78 + (r() - 0.5) * 0.12;
    e.curve((t) => [x + lean * t * t + curl * Math.sin(t * 5) * t, 43 - len * (t - 0.3 * t * t)], len * 1.2, () => 0.5, tone, false);
  }
  return e.done(ramps.cloth, ramps.wool);
}

/** 4 m. Wallpaper in a house for somebody large: a stripe as wide as a hero is tall, a sprig on every other one, and forty years of afternoons on it. */
function paper() {
  const e = new Easel(160, 160, 389),
    { r } = e,
    fade = e.noise(3),
    damp = e.noise(5, 3),
    grain = e.noise(50);
  e.each((i, x, y) => {
    const s = x % 80,
      band = s < 40;
    e.tone[i] = (band ? 0.7 : 0.63) + fade[i] * 0.06 + grain[i] * 0.03;
    e.pig[i] = band ? 0.1 : 0.58;
    // A line down each side of the darker one.
    if (s === 43 || s === 76) (e.tone[i] += 0.07), (e.pig[i] = 0.1);
    if (damp[i] > 0.3) e.tone[i] -= (damp[i] - 0.3) * 0.25;
    e.z[i] = fade[i] * 1.5 + ((y + 160) % 160 < 1 ? -0.3 : 0);
  });
  for (let q = 0; q < 8; q++) {
    // Three leaves and a bud.
    const x = 20 + (q % 2) * 80,
      y = 20 + (q >> 1) * 40 + (q % 2) * 20,
      ink = (i: number) => ((e.tone[i] -= 0.06), (e.pig[i] = 0.5));
    for (const [a, l] of [[1.57, 11], [2.5, 5], [0.64, 5]]) e.walk(x, y - 6, a, l, 0.1, ink);
    for (const [dx, dy] of [[0, -8], [-1, -8], [0, -9], [1, -8], [0, -7], [-3, 1], [-4, 0], [3, 3], [4, 2]]) ink(e.at(x + dx, y + dy));
  }
  for (let n = 0; n < 12; n++) e.walk(r() * 160, r() * 160, 1.57, 10 + r() * 30, 0.05, (i) => (e.tone[i] -= 0.02));
  return e.relief(0.03, 0.02).grime(0.04, 3).level(0.66, 0.055).done(ramps.cloth, ramps.rose);
}

export const thrums: Sheets = {
  twist: [1.2, twist],
  thrum: [3, thrum],
  skein: [1.5, skein],
  weave: [4, weave],
  mossfelt: [3, mossfelt],
  wetwood: [3, wetwood],
  lead: [2, lead],
  clay: [1, clay],
  runoff: [4, runoff],
  china: [0, china],
  tuft: [0, tuft, true],
  frayed: [0, frayed, true],
  rag: [3, rag],
  ragend: [3, ragend],
  shear: [2, shear],
  turkey: [3, turkey],
  roving: [3, roving],
  fluff: [0, fluff, true],
  paper: [4, paper],
};
