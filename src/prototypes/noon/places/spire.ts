/**
 * The Long Shadow. A crater, an island in the middle of it, and on the western
 * rim a slab whose shadow only reaches half way. But the shadow is as long as
 * the hour is late, and walking out along it makes it later.
 *
 * Once the hours move, the shadow leaves without you. After sunset there is
 * nothing but shadow, and you can walk over from any side.
 */
import { Matrix4, Mesh, TorusGeometry } from 'three';
import { boxHull } from '../kit';
import { mat, plaster } from '../materials';
import { clamp, hourAngle } from '../time';
import type { PlaceSpec } from '../types';
import { nightfall } from './nightfall';
import { crisp, settle, V } from './shapes';

const X = 1830, Z = -150, R = 45;
/** The slab: centre, height, depth (its broad side faces the sun). */
const SX = 1783.6, SZ = -146.2, H = 6.5, W = 3.2, T = 1;
const HIGH = 96, HOOP = 10.5;
const BONE = '#f8e6c4', PLUM = '#3a1c56', ROSE = '#c98bb0', BLUE = '#2b3f98', TEAL = '#2f9c9c', DEEP = '#1c1038';

export const spire: PlaceSpec = {
  id: 'spire',
  name: 'The Long Shadow',
  line: 'It reaches half way.',
  x: X, z: Z, r: 64, flat: 58, level: 1,
  pits: [{ shape: 'circle', x: X, z: Z, r: R }],
  build(b) {
    const y = b.y, k = b.kit(), done = b.found('spire');
    // The crater, in rings, going down into violet.
    const bands: [number, number, string][] = [[R, 0, BONE], [R, -1.8, TEAL], [R, -9, BONE], [R - 1.8, -9, BLUE], [R - 1.8, -15, TEAL], [R - 5, -15, PLUM], [R - 5, -22, BLUE], [R - 9, -22, PLUM], [R - 9, -32, DEEP]];
    bands.forEach(([r, d, c], i) => {
      const n = bands[i + 1];
      if (n && n[1] < d) k.lathe(c, X, y, Z, [[r, d], [r, n[1]]], 120);
      if (n && n[0] < r) k.lathe(bands[i][2], X, y, Z, [[r, d], [n[0], d]], 120);
    });
    k.cyl(DEEP, X, y - 33, Z, R - 9, 1, R - 9, 80);
    if (b.day !== 2) {
      // The island: a stem standing up out of the dark.
      k.lathe(BONE, X, y - 32, Z, crisp([[7, 0], [2.1, 14], [1.7, 25], [4.4, 31.4], [4.4, 32], [0, 32]]), 56);
      k.lathe(ROSE, X, y - 0.02, Z, crisp([[3.1, 0], [3.1, 0.06], [2.3, 0.06], [2.3, 0]]), 56);
      b.solid({ kind: 'cyl', x: X, z: Z, r: 4.4, y0: y - 2, y1: y });
      // A dark disc behind the ball, or it would be lost against the evening.
      k.cyl(DEEP, X + 2.4, y + 2.7, Z, 2.7, 0.5, 2.7, 72, [0, 0, Math.PI / 2]);
      k.cyl(BONE, X + 2.5, y + 2.7, Z, 3.15, 0.4, 3.15, 72, [0, 0, Math.PI / 2]);
      if (b.day === 1) b.solid({ kind: 'box', x: X + 2.2, z: Z, hw: 0.3, hd: 2.6, y0: y, y1: y + 5 });
      b.caster(boxHull(X + 2.5, y, Z, 0.5, 5.8, 5.6));
      // A great hoop standing round it, to be seen from the other side of the dunes.
      const c = y + HOOP - 0.3;
      k.matrix(new TorusGeometry(HOOP, 0.42, 14, 96), BLUE, new Matrix4().makeRotationY(Math.PI / 2).setPosition(X + 2.5, c, Z));
      for (let i = 0; i < 24; i++) {
        const hull = [0, 1].flatMap((j) => {
          const a = ((i + j) / 24) * Math.PI * 2;
          return [-0.42, 0.42].flatMap((d) => [-0.35, 0.35].map((e) => V(X + 2.5 + e, c + Math.sin(a) * (HOOP + d), Z + Math.cos(a) * (HOOP + d))));
        });
        b.caster(hull);
      }
    }

    if (b.day === 0) {
      // Not planted yet. It floats on its side, all of it, so you can see how much there is.
      const n = 24, d = HIGH / n;
      for (let i = 0; i < n; i++) k.box(i % 3 === 1 ? (i % 2 ? PLUM : ROSE) : BONE, SX - 5 - (i + 0.5) * d, 11.5, SZ, d + 0.01, T, W);
      b.solid({ kind: 'box', x: SX - 5 - HIGH / 2, z: SZ, hw: HIGH / 2, hd: W / 2, y0: 11, y1: 11.5 + T });
      // The slot it will go down into, marked with four posts.
      for (const [dx, dz] of [[-2, -3.4], [2, -3.4], [-2, 3.4], [2, 3.4]]) {
        k.cyl(BLUE, SX + dx, y - 1, SZ + dz, 0.22, 17 - y, 0.22, 16);
        k.ball(BONE, SX + dx, 16.3, SZ + dz, 0.45);
      }
      b.add(k);
      return;
    }
    b.add(k);

    // The slab goes on below the ground, for when it needs to be taller.
    const q = b.kit();
    q.box(BONE, SX, y - HIGH, SZ, T, HIGH, W);
    for (let i = 1; i < 11; i++) q.box(i % 2 ? PLUM : ROSE, SX, y - i * 8.2, SZ, T + 0.08, 1.1, W + 0.08);
    const slab = b.add(q), base = slab.position.y;
    const solid = b.solid({ kind: 'box', x: SX, z: SZ, hw: T / 2, hd: W / 2, y0: y - 1, y1: y + H });
    const hull = b.caster(boxHull(SX, y, SZ, T, H, W));
    const height = (h: number) => {
      slab.position.y = base + h;
      solid.y1 = y + h;
      for (const p of hull) if (p.y > y) p.y = y + h;
    };
    if (b.day === 2) {
      // Tomorrow it has come out of the ground altogether, and hangs there, point down.
      const m = b.kit(), n = 9;
      for (let i = 0; i < n; i++) m.lathe(i % 2 ? ROSE : BONE, X, y - 6 + i * 2.6 + i * i * 0.5, Z, crisp([[1 + i * 0.55, 0], [1.8 + i * 0.6, 1.5], [0, 1.5]]), 48);
      const stack = b.add(m), sy = stack.position.y;
      const hoop = b.add(new Mesh(b.kit().matrix(new TorusGeometry(HOOP, 0.42, 14, 96), BLUE, new Matrix4()).build(), plaster));
      hoop.position.set(X, y + 22, Z);
      height(done ? HIGH : 30);
      return {
        update(f) {
          const h = done ? HIGH : 30, up = 8 + Math.sin(f.time * 0.3) * 1.5;
          slab.position.y = base + h + up;
          hull.forEach((p, i) => (p.y = y + up + (i % 2 ? h : 0)));
          stack.position.y = sy + 6 + Math.sin(f.time * 0.4) * 1.2;
          stack.rotation.y = -f.time * 0.12;
          hoop.rotation.set(1.2 + 0.35 * Math.sin(f.time * 0.23), f.time * 0.2, 0);
        },
      };
    }
    // A handrail with no bridge: posts all the way over, dark where the shadow carries, lit where there is nothing.
    const tip = { value: 0 }, rail = b.kit();
    for (let x = SX + 9; x < X - 4.6; x += 1.9) {
      const z = SZ - (x - SX) * 0.5 / Math.tan(hourAngle(x / 100));
      for (const s of [-1, 1]) rail.cyl(BONE, x, y - 26, z + s * 1.75, 0.05, 27, 0.05, 6).ball(BONE, x, y + 1.1, z + s * 1.75, 0.19, 1, 0, 12);
    }
    b.add(rail, mat({
      head: 'uniform float uTip;', uniforms: { uTip: tip },
      fragment: `float lit=smoothstep(-.25,.25,vP.x-uTip);float up=smoothstep(${(y - 5).toFixed(1)},${(y + 0.6).toFixed(1)},vP.y);alb=mix(vec3(.05,.02,.10),alb,lit);emi+=vec3(1.,.78,.5)*lit*up*.75;`,
    }));
    let count = -1;
    const night = nightfall(b, { shape: 'circle', x: X, z: Z, r: R }, 31);

    let t = done ? -1 : -2;
    height(done ? HIGH : H);
    if (!done)
      b.orb({
        id: 'spire', x: X, y: y + 1.35, z: Z, byHand: true,
        onTouch() {
          t = 0;
          b.sound('stone', SX, y + 6, SZ, 1.4, 0.75);
          b.sound('bell', SX, y + 40, SZ, 1, 0.6);
        },
      });
    return {
      update(f) {
        night(f.hour);
        const h = hull.reduce((m, p) => Math.max(m, p.y), 0) - y;
        tip.value = SX + h * 1.1547 * Math.tan(Math.min(1.55, hourAngle(Math.max(12, f.hour))));
        const n = Math.floor(clamp((tip.value - SX - 9) / 1.9, 0, 19));
        // One more of them goes dark.
        if (count >= 0 && n > count && f.near < 80) b.sound('tick', tip.value, y + 1, SZ - 3, 0.9, 0.7);
        count = n;
        if (t < 0) return;
        t += f.dt;
        height(H + (HIGH - H) * settle((t - 0.9) / 5.5));
        if (t > 7) t = -1;
      },
    };
  },
};
