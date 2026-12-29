import * as T from 'three';
import { ground, height } from './geography.ts';
import { isRealm, type Valley } from './roam.ts';
import { districts, gates, has, stations } from './roads.ts';

type Shot = { aim: [number, number, number]; eye: [number, number, number] };
const views: Partial<Record<string, Shot>> = {
  arch: { aim: [14, 2, 12.6], eye: [28.6, 12.7, 27.5] },
  watcher: { aim: [-25, 3, -20.3], eye: [-20, 5.14, -13] },
  vane: { aim: [41, 4.2, -35.3], eye: [45.1, 6.7, -24.8] },
  overlook: { aim: [-8, 4, -30], eye: [-16, 10.7, -43] },
};
const { sin, cos, atan2, hypot } = Math;
const { smoothstep, lerp } = T.MathUtils;

// Work and its short observation pause form one uninterrupted shot. Derive
// its phase from the save so re-entry and time controls never strand an eye.
export function landmarks(v: Valley) {
  const target = new T.Vector3(),
    start = new T.Vector3(),
    end = new T.Vector3();
  const blockers = v.sites
    .filter((p) => p.kind === 'wood')
    .map((p) => ({
      x: p.x,
      z: p.z,
      y: height(p.x, p.z),
      width: p.size * 2.58,
      top: p.size * 8.72,
      key: '',
    }));
  const regions = v.sites
    .slice(1, 4)
    .filter((p) => isRealm(p.kind))
    .map((site) => {
      const sign = site.kind === 'fen' ? 1 : site.kind === 'crag' ? -1 : 0;
      const x = site.x + sign * site.reach,
        z = site.z + (sign ? 0 : site.reach);
      blockers.push({
        x: site.x - sign * 4,
        z: site.z - (sign ? 0 : 4),
        y: ground(site.x, site.z),
        width: 7.2,
        top: 17.1,
        key: site.kind,
      });
      return { site, key: String(site.kind), x, z, y: ground(x, z), hut: false };
    });
  for (const g of districts) {
    const site = v.sites.find((p) => p.place === gates[g]);
    if (!site) continue;
    const [x, z] = stations[g];
    blockers.push({ x, z, y: ground(x, z), width: 3.93, top: 12, key: gates[g] });
    regions.push({
      site,
      key: gates[g],
      x: site.x,
      z: site.z + site.reach,
      y: ground(site.x, site.z + site.reach),
      hut: true,
    });
  }
  const angles = new Map<string, T.Vector3>();

  // A seeded spruce can stand exactly on one of the proposed camera
  // positions. Scout the line of sight once per shot, without hiding a tree.
  function scout(id: string, view: Shot, portrait: number) {
    const narrow = portrait > 0.58;
    const key = id + Math.round(portrait * 8) + '/' + view.aim[1].toFixed(1) + '/' + view.eye[2].toFixed(1);
    const cached = angles.get(key);
    if (cached) return cached;
    const axis = new T.Vector3().set(...view.eye).sub(target);
    if (narrow && id === 'arch') axis.set(9, 18.8, 26.4);
    else if (!id.startsWith('hut')) axis.multiplyScalar(1 + 0.21 * portrait);
    const corridor = blockers.filter(
      (p) => p.key !== id && Math.hypot(p.x - target.x, p.z - target.z) < axis.length() + p.width + 3,
    );
    const result = new T.Vector3();
    let best = Infinity;
    // A broad building hides its own work site from behind. If all the
    // front angles are obstructed, favour a high view over the tree line.
    const regional = regions.find((p) => p.key === id);
    const work = regional && {
      x: regional.x - target.x,
      z: regional.z - target.z,
      y: regional.y,
    };
    const turns = regional
      ? [
          0, 0.105, -0.105, 0.19, -0.19, 0.31, -0.31, 0.405, -0.405, 0.49, -0.49, 0.58, -0.58, 0.68, -0.68,
          0.77, -0.77, 0.88, -0.88,
        ]
      : [0, 0.31, -0.31, 0.65, -0.65, 1.04, -1.04, 1.54, -1.54, 2.16, -2.16];
    for (const lift of [0, 2.4, 4.3, 6.3, 10.2]) {
      for (const turn of turns) {
        const x = axis.x * cos(turn) + axis.z * sin(turn),
          z = axis.z * cos(turn) - axis.x * sin(turn),
          y = axis.y + lift;
        if (regional?.hut && Math.abs(atan2(x, z)) > 0.92) continue;
        let score = turn ** 2 + lift * 0.22;
        if (regional && work) {
          // Checking the camera height alone misses a convex slope between
          // the operator and the lens, particularly at the Cliff Forge.
          for (let step = 1; step <= 20; step++) {
            const a = step / 20;
            const groundY = height(lerp(regional.x, target.x + x, a), lerp(regional.z, target.z + z, a));
            const sight = lerp(work.y, target.y + y, a);
            if (groundY + Math.min(0.72, a * 2.2) > sight) {
              score += 100000;
              break;
            }
          }
        }
        for (const p of corridor) {
          const u = p.x - target.x,
            w = p.z - target.z;
          // The focus sits high on a mast or wheel. Trace a second ray to
          // the boots, otherwise a treetop can hide the entire foreground.
          if (work) {
            const dx = x - work.x,
              dz = z - work.z;
            const mix = T.MathUtils.clamp(
              ((u - work.x) * dx + (w - work.z) * dz) / (dx * dx + dz * dz),
              0,
              1,
            );
            const away = hypot(u - work.x - mix * dx, w - work.z - mix * dz);
            const h = lerp(work.y, target.y + y, mix) - p.y;
            const extra = 2 * (1 - mix) + 0.62;
            if (h < p.top + 0.64) {
              score += 260 * Math.max(0, p.width + extra - away) ** 2;
              score += 3500 * Math.max(0, p.width - away) ** 2;
            }
          }
          const q = T.MathUtils.clamp((u * x + w * z) / (x * x + z * z), 0, 1);
          const gap = Math.hypot(u - q * x, w - q * z),
            h = target.y + q * y - p.y;
          if (h > p.top + 1.2) continue;
          const radius = !p.key && h < 1.4 ? 0.39 : p.width;
          const margin = regional?.hut ? 0.69 + 1.9 * (1 - q) : regional ? 1.9 + 3 * (1 - q) : 1.3;
          score += (9 + q * 21) * Math.max(0, radius + margin - gap) ** 2;
        }
        if (score < best) {
          best = score;
          result.set(x, y, z);
        }
      }
    }
    angles.set(key, result);
    return result;
  }
  return (camera: T.PerspectiveCamera, look: T.Vector3, portrait: number) => {
    const { s } = v;
    const place = s.work
      ? v.target?.place
      : s.wait && s.time - (s.opening?.log.at(-1)?.at ?? -100) / 10 < 3.9 && s.home?.intent === 'investigate'
        ? s.opening?.tasks.at(-1)
        : undefined;
    const region =
      s.home &&
      regions.find((p) => v.target === p.site || (s.wait > 0 && hypot(p.x - s.x, p.z - s.z) < 0.15));
    let view: Shot | undefined = place ? views[place] : undefined;
    if (region?.hut && isRealm(region.site.area)) {
      const g = region.site.area;
      const [x, z] = stations[g],
        y = ground(x, z);
      const mast = has(s, 'light-' + g) || s.opening?.focus === 'light-' + g;
      view = {
        aim: [x, y + 3.7 + (mast ? 1.3 : 0), z],
        eye: [x + 5.8, y + 5.6 + (mast ? 2.5 : 0), z + 18.4 + portrait * 4 + (mast ? 2.5 : 0)],
      };
    } else if (region) {
      const { x, z, kind } = region.site,
        y = height(x, z);
      const side = kind === 'fen' ? 1 : -1;
      view =
        kind === 'frost'
          ? {
              aim: [x, y + 5.18 + 1.24 * portrait, z - 2.58],
              eye: [x + 7.1, y + 7.21, z + 29.7 - 4.2 * portrait],
            }
          : {
              aim: [x - side * 2.96, y + 3.83 + 1.75 * portrait, z],
              eye: [x + side * (26.4 + 1.2 * portrait), y + 7.8, z - 6.46 * side],
            };
    }
    if (!view) return false;
    target.set(...view.aim);
    const distance = hypot(target.x - s.x, target.z - s.z);
    if (distance > 16) return false;
    const blend = region
      ? (1 - smoothstep(distance, 5, 16)) * (v.target === region.site ? 1 : smoothstep(s.wait, 0.06, 2.91))
      : s.work
        ? smoothstep(s.work, 0, 1.95)
        : smoothstep(s.wait, 0.12, 1.85);
    if (blend < 0.001) return false;
    // Orbit on an arc instead of interpolating through the subject when
    // arriving at a landmark from the side opposite its establishing view.
    start.copy(camera.position).sub(look);
    if (region && camera.aspect > 1.7) {
      // Include the wider landscape framing in the sight-line test.
      for (let i = 0; i < 3; i++) view.eye[i] = lerp(view.aim[i], view.eye[i], 1.12);
    }
    end.copy(scout(region ? region.key : place!, view, portrait));
    if (region) {
      // Keep the pair above the action row when the camera has to rise
      // above a tree, or the work site is lower than its foundation.
      const flat = hypot(end.x, end.z);
      const distance = flat + ((target.x - region.x) * end.x + (target.z - region.z) * end.z) / flat;
      const feet = atan2(target.y + end.y - region.y, distance);
      const limit = Math.atan((0.35 + 0.12 * portrait) * Math.tan((camera.fov * Math.PI) / 360));
      const lower = Math.max(0, flat * Math.tan(feet - limit) - end.y);
      target.y -= lower;
      end.y += lower;
    }
    const a = atan2(start.x, start.z),
      delta = atan2(end.x, end.z) - a;
    const yaw = a + blend * atan2(sin(delta), cos(delta));
    const range = lerp(hypot(start.x, start.z), hypot(end.x, end.z), blend);
    look.lerp(target, blend);
    camera.position.set(
      look.x + sin(yaw) * range,
      look.y + lerp(start.y, end.y, blend),
      look.z + cos(yaw) * range,
    );
    camera.position.y = Math.max(camera.position.y, height(camera.position.x, camera.position.z) + 0.71);
    return true;
  };
}
