import type { Course, Point } from './course';
import { cell, type Terrain } from './terrain';
import { type Camera, grey, random, rgb } from './stack';
import { zoneOf } from './zones';
import { paintDeck, paintPlate } from './devices';
import { district } from './district';

export const distance = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.z - q.z);
const black = grey(0);
const density = 8;
const margin = 13;

function blend(field: Float32Array, k: number, w: number, x: number, z: number) {
  const a = field[k] + (field[k + 1] - field[k]) * x;
  const b = field[k + w] + (field[k + w + 1] - field[k + w]) * x;
  return a + (b - a) * z;
}

// The road and pad markings are printed onto exposed column caps.
export class Valley {
  private left: number;
  private top: number;
  private width: number;
  private height: number;
  private elevation: Float32Array;
  private road: Float32Array;
  private shore: Float32Array;
  private folds: Float32Array;
  private verge: number;
  private path: number;
  private wall: number;
  private ink: Uint32Array;
  private min = Infinity;
  private max = -Infinity;
  private image?: ImageData;

  constructor(course: Course, terrain: Terrain, orchard = false) {
    const { stops, cache, world } = course;
    const zone = zoneOf(world);
    const points = [...stops, cache, ...terrain.crossings];
    const xs = points.map(p => p.x), zs = points.map(p => p.z);
    this.left = Math.floor(Math.min(...xs)) - margin;
    this.top = Math.floor(Math.min(...zs)) - margin;
    const w = this.width = (Math.ceil(Math.max(...xs)) - this.left + margin) * density;
    const h = this.height = (Math.ceil(Math.max(...zs)) - this.top + margin) * density;
    this.elevation = new Float32Array(w * h);
    this.ink = new Uint32Array(w * h);
    this.road = new Float32Array(w * h).fill(6);
    this.shore = new Float32Array(w * h);
    this.folds = new Float32Array(w * h);
    const seed = course.name.split('').reduce((n, char) => n * 31 + char.charCodeAt(0) | 0, 1);
    const rand = random(seed);
    if (!orchard) {
      const [a, b] = stops.filter(s => !s.kind).sort((a, b) => distance(a, cache) - distance(b, cache));
      this.trail(a, cache, .62, .62);
      this.trail(cache, b, .63, -.48);
    }
    const laid = new Set<string>();
    for (const [index, path] of course.trails.entries()) {
      for (let j = 1; j < path.length; j++) {
        const key = path[j - 1] + '/' + path[j];
        if (laid.has(key)) continue;
        laid.add(key);
        this.trail(stops[path[j - 1]], stops[path[j]], index ? .8 : 1.18, (j % 2 ? 1 : -1) * (.45 + rand() * .37));
      }
    }
    for (const bridge of terrain.crossings) {
      for (const t of [-2.4, 2.4]) {
        const end = { x: bridge.x + t * bridge.dx, y: bridge.y, z: bridge.z + t * bridge.dz };
        const [near] = [...stops, cache].sort((a, b) => distance(a, end) - distance(b, end));
        this.trail(near, end, .78, .55);
      }
    }

    // Regional ground materials stay monochrome. Precompute the larger
    // paving shapes here so the camera ray loop has no pattern tests.
    const region = Math.floor(world / 4), part = district(course);
    const snow = region === 3;
    this.verge = [31, 42, 24, 68, 38, 32, 24, 40, 35, 25, 23, 34][region];
    this.path = [69, 82, 65, 115, 75, 76, 69, 75, 74, 74, 61, 72][region] + [0, 4, 8, -3][part];
    this.wall = Math.round(this.verge * .45);
    const stone = part === 2 || region === 9 || region === 5;
    const size = region === 9 ? .78 : 1.18;
    const glazed = region === 1 || snow || region === 6;
    const plank = part === 1 || region === 8;
    const heading = Math.atan2(stops[1].z - stops[0].z, stops[1].x - stops[0].x);
    const c = Math.cos(heading), s = Math.sin(heading);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = this.left + i / density, z = this.top + j / density, k = j * w + i;
      const bank = this.shore[k] = terrain.waterDistance(x, z);
      const y = this.elevation[k] = terrain.height(x, z);
      this.min = Math.min(y, this.min); this.max = Math.max(y, this.max);
      if (bank < -.3) continue;
      this.folds[k] = Math.sin(x * .71 + z * .49) + Math.cos(z * .83 - x * .26)
        + .38 * Math.sin(2.81 * x + z * .3) + .2 * Math.cos(z * 4.8 - x * 2.2);
      this.road[k] += .084 * Math.sin(3.2 * x - z) + .094 * Math.cos(3.7 * z + x * 2);
      if (orchard || this.road[k] > -.08 || bank < .34) continue;
      const along = x * c + z * s, cross = z * c - x * s;
      let tone = 0;
      if (stone) {
        // Stagger the flagstones. Adjacent slabs meet without a grid line.
        const row = Math.floor(along / size), col = Math.floor(cross / (1.5 * size) + .5 * row);
        tone = Math.sin(row * 2.8 + col * 1.9) * 9;
      } else if (glazed) {
        const band = Math.sin(3.45 * (along - cross * .46)) + Math.cos(along + cross * 2.4);
        if (band > 1.14) tone = (band - 1.14) * 23;
      } else if (plank) {
        tone = Math.sin(Math.floor(along * 1.64) * 2.69) * 8;
      }
      if (tone) this.ink[k] = grey(this.path + Math.round(tone));
    }

    // Draw little clusters of inlaid stones. Mark the path in groups
    // with long empty stretches between, leaving space for the jump arc.
    for (const p of stops) {
      for (let j = 0; j < 5; j++) {
        const x = p.x + (rand() - .5) * 10, z = p.z + (rand() - .5) * 10;
        if (terrain.waterDistance(x, z) < .95 || this.pathEdge(x, z) > -.43) continue;
        const light = this.path + 18;
        this.stamp({ x, z }, .6, (a, b) => {
          if (Math.abs(a) < .25 && Math.abs(b) < .17) return grey(light);
          if (Math.abs(a - .31) < .16 && Math.abs(b - .28) < .09) return grey(light - 5);
        });
      }
    }
    if (zone.hazard === 'lava' || region === 9) {
      for (const stop of stops) {
        if (stop.kind) continue;
        this.stamp(stop, 1.6, (x, z) => {
          if (Math.abs(x) + Math.abs(z) < .48) return grey(90);
        });
      }
    }
    for (const bridge of terrain.crossings) this.stamp(bridge, 3, (x, z) => paintDeck(bridge, x, z));
    if (orchard) return;
    if (course.bonus) {
      // Inlay a starting grid into the actual turf, aligned to the opening
      // shot. Leave the middle clear for the sprout and its contact ring.
      this.stamp(stops[0], 2.45, (x, z) => {
        const u = x * c + z * s, v = Math.abs(z * c - x * s);
        if (v < 1.06 || v > 2.18 || Math.abs(u) > .7) return;
        if (v > 1.91) return rgb(0xffcd2b);
        return (Math.floor((u + .7) * 2.86) + Math.floor((v - 1.06) * 2.36)) % 2 ? grey(213) : black;
      });
      // Show where a warp actually discharges, especially when several
      // doors feed one shared courtyard. A launch pad keeps its own symbol.
      for (const { stop, target } of terrain.devices) {
        if (stop.kind !== 'portal' || !target || target.kind) continue;
        this.stamp(target, 1.5, (x, z) => {
          const r = Math.hypot(x, z);
          if (r > 1.42 || r < .94 || Math.min(Math.abs(x), Math.abs(z)) < .23) return;
          return r < 1.22 ? rgb(0xc275ff) : black;
        });
      }
    }
    for (const [i, stop] of stops.entries()) {
      if (!stop.kind && i !== stops.length - 1) continue;
      paintPlate(stop, stops[stop.to ?? i + 1], (r, paint) => this.stamp(stop, r, paint));
    }
  }

  private stamp(p: { x: number; z: number }, r: number, draw: (x: number, z: number) => number | undefined) {
    const cx = (p.x - this.left) * density, cz = (p.z - this.top) * density;
    const w = this.width;
    for (let j = Math.ceil(cz - r * density); j <= cz + r * density; j++) {
      for (let i = Math.ceil(cx - r * density); i <= cx + r * density; i++) {
        const colour = draw((i - cx) / density, (j - cz) / density);
        if (colour !== undefined) this.ink[j * w + i] = colour;
      }
    }
  }

  private trail(a: Point, b: Point, radius: number, bow: number) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d < .01) return;
    const m = Math.ceil((radius + 2.4) * density);
    for (let i = 0, n = Math.ceil(d * 3); i <= n; i++) {
      const t = i / n, bend = Math.sin(t * Math.PI) * bow / d;
      const px = (a.x - this.left + dx * t + dz * bend) * density;
      const pz = (a.z - this.top + dz * t - dx * bend) * density;
      const width = radius * (1 + .11 * Math.cos(t * 6.28));
      for (let j = Math.floor(pz) - m; j <= pz + m; j++) for (let k = Math.floor(px) - m; k <= px + m; k++) {
        const idx = j * this.width + k;
        const edge = Math.sqrt((k - px) ** 2 + (j - pz) ** 2) / density - width;
        if (edge < this.road[idx]) this.road[idx] = edge;
      }
    }
  }

  pathEdge(x: number, z: number) {
    return this.road[Math.round((z - this.top) * density) * this.width + Math.round((x - this.left) * density)] ?? 6;
  }

  draw(ctx: CanvasRenderingContext2D, cam: Camera, depth: Float32Array) {
    const { width, height } = ctx.canvas;
    if (this.image?.width !== width || this.image.height !== height) this.image = ctx.createImageData(width, height);
    this.paint(cam, new Uint32Array(this.image.data.buffer), depth, width, height);
    ctx.putImageData(this.image, 0, 0);
  }

  // Sample the road inside each cap. The shore is chosen once per column
  // so a dry ledge keeps its colour all the way to the edge.
  private sample(x: number, z: number, bank: number) {
    const i = Math.floor(x), j = Math.floor(z), w = this.width;
    if (i < 0 || j < 0 || i >= w - 1 || j >= this.height - 1) return black;
    const k = j * w + i, a = x - i, b = z - j;
    const mark = this.ink[k + (a < .5 ? 0 : 1) + (b < .5 ? 0 : w)];
    if (mark) return mark;
    const fold = blend(this.folds, k, w, a, b);
    const road = blend(this.road, k, w, a, b);
    const grass = this.verge, path = this.path;
    if (bank < .69 && road > .12) {
      // Break the bank into a few short shelves separated by dark stone.
      if (fold > 1.35) return grey(path);
      if (fold > .1) return grey(grass + 14);
      return grey(Math.round(grass * .76));
    }
    if (road < 0) return grey(path + (fold < -1.54 ? -7 : 0));
    if (road < .23) return grey(grass + 16);
    return grey(grass + (fold < -1.07 ? -10 : fold > 1.49 ? 5 : 0));
  }

  // Traverse each line of sight across the terrain grid. Join a high cap
  // to its neighbour with a filled wall. An entire stretch of water has
  // one solid black colour, with no decoration along the edges of cells.
  paint(cam: Camera, pixels: Uint32Array, depth: Float32Array, width: number, height: number) {
    const { scale, c, s, tilt, lift, cx, cy } = cam;
    const { width: w, height: h, elevation } = this;
    const span = tilt * scale, up = lift * scale;
    const near = (height - cy + this.max * up) / span + 1;
    const far = (-cy + this.min * up) / span - 1;
    const stride = cell * density;
    const dx = s > 0 ? -1 : 1, dz = c > 0 ? -1 : 1;
    const sx = Math.abs(s) > 1e-9 ? cell / Math.abs(s) : Infinity;
    const sz = Math.abs(c) > 1e-9 ? cell / Math.abs(c) : Infinity;
    for (let col = 0; col < width; col++) {
      const across = (col - cx) / scale;
      const gx = (across * c + s * near - this.left) / cell + .5;
      const gz = (near * c - across * s - this.top) / cell + .5;
      let ix = Math.floor(gx), iz = Math.floor(gz), bottom = height;
      let tx = sx === Infinity ? Infinity : (s > 0 ? gx - ix : ix + 1 - gx) * sx;
      let tz = sz === Infinity ? Infinity : (c > 0 ? gz - iz : iz + 1 - gz) * sz;
      let d = 0, face = 0;
      while (bottom > 0 && d < near - far) {
        const x = ix * stride, z = iz * stride;
        const k = z * w + x;
        const valid = x >= 0 && z >= 0 && x < w && z < h;
        const y = valid ? elevation[k] : this.min;
        const next = Math.min(tx, tz);
        const plane = cy - y * up;
        const edge = plane + (near - d) * span;
        const cap = Math.max(0, Math.ceil(plane + (near - next) * span));
        if (bottom > cap) {
          const wet = !valid || this.shore[k] < 0;
          // Sample the actual exposed edge, not the material at the cell's
          // centre. A curved path can cross a cell without touching its centre.
          let wall = black;
          if (!wet && bottom - 1 >= edge) {
            if (this.shore[k] < .75) wall = grey(this.wall + (face ? 0 : 6));
            else {
              const surface = this.sample((gx - .5 - s * d / cell) * stride, (gz - .5 - c * d / cell) * stride, this.shore[k]);
              wall = grey(Math.round((surface & 255) * .9));
            }
          }
          while (bottom > cap) {
            const i = --bottom * width + col;
            if (bottom >= edge) {
              pixels[i] = wall;
              depth[i] = y - (bottom - edge) / up;
            } else {
              const t = near - (bottom - plane) / span;
              pixels[i] = wet ? black : this.sample((gx - .5 - s * t / cell) * stride, (gz - .5 - c * t / cell) * stride, this.shore[k]);
              depth[i] = y;
            }
          }
        }
        // A ray through a corner crosses both boundaries together. A
        // roundoff-sized intermediate span can otherwise draw a false wall.
        if (tx < next + 1e-9) { tx += sx; ix += dx; face = 1; }
        if (tz < next + 1e-9) { tz += sz; iz += dz; face = 0; }
        d = next;
      }
    }
  }
}
