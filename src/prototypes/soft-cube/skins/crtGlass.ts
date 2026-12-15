// The glass a burst picture tube throws out: flat shards that tumble, bounce, skid and come to
// rest lying (nearly) flat on the floor. Pure: three's math classes and an injected random.
import { Quaternion, Vector3 } from 'three';

const GRAVITY = 8.5;

export interface Shard {
  p: Vector3; v: Vector3; q: Quaternion; w: Vector3;
  /** How it will lie once it has stopped. */
  flat: Quaternion;
  /** Width and length of the piece, room units. */
  sx: number; sy: number;
  age: number; life: number; seed: number; rest: boolean;
}

export function crtGlass(count: number, random: () => number = Math.random) {
  const shards: Shard[] = Array.from({ length: count }, () => ({
    p: new Vector3(), v: new Vector3(), q: new Quaternion(), w: new Vector3(), flat: new Quaternion(),
    sx: 0, sy: 0, age: 1, life: 0, seed: 0, rest: true,
  }));
  /** landed: shards that struck the floor this step; hardest: the fastest of them; x: where. */
  const state = { next: 0, cap: count, landed: 0, hardest: 0, x: 0 };
  const qa = new Quaternion(), axis = new Vector3(), dir = new Vector3();
  const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);

  /** Throw one piece from `at` along `vel` (plus `spread` in a random direction). */
  function emit(at: Vector3, vel: Vector3, spread: number, size: number, life: number) {
    const s = shards[state.next++ % Math.max(1, state.cap)];
    s.p.copy(at);
    s.v.copy(vel).addScaledVector(dir.set(random() - 0.5, random() - 0.5, random() - 0.5), 2 * spread);
    s.q.set(random() - 0.5, random() - 0.5, random() - 0.5, random() - 0.5).normalize();
    s.w.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(30);
    // Lying down it faces up, turned any way round, propped a little on whatever is under it.
    s.flat.setFromAxisAngle(X, -Math.PI / 2 + (random() - 0.5) * 0.3);
    s.flat.premultiply(qa.setFromAxisAngle(Y, random() * Math.PI * 2));
    s.flat.premultiply(qa.setFromAxisAngle(X, (random() - 0.5) * 0.24));
    s.sx = size * (0.45 + random() * 0.75); s.sy = size * (0.7 + random() * 0.9);
    s.age = 0; s.life = life; s.seed = random(); s.rest = false;
    return s;
  }

  function step(dt: number, half: Vector3) {
    state.landed = 0; state.hardest = 0;
    const floor = -half.y + 0.005;
    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      if (s.age >= s.life) continue;
      s.age += dt;
      if (s.rest) { s.p.y = floor; continue; }
      s.v.y -= GRAVITY * dt;
      s.v.multiplyScalar(1 - 0.5 * dt);
      s.p.addScaledVector(s.v, dt);
      // Side walls, the back, and (silently) the open front.
      const lx = half.x - 0.01, lz = half.z - 0.01;
      if (Math.abs(s.p.x) > lx) { s.p.x = Math.sign(s.p.x) * lx; s.v.x *= -0.35; s.v.y *= 0.8; s.v.z *= 0.8; }
      if (Math.abs(s.p.z) > lz) { s.p.z = Math.sign(s.p.z) * lz; s.v.z *= -0.3; s.v.x *= 0.8; s.v.y *= 0.8; }
      if (s.p.y > half.y - 0.01) { s.p.y = half.y - 0.01; s.v.y *= -0.2; }
      if (s.p.y <= floor) {
        s.p.y = floor;
        if (s.v.y < -0.9) {
          // It lands on an edge and flips.
          if (state.hardest < -s.v.y) { state.hardest = -s.v.y; state.x = s.p.x; }
          state.landed++;
          s.v.y *= -(0.22 + 0.2 * random());
          s.v.x = s.v.x * 0.7 + (random() - 0.5) * 0.5; s.v.z = s.v.z * 0.7 + (random() - 0.5) * 0.5;
          s.w.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(8 * Math.abs(s.v.y) + 6);
        } else {
          // Down: it skids, turning flat, and stops.
          s.v.y = 0;
          const drag = Math.exp(-dt * 5.5);
          s.v.x *= drag; s.v.z *= drag;
          s.w.set(0, 0, 0);
          s.q.slerp(s.flat, 1 - Math.exp(-dt * 16));
          if (s.v.x * s.v.x + s.v.z * s.v.z < 0.004) { s.rest = true; s.v.set(0, 0, 0); s.q.copy(s.flat); }
        }
      }
      const w = s.w.length();
      if (w > 1e-4) {
        s.q.premultiply(qa.setFromAxisAngle(axis.copy(s.w).multiplyScalar(1 / w), w * dt)).normalize();
        s.w.multiplyScalar(1 - 0.8 * dt);
      }
    }
  }

  function clear() {
    for (const s of shards) { s.age = 1; s.life = 0; s.rest = true; }
  }

  return { shards, state, emit, step, clear };
}

export type CrtGlass = ReturnType<typeof crtGlass>;
