import { Vector3 } from 'three';
import type { Frame } from '../../route.ts';

// A bearing is measured clockwise from east on the XZ plan (+Z is south).
export type Junction = [x: number, z: number, degrees: number, height: number];
export type End = [node: Junction, side: -1 | 0 | 1, reach?: number, radius?: number];
export type Corner = [x: number, z: number, radius?: number];
export type Station = [metres: number, height: number, verticalCurve?: number];

const rad = Math.PI / 180;
const lane = 2.4;
const throat = 86, taper = 104;
const smooth = (v: number) => {
  const t = Math.max(0, Math.min(v, 1));
  return t * t * (3 - 2 * t);
};

// Each throat has a common straight, then two mirror-image easements.
// Reach is the distance to the first ordinary bend, measured along the rays.
function approach([[x, z, bearing], side, reach, radius]: End, direction: number): Corner[] {
  const a = bearing * rad;
  const cx = x - side * lane * Math.sin(a);
  const cz = z + side * lane * Math.cos(a);
  const points: Corner[] = [[cx, cz]];
  if (side) {
    const bx = cx + direction * 64 * Math.cos(a);
    const bz = cz + direction * 64 * Math.sin(a);
    const b = a + direction * side * 6 * rad;
    const run = direction * ((reach ?? 300) - 64);
    points.push([bx, bz, 620], [bx + run * Math.cos(b), bz + run * Math.sin(b), radius]);
  } else if (reach) {
    points.push([cx + direction * reach * Math.cos(a), cz + direction * reach * Math.sin(a), radius]);
  }
  return points;
}

type Pose = { x: number; z: number; a: number; k: number };
type Piece = { end: number; sample: (distance: number, out: Pose) => void };

// Local displacement along an Euler spiral. The heading grows quadratically
// from zero to at most 0.14 rad, so these integrated series are sub-mm accurate.
function along(d: number, a: number) {
  const q = a * a;
  return d * (1 + q * (-1 / 10 + q * (1 / 216 - q / 9360)));
}
function across(d: number, a: number) {
  const q = a * a;
  return d * a * (1 / 3 + q * (-1 / 42 + q * (1 / 1320 - q / 75600)));
}

function plan(points: Corner[], split: boolean, merge: boolean) {
  const rays = points.slice(1).map(([x, z], i) => {
    const dx = x - points[i][0], dz = z - points[i][1];
    return { angle: Math.atan2(dz, dx), length: Math.hypot(dx, dz) };
  });
  const bends = points.map(([, , design = 590], i) => {
    const delta = i && i < rays.length ? rays[i].angle - rays[i - 1].angle : 0;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    // A minor change of bearing gets a larger radius, keeping the build-up
    // of lateral acceleration gradual even on the fastest straights.
    const radius = Math.max(design, 54 / Math.max(1e-8, Math.abs(turn)));
    const ease = Math.min(48, radius * .28, radius * .45 * Math.abs(turn));
    const a = ease / (2 * radius);
    const offset = across(ease, a) + radius * Math.cos(a);
    const trim = Math.abs(turn) < 1e-10 ? 0 :
      along(ease, a) - radius * Math.sin(a) + offset * Math.tan(Math.abs(turn) / 2);
    return { turn, radius, ease, trim, scale: 1 };
  });
  // Two tangent fillets can share a short ray. Fit their trims together,
  // preserving the fixed lead curves that pair up at a fork or merge.
  rays.forEach(({ length }, i) => {
    const a = bends[i], b = bends[i + 1];
    if (split && i === 1) {
      b.scale = Math.min(b.scale, (length - a.trim) / b.trim);
    } else if (merge && i === rays.length - 2) {
      a.scale = Math.min(a.scale, (length - b.trim) / a.trim);
    } else {
      const fit = length / (a.trim + b.trim);
      a.scale = Math.min(a.scale, fit);
      b.scale = Math.min(b.scale, fit);
    }
  });
  const pieces: Piece[] = [];
  let length = 0;
  const add = (size: number, sample: Piece['sample']) => {
    if (size > 1e-8) pieces.push({ end: length += size, sample });
  };
  rays.forEach(({ angle, length: span }, i) => {
    const [x, z] = points[i + 1];
    const before = bends[i], bend = bends[i + 1];
    const cut = bend.trim * bend.scale;
    const straight = span - before.trim * before.scale - cut;
    const fx = Math.cos(angle), fz = Math.sin(angle);
    const entryX = x - fx * cut, entryZ = z - fz * cut;
    add(straight, (s, p) => {
      p.x = entryX + fx * (s - straight);
      p.z = entryZ + fz * (s - straight);
      p.a = angle;
      p.k = 0;
    });
    const { turn, scale } = bend;
    if (Math.abs(turn) < 1e-10) return;
    const sign = Math.sign(turn);
    const r = bend.radius * scale, e = bend.ease * scale;
    const extent = Math.abs(turn) * r + e;
    const exit = angle + turn;
    const gx = Math.cos(exit), gz = Math.sin(exit);
    const exitX = x + gx * cut, exitZ = z + gz * cut;
    const a = e / (2 * r);
    const dx = along(e, a) - r * Math.sin(a);
    const dz = sign * (across(e, a) + r * Math.cos(a));
    const ox = entryX + fx * dx - fz * dz;
    const oz = entryZ + fz * dx + fx * dz;
    add(extent, (s, p) => {
      if (s >= e && s <= extent - e) {
        p.a = angle + sign * (s - .5 * e) / r;
        p.x = ox + sign * r * Math.sin(p.a);
        p.z = oz - sign * r * Math.cos(p.a);
        p.k = sign / r;
      } else {
        const fromStart = s < e;
        const d = fromStart ? s : extent - s;
        const da = d * d / (2 * r * e);
        const u = along(d, da), v = sign * across(d, da);
        p.x = fromStart ? entryX + fx * u - fz * v : exitX - gx * u - gz * v;
        p.z = fromStart ? entryZ + fz * u + fx * v : exitZ - gz * u + gx * v;
        p.a = fromStart ? angle + sign * da : exit - sign * da;
        p.k = sign * d / (r * e);
      }
    });
  });
  return { length, pieces };
}

function locate<T extends { end: number }>(items: T[], s: number) {
  let lo = 0, hi = items.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (s > items[mid].end) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function alignment(from: End, to: End, via: Corner[] = [], hills: Station[] = []) {
  const line = plan([...approach(from, 1), ...via, ...approach(to, -1).reverse()], !!from[1], !!to[1]);
  // Hold both half-decks on one plane through the nose and inner rails.
  const stations: Station[] = [[0, from[0][3]]];
  if (from[1]) stations.push([throat, from[0][3]]);
  stations.push(...hills);
  if (to[1]) stations.push([line.length - throat, to[0][3]]);
  stations.push([line.length, to[0][3]]);
  let length = 0;
  const profile = stations.slice(1).map(([end, height, verticalCurve = 0], i) => {
    const [start, y] = stations[i];
    const span = end - start, rise = height - y;
    // For cubic elevation, integrating half the squared grade gives this
    // extra distance. At 5% grade the omitted speed term is below one ppm.
    // A cut under the harbour needs a nearly constant descent. Reserve
    // a fraction of each end for a parabolic change in grade. Integrate
    // half the squared grade here too, then invert it below for wheel travel.
    const k = verticalCurve;
    const weight = k ? .5 * (1 - 4*k/3) / (1-k)**2 : .6;
    const extra = weight * rise * rise / span;
    const origin = length;
    length += span + extra;
    return { start, y, span, rise, extra, origin, k, end: length };
  });
  // Only scratch scalars survive a sample. Returned frames never alias them.
  const pose: Pose = { x: 0, z: 0, a: 0, k: 0 };
  let y = 0, grade = 0, fx = 0, fz = 0, level = 0;
  function sample(s: number) {
    const metres = Math.max(0, Math.min(length, s));
    const h = profile[locate(profile, metres)];
    const d = metres - h.origin;
    let t = d / (h.span + h.extra);
    // Invert the small distance correction with two fixed-point steps.
    const k=h.k;
    if(k){
      const total=1-4*k/3;
      for(let i=0;i<2;i++){
        const partial=t<k?t**3/(3*k*k):t>1-k?total-(1-t)**3/(3*k*k):t-2*k/3;
        t=(d-h.extra*partial/total)/h.span;
      }
      const run=t<k?t*t/(2*k):t>1-k?1-k-(1-t)**2/(2*k):t-.5*k;
      y=h.y+h.rise*run/(1-k);
      grade=h.rise*Math.min(k,t,1-t)/(h.span*k*(1-k));
    }else{
      for (let i = 0; i < 2; i++) {
        t = (d - h.extra * t * t * t * (10 + t * (6 * t - 15))) / h.span;
      }
      y = h.y + h.rise * t * t * (3 - 2 * t);
      grade = h.rise * 6 * t * (1 - t) / h.span;
    }
    const u = h.start + h.span * t;
    const i = locate(line.pieces, u);
    line.pieces[i].sample(u - (i ? line.pieces[i - 1].end : 0), pose);
    fx = Math.cos(pose.a);
    fz = Math.sin(pose.a);
    level = 1 / Math.sqrt(1 + grade * grade);
  }
  function tangent(s: number, target = new Vector3()) {
    sample(s);
    return target.set(fx * level, grade * level, fz * level);
  }
  function at(s: number, x = 0, h = 0, target = new Vector3()) {
    sample(s);
    const pitch = h * grade * level;
    return target.set(pose.x - x * fz - pitch * fx, y + h * level, pose.z + x * fx - pitch * fz);
  }
  function frame(s: number): Frame {
    const f = tangent(s);
    const p = new Vector3(pose.x, y, pose.z);
    const r = new Vector3(-fz, 0, fx);
    const u = new Vector3(-fx * f.y, level, -fz * f.y);
    return { p, f, r, u, curve: pose.k * level, slope: Math.atan(grade), yaw: Math.atan2(-fx, -fz) };
  }
  function half(s: number) {
    const d = Math.min(from[1] ? s : Infinity, to[1] ? length - s : Infinity);
    return lane * (1 + smooth((d - throat) / taper));
  }
  return { length, frame, tangent, at, half };
}
