/**
 * How the thread hangs over a way: the way itself is where feet go (way.ts), and a thread at that height would be out of sight over every crest and
 * behind every shutter. So it is held up where the ground hides it, and looks round a doorway before it goes in.
 */
import * as T from 'three';
import type { Loom } from '../game/game';
import type { V3 } from '../game/types';
import type { Site } from '../world/room';
import type { Body3, Laid, Work } from './way';

/** How high it hangs over where the feet go. */
export const HIGH = 0.6;
/** So far along it is worth holding up, and as high as a loose thread may float. */
const NEAR = 24,
  LIFTS = [0.6, 1.15, 1.7];
const UP = new T.Vector3(0, 1, 0),
  DOWN = new T.Vector3(0, -1, 0);

export function* drape(g: Loom, site: Site, { feet, end, sill }: Laid): Work<V3[]> {
  const line: V3[] = [],
    dir = new T.Vector3(),
    at = new T.Vector3();
  // A point at least every metre near by, for there may be a crest between two that lie far apart.
  let mouth = -1,
    far = 0;
  for (let i = 0; i < feet.length; i++) {
    const p = new T.Vector3(feet[i].x, feet[i].y + HIGH, feet[i].z),
      was = line[line.length - 1];
    if (was) {
      const len = was.distanceTo(p),
        n = far < NEAR ? Math.ceil(len) : 1;
      for (let k = 1; k < n; k++) line.push(was.clone().lerp(p, k / n));
      far += len;
    }
    if (i === sill) mouth = line.length;
    line.push(p);
  }
  if (line.length < 2) return line;
  yield;
  // Seen from where one looks when one stands at its beginning and looks along it.
  const lift = new Array<number>(line.length).fill(0),
    ahead = line[Math.min(line.length - 1, 4)];
  dir.subVectors(line[0], ahead).setY(0).normalize();
  const chest = line[0].clone().setY(line[0].y + 0.9),
    back = g.solids.ray(chest, dir, 3.6)?.distance ?? 3.6,
    eye = chest.addScaledVector(dir, Math.max(0, back - 0.4)).setY(line[0].y + 1.7);
  far = 0;
  for (let i = 1; i < line.length && far < NEAR; i++) {
    far += line[i].distanceTo(line[i - 1]);
    yield;
    if (g.solids.sight(eye, line[i])) continue;
    const roof = g.solids.ray(line[i], UP, 2)?.distance ?? 2;
    for (const h of LIFTS) {
      if (h > roof - 0.15) break;
      yield;
      if (!g.solids.sight(eye, at.copy(line[i]).setY(line[i].y + h))) continue;
      lift[i] = h;
      break;
    }
  }
  // Up and down again over a few metres, not from one point to the next.
  for (let n = 0; n < 2; n++) for (let i = 1, was = 0; i < line.length - 1; i++) [was, lift[i]] = [lift[i], Math.max(lift[i], (was + lift[i + 1]) / 2)];
  for (let i = 1; i < line.length; i++) line[i].y += lift[i];
  if ('thing' in end) wind(line, end.thing);
  else {
    if (end.then && 'thing' in end.then && line[line.length - 1].distanceTo(end.then.thing.pos) < end.then.thing.radius + 2.5) wind(line, end.then.thing);
    if (mouth > 0) round(site, end.door, line, mouth, !!end.stop);
  }
  return line;
}
/** Once round in front of a doorway, at the height of a face, and then in. `stop`: not in, but round again, smaller, and there it ends. */
function round(site: Site, id: string, line: V3[], mouth: number, stop: boolean) {
  const q = site.doors[id];
  if (!q || q.face === 'up' || q.face === 'down') return;
  const r = Math.min(0.72, q.wide / 2 - 0.1, q.high / 2 - 0.25),
    y = Math.min(q.high - r - 0.15, 1.5);
  if (r < 0.3) return;
  const into = new T.Vector3(Math.sin(q.yaw), 0, Math.cos(q.yaw)),
    side = new T.Vector3(into.z, 0, -into.x),
    mid = site.p(q.at[0], q.at[1] + y, q.at[2]);
  // It rises to it over the last few metres.
  let far = 0;
  for (let i = mouth - 1; i > 0 && far < 2.6; i--) {
    far = line[i].distanceTo(mid);
    line[i].y += Math.max(0, mid.y - r * 0.6 - line[i].y) * Math.max(0, 1 - far / 2.6);
  }
  while (mouth > 1 && Math.hypot(line[mouth - 1].x - mid.x, line[mouth - 1].z - mid.z) < 0.9) line.splice(--mouth, 1);
  const loop: V3[] = [];
  for (let k = 0; k <= 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    loop.push(mid.clone().addScaledVector(side, Math.sin(a) * r).addScaledVector(UP, -Math.cos(a) * r).addScaledVector(into, 0.62 - (k / 16) * 0.3));
  }
  if (stop) {
    for (let k = 1; k <= 20; k++) {
      const a = (k / 16) * Math.PI * 2,
        s = r * (1 - 0.62 * (k / 20));
      loop.push(mid.clone().addScaledVector(side, Math.sin(a) * s).addScaledVector(UP, -Math.cos(a) * s).addScaledVector(into, 0.32));
    }
    line.splice(mouth, line.length, ...loop);
    return;
  }
  line.splice(mouth, 0, ...loop);
  for (let i = mouth + loop.length; i < Math.min(line.length, mouth + loop.length + 2); i++) line[i].y = Math.max(line[i].y, mid.y - r * 0.8);
}
/** Round what it was looking for, twice and loosely, from the knee up. Where there is nothing to go round, a small knot in the empty place, at its `height`. */
function wind(line: V3[], e: Body3) {
  if (!e.radius) {
    const mid = new T.Vector3(e.pos.x, e.pos.y + e.height, e.pos.z);
    while (line.length > 2 && Math.hypot(line[line.length - 1].x - mid.x, line[line.length - 1].z - mid.z) < 0.9) line.pop();
    const last = line[line.length - 1],
      a0 = Math.atan2(last.x - mid.x, last.z - mid.z);
    // Three times round, every time in another plane. It draws together to half of this when it is evened out (strand.ts).
    for (let i = 0; i <= 36; i++) {
      const t = i / 36,
        a = a0 + t * Math.PI * 6.2,
        lean = Math.sin(t * Math.PI * 2) * 0.9;
      line.push(new T.Vector3(mid.x + Math.sin(a) * 0.3, mid.y + Math.sin(a + t * 5) * 0.3 * lean, mid.z + Math.cos(a) * 0.3));
    }
    return;
  }
  const from = line[line.length - 1],
    r = Math.max(0.42, e.radius + 0.24),
    high = Math.max(0.3, e.height),
    a0 = Math.atan2(from.x - e.pos.x, from.z - e.pos.z);
  while (line.length > 2 && Math.hypot(line[line.length - 1].x - e.pos.x, line[line.length - 1].z - e.pos.z) < r + 0.3) line.pop();
  for (let i = 0; i <= 40; i++) {
    const t = i / 40,
      a = a0 + t * Math.PI * 4.4;
    line.push(new T.Vector3(e.pos.x + Math.sin(a) * r * (1.15 - 0.3 * t), e.pos.y + high * (0.22 + 0.72 * t), e.pos.z + Math.cos(a) * r * (1.15 - 0.3 * t)));
  }
}
/**
 * Once round the feet and off the way it goes, for whoever holds up the Lens with their back to it. In the hero's own space, from `foot`; `yaw`: which way; `high`:
 * so much higher than the floor, where the glass doesn't reach down to the feet. Without its `tail` it goes nowhere: here is where it was going.
 */
export function coil(g: Loom, foot: V3, yaw: number, high: number, tail = true): V3[] {
  const out: V3[] = [],
    at = new T.Vector3(),
    turn = Math.PI * 2.1;
  let y = 0;
  const lay = (x: number, z: number, up: number) => {
    const hit = g.solids.ray(at.set(foot.x + x, foot.y + 0.7, foot.z + z), DOWN, 1.4);
    y = hit ? hit.point.y - foot.y : y;
    out.push(new T.Vector3(x, y + up, z));
  };
  for (let k = 0; k <= 14; k++) {
    // It leaves the ring sideways, as a thread does, already on its way.
    const a = yaw - Math.PI / 2 - turn * (1 - k / 14),
      r = tail ? 0.62 + 0.16 * (k / 14) : 0.62 + 0.03 * (k / 14);
    lay(Math.sin(a) * r, Math.cos(a) * r, high);
  }
  const last = out[out.length - 1].clone();
  if (tail)
    for (let k = 1; k <= 2; k++) lay(last.x * (1 - k / 5) + Math.sin(yaw) * k * 0.55, last.z * (1 - k / 5) + Math.cos(yaw) * k * 0.55, high + k * 0.08);
  return out;
}
