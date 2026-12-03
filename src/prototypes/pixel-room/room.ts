// The room: an ASCII tile grid, a fixed palette, and the CPU "bake" that paints
// every pixel of it in code. No image files are used anywhere.
//
// The bake writes three RGBA8 buffers that become the static G-buffer:
//   albedo  rgb = base colour (sRGB)
//   emis    rgb = emitted colour, a = flicker group << 6 | strength (radiance units)
//   aux     r,g = direction to open air (normal, 128 = 0), b = depth into wall (px), a = layer

export const W = 384;
export const H = 216;
export const TILE = 8;
export const COLS = W / TILE; // 48
export const ROWS = 27;

export const LAYER = { SKY: 0, BACK: 1, SOLID: 2, DECO: 3 } as const;

// Flicker groups, animated in the shaders.
export const GLOW = { STEADY: 0, PULSE: 1, SHIMMER: 2, COALS: 3 } as const;

// ---------- palette (58 colours) ----------
// Lighting is computed in full float precision, then every final pixel is snapped
// to one of these. Ramps are listed dark → light.
export const RAMP = {
  ink: [0x0b0a12, 0x141322, 0x1d1c30],
  stone: [0x262a3d, 0x34394f, 0x464c63, 0x5d6479, 0x7b8296, 0xa3a9b8],
  earth: [0x2e2422, 0x43322b, 0x5c4436, 0x7a5a43, 0x9c7a58],
  moss: [0x1c2b22, 0x243b28, 0x2f5231, 0x3f6b37, 0x5a8a3e, 0x80aa4b, 0xb0cc68],
  teal: [0x17363c, 0x1f5458, 0x2a7a78, 0x3ea8a0, 0x6fd6c4, 0xb8f5e4],
  violet: [0x2b1f3d, 0x45305e, 0x6a4a86, 0x9a6fb8, 0xd1a6e8],
  ember: [0x4a1f1c, 0x7a2e1f, 0xb04a22, 0xe0772c, 0xf6a945, 0xffd77a, 0xfff2c4],
  sky: [0x22324f, 0x2f4a6e, 0x476a90, 0x7096b4, 0xa9c8d8],
  wisp: [0x3a4a2a, 0x6f8a3a, 0xc8e07a, 0xeefbc0],
  slate: [0x18181d, 0x24252b, 0x33353b, 0x46484d, 0x5e6063, 0x7d7e7f],
  olive: [0x262a20, 0x363c2d, 0x4a523c, 0x636c4f],
} as const;

export const PALETTE: number[] = Object.values(RAMP).flat();

// ---------- the room ----------
// #  stone          c  stone with crystal veins     =  wooden plank (one-way)
// .  air, back wall s  air, open sky behind         B  brazier
export const ROOM = [
  '##############################ssssss############',
  '##############################sssssss###########',
  '####.....#######.......######sssssssss.....#####',
  '##.........###.........###....sssssss.........##',
  '##.....................###.....sssss..........##',
  '##.....................###......sss...........##',
  '##.....................###.......s............##',
  '##.....................###....................##',
  '##.....................###..................cc##',
  '##.....................###..................c###',
  '##.....................###...................###',
  '##......................#.....========.......c##',
  '##......................#....................cc#',
  '##............................................##',
  '##............................................##',
  '##...........======...................####....##',
  '##....................................####....##',
  '###########..................................###',
  '###########.................................####',
  '#########.....................=======......#####',
  '########...................................#####',
  '########..................................######',
  '#######...................................######',
  '#######..................B.......#.......#######',
  '##############.....#############################',
  '###############...##############################',
  '################################################',
];

for (const row of ROOM) if (row.length !== COLS) throw new Error(`room row is ${row.length} wide: ${row}`);
if (ROOM.length !== ROWS) throw new Error('room height');

export const tileAt = (tx: number, ty: number): string =>
  tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS ? '#' : ROOM[ty][tx];
export const isSolidTile = (c: string) => c === '#' || c === 'c' || c === 'B';
export const isOneWay = (c: string) => c === '=';

// Things placed in the room (pixel coordinates; y grows downwards).
export const BRAZIER = { x: 25 * TILE + 4, y: 24 * TILE }; // floor under the bowl
export const SPAWN = { x: 5 * TILE + 4, y: 17 * TILE };
export const CAGE_ANCHOR = { x: 12 * TILE, y: 4 * TILE };
export const VINE_COLS = [4, 7, 15, 18, 20, 40, 43];
const MUSHROOMS: [number, number][] = [
  [3, 17], [8, 17], [16, 26], [36, 24], [41, 23], [21, 24], [32, 11],
];

// ---------- noise ----------
export function hash2(x: number, y: number, s = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function vnoise(x: number, y: number, s = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x: number, y: number, s: number) =>
  vnoise(x, y, s) * 0.6 + vnoise(x * 2.1, y * 2.1, s + 7) * 0.3 + vnoise(x * 4.3, y * 4.3, s + 13) * 0.1;

const pick = (ramp: readonly number[], i: number) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(i)))];

// ---------- bake ----------
export interface Baked {
  albedo: Uint8Array;
  emis: Uint8Array;
  aux: Uint8Array;
  ms: number;
}

export function bakeRoom(): Baked {
  const t0 = performance.now();
  const N = W * H;
  const albedo = new Uint8Array(N * 4);
  const emis = new Uint8Array(N * 4);
  const aux = new Uint8Array(N * 4);
  const solid = new Uint8Array(N);
  const kind = new Uint8Array(N); // char code of the tile a solid pixel belongs to

  const put = (i: number, c: number, layer: number) => {
    albedo[i * 4] = (c >> 16) & 255; albedo[i * 4 + 1] = (c >> 8) & 255; albedo[i * 4 + 2] = c & 255; albedo[i * 4 + 3] = 255;
    aux[i * 4 + 3] = layer;
  };
  const glow = (i: number, c: number, strength: number, group: number) => {
    emis[i * 4] = (c >> 16) & 255; emis[i * 4 + 1] = (c >> 8) & 255; emis[i * 4 + 2] = c & 255;
    emis[i * 4 + 3] = (group << 6) | Math.max(0, Math.min(63, Math.round(strength)));
  };

  const tileOf = (x: number, y: number) => tileAt(Math.floor(x / TILE), Math.floor(y / TILE));

  // 1. Pixel occupancy from tiles. Planks fill only the top 3 px of their tile.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = tileOf(x, y);
      const i = y * W + x;
      if (c === '#' || c === 'c') { solid[i] = 1; kind[i] = c.charCodeAt(0); }
      else if (c === '=' && y % TILE < 3) { solid[i] = 1; kind[i] = 61; }
    }
  }
  // 2. Organic edges: undersides grow little lumps and drips, side faces wobble a pixel.
  //    Top faces stay flat so floors look walkable (collision is still tile-based).
  const grown = solid.slice();
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (solid[i]) continue;
      const above = solid[i - W] && kind[i - W] === 35;
      const left = solid[i - 1] && kind[i - 1] === 35, right = solid[i + 1] && kind[i + 1] === 35;
      if (above && vnoise(x * 0.35, y, 11) > 0.55) { grown[i] = 1; kind[i] = 35; }
      else if ((left || right) && !solid[i + W] && vnoise(x, y * 0.3, 12) > 0.62) { grown[i] = 1; kind[i] = 35; }
    }
  }
  for (let y = 2; y < H; y++) { // a second row of drips under the first
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!grown[i] && grown[i - W] && !solid[i - W] && hash2(x, y, 13) > 0.6) { grown[i] = 1; kind[i] = 35; }
    }
  }
  solid.set(grown);

  // 3. The brazier bowl is painted in pixels (it overhangs its tile) and blocks light.
  const brazier = new Map<number, number>();
  {
    const cx = BRAZIER.x, fy = BRAZIER.y;
    const rows: [number, number, number][] = [ // dy above floor, half width, tone
      [1, 4, 0], [2, 1, 1], [3, 1, 1], [4, 1, 2], [5, 4, 1], [6, 5, 2], [7, 6, 3], [8, 7, 4],
    ];
    for (const [dy, hw, tone] of rows) {
      for (let dx = -hw; dx <= hw; dx++) {
        const x = cx + dx, y = fy - dy, i = y * W + x;
        solid[i] = 1; kind[i] = 66;
        const edge = dx === -hw || dx === hw;
        brazier.set(i, pick(RAMP.earth, tone + (edge ? -1 : 0) + (dx > 0 ? -1 : 0)));
        if (dy === 8) glow(i, RAMP.ember[1], 2, GLOW.COALS); // the rim is hot
      }
    }
  }

  // 4. Depth into the wall (chamfer distance to the nearest air pixel).
  const depth = new Float32Array(N);
  for (let i = 0; i < N; i++) depth[i] = solid[i] ? 999 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!solid[i]) continue;
    let d = depth[i];
    if (x > 0) d = Math.min(d, depth[i - 1] + 1);
    if (y > 0) d = Math.min(d, depth[i - W] + 1);
    if (x > 0 && y > 0) d = Math.min(d, depth[i - W - 1] + 1.4);
    if (x < W - 1 && y > 0) d = Math.min(d, depth[i - W + 1] + 1.4);
    depth[i] = d;
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const i = y * W + x;
    if (!solid[i]) continue;
    let d = depth[i];
    if (x < W - 1) d = Math.min(d, depth[i + 1] + 1);
    if (y < H - 1) d = Math.min(d, depth[i + W] + 1);
    if (x < W - 1 && y < H - 1) d = Math.min(d, depth[i + W + 1] + 1.4);
    if (x > 0 && y < H - 1) d = Math.min(d, depth[i + W - 1] + 1.4);
    depth[i] = d;
  }

  // 5. Normals: the gradient of a blurred occupancy mask points from rock into air.
  const blur = new Float32Array(N);
  const R = 3;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0, n = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const xx = x + dx, yy = y + dy;
      s += xx < 0 || yy < 0 || xx >= W || yy >= H ? 1 : solid[yy * W + xx];
      n++;
    }
    blur[y * W + x] = s / n;
  }

  const isSolid = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || solid[y * W + x] === 1;
  const airUp = (x: number, y: number, max: number) => { let n = 0; while (n < max && isSolid(x, y - 1 - n)) n++; return n; };

  // Where the back wall has crumbled away to show the sky: the 's' tiles, with a
  // noisy edge so the hole isn't tile-shaped.
  const skyAt = (x: number, y: number) => {
    const fx = x / TILE - 0.5, fy = y / TILE - 0.5;
    const tx = Math.floor(fx), ty = Math.floor(fy), u = fx - tx, v = fy - ty;
    const s = (a: number, b: number) => (tileAt(a, b) === 's' ? 1 : 0);
    const m = s(tx, ty) * (1 - u) * (1 - v) + s(tx + 1, ty) * u * (1 - v) + s(tx, ty + 1) * (1 - u) * v + s(tx + 1, ty + 1) * u * v;
    return m + (fbm(x * 0.12, y * 0.12, 21) - 0.5) * 0.7 > 0.5;
  };

  const MOON = { x: 33 * TILE, y: 13, r: 7 };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (solid[i]) {
        const k = kind[i];
        const d = depth[i];
        // normal + depth for lighting
        const gx = blur[y * W + Math.min(W - 1, x + 1)] - blur[y * W + Math.max(0, x - 1)];
        const gy = blur[Math.min(H - 1, y + 1) * W + x] - blur[Math.max(0, y - 1) * W + x];
        const gl = Math.hypot(gx, gy) || 1;
        aux[i * 4] = Math.round((-gx / gl) * 127 + 128);
        aux[i * 4 + 1] = Math.round((-gy / gl) * 127 + 128);
        aux[i * 4 + 2] = Math.min(255, Math.round(d));

        if (k === 66) { put(i, brazier.get(i)!, LAYER.SOLID); continue; }
        if (k === 61) { // plank
          const r = y % TILE;
          let c: number = r === 0 ? RAMP.earth[4] : r === 1 ? RAMP.earth[3] : RAMP.earth[1];
          if (r === 1 && hash2(x >> 2, y, 31) > 0.7) c = RAMP.earth[2];
          if (x % 16 === 0) c = RAMP.earth[0];
          if (x % 16 === 2 && r === 1) c = RAMP.stone[4];
          put(i, c, LAYER.SOLID);
          continue;
        }
        // stone masonry
        const cy = Math.floor(y / 7), cyy = y % 7;
        const bw = 10 + Math.floor(hash2(cy, 1, 41) * 8);
        const off = Math.floor(hash2(cy, 2, 41) * bw);
        const bx = Math.floor((x + off) / bw), bxx = (x + off) % bw;
        let t = 3 + Math.floor(hash2(bx, cy, 43) * 3) - 1;
        if (fbm(x * 0.07, y * 0.07, 44) > 0.6) t += 1;
        if (hash2(x, y, 45) > 0.93) t -= 1;
        t -= Math.min(2, Math.floor(d / 3));
        if ((cyy === 0 || bxx === 0) && d > 0.5) t -= 2;
        if (Math.abs(vnoise(x * 0.16, y * 0.16, 46) - 0.5) < 0.018) t -= 2; // cracks
        const topEdge = !isSolid(x, y - 1), botEdge = !isSolid(x, y + 1);
        const sideEdge = !isSolid(x - 1, y) || !isSolid(x + 1, y);
        if (topEdge) t += 2; else if (sideEdge) t += 1;
        if (botEdge) t -= 1;
        let c = pick(RAMP.stone, t);
        // moss caps on top faces, with drips
        const up = airUp(x, y, 8);
        const capped = up < 8 && !isSolid(x, y - up - 1) && vnoise(x * 0.09, y * 0.2, 47) > 0.3;
        const thick = 1 + Math.floor(vnoise(x * 0.3, y * 0.05, 48) * 3) + (hash2(x, 0, 49) > 0.86 ? 3 + Math.floor(hash2(x, 1, 49) * 3) : 0);
        if (capped && up < thick) c = pick(RAMP.moss, 5 - up * 1.2 - (hash2(x, y, 50) > 0.8 ? 1 : 0));
        put(i, c, LAYER.SOLID);
        if (k === 99) { // crystal veins inside 'c' tiles
          const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
          const ccx = tx * TILE + 2 + hash2(tx, ty, 51) * 4, ccy = ty * TILE + 2 + hash2(tx, ty, 52) * 4;
          const dx = x + 0.5 - ccx, dy = y + 0.5 - ccy;
          const sh = Math.abs(dx) * 1.7 + Math.abs(dy);
          if (sh < 4.2) {
            const lv = sh < 1.3 ? 4 : dx + dy < 0 ? 3 : 2;
            const cc = RAMP.violet[lv];
            put(i, cc, LAYER.SOLID);
            glow(i, cc, lv === 4 ? 10 : lv === 3 ? 4 : 2, GLOW.SHIMMER);
          }
        }
        continue;
      }
      // ----- air -----
      aux[i * 4] = 128; aux[i * 4 + 1] = 128;
      if (skyAt(x, y)) {
        const t = Math.min(1, y / 60);
        let c = pick(RAMP.sky, t * 2.2 + (fbm(x * 0.05, y * 0.12, 61) - 0.5) * 1.2);
        if (hash2(x, y, 62) > 0.985) { c = RAMP.sky[4]; glow(i, c, 2, GLOW.PULSE); }
        const md = Math.hypot(x + 0.5 - MOON.x, y + 0.5 - MOON.y);
        if (md < MOON.r) {
          c = md > MOON.r - 1.2 ? RAMP.sky[4] : vnoise(x * 0.5, y * 0.5, 63) > 0.62 ? RAMP.ember[5] : RAMP.ember[6];
          glow(i, c, 14, GLOW.STEADY);
        }
        put(i, c, LAYER.SKY);
        continue;
      }
      // back wall: big dark bricks, background pillars, ivy, a banner
      const cy = Math.floor(y / 10), cyy = y % 10;
      const off = (cy & 1) * 11;
      const bx = Math.floor((x + off) / 22), bxx = (x + off) % 22;
      let t = 2 + (hash2(bx, cy, 71) > 0.55 ? 1 : 0);
      if (hash2(x, y, 72) > 0.9) t -= 1;
      if (cyy === 0 || bxx === 0) t = 0;
      if (hash2(bx, cy, 73) > 0.93 && cyy > 1 && bxx > 1) t = 1; // missing brick
      const back = [RAMP.ink[0], RAMP.ink[1], RAMP.ink[2], RAMP.stone[0], RAMP.stone[1]];
      let c = pick(back, t);
      const px = x % 128;
      if (px >= 54 && px < 70) c = pick(back, px === 54 || px === 69 ? 1 : px < 58 ? 4 : 3) ; // pillars
      if (fbm(x * 0.045, y * 0.06, 74) > 0.64) c = hash2(x, y, 75) > 0.5 ? RAMP.moss[1] : RAMP.moss[0];
      if (x >= 300 && x < 314 && y >= 92 && y < 136 + Math.floor(hash2(x, 0, 76) * 6)) { // tattered banner
        const bt = x === 300 || x === 313 ? 0 : (y - 92) % 12 < 2 ? 2 : 1;
        c = RAMP.ember[bt];
        if (Math.abs(x - 306.5) + Math.abs(((y - 92) % 16) - 8) < 3) c = RAMP.ember[4];
      }
      if (y === 92 && x >= 298 && x < 316) c = RAMP.earth[2];
      put(i, c, LAYER.BACK);
    }
  }

  // 6. Decorations in the air on the play plane: grass, roots, mushrooms, coals.
  for (let y = 1; y < H - 1; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (solid[i]) continue;
      const below = solid[i + W] && kind[i + W] === 35, above = solid[i - W] && kind[i - W] === 35;
      if (below && vnoise(x * 0.15, y * 0.3, 81) > 0.45) {
        const hgt = 1 + Math.floor(hash2(x, y, 82) * 3.5);
        for (let k = 0; k < hgt; k++) {
          const j = i - k * W;
          if (j < 0 || solid[j]) break;
          put(j, pick(RAMP.moss, 6 - k - (x & 1)), LAYER.DECO);
        }
      }
      if (above && hash2(x, y, 83) > 0.9) {
        const len = 2 + Math.floor(hash2(x, y, 84) * 7);
        for (let k = 0; k < len; k++) {
          const j = i + k * W;
          if (j >= N || solid[j]) break;
          put(j, k === len - 1 ? RAMP.earth[2] : RAMP.earth[1], LAYER.DECO);
        }
      }
    }
  }
  for (const [tx, ty] of MUSHROOMS) {
    const baseY = ty * TILE;
    const n = 3 + Math.floor(hash2(tx, ty, 90) * 3);
    for (let m = 0; m < n; m++) {
      const mx = tx * TILE + 4 + Math.round((hash2(tx, m, 91) - 0.5) * 14);
      const tall = 2 + Math.floor(hash2(tx, m, 92) * 5);
      const hw = 1 + Math.floor(hash2(tx, m, 93) * 3);
      for (let k = 1; k <= tall; k++) {
        const i = (baseY - k) * W + mx;
        if (!solid[i]) put(i, k === 1 ? RAMP.stone[3] : RAMP.stone[4], LAYER.DECO);
      }
      const capY = baseY - tall - 1;
      for (let r = 0; r <= Math.ceil(hw / 1.5); r++) {
        const w = r === 0 ? hw : Math.max(0, hw - r);
        for (let dx = -w; dx <= w; dx++) {
          const x = mx + dx, y = capY - r, i = y * W + x;
          if (x < 0 || x >= W || y < 0 || solid[i]) continue;
          const lv = r === 0 ? 2 : r === 1 && hw > 1 ? 4 : 5;
          put(i, RAMP.teal[lv], LAYER.DECO);
          glow(i, RAMP.teal[lv], r === 0 ? 2 : 6, GLOW.PULSE);
        }
      }
    }
  }
  { // coals in the brazier bowl
    for (let dx = -6; dx <= 6; dx++) {
      const x = BRAZIER.x + dx, y = BRAZIER.y - 9, i = y * W + x;
      const c = hash2(dx, 0, 95) > 0.5 ? RAMP.ember[3] : RAMP.ember[2];
      put(i, c, LAYER.SOLID);
      aux[i * 4] = 128; aux[i * 4 + 1] = 0; aux[i * 4 + 2] = 0;
      glow(i, c, 8, GLOW.COALS);
    }
  }

  return { albedo, emis, aux, ms: performance.now() - t0 };
}

// ---------- palette lookup (OKLab nearest colour) ----------
function oklab(r: number, g: number, b: number): [number, number, number] {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  r = lin(r); g = lin(g); b = lin(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/**
 * 32³ table from sRGB to "which two palette colours, and how much of the second".
 * r = nearest index, g = second index, b = share of the second (0..0.5) × 255.
 * The grade shader picks between the two with a 4×4 Bayer threshold, so a
 * smooth gradient becomes a clean two-colour dither, and colours far from any
 * pair stay flat.
 */
export function buildPaletteLUT(size = 32): Uint8Array {
  const pal = PALETTE.map((c) => oklab(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255));
  const CW = 1.3; // chroma weight
  const MAX_PAIR = 0.16; // don't dither between colours farther apart than this (OKLab)
  const dist2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + CW * ((a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
  const out = new Uint8Array(size * size * size * 4);
  const order = PALETTE.map((_, i) => i);
  const d = new Float64Array(PALETTE.length);
  let o = 0;
  for (let b = 0; b < size; b++) for (let g = 0; g < size; g++) for (let r = 0; r < size; r++) {
    const c = oklab(r / (size - 1), g / (size - 1), b / (size - 1));
    for (let k = 0; k < pal.length; k++) d[k] = dist2(c, pal[k]);
    order.sort((x, y) => d[x] - d[y]);
    const i1 = order[0];
    const p1 = pal[i1];
    let i2 = i1, bestT = 0, bestE = Infinity;
    for (let n = 1; n < 6; n++) {
      const j = order[n], p2 = pal[j];
      const seg = [p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]];
      const len2 = seg[0] ** 2 + CW * (seg[1] ** 2 + seg[2] ** 2);
      if (len2 > MAX_PAIR * MAX_PAIR || len2 === 0) continue;
      const t = Math.max(0, Math.min(0.5, ((c[0] - p1[0]) * seg[0] + CW * ((c[1] - p1[1]) * seg[1] + (c[2] - p1[2]) * seg[2])) / len2));
      const e = dist2(c, [p1[0] + seg[0] * t, p1[1] + seg[1] * t, p1[2] + seg[2] * t]);
      if (e < bestE) { bestE = e; bestT = t; i2 = j; }
    }
    out[o++] = i1; out[o++] = i2; out[o++] = Math.round(bestT * 255); out[o++] = 255;
  }
  return out;
}

/** The palette as a 64×1 RGBA8 strip for the shader. */
export function paletteTexels(): Uint8Array {
  const out = new Uint8Array(64 * 4);
  PALETTE.forEach((c, i) => { out[i * 4] = (c >> 16) & 255; out[i * 4 + 1] = (c >> 8) & 255; out[i * 4 + 2] = c & 255; out[i * 4 + 3] = 255; });
  return out;
}
