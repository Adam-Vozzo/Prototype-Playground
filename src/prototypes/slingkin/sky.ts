import type { Point } from './course';
import { random, rgb, TAU, type Camera } from './stack';
import { zones } from './zones';

export const confetti = ['#ff530d', '#b4ff00', '#ffffff', '#18ccff', '#ff75eb', '#55ffd6'];

export function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x) - r, Math.round(y), r * 2 + 1, 1);
  ctx.fillRect(Math.round(x), Math.round(y) - r, 1, r * 2 + 1);
}

const rnd = random(8361);
const specks = Array.from({ length: 38 }, () => ({ a: rnd(), b: rnd(), drift: .4 + rnd(), phase: rnd() * 5 }));

// Pin lights in the dark water beyond the Orchard. The radius test uses
// the inverse camera transform, keeping them off the terraces and ponds.
const lights = Array.from({ length: 120 }, () => ({ x: rnd(), y: rnd(), phase: TAU * rnd() }));

export function reflections(ctx: CanvasRenderingContext2D, cam: Camera, time: number) {
  const { width, height } = ctx.canvas;
  for (const [i, point] of lights.entries()) {
    const x = point.x * width, y = point.y * height;
    const across = (x - cam.cx) / cam.scale;
    const depth = ((y - cam.cy) / cam.scale - cam.lift) / cam.tilt;
    if (across * across + depth * depth < 43 * 43) continue;
    const light = Math.sin(point.phase + time * (1.1 + i % 4 * .17));
    star(ctx, x, y, i % 6 || light < .65 ? 0 : 1, light < -.4 ? '#353535' : light < .56 ? '#676767' : '#dadada');
  }
}

// Sparse, quiet motion. Keep it out of the sight line during a shot.
export function weather(ctx: CanvasRenderingContext2D, region: number, t: number) {
  const snow = region === 3, autumn = region === 11, wind = region === 4;
  const embers = zones[region].hazard === 'lava';
  const count = snow ? specks.length : wind || autumn || embers ? 12 : 0;
  const { width, height } = ctx.canvas;
  for (let i = 0; i < count; i++) {
    const { a, b, drift, phase } = specks[i];
    const time = t * drift, pulse = Math.sin(time * 1.7 + phase * 18);
    if (!snow && pulse < -.26) continue;
    const rise = snow ? 22 : autumn ? 14 : embers ? -17 : -2;
    const dx = wind ? 72 : snow ? 9 : autumn ? -8 : 0;
    const x = Math.round((a * width + dx * time + Math.sin(phase + time) * 7) % width + width) % width;
    const y = Math.round((b * height + time * rise + Math.sin(time * .68) * 5) % height + height) % height;
    ctx.fillStyle = snow || (pulse > .94 && !autumn) ? '#ffffffcc' :
      autumn ? '#ff7dac' : embers ? '#ff7a23' : zones[region].tint;
    if (wind) {
      ctx.fillRect(x, y, Math.ceil(4 + 5 * pulse), 1);
      ctx.fillRect(x - 5, y, 3, 1);
    } else if (autumn) {
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x + Math.sign(Math.sin(time * 3)), y - 1, 2, 1);
    } else if (pulse > .95) star(ctx, x, y, 1, '#fff');
    else ctx.fillRect(x, y, 1, snow || embers ? 2 : 1);
  }
}

// One wave of light climbs from the hollow trunk to the topmost branches.
// Only the silver leaf clusters open pink. White flowers and gold fruit stay legible.
export function flowering(ink: number, height: number, age: number) {
  const front = (age - .1) * 8.5 - height;
  if (front < 0 || (ink & 255) !== (ink >> 8 & 255)) return ink;
  if (front < .38) return rgb(0xffdf45);
  if (front < .65) return rgb(0xffffff);
  if (height < 4) return ink;
  switch (ink & 255) {
    case 204: return rgb(0xffb9df);
    case 167: return rgb(0xff85bf);
    case 126: return rgb(0xff6ca9);
    default: return ink;
  }
}

// Let the petals travel out from the canopy in world space as the camera
// pulls back. Keep their arcs above the flag and the final landing.
export function blossom(ctx: CanvasRenderingContext2D, cam: Camera, tree: Point, age: number) {
  const u = cam.scale, base = cam.point(tree).y;
  for (let i = 0; i < 74; i++) {
    const phase = i * 2.4, tier = i % 13 / 12;
    const t = age - .57 - tier * .6;
    if (t <= 0 || t > 1.7) continue;
    const radius = 2 - tier + (3 + i % 5) * t * (1 - t * .22);
    const p = cam.point({
      x: tree.x + Math.cos(phase) * radius, z: tree.z + Math.sin(phase) * radius,
      y: tree.y + 4.4 + tier * 3.6 + t * (3.5 + i % 3 - 4.8 * t),
    });
    const x = Math.round(p.x), y = Math.round(p.y);
    if (y > base) continue;
    const r = Math.max(1, Math.round(u * .075 * Math.min(1, t * 6, (1.7 - t) * 3)));
    if (i % 4 === 0) star(ctx, x, y, r, '#ffdf45');
    else {
      ctx.fillStyle = i % 3 === 0 ? '#fff' : '#ff83bd';
      ctx.fillRect(x - r, y, r * 2, r);
      ctx.fillRect(x + Math.round(Math.cos(phase + t * 6)) * r, y - r, r, r);
    }
  }
}
