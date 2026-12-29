import * as T from 'three';
import { Batch, sigil, type Point } from './mesh';
import { ground, rng } from './geography';
import { fences } from './fences';
import type { Valley } from './roam';
import type { Place } from './echo';

const { sin, cos, PI } = Math;
const oak = 0x764635,
  timber = 0x4a3030,
  end = 0xe5b478,
  iron = 0x384053,
  rope = 0xc68c54,
  copper = 0xa75536,
  gold = 0xf7b74c,
  ash = 0x71666a,
  slate = 0x383949,
  blue = 0x26638b,
  sky = 0x6ab8cb,
  linen = 0xeddbb2,
  red = 0xb4442c;
const board = [0x945535, 0x7c4932, 0x9c6541, 0xa5623d, 0x865138];
const stones = [0x615657, 0x7d6c68, 0x8e7971, 0x6a6064];
const byWater: Place[] = ['plank', 'sluice', 'iva', 'shear', 'post', 'north', 'cradle', 'arch', 'echo'];

// Main shapes are batched by site. Only wheels, rigging and signal fires
// need separate transforms. Every station has a clear side facing the work.
export function storyProps(v: Valley) {
  const root = new T.Group(),
    o = v.s.opening!;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!,
    glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, '#ffd693');
  glow.addColorStop(0.28, '#ffad52ab');
  glow.addColorStop(1, '#ed701600');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  const glowMap = new T.CanvasTexture(c);
  glowMap.colorSpace = T.SRGBColorSpace;
  const move: ((t: number) => void)[] = [];
  for (const [id, p] of v.destinations) {
    if (byWater.includes(id) || id.startsWith('hut')) continue;
    const group = new T.Group(),
      b = new Batch(true),
      rand = rng(1471 + p.id);
    group.userData.site = p;
    group.position.set(p.x, ground(p.x, p.z), p.z);
    const beam = (a: Point, c: Point, r: number, col = oak, r2 = r) => b.beam(a, c, r, r2, col, 9);
    const post = (x: number, z: number, h: number, w = 0.12, base = -0.6, col = oak) =>
      beam([x, base, z], [x, h, z], w, col, w * 0.85);
    function pennon(x: number, y: number, z: number, c: number, show = () => true) {
      const cloth = new Batch(),
        a: Point = [0, 0, 0],
        d: Point = [0, -0.65, 0];
      cloth.quad(a, d, [0.68, -0.58, 0.08], [0.68, 0.04, 0.08], c);
      cloth.tri([0.68, 0.04, 0.08], [0.68, -0.58, 0.08], [1.3, -0.21, -0.1], c);
      cloth.tri([0.16, -0.07, 0.04], [0.26, -0.5, 0.05], [0.53, -0.27, 0.08], linen);
      const banner = cloth.finish();
      banner.position.set(x, y, z);
      group.add(banner);
      move.push((t) => {
        banner.visible = show();
        banner.rotation.y = 0.35 + 0.18 * sin(t * 2.2 + p.id);
        banner.rotation.z = 0.08 * sin(t * 4 + p.id);
      });
    }
    function wheel(x: number, y: number, z: number, r: number, gear = false, target = b) {
      const at = (a: number, rad: number): Point => [x + cos(a) * rad, y + sin(a) * rad, z];
      target.beam([x, y, z - 0.16], [x, y, z + 0.16], r * 0.25, r * 0.2, gear ? copper : iron, 12);
      target.beam([x, y, z + 0.16], [x, y, z + 0.21], r * 0.12, r * 0.12, gold, 8);
      for (let i = 0; i < 24; i++) {
        const a = (PI * i) / 12;
        target.beam(at(a, 0.86 * r), at(a + PI / 12, 0.86 * r), 0.115 * r, 0.115 * r, gear ? copper : timber, 7);
        if (!(i % 3)) target.beam(at(a, 0), at(a, 0.91 * r), r * 0.072, r * 0.056, gear ? iron : rope);
        if (gear && i % 2) target.beam(at(a, 0.9 * r), at(a, 1.1 * r), 0.105 * r, 0.1 * r, gold, 5);
      }
    }
    function glowing(x: number, y: number, z: number, size: number, on = () => true) {
      const a = new Batch(true);
      a.rock(0, 0, 0, 0.24, 0.38, 0.24, 0xffb645, 0, 1, 0xfff1ae);
      a.rock(0.09, 0.12, 0, 0.11, 0.26, 0.12, 0xffe07f);
      const g = a.finish(true);
      g.position.set(x, y, z);
      group.add(g);
      move.push((t) => {
        g.visible = on();
        g.scale.set(size, size * (1 + 0.15 * sin(t * 7) + 0.11 * sin(13 * t)), size);
      });
    }
    function wall(x: number, y: number, z: number, w: number, h: number, d: number) {
      const rows = Math.ceil(h / 0.39);
      for (let i = 0; i < rows; i++) {
        const count = 1 + Math.floor(w * 0.87) + (i % 2);
        for (let j = 0; j < count; j++)
          b.box(
            x - w * 0.5 + (w * (j + 0.5)) / count,
            y + (h * (i + 0.5)) / rows,
            z + 0.04 * rand(),
            w / count - 0.014,
            h / rows - 0.018,
            d,
            stones[(i + j * 3) % 4],
          );
      }
    }
    function roof(z: number, h: number, r: number, depth: number) {
      const high = h + r * 0.83;
      for (const side of [-1, 1]) {
        const at = (f: number, d: number, bias = 0): Point => [side * f * r, high - r * f * 0.83 + bias, z + d];
        const n = Math.ceil(depth / 0.5);
        b.quad(at(0, -depth / 2), at(0, depth / 2), at(1, depth / 2), at(1, -depth / 2), slate);
        for (let j = 0; j < 6; j++) {
          for (let i = 0; i < n; i++) {
            const d = depth * (i / n - 0.5),
              q = d + depth / n - 0.019,
              f = j / 6 + 0.012,
              g = f + 1 / 6 + 0.03 * rand(),
              c = [0x48404a, 0x59464a, 0x553b3c, 0x513f45][(rand() * 4) | 0];
            b.quad(at(f, d, 0.02), at(g, d, 0.1), at(g, q, 0.1), at(f, q, 0.02), c);
          }
        }
        for (const endZ of [-depth / 2, depth / 2]) {
          beam(at(-0.14, endZ), at(1.08, endZ), 0.118, oak);
          beam(at(-0.09, endZ + 0.04, 0.1), at(1.04, endZ + 0.04, 0.1), 0.048, rope);
          beam(at(0.97, endZ), at(1.16, endZ, 0.5), 0.11, gold, 0.04);
        }
        beam(at(1, -depth / 2), at(1, depth / 2), 0.13, timber);
      }
      beam([0, high + 0.1, z - depth * 0.53], [0, high + 0.1, z + depth * 0.53], 0.115, copper);
    }
    function cottage(workshop: boolean) {
      wall(0, -1.4, -3.24, 4, 1.74, 3.84);
      for (let i = 0; i < 10; i++) b.box((i - 4.5) * 0.4, 0.38, -3.22, 0.389, 0.14, 3.93, board[i % 5]);
      for (const side of [-1, 1]) {
        for (const z of [-1.45, -5.07]) {
          post(side * 1.86, z, 3.32, 0.195, 0.22, timber);
          beam([side * 1.85, 2, z], [side * 0.78, 3.21, z], 0.106, oak);
          b.box(0, 3.17, z, 4, 0.25, 0.23, timber);
          b.tri([-1.9, 3.25, z], [1.9, 3.25, z], [0, 5.06, z], oak);
        }
        for (let i = 0; i < 9; i++)
          b.box(side * 1.92, 1.74, -4.93 + 0.411 * i, 0.145, 2.72, 0.396, board[(i + 1) % 5]);
      }
      for (let i = 0; i < 11; i++) b.box((i - 5) * 0.347, 1.74, -5.08, 0.337, 2.72, 0.15, board[i % 5]);
      if (!workshop) {
        for (let i = 0; i < 10; i++) b.box((i - 4.5) * 0.38, 1.74, -1.49, 0.37, 2.72, 0.18, board[i % 5]);
        b.box(-0.46, 1.48, -1.33, 1.25, 2.2, 0.24, timber);
        b.box(0.95, 1.92, -1.32, 1, 1.24, 0.16, iron);
        for (const i of [-1, 1])
          for (const j of [-1, 1]) b.box(0.95 + i * 0.215, 1.92 + j * 0.25, -1.22, 0.37, 0.42, 0.05, 0xffcc68);
        b.box(0, 0.17, -1.01, 2, 0.3, 0.64, ash);
      }
      sigil(b, 0, 3.91, -1.24, 1.04, end, 1);
      roof(-3.25, 3, 2.58, 4.86);
      b.box(1.53, 2.8, -0.81, 0.07, 0.62, 0.07, iron);
      glowing(1.53, 2.46, -0.81, 0.88);
      b.box(1.53, 2.65, -0.81, 0.37, 0.1, 0.37, iron);
      b.box(1.53, 2.24, -0.81, 0.34, 0.08, 0.34, copper);
    }
    function rig(x: number, y: number, z: number, h: number, w: number) {
      for (const side of [-1, 1]) {
        post(x + w * side, z, y + h, 0.095, y - 0.22);
        b.box(x + w * side, y, z, 0.23, 0.2, 1.04, timber);
      }
      for (const a of [y + 0.32, y + h - 0.18]) beam([x - w - 0.16, a, z], [x + w + 0.16, a, z], 0.1, rope);
      for (let i = -8; i <= 8; i++) {
        const u = x + (w * i) / 10;
        b.box(u, y + h * 0.53, z + 0.1, w * 0.102, h - 0.73 + 0.04 * sin(i), 0.056, i % 6 ? linen : blue);
        for (const a of [0.29, 0.35]) b.box(u, y + a * h, z + 0.14, w * 0.1, 0.05, 0.04, red);
      }
    }
    function coil(x: number, y: number, z: number) {
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 16; i++) {
          const a = (PI * i) / 8,
            c = a + PI / 8;
          beam(
            [x + 0.29 * cos(a), y + j * 0.082, z + 0.29 * sin(a)],
            [x + 0.29 * cos(c), y + j * 0.082, z + 0.29 * sin(c)],
            0.053,
            i % 4 ? rope : end,
          );
        }
    }
    for (const [x, z, endX, endZ] of fences[id] ?? []) {
      const side = x === endX;
      const y = (u: number, v: number) => ground(p.x + u, p.z + v) - group.position.y;
      const dx = (endX - x) / 2,
        dz = (endZ - z) / 2;
      for (let i = 0; i <= 2; i++) {
        const a = x + i * dx,
          b = z + i * dz;
        const h = y(a, b);
        if (!side) post(a, b, h + 1.36, 0.109, h - 0.45);
        if (i === 2) break;
        for (const level of [0.43, 0.96])
          beam(
            [a, h + level, b],
            [a + dx, y(a + dx, b + dz) + level, b + dz],
            0.091,
            side ? timber : board[i + 1],
          );
      }
    }
    switch (id) {
      case 'woolly':
      case 'stile': {
        // The snapped rail lies against the fence, leaving the gap open.
        beam([0, 1, -0.5], [-1.6, 0.14, -0.42], 0.092, rope);
        for (let i = 0; i < 6; i++)
          b.rock(0.035 - 0.064 * i, 1.1 - i * 0.078, -0.34, 0.18, 0.2, 0.18, i % 3 ? blue : sky, 0.22);
        if (id === 'stile') {
          for (let j = 0; j < 3; j++) b.rock(j * 0.88 - 1.6, 0.42, -2, 0.98, 0.83, 1, 0xb87f37, 0.18, 1, 0xffc668);
        }
        break;
      }
      case 'way':
      case 'island': {
        for (let j = 0; j < 8; j++) b.box((j - 3.5) * 0.34, 0.39, -0.48, 0.328, 0.19, 1.28, board[j % 5], 0.08);
        for (const side of [-1, 1]) {
          for (let j = 0; j < 3; j++)
            b.box(0, 0.52 + j * 0.18, -0.48 + side * 0.61, 2.8 - j * 0.18, 0.166, 0.12, board[(3 + j) % 5]);
          beam([side, 0.35, -0.46], [side * (id === 'way' ? 2.9 : 1.72), 0.11, -0.83], 0.09, timber);
        }
        if (id === 'way') {
          wheel(-0.76, 0.52, 0.27, 0.64);
          wheel(-0.76, 0.53, -1.27, 0.65);
          wheel(1.12, 0.35, 0.37, 0.45);
        }
        b.rock(0.2, 1, -0.3, 1, 0.59, 0.9, blue, 0.73, 1, sky);
        b.box(0.2, 0.87, 0.14, 0.69, 0.6, 0.1, blue, 0.14);
        break;
      }
      case 'trace':
      case 'bells':
      case 'drag':
      case 'keel':
      case 'leverhead':
        post(0, -0.38, 1.48, 0.22);
        post(0.8, -0.38, 1.48, 0.19);
        beam([-0.39, 1.14, -0.38], [1.22, 1.14, -0.38], 0.139, iron);
        for (let i = 0; i < 8; i++)
          beam([0.12 + 0.07 * i, 1.14, -0.38], [0.19 + 0.07 * i, 1.14, -0.38], 0.23, i % 2 ? rope : end);
        if (id === 'leverhead') wheel(0.38, 1.02, 0.04, 0.78, true);
        else coil(-0.4, 0.079, 0.05);
        break;
      case 'lever':
      case 'cedar':
        for (const side of [-1, 1]) for (const z of [-1.7, -4.7]) post(side * 1.44, z, 1.84, 0.15);
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 5 - j; i++) {
            const x = (i - (4 - j) / 2) * 0.54,
              y = 0.25 + 0.455 * j,
              z = -1.51 + 0.19 * rand();
            beam([x, y, -5], [x, y, z], 0.26, board[(i + j) % 5]);
            beam([x, y, z], [x, y, z + 0.027], 0.205, end);
            beam([x, y, z + 0.03], [x, y, z + 0.04], 0.098, rope);
          }
        b.rock(0, 0.26, 0, 0.83, 0.8, 0.9, oak, 1, 1, end);
        break;
      case 'loom':
      case 'canvas':
      case 'flag':
        cottage(id !== 'flag');
        if (id !== 'flag') rig(0, 0.51, -1.52, 2.09, 1.34);
        else {
          post(-1.5, -0.65, 3.2, 0.1);
          pennon(-1.5, 3.22, -0.65, blue);
        }
        break;
      case 'smith':
      case 'tar': {
        if (id === 'smith') cottage(true);
        const x = id === 'smith' ? -0.97 : 0,
          z = -3.35;
        wall(x, 0.06, z, 1.53, 1.2, 1.42);
        wall(x, 2.18, z, 1.23, 0.98, 1.2);
        wall(x, 3.15, z, 0.91, id === 'smith' ? 3.55 : 1.28, 0.87);
        for (const side of [-1, 1]) wall(x + side * 0.68, 1.14, z, 0.28, 1.06, 1.41);
        for (let i = 0; i < 5; i++) glowing(x + rand() - 0.5, 1.42, z + rand() * 0.6, 1 + rand() * 1.2);
        post(0, -0.53, 0.64, 0.38, -0.32, timber);
        if (id === 'smith') {
          b.box(0, 0.8, -0.53, 0.54, 0.26, 0.52, iron);
          b.box(0, 0.99, -0.53, 0.88, 0.21, 0.56, ash);
          beam([0.37, 0.97, -0.53], [0.94, 1.04, -0.53], 0.18, iron, 0.025);
          b.box(-0.15, 1.13, -0.5, 0.43, 0.08, 0.12, copper);
        } else {
          beam([0, 0.6, -0.53], [0, 1.06, -0.53], 0.29, iron, 0.49);
          beam([0, 1.06, -0.53], [0, 1.09, -0.53], 0.46, 0x251c25);
        }
        break;
      }
      case 'reeds':
        for (let j = 0; j < 2; j++) {
          const x = j * 1.98 - 0.99;
          b.box(x, 0.38, -3, 1.94, 0.72, 3.44, timber);
          b.box(x, 0.76, -3, 1.77, 0.08, 3.25, 0x4d8378);
          for (let i = 0; i < 15; i++)
            beam(
              [x - 0.71 + i * 0.1, 0.83, -4.24],
              [x - 0.68 + i * 0.1, 0.81, -1.84 + rand() * 0.58],
              0.032,
              i % 3 ? end : rope,
            );
        }
        rig(0, 0.12, -0.96, 1.49, 0.86);
        break;
      case 'spring':
        for (let i = 0; i < 14; i++) {
          const a = (i * PI) / 7;
          b.box(0.86 * sin(a), 0.29, 0.86 * cos(a), 0.38, 0.98, 0.31, stones[i % 4], a);
        }
        beam([0, 0.49, 0], [0, 0.53, 0], 0.78, 0x427c8a);
        for (const x of [-0.85, 0.85]) post(x, 0, 2.42, 0.12);
        beam([-1.23, 1.86, 0], [1.37, 1.86, 0], 0.124, timber);
        wheel(0, 1.78, 0, 0.43);
        post(0, 0, 1.83, 0.035, 0.3, rope);
        roof(0, 2.38, 1.32, 2.02);
        break;
      case 'print':
      case 'moss':
      case 'secret':
        if (id === 'secret') {
          post(0, -3.25, 4.7, 0.82, -0.8, timber);
          beam([0, 2, -3.25], [1.92, 3.81, -3.54], 0.42, oak, 0.15);
        }
        for (let i = 0; i < 11; i++) {
          const a = (i * PI) / 10;
          b.rock(
            1.3 * cos(a),
            0.22 + sin(a) * 0.69,
            -1.55,
            0.89,
            1 + 0.61 * rand(),
            1.48,
            stones[i % 4],
            rand(),
            1,
            0x85813e,
          );
        }
        b.rock(0, 0.21, -1.61, 1.85, 1.29, 1.35, 0x251e27);
        if (id === 'secret')
          for (let i = 0; i < 8; i++)
            beam(
              [0, 0.15 + i * 0.135, -0.2],
              [0, 0.28 + i * 0.135, -0.2],
              0.39 - 0.004 * i * i,
              i % 2 ? end : rope,
            );
        else
          for (let i = 0; i < 5; i++) b.rock(0.23 * (i % 2), 0.025, 0.28 - i * 0.21, 0.11, 0.05, 0.12, 0x322129);
        break;
      case 'glass':
        for (let i = 0; i < 3; i++)
          beam([cos(i * 2.095) * 0.62, -0.05, sin(i * 2.095) * 0.62], [0, 1.45, 0], 0.077, timber);
        for (let i = 0; i < 6; i++)
          beam(
            [0, 1.77 - i * 0.05, -0.66 + 0.24 * i],
            [0, 1.72 - i * 0.05, -0.42 + 0.24 * i],
            0.087 + 0.026 * i,
            i % 2 ? copper : gold,
          );
        beam([0, 1.47, 0.78], [0, 1.46, 0.81], 0.18, sky);
        break;
      case 'cog': {
        for (const side of [-1, 1]) {
          beam([side * 1.88, -0.69, -3], [0, 5.3, -3], 0.29, timber);
          beam([0, 2.19, -3], [side * 1.61, 4.82, -3], 0.16, oak);
        }
        beam([-2, 4.37, -3], [3.89, 5.83, -3], 0.24, oak);
        beam([3.77, 5.88, -3], [3.77, 1.24, -3], 0.047, rope);
        wheel(3.77, 5.87, -2.85, 0.38);
        wheel(0, 3.26, -2.72, 1.34, true);
        wheel(0, 0.84, -0.42, 0.84, true);
        break;
      }
      case 'counter':
        for (let i = 0; i < 13; i++)
          b.rock(
            (rand() - 0.5) * 3.44,
            0.28 + rand() * 0.88,
            -2.2 - rand() * 2,
            1.27,
            1 + rand() * 1.91,
            1.22,
            stones[i % 4],
            0.13,
          );
        b.box(0, 0.32, -0.48, 1.16, 1, 0.82, ash);
        b.box(0, 0.44, -0.48, 0.24, 1.05, 0.86, iron);
        break;
      case 'vane': {
        for (const side of [-1, 1]) {
          post(side * 1.24, -3, 6.38, 0.23, -0.8, timber);
          beam([side * 1.24, 3.73, -3], [0, 5.72, -3], 0.12, oak);
        }
        beam([-1.74, 5.6, -3], [1.74, 5.6, -3], 0.24, oak);
        const bell = new Batch(true);
        bell.beam([0, 0, 0], [0, -1.03, 0], 0.36, 0.64, copper, 18);
        bell.beam([0, -1, 0], [0, -1.31, 0], 0.61, 0.83, gold, 18);
        bell.beam([0, -1.31, 0], [0, -1.34, 0], 0.72, 0.72, iron, 18);
        bell.beam([0, -1.1, 0], [0, -1.67, 0], 0.14, 0.14, copper, 10);
        bell.beam([0, -1.55, 0], [0, -4.61, 0], 0.043, 0.043, rope, 7);
        const bob = bell.finish();
        bob.position.set(0, 5.35, -3);
        group.add(bob);
        move.push((t) => {
          bob.rotation.z = o.tasks.includes('vane') ? 0 : 0.13 * sin(t * 2.66);
        });
        pennon(-1.25, 6.38, -3, red);
        coil(0, 0.09, -0.58);
        break;
      }
      case 'watcher':
      case 'overlook': {
        const high = id === 'overlook';
        if (high) {
          post(0, -3.24, 7.45, 0.17);
          pennon(0, 7.38, -3.24, red, () => o.finished);
          for (const side of [-1, 1]) beam([side * 1.4, -0.49, -3.07], [0, 3.98, -3.24], 0.13, oak);
        }
        for (let i = 0; i < 6; i++)
          b.rock(0, i * 0.24, -0.34, 1.47 - i * 0.12, 0.41, 1.18 - i * 0.09, stones[i % 4], i * 0.46);
        beam([0, 1.32, -0.34], [0, 1.69, -0.34], 0.41, iron, 0.72);
        for (let i = 0; i < 6; i++) {
          const a = (i * PI) / 3;
          beam(
            [0.35 * cos(a), 1.71, -0.34 + 0.35 * sin(a)],
            [-0.16 * cos(a), 2.08, -0.34 - 0.16 * sin(a)],
            0.085,
            timber,
          );
          const flame = new Batch(),
            size = 0.85 + 0.44 * rand(),
            speed = 3.8 + rand() * 3.1;
          flame.beam([0, 0, 0], [0, 0.31, 0], 0.14, 0.186, 0xff7321, 6);
          flame.beam([0, 0.31, 0], [0.21, 0.84, 0], 0.186, 0.006, 0xffad2a, 6);
          flame.beam([0, 0.12, 0.11], [0, 0.57, 0.13], 0.158, 0.008, 0xfff39c, 5);
          const f = flame.finish(true);
          f.position.set(0.24 * cos(a), 1.68, -0.34 + 0.24 * sin(a));
          f.rotation.y = a;
          group.add(f);
          move.push((t) => {
            f.visible = o.tasks.includes(id);
            f.scale.y = size * (1.1 + 0.26 * sin(speed * t + a) + 0.18 * sin(11 * t + i));
            f.rotation.z = 0.12 + 0.18 * sin(t * 4 + a);
          });
        }
        const halo = new T.Sprite(
          new T.SpriteMaterial({
            map: glowMap,
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
          }),
        );
        group.add(halo);
        halo.position.set(0, 2.06, -0.34);
        move.push((t) => {
          halo.visible = o.tasks.includes(id);
          halo.scale.setScalar(3.4 + 0.27 * sin(6 * t));
          halo.material.opacity = 0.56 + 0.08 * sin(7 * t);
        });
        break;
      }
      case 'finalFerry':
      case 'finalLift':
        for (const side of [-1, 1]) {
          post(side * 1.93, -0.24, 2.94, 0.12);
          pennon(
            side * 1.93,
            2.9,
            -0.24,
            red,
            () => o.built && (o.tasks.includes('spare') || o.choice === (id === 'finalLift' ? 'lift' : 'ferry')),
          );
        }
        break;
    }
    group.add(b.finish());
    root.add(group);
  }
  return {
    root,
    update(reduced: boolean) {
      const t = reduced ? 0 : v.s.time;
      for (const fn of move) fn(t);
    },
  };
}
