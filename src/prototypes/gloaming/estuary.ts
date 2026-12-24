import * as T from 'three';
import { paint, grain } from './paint';
import { field } from './patina';

export function cloudbank() {
  const sky = paint(1280, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    for (const [i, col] of [
      [0, '#131c30'],
      [0.29, '#36405a'],
      [0.39, '#687080'],
      [0.45, '#c88d76'],
      [0.493, '#ffda97'],
      [0.51, '#ac9485'],
      [0.57, '#667076'],
      [1, '#354258'],
    ] as const)
      g.addColorStop(i, col);
    c.fillStyle = g;
    c.fillRect(0, 0, 1280, 512);
    const pixels = c.getImageData(0, 0, 1280, 512);
    for (let y = 65; y < 257; y++)
      for (let x = 0; x < 1280; x++) {
        const u = x / 1280,
          v = y / 512;
        const z =
          field(u, v, 12, 26, 8) * 0.51 +
          field(u, v, 23, 63, 40) * 0.28 +
          field(u, v, 57, 154, 32) * 0.13 +
          field(u, v, 129, 320, 14) * 0.08;
        const w = Math.max(0, Math.min(1, (z - 0.23) * 2.17)) * Math.min(1, (y - 65) / 70, (257 - y) / 22);
        const k = 4 * (x + 1280 * y);
        const l = 20 * Math.exp(-Math.abs(z - 0.35) * 35);
        for (let j = 0; j < 3; j++)
          pixels.data[k + j] = pixels.data[k + j] * (1 - w) + w * ([50, 56, 77][j] + 2 * Math.max(0, y - 201)) + l;
      }
    c.putImageData(pixels, 0, 0);
    grain(c, 10);
  });
  sky.wrapS = T.RepeatWrapping;
  return sky;
}

export function tide(scene: T.Scene) {
  const wet = paint(256, 128, (c) => {
    const p = c.getImageData(0, 0, 256, 128);
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 256; x++) {
        const u = x / 256,
          v = y / 128;
        const a = field(u, v, 9, 66, 12) * 0.53 + field(u, v, 19, 103, 5) * 0.31 + field(u, v, 5, 14, 2) * 0.16;
        const k = (y * 256 + x) * 4;
        p.data[k] = a * 64 + 11;
        p.data[k + 1] = a * 91 + 22;
        p.data[k + 2] = a * 94 + 32;
        p.data[k + 3] = 255;
        if (a > 0.761) {
          p.data[k] += 54;
          p.data[k + 1] += 46;
          p.data[k + 2] += 22;
        }
      }
    c.putImageData(p, 0, 0);
  });
  wet.wrapS = wet.wrapT = T.RepeatWrapping;
  wet.repeat.set(7, 15);
  const water = new T.Mesh(new T.PlaneGeometry(146, 146), new T.MeshBasicMaterial({ map: wet }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1.695;
  scene.add(water);
  return (time: number) => {
    wet.offset.set(time * 0.008, time * -0.012);
  };
}
