import * as THREE from 'three';
import { clamp, lerp } from '../../core/rng';
import { ARRIVE, DOOR, T, type Visit } from './visit';

/** A place to stand, what to look at, the lens, and how far the picture is pushed across and down the glass (in widths and heights of it). */
type Shot = readonly [x: number, y: number, z: number, X: number, Y: number, Z: number, fov: number, across: number, down: number];
const WIDE = { first: [-1.6, 2.6, 12.5, -2.0, 2.2, -9, 44, 0, 0], rest: [1.7, 1.75, 7.2, -0.95, 2.35, -9, 44, 0, 0], near: [0.35, 1.25, 2.3, 0, 1.75, -9, 42, 0, 0] } as const satisfies Record<string, Shot>;
const TALL = { first: [0.4, 4.9, 15, -0.6, 1.6, -9, 56, 0, 0], rest: [0.5, 4.3, 11.6, -0.1, 2.1, -9, 56, 0, 0], near: [1.2, 2.1, 4.2, 0, 2.0, -9, 56, 0, 0] } as const satisfies Record<string, Shot>;
const A = new THREE.Vector3(), B = new THREE.Vector3();
const between = (a: Shot, b: Shot, k: number): Shot => a.map((v, i) => lerp(v, b[i]!, k)) as unknown as Shot;
/** Slow at both ends, twice over. */
const ease = (a: number, b: number, t: number): number => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * u * (u * (u * 6 - 15) + 10); };

/** Where the camera is at the shrine: behind you as you come, before the door, closer and closer while it gives, and then back to make room for what comes out. `still`: nothing drifts. */
export function shot(V: Visit, cam: THREE.PerspectiveCamera, time: number, shake: number, still: boolean): void {
  const tall = cam.aspect < 1, L: Record<'first' | 'rest' | 'near', Shot> = tall ? TALL : WIDE, t = V.t, open = V.part === 'open';
  let s: Shot = V.part === 'in' ? between(L.first, L.rest, ease(0.1, ARRIVE, t)) : L.rest;
  if (open) {
    s = between(L.rest, L.near, 0.35 * ease(0.1, T.hush, t) + 0.65 * ease(T.hush, T.hold, t)); s = between(s, L.rest, 0.45 * ease(T.up, T.up + 0.7, t));
    // Three quarters on, low, with the open door behind it.
    const P = V.stop, a = -0.34 + ease(T.stop, T.stop + 9, t) * (still ? 0 : 0.1), far = tall ? 10.2 : 7.6 / Math.min(1, cam.aspect / 1.35);
    const won: Shot = [P.x - Math.sin(a) * far, tall ? 1.7 : 1.25, P.z + Math.cos(a) * far, P.x, 0.72, P.z, tall ? 40 : 37, tall ? 0 : 0.13, tall ? -0.12 : 0.02]; s = between(s, won, ease(T.go + 0.05, T.stop + 0.2, t));
  }
  // A wide window shows more at the sides, never less above.
  const sway = still ? 0 : 1; A.set(s[0] + Math.sin(time * 0.31) * 0.05 * sway, s[1] + Math.sin(time * 0.43) * 0.025 * sway, s[2]); B.set(s[3], s[4], s[5]); if (shake > 0) { A.x += Math.sin(time * 83) * 0.018 * shake; A.y += Math.sin(time * 97) * 0.022 * shake; }
  cam.position.copy(A); cam.up.set(0, 1, 0); cam.lookAt(B); cam.fov = s[6];
  // However narrow the window, the whole door is in it.
  if (!open || t < T.go) { const want = (DOOR.w * 0.5 + 0.5) / Math.max(1, A.z - DOOR.z), have = Math.tan(THREE.MathUtils.degToRad(s[6] / 2)) * cam.aspect; if (have < want) cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(want / cam.aspect)); }
  if (s[7] || s[8]) cam.setViewOffset(1000 * cam.aspect, 1000, -s[7] * 1000 * cam.aspect, -s[8] * 1000, 1000 * cam.aspect, 1000); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
}
