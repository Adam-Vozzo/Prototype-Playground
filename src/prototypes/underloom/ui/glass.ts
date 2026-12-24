/**
 * The pane of glass between you and the world: marks that sit on things (reticle, lock brackets, lens marks), drawn
 * in the same big texels as the instruments. Drawn once per picture, after the scene, so nothing lags behind.
 */
import * as T from 'three';
import type { Entity, ScanCard, V3 } from '../game/types';
import { focusOf } from '../game/registry';
import { ink, pen, type Pen } from './pix';

export const tones: Record<ScanCard['tone'], { color: string; dim: string; hex: number; word: string }> = {
  threat: { color: '#e2583a', dim: '#8e3a28', hex: 0xd9482b, word: 'Danger' },
  use: { color: '#ddb060', dim: '#86682f', hex: 0xd8a24a, word: 'Useful' },
  lore: { color: '#e6dcc0', dim: '#877e69', hex: 0xd9cfb4, word: 'Story' },
  alive: { color: '#a9c98f', dim: '#5f7a54', hex: 0x8fb878, word: 'Living' },
};
/** One shape per tone, so colour is never the only clue: teeth, eyelet, book, sprig. */
const shapes: Record<ScanCard['tone'], string[]> = {
  threat: ['#.......#', '##.....##', '###...###', '.#######.', '.##.#.##.', '..#...#..', '...#.#...', '....#....', '.........'],
  use: ['..#####..', '.##...##.', '##.....##', '#...#...#', '#..###..#', '#...#...#', '##.....##', '.##...##.', '..#####..'],
  lore: ['.........', '###...###', '#..#.#..#', '#...#...#', '#.#.#.#.#', '#...#...#', '#.#.#.#.#', '##..#..##', '..##.##..'],
  alive: ['....#....', '...##....', '...##..##', '##..#.###', '####.##..', '.####.#..', '....##...', '....#....', '....#....'],
};

const v = new T.Vector3(),
  w = new T.Vector3();

export interface Spot {
  x: number;
  y: number;
  /** Texels per metre at that depth. */
  size: number;
  depth: number;
  seen: boolean;
}

export function makeGlass() {
  const canvas = document.createElement('canvas');
  canvas.className = 'ul-glass';
  canvas.setAttribute('aria-hidden', 'true');
  let p: Pen = pen(8, 8, canvas),
    px = 2,
    used = false;
  const toneArt = new Map<string, HTMLCanvasElement>();
  const spot: Spot = { x: 0, y: 0, size: 0, depth: 0, seen: false };

  function glyph(tone: ScanCard['tone'], read: boolean) {
    const key = tone + read;
    let c = toneArt.get(key);
    if (!c) {
      const g = pen(11, 11),
        rows = shapes[tone];
      const at = (x: number, y: number) => rows[y]?.[x] === '#';
      for (let y = -1; y <= 9; y++)
        for (let x = -1; x <= 9; x++)
          if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) g.dot(x + 1, y + 1, ink.void);
      rows.forEach((r, y) => [...r].forEach((ch, x) => ch === '#' && g.dot(x + 1, y + 1, read ? tones[tone].dim : tones[tone].color)));
      toneArt.set(key, (c = g.canvas));
    }
    return c;
  }

  const glass = {
    canvas,
    get w() {
      return p.w;
    },
    get h() {
      return p.h;
    },
    get px() {
      return px;
    },
    pen: () => {
      used = true;
      return p;
    },
    size(cssW: number, cssH: number, scale: number) {
      px = scale;
      p = pen(Math.max(2, Math.ceil(cssW / scale)), Math.max(2, Math.ceil(cssH / scale)), canvas);
      canvas.style.width = p.w * scale + 'px';
      canvas.style.height = p.h * scale + 'px';
    },
    begin() {
      if (used) p.clear();
      used = false;
    },
    end() {
      canvas.style.display = used ? '' : 'none';
    },
    /** World point to glass texels. The returned object is reused by the next call. */
    project(at: V3, cam: T.PerspectiveCamera): Spot {
      v.copy(at).applyMatrix4(cam.matrixWorldInverse);
      spot.depth = -v.z;
      spot.size = p.h / 2 / Math.tan((cam.fov * Math.PI) / 360) / Math.max(0.1, -v.z);
      v.applyMatrix4(cam.projectionMatrix);
      spot.x = (v.x * 0.5 + 0.5) * p.w;
      spot.y = (0.5 - v.y * 0.5) * p.h;
      spot.seen = spot.depth > 0.1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      return spot;
    },
    focus(e: Entity, cam: T.PerspectiveCamera) {
      return glass.project(focusOf(e, w), cam);
    },

    /** Lens mark over a thing: its tone's shape, bright until you've read it. */
    mark(tone: ScanCard['tone'], x: number, y: number, read: boolean, near: number) {
      const g = glass.pen();
      g.c.globalAlpha = 0.35 + 0.65 * near;
      g.c.drawImage(glyph(tone, read), Math.round(x - 5), Math.round(y - 5));
      g.c.globalAlpha = 1;
    },
    /** Four corners round something, each one bent thread. `t` 0..1 as they close in. */
    corners(x: number, y: number, rw: number, rh: number, color: string, t = 1) {
      const g = glass.pen(),
        k = (1 - t) * 14,
        a = Math.round(x - rw - k),
        b = Math.round(x + rw + k),
        c = Math.round(y - rh - k),
        d = Math.round(y + rh + k),
        n = Math.max(3, Math.min(8, Math.round(Math.min(rw, rh) * 0.4)));
      for (const pass of [ink.void, color])
        for (const [cx, cy, sx, sy] of [
          [a, c, 1, 1],
          [b, c, -1, 1],
          [a, d, 1, -1],
          [b, d, -1, -1],
        ]) {
          const o = pass === ink.void ? 1 : 0;
          for (let i = 0; i <= n; i++) {
            g.dot(cx + sx * i + o, cy + o, pass);
            g.dot(cx + o, cy + sy * i + o, pass);
          }
          g.dot(cx + sx + o, cy + sy + o, pass);
        }
    },
    /** A buttonhole being sewn: one stitch at a time round the thing you're reading. */
    buttonhole(x: number, y: number, r: number, done: number, color: string) {
      const g = glass.pen(),
        n = 24;
      // a dark band under it, so bone thread reads on a pale thing too
      g.c.globalAlpha = 0.72;
      g.disc(x, y, r + 7, ink.void, r - 2);
      g.c.globalAlpha = 1;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2,
          on = i < done * n,
          c = Math.cos(a),
          s = Math.sin(a),
          len = on ? (i + 1 > done * n ? 6 : 5) : 0;
        g.line(x + c * r + 1, y + s * r + 1, x + c * (r + len) + 1, y + s * (r + len) + 1, ink.void);
        g.line(x + c * r, y + s * r, x + c * (r + len), y + s * (r + len), on ? color : ink.bone3);
      }
    },
    reticle(x: number, y: number, state: { aiming: boolean; sticks: boolean; pins: boolean }) {
      const g = glass.pen();
      x = Math.round(x);
      y = Math.round(y);
      const seg = (x0: number, y0: number, x1: number, y1: number, c: string) => {
        g.line(x0 + 1, y0 + 1, x1 + 1, y1 + 1, ink.void);
        g.line(x0, y0, x1, y1, c);
      };
      const c = state.pins ? ink.bone : ink.bone3;
      seg(x - 9, y, x - 5, y, c);
      seg(x + 5, y, x + 9, y, c);
      seg(x, y + 5, x, y + 9, c);
      if (state.sticks) {
        // the pin will bite: closed ring with its head standing in it
        g.disc(x + 1.5, y + 1.5, 3.6, ink.void, 2.3);
        g.disc(x + 0.5, y + 0.5, 3.6, c, 2.3);
        seg(x, y - 10, x, y, c);
        g.disc(x + 0.5, y - 10, 2, c);
      } else {
        // it will ring off: a broken stitch
        seg(x - 2, y - 2, x + 2, y + 2, ink.bone2);
        seg(x + 2, y - 2, x - 2, y + 2, ink.bone2);
        seg(x, y - 9, x, y - 6, c);
      }
    },
    /** What the line would take: an eyelet of saffron thread. */
    eyelet(x: number, y: number, r: number, spin: number) {
      const g = glass.pen();
      g.disc(x + 1, y + 1, r + 1, ink.void, r - 1);
      g.disc(x, y, r + 0.6, ink.thread, r - 0.8);
      for (let i = 0; i < 4; i++) {
        const a = spin + (i * Math.PI) / 2;
        g.line(x + Math.cos(a) * (r + 1), y + Math.sin(a) * (r + 1), x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3), i % 2 ? ink.thread2 : ink.thread);
      }
    },
    drawFrame: paintLens,
  };
  return glass;
}
export type Glass = ReturnType<typeof makeGlass>;

/** The hand lens itself: a brass ring with ticks, a wrapped handle, and dark round the outside. */
function paintLens(canvas: HTMLCanvasElement, w: number, h: number) {
  const p = pen(w, h, canvas),
    cx = w / 2,
    cy = h * (w > h ? 0.5 : 0.44),
    r = Math.min(w * (w > h ? 0.36 : 0.47), h * (w > h ? 0.45 : 0.4));
  const img = p.c.createImageData(w, h),
    d = img.data;
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const put = (i: number, c: string, a = 255) => {
    d[i] = parseInt(c.slice(1, 3), 16);
    d[i + 1] = parseInt(c.slice(3, 5), 16);
    d[i + 2] = parseInt(c.slice(5, 7), 16);
    d[i + 3] = a;
  };
  // the handle runs off the lower right corner
  const ang = w > h ? 0.72 : 1.05,
    ha = Math.cos(ang),
    hs = Math.sin(ang);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4,
        dx = x + 0.5 - cx,
        dy = y + 0.5 - cy,
        dist = Math.hypot(dx, dy),
        a = Math.atan2(dy, dx),
        t = dist - r;
      const along = dx * ha + dy * hs,
        off = dx * -hs + dy * ha;
      const lit = -Math.cos(a - 0.9); // light from the upper left
      if (t >= -1 && t < 7) {
        const deg = ((((a * 180) / Math.PI) % 360) + 360) % 360,
          minor = deg % 6 < 0.7,
          major = deg % 30 < 1.1;
        if (t < 0) put(i, ink.void, 200);
        else if (t < 1) put(i, lit > 0 ? ink.brass3 : ink.brass2);
        else if (t < 5) {
          if ((major && t < 5) || (minor && t < 3)) put(i, ink.void);
          else put(i, lit > 0.6 ? ink.brass2 : lit > -0.3 ? '#9a7439' : ink.brass);
          // verdigris where a thumb never goes
          if (!major && Math.sin(a * 5.3 + 1) + Math.sin(a * 13) * 0.4 > 1.05) put(i, t < 3 ? ink.green2 : ink.green);
        } else if (t < 6) put(i, lit > 0.2 ? ink.brass : '#4a3618');
        else put(i, ink.void);
      } else if (t >= 7 && along > 0 && Math.abs(off) < 9) {
        const o = Math.abs(off),
          neck = t < 16;
        if (o < (neck ? 5 : 8)) {
          if (o >= (neck ? 4 : 7)) put(i, ink.void);
          else if (neck) put(i, t < 9 || t > 14 ? ink.brass3 : off < -1 ? ink.brass2 : ink.brass);
          else {
            // thread wrapped round it
            const turn = (Math.floor(along * 0.9 + off * 0.35) & 3) === 0;
            put(i, turn ? ink.thread3 : off < -3 ? '#d9a748' : off < 2 ? ink.thread2 : '#936127');
          }
        }
      } else if (t >= 7) {
        // dark beyond the rim, dithered so it falls away in steps like everything else here
        const k = Math.min(1, (t - 7) / (r * 0.4)) * 0.34 + 0.5;
        const b = (bayer[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
        put(i, '#0d1212', Math.round((Math.floor(k * 8 + b) / 8) * 255));
      } else if (t > -5) {
        const b = (bayer[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
        if (b < (t + 5) / 6) put(i, '#0d1212', 90);
      } else if (t > -r * 0.2 && lit > 0.86 && t < -r * 0.13 && ((x + y) & 1) === 0) put(i, '#dfeee8', 34); // a glint on the glass
    }
  p.c.putImageData(img, 0, 0);
}
