import { clamp, HEIGHT, random, sq, TAU, wet, WIDTH } from './world.ts';
import type { Habitat, Point, Roost } from './world.ts';
import type { Game, Shot } from './game.ts';

export type Weather = 'fair' | 'rain' | 'wind' | 'snow';
export interface Hatchling extends Point {
  coat: 'rain' | 'wind';
  face: number;
  nest: Habitat;
  rest: number;
}
export interface Migration {
  bird: Hatchling;
  home: Roost;
  joined: boolean;
  elapsed: number;
  tracked: boolean;
}

export function weather(game: Game): Weather {
  if (game.winter) return 'snow';
  if (game.boss || game.day === 0 || game.day >= 3) return 'fair';
  return (game.seed ^ game.day) & 1 ? 'rain' : 'wind';
}

export function flightPath(game: Game): Migration {
  const rand = random(game.seed ^ (19346 + game.day * 82373));
  const h = game.hero;
  // A nearby lost chick starts the route. Choose a different roost on the second migration.
  const homes = game.land.sites.filter(p => !game.flock.some(b => b.nest === p.region));
  const trips = homes.filter(p => sq(h, p) > 328 ** 2).sort((a, b) => sq(h, a) - sq(h, b));
  const home = trips.length ? trips[Math.floor(rand() * Math.min(2, trips.length))] : homes[0];
  let pos: Point = { x: h.x, y: h.y };
  for (let i = 0; i < 18; i++) {
    const a = Math.atan2(home.y - h.y, home.x - h.x) + (rand() - .5) * (.6 + i * .4);
    const x = clamp(h.x + Math.cos(a) * 91, 44, WIDTH - 44);
    const y = clamp(h.y + Math.sin(a) * 91, 44, HEIGHT - 44);
    if (sq(h, { x, y }) < 56 ** 2) continue;
    pos = { x, y };
    if (!wet(game.land, x, y)) break;
  }
  const bird: Hatchling = { ...pos, coat: weather(game) === 'rain' ? 'rain' : 'wind',
    face: pos.x < h.x ? 1 : -1, nest: home.region, rest: 0 };
  return { bird, home, joined: false, elapsed: 0, tracked: game.marker < 0 };
}

function glide(bird: Hatchling, p: Point, dt: number, speed: number, settle: number) {
  const dx = p.x - bird.x, dy = p.y - bird.y, d = Math.hypot(dx, dy);
  if (d < settle + .25) return;
  const step = Math.min(d - settle, dt * (speed + d * 1.62)) / d;
  bird.x += dx * step; bird.y += dy * step;
  if (Math.abs(dx) > 4) bird.face = Math.sign(dx);
}

export function migrate(g: Game, dt: number) {
  const h = g.hero;
  for (let i = 0; i < g.flock.length; i++) {
    const b = g.flock[i];
    const a = g.time * 1.8 + i * TAU / 2;
    glide(b, { x: h.x + Math.cos(a) * 31, y: h.y + Math.sin(a) * 26 }, dt, 130, 0);
    b.rest = Math.max(0, b.rest - dt);
  }
  const f = g.flight;
  if (!f || g.boss) return;
  f.elapsed += dt;
  if (!f.joined) {
    f.bird.face = h.x > f.bird.x ? 1 : -1;
    if (sq(h, f.bird) < 33 ** 2) {
      f.joined = true;
      f.tracked = g.marker < 0;
      return 'joined';
    }
  } else {
    glide(f.bird, h, dt, 113, 25);
    if (sq(h, f.home) < 39 ** 2) {
      g.flock.push(f.bird);
      g.flight = null;
      return 'home';
    }
  }
}

/** Homecoming is permanent for this run. A resting bird cannot intercept the next spore. */
export function intercept(g: Game, s: Shot) {
  for (const b of g.flock) {
    if (b.rest > 0 || sq(b, s) > 18 ** 2) continue;
    b.rest = 5;
    s.good = s.credited = true;
    s.life = 1.6;
    s.damage = 9;
    s.hue = b.coat === 'rain' ? '#b3fbff' : '#ffeb9b';
    s.vx *= -1.4; s.vy *= -1.4;
    return b;
  }
}
