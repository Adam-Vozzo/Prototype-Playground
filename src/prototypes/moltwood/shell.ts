import { clamp, HEIGHT, sq, WIDTH } from './world.ts';
import type { Crossing } from './crossing.ts';
import type { Point } from './world.ts';
import type { Beast, Game, Shot } from './game.ts';

export interface Spin {
  player: boolean;
  gilded: boolean;
  hit: Set<number>;
  rebounded: boolean;
  angle: number;
  crossing?: Crossing;
}

const safe = 25;

/** A Thimble hides from contact. Direct hits propel the shell for either side of the chase. */
export function launch(g: Game, b: Beast, dir: Point, player: boolean) {
  const power = player ? 284 : 219;
  const gilded = player && !!g.hero.parts.shell;
  const spin: Spin = { player, gilded, hit: new Set(), rebounded: false, angle: 0 };
  b.roll = spin;
  b.mode = 'roll';
  b.timer = gilded ? 1.52 : 1.14;
  const size = Math.hypot(dir.x, dir.y) || 1;
  b.vx = dir.x * power / size; b.vy = dir.y * power / size;
  b.face = Math.sign(b.vx) || 1;
  b.swimming = false;
  return spin;
}

function ricochet(g: Game, b: Beast, spin: Spin) {
  if (spin.rebounded) return false;
  if (b.x < safe || b.x > WIDTH - safe) {
    b.vx *= -1; b.x = clamp(b.x, safe, WIDTH - safe);
    return true;
  }
  if (b.y < safe || b.y > HEIGHT - safe) {
    b.vy *= -1; b.y = clamp(b.y, safe, HEIGHT - safe);
    return true;
  }
  for (const p of g.land.props) {
    if ((p.type !== 'stone' && p.type !== 'log') || sq(p, b) >= 17 ** 2) continue;
    const dx = b.x - p.x, dy = b.y - p.y;
    const hit = (dx * b.vx + dy * b.vy) / (dx * dx + dy * dy || 1);
    if (hit >= 0) continue;
    b.vx -= 2 * hit * dx; b.vy -= 2 * hit * dy;
    return true;
  }
  return false;
}

/** Reflect incoming darts, ricochet once and allow a single hit per hunter per launch. */
export function spinShell(g: Game, b: Beast, dt: number, strike: (target: Beast) => void, bounce: () => void) {
  const spin = b.roll!;
  const drag = Math.exp(-dt * (b.timer > .21 ? .63 : 8));
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.vx *= drag; b.vy *= drag;
  spin.angle += Math.hypot(b.vx, b.vy) * dt / 9;
  if (ricochet(g, b, spin)) {
    spin.rebounded = true;
    b.face = Math.sign(b.vx) || b.face;
    bounce();
  }
  for (const target of g.beasts) {
    if (target.peaceful || target.hp <= 0 || spin.hit.has(target.id) || sq(target, b) > (target.r + 9) ** 2) continue;
    spin.hit.add(target.id);
    strike(target);
  }
  for (const shot of g.shots) {
    if (shot.good || sq(shot, b) > 15 ** 2) continue;
    turnSpore(shot, spin.gilded ? 13 : 7, spin.player);
    bounce();
  }
  if (b.timer <= 0 || b.x < 20 || b.x > WIDTH - 20 || b.y < 20 || b.y > HEIGHT - 20) {
    b.x = clamp(b.x, safe, WIDTH - safe); b.y = clamp(b.y, safe, HEIGHT - safe);
    b.roll = undefined;
    return true;
  }
  return false;
}

export function turnSpore(s: Shot, damage: number, credited: boolean) {
  s.credited = credited;
  s.good = true; s.life = 1.5; s.damage = damage;
  s.hue = '#fffeb4';
  s.vx *= -1.35; s.vy *= -1.35;
}
