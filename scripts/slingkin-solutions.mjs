// Replay inputs. Each tuple is [aim stop or 'friend', pull percentage].
// Aim from the actual landing position. Zero extra camera rotation is needed.
import { journey } from '../src/prototypes/slingkin/course.ts';
import { landingSlide, radiusOf } from '../src/prototypes/slingkin/physics.ts';

// The surviving original holes include off-axis spring shots. Here the
// aim stop can be beyond the first pad. The third item counts rebounds.
export const originals = [0, 1, 16, 17, 18, 19, 34];
export const routes = [
  [[1, 91], [2, 74], [3, 85], [4, 80], [5, 76]],
  [[1, 86], [2, 73], [3, 74], [4, 68], [5, 72], [6, 87], [7, 81], [9, 95]],
  [[2, 83, 1], [3, 80], [4, 74], [5, 86], [7, 86]],
  [[1, 89], [2, 84], [4, 78, 1], [5, 82], [6, 83], [8, 81]],
  [[1, 90], [2, 82], [3, 73], [4, 88], [5, 82], [6, 88], [10, 76]],
  [[1, 72], [4, 83, 2], [5, 80], [6, 80]],
  [[9, 80], [8, 79], [7, 99, 1], [6, 75], [10, 75]],
];

// Replace the indexed stroke with a short detour to the rescue and back.
const rescue = 'friend';
export const detours = [
  [0, [rescue, 93], [0, 80], [1, 91]],
  [6, [rescue, 65], [7, 95]],
  [1, [rescue, 77], [3, 88]],
  [3, [rescue, 82], [5, 73]],
  [3, [rescue, 78], [4, 80]],
  [2, [rescue, 80], [5, 93]],
  [3, [rescue, 74], [7, 93], [6, 75]],
];

// Solve y = v*t - 18*t*t at horizontal distance d for a level pad.
// This is independent of the simulator's collision detection and time steps.
function pull(a, b) {
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  let lo = 0, hi = 1;
  for (let i = 0; i < 15; i++) {
    const p = (lo + hi) / 2;
    const t = .36 + .59 * p;
    const span = 1 - 4 * (b.y - a.y) / (18 * t * t);
    // Pads fire at touchdown. On plain ground aim for the end of the slide.
    const distance = (a.kind === 'brake' ? 6.2 : 10) * p;
    const slide = landingSlide(distance / t, !!b.kind).distance;
    const range = (distance - slide) * (1 + Math.sqrt(Math.max(0, span))) / 2 + (b.kind ? 0 : slide);
    if (span < 0 || range < d) lo = p;
    else hi = p;
  }
  return Math.round(hi * 100);
}

function plan({ stops, cache, trails, goal }, id, saveAll, line = trails[0]) {
  const i = originals.indexOf(id);
  if (i >= 0) {
    const [stroke, ...detour] = detours[i];
    return (saveAll ? routes[i].toSpliced(stroke, 1, ...detour) : routes[i]).map(([i, p]) => [i, p]);
  }
  const route = [];
  let from = stops[0];
  let feet = from;
  let seekFriend = saveAll || goal === 'friend' || goal === 'all';
  for (let j = 1; j < line.length; j++) {
    const index = line[j], pad = stops[index];
    // A side rescue lies on the perpendicular bisector of a plain
    // segment. A portal route can pass that same junction twice.
    if (seekFriend && !from.kind && !pad.kind) {
      const dx = cache.x - (from.x + pad.x) / 2, dz = cache.z - (from.z + pad.z) / 2;
      if (Math.abs(dx * (pad.x - from.x) + dz * (pad.z - from.z)) < 1e-6 && Math.hypot(dx, dz) < 7) {
        const rescue = { ...cache, y: cache.y - .5 };
        route.push(['friend', pull(feet, rescue)]);
        feet = rescue;
        seekFriend = false;
      }
    }
    route.push([index, pull(feet, pad)]);
    from = pad;
    // Each bank carries the contact offset through to its exit.
    // A second pad intercepts the bounce before its short final coast.
    // On ice, the edge of the honey patch stops the slide immediately.
    let x = 0, z = 0;
    while (from.kind && from.kind !== 'brake') {
      const next = stops[line[++j]];
      if (from.kind === 'portal' || from.kind === 'fan') x = z = 0;
      const dx = next.x - from.x, dz = next.z - from.z, d = Math.hypot(dx, dz);
      if (from.kind === 'ice' && next.kind === 'brake') {
        x = -dx / d * radiusOf(next);
        z = -dz / d * radiusOf(next);
      } else if (next.kind && (from.kind === 'bank' || from.kind === 'fan')) {
        const loss = landingSlide(d / (from.kind === 'bank' ? .81 : 1.38), true).distance;
        x -= dx / d * loss;
        z -= dz / d * loss;
      }
      from = next;
    }
    feet = { ...from, x: from.x + x, z: from.z + z };
  }
  return route;
}

export const solutions = journey.map((c, id) => plan(c, id, false));
export const rescues = journey.map((c, id) => plan(c, id, true));

// The first three forks have off-axis launches and ridge landings.
// For later courses follow the authored fork all the way to its rejoin.
const cuts = {
  1: [0, 5, [8, 71], [5, 87]], // Cloverleaf
  16: [2, 5, [6, 85]], // Spring Thaw
  17: [2, 6, [7, 100]], // Icebreaker
};

export const shortcuts = solutions.map((route, id) => {
  if (cuts[id]) {
    const [start, end, ...turns] = cuts[id];
    return route.toSpliced(start, end - start, ...turns);
  }
  const course = journey[id], { trails } = course;
  const fork = trails.at(-1);
  if (originals.includes(id) || !fork.some(i => !trails[0].includes(i))) return;
  return plan(course, id, false, fork);
});
