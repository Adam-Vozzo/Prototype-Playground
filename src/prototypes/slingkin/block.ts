import { type Camera, clamp, rgb, surface, TAU } from './stack';
import { polygon, shade, type Projected } from './raster';
import type { Flight } from './stage';
import { dye, friend, models, type Model, type Piece } from './wardrobe';

type Vertex = [number, number, number];
type Face = { vertices: Vertex[]; colour: number; light: number; eye?: number; cheek?: boolean };
type Cover = (x: number, y: number, w: number, h: number) => void;
const plane = 64, half = plane / 2;
const black = rgb(0);
const signs = [-1, 1];

// Six faces, twelve bevels and eight clipped corners. All parts, including
// the sprout, share a single local grid, pivot and Z buffer.
function cuboid(faces: Face[], [colour, x, y, z, w, h, d, bevel = 0]: Piece) {
  const origin = [x, y, z], outer = [w / 2, h / 2, d / 2];
  const inner = outer.map(r => r - bevel);
  const face = (light: number, ...vertices: Vertex[]) => {
    for (const v of vertices) for (let i = 0; i < 3; i++) v[i] += origin[i];
    faces.push({ vertices, colour, light });
  };
  for (let j = 0; j < 3; j++) {
    const k = (j + 1) % 3, l = (j + 2) % 3;
    function point(a: number, b: number, c: number) {
      const v: Vertex = [0, 0, 0];
      v[j] = a; v[k] = b; v[l] = c;
      return v;
    }
    for (const s of signs) {
      const a = s * outer[j], b = inner[k], c = inner[l];
      if (b && c) face(s > 0 ? [.68, 1, .94][j] : [.81, .48, .72][j],
        point(a, b, c), point(a, -b, c), point(a, -b, -c), point(a, b, -c));
      if (bevel && c) for (const t of signs) {
        const lit = j === 1 ? s : k === 1 ? t : 0;
        face(lit > 0 ? .97 : lit < 0 ? .56 : .82,
          point(a, t * b, c), point(a, t * b, -c),
          point(s * inner[j], t * outer[k], -c), point(s * inner[j], t * outer[k], c));
      }
    }
  }
  if (bevel) for (const i of signs) for (const j of signs) for (const k of signs) {
    face(j > 0 ? .92 : .54, [i * outer[0], j * inner[1], k * inner[2]],
      [i * inner[0], j * outer[1], k * inner[2]], [i * inner[0], j * inner[1], k * outer[2]]);
  }
}

const geometry = new WeakMap<Model, Face[]>();
function mesh(model: Model) {
  let faces = geometry.get(model);
  if (faces) return faces;
  faces = [];
  cuboid(faces, [model.body, 0, 0, 0, 20, 20, 20, 3]);
  for (const piece of model.pieces) cuboid(faces, piece);
  // Paint the expression on the outer surface, including a helmet visor.
  for (const side of signs) {
    const mark = (colour: number, x: number, y: number, w: number, h: number, cheek = false) => {
      const z = model.pieces.reduce((front, [, cx, cy, cz, width, height, depth]) =>
        Math.abs(cx - x) <= width / 2 && Math.abs(cy - y) < height / 2 ?
          Math.max(front, cz + depth / 2) : front, 10) + .05;
      faces.push({ colour, light: 1, cheek, eye: cheek ? undefined : x, vertices: [[x - w, y + h, z], [x + w, y + h, z],
        [x + w, y - h, z], [x - w, y - h, z]] });
    };
    mark(model.cheeks, side * 5.7, -2.3, 1.3, .8, true);
    mark(model.eyes, side * 3.8, 1, 1.2, 2.2);
  }
  geometry.set(model, faces);
  return faces;
}

function tumble(flight?: Flight) {
  if (!flight) return { dx: 0, dz: 0, roll: 0 };
  const { frame, shot: { frames, events, slides } } = flight;
  let start = 0, end = frames.length - 1, grounded = false;
  for (const { frame: i, kind } of events) {
    if (i > frame) { end = i; break; }
    grounded = kind === 'ice' || kind === 'portal';
    start = i;
  }
  // Finish the roll at first contact, even if we then slide onto a pad.
  for (const slide of slides) {
    if (frame < slide.start) { end = Math.min(end, slide.start); break; }
    if (frame < slide.end) grounded = true;
  }
  if (grounded || end === start) return { dx: 0, dz: 0, roll: 0 };
  const dx = frames[end].x - frames[start].x, dz = frames[end].z - frames[start].z;
  const distance = Math.hypot(dx, dz) || 1;
  const t = clamp((frame - start) / (end - start), 0, 1);
  // A short hop rocks forward. A full jump rolls once and lands upright.
  const roll = distance < 2.5 ? .4 * Math.sin(t * Math.PI) : TAU * t * t * (3 - 2 * t);
  return { dx: dx / distance, dz: dz / distance, roll };
}

// The game, reward reel and wardrobe all render the same solid models.
export function portrait() {
  const body = surface(plane, plane);
  const image = body.createImageData(plane, plane);
  const pixels = new Uint32Array(image.data.buffer), depth = new Float32Array(plane * plane);
  let previous: number[] = [], last: Model | undefined, top = 0;
  return (ctx: CanvasRenderingContext2D, model: Model, cam: Camera, x: number, y: number, size: number,
    yaw: number, squash = 0, blink = false, flight?: Flight, accent = model.accent, cover?: Cover) => {
    const { dx, dz, roll } = tumble(flight);
    const compression = Math.round(squash * 32) / 32;
    const tall = 1 - compression, wide = 1 / Math.sqrt(tall);
    // At distant zooms rasterise at the destination resolution. Shrinking an
    // already small pair of eyes a second time can erase one entirely.
    const detail = Math.min(1, Math.round(size) / 20);
    const pose = [detail, cam.angle, cam.tilt, compression, +blink, roll, dx, dz, accent, yaw];
    if (last !== model || pose.some((v, i) => previous[i] !== v)) {
      previous = pose;
      last = model;
      pixels.fill(0);
      depth.fill(-Infinity);
      const c = Math.cos(roll), s = Math.sin(roll);
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      function project(a: number, b: number, d: number): Projected {
        let x = (a * cy + d * sy) * wide, z = (d * cy - a * sy) * wide;
        const along = x * dx + z * dz;
        const delta = (c - 1) * along + b * tall * s;
        const height = b * tall * c - along * s;
        x += delta * dx;
        z += delta * dz;
        const forward = cam.s * x + cam.c * z;
        return { x: half + (cam.c * x - cam.s * z) * detail, y: half + (cam.tilt * forward - height * cam.lift) * detail,
          depth: forward * cam.lift + height * cam.tilt };
      }
      const faces = mesh(model);
      const facing = project(0, 0, 1).depth;
      for (const f of faces) {
        if ((f.cheek || f.eye) && facing < .18) continue;
        const corners = f.vertices.map(([x, y, z]) => {
          if (f.eye !== undefined) {
            x = f.eye + (x - f.eye) * Math.max(1, .58 / detail);
            if (blink) y = 1 + (y - 1) * .28;
          }
          return project(x, y, z);
        });
        polygon(corners, shade(f.colour === dye ? accent : f.colour, f.light), pixels, depth, plane);
      }
      top = plane;
      for (let i = plane; i < pixels.length - plane; i++) {
        if (depth[i] === -Infinity) continue;
        top = Math.min(top, Math.floor(i / plane));
        pixels[i - 1] ||= black;
        pixels[i + 1] ||= black;
        pixels[i - plane] ||= black;
        pixels[i + plane] ||= black;
      }
      body.putImageData(image, 0, 0);
    }
    const width = size < 20 ? plane : Math.round(plane * size / 20);
    const center = y - .5 * tall * cam.lift * size;
    const left = Math.round(x - width / 2), upper = Math.round(center - width / 2);
    ctx.drawImage(body.canvas, left, upper, width, width);
    if (cover) {
      for (let j = 0; j < width; j++) {
        const row = Math.floor((j + .5) * plane / width) * plane;
        let start = -1;
        for (let i = 0; i <= width; i++) {
          if (i < width && pixels[row + Math.floor((i + .5) * plane / width)]) {
            if (start < 0) start = i;
          } else if (start >= 0) {
            cover(left + start, upper + j, i - start, 1);
            start = -1;
          }
        }
      }
    }
    return upper + (top - 1) * width / plane;
  };
}

export function character() {
  const draw = portrait();
  return (ctx: CanvasRenderingContext2D, cam: Camera, x: number, y: number, time: number, squash: number,
    ready: boolean, flight?: Flight, yaw = Math.PI / 12, modelId = 0) => {
    const top = draw(ctx, models[modelId] ?? models[0], cam, x, y, Math.max(14, cam.scale * 1.03),
      yaw, squash, time % 4.1 > 3.95, flight);
    if (!ready) return;
    const tip = Math.round(top - 4 + Math.sin(time * 4) * 1.4);
    const radius = clamp(Math.round(cam.scale * .16), 3, 9);
    for (const edge of [1, 0]) {
      ctx.fillStyle = edge ? '#000' : '#fff';
      for (let j = 0; j <= radius; j++)
        ctx.fillRect(Math.round(x) - j - edge, tip - j - edge, 2 * (j + edge) + 1, 2 * edge + 1);
    }
  };
}

export function pinkFriend() {
  // Reuse a blink and open-eye frame across the resting residents.
  const open = portrait(), shut = portrait();
  return (ctx: CanvasRenderingContext2D, cam: Camera, x: number, y: number, time: number, size = 1,
    home = Math.PI / 4, calling = false, cover?: Cover, energy = 1) => {
    const blink = time % 3.7 > 3.55, unit = Math.max(11, cam.scale * .64) * size;
    const bounce = Math.max(0, Math.sin(time * 5)) * .28 * unit * energy;
    const top = (blink ? shut : open)(ctx, friend, cam, x, y - bounce, unit, home - Math.PI / 6, 0, blink, undefined, undefined, cover);
    if (calling) {
      const a = Math.round(x), b = Math.round(top) - 4, h = Math.max(4, Math.round(unit * .44));
      ctx.fillStyle = '#000';
      ctx.fillRect(a - 2, b - h - 4, 5, h + 6);
      ctx.fillStyle = '#fff';
      ctx.fillRect(a - 1, b - h - 3, 3, h);
      ctx.fillRect(a - 1, b - 1, 3, 2);
    }
  };
}
