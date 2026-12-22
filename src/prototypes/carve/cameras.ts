import * as THREE from 'three';
import { clamp, ground, lerp, smooth } from './mountain';
import { speedOf, type State } from './sim';

/** Where the lens sits. Chase is for steering; the others are cut to when nothing is in the way. */
export type Shot = 'chase' | 'front' | 'side' | 'top' | 'board' | 'orbit' | 'portrait';

interface Rig { back: number; side: number; up: number; lookUp: number; ahead: number; fov: number; stiff: number }
const RIGS: Record<Exclude<Shot, 'orbit' | 'portrait'>, Rig> = {
  chase: { back: 3.35, side: 0.3, up: 1.32, lookUp: 0.95, ahead: 1.1, fov: 43, stiff: 7 },
  front: { back: -3.7, side: 2.5, up: 0.9, lookUp: 1.0, ahead: 0, fov: 38, stiff: 5 },
  side: { back: -1.2, side: 4.9, up: 0.9, lookUp: 0.95, ahead: 0.4, fov: 38, stiff: 5 },
  top: { back: -2.45, side: 1.7, up: 3.0, lookUp: 0.55, ahead: 0, fov: 40, stiff: 6 },
  board: { back: -1.12, side: 0.92, up: 0.52, lookUp: 0.06, ahead: 0.24, fov: 42, stiff: 14 },
};

/** How high the land stands above a point, looking along (dx, dz), in radians. */
const skyline = (x: number, y: number, z: number, dx: number, dz: number) => {
  let top = -0.4;
  for (const t of [12, 20, 32, 50, 75, 110, 170, 260, 380]) top = Math.max(top, Math.atan2(ground(x + dx * t, -(z + dz * t)) - y, t));
  return top;
};

export function createDirector(camera: THREE.PerspectiveCamera, calm: boolean) {
  let shot: Shot = 'chase';
  let held = 0;
  let sideSign = 1;
  let turn = 0;
  let cut = true;
  const eye = new THREE.Vector3();
  const at = new THREE.Vector3();
  const vel = new THREE.Vector3();
  const want = new THREE.Vector3();
  const look = new THREE.Vector3();
  let roll = 0;
  let kick = 0;
  let bearing = 0;

  /** Pick a lens height that sets the rider against the trees with a strip of sky above them. */
  const frameSky = (body: THREE.Vector3, fov: number) => {
    const dx = body.x - want.x;
    const dz = body.z - want.z;
    const d = Math.hypot(dx, dz);
    const half = (fov * Math.PI) / 360;
    const floor = ground(want.x, -want.z);
    const pitch = skyline(want.x, floor + 0.8, want.z, dx / d, dz / d) - 0.40 * half;
    want.y = clamp(body.y - d * Math.tan(pitch), floor + 0.42, floor + 1.35);
    const level = Math.atan2(body.y - want.y, d);
    look.set(body.x, want.y + d * Math.tan(level + clamp((pitch - level) * 0.8, -0.24 * half, 0.34 * half)), body.z);
  };

  const api = {
    get shot() {
      return shot;
    },
    get held() {
      return held;
    },
    set(next: Shot, side = Math.random() < 0.5 ? -1 : 1) {
      if (next === shot) return;
      shot = next;
      sideSign = side;
      held = 0;
      cut = true;
    },
    /** Thump the lens on a landing. */
    bump(v: number) {
      kick = Math.max(kick, clamp(v));
    },
    snap() {
      cut = true;
    },
    update(a: State, body: THREE.Vector3, dt: number, aspect: number) {
      held += dt;
      const speed = speedOf(a);
      // Follow the direction of travel rather than the nose, so carves swing across the frame.
      const travel = speed > 1 ? Math.atan2(a.vx, a.vs) : a.heading;
      const target = lerp(travel, a.heading, 0.15) * 0.82;
      bearing = cut ? target : bearing + (target - bearing) * Math.min(1, dt * 3.2);
      const dx = Math.sin(bearing);
      const dz = -Math.cos(bearing);
      // On a tall screen step back so a swinging rider stays in frame.
      const tall = clamp((1.05 - aspect) / 0.6);
      let fov: number;
      let stiff: number;
      if (shot === 'orbit' || shot === 'portrait') {
        turn += dt * (shot === 'orbit' ? 0.22 : 0.1) * sideSign;
        if (cut) turn = shot === 'portrait' ? 2.65 * sideSign : 2.2 * sideSign;
        const r = shot === 'portrait' ? 4.0 : lerp(5.2, 6.2, tall);
        const b = bearing + turn;
        want.set(body.x - Math.sin(b) * r, 0, body.z + Math.cos(b) * r);
        want.y = Math.max(ground(want.x, -want.z) + 0.7, body.y - (a.air ? 1.1 : 0.15) + 0.35 * Math.sin(turn));
        look.copy(body).setY(body.y - 0.05);
        fov = 40;
        if (!a.air) frameSky(body, fov);
        stiff = 6;
      } else {
        const r = RIGS[shot];
        const fast = calm ? 0 : smooth(8, 22, speed);
        const back = r.back * (1 + 0.16 * tall * (shot === 'chase' ? 1.6 : 1.2)) + (shot === 'chase' ? fast * 0.55 : 0);
        const side = r.side * (shot === 'chase' ? 1 : sideSign);
        want.set(body.x - dx * back - dz * side, 0, body.z - dz * back + dx * side);
        const base = a.y;
        const floor = ground(want.x, -want.z);
        want.y = Math.max(floor + Math.min(0.42, r.up), base + r.up + (shot === 'chase' ? tall * 0.35 + (a.y - ground(a.x, a.s)) * 0.12 : 0));
        // Down the hill from the rider, stand on the snow and look back up at them.
        if (shot === 'front' || shot === 'side') want.y = a.air ? Math.max(floor + 0.7, base - 0.35) : lerp(floor, base, 0.18) + r.up;
        if (shot === 'board') want.y = Math.max(floor + 0.2, base + r.up - 0.2);
        look.set(a.x + dx * r.ahead, 0, -a.s + dz * r.ahead);
        look.y = (a.air ? base : lerp(base, ground(look.x, -look.z), 0.75)) + r.lookUp;
        if (shot === 'front' || shot === 'side') look.lerp(body, 0.6);
        fov = r.fov + (shot === 'chase' ? fast * 5 : 0);
        if ((shot === 'front' || shot === 'side') && !a.air) frameSky(body, fov);
        stiff = r.stiff;
      }
      fov = fov + tall * (shot === 'top' ? 12 : 8);
      if (cut) {
        eye.copy(want);
        at.copy(look);
        vel.set(0, 0, 0);
        roll = 0;
        cut = false;
      } else {
        // Ride along with the board, then ease the remaining error away.
        const k = 1 - Math.exp(-dt * stiff);
        eye.x += a.vx * dt;
        eye.z -= a.vs * dt;
        at.x += a.vx * dt;
        at.z -= a.vs * dt;
        eye.x += (want.x - eye.x) * k;
        eye.z += (want.z - eye.z) * k;
        eye.y += (want.y - eye.y) * (1 - Math.exp(-dt * stiff * 1.6));
        at.x += (look.x - at.x) * (1 - Math.exp(-dt * stiff * 1.7));
        at.z += (look.z - at.z) * (1 - Math.exp(-dt * stiff * 1.7));
        at.y += (look.y - at.y) * (1 - Math.exp(-dt * stiff * 2.0));
      }
      const floor = ground(eye.x, -eye.z) + (shot === 'board' ? 0.12 : 0.3);
      if (eye.y < floor) eye.y = floor;
      kick *= Math.exp(-dt * 7);
      camera.position.copy(eye);
      if (!calm) camera.position.y -= kick * 0.22;
      camera.lookAt(at);
      const lean = shot === 'chase' && !calm ? -a.edge * 0.085 : 0;
      roll += (lean - roll) * Math.min(1, dt * 5);
      camera.rotateZ(roll);
      if (Math.abs(camera.fov - fov) > 0.02) {
        camera.fov += (fov - camera.fov) * (held < 0.05 ? 1 : Math.min(1, dt * 4));
        camera.updateProjectionMatrix();
      }
    },
  };
  return api;
}
export type Director = ReturnType<typeof createDirector>;
