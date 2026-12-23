/**
 * Two quiet things on yesterday's sea, for whoever sails into its night.
 *
 * The stars have not been put up yet. They lie on the water in rows, and go up
 * when you come near, each to its exact place. Today there is a patch of sky
 * that is far too tidy.
 *
 * And the moon's path on the water is a path.
 */
import { BoxGeometry, InstancedMesh, Matrix4, Mesh, OctahedronGeometry, Quaternion, TorusGeometry, Vector3 } from 'three';
import { dress } from '../kit';
import { mat } from '../materials';
import { SEA, smooth, sunDir } from '../time';
import type { PlaceSpec, Solid } from '../types';

const SX = 2255, SZ = 250, N = 15, GAP = 6.5, HIGH = 96;
export const stars: PlaceSpec = {
  id: 'stars', name: 'The Stars', line: 'Nobody has put them up yet.', x: SX, z: SZ, r: 60, days: [0, 1], quiet: true,
  build(b) {
    const up = b.has('stars');
    if (b.day === 1 && !up) return;
    const list: { i: number; j: number; x: number; z: number; jx: number; jz: number; r: number; t: number; wait: number }[] = [];
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        // Some have not been made yet.
        if (b.rand() < 0.12) continue;
        list.push({ i, j, x: SX + (i - (N - 1) / 2) * GAP, z: SZ + (j - (N - 1) / 2) * GAP, jx: (b.rand() - 0.5) * 4, jz: (b.rand() - 0.5) * 4, r: 0.19 + 0.26 * b.rand() ** 3, t: up ? 99 : -1, wait: 0 });
      }
    // Up there they are joined, along and across.
    const pairs = list.flatMap((a, n) => [[1, 0], [0, 1]].flatMap(([di, dj]) => {
      const m = list.findIndex((c) => c.i === a.i + di && c.j === a.j + dj);
      return m >= 0 ? [[n, m]] : [];
    }));
    const look = mat({ fragment: 'float h=hourAt(P.x);if(h12(floor(gl_FragCoord.xy))<smoothstep(5.,6.4,h)*(1.-smoothstep(18.2,19.7,h)))discard;alb=vec3(0.);emi=vC*.95;' });
    const balls = new InstancedMesh(dress(new OctahedronGeometry(1, 2), '#eef3ff'), look, list.length);
    const lines = new InstancedMesh(dress(new BoxGeometry(1, 1, 1), '#7f8fc8'), look, pairs.length);
    const M = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), X = new Vector3(1, 0, 0), d = new Vector3();
    const yAt = (a: (typeof list)[0], time: number) => {
      const t = a.t < 0 ? 0 : Math.max(0, a.t - a.wait), high = HIGH * (t > 12 ? 1 : smooth(0, 1, (t / 12) ** 0.8));
      return SEA + 0.12 + 0.05 * Math.sin(time * 0.9 + a.x) * (high > 1 ? 0 : 1) + high;
    };
    const pose = (time: number) => {
      list.forEach((a, i) => {
        const y = yAt(a, time), k = smooth(SEA + 8, SEA + HIGH, y), r = a.r * (1 + 2.2 * k);
        balls.setMatrixAt(i, M.makeScale(r, r, r).setPosition(a.x + a.jx * (1 - k), y, a.z + a.jz * (1 - k)));
      });
      pairs.forEach(([i, j], n) => {
        const a = list[i], c = list[j], done = Math.min(a.t - a.wait, c.t - c.wait), k = smooth(12, 14.5, done);
        d.set(c.x - a.x, yAt(c, time) - yAt(a, time), c.z - a.z);
        const l = d.length();
        M.compose(p.set(a.x, yAt(a, time), a.z).addScaledVector(d, k / 2), q.setFromUnitVectors(X, d.normalize()), s.set(Math.max(0.001, l * k), k > 0 ? 0.16 : 0.001, k > 0 ? 0.16 : 0.001));
        lines.setMatrixAt(n, M);
      });
      balls.instanceMatrix.needsUpdate = lines.instanceMatrix.needsUpdate = true;
    };
    pose(0);
    for (const m of [balls, lines]) {
      m.userData.noShadow = true;
      m.computeBoundingBox();
      m.boundingBox!.min.y = SEA - 1;
      m.boundingBox!.max.y = SEA + HIGH + 4;
      b.add(m);
    }
    if (up) return;
    let live = 0, last = 0, rung = 0;
    return {
      reach: 260,
      update(f) {
        let gone = 0, news = false;
        for (const a of list) {
          if (a.t >= 0) {
            a.t += f.dt;
            gone++;
          } else if (Math.hypot(a.x + a.jx - f.x, a.z + a.jz - f.z) < 10) {
            a.t = 0;
            news = true;
          }
        }
        if (news && f.time - rung > 0.16) {
          rung = f.time;
          b.sound('chime', f.x, SEA + 2, f.z, 0.35, 0.8 + 0.08 * (gone % 9));
        }
        // When enough of them have gone, the rest want to come too.
        if (gone > 14 && gone < list.length) {
          for (const a of list)
            if (a.t < 0) {
              a.t = 0;
              a.wait = 0.6 + Math.hypot(a.x - f.x, a.z - f.z) * 0.07;
            }
          b.set('stars');
          b.sound('chord', SX, SEA + 20, SZ, 1);
        }
        live = gone ? live + f.dt : 0;
        if (f.near < 260 && (live === 0 || live - last > 0 || news)) pose(f.time);
        last = live;
      },
    };
  },
};

const PX = 345, PZ = 150, STEPS = 58;
/** Which way the moon is, over the water, at x. */
const toMoon = (x: number, out: Vector3) => sunDir(x / 100, out).negate();
export const moonPath: PlaceSpec = {
  id: 'moonpath', name: 'The Way', line: 'It always did lead somewhere.', x: PX - 40, z: PZ + 15, r: 70, days: [0], quiet: true,
  build(b) {
    const k = b.kit(), m = new Vector3(), at = new Vector3(PX, SEA + 0.05, PZ);
    const bars: { x: number; y: number; z: number; w: number; yaw: number; hit: number }[] = [];
    for (let i = 0; i < STEPS; i++) {
      toMoon(at.x, m);
      const l = Math.hypot(m.x, m.z), climb = smooth(12, 24, i) * 0.42;
      at.x += (m.x / l) * 1.25;
      at.z += (m.z / l) * 1.25;
      at.y += climb;
      bars.push({ x: at.x, y: at.y, z: at.z, w: (5.4 - 3.2 * (i / STEPS)) * (0.72 + 0.28 * Math.sin(i * 2.4)), yaw: Math.atan2(m.x, m.z), hit: 0 });
    }
    const slabs = new InstancedMesh(dress(new BoxGeometry(1, 0.14, 0.62), '#ffffff'), mat({ fragment: 'alb*=.5;emi+=vC*vec3(.62,.66,.78)*(.55+.12*sin(P.x*1.7+uTime*.8));' }), STEPS);
    const M = new Matrix4(), q = new Quaternion(), Y = new Vector3(0, 1, 0), s = new Vector3(), p = new Vector3();
    slabs.userData.noShadow = true;
    const pose = (time: number) => {
      bars.forEach((a, i) => {
        const loose = i < 14 ? 0.05 * Math.sin(time * 1.1 + i * 0.8) : 0;
        slabs.setMatrixAt(i, M.compose(p.set(a.x, a.y - 0.07 + loose - a.hit * 0.12, a.z), q.setFromAxisAngle(Y, a.yaw), s.set(a.w * (1 + a.hit * 0.12), 1, 1)));
      });
      slabs.instanceMatrix.needsUpdate = true;
    };
    pose(0);
    slabs.computeBoundingBox();
    b.add(slabs);
    // Underfoot, a ramp for every few bars.
    const ramp = (i: number, j: number): Solid => {
      const a = bars[i], c = bars[j], dx = c.x - a.x, dz = c.z - a.z;
      return { kind: 'box', x: (a.x + c.x) / 2, z: (a.z + c.z) / 2, hw: Math.min(a.w, c.w) / 2 + 0.5, hd: Math.hypot(dx, dz) / 2 + 0.3, rot: Math.atan2(dx, dz), y0: Math.min(a.y, c.y) - 0.2, y1: a.y, y2: c.y };
    };
    for (let i = 10; i < STEPS - 1; i++) b.solid(ramp(i, i + 1));
    // The end of it: a round place to stand, and a hoop that fits the moon.
    const end = bars[STEPS - 1], dir = toMoon(end.x, new Vector3()), l = Math.hypot(dir.x, dir.z);
    const ex = end.x + (dir.x / l) * 2.4, ez = end.z + (dir.z / l) * 2.4;
    k.cyl('#e9ecf6', ex, end.y - 0.16, ez, 2.5, 0.16, 2.5, 56);
    b.solid({ kind: 'cyl', x: ex, z: ez, r: 2.5, y0: end.y - 0.4, y1: end.y });
    b.add(k);
    const FAR = 26, eye = new Vector3(ex, end.y + 1.72, ez), moon = toMoon(ex, new Vector3());
    const hoop = new Mesh(dress(new TorusGeometry(FAR * Math.tan(0.115 * 1.42) * 1.0, 0.16, 12, 96), '#ffffff'), mat({ fragment: 'alb*=.4;emi+=vC*vec3(.5,.55,.7)*.5;' }));
    hoop.position.copy(eye).addScaledVector(moon, FAR);
    hoop.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), moon);
    b.add(hoop);
    let there = false;
    return {
      update(f) {
        if (f.near > 220) return;
        for (const [i, a] of bars.entries()) {
          const on = Math.hypot(a.x - f.x, a.z - f.z) < 1 && Math.abs(f.y - a.y) < 0.9 ? 1 : 0;
          if (on && a.hit < 0.05) b.sound('tick', a.x, a.y, a.z, 0.4, 0.8 + i * 0.016);
          a.hit += (on - a.hit) * (1 - Math.exp(-f.dt * (on ? 14 : 2)));
        }
        pose(f.time);
        const now = Math.hypot(f.x - ex, f.z - ez) < 1.6 && f.y > end.y - 0.5;
        if (now && !there) b.sound('chime', ex, end.y + 6, ez, 1, 0.6);
        there = now;
      },
    };
  },
};
