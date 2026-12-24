/** One sheet holds every particle: rows of eight frames, 24 texels square, and a small hand-drawn alphabet under them. */
import type * as T from 'three';
import { Easel } from '../easel';
import { step } from '../noise';

const CELL = 24,
  W = 256,
  H = 256;
const rows = ['puff', 'wisp', 'lint', 'dash', 'drop', 'curl', 'feather', 'star', 'chip'] as const;
export type SpriteRow = (typeof rows)[number];

/** Five by seven, one base-32 digit a row, top row first. */
// prettier-ignore
const font: Record<string, string> = {
  0: 'ehjlphe', 1: '4c4444e', 2: 'eh168gv', 3: 'eh161he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c',
  A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhf', H: 'hhhvhhh', I: 'e44444e', J: '72222ic',
  K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hpljhhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444',
  U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllla', X: 'hha4ahh', Y: 'hha4444', Z: 'v1248gv',
  '+': '044v440', '-': '000v000', '!': '4444404', '?': 'eh12404', '/': '11248gg', '.': '00000cc', ',': '0000448', "'": '4480000', ':': '0cc0cc0', '×': '0ha4ah0',
};
const letters = Object.keys(font);
const GLYPH_W = 7,
  GLYPH_H = 9,
  PER = Math.floor(W / GLYPH_W),
  TOP = rows.length * CELL;

export type Rect = [number, number, number, number];
/** UV rectangle (left, bottom, width, height) of a frame, 0..7. */
export function frame(row: SpriteRow, n: number): Rect {
  const y = rows.indexOf(row) * CELL;
  return [((n | 0) * CELL) / W, 1 - (y + CELL) / H, CELL / W, CELL / H];
}
export function glyph(ch: string): Rect | null {
  const k = letters.indexOf(ch.toUpperCase());
  if (k < 0) return null;
  return [((k % PER) * GLYPH_W) / W, 1 - (TOP + (((k / PER) | 0) + 1) * GLYPH_H) / H, GLYPH_W / W, GLYPH_H / H];
}

function paint(): T.DataTexture {
  const e = new Easel(W, H, 307).clear(),
    r = e.r,
    lump = e.noise(52),
    fine = e.noise(110);
  const dot = (i: number, tone: number) => {
    e.solid[i] = 1;
    e.tone[i] = tone;
  };
  const middle = (row: SpriteRow, f: number): [number, number] => [f * CELL + 12, rows.indexOf(row) * CELL + 12];

  for (let f = 0; f < 8; f++) {
    const t = f / 7;
    // Puff and wisp: a fist of dust in three flat values, eaten away as it spreads.
    for (const soft of [0, 1])
      e.rect(f * CELL, soft * CELL, CELL, CELL, (i, x, y) => {
        const dx = x - 11.5,
          dy = y - 11.5,
          R = 6.4 + t * 5,
          d = Math.hypot(dx, dy) / R,
          n = lump[i] * 0.9 + fine[i] * 0.35,
          k = 1 - d + n * (0.55 + t * 0.5) - t * (soft ? 0.5 + step(0.3, 0, d) * 0.5 : 0.34);
        if (k < 0.07 || d > 1.12) return;
        const lit = (-dx * 0.5 - dy * 0.85) / R + n * 0.8;
        dot(i, soft ? (lit > 0.1 ? 0.98 : lit > -0.35 ? 0.86 : 0.7) : lit > 0.28 ? 0.98 : lit > -0.22 ? 0.78 : 0.56);
      });
    {
      // A pinch of fluff with a stray hair or two.
      const [x, y] = middle('lint', f);
      for (let k = 0; k < 4; k++) e.walk(x + r() * 4 - 2, y + r() * 4 - 2, r() * 6.3, 6 + r() * 3, 1.5, (i, u) => dot(i, 0.95 - u * 0.25));
      e.dab(x, y, 1.6 + r(), 0.86, false, 0.1);
    }
    {
      // Drawn along its flight. Long at first, a grain at the end.
      const [x, y] = middle('dash', f),
        long = 10 - t * 7;
      for (let k = -long; k <= long; k++) {
        const thick = Math.round(k > long * 0.2 ? 1.6 * (1 - (k - long * 0.2) / long) : 1.1 * (1 + k / long));
        for (let j = 0; j <= thick; j++) dot(e.at(x + j - 1, y - k), 1);
      }
    }
    {
      // Drops: round, then smaller with a tail, then a broken crown.
      const [x, y] = middle('drop', f);
      if (f < 5) {
        const s = 3.4 - f * 0.5;
        e.dab(x, y + 1, s, 0.72, false, 1).dab(x - s * 0.3, y - s * 0.3, s * 0.4, 1, false, 2);
        for (let k = 1; k < 5 - f; k++) dot(e.at(x, y - s - k), 0.8);
      } else
        for (let k = -4; k <= 4; k++) if (r() < 1.3 - f * 0.12) dot(e.at(x + k * (f - 3) * 0.6, y + 3 - Math.abs(k) * (f - 4) * 0.6), 0.9);
    }
    {
      // A snipped end of thread, curling.
      const [x, y] = middle('curl', f),
        bend = 1.2 + f * 0.55;
      e.curve(
        (u) => [x + Math.sin(u * bend * 2) * 5, y - 8 + u * 16 - Math.cos(u * bend * 2) * 2],
        24,
        () => 0.5,
        (u) => ((u * 12) % 2 < 1 ? 1 : 0.8),
        false,
      );
    }
    {
      // Feather, turning over as it falls.
      const [x, y] = middle('feather', f),
        wide = Math.cos(t * Math.PI) * 3.4;
      for (let k = -8; k <= 8; k++) {
        const w = wide * Math.sqrt(1 - (k / 8.5) ** 2);
        for (let j = 0; j <= Math.abs(w); j++) {
          if (r() < 0.1) continue;
          dot(e.at(x + Math.sign(w) * j + k * 0.2, y + k), 0.94 - j * 0.09);
          dot(e.at(x - Math.sign(w) * j * 0.6 + k * 0.2, y + k), 0.72);
        }
        dot(e.at(x + k * 0.2, y + k + 2), 0.55);
      }
    }
    {
      // The flash where two hard things met. Full size on the first frame.
      const [x, y] = middle('star', f),
        s = 10 * (1 - t) ** 1.2 + 1;
      for (let a = 0; a < 8; a++) {
        const long = a % 2 ? s * 0.45 : s,
          q = (a * Math.PI) / 4;
        for (let k = 0; k < long; k += 0.5) {
          const w = (1 - k / long) * (a % 2 ? 0.8 : 1.7) * (1 - t * 0.5);
          for (let j = -w; j <= w; j += 0.5) dot(e.at(x + Math.cos(q) * k - Math.sin(q) * j, y + Math.sin(q) * k + Math.cos(q) * j), 1);
        }
      }
    }
    {
      // A splinter seen from eight sides, one lit face and one dark.
      const [x, y] = middle('chip', f),
        flat = Math.abs(Math.cos(t * 5.5)) * 4 + 1.2;
      for (let k = -6; k <= 6; k++)
        for (let j = -5; j <= 5; j++)
          if (Math.abs(j) <= flat * (1 - Math.abs(k + 1) / 8)) dot(e.at(x + j, y + k), j < -flat * 0.2 ? 0.98 : j < flat * 0.4 ? 0.74 : 0.44);
    }
  }
  // Letters carry their own dark outline so they read on anything.
  const near = [-1, 0, 1];
  letters.forEach((ch, n) => {
    const x = (n % PER) * GLYPH_W,
      y = TOP + ((n / PER) | 0) * GLYPH_H,
      bits = [...font[ch]].map((c) => parseInt(c, 32)),
      on = (a: number, b: number) => b >= 0 && b < 7 && a >= 0 && a < 5 && !!(bits[b] & (16 >> a));
    for (let b = -1; b < 8; b++)
      for (let a = -1; a < 6; a++) {
        const i = e.at(x + a + 1, y + b + 1);
        if (on(a, b)) dot(i, b > 4 ? 0.86 : 1);
        else if (near.some((p) => near.some((q) => on(a + p, b + q)))) dot(i, 0.04);
      }
  });
  return e.done(['#0c0a0c', '#5a585a', '#a8a6a4', '#ffffff'], undefined, 24);
}

let sheet: T.DataTexture | null = null;
export const sprites = () => (sheet ??= paint());
export function dropSprites() {
  sheet?.dispose();
  sheet = null;
}
