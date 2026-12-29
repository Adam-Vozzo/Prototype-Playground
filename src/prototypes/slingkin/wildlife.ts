import type { Course, Point } from './course';
import { oval } from './sprites';
import { type Camera, clamp, random } from './stack';
import type { Terrain } from './terrain';
import { projectVolume, Volume } from './volume';
import { zoneOf } from './zones';

// A pair of native species per region, in campaign order.
const habitats = [
  ['hare', 'wren'], ['moth', 'wren'], ['beetle', 'moth'], ['hare', 'wren'],
  ['wren', 'moth'], ['beetle', 'wren'], ['moth', 'beetle'], ['bee', 'hare'],
  ['frog', 'wren'], ['moth', 'hare'], ['beetle', 'moth'], ['wren', 'bee'],
] as const;
type Species = typeof habitats[number][number];
type Hidden = (x: number, y: number, height: number) => boolean;
const white = 0xffffff, silver = 0xbcbcbc, slate = 0x606060, ink = 0;

// Small articulated volumes face local +Z. The same three poses read as
// rest / anticipation / spring on the ground and three wing beats in flight.
function pose(kind: Species, tint: number, frame: number) {
  const v = new Volume();
  const dip = frame === 1, leap = frame === 2;
  if (kind === 'hare') {
    const h = dip ? 1 : 2;
    v.box(-2, 0, -2, 2, 2, 0, silver);
    v.box(-1, 1, -2, 1, 3, 0, silver);
    v.box(-2, h - 1, 0, 2, h + 1, 2, white);
    v.box(-1, h, 3, 1, h, 3, silver);
    v.box(-1, 1, -3, 1, 2, -3, white);
    v.dot(0, 2, -4, white);
    for (const s of [-1, 1]) {
      v.dot(2 * s, h, 2, ink);
      v.box(s, 0, 2, s, 0, leap ? 3 : 2, white);
      // One ear folds back to listen. Pale tips keep this silhouette
      // distinct from the player's bright green sprout at low resolution.
      const back = leap || dip && s > 0;
      v.box(s, h + 2, 0, s, h + 3, 1, white);
      v.box(s, h + 4, back ? -2 : 0, s, h + 4, 0, white);
      v.box(s, h + 4, back ? -2 : 0, s, h + 5, back ? -1 : 0, silver);
      v.dot(s, h + 5, back ? -2 : 0, white);
    }
  } else if (kind === 'wren') {
    const h = dip ? 0 : 2;
    v.box(-1, 1, -2, 1, 3, 1, silver);
    v.box(-1, h, 1, 1, h + 2, 2, white);
    v.dot(0, h, 3, tint);
    v.box(-1, 3, -3, 1, 3, -2, slate);
    v.dot(0, dip ? 4 : 3, -4, white);
    for (const s of [-1, 1]) {
      v.dot(s, 0, 0, ink);
      v.dot(s, h + 1, 2, ink);
      v.box(s * 2, 2, -2, s * 2, leap ? 4 : 2, 0, slate);
      v.dot(s * 2, leap ? 5 : 3, -1, white);
    }
  } else if (kind === 'frog') {
    v.box(-2, 0, -1, 2, 1, 2, silver);
    v.box(-1, 0, 2, 1, 0, 2, white);
    for (const s of [-1, 1]) {
      v.box(2 * s, 0, leap ? -3 : -2, 2 * s, 1, 0, slate);
      v.dot(2 * s, 0, 2, tint);
      v.box(s, 2, 1, s, 3, 2, white);
      v.dot(s, 3, 2, dip ? silver : ink);
    }
  } else if (kind === 'beetle') {
    v.box(-2, 1, -2, 2, 2, 1, slate);
    v.box(-1, 0, 2, 1, 1, 2, ink);
    for (const s of [-1, 1]) {
      v.box(s, 3, -1, s, 3, 1, silver);
      v.dot(s, 3, 0, tint);
      v.dot(s, 2, dip ? 3 : 2, white);
      v.dot(s * 2, 0, leap ? 1 : 0, ink);
      v.dot(s * 2, 0, leap ? -1 : -2, ink);
    }
  } else {
    const bee = kind === 'bee';
    v.box(-1, 0, -1, 1, 1, 1, ink);
    v.box(-1, 0, 0, 1, 1, 0, tint);
    v.dot(0, 1, -2, bee ? tint : silver);
    for (const s of [-1, 1]) {
      v.dot(s, 1, 1, white);
      for (let i = 1; i <= (bee ? 2 : 3); i++) {
        const x = s * (leap ? 1 : i), y = dip ? 2 : leap ? i + 1 : i;
        v.box(x, y, -1, x, y, bee ? 0 : 1, white);
        if (!bee) v.dot(x, y, i === 3 ? 1 : -1, i === 3 ? tint : silver);
      }
    }
  }
  return v.bake();
}

// Pick the entire out-and-back track once, after settlement has installed
// its solid-column tests. Animals never participate in shot collisions.
export function wildlifePaths(course: Course, land: Terrain, garden = false) {
  const { stops, world } = course;
  const rnd = random(301 + world * 19 + stops.length);
  const avoid = [course.cache, ...course.gems, ...stops, ...land.crossings];
  const pair = habitats[Math.floor(world / 4)];
  const homes: (Point & { kind: Species; dx: number; dz: number; delay: number; speed: number })[] = [];
  // Reserve quiet stretches between encounters. Try one site in each
  // stretch before trying spare sites, so animals don't cluster at the tee.
  const count = garden ? 2 : Math.max(1, Math.floor((stops.length + 1) / 4));
  const offset = garden || course.name === 'First Flight' ? 0 : rnd();
  const sites = new Set(Array.from({ length: count }, (_, i) => Math.floor((i + offset) * stops.length / count)));
  for (const i of stops.keys()) sites.add(i);
  for (const index of sites) {
    if (homes.length === count) break;
    const start = stops[index], to = stops[index + 1] ?? stops[index - 1];
    const bearing = Math.atan2(to.x - start.x, to.z - start.z);
    const side = homes.length % 2 ? 1 : -1;
    for (const turn of [1.15, -1.15, 1.65, -1.65, .85, -.85, 2.2, -2.2, 1.4, -1.4, 1.9, -1.9, 2.6, -2.6]) {
      const angle = bearing + turn * side;
      const x = start.x + 2.58 * Math.sin(angle), z = start.z + 2.58 * Math.cos(angle);
      const y = land.height(x, z);
      if (avoid.some(p => Math.hypot(p.x - x, p.z - z) < 2.05) ||
          homes.some(p => Math.hypot(p.x - x, p.z - z) < (garden ? 10 : 14))) continue;
      const dx = .52 * Math.cos(angle), dz = -.52 * Math.sin(angle);
      let safe = true;
      for (let i = -4; i <= 4 && safe; i++) {
        const a = x + i * dx / 4, b = z + i * dz / 4;
        safe = land.waterDistance(a, b) > .55 && land.height(a, b) === y &&
          land.height(a - .3 * dz, b + .3 * dx) === y && land.height(a + .3 * dz, b - .3 * dx) === y &&
          !land.unsafeRest?.(a, y, b) && !land.blocked?.(a, y, b);
      }
      if (!safe) continue;
      const kind = garden && !homes.length ? 'hare' : pair[homes.length % 2];
      homes.push({ x, y, z, dx, dz, kind, delay: homes.length ? rnd() * 7 : .5, speed: .76 + rnd() * .45 });
      break;
    }
  }
  return homes;
}

const colours = new Map<number, string>();
function paint(ctx: CanvasRenderingContext2D, cam: Camera, behind: Hidden, p: Point, yaw: number,
  body: ReturnType<typeof pose>, lift: number) {
  const { x, y } = cam.point(p);
  const u = cam.scale;
  if (!behind(x, y, p.y)) oval(ctx, x, y, .19 * u, .16 * u * cam.tilt, '#0009');
  const view = projectVolume(body, cam, yaw, .083);
  const left = Math.round(x) - view.ox, top = Math.round(y - u * lift * cam.lift) - view.oy;
  // Follow the scene depth pixel by pixel so a raised wing can peek over
  // a hedge without stamping the whole animal on top of it.
  for (let row = 0; row < view.height; row++) {
    let run = 0, start = 0;
    for (let col = 0; col <= view.width; col++) {
      const i = row * view.width + col;
      const ink = col < view.width && view.ink[i] && !behind(left + col, top + row, p.y + lift + view.depth[i]) ? view.ink[i] : 0;
      if (ink === run) continue;
      if (run) {
        if (!colours.has(run)) colours.set(run, `rgb(${run & 255},${run >> 8 & 255},${run >> 16 & 255})`);
        ctx.fillStyle = colours.get(run)!;
        ctx.fillRect(left + start, top + row, col - start, 1);
      }
      run = ink;
      start = col;
    }
  }
}

export function wildlife(course: Course, land: Terrain, garden = false) {
  const homes = wildlifePaths(course, land, garden);
  const models = new Map<Species, ReturnType<typeof pose>[]>();
  for (const { kind } of homes) {
    if (!models.has(kind)) models.set(kind, [0, 1, 2].map(i => pose(kind, zoneOf(course.world).rgb, i)));
  }
  const protectedPoints = garden ? [] : [...course.gems, course.cache, course.stops.at(-1)!];
  return (ctx: CanvasRenderingContext2D, cam: Camera, behind: Hidden, feet: Point, time: number, reduced: boolean) => {
    const u = cam.scale;
    const player = cam.point(feet);
    const targets = protectedPoints.map(p => cam.point(p));
    for (const home of homes) {
      const { x, y, z, dx, dz, kind } = home;
      const local = cam.point(home);
      if (local.x < -u || local.x > ctx.canvas.width + u || local.y < -u || local.y > ctx.canvas.height + 2 * u) continue;
      const cycle = reduced ? 0 : (time * home.speed + home.delay) % 8;
      const beat = cycle % 4, direction = cycle < 4 ? -1 : 1;
      const moving = clamp((beat - .7) / .9, 0, 1);
      const stride = direction * (moving * 2 - 1);
      const p = { x: x + dx * stride, y, z: z + dz * stride };
      const screen = cam.point(p);
      // Orbiting or flying past can put a distant critter on top of a
      // pickup in screen space. Fade it out before the two shapes meet.
      let clearance = Math.hypot(screen.x - player.x, screen.y - player.y + u * .4) / u;
      for (const target of targets) {
        const gap = Math.max(Math.abs(screen.x - target.x), Math.abs(screen.y - target.y) / 1.45);
        clearance = Math.min(clearance, gap / u);
      }
      if (clearance <= .85) continue;
      const look = clamp((beat - 1.6) * 3, 0, 1) * clamp((3.7 - beat) * 3, 0, 1);
      const yaw = Math.atan2(dx, dz) + .9 * look + Math.PI * ((direction < 0 ? 1 : 0) + clamp((beat - 3.7) / .3, 0, 1));
      const hop = moving < 1 ? Math.abs(Math.sin(moving * (kind === 'frog' ? 1 : 2) * Math.PI)) : 0;
      const alert = reduced ? 0 : clamp(2.4 - Math.hypot(x - feet.x, z - feet.z), 0, 1);
      // Two quick pecks between bounds, or a low hover over the grass.
      const dip = beat > .56 && beat < .7 || beat > 2.45 && beat % .38 < .16 && beat < 3.1;
      let frame = hop > .13 ? 2 : dip ? 1 : 0;
      let lift = hop * (kind === 'frog' ? .43 : .19);
      if (kind === 'bee' || kind === 'moth') {
        frame = Math.floor(cycle * (kind === 'bee' ? 17 : 10)) % 3;
        lift = .49 + Math.sin(cycle * Math.PI) * .13 + alert * .42;
      } else if (kind === 'beetle') {
        frame = moving > 0 && moving < 1 ? Math.floor(beat * 12) % 3 : frame;
        lift = 0;
      } else if (alert && !hop) frame = 2;
      const alpha = ctx.globalAlpha;
      if (clearance < 1.15) ctx.globalAlpha = alpha * (clearance - .85) / .3;
      paint(ctx, cam, behind, p, yaw, models.get(kind)![frame], lift);
      if (clearance < 1.15) ctx.globalAlpha = alpha;
    }
  };
}
