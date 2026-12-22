// The land behind slice 30: three planes of silhouette, drawn once per world. R, G and B hold one plane each,
// nearest in R, as 0 for open sky or a tone from 1 to 3.
import { fbm, hashText, noise, rng, unit, type Rng } from './rng.ts';
import type { BiomeId } from './world.ts';

export const FW = 1024;
export const FH = 540;

class Plane {
  d = new Uint8Array(FW * FH);
  box(x: number, y: number, w: number, h: number, t = 2) {
    const x0 = Math.max(0, Math.round(x));
    const x1 = Math.min(FW, Math.round(x + w));
    const y1 = Math.min(FH, Math.round(y + h));
    for (let j = Math.max(0, Math.round(y)); j < y1; j++) this.d.fill(t, j * FW + x0, j * FW + Math.max(x0, x1));
  }
  line(x0: number, y0: number, x1: number, y1: number, w = 1) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1));
    for (let i = 0; i <= n; i++) this.box(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, w, w);
  }
  /** A solid turned on a vertical axis. */
  turned(cx: number, y: number, h: number, r: (t: number) => number) {
    for (let j = 0; j < h; j++) {
      const q = Math.round(r(j / h));
      this.box(cx - q, y + j, q * 2 + 1, 1);
    }
  }
  /** Light the upper-left edges, so even the distance has form. */
  finish() {
    const s = this.d.slice();
    for (let y = 1; y < FH - 1; y++)
      for (let x = 1; x < FW - 1; x++) {
        const i = y * FW + x;
        if (!s[i]) continue;
        if (!s[i - FW] || !s[i - 1]) this.d[i] = 3;
        else if (!s[i + 1] || !s[i + FW]) this.d[i] = 1;
      }
    return this.d;
  }
}

const ridge = (p: Plane, base: number, amp: number, s: number, rough = 1) => {
  for (let x = 0; x < FW; x++) p.box(x, base - fbm(x * 0.008, 3, s) * amp - noise(x * 0.09, 9, s) * 9 * rough - noise(x * 0.35, 2, s) * 3 * rough, 1, FH);
};
const wire = (p: Plane, x0: number, y0: number, x1: number, y1: number, sag: number) => {
  const n = Math.ceil(Math.abs(x1 - x0));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    p.box(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t), 1, 1);
  }
};
const bell = (p: Plane, cx: number, y: number, w: number) => {
  const h = w * 1.2;
  p.turned(cx, y, h, (t) => (w / 2) * (t < 0.1 ? 0.25 + t * 2.6 : 0.5 + 0.12 * t + 0.38 * Math.max(0, (t - 0.45) / 0.55) ** 2.2));
  p.box(cx - w * 0.22, y - w * 0.12, w * 0.44, w * 0.14);
};

function bells(p: Plane, k: number, R: Rng, s: number) {
  // Cliffs split by gorges, each with a span across and something hung from it.
  const width = 150 + k * 40;
  for (let x = -40 - R() * width; x < FW; ) {
    const w = width * R.range(0.5, 1.1);
    const top = 40 + k * 36 + R() * 130;
    for (let i = 0; i < w; i++) {
      const e = Math.min(i, w - i);
      const cut = Math.max(0, 26 - e * 1.5) ** 1.25;
      p.box(x + i, top + cut * 3 + noise(i * 0.09, x, s) * 26 + noise(i * 0.4, x, s) * 5, 1, FH);
    }
    for (let j = 0; j < 5; j++) if (R.chance(0.5)) p.box(x + w * R(), top - R.range(4, 26), 2, 60);
    const gap = R.range(70, 170) - k * 16;
    const y = top + R.range(50, 130);
    if (R.chance(0.75)) {
      wire(p, x + w - 8, y, x + w + gap + 8, y + R.range(-20, 20), R.range(5, 30));
      p.box(x + w - 6, y + 10, gap + 12, 3);
      for (let i = 0; i < gap; i += 9) p.box(x + w + i, y - 2, 1, 14);
      const b = R.range(18, 44) - k * 4;
      const cx = x + w + gap * R.range(0.3, 0.7);
      p.box(cx, y + 10, 1, 24);
      bell(p, cx, y + 30, b);
      if (R.chance(0.5)) {
        p.box(cx + b, y + 10, 1, 10);
        bell(p, cx + b, y + 18, b * 0.45);
      }
    }
    x += w + gap;
  }
}

function glass(p: Plane, k: number, R: Rng, s: number) {
  ridge(p, 400 + k * -14, 70, s);
  for (let x = -60; x < FW; x += R.range(70, 190)) {
    const w = R.range(60, 170) - k * 14;
    const base = 385 - k * 26 + R.range(-26, 26);
    const wall = w * R.range(0.12, 0.4);
    const ry = (w / 2) * R.range(0.8, 1.25);
    const cx = x + w / 2;
    if (R.chance(0.7)) {
      const ribs = 6 + (R() * 5 | 0);
      for (let i = 0; i <= ribs; i++) {
        const e = Math.cos((i / ribs) * Math.PI) * (w / 2);
        for (let q = 0; q < 50; q++) {
          const a = (q / 50) * (Math.PI / 2);
          if (R.chance(0.04)) continue;
          p.box(cx + e * Math.cos(a), base - wall - ry * Math.sin(a), i % ribs === 0 ? 2 : 1, 2);
        }
        p.box(cx + e, base - wall, 1, wall + 30);
      }
      for (const t of [0, 0.4, 0.72]) p.box(cx - (w / 2) * Math.sqrt(1 - t * t), base - wall - ry * t, w * Math.sqrt(1 - t * t), 1);
      // Panes left in the lower part: a loose weave so sky shows through.
      p.turned(cx, base - wall, 0, () => 0);
      for (let j = 0; j < wall + ry * 0.55; j++)
        for (let i = 0; i < w; i++) if ((i + j * 2) % 3 === 0 && noise((x + i) * 0.05, j * 0.05, s) > 0.42) {
          const u = Math.max(0, j - wall) / ry;
          if (Math.abs(i - w / 2) < (w / 2) * Math.sqrt(1 - u * u)) p.box(x + i, base - j, 1, 1, 1);
        }
      p.box(cx - 2, base - wall - ry - 12, 4, 14);
      p.box(cx, base - wall - ry - 26, 1, 16);
    } else {
      p.box(cx - w * 0.14, base - w * 1.3, w * 0.28, w * 1.3 + 40);
      p.box(cx - w * 0.18, base - w * 1.3, w * 0.36, 4);
    }
    p.box(x - 6, base, w + 12, FH);
    // Crowns pushing out of the roofs.
    for (let i = 0; i < 26; i++) {
      const a = R() * Math.PI;
      const q = R() * w * 0.36;
      const r = R.range(2, 7) * (1 - k * 0.2);
      if (x % 2 < 1.2) p.turned(cx + Math.cos(a) * q, base - wall - ry * 0.7 - Math.sin(a) * q, r * 1.6, (t) => r * Math.sin(t * Math.PI));
    }
  }
}

function kilns(p: Plane, k: number, R: Rng, s: number) {
  ridge(p, 360 - k * 30, 50, s, 1.4);
  for (let x = -40; x < FW; x += R.range(30, 100) + k * 6) {
    const base = 372 - k * 34 + R.range(-16, 20);
    if (R.chance(0.45)) {
      const w = R.range(46, 100) - k * 8;
      const h = w * R.range(1, 1.35);
      p.turned(x, base - h, h, (t) => (t < 0.15 ? w * 0.12 : (w / 2) * Math.sqrt(Math.max(0.05, 1 - (1 - (t - 0.15) / 0.85) ** 2.2 * 0.93))));
      p.box(x - w / 2 - 4, base, w + 8, FH);
    } else {
      const h = R.range(110, 300) - k * 26;
      const w = R.range(7, 18) - k * 1.5;
      p.turned(x, base - h, h, (t) => (w / 2) * (0.62 + 0.38 * t));
      p.box(x - w * 0.42, base - h, w * 0.84, 3);
      for (let j = 16; j < h; j += 34) p.box(x - w / 2, base - h + j, w, 2);
      p.box(x - w, base, w * 2, FH);
      if (R.chance(0.5)) p.line(x, base - h * R.range(0.3, 0.6), x + R.range(24, 70), base - h * R.range(0.1, 0.4), 3);
    }
  }
}

export function drawFar(biome: BiomeId, seed: string): Uint8Array {
  const out = new Uint8Array(FW * FH * 4);
  const h = hashText(seed + biome);
  for (let k = 0; k < 3; k++) {
    const p = new Plane();
    const R = rng(h + k * 101);
    (biome === 'bells' ? bells : biome === 'glass' ? glass : kilns)(p, k, R, (unit(h, k) * 1e6) | 0);
    const d = p.finish();
    for (let i = 0; i < d.length; i++) out[i * 4 + k] = d[i];
  }
  for (let i = 0; i < FW * FH; i++) out[i * 4 + 3] = 255;
  return out;
}
