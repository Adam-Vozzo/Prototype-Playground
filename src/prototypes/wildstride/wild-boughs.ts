import * as T from 'three';
import { random } from './game';
import { Batch, type Point } from './mesh';

const { sin, cos } = Math;
const tile = 256;
// Only the live valley needs bare birches. Keep the winter painting out of
// texture.userData, which Three serialises on clones and exports.
export const bareBoughs = new WeakMap<T.Texture, { limbs: T.DataTexture; sprigs: T.DataTexture }>();
// Two crossed paintings per tree. Keep a common trunk and redraw branches
// in the other axis, so a yaw change reveals gaps and a second profile.
export function boughs(seed: number, region: number, orchard = false, seasonal = false) {
  const width = tile * 4;
  const pixels = new Uint32Array(width * tile * 2);
  const winter = seasonal ? new Uint32Array(pixels.length) : undefined;
  const leafMask = seasonal ? new Uint8Array(pixels.length) : undefined;
  const swatches = new Map<string, number>();
  const rng = random(seed);
  const palettes = [
    ['#945039', '#af5833', '#cd7436', '#ed9f3c', '#f8c555', '#ffd983'],
    ['#602f26', '#883929', '#af482b', '#cf5d29', '#e1823b', '#ffbb54'],
    ['#273033', '#284139', '#385344', '#4c674c', '#687850', '#939468'],
    ['#332d39', '#373946', '#394c52', '#4c6b65', '#5d7866', '#8ca369'],
    ['#203432', '#294240', '#365b54', '#498269', '#73a787', '#91ba91'],
    ['#33333d', '#38414a', '#525765', '#8ea2b1', '#becbd5', '#eef1ef'],
    ['#3f3329', '#5a442c', '#7e672b', '#aa913a', '#dbb748', '#edcc68'],
  ];
  for (let variant = 0; variant < 8; variant++) {
    const type = variant % 4;
    const pine = region === 1 || region >= 6 || (region === 0 && type === 3) || (region === 4 && type === 2);
    const dead = region === 3 || ((region === 2 || region === 5 || region === 4) && type === 3);
    const wet = region === 2 || region === 5;
    const pale = region === 0 && !pine && !orchard;
    const leaves = orchard
      ? palettes[2]
      : palettes[
          pine
            ? region >= 6
              ? 5
              : 2
            : region === 0
              ? type === 0
                ? 1
                : type === 1
                  ? 6
                  : 0
              : region === 4
                ? 6
                : region === 5
                  ? 4
                  : 3
        ];
    const origin = type * tile + tile / 2 + (variant < 4 ? tile * width : 0);
    let tuft = 0;
    const dot = (x: number, y: number, w: number, h: number, c: string, layer = pixels) => {
      let color = swatches.get(c);
      if (color === undefined) {
        const rgb = parseInt(c.slice(1), 16);
        color = 0xff000000 | (rgb >> 16) | (rgb & 0xff00) | ((rgb & 255) << 16);
        swatches.set(c, color);
      }
      const i = Math.round(x),
        j = Math.round(y),
        end = Math.min(127, i + Math.ceil(w));
      for (let row = Math.max(1, j); row < Math.min(255, j + Math.ceil(h)); row++) {
        const start = origin + (255 - row) * width;
        if (leafMask && layer === pixels && pale) leafMask.fill(tuft, start + Math.max(-127, i), start + end);
        for (let col = Math.max(-127, i); col < end; col++) layer[start + col] = color;
      }
    };
    const wood = (x: number, y: number, X: number, Y: number, w: number, W: number, light: boolean) => {
      const n = Math.ceil(Math.hypot(X - x, Y - y));
      // Paint the actual forked limb under each spray a second time. Short
      // twigs, snow and shadow use no random draws from the canopy stream.
      if (winter && pale) {
        const branch = Math.abs(X - x) > Math.abs(Y - y) * 0.38;
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            u = x + (X - x) * t,
            v = y + (Y - y) * t,
            d = w + (W - w) * t + 0.48;
          dot(u - d * 0.5, v - d * 0.5, d, d, '#443a41', winter);
          if (light && d > 3 && cos(v * 0.78 + u) > -0.79)
            dot(u - d * 0.23, v, d * 0.74, 2, '#c7c4bc', winter);
          if (branch && d > 1.9 && sin(u * 0.37 + v * 0.2) > -0.62)
            dot(u - d * 0.5, v - d * 0.69, d, 1 + d * 0.37, '#d1deea', winter);
          if (d < 3.7 && i % 9 === 3) {
            const span = 8 + 7 * cos(v + u * 1.71);
            for (let j = 1; j < span; j++) dot(u + j * sin(v + u * 0.09), v - j, 1.45, 2, '#514556', winter);
          }
        }
      }
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          u = x + (X - x) * t,
          v = y + (Y - y) * t,
          d = w + (W - w) * t;
        const dark = rng() < 0.105;
        dot(u - d * 0.5, v - d * 0.5, d, d, pale && light && !dark ? '#817368' : '#362e31');
        if (d > 3 && light && !dark)
          dot(
            u - d * 0.2,
            v,
            d * 0.63,
            1.5,
            pale ? (rng() < 0.5 ? '#e2d6bc' : '#d7c9b3') : rng() < 0.5 ? '#594740' : '#594539',
          );
        if (d > 5 && pale && rng() < 0.25) dot(u - d * 0.3, v, d * rng(), 1, '#443e3e');
      }
    };
    // Tufts of lit leaves over a dark core, with a ragged, hanging fringe.
    const spray = (x: number, y: number, r: number, level: number) => {
      const c = Math.min(4, Math.max(1, level));
      // A single departure threshold per twig keeps each spray's ragged
      // outline intact through both the first frost and the thaw.
      if (leafMask) {
        const phase = x * 1047.51 + y * 53.116;
        tuft = 1 + Math.floor(253 * (phase - Math.floor(phase)));
      }
      for (let j = 0; j < 64; j++) {
        const a = rng() * 6.283,
          b = Math.sqrt(rng()),
          u = cos(a) * b,
          v = sin(a) * b;
        const X = x + u * r,
          Y = y + v * r * (pine ? 0.45 : 0.8),
          size = r * (0.1 + rng() * 0.22);
        const l = Math.max(0, Math.min(5, c + Math.floor(rng() * 2 - v * 1.3 - 1 + u * 0.3)));
        dot(X - size * 0.6, Y - size * 0.35, size * 1.4, size, leaves[l]);
        dot(X - size, Y + size * 0.4, 2 * size, 1 + rng() * 2, leaves[Math.max(0, l - 1)]);
        if (wet && j < 16 && v > -0.1) {
          const h = r * (0.9 + 1.9 * rng());
          for (let k = 0; k < h; k++)
            if (rng() < 0.91) dot(X + sin(k * 0.16), Y + k, 1 + 2 * rng(), 2, leaves[Math.max(0, l - 1)]);
        }
        if (j % 2 === 0) dot(x + u * r * 1.35, y + v * r, 2, 2, leaves[l]);
      }
      tuft = 0;
    };
    const bend = (type - 1.5) * (pine ? 1.4 : 7);
    const trunk = (i: number) => sin(0.79 * i + type) * i * 0.34 + bend * i * i * 0.01;
    for (let i = 0; i < 10; i++)
      wood(
        trunk(i),
        255 - i * 23,
        trunk(i + 1),
        232 - i * 23,
        (11 - i) * (pine ? 0.91 : 1.25),
        (10 - i) * (pine ? 0.9 : 1.25),
        true,
      );
    if (pine) {
      const base = type === 0 ? 163 : 202;
      for (let j = 0; j < 32; j++) {
        const t = j / 32,
          y = base - (base - 22) * t,
          x = trunk((255 - y) / 23);
        const side = j % 2 ? 1 : -1,
          w = side * ((1 - t) * 53 + 7) * (1 + rng() * 0.68);
        const rise = (1 - t) * 22 + 4;
        wood(x, y, x + w * 0.89, y + rise, 4, 1, false);
        for (let i = 1; i <= 6; i++) {
          const p = i / 6,
            dx = x + w * p,
            dy = y + rise * (1 - (1 - p) ** 2) - 6 * p ** 5;
          spray(dx, dy, 9 + 9 * (1 - t), 1 + Math.floor(1.8 * p + rng()));
          if (region >= 6) spray(dx, dy - 6, 7 + 6 * (1 - t), 4);
        }
      }
      spray(trunk(10), 15, 10, 4);
    } else {
      for (let i = 0; i < 14; i++) {
        const side = i % 2 ? 1 : -1,
          t = i / 14,
          y = 181 - 116 * t,
          x = trunk((255 - y) / 23);
        const span = side * (0.45 + rng() * 0.54) * (84 - 56 * t),
          rise = (0.6 + 0.7 * rng()) * (32 + 35 * sin(t * 3));
        const X = x + span,
          Y = Math.max(26, y - rise);
        const k = x + span * 0.6,
          l = y - rise * 0.28;
        wood(x, y, k, l, 6 - 4 * t, 3, false);
        wood(k, l, X, Y, 3, 1, false);
        wood(k, l, k + span * 0.08, l - rise * 0.54, 2, 1, false);
        wood(k + span * 0.46, l - rise * 0.52, k + span * 0.8, l - rise * 0.65, 1.5, 1, false);
        if (dead) continue;
        const r = 13 + 12 * rng();
        spray(k, l - 9, r * 0.92, 1);
        spray(k, l - rise * 0.54, r * 1.1, 2);
        spray(X, Y + 7, r, 2 + Math.round(t));
        spray(X + side * 8, Y - 5, r * 0.77, 3 + Math.round(t));
      }
      if (!dead) spray(trunk(10), 26, 18, 4);
      if (orchard) {
        for (let j = 0; j < 71; j++) {
          const x = rng() * 158 - 79,
            y = 42 + 125 * rng();
          const index = origin + (255 - Math.round(y)) * width + Math.round(x);
          if (!pixels[index]) continue;
          dot(x - 3, y - 2, 7, 7, '#6c2430');
          dot(x - 3, y - 3, 6, 6, '#d54828');
          dot(x - 2, y - 3, 3, 2, '#ff9858');
        }
      }
    }
  }
  const atlas = new T.DataTexture(new Uint8Array(pixels.buffer), width, tile * 2);
  atlas.generateMipmaps = true;
  atlas.needsUpdate = true;
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.magFilter = T.NearestFilter;
  atlas.minFilter = T.NearestMipmapLinearFilter;
  if (winter && leafMask) {
    const bare = new T.DataTexture(new Uint8Array(winter.buffer), width, tile * 2);
    bare.generateMipmaps = true;
    bare.colorSpace = atlas.colorSpace;
    bare.magFilter = atlas.magFilter;
    bare.minFilter = atlas.minFilter;
    bare.needsUpdate = true;
    const sprigs = new T.DataTexture(leafMask, width, tile * 2, T.RedFormat);
    sprigs.needsUpdate = true;
    bareBoughs.set(atlas, { limbs: bare, sprigs });
    atlas.addEventListener('dispose', () => {
      bare.dispose();
      sprigs.dispose();
    });
  }
  return atlas;
}

export function grove() {
  const g = new Batch(),
    uv: number[] = [];
  function plant(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    angle: number,
    type: number,
    value: number,
  ) {
    for (let side = 0; side < 2; side++) {
      const a = angle + side * Math.PI * 0.5,
        dx = w * cos(a) * 0.5,
        dz = w * sin(a) * 0.5;
      g.quad(
        [x - dx, y, z - dz],
        [x + dx, y, z + dz],
        [x + dx, y + h, z + dz],
        [x - dx, y + h, z - dz],
        0xffffff,
        value,
      );
      const u = type * 0.25,
        v = side * 0.5,
        U = u + 0.25,
        V = v + 0.5;
      uv.push(u, v, U, v, U, V, u, v, U, V, u, V);
    }
  }
  function finish(map: T.Texture) {
    const mesh = g.finish();
    mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    mesh.material.map = map;
    mesh.material.alphaTest = 0.37;
    return mesh;
  }
  return { plant, finish };
}

// Small, tileable bark paintings. A scar has a torn dark lower lip, an
// exposed warm edge and a few fine lenticels, all flush with the surface.
function bark(seed: number, pale: boolean) {
  const roll = random(seed);
  const n = 64,
    h = 160;
  const pixels = new Uint8Array(n * h * 4),
    colour = new T.Color();
  const put = (x: number, y: number, ink: number, value = 1) => {
    if (y < 0 || y >= h) return;
    const p = (y * n + ((x + n) % n)) * 4;
    colour.setHex(ink).multiplyScalar(value).convertLinearToSRGB();
    pixels[p] = Math.min(255, colour.r * 255);
    pixels[p + 1] = Math.min(255, colour.g * 255);
    pixels[p + 2] = Math.min(255, colour.b * 255);
    pixels[p + 3] = 255;
  };
  for (let x = 0; x < n; x++) {
    const flute = 0.104 * sin(x * 1.08) + 0.086 * sin(x * 0.37);
    for (let y = 0; y < h; y++) {
      const age = Math.max(0, 1 - y / 72);
      const mottled = 0.12 * cos(x * 0.43 + y * 0.24) + 0.27 * roll();
      const fleck = roll() < 0.03 + age * age * 0.44;
      const tone = pale ? (fleck ? 0xa2917d : 0xecdfc5) : fleck ? 0x36262b : 0x654737;
      put(x, y, tone, (0.83 + flute + mottled) * (1 - 0.54 * age));
    }
  }
  for (let i = 0; i < 176; i++) {
    const x = Math.floor(roll() * n),
      y = Math.floor(roll() * h),
      twig = i < 14;
    const w = twig ? 4 + Math.floor(roll() * 9) : Math.floor(1 + roll() * 4);
    for (let j = 0; j < w; j++) {
      const d = Math.round(Math.sin((j * Math.PI) / w) * (twig ? 1 + roll() * 2 : 0));
      const u = pale ? x + j : x,
        v = pale ? y : y + j;
      put(u, v - 1, pale ? 0xfff3d1 : 0xb48650, 0.82);
      for (let k = 0; k <= d; k++)
        put(u + (pale ? 0 : k), v + (pale ? k : 0), twig ? 0x362b29 : pale ? 0x978670 : 0x422c27);
    }
  }
  const texture = new T.DataTexture(pixels, n, h);
  texture.wrapS = T.RepeatWrapping;
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

export function bole(seed: number, pale: boolean) {
  const roll = random(seed);
  const b = new Batch(true),
    uv: number[] = [];
  const n = 13;
  const drift = (roll() - 0.5) * 0.1;
  const rings = [
    [-0.22, 0.38],
    [0.04, 0.288],
    [0.32, 0.198],
    [0.86, 0.172],
    [1.53, 0.147],
    [1.98, 0.124],
    [2.42, 0.109],
  ];
  let previous: Point[] = [];
  for (const [y, radius] of rings) {
    const ring: Point[] = Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n;
      const toe = y < 0.32 ? (i % 2 ? 0.84 : 1.34) : 1;
      const r = radius * toe * (0.96 + 0.08 * roll());
      return [drift * sin(1.33 * y) + r * sin(a), y, r * cos(a) + 0.024 * sin(2.2 * y)];
    });
    if (previous.length) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        b.smoothQuad(previous[i], previous[j], ring[j], ring[i], 0xffffff);
        const u = i / n,
          U = (i + 1) / n,
          v = (previous[i][1] + 0.22) / 2.64,
          V = (y + 0.22) / 2.64;
        uv.push(u, v, U, v, U, V, u, v, U, V, u, V);
      }
    }
    previous = ring;
  }
  const trunk = b.finish();
  trunk.name = pale ? 'Paper birch' : 'Heartwood';
  trunk.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  trunk.material.map = bark(seed, pale);
  trunk.material.userData.stem = true;
  return trunk;
}
