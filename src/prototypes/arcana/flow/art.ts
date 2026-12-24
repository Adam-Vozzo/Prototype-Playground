/**
 * Everything engraved: pack fronts, the card back, the card frame. Drawn once into canvases whose
 * colour channels are masks, not colours; the shaders decide what gold, ink and paper look like.
 *
 * Units: 1 = one card / pack unit, origin at the centre, y down (canvas style).
 */
import { CARD_H, CARD_W, type CardInfo, hasTitle, type Suit, TITLE_STRIP, windowFor } from '../contracts';
import { type Constellation, CONSTELLATIONS } from './constellations';
import { FELL, SC } from './fonts';
import { hash } from './spring';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const RED = '#f00', GREEN = '#0f0', BLUE = '#00f';

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  return { c, g };
};

const line = (g: C, w: number, ...p: number[]) => {
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
};
const ring = (g: C, x: number, y: number, r: number, w: number, a = 0, b = TAU) => {
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, a, b);
  g.stroke();
};
const disc = (g: C, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
};
const rrect = (g: C, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x - w / 2, y - h / 2, w, h, r);
};
/** An engraver's star: `n` points, `k` how deep the notches cut. */
const star = (g: C, x: number, y: number, r: number, n = 8, k = 0.36, rot = -Math.PI / 2) => {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const long = n === 8 && i % 4 === 2 ? 0.62 : 1;
    const d = i % 2 ? r * k : r * long;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.fill();
};
const ticks = (g: C, x: number, y: number, r0: number, r1: number, n: number, w: number, every = 0, r2 = r1) => {
  g.lineWidth = w;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const e = every && i % every === 0 ? r2 : r1;
    g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    g.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e);
  }
  g.stroke();
};
/** Text with letter-spacing, measured by hand so it stays centred. */
const spaced = (g: C, s: string, x: number, y: number, gap: number) => {
  const ws = [...s].map((ch) => g.measureText(ch).width);
  let at = x - (ws.reduce((a, b) => a + b, 0) + gap * (s.length - 1)) / 2;
  g.textAlign = 'left';
  [...s].forEach((ch, i) => {
    g.fillText(ch, at, y);
    at += ws[i] + gap;
  });
  g.textAlign = 'center';
};
/** Set type at 100 px and shrink: tiny font sizes in scaled contexts go soft. */
const type = (g: C, font: string, size: number, x: number, y: number, fn: () => void) => {
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  g.font = `${font.startsWith('italic ') ? 'italic ' : ''}100px ${font.replace('italic ', '')}, Georgia, serif`;
  fn();
  g.restore();
};
/** Knock a hole back to nothing. */
const clear = (g: C, fn: () => void) => {
  g.save();
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.fillStyle = '#000';
  fn();
  g.restore();
};

const drawConstellation = (g: C, con: Constellation, x: number, y: number, r: number, lw: number, starR: number) => {
  for (const [a, b] of con.lines) {
    const A = con.stars[a], B = con.stars[b];
    const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) * r || 1;
    // Lines stop short of the stars, the way charts are engraved.
    const ga = (starR * (0.5 + A[2]) * 1.15) / l, gb = (starR * (0.5 + B[2]) * 1.15) / l;
    if (ga + gb > 0.92) continue;
    line(g, lw, x + (A[0] + dx * ga) * r, y - (A[1] + dy * ga) * r, x + (B[0] - dx * gb) * r, y - (B[1] - dy * gb) * r);
  }
  for (const [sx, sy, m] of con.stars) {
    const q = starR * (0.45 + m * 0.95);
    if (m > 0.42) star(g, x + sx * r, y - sy * r, q, 8, 0.3);
    else if (m > 0.28) star(g, x + sx * r, y - sy * r, q, 6, 0.36);
    else disc(g, x + sx * r, y - sy * r, q * 0.45);
  }
};

// ------------------------------------------------------------------ packs

/** Pack size in card units. The crimped fins are part of the height. */
export const PACK_W = 1.16;
export const PACK_H = 2.12;
/** Fin heights and the tear line, measured with +y up from the centre. */
export const FIN_TOP = 0.13;
export const FIN_BOT = 0.11;
export const TEAR_Y = PACK_H / 2 - 0.29;
export const MEDAL = { y: 0.07, r: 0.445 };

const ROMAN = ['', 'I', 'II', 'III', 'IV'];

/**
 * R = printed metal line-work, G = darker print, B = the row of cuts at the tear line.
 * `detail` adds the count and deck lettering, only needed on the pack in your hand.
 */
export function drawPackArt(con: Constellation, w: number, detail: { count: number; major: boolean } | null): HTMLCanvasElement {
  const h = Math.round((w * PACK_H) / PACK_W);
  const { c, g } = canvas(w, h);
  g.setTransform(w / PACK_W, 0, 0, w / PACK_W, w / 2, h / 2);
  const my = -MEDAL.y, R = MEDAL.r;
  g.strokeStyle = g.fillStyle = RED;

  // Star band above the tear line.
  const sy = -TEAR_Y - 0.075;
  for (let i = -8; i <= 8; i++) {
    if (i % 2) disc(g, i * 0.066, sy, 0.0055);
    else star(g, i * 0.066, sy, 0.02, 8, 0.32);
  }
  line(g, 0.0028, -PACK_W, sy - 0.036, PACK_W, sy - 0.036);
  line(g, 0.0028, -PACK_W, sy + 0.036, PACK_W, sy + 0.036);

  // Neat-line border with a graduated edge.
  const top = -TEAR_Y + 0.055, bot = PACK_H / 2 - FIN_BOT - 0.045, bx = PACK_W / 2 - 0.05;
  rrect(g, 0, (top + bot) / 2, bx * 2, bot - top, 0.012);
  g.lineWidth = 0.0065;
  g.stroke();
  rrect(g, 0, (top + bot) / 2, bx * 2 - 0.05, bot - top - 0.05, 0.004);
  g.lineWidth = 0.003;
  g.stroke();
  const n = 55;
  for (let i = 0; i < n; i += 2) {
    const dy = (bot - top - 0.05) / n, y0 = top + 0.025 + dy * i;
    for (const s of [-1, 1]) g.fillRect(s * (bx - 0.0125) - 0.0055, y0, 0.011, dy);
  }

  // Title.
  type(g, SC, 0.135, 0, -0.562, () => spaced(g, 'Arcana', 0, 0, 16));
  for (const s of [-1, 1]) {
    line(g, 0.003, s * 0.375, -0.6, s * 0.3, -0.6);
    star(g, s * 0.41, -0.6, 0.02, 4, 0.3);
  }

  // The chart itself.
  g.fillStyle = GREEN;
  g.globalAlpha = 0.6;
  disc(g, 0, my, R);
  g.globalAlpha = 1;
  g.strokeStyle = g.fillStyle = RED;
  ring(g, 0, my, R, 0.0085);
  ring(g, 0, my, R - 0.017, 0.0025);
  ring(g, 0, my, R - 0.052, 0.0032);
  ticks(g, 0, my, R - 0.017, R - 0.032, 180, 0.0022, 5, R - 0.052);
  const cr = R - 0.052;
  g.save();
  g.beginPath();
  g.arc(0, my, cr, 0, TAU);
  g.clip();
  g.globalAlpha = 0.34;
  // Declination circles and hour lines around an off-centre pole.
  const px = 0.6 * (hash(con.name.length * 7 + con.stars.length) - 0.5), py = my - 0.52;
  for (let i = 1; i < 9; i++) ring(g, px, py, i * 0.135, 0.0018);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU + 0.07;
    line(g, 0.0015, px + Math.cos(a) * 0.135, py + Math.sin(a) * 0.135, px + Math.cos(a) * 1.2, py + Math.sin(a) * 1.2);
  }
  g.globalAlpha = 0.9;
  for (let i = 0; i < 70; i++) {
    const a = hash(i + con.name.length * 31) * TAU, d = Math.sqrt(hash(i * 3 + con.stars.length)) * cr;
    disc(g, Math.cos(a) * d, my + Math.sin(a) * d, 0.0014 + 0.0026 * hash(i * 9) ** 4);
  }
  g.restore();
  drawConstellation(g, con, 0, my, cr * 0.83, 0.0058, 0.034);

  // Four small suns in the corners of the square around the circle.
  for (const sx of [-1, 1]) for (const s of [-1, 1]) {
    const x = sx * (R - 0.045), y = my + s * (R - 0.045);
    ring(g, x, y, 0.013, 0.003);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU, e = i % 2 ? 0.036 : 0.026;
      line(g, 0.0028, x + Math.cos(a) * 0.019, y + Math.sin(a) * 0.019, x + Math.cos(a) * e, y + Math.sin(a) * e);
    }
  }

  // Name and epithet.
  type(g, SC, con.name.length > 13 ? 0.092 : 0.115, 0, 0.555, () => spaced(g, con.name, 0, 0, 6));
  type(g, `italic ${FELL}`, 0.062, 0, 0.632, () => g.fillText(con.epithet, 0, 0));

  if (detail) {
    // Cartouche: how many cards, which deck.
    const y = 0.738;
    g.lineWidth = 0.004;
    rrect(g, 0, y, 0.5, 0.108, 0.054);
    g.stroke();
    g.lineWidth = 0.0018;
    rrect(g, 0, y, 0.477, 0.086, 0.043);
    g.stroke();
    type(g, SC, 0.066, 0, y + 0.021, () => spaced(g, `${ROMAN[detail.count]} ${detail.count === 1 ? 'card' : 'cards'}`, 0, 0, 5));
    for (const s of [-1, 1]) {
      line(g, 0.003, s * 0.285, y, s * 0.385, y);
      star(g, s * 0.415, y, 0.02, 4, 0.3);
    }
    type(g, `italic ${FELL}`, 0.048, 0, y + 0.1, () => g.fillText(detail.major ? 'the major arcana' : 'the full deck of seventy-eight', 0, 0));
  }

  g.fillStyle = BLUE;
  for (let i = 0; i < 46; i++) g.fillRect(-PACK_W / 2 + (i + 0.25) * (PACK_W / 46), -TEAR_Y - 0.0028, PACK_W / 92, 0.0056);
  return c;
}

// ------------------------------------------------------------------ card back

/** The sun of the major arcana: a ray for each card, straight and waving by turns, as Pamela Colman Smith drew it. */
const sunburst = (g: C) => {
  const N = 22, r0 = 0.074, r1 = 0.186;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU, wavy = i % 2, half = 0.0098, end = wavy ? r1 - 0.012 : r1;
    const P = (d: number, s: number): [number, number] => [Math.cos(a) * d - Math.sin(a) * s, Math.sin(a) * d + Math.cos(a) * s];
    g.beginPath();
    for (const side of [1, -1]) for (let k = 0; k <= 16; k++) {
      const u = side > 0 ? k / 16 : 1 - k / 16;
      g.lineTo(...P(r0 + (end - r0) * u, side * half * (1 - u) + (wavy ? 0.0052 * Math.sin(u * TAU * 1.25) * (0.3 + 0.7 * u) : 0)));
    }
    g.closePath();
    if (wavy) g.fill();
    else {
      // Straight rays are cut on one side only, which makes them stand up from the gold.
      g.lineWidth = 0.0024;
      g.stroke();
      g.beginPath();
      g.moveTo(...P(r1, 0));
      g.lineTo(...P(r0, half));
      g.lineTo(...P(r0, 0));
      g.closePath();
      g.fill();
    }
  }
  clear(g, () => disc(g, 0, 0, 0.066));
  ring(g, 0, 0, 0.0655, 0.0045);
  ring(g, 0, 0, 0.055, 0.0016);
  star(g, 0, 0, 0.047, 8, 0.3);
};

/**
 * R = gold line-work, G = a fainter raised tint. The design turns into itself upside down.
 * `gold` is the back of the major arcana: gilt all over, engraved in ink, with a sun of 22 rays in the middle.
 * There B marks the inlays of dark enamel, where the lines are gold again.
 */
export function drawCardBack(w: number, gold = false): HTMLCanvasElement {
  const h = Math.round((w * CARD_H) / CARD_W);
  const { c, g } = canvas(w, h);
  g.setTransform(w, 0, 0, w, w / 2, h / 2);
  g.strokeStyle = g.fillStyle = RED;
  const W = CARD_W, H = CARD_H;

  // Neat-line border, like the edge of a map.
  const band = (inset: number, lw: number, r: number) => {
    g.lineWidth = lw;
    rrect(g, 0, 0, W - inset * 2, H - inset * 2, r);
    g.stroke();
  };
  band(0.036, 0.0065, 0.03);
  band(0.05, 0.0022, 0.02);
  band(0.072, 0.0022, 0.012);
  const seg = (x0: number, y0: number, x1: number, y1: number, n: number) => {
    for (let i = 0; i < n; i += 2) line(g, 0.0125, x0 + ((x1 - x0) * (i + 0.18)) / n, y0 + ((y1 - y0) * (i + 0.18)) / n, x0 + ((x1 - x0) * (i + 0.82)) / n, y0 + ((y1 - y0) * (i + 0.82)) / n);
  };
  g.lineCap = 'butt';
  const ex = W / 2 - 0.061, ey = H / 2 - 0.061;
  seg(-ex + 0.03, -ey, ex - 0.03, -ey, 41);
  seg(-ex + 0.03, ey, ex - 0.03, ey, 41);
  seg(-ex, -ey + 0.03, -ex, ey - 0.03, 77);
  seg(ex, -ey + 0.03, ex, ey - 0.03, 77);
  g.lineCap = 'round';
  const fx = W / 2 - 0.085, fy = H / 2 - 0.085;
  g.lineWidth = 0.004;
  rrect(g, 0, 0, fx * 2, fy * 2, 0.006);
  g.stroke();
  g.save();
  g.beginPath();
  g.rect(-fx, -fy, fx * 2, fy * 2);
  g.clip();

  const half = () => {
    for (const s of [-1, 1]) {
      // Quarter suns in the corners.
      const x = s * fx, y = -fy;
      ring(g, x, y, 0.066, 0.004);
      ring(g, x, y, 0.052, 0.002);
      disc(g, x, y, 0.03);
      for (let i = 0; i <= 24; i++) {
        const a = Math.PI / 2 + s * (i / 24) * (Math.PI / 2);
        const e = i % 2 ? 0.112 : 0.158;
        line(g, i % 2 ? 0.0022 : 0.0034, x + Math.cos(a) * 0.078, y + Math.sin(a) * 0.078, x + Math.cos(a) * e, y + Math.sin(a) * e);
      }
      ring(g, x, y, 0.176, 0.002);
      ring(g, x, y, 0.186, 0.004);
    }
    // Phases of the moon on an arc.
    const cy = -0.02, ar = 0.545;
    ring(g, 0, cy, ar, 0.0022, Math.PI * 1.27, Math.PI * 1.73);
    for (let i = -2; i <= 2; i++) {
      const a = -Math.PI / 2 + i * 0.235, x = Math.cos(a) * ar, y = cy + Math.sin(a) * ar, r = i === 0 ? 0.034 : 0.026;
      clear(g, () => disc(g, x, y, r + 0.009));
      ring(g, x, y, r, 0.003);
      if (i === 0) disc(g, x, y, r * 0.74);
      else {
        // Crescent or gibbous: the lit half plus or minus a half ellipse.
        const sgn = Math.sign(i), k = Math.abs(i) === 1 ? -0.45 : 0.45, q = r * 0.84;
        g.beginPath();
        for (let j = 0; j <= 20; j++) {
          const b = -Math.PI / 2 + (j / 20) * Math.PI;
          g.lineTo(x - sgn * Math.cos(b) * q, y + Math.sin(b) * q);
        }
        for (let j = 20; j >= 0; j--) {
          const b = -Math.PI / 2 + (j / 20) * Math.PI;
          g.lineTo(x - sgn * Math.cos(b) * q * k, y + Math.sin(b) * q);
        }
        g.fill();
      }
    }
    star(g, 0, -0.672, 0.03, 8, 0.28);
    for (const s of [-1, 1]) {
      star(g, s * 0.095, -0.69, 0.013, 6, 0.4);
      star(g, s * 0.165, -0.722, 0.01, 6, 0.4);
      disc(g, s * 0.125, -0.655, 0.0035);
      disc(g, s * 0.055, -0.722, 0.003);
      disc(g, s * 0.215, -0.69, 0.003);
      star(g, s * 0.365, -0.405, 0.014, 6, 0.38);
      disc(g, s * 0.392, -0.45, 0.0035);
      disc(g, s * 0.33, -0.375, 0.003);
      disc(g, s * 0.392, -0.36, 0.0025);
    }
    // Outer sweep joining the wheel to the border.
    ring(g, 0, 0, 0.452, 0.002, Math.PI * 1.16, Math.PI * 1.84);
  };
  half();
  g.save();
  g.rotate(Math.PI);
  half();
  g.restore();

  // The wheel.
  clear(g, () => disc(g, 0, 0, 0.402));
  g.fillStyle = GREEN;
  g.globalAlpha = 0.5;
  disc(g, 0, 0, 0.4);
  g.globalAlpha = 1;
  g.fillStyle = g.strokeStyle = RED;
  ring(g, 0, 0, 0.4, 0.0075);
  ring(g, 0, 0, 0.386, 0.002);
  ring(g, 0, 0, 0.356, 0.003);
  ticks(g, 0, 0, 0.386, 0.373, 180, 0.0018, 5, 0.356);
  ring(g, 0, 0, 0.205, 0.003);
  ring(g, 0, 0, 0.194, 0.0018);
  const names = ['Leo', 'Cygnus', 'Scorpius', 'Taurus', 'Cassiopeia', 'Orion'];
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU;
    line(g, 0.002, Math.cos(a) * 0.205, Math.sin(a) * 0.205, Math.cos(a) * 0.356, Math.sin(a) * 0.356);
    const con = CONSTELLATIONS.find((k) => k.name === names[i % 6])!;
    g.save();
    g.rotate((i / 12) * TAU + Math.PI / 2);
    drawConstellation(g, con, 0, -0.281, 0.056, 0.0026, 0.0105);
    g.restore();
  }
  if (gold) {
    sunburst(g);
    // Enamel last, laid over the lines without touching them.
    g.fillStyle = g.strokeStyle = BLUE;
    ring(g, 0, 0, 0.371, 0.03);
    ring(g, 0, 0, 0.2805, 0.151);
    disc(g, 0, 0, 0.0605);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) disc(g, sx * fx, sy * fy, 0.181);
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) {
      const a = -Math.PI / 2 + i * 0.235;
      disc(g, s * Math.cos(a) * 0.545, s * (-0.02 + Math.sin(a) * 0.545), i ? 0.026 : 0.034);
    }
    g.restore();
    g.lineWidth = 0.02;
    rrect(g, 0, 0, W - 0.122, H - 0.122, 0.016);
    g.strokeStyle = BLUE;
    g.stroke();
    return c;
  }
  // Compass star: long and short rays, half of each ray hatched, as engravers do.
  const rays = (n: number, r0: number, r1: number, half0: number, off: number) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n) * TAU - Math.PI / 2;
      const ax = Math.cos(a), ay = Math.sin(a);
      const P = (d: number, s: number): [number, number] => [ax * d - ay * s, ay * d + ax * s];
      g.beginPath();
      g.moveTo(...P(r1, 0));
      g.lineTo(...P(r0, half0));
      g.lineTo(...P(r0, 0));
      g.closePath();
      g.fill();
      line(g, 0.0022, ...P(r1, 0), ...P(r0, -half0));
      for (let k = 1; k < 7; k++) line(g, 0.0013, ...P(r0 + ((r1 - r0) * k) / 8, 0), ...P(r0 + ((r1 - r0) * k) / 8, -half0 * (1 - k / 8)));
    }
  };
  rays(8, 0.066, 0.126, 0.02, 0.5);
  rays(8, 0.07, 0.184, 0.0235, 0);
  clear(g, () => disc(g, 0, 0, 0.066));
  ring(g, 0, 0, 0.064, 0.0042);
  ring(g, 0, 0, 0.055, 0.0016);
  // Two crescents, back to back, so the centre also survives being turned upside down.
  for (const s of [1, -1]) {
    g.save();
    g.scale(s, s);
    g.beginPath();
    g.arc(0, 0, 0.044, Math.PI * 0.62, Math.PI * 1.38);
    g.arc(-0.0135, 0, 0.0325, Math.PI * 1.3, Math.PI * 0.7, true);
    g.fill();
    g.restore();
  }
  star(g, 0, 0, 0.02, 8, 0.3);
  return c;
}

// ------------------------------------------------------------------ card face

const suitGlyph = (g: C, suit: Suit, x: number, y: number, s: number) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  if (suit === 'wands') {
    line(g, 0.24, -0.42, 0.78, 0.42, -0.72);
    disc(g, 0.46, -0.8, 0.2);
    disc(g, 0, -0.34, 0.13);
    disc(g, 0.3, 0.02, 0.13);
    disc(g, -0.36, 0.2, 0.13);
  } else if (suit === 'cups') {
    g.beginPath();
    g.moveTo(-0.62, -0.78);
    g.bezierCurveTo(-0.6, 0.12, -0.3, 0.2, 0, 0.22);
    g.bezierCurveTo(0.3, 0.2, 0.6, 0.12, 0.62, -0.78);
    g.closePath();
    g.fill();
    line(g, 0.18, 0, 0.2, 0, 0.72);
    line(g, 0.2, -0.36, 0.82, 0.36, 0.82);
  } else if (suit === 'swords') {
    line(g, 0.2, 0, -0.95, 0, 0.45);
    line(g, 0.17, -0.42, 0.42, 0.42, 0.42);
    line(g, 0.17, 0, 0.45, 0, 0.86);
    disc(g, 0, 0.92, 0.13);
  } else {
    ring(g, 0, 0, 0.82, 0.16);
    g.lineWidth = 0.1;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * 2 * TAU) / 5;
      g.lineTo(Math.cos(a) * 0.72, Math.sin(a) * 0.72);
    }
    g.stroke();
  }
  g.restore();
};

/** A moon, lit `k` of the way across (0 new … 1 full), from the left or the right. */
const moon = (g: C, x: number, y: number, r: number, k: number, side: number) => {
  ring(g, x, y, r, r * 0.16);
  g.beginPath();
  g.arc(x, y, r * 0.9, -Math.PI / 2, Math.PI / 2, side < 0);
  g.ellipse(x, y, r * 0.9 * Math.abs(1 - 2 * k), r * 0.9, 0, Math.PI / 2, -Math.PI / 2, (side < 0) !== k > 0.5 ? false : true);
  g.fill();
};

/** Frame measurements shared with the card shader. */
export const RIM = 0.0125;
export const BEAD = 0.0088;

/**
 * The frame around the picture. R = gold foil line-work, struck into the lacquer. The gilt rim, the
 * bead round the window and the engine-turning are true shapes in the shader.
 *
 * Numerals stand where they do on a tarot card: over the picture. Aces and courts carry their suit there.
 */
export function drawCardFace(card: CardInfo, w: number): HTMLCanvasElement {
  const h = Math.round((w * CARD_H) / CARD_W);
  const { c, g } = canvas(w, h);
  g.setTransform(w, 0, 0, w, w / 2, h / 2);
  g.strokeStyle = g.fillStyle = RED;
  const W = CARD_W, H = CARD_H, win = windowFor(card), titled = hasTitle(card);
  const wr = win.x + win.w / 2, wt = -(win.y + win.h / 2), wb = -(win.y - win.h / 2);
  const foot = titled ? -(TITLE_STRIP.y - TITLE_STRIP.h / 2) : wb;

  // One hairline inside the rim, all the way round.
  const inset = RIM + 0.0075;
  g.lineWidth = 0.0023;
  rrect(g, 0, 0, W - inset * 2, H - inset * 2, 0.036);
  g.stroke();

  // The limb: a graduated scale down both sides, as on an astrolabe, with a star at each tenth part.
  const x0 = wr + BEAD + 0.0055, x1 = W / 2 - inset - 0.0065, y0 = wt + 0.03, y1 = foot - 0.03, n = 180;
  for (const s of [-1, 1]) {
    line(g, 0.0015, s * x1, y0, s * x1, y1);
    for (let i = 0; i <= n; i++) {
      const y = y0 + ((y1 - y0) * i) / n;
      if (i % 18 === 0 && i > 0 && i < n) {
        star(g, s * (x0 + 0.0125), y, 0.0125, 4, 0.26);
        continue;
      }
      if (Math.min(i % 18, 18 - (i % 18)) < 2 && i > 1 && i < n - 1) continue;
      const len = i % 9 === 0 ? 0.021 : i % 3 === 0 ? 0.0125 : 0.0068;
      line(g, i % 9 === 0 ? 0.0021 : 0.0013, s * x1, y, s * (x1 - len), y);
    }
  }

  // Corners: a compass star where the lines meet, each in its own small clearing.
  const cx = W / 2 - inset - 0.0285, cyT = -(H / 2 - inset - 0.0285);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    if (titled && sy > 0) { // no room beside the name plate for more than a small star
      star(g, sx * (x0 + x1) / 2, foot - 0.006, 0.0135, 4, 0.26);
      continue;
    }
    const x = sx * cx, y = sy > 0 ? -cyT : cyT;
    star(g, x, y, 0.0235, 8, 0.27);
    ring(g, x, y, 0.0275, 0.0017);
  }

  // Over the picture: numeral or suit, between the waxing and the waning moon.
  const top = -(H / 2 - inset), head = (top + (wt - BEAD)) / 2, gap = wt - BEAD - top;
  let half = 0.03;
  if (card.numeral) {
    type(g, SC, gap * 0.98, 0, head + gap * 0.3, () => {
      const t = [...card.numeral].reduce((a, ch) => a + g.measureText(ch).width, 0) + 7 * (card.numeral.length - 1);
      half = (t / 2 / 100) * gap * 0.98;
      spaced(g, card.numeral, 0, 0, 7);
    });
  } else if (card.suit) {
    suitGlyph(g, card.suit, 0, head, gap * 0.4);
    half = gap * 0.36;
  }
  const flank = (y: number, from: number, moons: boolean) => {
    for (const s of [-1, 1]) {
      const a = from + 0.03, b = cx - 0.045;
      star(g, s * a, y, 0.0105, 4, 0.28);
      line(g, 0.0019, s * (a + 0.017), y, s * (b - 0.016), y);
      disc(g, s * b, y, 0.0032);
      if (moons) [0.86, 0.5, 0.16].forEach((k, i) => {
        const x = s * (a + (b - a) * (0.3 + i * 0.2)), r = 0.0125 - i * 0.0012;
        clear(g, () => { g.beginPath(); g.arc(x, y, r + 0.006, 0, TAU); g.fill(); });
        g.fillStyle = RED;
        moon(g, x, y, r, k, -s);
      });
    }
  };
  flank(head, half, true);

  if (!titled) {
    // The foot mirrors the head, with the suit in the middle.
    if (card.suit) suitGlyph(g, card.suit, 0, -head, gap * 0.42);
    flank(-head, gap * 0.36, false);
    return c;
  }

  // The name, set in letterpress small capitals and run out to the edges with a rule and a star.
  const ty = -TITLE_STRIP.y, room = TITLE_STRIP.w - 0.1;
  let size = 0.092, wide = 0;
  const gapOf = (px: number) => px * 0.075;
  type(g, SC, size, 0, 0, () => { wide = ([...card.name].reduce((a, ch) => a + g.measureText(ch).width, 0) + gapOf(100) * (card.name.length - 1)) / 100; });
  size = Math.min(size, room / wide);
  type(g, SC, size, 0, ty + size * 0.255, () => spaced(g, card.name, 0, 0, gapOf(100)));
  const e = (wide * size) / 2, out = TITLE_STRIP.w / 2 - 0.024;
  if (out - e > 0.06) for (const s of [-1, 1]) {
    star(g, s * (e + 0.032), ty, 0.0115, 4, 0.26);
    if (out - e > 0.1) {
      line(g, 0.0021, s * (e + 0.052), ty, s * (out - 0.014), ty);
      disc(g, s * out, ty, 0.0034);
    }
  }
  // A hairline inside the plate.
  g.lineWidth = 0.0017;
  rrect(g, 0, ty, TITLE_STRIP.w - 0.018, TITLE_STRIP.h - 0.018, 0.006);
  g.stroke();
  return c;
}
