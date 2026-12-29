import type { Camera } from './stack';
import { grey, rgb } from './stack';

// Integer cells are centred on (x,z) with their bottom at y. Zero in the
// material buffer is air. Black pigment is an opaque, collidable material.
export class Volume {
  private cells: Array<[number, number, number, number]> = [];
  private field?: Field;

  dot(x: number, y: number, z: number, colour: number) {
    this.cells.push([Math.round(x), Math.round(y), Math.round(z), colour]);
  }

  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, colour: number) {
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) this.dot(x, y, z, colour);
  }

  disc(x: number, y: number, z: number, radius: number, colour: number) {
    const r = Math.floor(radius);
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++)
      if (i * i + j * j <= radius * radius) this.dot(x + i, y, z + j, colour);
  }

  // Compact once after modelling. All placements share the same occupied
  // cells for ray traversal, hit testing and prediction.
  bake(): Field {
    if (this.field) return this.field;
    let r = 0, bottom = 0, top = 0;
    for (const [x, y, z] of this.cells) {
      r = Math.max(Math.abs(x), Math.abs(z), r);
      bottom = Math.min(bottom, y);
      top = Math.max(top, y + 1);
    }
    const w = 2 * r + 1, size = w * w * (top - bottom);
    const data = new Uint32Array(size * 3);
    for (const [x, y, z, colour] of this.cells) {
      const i = ((y - bottom) * w + z + r) * w + x + r;
      const n = colour & 255, neutral = colour === n * 0x010101;
      data[i] = rgb(colour);
      data[i + size] = neutral ? grey(Math.round(n * .62)) : data[i];
      data[i + 2 * size] = neutral ? grey(Math.round(n * .82)) : data[i];
    }
    this.cells.length = 0;
    return this.field = { w, bottom, top, size, data };
  }
}

type Field = { w: number; bottom: number; top: number; size: number; data: Uint32Array };

export function intersects(field: Field, x: number, y: number, z: number, radius: number, height: number) {
  const { w, top, bottom, data } = field;
  const low = Math.max(bottom, Math.floor(y)), high = Math.min(top, Math.ceil(y + height));
  const x0 = Math.max(0, Math.floor(x + w / 2 - radius)), x1 = Math.min(w, Math.ceil(x + w / 2 + radius));
  const z0 = Math.max(0, Math.floor(z + w / 2 - radius)), z1 = Math.min(w, Math.ceil(z + w / 2 + radius));
  for (let j = low; j < high; j++) for (let k = z0; k < z1; k++) {
    const i = ((j - bottom) * w + k) * w;
    for (let u = x0; u < x1; u++) if (data[i + u]) return true;
  }
  return false;
}

// March each orthographic ray from the near face of the bounding box to
// the first occupied cell. Travel is measured in downward voxel heights.
// One ray per pixel gives shared edges a single owner even at grazing angles.
export function projectVolume(field: Field, cam: Camera, yaw: number, unit: number) {
  const { w, top, bottom, data, size } = field;
  const { tilt, lift } = cam, scale = unit * cam.scale;
  const s = Math.sin(cam.angle - yaw), c = Math.cos(cam.angle - yaw);
  const radius = w / 2 * (Math.abs(c) + Math.abs(s));
  const ox = Math.ceil(radius * scale), oy = Math.ceil((top * lift + radius * tilt) * scale);
  const width = ox * 2 + 1, height = oy + Math.ceil((radius * tilt - bottom * lift) * scale) + 1;
  const ink = new Uint32Array(width * height), depth = new Float32Array(width * height);
  const dx = -s * lift / tilt, dz = -c * lift / tilt;
  const ix = dx > 0 ? 1 : -1, iz = dz > 0 ? 1 : -1;
  const sx = Math.abs(dx) > 1e-10 ? 1 / Math.abs(dx) : Infinity;
  const sz = Math.abs(dz) > 1e-10 ? 1 / Math.abs(dz) : Infinity;
  for (let j = 0; j < height; j++) {
    const front = ((j - oy) / scale + top * lift) / tilt;
    for (let i = 0; i < width; i++) {
      const u = (i - ox) / scale;
      const x = u * c + front * s + w / 2, z = front * c - u * s + w / 2;
      const enterX = sx === Infinity ? -Infinity : (dx > 0 ? -x : x - w) * sx;
      const enterZ = sz === Infinity ? -Infinity : (dz > 0 ? -z : z - w) * sz;
      let d = Math.max(0, enterX, enterZ);
      if (d >= top - bottom) continue;
      let a = Math.floor(x + dx * (d + 1e-7)), b = Math.floor(z + dz * (d + 1e-7));
      let h = top - 1 - Math.floor(d + 1e-7);
      let tx = sx === Infinity ? Infinity : (dx > 0 ? a + 1 - x : x - a) * sx;
      let tz = sz === Infinity ? Infinity : (dz > 0 ? b + 1 - z : z - b) * sz;
      let ty = top - h;
      let face = d === 0 ? 0 : d === enterX ? size : 2 * size;
      while (h >= bottom && a >= 0 && a < w && b >= 0 && b < w) {
        const value = data[face + ((h - bottom) * w + b) * w + a];
        if (value) {
          ink[j * width + i] = value;
          depth[j * width + i] = (top - d) * unit;
          break;
        }
        d = Math.min(tx, ty, tz);
        if (tx < d + 1e-9) { a += ix; tx += sx; face = size; }
        if (tz < d + 1e-9) { b += iz; tz += sz; face = 2 * size; }
        if (ty < d + 1e-9) { h--; ty++; face = 0; }
      }
    }
  }
  return { ink, depth, width, height, ox, oy };
}
