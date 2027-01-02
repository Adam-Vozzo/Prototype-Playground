import type * as THREE from 'three';
import type { Rgb } from '../../core/types';
import type { CarInfo } from '../../cars/load';
import type { Fit } from './sheet';

/** Where everything is on a body, read off the body itself, so a new car needs no measuring. */
export function measure(i: CarInfo, solid: THREE.BufferGeometry, glass: THREE.BufferGeometry, paint: Rgb): Fit {
  const P = solid.getAttribute('position').array, T = solid.getAttribute('aTint').array, N = solid.getAttribute('normal').array, h = i.size[1];
  let nose = 9, end = -9, roof0 = 9, roof1 = -9, top = 0, rear = 0, lampIn = 9, lampOut = 0, lampLow = 9, lampTop = 0, screen = 9, deck = -9, belt = 9;
  for (let v = 0, n = P.length / 3; v < n; v++) {
    const x = Math.abs(P[v * 3]!), y = P[v * 3 + 1]!, z = P[v * 3 + 2]!, part = T[v * 4 + 3]!;
    if (part === 0) { if (z < nose) nose = z; if (z > end) end = z; }
    else if (part === 4 && z > 0.5) { if (x < lampIn) lampIn = x; if (x > lampOut) lampOut = x; if (y < lampLow) lampLow = y; if (y > lampTop) lampTop = y; }
  }
  const G = glass.getAttribute('position').array, M = glass.getAttribute('normal').array;
  for (let v = 0, n = G.length / 3; v < n; v++) { const y = G[v * 3 + 1]!, z = G[v * 3 + 2]!; if (z < screen) screen = z; if (z > deck) deck = z; if (Math.abs(M[v * 4]!) > 75 && y < belt) belt = y; }
  // An open car has only a windscreen.
  if (screen > 8) screen = i.axles[0] + 0.5; if (deck < screen + 1) deck = Math.min(screen + 1.6, i.axles[1]); if (belt > 8 || belt < 0.5) belt = h * 0.7;
  // The roof is the highest paint over the front seats and what's level with it, this side of the back window: not a tall wing. The tail is as high as what faces backwards at the very end, whatever stands in front of it: a pickup's is its tailgate.
  const van = h > 1.6 && screen - nose < 0.7, seats = (screen + deck) / 2, last = van ? deck + 0.1 : deck - 0.2;
  for (const go of [0, 1]) for (let v = 0, n = P.length / 3; v < n; v++) {
    if (T[v * 4 + 3] !== 0) continue; const x = Math.abs(P[v * 3]!), y = P[v * 3 + 1]!, z = P[v * 3 + 2]!;
    if (!go) { if (x < 0.4 && z > screen && z < seats + 0.2 && y > top) top = y; if (x < 0.5 && z > end - 0.3 && N[v * 4 + 2]! > 70 && y > rear && y < belt + 0.1) rear = y; }
    else if (x < 0.4 && y > top - 0.14 && N[v * 4 + 1]! > 90 && z > screen && z < last) { if (z < roof0) roof0 = z; if (z > roof1) roof1 = z; }
  }
  if (rear) rear = Math.min(belt, Math.max(rear, lampTop + 0.04)); else rear = belt;
  // A truck's bed: its sides are no higher than its tailgate, and that's what there is to paint.
  if (end - deck > 1.2) belt = rear;
  if (roof1 - roof0 < 0.3) { roof0 = seats - 0.3; roof1 = roof0 + 0.6; } if (lampLow > 8) { lampLow = i.tail[1]! - 0.06; lampTop = i.tail[1]! + 0.06; }
  // The shoulders: the highest paint that still faces sideways.
  let hood0 = 0, hood1 = 0, boot = 0, roofW = 0;
  for (let v = 0, n = P.length / 3; v < n; v++) {
    if (T[v * 4 + 3] !== 0) continue; const x = Math.abs(P[v * 3]!), y = P[v * 3 + 1]!, z = P[v * 3 + 2]!, nx = Math.abs(N[v * 4]!), ny = N[v * 4 + 1]!; if (y > top - 0.12 && ny > 80 && z > roof0 && z < roof1 && x > roofW) roofW = x;
    if (x < i.size[0] * 0.33 || nx < Math.abs(ny) || y > belt + 0.08) continue; if (z < i.axles[0] - 0.1) hood0 = Math.max(hood0, y); else if (z < screen + 0.1) hood1 = Math.max(hood1, y); else if (z > i.axles[1] && z < end - 0.05) boot = Math.max(boot, y);
  }
  hood1 ||= belt; hood0 ||= hood1; boot ||= rear; roofW ||= i.size[0] * 0.33;
  const light = paint.map((v) => Math.pow(Math.max(0, v), 1 / 2.2));
  return { nose, end, zf: i.axles[0], zr: i.axles[1], screen, roof0, roof1, deck, w: i.size[0] / 2, h, belt, rear, sill: 0.2, r: i.tyre + 0.05, lampIn: lampIn > 8 ? 0.4 : lampIn, lampOut: lampOut || 0.7, lampLow, lampTop, hood0, hood1, boot, roofW, head: i.head, van,
    paint: `rgb(${light.map((v) => Math.round(Math.min(1, v) * 255)).join()})`, dark: light[0]! * 0.3 + light[1]! * 0.55 + light[2]! * 0.15 < 0.4 };
}
