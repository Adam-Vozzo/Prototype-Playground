import { clamp, project, type Point, type View } from './survey.ts';
import type { Place } from '../navigation.ts';
import type { Link } from '../layout/index.ts';

type Sign = { place: Place; anchor: Point };
type Offset = { x: number; y: number };
type Post = Offset & { strength: number };
type Space = Offset & { w: number; h: number };

const directions = Array.from({ length: 12 }, (_, i) => ({
  x: Math.cos(i * Math.PI / 6), y: Math.sin(i * Math.PI / 6),
}));
const gap = (a: Offset, b: Offset) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const mix = (x: number, y: number, k: number) => x + (y - x) * k;

/** Solve the whole chart at fixed zoom levels. A cropped or occluded pin
 * still owns its space on the paper. Moving the glass cannot knock a row
 * of signs into new slots. Leaders telescope between neighbouring levels. */
export function signPlan<T extends Sign>(pins: T[], roads: readonly Link[], driver: Point, fit: View,
                                        reserved: Space[]) {
  const levels: { scale: number; posts: Post[] }[] = [];
  const sides = pins.map(({ place: p }) => {
    const f = roads[p.link].tangent(p.s);
    return { x: f.z, y: -f.x };
  });
  for (let scale = Math.max(.005, fit.scale); ; scale = Math.min(2, scale * 1.5)) {
    const view = { ...fit, scale };
    const car = project(driver, view);
    const placed: Offset[] = [car];
    const prev = levels.at(-1)?.posts;
    const posts = pins.map(({ anchor }, i) => {
      const p = project(anchor, view), side = sides[i];
      const old = prev?.[i];
      let post: Post = { x: side.x * 34, y: side.y * 34, strength: 0 };
      let best = Infinity;
      const detail = clamp((scale - .08) / .38, 0, 1);
      const prefer = 34 * detail;
      function tryPost(x: number, y: number) {
        const at = { x: p.x + x, y: p.y + y };
        if (!prev && (at.x < 23 || at.y < 23 || at.x > fit.width - 23 || at.y > fit.height - 23 ||
          reserved.some(b => Math.abs(at.x - b.x) < b.w / 2 + 23 && Math.abs(at.y - b.y) < b.h / 2 + 23))) return;
        if (placed.some(q => gap(q, at) < 46)) return;
        const score = Math.hypot(x - side.x * prefer, y - side.y * prefer)
          + (old?.strength ? Math.hypot(x - old.x, y - old.y) * .72 : 0)
          + Math.max(0, 30 * detail - Math.hypot(x, y)) * 3;
        if (score < best) { best = score; post = { x, y, strength: 1 }; }
      }
      tryPost(side.x * prefer, side.y * prefer);
      if (old?.strength) tryPost(old.x, old.y);
      if (best > 0) for (const radius of [28, 36, 47, 58, 72, 86]) {
        if (i > 1 && radius > 48) break;
        for (const d of [side, ...directions]) tryPost(d.x * radius, d.y * radius);
      }
      if (post.strength) placed.push({ x: p.x + post.x, y: p.y + post.y });
      return post;
    });
    levels.push({ scale, posts });
    if (scale === 2) break;
  }
  return (v: View) => {
    const j = Math.max(1, levels.findIndex(l => l.scale >= Math.min(2, v.scale)));
    const a = levels[j - 1], b = levels[j] ?? a;
    const k = clamp((v.scale - a.scale) / (b.scale - a.scale || 1), 0, 1);
    const car = project(driver, v);
    const occupied: Offset[] = [car];
    return pins.map((pin, i) => {
      const p = project(pin.anchor, v);
      const left = a.posts[i], right = b.posts[i];
      // Never animate a newly appearing sign in from an arbitrary fallback.
      const from = left.strength ? left : right, to = right.strength ? right : left;
      const at = { x: p.x + mix(from.x, to.x, k), y: p.y + mix(from.y, to.y, k) };
      let clearance = Infinity;
      for (const q of occupied) clearance = Math.min(clearance, gap(at, q));
      const alpha = mix(left.strength, right.strength, k) * clamp((clearance - 40) / 6, 0, 1);
      if (alpha > 0) occupied.push(at);
      return { pin, p, at, alpha };
    });
  };
}
