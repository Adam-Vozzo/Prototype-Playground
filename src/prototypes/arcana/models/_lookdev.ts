import { defineScene } from '../engine/kit';
import { R, fbm, hash, noise, pick } from '../engine/color';
const skyOnly = (sky: Parameters<import('../engine/kit').Kit['sky']>[0], light: Parameters<import('../engine/kit').Kit['light']>[0]) => defineScene({ loop: 8, build(k) {
  k.sky(sky); k.light(light);
  k.land({ rect: [-900, -1300, 900, 200], cell: 8, texel: 1.4, height: (x, z) => 40 * noise(x / 160, z / 150) + 10 * noise(x / 40, z / 40) - 20, color: (x, z) => pick(R.olive, 0.35 + 0.5 * fbm(x / 30, z / 14) + 0.12 * hash(x, z)) });
  k.world({ eye: [0, 90, 330], at: [0, 130, 0], fit: [200, 380] });
}, audio: { layers: [] } });
export const storm = skyOnly({ stops: [[-0.2, 0xb8c0bc], [0.02, 0xd9d8c8], [0.12, 0xa9bcc4], [0.3, 0x7295ac], [0.6, 0x47708f], [1, 0x2c5072]], disc: { dir: [-0.5, 0.32, -1], size: 0, color: 0xfff0c8 }, clouds: { cover: 0.56, light: 0xf3ece0, dark: 0x7d8ba3, scale: 3.2, drift: 1.6, from: -0.02, to: 0.9 } },
  { dir: [-0.5, 0.75, 0.55], tones: 'storm', fog: { color: 0xd0d2c8, near: 500, far: 1900, max: 0.8 } });
export const gold = skyOnly({ stops: [[-0.2, 0xe9c9a0], [0.02, 0xf4d8a4], [0.14, 0xd9cfb4], [0.34, 0x8fb4bd], [0.7, 0x4c86a6], [1, 0x2f6288]], disc: { dir: [0.1, 0.36, -1], size: 0.13, color: 0xffe6a4, rays: 56, power: 0.22, halo: 0.45 }, clouds: { cover: 0.42, light: 0xfff4e0, dark: 0xb9a9b4, scale: 2.6, from: 0.0, to: 0.5 } },
  { dir: [0.1, 0.6, -0.6], tones: 'gold', fog: { color: 0xf2d9b0, near: 500, far: 1900, max: 0.8 } });
export const night = skyOnly({ stops: [[-0.2, 0x2a3558], [0.02, 0x3a4a72], [0.14, 0x243560], [0.4, 0x141f45], [1, 0x0a1230]], stars: 0.8, disc: { dir: [0.25, 0.42, -1], size: 0.1, color: 0xf6ecc6, rays: 32, power: 0.12, halo: 0.5 }, clouds: { cover: 0.34, light: 0x8896b8, dark: 0x1d2850, scale: 2.8, from: 0.0, to: 0.4 } },
  { dir: [0.25, 0.6, -0.6], tones: 'night', sun: 0xcfe0ff, fog: { color: 0x34456e, near: 500, far: 1900, max: 0.8 } });
export const studio = defineScene({ loop: 6, build(k) {
  k.world({ eye: [0, 60, 500], at: [0, 42, 0], fit: [200, 110], focus: { sharp: 60, fade: 200, strength: 1 } });
  k.sky({ stops: [[-0.2, 0xe9c9a0], [0.02, 0xf4dcae], [0.14, 0xc9d3cb], [0.34, 0x7fb0c4], [0.7, 0x3f79a0], [1, 0x285a86]], disc: { dir: [-0.42, 0.34, -1], size: 0.085, color: 0xffeab0, rays: 48, power: 0.2 }, clouds: { cover: 0.5, light: 0xfff2dc, dark: 0x9aa9c0, scale: 2.4, from: 0.0, to: 0.8 } });
  k.light({ dir: [-0.5, 0.75, 0.55], tones: 'gold', rim: { color: 0xffd9a0, power: 0.7, dir: [-0.6, 0.5, -0.8] }, ground: 0xb98a4a, area: { r: 150, at: [0, 40, 0] }, fog: { color: 0xf0d8b0, near: 900, far: 1600, max: 0.5 } });
  k.clay('floor', { res: 1, cull: 'z-y-', soft: 3, crisp: 0, ink: false }, (c) => c.hill(-130, -90, 130, 70, -8, 14, (x, z) => 4 * noise(x / 30, z / 24), 0xc9a878, 0.5));
  k.clay('gold', { res: 2 }, (c) => c.at([-78, 4, 10], 0, () => c.metal(() => { c.lathe(0, 0, 0, [[0, 11], [2, 11], [4, 4], [14, 3], [16, 5], [20, 12], [32, 15], [33, 13.6], [21, 10], [21, 0]], 0xe6b23e, { r: 0.4 }); c.ball(0, 9, 0, 4, 0xe6b23e); })));
  k.clay('steel', { res: 2 }, (c) => c.at([-44, 4, 14], 0, () => { c.metal(() => { c.ball(0, 18, 0, [12, 14, 13], 0xaebecb); c.soft(1.5, () => c.cut(() => c.box(0, 16, 12, 16, 4, 12, 1, 0x20222c))); c.limb([0, 26, 8], [0, 32, -12], 1.6, 1.2, 0xe6b23e); }); c.ball(0, 16, 1, [10, 8, 10], 0x1c1a26); }));
  k.clay('robe', { res: 2 }, (c) => c.at([0, 4, 0], 0, () => {
    c.lathe(0, 0, 0, [[0, 22], [20, 17], [44, 10], [58, 12], [66, 5]], 0x9c2433, { folds: [9, 0.2, 0, 1], sz: 0.8 });
    c.lathe(0, 0, 0, [[0, 22.6], [3, 22.2]], 0xe6b23e, { folds: [9, 0.2, 0, 1], sz: 0.8, r: 0.3 });
    c.soft(3, () => c.limb([0, 62, 0], [0, 70, 1], 4, 4, 0xe9b98c)); c.soft(2, () => c.ball(0, 78, 1, [7.5, 9, 8], 0xe9b98c));
    c.ball(0, 82, -2, [8.6, 8.4, 8.4], 0x5a2c1e); c.cut(() => c.ball(0, 77, 9, [6.4, 9, 7], 0)); c.soft(2, () => c.ball(0, 77, 2, [7, 8.4, 7.4], 0xe9b98c));
  }));
  k.clay('cape', { res: 2 }, (c) => c.sheet((u, v) => [(u - 0.5) * (18 + 40 * v), 66 - 58 * v, -10 - 12 * v + 3.5 * Math.sin(u * 19) * v], 1.6, (u, v, s) => (Math.abs(u - 0.5) > 0.47 || v > 0.95 ? 0xe6b23e : s > 0 ? 0xefe2c4 : 0x24507e)));
  k.clay('cloud', { res: 1, soft: 3, crisp: 0 }, (c) => c.at([72, 40, -20], 0, () => c.soft(9, () => { for (const [x, y, z, r] of [[-26, 0, 0, 11], [-10, 7, 2, 16], [8, 10, -2, 19], [24, 3, 2, 14], [38, -2, 0, 9], [0, -3, 8, 13]]) c.ball(x, y, z, [r * 1.15, r * 0.9, r], 0xf4ece0); })));
  k.clay('tree', { res: 1.5 }, (c) => c.at([62, 4, 24], 0, () => { c.tube([[0, 0, 0], [1, 10, 0], [-1, 22, 1]], [2.6, 1.4], 0x6b4228); c.soft(3, () => { for (const [x, y, z, r] of [[0, 28, 0, 9], [-6, 23, 3, 6], [6, 24, -2, 7], [1, 35, 0, 6]]) c.ball(x, y, z, r, 0x4f7f3c); }); }));
}, audio: { layers: [] } });
