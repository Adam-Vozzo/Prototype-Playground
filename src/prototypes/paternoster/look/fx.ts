/**
 * Particles, telegraphs, flying numbers, smears and marks. Everything lives in fixed-size pools and six instanced draws
 * (solid scraps, camera-facing sprites, floor shapes, permanent marks, smears, digits), so a busy fight costs no more than a
 * quiet one. Bursts are at full size on their first frame and thin out from there; nothing eases in.
 */
import * as THREE from 'three';
import { clamp, easeOut, easeOutBack, rgb, TAU } from '../core/math';
import { T } from '../core/tuning';
import type { Burst, Fx, Telegraph } from '../core/types';
import { bigGlyph, GLYPHS, smallGlyph } from './font';
import { Batch, floorMat, glyphMat, markMat, slashMat, solidMat, spriteMat } from './fx-shaders';
import type { Stage } from './stage';

const COLORS: Record<Burst, number> = {
  spark: 0xffc05a, chip: 0xb8a894, dust: 0xa0958c, steam: 0xdcdce4, paper: 0xf4ecd8, glass: 0xc4dce8, oil: 0x1c1418, coin: 0xf0b848,
  soup: 0xf08a34, bolt: 0xa8dcff, ember: 0xff8a34, splash: 0xa8bcd4, feather: 0xe8e2da, smoke: 0x4a4044, star: 0xffe08a,
};

const enum Is { Streak, Puff, Star, Zig, Drop, Beam, Disc, Solid }
/** One flying thing. Pooled: never made during play. */
class Bit {
  is = Is.Drop;
  x = 0; y = 0; z = 0;
  vx = 0; vy = 0; vz = 0;
  t = 0; life = 1;
  g = 0; drag = 0; bounce = 0;
  /** Terminal fall speed for things that flutter; 0 = drops like a stone. */
  float = 0;
  s0 = 0.1; s1 = 0.1;
  r = 1; cg = 1; b = 1; a = 1; glow = 0;
  ax = 0; ay = 1; az = 0; ang = 0; spin = 0;
  w = 0.1; h = 0.1; d = 0.1; sharp = 0;
  tail = 0; tx = 0; ty = 0; tz = 0;
  seed = 0; pull = 0;
  rest = false; splat = 0;
}
interface Num { x: number; y: number; z: number; t: number; life: number; text: string; style: 'hit' | 'crit' | 'hurt' | 'heal' | 'info'; ox: number; vx: number }
interface Smear { x: number; y: number; z: number; yaw: number; reach: number; arc: number; dir: number; t: number; life: number; r: number; g: number; b: number; heavy: number; seed: number }
interface Ring { x: number; y: number; z: number; r: number; t: number; life: number; cr: number; cg: number; cb: number }
interface Tele { kind: 2 | 3 | 4; x: number; y: number; z: number; yaw: number; w: number; l: number; arc: number; c: [number, number, number]; k: number; fade: number; ending: number }
interface Pillar { x: number; z: number; c: [number, number, number]; t: number; seed: number }

const BITS = 420;
const MARKS = 260;
const SHADOWS = 64;
const FLOORS = 160;
const DIGITS = 260;
const NUMS = 36;

const NUM_STYLE = {
  hit: { c: rgb(0xfff0d4), size: 1, pop: 1.9, life: 0.62, up: 17 },
  crit: { c: rgb(0xffb02a), size: 2, pop: 3.1, life: 0.85, up: 22 },
  hurt: { c: rgb(0xff5a30), size: 2, pop: 3, life: 0.8, up: 15 },
  heal: { c: rgb(0xcdf2a4), size: 2, pop: 2.5, life: 1, up: 20 },
  info: { c: rgb(0xe8dff0), size: 1, pop: 1.4, life: 1.1, up: 14 },
} as const;

/** Digits and letters with a one-pixel dark edge, 12 × 12 cells, eight to a row. R = inside, G = upper half. */
function glyphTexture(): { tex: THREE.DataTexture; adv: number[] } {
  const S = 96;
  const d = new Uint8Array(S * S * 4);
  const adv: number[] = [];
  [...GLYPHS].forEach((ch, i) => {
    const q = bigGlyph(ch) ?? smallGlyph(ch)!;
    adv.push(ch === ' ' ? 4 : q.w + 1);
    const ox = (i % 8) * 12;
    const oy = Math.floor(i / 8) * 12;
    for (let y = -1; y <= q.h; y++)
      for (let x = -1; x <= q.w; x++) {
        const on = q.on(x, y);
        let near = on;
        for (let j = -1; j <= 1 && !near; j++) for (let k = -1; k <= 1 && !near; k++) near = q.on(x + k, y + j);
        if (!near) continue;
        const p = ((oy + 1 + y + (9 - q.h)) * S + ox + 1 + x) * 4;
        d[p] = on ? 255 : 0;
        d[p + 1] = y < q.h * 0.55 ? 255 : 0;
        d[p + 3] = 255;
      }
  });
  const tex = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return { tex, adv };
}

export function makeFx(stage: Stage): Fx {
  const w = stage.world;
  const root = new THREE.Group();
  root.name = 'fx';
  stage.scene.add(root);
  const quad = new THREE.PlaneGeometry(1, 1);
  const { tex, adv } = glyphTexture();
  const solids = new Batch(new THREE.BoxGeometry(1, 1, 1), solidMat(w), BITS, 0);
  const sprites = new Batch(quad, spriteMat(w), BITS + 40, 1);
  const marks = new Batch(quad, markMat(w), MARKS, 2);
  const floors = new Batch(quad, floorMat(w), FLOORS, 3);
  const strip = new THREE.PlaneGeometry(1, 1, 22, 1).translate(0.5, 0.5, 0);
  const smears = new Batch(strip, slashMat(w), 10, 6);
  const digits = new Batch(quad, glyphMat(w, tex), DIGITS, 20);
  const all = [solids, sprites, marks, floors, smears, digits];
  for (const b of all) root.add(b.mesh);

  // ─── pools ───
  const pool = Array.from({ length: BITS }, () => new Bit());
  let live = 0;
  const nums: Num[] = [];
  const slashes: Smear[] = [];
  const rings: Ring[] = [];
  const teles = new Set<Tele>();
  const pillars = new Set<Pillar>();
  const shadow = new Float32Array(SHADOWS * 4);
  let shadowN = 0;
  let markAt = 0;
  let markN = 0;
  let numI = 0;
  let marksDirty = false;

  const R = Math.random;
  const between = (a: number, b: number) => a + (b - a) * R();
  const ground = (x: number, z: number, or: number) => {
    const h = stage.ground(x, z);
    return Number.isFinite(h) ? h : or;
  };

  /** A fresh particle. When the pool is full the one nearest its end makes room. */
  const bit = (is: Is, x: number, y: number, z: number, life: number, color: readonly number[], vary = 0): Bit => {
    let b: Bit;
    if (live < BITS) b = pool[live++];
    else {
      let best = 0;
      let k = -1;
      for (let i = 0; i < 12; i++) {
        const j = (R() * BITS) | 0;
        const q = pool[j].t / pool[j].life + (pool[j].rest ? 1 : 0);
        if (q > k) {
          k = q;
          best = j;
        }
      }
      b = pool[best];
    }
    const v = 1 + (R() - 0.5) * 2 * vary;
    b.is = is;
    b.x = x; b.y = y; b.z = z;
    b.vx = b.vy = b.vz = 0;
    b.t = 0;
    b.life = life;
    b.g = b.drag = b.bounce = b.float = 0;
    b.r = color[0] * v; b.cg = color[1] * v; b.b = color[2] * v; b.a = 1;
    b.glow = 0;
    b.ang = R() * TAU;
    b.spin = 0;
    b.sharp = b.tail = b.tx = b.ty = b.tz = b.pull = b.splat = 0;
    b.rest = false;
    b.seed = R();
    return b;
  };
  /** Throw it: mostly along the blow, some of it anywhere. */
  const fling = (b: Bit, dx: number, dz: number, v: number, up: number, along = 0.6) => {
    const a = R() * TAU;
    const has = dx || dz ? along : 0;
    const s = v * between(0.45, 1);
    b.vx = (Math.sin(a) * (1 - has) + dx * has * 1.25) * s;
    b.vz = (Math.cos(a) * (1 - has) + dz * has * 1.25) * s;
    b.vy = up * between(0.5, 1);
    // already on its way: a burst is a burst on its first frame, not a dot
    const k = between(0.02, 0.06);
    b.x += b.vx * k;
    b.y += b.vy * k * 0.7;
    b.z += b.vz * k;
  };
  const tumble = (b: Bit, v: number) => {
    const a = R() * TAU;
    const c = between(-0.6, 0.6);
    const s = Math.sqrt(1 - c * c);
    b.ax = Math.sin(a) * s;
    b.ay = c;
    b.az = Math.cos(a) * s;
    b.spin = between(0.5, 1) * v * (R() < 0.5 ? -1 : 1);
  };
  const solid = (b: Bit, sx: number, sy: number, sz: number, sharp = 0) => {
    b.w = sx;
    b.h = sy;
    b.d = sz;
    b.sharp = sharp;
  };

  type Make = (n: number, x: number, y: number, z: number, dx: number, dz: number, p: number, c: readonly number[]) => void;
  const spark: Make = (n, x, y, z, dx, dz, p, c) => {
    for (let i = 0; i < n; i++) {
      const b = bit(Is.Streak, x, y, z, between(0.16, 0.34) + p * 0.16, c, 0.1);
      fling(b, dx, dz, 6 + p * 8, 3 + p * 4.5, 0.62);
      b.g = 17;
      b.drag = 1.4;
      b.bounce = 0.42;
      b.glow = 1;
      b.tail = 0.045;
      b.s0 = between(0.05, 0.075) + p * 0.02;
      b.s1 = 0.02;
    }
  };
  const puff = (x: number, y: number, z: number, c: readonly number[], s0: number, s1: number, life: number, a: number, glow = 0.1) => {
    const b = bit(Is.Puff, x, y, z, life, c, 0.12);
    b.s0 = s0;
    b.s1 = s1;
    b.a = a;
    b.glow = glow;
    b.drag = 4.5;
    b.pull = 0.2;
    b.spin = between(-1, 1);
    return b;
  };
  const MAKE: Record<Burst, { n(p: number): number; make: Make }> = {
    spark: { n: (p) => 4 + p * 14, make: spark },
    chip: {
      n: (p) => 4 + p * 9,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = bit(Is.Solid, x, y, z, between(1.1, 2.6), c, 0.22);
          fling(b, dx, dz, 3 + p * 4.5, 3 + p * 3.5);
          b.g = 21;
          b.bounce = 0.34;
          tumble(b, 16);
          const s = between(0.08, 0.17) * (0.8 + p * 0.5);
          solid(b, s, s * between(0.4, 1), s * between(0.8, 2.4), R() < 0.4 ? 1 : 0);
        }
        puff(x, y, z, c, 0.3 + p * 0.3, 0.7 + p * 0.4, 0.4, 0.6);
      },
    },
    dust: {
      n: (p) => 2 + p * 7,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = puff(x, y, z, c, between(0.16, 0.24) + p * 0.26, between(0.3, 0.5) + p * 0.5, between(0.3, 0.55) + p * 0.15, 0.55 + p * 0.3);
          fling(b, dx, dz, 1.6 + p * 4, 0.6 + p, 0.5);
        }
      },
    },
    steam: {
      n: (p) => 3 + p * 8,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = puff(x + between(-0.12, 0.12), y, z + between(-0.12, 0.12), c, 0.2 + p * 0.25, 0.6 + p * 0.7, between(0.6, 1.3), 0.62, 0.22);
          fling(b, dx, dz, 0.8 + p * 3, 1.5 + p * 1.6, 0.5);
          b.vy += 0.8;
          b.drag = 2;
          b.g = -0.6;
        }
      },
    },
    paper: {
      n: (p) => 3 + p * 9,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = bit(Is.Solid, x, y, z, between(5, 9), R() < 0.14 ? [0.95, 0.66, 0.6] : R() < 0.16 ? [0.62, 0.74, 0.86] : c, 0.06);
          fling(b, dx, dz, 2.5 + p * 4, 3.6 + p * 3, 0.45);
          b.g = 9;
          b.drag = 2.6;
          b.float = between(0.8, 1.3);
          b.glow = 0.12;
          tumble(b, 9);
          solid(b, 0.17, 0.012, 0.24);
        }
      },
    },
    glass: {
      n: (p) => 4 + p * 10,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = bit(Is.Solid, x, y, z, between(1, 2.3), c, 0.16);
          fling(b, dx, dz, 3.5 + p * 4.5, 3 + p * 4);
          b.g = 19;
          b.bounce = 0.3;
          b.glow = R() < 0.35 ? 0.75 : 0.25;
          tumble(b, 20);
          solid(b, between(0.05, 0.13), between(0.1, 0.2), 0.018, 1);
        }
        spark(2 + p * 3, x, y, z, dx, dz, p * 0.6, [0.9, 0.97, 1]);
      },
    },
    oil: {
      n: (p) => 4 + p * 9,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = bit(Is.Drop, x, y, z, 1.6, c, 0.2);
          fling(b, dx, dz, 2 + p * 4, 2.6 + p * 3.4);
          b.g = 17;
          b.s0 = b.s1 = between(0.08, 0.17);
          b.splat = R() < 0.5 ? 1 : 0;
        }
      },
    },
    coin: {
      n: (p) => 3 + p * 8,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = bit(Is.Solid, x, y, z, between(1.1, 1.9), c, 0.12);
          fling(b, dx, dz, 1.6 + p * 2.6, 4 + p * 2.6, 0.4);
          b.g = 17;
          b.bounce = 0.56;
          b.glow = 0.42;
          tumble(b, 24);
          solid(b, 0.14, 0.035, 0.14);
        }
        spark(3, x, y, z, 0, 0, 0.2, [1, 0.86, 0.5]);
      },
    },
    soup: {
      n: (p) => 5 + p * 10,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          if (R() < 0.25) {
            const b = bit(Is.Solid, x, y, z, 1.4, R() < 0.5 ? [0.55, 0.62, 0.3] : [0.95, 0.52, 0.18], 0.1);
            fling(b, dx, dz, 2 + p * 3, 3 + p * 3);
            b.g = 17;
            b.bounce = 0.2;
            tumble(b, 12);
            solid(b, 0.08, 0.08, 0.08);
            continue;
          }
          const b = bit(Is.Drop, x, y, z, 1.2, c, 0.12);
          fling(b, dx, dz, 2 + p * 3.4, 3 + p * 3);
          b.g = 16;
          b.glow = 0.3;
          b.s0 = b.s1 = between(0.08, 0.16);
        }
        puff(x, y + 0.2, z, [0.9, 0.86, 0.84], 0.3, 0.8, 0.7, 0.5, 0.25).vy = 1.6;
      },
    },
    bolt: {
      n: (p) => 2 + p * 5,
      make(n, x, y, z, _dx, _dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = bit(Is.Zig, x, y, z, between(0.08, 0.17), c);
          const a = R() * TAU;
          const l = between(0.5, 1.1) * (0.6 + p);
          b.tx = Math.sin(a) * l;
          b.ty = between(-0.5, 0.7) * l;
          b.tz = Math.cos(a) * l;
          b.glow = 1;
          b.s0 = b.s1 = 0.26 + p * 0.16;
        }
        spark(3 + p * 6, x, y, z, 0, 0, p * 0.7, [0.75, 0.9, 1]);
      },
    },
    ember: {
      n: (p) => 4 + p * 10,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = bit(Is.Drop, x, y, z, between(0.6, 1.7), c, 0.2);
          fling(b, dx, dz, 1.6 + p * 3.4, 1.4 + p * 2.6, 0.5);
          b.g = -1.4;
          b.drag = 1.6;
          b.glow = 1;
          b.s0 = between(0.06, 0.11);
          b.s1 = 0.03;
          b.tail = -1;
        }
      },
    },
    splash: {
      n: (p) => 4 + p * 10,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = bit(Is.Streak, x, y, z, between(0.25, 0.55), c, 0.1);
          fling(b, dx, dz, 1.8 + p * 3.4, 2.6 + p * 3.4, 0.4);
          b.g = 18;
          b.glow = 0.4;
          b.tail = 0.035;
          b.s0 = b.s1 = between(0.06, 0.1);
        }
        if (p > 0.15) ring(x, z, 0.3 + p * 0.9, c, 0.32);
      },
    },
    feather: {
      n: (p) => 3 + p * 8,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = bit(Is.Solid, x, y, z, between(3.5, 6.5), c, 0.1);
          fling(b, dx, dz, 2 + p * 4, 2.6 + p * 2.4, 0.4);
          b.g = 7;
          b.drag = 3.2;
          b.float = between(0.45, 0.75);
          b.glow = 0.12;
          tumble(b, 5);
          solid(b, 0.07, 0.015, 0.24, 0);
        }
      },
    },
    smoke: {
      n: (p) => 3 + p * 6,
      make(n, x, y, z, dx, dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = puff(x + between(-0.2, 0.2), y + between(0, 0.3), z + between(-0.2, 0.2), c, 0.35 + p * 0.4, 0.9 + p * 1.1, between(0.8, 1.7) + p * 0.5, 0.72, 0);
          fling(b, dx, dz, 0.8 + p * 2, 1 + p * 1.2, 0.5);
          b.vy += 0.4;
          b.drag = 1.9;
          b.g = -0.35;
        }
      },
    },
    star: {
      n: (p) => (p > 0.6 ? 2 : 1),
      make(n, x, y, z, _dx, _dz, p, c) {
        for (let i = 0; i < n; i++) {
          const b = bit(Is.Star, x, y, z, 0.075 + p * 0.07 + i * 0.03, c);
          b.s0 = (0.7 + p * 1.7) * (i ? 0.62 : 1);
          b.s1 = b.s0 * 0.35;
          b.glow = 1;
          b.pull = 0.9;
          b.ang = i ? b.ang : between(-0.5, 0.5);
        }
      },
    },
  };

  const ring = (x: number, z: number, r: number, c: readonly number[], life: number) => {
    if (rings.length >= 24) rings.shift();
    rings.push({ x, y: ground(x, z, w.uFocus.value.y) + 0.03, z, r, t: 0, life, cr: c[0], cg: c[1], cb: c[2] });
  };
  const tele = (kind: 2 | 3 | 4, x: number, z: number, yaw: number, wide: number, long: number, arc: number, color: number): Telegraph => {
    const t: Tele = { kind, x, y: ground(x, z, w.uFocus.value.y) + 0.04, z, yaw, w: wide, l: long, arc, c: rgb(color), k: 0, fade: 1, ending: -1 };
    teles.add(t);
    return {
      set: (k) => void (t.k = clamp(k, 0, 1)),
      move(nx, nz, ny) {
        t.x = nx;
        t.z = nz;
        t.y = ground(nx, nz, t.y - 0.04) + 0.04;
        if (ny !== undefined) t.yaw = ny;
      },
      // it went off: hold it solid a moment and let it break up. Called off: just gone.
      end: () => void (t.ending < 0 && (t.ending = t.k > 0.9 ? 0.13 : 0.05)),
    };
  };
  const setMark = (kind: number, x: number, z: number, size: number) => {
    marks.set(markAt, x, ground(x, z, w.uFocus.value.y) + 0.015 + (markAt % 7) * 0.0015, z, R() * TAU, size, R() * 40, 0, kind, 0, 0, 0, 0);
    markAt = (markAt + 1) % MARKS;
    markN = Math.min(MARKS, markN + 1);
    marksDirty = true;
  };

  // ─── stepping ───
  const stepBits = (dt: number, t: number) => {
    for (let i = live - 1; i >= 0; i--) {
      const b = pool[i];
      b.t += dt;
      if (b.t >= b.life) {
        const last = pool[--live];
        pool[live] = b;
        pool[i] = last;
        continue;
      }
      if (dt > 0 && !b.rest) {
        b.vy -= b.g * dt;
        if (b.drag) {
          const k = Math.exp(-b.drag * dt);
          b.vx *= k;
          b.vz *= k;
          if (b.g <= 0 || b.is === Is.Puff) b.vy *= k;
        }
        if (b.float && b.vy < -b.float) b.vy = -b.float;
        let sx = 0;
        let sz = 0;
        if (b.float && b.vy < 0) {
          // paper and feathers swing from side to side on the way down
          const s = b.t * 4.2 + b.seed * TAU;
          sx = Math.sin(s) * 1.1 + w.uWind.value * 1.6;
          sz = Math.cos(s * 0.8) * 0.7;
        } else if (b.tail < 0) sx = Math.sin(b.t * 6 + b.seed * TAU) * 0.6;
        b.x += (b.vx + sx) * dt;
        b.y += b.vy * dt;
        b.z += (b.vz + sz) * dt;
        b.ang += b.spin * dt;
        if (b.vy < 0 && b.g > 0) {
          const f = ground(b.x, b.z, -99) + (b.is === Is.Solid ? Math.min(b.h, b.w, b.d) * 0.5 + 0.02 : 0.04);
          if (b.y < f) {
            b.y = f;
            if (b.is === Is.Drop) {
              if (b.splat) setMark(1, b.x, b.z, b.s0 * between(1, 2));
              b.life = 0;
            } else if (b.bounce && b.vy < -1.6) {
              b.vy *= -b.bounce;
              b.vx *= 0.6;
              b.vz *= 0.6;
              b.spin *= 0.6;
            } else if (b.is === Is.Solid) {
              b.rest = true;
              // lie down flat, and look dead: nobody should mistake litter for loot
              if (b.sharp || b.h < b.w) {
                b.ax = b.sharp ? 1 : 0;
                b.ay = b.sharp ? 0 : 1;
                b.az = 0;
                if (b.sharp) b.ang = Math.PI / 2;
              }
              if (!b.float && b.glow < 0.4) {
                b.r *= 0.72;
                b.cg *= 0.72;
                b.b *= 0.72;
              }
            } else {
              b.vy = 0;
              b.vx *= 0.5;
              b.vz *= 0.5;
            }
          }
        }
      }
      const k = Math.min(1, b.t / b.life);
      if (b.is === Is.Solid) {
        const s = k > 0.86 ? (1 - k) / 0.14 : 1;
        solids.put(b.x, b.y, b.z, b.sharp, b.ax, b.ay, b.az, b.ang, b.r, b.cg, b.b, b.glow, b.w * s, b.h * s, b.d * s);
        continue;
      }
      let s = b.s0 + (b.s1 - b.s0) * (b.is === Is.Puff ? easeOut(k) : k);
      let a = b.a;
      if (b.is === Is.Puff) a *= 1 - k * k;
      else if (b.is === Is.Streak) a *= 1.15 - k * 0.8;
      else if (b.tail < 0) a *= 0.65 + 0.35 * Math.sin(t * 17 + b.seed * 40) - k * 0.2;
      let tx = b.tx;
      let ty = b.ty;
      let tz = b.tz;
      if (b.is === Is.Streak) {
        // longest on the first frame, whatever the speed
        const q = b.tail * (1 + 0.8 * (1 - k));
        tx = b.vx * q;
        ty = b.vy * q;
        tz = b.vz * q;
      } else if (b.is === Is.Zig) s *= 1 - k * 0.5;
      sprites.put(b.x, b.y, b.z, s, tx, ty, tz, b.ang, b.r, b.cg, b.b, a, b.is, b.glow, b.is === Is.Zig ? b.seed + Math.floor(b.t / 0.035) * 0.37 : b.seed, b.pull);
    }
  };

  const drawNumbers = (dt: number) => {
    for (let i = nums.length - 1; i >= 0; i--) {
      const n = nums[i];
      const S = NUM_STYLE[n.style];
      const k = n.t / n.life;
      if (k >= 1) {
        nums.splice(i, 1);
        continue;
      }
      // biggest on the first frame, down to reading size in 0.12 s
      const p = clamp(n.t / 0.12, 0, 1);
      const size = S.size + (S.pop - S.size) * (1 - p) * (1 - p);
      const up = S.up * (1 - (1 - k) * (1 - k)) * (S.size > 1 ? 1.2 : 1);
      const a = k < 0.72 ? 1 : 1 - (k - 0.72) / 0.28;
      let wide = 0;
      for (const ch of n.text) wide += adv[Math.max(0, GLYPHS.indexOf(ch))] * size;
      let x = n.ox + n.vx * k - wide / 2;
      for (const ch of n.text) {
        const g = GLYPHS.indexOf(ch);
        if (g < 0) continue;
        if (ch !== ' ') digits.put(n.x, n.y, n.z, x, up, size, g, a, S.c[0], S.c[1], S.c[2], 0);
        x += adv[g] * size;
      }
      n.t += dt;
    }
  };

  const fx: Fx = {
    burst(kind, x, y, z, o = {}) {
      const p = clamp(o.power ?? 0.5, 0, 1.4);
      const m = MAKE[kind];
      const n = Math.round((o.n ?? m.n(p)) * Math.min(1, T.juice));
      if (n <= 0) return;
      m.make(n, x, y, z, o.dx ?? 0, o.dz ?? 0, p, rgb(o.color ?? COLORS[kind]));
    },
    ring: (x, z, r, color, life = 0.35) => ring(x, z, r, rgb(color), life),
    circle: (x, z, r, color = 0xe63e22) => tele(2, x, z, 0, r, r, 0, color),
    lane: (x, z, yaw, length, width, color = 0xe63e22) => tele(3, x, z, yaw, width, length, 0, color),
    fan: (x, z, yaw, r, arc, color = 0xe63e22) => tele(4, x, z, yaw, r, r, (Math.min(360, arc) * Math.PI) / 360, color),
    number(x, y, z, text, style = 'hit') {
      if (nums.length >= NUMS) {
        // the oldest ordinary hit makes room
        let k = nums.length - 1;
        while (k > 0 && nums[k].style !== 'hit') k--;
        nums.splice(k, 1);
      }
      // fan them out, or a crowd's worth of numbers lands in one heap
      const i = numI++;
      const side = ((i * 2) % 5) - 2;
      nums.unshift({ x, y, z, t: 0, life: NUM_STYLE[style].life * between(0.92, 1.1), text: text.toUpperCase(), style, ox: style === 'info' ? 0 : side * 5, vx: style === 'info' ? 0 : side * 4 + between(-3, 3) });
    },
    slash(x, y, z, yaw, reach, arcDeg, color, flip) {
      if (slashes.length >= 10) slashes.shift();
      const [r, g, b] = rgb(color);
      const arc = (Math.max(34, arcDeg) * Math.PI) / 180;
      slashes.push({ x, y, z, yaw, reach, arc, dir: flip ? -1 : 1, t: 0, life: 0.17 + arc * 0.018, r, g, b, heavy: arcDeg > 200 || color === 0xffc46a ? 1 : 0, seed: R() * 20 });
    },
    beam(ax, ay, az, bx, by, bz, color, life = 0.12, width = 0.06) {
      const b = bit(Is.Beam, bx, by, bz, life, rgb(color));
      b.tx = bx - ax;
      b.ty = by - ay;
      b.tz = bz - az;
      b.s0 = width * 2;
      b.s1 = width * 0.5;
      b.glow = 1;
    },
    mark: (kind, x, z, size) => setMark({ scorch: 0, oil: 1, scratch: 2, wet: 3, bolts: 4 }[kind], x, z, size),
    pillar(x, z, color) {
      const p: Pillar = { x, z, c: rgb(color), t: 0, seed: R() };
      pillars.add(p);
      return () => void pillars.delete(p);
    },
    shadow(x, y, z, r) {
      // out of sight doesn't count against the cap, or a full floor would cost the Fitter their own shadow
      const f = stage.world.uFocus.value;
      if (shadowN >= SHADOWS || Math.hypot(x - f.x, z - f.z) > 22) return;
      shadow.set([x, y, z, r], shadowN++ * 4);
    },
    update(dt, t) {
      stepBits(dt, t);
      solids.flush();
      sprites.flush();

      for (let i = 0; i < shadowN; i++) floors.put(shadow[i * 4], shadow[i * 4 + 1] + 0.02, shadow[i * 4 + 2], 0, shadow[i * 4 + 3], 0, 0, 0, 0, 0, 0, 1);
      shadowN = 0;
      for (const e of teles) {
        if (e.ending >= 0) {
          e.fade = Math.min(e.fade, e.ending / (e.k > 0.9 ? 0.1 : 0.05));
          if (e.ending <= 0) {
            teles.delete(e);
            continue;
          }
          e.ending = Math.max(0, e.ending - dt);
        }
        floors.put(e.x, e.y, e.z, e.yaw, e.w, e.l, e.arc, e.kind, e.c[0], e.c[1], e.c[2], stage.clear ? 2 : 1, e.k, e.fade);
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        const k = r.t / r.life;
        if (k >= 1) {
          rings.splice(i, 1);
          continue;
        }
        floors.put(r.x, r.y, r.z, 0, r.r, 0, 0, 1, r.cr, r.cg, r.cb, 1, k, 1);
        r.t += dt;
      }
      floors.flush();

      for (let i = slashes.length - 1; i >= 0; i--) {
        const s = slashes[i];
        const k = s.t / s.life;
        if (k >= 1) {
          slashes.splice(i, 1);
          continue;
        }
        smears.put(s.x, s.y, s.z, s.yaw, s.reach, s.arc, s.dir, k, s.r, s.g, s.b, s.heavy, s.seed);
        s.t += dt;
      }
      smears.flush();

      if (marksDirty) {
        marks.n = markN;
        marks.flush(true);
        marksDirty = false;
      }
      drawNumbers(dt);
      digits.flush();

      for (const p of pillars) {
        p.t += dt;
        const f = w.uFocus.value;
        if (Math.abs(p.x - f.x) > 22 || Math.abs(p.z - f.z) > 22) continue;
        const h = 3.6 * Math.max(0, easeOutBack(Math.min(1, p.t / 0.32)));
        const y = ground(p.x, p.z, f.y);
        const [r, g, b] = p.c;
        stage.glows.pillar(p.x, y, p.z, 0.42, h, r * 0.9, g * 0.9, b * 0.9, p.seed);
        stage.glows.halo(p.x, y + 0.35, p.z, 0.95, r * 0.55, g * 0.55, b * 0.55);
      }
      // anything hot lends a little glow
      let hot = 0;
      for (let i = 0; i < live && hot < 24; i++) {
        const b = pool[i];
        if (b.glow < 1 || b.is === Is.Star || (b.is === Is.Streak && i % 3)) continue;
        hot++;
        const k = (1 - b.t / b.life) * 0.3;
        stage.glows.halo(b.x, b.y, b.z, b.is === Is.Zig ? 0.9 : 0.3, b.r * k, b.cg * k, b.b * k);
      }
    },
    clear() {
      live = 0;
      nums.length = slashes.length = rings.length = 0;
      teles.clear();
      pillars.clear();
      markAt = markN = marks.n = 0;
      marksDirty = true;
    },
    dispose() {
      root.removeFromParent();
      for (const b of all) b.dispose();
      quad.dispose();
      strip.dispose();
      tex.dispose();
    },
  };
  return fx;
}
