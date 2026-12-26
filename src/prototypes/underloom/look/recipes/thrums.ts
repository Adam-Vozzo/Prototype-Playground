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
};
