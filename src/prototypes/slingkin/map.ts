import type { Course, Point } from './course';
import { paint } from './devices';
import type { Scene } from './stage';
import { friendIcon, modelIcon } from './models';
import { diamond, drawGem, flag, oval } from './sprites';
import { surface } from './stack';
import type { Terrain } from './terrain';
import { zoneOf } from './zones';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

// A pocket survey of this course. Keep the same left/right axis as
// the camera, with no foreshortening, to make distances easy to compare.
export function routeMap(course: Course, scene: Scene, land: Terrain, angle: number) {
  const W = 360, H = matchMedia('(orientation: portrait)').matches ? 340 : 240;
  const ctx = surface(W, H), zone = zoneOf(course.world);
  const { feet, saved, collected, next } = scene;
  const c = Math.cos(angle), s = Math.sin(angle);
  const right = (p: Point) => p.x * c - p.z * s;
  const down = (p: Point) => p.x * s + p.z * c;
  const everything = [feet, ...course.stops, course.cache];
  const xs = everything.map(right), ys = everything.map(down);
  const left = Math.min(...xs), top = Math.min(...ys);
  const w = Math.max(...xs) - left, h = Math.max(...ys) - top;
  const u = Math.min((W - 24) / (w + 13), (H - 20) / (h + 13), 10);
  const x0 = W / 2 - u * (left + w / 2), y0 = H / 2 - u * (top + h / 2);
  const point = (p: Point) => ({ x: Math.round(x0 + right(p) * u), y: Math.round(y0 + down(p) * u) });
  const chart = ctx.createImageData(W, H);
  let obstacles = false;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (x - x0) / u, b = (y - y0) / u;
    const wx = a * c + b * s, wz = b * c - a * s;
    const j = (y * W + x) * 4;
    // Dry ground is a solid silhouette. The cutouts are the same wet
    // samples that would end a shot, including the area beyond the course.
    let tone = 0;
    if (!land.wet(wx, wz)) {
      const solid = land.blocked?.(wx, land.height(wx, wz), wz);
      tone = solid ? 136 : 56;
      if (solid) obstacles = true;
    }
    chart.data[j] = chart.data[j + 1] = chart.data[j + 2] = tone;
    chart.data[j + 3] = 255;
  }
  ctx.putImageData(chart, 0, 0);
  if (obstacles) ctx.canvas.dataset.obstacles = '';
  const road = (a: Point, b: Point, colour: string, dotted = false) => {
    const p = point(a), q = point(b), d = Math.max(1, Math.hypot(q.x - p.x, q.y - p.y));
    for (let i = 0; i <= d; i++) {
      if (dotted && i % 7 > 2) continue;
      const x = Math.round(p.x + (q.x - p.x) * i / d), y = Math.round(p.y + (q.y - p.y) * i / d);
      ctx.fillStyle = colour; ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  };
  const { stops, cache } = course;
  const nearest = stops.filter(p => !p.kind).sort((a, b) =>
    Math.hypot(a.x - cache.x, a.z - cache.z) - Math.hypot(b.x - cache.x, b.z - cache.z));
  if (!saved) for (const p of nearest.slice(0, 2)) road(p, cache, '#aaa', true);
  const seen = new Set<string>();
  for (const [i, trail] of course.trails.entries()) for (let j = 1; j < trail.length; j++) {
    const key = trail[j - 1] + '/' + trail[j];
    if (seen.has(key)) continue;
    seen.add(key);
    const a = stops[trail[j - 1]], b = stops[trail[j]];
    road(a, b, i ? '#aaa' : '#fff', !!i || a.kind === 'portal');
  }
  for (const p of stops) {
    const { x, y } = point(p);
    if (p.kind === 'thorn') {
      ctx.fillStyle = '#ff4747';
      for (let i = 0; i < 6; i++) ctx.fillRect(x - Math.floor(i / 2), y + i - 3, 1 + 2 * Math.floor(i / 2), 1);
    } else if (p.kind) {
      oval(ctx, x, y, 5, 5, '#000');
      oval(ctx, x, y, 4, 4, hex(paint[p.kind]), 2);
    } else {
      oval(ctx, x, y, 2, 2, '#fff');
    }
  }
  if (next) {
    const { x, y } = point(next);
    oval(ctx, x, y, 11, 11, zone.tint, 1, 10);
  }
  const end = point(stops.at(-1)!);
  flag(ctx, end.x, end.y + 1, 7, 0);
  if (!saved) {
    const f = point(cache);
    ctx.drawImage(friendIcon(19), Math.round(f.x) - 9, Math.round(f.y) - 9, 19, 19);
  }
  const gem = diamond();
  for (const [i, g] of course.gems.entries()) {
    if (collected.has(i)) continue;
    const p = point(g);
    drawGem(ctx, gem, p.x, p.y, 13, 0);
    if (course.goal === 'relay') {
      ctx.fillStyle = '#000'; ctx.fillRect(p.x + 4, p.y - 12, 9, 10);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 10px monospace';
      ctx.fillText(String(i + 1), p.x + 5, p.y - 4);
    }
  }
  const { x, y } = point(feet);
  oval(ctx, x, y, 10, 10, '#000');
  ctx.drawImage(modelIcon(scene.model ?? 0, 25), Math.round(x) - 12, Math.round(y) - 13);
  ctx.canvas.setAttribute('role', 'img');
  ctx.canvas.setAttribute('aria-label', course.name + ' seen from above. The dotted circle marks your next objective.');
  return ctx.canvas;
}
