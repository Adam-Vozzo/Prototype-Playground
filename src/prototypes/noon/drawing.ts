/**
 * The map, which is also what you take home: your own walk as a painting. Bare
 * paper is land you have not been to. Where you have walked, the paper is
 * painted in the colours of the hour, in cut shapes that never change, so the
 * picture fills in like something being uncovered.
 *
 * One painter does both the panel (three flat strips, or six on a phone) and
 * the print (three rings, because the world is one).
 */
import { h } from '../../lib/dom';
import { MOMENTS, momentById } from './moments';
import { paletteCss, type Role } from './palette';
import { PLACES } from './places';
import type { Save } from './save';
import { NORTH, ROUND, SOUTH, wordClock } from './time';

export interface Drawing {
  /** Goes inside the map panel. */
  el: HTMLElement;
  /** Redraw from the save. Called when the panel opens, and at the end. */
  draw(save: Save, at: { day: number; x: number; z: number; yaw: number }): void;
  /** The finished picture as a PNG, for keeping. */
  png(save: Save): Promise<Blob>;
}

type G = CanvasRenderingContext2D;
type XY = [number, number];
const PAPER = '#f7efdd', BLANK = '#ece2cb', PENCIL = '#cbbd9f', INK = '#1d2a5e', GOLD = '#e9a51f', SOFT = '#5d5f7d';
const FONT = 'Jost, "Century Gothic", Futura, system-ui, sans-serif';
const DAYS = ['Yesterday', 'Today', 'Tomorrow'];
const wide = SOUTH - NORTH;

const hash = (a: number, b: number, c = 0) => {
  let n = Math.imul(a + 71, 374761393) ^ Math.imul(b + 13, 668265263) ^ Math.imul(c + 5, 2147483629);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

/** One stretch of one day on the page. */
interface Band {
  day: number;
  x0: number;
  x1: number;
  at(x: number, z: number): XY;
  /** Trace the outline of the band. */
  edge(g: G): void;
  /** Pixels per metre along the day: sets how much a step uncovers. */
  k: number;
  sign: number;
  /** Where to put a mark so that it stays whole. */
  spot(x: number, z: number): XY;
}

const ringBand = (day: number, cx: number, cy: number, r0: number, w: number, sign: number): Band => ({
  day, x0: 0, x1: ROUND, k: ((r0 + w / 2) * Math.PI * 2) / ROUND, sign,
  spot(x, z) {
    return this.at(x, z);
  },
  at(x, z) {
    const a = (x / ROUND) * Math.PI * 2 - Math.PI, r = r0 + ((SOUTH - z) / wide) * w;
    return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  },
  edge(g) {
    g.moveTo(cx + r0 + w, cy);
    g.arc(cx, cy, r0 + w, 0, Math.PI * 2);
    g.moveTo(cx + r0, cy);
    g.arc(cx, cy, r0, 0, Math.PI * 2, true);
  },
});
const flatBand = (day: number, x0: number, x1: number, px: number, py: number, w: number, hgt: number): Band => ({
  day, x0, x1, k: w / (x1 - x0), sign: 14,
  at: (x, z) => [px + ((x - x0) / (x1 - x0)) * w, py + ((z - NORTH) / wide) * hgt],
  spot: (x, z) => [Math.min(px + w - 19, Math.max(px + 19, px + ((x - x0) / (x1 - x0)) * w)), Math.min(py + hgt - 19, Math.max(py + 19, py + ((z - NORTH) / wide) * hgt))],
  edge: (g) => g.rect(px, py, w, hgt),
});

// ---------------------------------------------------------------- the colour fields
const CHOICE: Role[][] = [
  ['mid', 'gB', 'deep', 'bnc', 'zen', 'hor', 'gB', 'amb', 'mid'],
  ['gB', 'gC', 'mid', 'gB', 'hor', 'gC', 'zen', 'amb', 'gB', 'sun'],
  ['gA', 'gB', 'gC', 'zen', 'gA', 'hor', 'mid', 'gB', 'amb'],
];
const COL = 50, ROW = 80;
/** Corner of a colour field, a little off true. */
const corner = (day: number, i: number, j: number): XY => [i * COL + (i % 2 ? (hash(i, j, day) - 0.5) * 34 : (hash(i, j, day + 9) - 0.5) * 10), NORTH + j * ROW + (j > 0 && j < 10 ? (hash(j, i, day + 3) - 0.5) * 44 : 0)];

function paintFields(g: G, b: Band) {
  const { day } = b, poly = (pts: XY[]) => {
    g.beginPath();
    pts.forEach(([x, z], n) => {
      const [px, py] = b.at(x, z);
      if (n) g.lineTo(px, py);
      else g.moveTo(px, py);
    });
    g.closePath();
  };
  const role = (n: number, x: number) => {
    // There is no sunlight at night to paint with, so take the horizon instead of black.
    const r = CHOICE[day][n % CHOICE[day].length], dark = x < 560 || x > 1900;
    return paletteCss(day, dark && r === 'sun' ? 'hor' : r, x / 100);
  };
  for (let i = Math.floor(b.x0 / COL) - 1; i * COL < b.x1 + COL; i++) {
    for (let j = 0; j < 10; j++) {
      const A = corner(day, i, j), B = corner(day, i + 1, j), C = corner(day, i + 1, j + 1), D = corner(day, i, j + 1);
      const x = Math.min(ROUND - 1, Math.max(1, (i + 0.5) * COL)), pick = Math.floor(hash(i, j, 40 + day) * 9.99);
      g.fillStyle = g.strokeStyle = role(pick, x);
      g.lineWidth = 0.8;
      poly([A, B, C, D]);
      g.fill();
      g.stroke();
      // Some fields hold one plain figure.
      const f = hash(i, j, 77 + day), [mx, mz] = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
      g.fillStyle = g.strokeStyle = role(pick + 2 + Math.floor(f * 50) % 4, x);
      if (f < 0.12) {
        const [cx, cz] = f < 0.06 ? A : C, s = f < 0.06 ? 1 : -1, pts: XY[] = [[cx, cz]];
        for (let n = 0; n <= 12; n++) pts.push([cx + s * Math.cos((n / 12) * Math.PI * 0.5) * COL * 0.95, cz + s * Math.sin((n / 12) * Math.PI * 0.5) * ROW * 0.8]);
        poly(pts);
        g.fill();
      } else if (f < 0.24) {
        poly(f < 0.18 ? [A, B, D] : [B, C, D]);
        g.fill();
      } else if (f < 0.31) {
        g.lineWidth = Math.max(1, 5 * b.k);
        for (let n = 1; n < 5; n++) {
          const t = n / 5, l = (p: XY, q: XY): XY => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], p = l(A, D), q = l(B, C);
          g.beginPath();
          g.moveTo(...b.at(...p));
          g.lineTo(...b.at(...q));
          g.stroke();
        }
      } else if (f < 0.36) {
        const [px, py] = b.at(mx, mz);
        g.beginPath();
        g.arc(px, py, Math.max(2, 15 * b.k), 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  // Stars at night, ruled lines on the hours.
  for (let i = 0; i < 520; i++) {
    const x = hash(i, 1, day) * ROUND, hour = x / 100;
    if ((hour > 4.4 && hour < 20) || x < b.x0 || x > b.x1) continue;
    const [px, py] = b.at(x, NORTH + hash(i, 2, day) * wide);
    g.fillStyle = paletteCss(day, 'ink', hour);
    g.globalAlpha = 0.35 + 0.6 * hash(i, 3);
    g.beginPath();
    g.arc(px, py, 0.6 + 1.1 * hash(i, 4) ** 3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

function hourLines(g: G, b: Band, color: string | null, alpha: number) {
  g.globalAlpha = alpha;
  for (let i = Math.ceil(b.x0 / 100); i * 100 <= b.x1; i++) {
    g.strokeStyle = color ?? paletteCss(b.day, 'ink', Math.min(23.9, Math.max(0.1, i)));
    g.lineWidth = i % 6 ? 0.8 : 1.5;
    g.beginPath();
    g.moveTo(...b.at(i * 100, NORTH));
    g.lineTo(...b.at(i * 100, SOUTH));
    g.stroke();
  }
  g.globalAlpha = 1;
}

/** Cut the shape of everywhere within reach of a walk. */
function cutWalk(g: G, b: Band, walks: number[][], reach: number, extra: { x: number; z: number; r: number }[]) {
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';
  g.lineJoin = g.lineCap = 'round';
  const blob = (x: number, z: number, r: number, seed: number) => {
    const [px, py] = b.at(x, z);
    g.beginPath();
    for (let n = 0; n < 9; n++) {
      const a = (n / 9) * Math.PI * 2 + hash(seed, 1) * 6, q = r * (0.82 + 0.42 * hash(seed, n, 3));
      if (n) g.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q);
      else g.moveTo(px + Math.cos(a) * q, py + Math.sin(a) * q);
    }
    g.fill();
  };
  const px = Math.max(7, reach * b.k);
  for (const seg of walks) {
    trace(g, b, seg);
    g.lineWidth = px * 1.7;
    g.stroke();
    let far = 1e9;
    for (let i = 0; i < seg.length; i += 2) {
      far += i ? Math.hypot(seg[i] - seg[i - 2], seg[i + 1] - seg[i - 1]) : 0;
      if (far < reach * 0.8) continue;
      far = 0;
      blob(seg[i], seg[i + 1], px, Math.round(seg[i] / 7) * 31 + Math.round(seg[i + 1] / 7));
    }
  }
  for (const e of extra) blob(e.x, e.z, Math.max(px, e.r * b.k), Math.round(e.x));
}
function trace(g: G, b: Band, seg: number[]) {
  g.beginPath();
  for (let i = 0; i < seg.length; i += 2) {
    // Follow the curve of a ring between far-apart points.
    const x = seg[i], z = seg[i + 1], ox = i ? seg[i - 2] : x, oz = i ? seg[i - 1] : z, n = Math.max(1, Math.ceil(Math.abs(x - ox) / 40));
    for (let k = i ? 1 : n; k <= n; k++) {
      const [px, py] = b.at(ox + ((x - ox) * k) / n, oz + ((z - oz) * k) / n);
      if (!i) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
  }
  if (seg.length === 2) {
    const [px, py] = b.at(seg[0], seg[1]);
    g.lineTo(px + 0.1, py);
  }
}
/** The line itself: ink, with a light edge so it reads on anything. */
function drawWalk(g: G, b: Band, walks: number[][], w: number) {
  g.lineJoin = g.lineCap = 'round';
  for (const [color, alpha, width] of [[PAPER, 0.6, w * 2.7], [INK, 1, w]] as const) {
    g.strokeStyle = color;
    g.globalAlpha = alpha;
    g.lineWidth = width;
    for (const seg of walks) {
      trace(g, b, seg);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------- signs
const line = (g: G, ...p: number[]) => {
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
};
const ring = (g: G, x: number, y: number, r: number, a = 0, b = Math.PI * 2) => {
  g.beginPath();
  g.arc(x, y, r, a, b);
  g.stroke();
};
const dot = (g: G, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
const block = (g: G, x: number, y: number, w: number, hgt: number, a = 0) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillRect(-w / 2, -hgt / 2, w, hgt);
  g.restore();
};
/** Each drawn in a unit circle, y down. */
const SIGNS: Record<string, (g: G) => void> = {
  midnight: (g) => { g.beginPath(); g.arc(0, 0, 0.62, Math.PI / 2, -Math.PI / 2); g.fill(); ring(g, 0, 0, 0.62); },
  voice: (g) => { dot(g, -0.42, 0, 0.13); for (const r of [0.38, 0.66, 0.94]) ring(g, -0.42, 0, r, -0.75, 0.75); },
  nowhere: (g) => g.strokeRect(-0.2, -0.2, 0.4, 0.4),
  far: (g) => { for (let i = 0; i < 5; i++) line(g, -0.12 - i * 0.14, 0.46 - i * 0.26, 0.12 + i * 0.14, 0.46 - i * 0.26); dot(g, 0, 0.7, 0.1); },
  sleeper: (g) => { g.beginPath(); g.arc(0, 0.22, 0.6, Math.PI, 0); g.fill(); line(g, -0.8, 0.36, 0.8, 0.36); },
  orchard: (g) => { for (const [x, y] of [[-0.46, -0.12], [0, -0.36], [0.46, -0.12]]) { dot(g, x, y, 0.2); line(g, x, y, x, 0.56); } },
  curtain: (g) => { for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 0.27, -0.6); g.bezierCurveTo(i * 0.27 + 0.2, -0.2, i * 0.27 - 0.2, 0.2, i * 0.27, 0.6); g.stroke(); } },
  stair: (g) => line(g, -0.62, 0.5, -0.31, 0.5, -0.31, 0.17, 0, 0.17, 0, -0.17, 0.31, -0.17, 0.31, -0.5, 0.62, -0.5),
  table: (g) => { line(g, -0.75, -0.12, 0.75, -0.12); line(g, -0.55, -0.12, -0.55, 0.45); line(g, 0.55, -0.12, 0.55, 0.45); },
  dial: (g) => { line(g, 0, 0.35, 0, -0.68); block(g, 0, 0.42, 0.5, 0.12); line(g, 0, 0.35, 0.6, 0.05); },
  vase: (g) => { g.beginPath(); g.moveTo(-0.2, -0.6); g.lineTo(-0.14, -0.3); g.quadraticCurveTo(-0.6, 0.05, -0.2, 0.6); g.lineTo(0.2, 0.6); g.quadraticCurveTo(0.6, 0.05, 0.14, -0.3); g.lineTo(0.2, -0.6); g.stroke(); },
  parts: (g) => { block(g, -0.36, -0.3, 0.36, 0.36, 0.3); block(g, 0.34, -0.36, 0.26, 0.26, -0.5); block(g, 0.28, 0.32, 0.42, 0.42, 0.12); block(g, -0.36, 0.42, 0.2, 0.2, 0.7); },
  arcade: (g) => { for (const x of [-0.5, 0, 0.5]) { ring(g, x, -0.05, 0.22, Math.PI, 0); line(g, x - 0.22, -0.05, x - 0.22, 0.5); line(g, x + 0.22, -0.05, x + 0.22, 0.5); } },
  well: (g) => { ring(g, 0, 0, 0.66); ring(g, 0, 0, 0.42); dot(g, 0, 0, 0.17); },
  spire: (g) => { g.beginPath(); g.moveTo(-0.13, 0.62); g.lineTo(0, -0.78); g.lineTo(0.13, 0.62); g.fill(); line(g, 0.1, 0.62, 0.78, 0.36); },
  crowd: (g) => { [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].forEach((x, i) => line(g, x, 0.55, x, -[0.2, 0.55, 0.35, 0.68, 0.28, 0.45][i])); },
  theatre: (g) => { g.strokeRect(-0.6, -0.52, 1.2, 0.86); dot(g, 0, 0.62, 0.11); dot(g, 0.22, -0.2, 0.14); },
  ship: (g) => { g.beginPath(); g.moveTo(-0.7, 0.1); g.lineTo(0.7, 0.1); g.lineTo(0.4, 0.52); g.lineTo(-0.4, 0.52); g.closePath(); g.fill(); line(g, 0, 0, 0, -0.66, 0.44, -0.12, 0, -0.12); },
  light: (g) => { line(g, -0.26, 0.6, -0.14, -0.2, 0.14, -0.2, 0.26, 0.6); dot(g, 0, -0.44, 0.15); line(g, 0.3, -0.5, 0.74, -0.66); line(g, 0.3, -0.38, 0.74, -0.22); },
  egg: (g) => { g.beginPath(); g.ellipse(0, 0, 0.42, 0.58, 0, 0, 7); g.stroke(); line(g, -0.4, 0.06, -0.16, -0.12, 0.02, 0.1, 0.2, -0.1, 0.4, 0.06); },
  level: (g) => { line(g, -0.66, 0.34, 0.66, 0.34); for (const x of [-0.5, -0.17, 0.17, 0.5]) line(g, x, 0.34, x, -0.2); line(g, -0.66, -0.36, 0.66, -0.36); },
  harp: (g) => { line(g, -0.5, 0.6, -0.5, -0.6, 0.6, 0.6, -0.5, 0.6); line(g, -0.22, 0.6, -0.22, -0.3); line(g, 0.08, 0.6, 0.08, 0.02); },
  balance: (g) => { dot(g, 0, -0.26, 0.36); line(g, -0.12, 0.62, 0, 0.12, 0.12, 0.62); },
  fold: (g) => line(g, -0.68, 0.5, 0.16, 0.5, 0.42, 0.24, 0.42, -0.62),
  moon: (g) => { g.beginPath(); g.arc(0, 0, 0.6, 0.9, 5.4); g.arc(0.34, 0, 0.46, 4.9, 1.38, true); g.fill(); },
  room: (g) => { line(g, -0.55, 0.52, -0.55, -0.1, 0, -0.58, 0.55, -0.1, 0.55, 0.52, -0.55, 0.52); dot(g, 0, 0.14, 0.13); },
  ladder: (g) => { for (let i = 0; i < 5; i++) line(g, -0.62 + i * 0.26, 0.56 - i * 0.28, -0.34 + i * 0.26, 0.56 - i * 0.28); },
  follower: (g) => { line(g, -0.26, -0.6, -0.26, 0.58); line(g, -0.26, 0.06, 0.3, 0.06, 0.3, 0.58); },
  half: (g) => { g.strokeRect(-0.34, -0.62, 0.68, 1.24); block(g, 0.17, 0, 0.34, 1.24); },
};
/** Anything without its own: three strokes chosen by its name, always the same three. */
function anySign(id: string): (g: G) => void {
  const s = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) | 0, q = (n: number) => hash(s, n);
  return (g) => {
    if (q(1) < 0.5) ring(g, (q(2) - 0.5) * 0.5, (q(3) - 0.5) * 0.5, 0.26 + q(4) * 0.2, q(5) * 6, q(5) * 6 + 3.1 + q(6) * 3);
    else line(g, -0.4, 0.45, (q(2) - 0.5) * 0.5, -0.55, 0.4, 0.45);
    line(g, -0.62, (q(7) - 0.5) * 0.9, 0.62, (q(8) - 0.5) * 0.9);
    dot(g, (q(9) - 0.5) * 0.9, (q(10) - 0.5) * 0.9, 0.12);
  };
}
function stamp(g: G, id: string, x: number, y: number, r: number, found: boolean) {
  g.save();
  g.translate(x, y);
  g.fillStyle = found ? GOLD : PAPER;
  dot(g, 0, 0, r);
  if (found) {
    g.strokeStyle = GOLD;
    g.lineWidth = Math.max(1.4, r * 0.1);
    ring(g, 0, 0, r * 1.32);
  } else {
    g.strokeStyle = INK;
    g.lineWidth = 1;
    ring(g, 0, 0, r);
  }
  g.scale(r * 0.84, r * 0.84);
  g.fillStyle = g.strokeStyle = INK;
  g.lineWidth = 0.13;
  g.lineCap = g.lineJoin = 'round';
  (SIGNS[id] ?? SIGNS[id.split('-')[0]] ?? anySign(id))(g);
  g.restore();
}

// ---------------------------------------------------------------- one band, start to finish
interface Look { reach: number; line: number }
const homeDay = (id: string) => {
  const d = momentById.get(id)?.day;
  return d === 'any' || d === undefined ? 1 : d;
};
/** Everything known about a place on a day: reached there, and what was found there. */
function signsOn(save: Save, day: number) {
  const found = new Set(save.found.map((f) => f.id));
  return PLACES.filter((p) => p.name && p.id !== 'after' && (save.seen.includes(`${day}:${p.id}`) || (found.has(p.id) && homeDay(p.id) === day))).map((p) => ({ p, found: found.has(p.id) }));
}

function paintBand(g: G, layer: HTMLCanvasElement, b: Band, save: Save, look: Look) {
  const { width, height } = g.canvas, l = layer.getContext('2d')!, t = g.getTransform();
  const walks = save.walks[b.day] ?? [], places = signsOn(save, b.day);
  const discs = (day: number) => PLACES.filter((p) => save.seen.includes(`${day}:${p.id}`)).map((p) => ({ x: p.x, z: p.z, r: p.r * 0.9 }));
  g.save();
  g.beginPath();
  b.edge(g);
  g.clip('evenodd');
  g.fillStyle = b.day === 2 ? '#e2d8c4' : BLANK;
  g.fillRect(-1e4, -1e4, 2e4, 2e4);
  if (b.day !== 2) hourLines(g, b, PENCIL, 1);
  const layIn = (paths: number[][], reach: number, extra: { x: number; z: number; r: number }[], paint: () => void, alpha: number) => {
    l.setTransform(1, 0, 0, 1, 0, 0);
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, width, height);
    l.setTransform(t);
    cutWalk(l, b, paths, reach, extra);
    l.globalCompositeOperation = 'source-atop';
    paint();
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = alpha;
    g.drawImage(layer, 0, 0);
    g.restore();
  };
  const fields = () => {
    paintFields(l, b);
    hourLines(l, b, null, 0.42);
  };
  if (b.day === 2 && save.walks[1].length) {
    // Tomorrow's land is today's walk: pale until you have been there.
    layIn(save.walks[1], look.reach * 0.62, discs(1), () => {
      l.fillStyle = PAPER;
      l.fillRect(-1e4, -1e4, 2e4, 2e4);
      l.globalAlpha = 0.34;
      fields();
      l.globalAlpha = 1;
      hourLines(l, b, PENCIL, 1);
    }, 1);
  }
  if (walks.length || places.length) layIn(walks, b.day === 2 ? look.reach * 0.62 : look.reach, discs(b.day), fields, 1);
  drawWalk(g, b, walks, look.line);
  g.restore();
  g.save();
  g.beginPath();
  b.edge(g);
  g.lineWidth = 1.2;
  g.strokeStyle = INK;
  g.stroke();
  g.restore();
  for (const { p, found } of places) {
    if (p.x < b.x0 || (p.x >= b.x1 && b.x1 < ROUND)) continue;
    const [x, y] = b.spot(p.x, p.z);
    stamp(g, p.id, x, y, found ? b.sign * 1.08 : b.sign * 0.86, found && homeDay(p.id) === b.day);
  }
}

/** The whole world as it is: three rings round one midday. R is the outer edge of tomorrow. */
function paintRings(g: G, layer: HTMLCanvasElement, cx: number, cy: number, R: number, save: Save) {
  const u = R / 640;
  // Spokes for the hours run past the rings, like the rays of a chart.
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 - Math.PI, s = Math.sin(a), k = -Math.cos(a), out = (i % 6 ? 682 : 700) * u;
    g.strokeStyle = INK;
    g.lineWidth = (i % 6 ? 1.2 : 2.6) * Math.max(0.6, u);
    line(g, cx + s * 648 * u, cy + k * 648 * u, cx + s * out, cy + k * out);
  }
  const bands = [[128, 150], [296, 176], [490, 150]].map(([r0, w], d) => ringBand(d, cx, cy, r0 * u, w * u, Math.max(9, 19 * u)));
  for (const b of bands) paintBand(g, layer, b, save, { reach: 62, line: Math.max(1, 2.4 * u) });
  // What is still to be found is an empty circle, at its hour and on its day.
  for (const m of MOMENTS) {
    if (save.found.some((f) => f.id === m.id)) continue;
    const day = homeDay(m.id), p = PLACES.find((q) => q.id === m.id), b = bands[day], met = p && save.seen.includes(`${day}:${m.id}`);
    const [x, y] = b.spot(met ? p.x : m.hour * 100, met ? p.z : 0), r = b.sign * (met ? 1.34 : 0.92);
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    if (!met) {
      g.globalAlpha = 0.72;
      g.fillStyle = PAPER;
      g.fill();
      g.globalAlpha = 1;
    }
    g.setLineDash([r * 0.42, r * 0.36]);
    g.lineWidth = Math.max(1, 2.2 * u);
    g.strokeStyle = INK;
    g.stroke();
    g.restore();
  }
  // In the middle, a day cut in two: noon above, night below.
  g.fillStyle = paletteCss(1, 'mid', 12);
  g.beginPath();
  g.arc(cx, cy, 96 * u, Math.PI, 0);
  g.fill();
  g.fillStyle = INK;
  g.beginPath();
  g.arc(cx, cy, 96 * u, 0, Math.PI);
  g.fill();
  g.fillStyle = PAPER;
  dot(g, cx, cy, 15 * u);
}

// ---------------------------------------------------------------- the panel
export function createDrawing(signal: AbortSignal, go: (momentId: string) => void): Drawing {
  const canvas = h('canvas', { class: 'nn-d-paper', role: 'img' });
  const over = h('div', { class: 'nn-d-over' });
  const sheet = h('div', { class: 'nn-d-sheet' }, canvas, over);
  const list = h('div', { class: 'nn-d-list' });
  const el = h('div', { class: 'nn-d' }, sheet, h('section', { class: 'nn-d-go', 'aria-label': 'Go back to a moment' }, list));
  const layer = document.createElement('canvas');
  let last: [Save, { day: number; x: number; z: number; yaw: number }] | null = null, shown = '', fresh = true;

  const goButton = (id: string, cls: string, ...inside: (Node | string)[]) => {
    const m = momentById.get(id)!;
    const b = h('button', { type: 'button', class: cls, 'aria-label': `Go back to ${m.name}, ${wordClock(m.hour)}` }, ...inside);
    b.addEventListener('click', () => go(id), { signal });
    return b;
  };

  function lay() {
    if (!last || !el.isConnected) return;
    const [save, at] = last;
    const box = el.parentElement!.getBoundingClientRect();
    if (el.closest('.nn-end')) {
      // Held sideways, it has the whole height of the screen, beside the words.
      const beside = matchMedia('(max-height: 480px) and (orientation: landscape)').matches;
      const S = beside ? Math.max(230, box.height - 40) : Math.min(el.clientWidth, Math.max(300, innerHeight * 0.54)), dpr = Math.min(3, devicePixelRatio || 1);
      sheet.style.width = sheet.style.height = `${S}px`;
      canvas.width = canvas.height = layer.width = layer.height = Math.round(S * dpr);
      const g = canvas.getContext('2d')!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintRings(g, layer, S / 2, S / 2, S * 0.455, save);
      over.replaceChildren();
      label(save);
      return;
    }
    const phone = el.clientWidth < 620, W0 = el.clientWidth;
    if (!W0) return;
    const TOP = 26, FOOT = 20, GAP = 10, rows = phone ? 2 : 1;
    let W = W0, H: number;
    if (phone) H = W * 0.46;
    else {
      const below = el.querySelector<HTMLElement>('.nn-ask')?.offsetHeight ?? 0;
      const room = Math.max(300, (el.closest('.nn-map') ? box.height - 170 - (below ? below + 12 : 0) : innerHeight * 0.62) - 3 * (TOP + FOOT + GAP));
      H = Math.min(W / 3.4, Math.max(104, room / 3));
      W = Math.min(W, H * 7);
    }
    const bands: Band[] = [], heads: { day: number; y: number }[] = [];
    let y = 0;
    for (let d = 0; d < 3; d++) {
      heads.push({ day: d, y });
      y += TOP;
      // On a phone, a day nobody has walked yet stays one thin strip.
      const blank = phone && !save.walks[d].length && !(d === 2 && save.walks[1].length > 0), n = blank ? 1 : rows, hh = blank ? H * 0.42 : H;
      for (let r = 0; r < n; r++) {
        bands.push(flatBand(d, (ROUND / n) * r, (ROUND / n) * (r + 1), 1, y, W - 2, hh));
        y += hh + FOOT;
      }
      y += GAP;
    }
    const total = Math.ceil(y - GAP), dpr = Math.min(3, devicePixelRatio || 1);
    sheet.style.width = `${W}px`;
    sheet.style.height = `${total}px`;
    canvas.width = layer.width = Math.round(W * dpr);
    canvas.height = layer.height = Math.round(total * dpr);
    const g = canvas.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const b of bands) paintBand(g, layer, b, save, { reach: 46, line: phone ? 1.4 : 1.6 });
    g.textBaseline = 'alphabetic';
    for (const q of heads) {
      g.fillStyle = INK;
      g.font = `500 18px ${FONT}`;
      g.textAlign = 'left';
      g.fillText(DAYS[q.day], 0, q.y + 18);
      const been = save.walks[q.day].length > 0;
      if (!been) {
        const w = g.measureText(DAYS[q.day]).width;
        g.fillStyle = SOFT;
        g.font = `400 15px ${FONT}`;
        const note = q.day === 2 ? 'Only where you walk today will be there' : 'Not been yet';
        g.fillText(w + 10 + g.measureText(note).width < W ? note : 'Made of today’s walk', w + 10, q.y + 18);
      }
    }
    g.fillStyle = SOFT;
    g.font = `400 13px ${FONT}`;
    for (const b of bands) {
      const step = phone && b.x1 - b.x0 < ROUND ? 2 : phone ? 6 : 3;
      for (let i = b.x0 / 100; i <= b.x1 / 100; i += step) {
        const [px] = b.at(i * 100, SOUTH), [, py] = b.at(0, SOUTH);
        g.textAlign = i === b.x0 / 100 ? 'left' : i === b.x1 / 100 ? 'right' : 'center';
        // On the narrowest phones the ends would run into their neighbours.
        const end = i === b.x0 / 100 || i === b.x1 / 100;
        if (!end && step === 2 && W < 340 && (i - step === b.x0 / 100 || i + step === b.x1 / 100)) continue;
        g.fillText(i % 24 === 0 ? 'midnight' : i === 12 ? 'noon' : String(i % 12), px, py + 15);
      }
    }

    // Things you can press, and you.
    over.replaceChildren();
    const taken: { x: number; y: number; w: number; h: number }[] = [];
    const clash = (r: { x: number; y: number; w: number; h: number }) => r.x < 0 || r.x + r.w > W || taken.some((q) => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y);
    const here = bands.find((b) => b.day === at.day && at.x >= b.x0 && (at.x < b.x1 || b.x1 === ROUND));
    if (here) {
      const [px, py] = here.spot(at.x, at.z);
      const pin = h('div', { class: 'nn-d-you' });
      pin.innerHTML = `<svg viewBox="-20 -20 40 40" width="40" height="40" aria-hidden="true"><circle r="17"/><path d="M0-13 8 9 0 4-8 9Z" transform="rotate(${((-at.yaw * 180) / Math.PI).toFixed(1)})"/></svg><span>You are here</span>`;
      pin.style.left = `${px}px`;
      pin.style.top = `${py}px`;
      if (px > W - 130) pin.classList.add('is-left');
      over.append(pin);
      if (fresh) el.scrollTop = Math.max(0, py - el.clientHeight * 0.45);
      fresh = false;
      taken.push(px > W - 130 ? { x: px - 122, y: py - 16, w: 142, h: 32 } : { x: px - 20, y: py - 16, w: 142, h: 32 });
    }
    const suns = save.found.map((f) => ({ f, m: momentById.get(f.id), p: PLACES.find((q) => q.id === f.id) })).filter((q) => q.m && q.p);
    const spots = suns.map((q) => {
      const b = bands.find((n) => n.day === homeDay(q.f.id) && q.p!.x >= n.x0 && (q.p!.x < n.x1 || n.x1 === ROUND))!;
      const [x, yy] = b.spot(q.p!.x, q.p!.z);
      return { ...q, x, y: yy };
    });
    for (const s of spots) taken.push({ x: s.x - 18, y: s.y - 18, w: 36, h: 36 });
    for (const q of heads) taken.push({ x: 0, y: q.y, w: 90, h: TOP - 2 });
    // Nor may a name cover the sign of a place you have only been to.
    for (const p of PLACES) for (const b of bands) {
      if (!save.seen.includes(`${b.day}:${p.id}`) || p.x < b.x0 || p.x >= b.x1 || spots.some((s) => s.f.id === p.id && homeDay(p.id) === b.day)) continue;
      const [x, yy] = b.spot(p.x, p.z), r = b.sign * 0.86;
      taken.push({ x: x - r, y: yy - r, w: r * 2, h: r * 2 });
    }
    g.font = `500 14px ${FONT}`;
    for (const s of spots) {
      const w = g.measureText(s.m!.name).width + 10;
      // Above or below, a name near the end of the day slides in to stay on the paper.
      const mid = Math.max(0, Math.min(W - w, s.x - w / 2));
      const sides = { right: { x: s.x + 20, y: s.y - 11 }, left: { x: s.x - 20 - w, y: s.y - 11 }, below: { x: mid, y: s.y + 19 }, above: { x: mid, y: s.y - 41 } };
      const side = (Object.keys(sides) as (keyof typeof sides)[]).find((k) => !clash({ ...sides[k], w, h: 22 }));
      if (side) taken.push({ ...sides[side], w, h: 22 });
      const name = h('span', {}, s.m!.name);
      if ((side === 'below' || side === 'above') && mid !== s.x - w / 2) {
        name.style.left = `${mid - s.x + 20}px`;
        name.style.transform = 'none';
      }
      const btn = goButton(s.f.id, `nn-d-sun ${side ? `is-${side}` : 'is-bare'}`, name);
      btn.style.left = `${s.x}px`;
      btn.style.top = `${s.y}px`;
      over.append(btn);
    }
    const key = save.found.map((f) => f.id).join();
    if (key !== shown || !list.childElementCount) {
      shown = key;
      const order = [...save.found].sort((a, b) => MOMENTS.findIndex((m) => m.id === a.id) - MOMENTS.findIndex((m) => m.id === b.id));
      if (order.length) list.replaceChildren(h('p', {}, 'Go back to'), ...order.map((f) => goButton(f.id, 'nn-btn nn-d-chip', h('i'), h('span', {}, momentById.get(f.id)!.name))));
      else list.replaceChildren(h('p', { class: 'nn-d-none' }, 'The paper fills in where you walk. Moments you find are marked in gold, and you can press them to go back.'));
    }
    label(save);
  }
  function label(save: Save) {
    const km = (save.metres / 1000).toFixed(1);
    canvas.setAttribute('aria-label', `A painted map of yesterday, today and tomorrow, midnight to midnight from left to right, north at the top. ${km} km walked, ${save.found.length} of ${MOMENTS.length} moments found.`);
  }
  const watch = new ResizeObserver(() => lay());
  watch.observe(el);
  signal.addEventListener('abort', () => watch.disconnect(), { once: true });

  // -------------------------------------------------------------- the print
  async function png(save: Save): Promise<Blob> {
    const c = document.createElement('canvas'), W = 2400, H = 1500, cx = 760, cy = H / 2;
    c.width = layer.width = W;
    c.height = layer.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = PAPER;
    g.fillRect(0, 0, W, H);
    paintRings(g, layer, cx, cy, 640, save);

    const x = 1590;
    g.fillStyle = INK;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.font = `500 168px ${FONT}`;
    (g as unknown as { letterSpacing: string }).letterSpacing = '-4px';
    g.fillText('Noon Is', x - 8, 262);
    g.fillText('a Place', x - 8, 412);
    (g as unknown as { letterSpacing: string }).letterSpacing = '0px';
    g.fillRect(x, 468, 690, 3);
    g.font = `400 46px ${FONT}`;
    g.fillText(`${(save.metres / 1000).toFixed(1)} km walked`, x, 540);
    g.fillText(`${save.found.length} of ${MOMENTS.length} moments found`, x, 600);
    const order = MOMENTS.filter((m) => save.found.some((f) => f.id === m.id));
    g.font = `400 32px ${FONT}`;
    order.forEach((m, i) => {
      const y = 700 + i * 54;
      stamp(g, m.id, x + 20, y - 11, 19, true);
      g.fillStyle = INK;
      g.fillText(m.name, x + 66, y);
      g.fillStyle = SOFT;
      g.textAlign = 'right';
      g.fillText(wordClock(m.hour), x + 690, y);
      g.textAlign = 'left';
    });
    g.fillStyle = SOFT;
    g.font = `400 26px ${FONT}`;
    g.fillText('Yesterday inside, tomorrow outside, noon at the top.', x, H - 66);
    return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
  }

  return {
    el,
    draw(save, at) {
      last = [save, at];
      fresh = true;
      lay();
    },
    png,
  };
}
