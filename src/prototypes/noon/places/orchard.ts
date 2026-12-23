/**
 * The Orchard. Twenty-four clipped trees on a strict grid, and one ring of bare
 * ground where the twenty-fifth should be. A seed stands on the sea at the same
 * spot, the day before. Touch it then, and it has had all night to grow.
 */
import { OctahedronGeometry, InstancedMesh, Matrix4, Mesh, SphereGeometry, Vector3 } from 'three';
import { dress } from '../kit';
import { plaster } from '../materials';
import { clock, smooth } from '../time';
import type { PlaceSpec } from '../types';
import { crisp, ease, pipe, type P2 } from './shapes';

const X = 780, Z = 120, GAP = 15, LEVEL = 4;
const LEAF = '#17705a', LEAF2 = '#0f4f55', STEM = '#f6e9cf', RING = '#f6e9cf', STEP = '#f9efdb', SHADE = '#e3a08c';

// The tree that was missing.
const BR = 11.5, STEMH = 13, CY = STEMH + BR - 0.8, TOPH = CY + BR - 1.15, DECK = 5, WIDE = 3;
/** Radius of the crown at a height above the pad. */
const crown = (h: number) => Math.sqrt(Math.max(0, BR * BR - (h - CY) ** 2));

/** The stair: round the stem, out from under the crown, round it, and over the top. */
export function flight(): { x: number; z: number; h: number; a: number }[] {
  const RISE = 0.42, RUN = 1.3, n = Math.ceil(TOPH / RISE), out: { x: number; z: number; h: number; a: number }[] = [];
  const near = 3.7;
  const want = (h: number) => {
    // Keep clear of the crown, turning in and out no faster than a stride allows.
    let r = near;
    for (let q = 0; q <= TOPH; q += RISE) r = Math.max(r, crown(q > CY ? q : Math.min(CY, q + 2.2)) + 1.15 - (Math.abs(q - h) / RISE) * 0.98);
    return h > CY ? Math.max(r, DECK + 0.6) : r;
  };
  let a = -2.2, r = want(0);
  for (let i = 1; i <= n; i++) {
    const h = (i * TOPH) / n, r1 = want(h), dr = r1 - r;
    a += Math.sqrt(Math.max(0.12, RUN * RUN - dr * dr)) / ((r + r1) / 2);
    r = r1;
    out.push({ x: X + Math.cos(a) * r, z: Z + Math.sin(a) * r, h, a });
  }
  return out;
}

export const orchard: PlaceSpec = {
  id: 'orchard',
  name: 'The Orchard',
  line: 'One is missing.',
  x: X, z: Z, r: 58, flat: 50, level: LEVEL,
  build(b) {
    const y = b.y, day = b.day, k = b.kit(), grown = b.has('seed');
    const spots: P2[] = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i || j) spots.push([X + i * GAP, Z + j * GAP]);
    const cone = (i: number) => i % 2 === 1;
    // Yesterday they are young and only their heads clear the water; today they are nine metres tall.
    const s = day === 0 ? 1.06 : 1;
    spots.forEach(([x, z], i) => {
      if (day === 2) return;
      k.cyl(STEM, x, y, z, 0.26, 5.2 * s, 0.2, 9);
      k.lathe(RING, x, y, z, crisp([[1.5, 0], [1.5, 0.14], [1.2, 0.14], [1.2, 0]]), 28);
      if (cone(i)) k.cone(LEAF2, x, y + 3.2 * s, z, 2.35, 6 * s, 28);
      else k.ball(LEAF, x, y + 6.1 * s, z, 2.75, 1, 0, 26);
      b.solid({ kind: 'cyl', x, z, r: 0.4, y0: y, y1: y + 6 });
      if (day === 0) b.solid({ kind: 'cyl', x, z, r: cone(i) ? 0.8 : 1.7, y0: 10, y1: 12.9 });
    });

    // The gap: a ring twice as wide as the others, raked and waiting.
    if (day < 2) {
      pipe(k, RING, X, y, Z, 5.4, 4.7, 0.24, 80);
      if (!(day === 1 && grown)) k.cyl(SHADE, X, y - 0.2, Z, 4.7, 0.26, 4.7, 64);
    }

    if (day === 0) {
      b.add(k);
      if (grown) return;
      const fall = b.kit().ball({ color: '#d92a10', glow: 0.12 }, 0, 0, 0, 0.9).build();
      const twin = new Mesh(fall, plaster);
      twin.visible = false;
      twin.position.set(X, 12.95, Z);
      b.add(twin);
      const waves = b.kit().ring(STEP, 0, 0, 0, 1, 0.012, 0, Math.PI * 2, 80).build(), rings = [0, 1, 2].map(() => {
        const m = new Mesh(waves, plaster);
        m.visible = false;
        m.position.set(X, 12.05, Z);
        b.add(m);
        return m;
      });
      let t = -1;
      const orb = b.orb({
        id: 'seed', x: X, y: 12.95, z: Z, r: 0.9,
        onTouch() {
          t = 0;
          orb.visible = false;
          twin.visible = true;
          b.sound('splash', X, 12, Z);
        },
      });
      return {
        update(f) {
          if (t < 0) return;
          t += f.dt;
          // It bobs under once, comes up, and goes down for good.
          const dip = t < 1.1 ? -1.5 * Math.sin((t / 1.1) * Math.PI) : -((t - 1.1) ** 2) * 1.1;
          twin.position.y = Math.max(y + 0.6, 12.95 + dip);
          rings.forEach((m, i) => {
            const q = t - i * 0.55;
            m.visible = q > 0 && q < 4;
            m.scale.set(0.6 + q * 5, 1 - q * 0.2, 0.6 + q * 5);
          });
          if (t > 7) {
            t = -1;
            twin.visible = false;
          }
        },
      };
    }

    if (day === 1) {
      if (grown) {
        const t = b.kit(), steps = flight();
        t.lathe(STEM, X, y, Z, [[2.6, 0], [1.95, 0.7], [1.62, 2.4], [1.5, 7], [1.7, STEMH], [2.2, STEMH + 2]], 48);
        // The crown, sliced off flat at the top for you to stand on.
        const cut: P2[] = [];
        for (let i = 0; i <= 26; i++) {
          const h = CY - BR + ((TOPH - (CY - BR)) * i) / 26;
          cut.push([Math.max(0.001, crown(h)), h]);
        }
        t.lathe(LEAF, X, y, Z, cut, 60);
        t.cyl(LEAF2, X, y + TOPH - 0.1, Z, crown(TOPH), 0.1, crown(TOPH), 72);
        t.cyl(STEP, X, y + TOPH, Z, 2.1, 0.12, 2.1, 56);
        steps.forEach((q, i) => {
          t.box(STEP, q.x, y + q.h - 0.28, q.z, WIDE, 0.28, 1.4, -q.a);
          // Underfoot it is a smooth ramp, so climbing never stutters.
          const p = steps[i - 1] ?? { x: q.x + Math.sin(q.a) * 1.3, z: q.z - Math.cos(q.a) * 1.3, h: 0 };
          const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), g = (q.h - p.h) / l, more = 0.45;
          b.solid({ kind: 'box', x: (q.x + p.x) / 2, z: (q.z + p.z) / 2, hw: WIDE / 2 + 0.1, hd: l / 2 + more, rot: Math.atan2(dx, dz), y0: y + p.h - 0.2, y1: y + p.h - g * more, y2: y + q.h + g * more });
        });
        b.solid({ kind: 'cyl', x: X, z: Z, r: 1.7, y0: y, y1: y + STEMH + 2 });
        // The crown itself, in discs, so nobody walks into the leaves.
        for (let h = CY - BR + 1; h < TOPH - 1; h += 1.15) b.solid({ kind: 'cyl', x: X, z: Z, r: Math.max(0.5, crown(h < CY ? h : h + 0.95) - 0.2), y0: y + h - 0.2, y1: y + h + 0.95 });
        b.solid({ kind: 'cyl', x: X, z: Z, r: crown(TOPH) + 0.1, y0: y + TOPH - 1, y1: y + TOPH });
        b.add(t);
      }
      b.add(k);
      if (!grown) return;
      // Once the ball is touched, everything comes into flower, from the top down and outwards.
      const buds: { at: Vector3; r: number; wait: number }[] = [];
      const golden = 2.39996;
      for (let i = 0; i < 150; i++) {
        const c = 0.72 - (1.6 * i) / 150, q = Math.sqrt(1 - c * c), a = i * golden;
        buds.push({ at: new Vector3(X + Math.cos(a) * q * BR, y + CY + c * BR, Z + Math.sin(a) * q * BR), r: 0.34 + 0.3 * b.rand(), wait: 0.3 + (0.72 - c) * 0.9 });
      }
      spots.forEach(([x, z], i) => {
        for (let j = 0; j < 9; j++) {
          const c = 0.85 - j * 0.19, a = j * golden + i, q = cone(i) ? 2.3 * (0.94 - (c + 0.7) / 1.75) + 0.12 : Math.sqrt(1 - c * c) * 2.75;
          const h = cone(i) ? 3.25 + ((c + 0.7) / 1.75) * 5.9 : 6.1 + c * 2.75;
          buds.push({ at: new Vector3(x + Math.cos(a) * q, y + h, z + Math.sin(a) * q), r: 0.24 + 0.14 * b.rand(), wait: 1.4 + Math.hypot(x - X, z - Z) * 0.045 + b.rand() * 0.5 });
        }
      });
      const flowers = new InstancedMesh(dress(new OctahedronGeometry(1, 1), '#ffd9d6'), plaster, buds.length), M = new Matrix4();
      const show = (t: number) => {
        buds.forEach((d, i) => {
          const q = d.r * Math.max(0.001, ease((t - d.wait) / 0.7) * (1 + 0.35 * Math.sin(Math.min(1, Math.max(0, t - d.wait)) * Math.PI)));
          flowers.setMatrixAt(i, M.makeScale(q, q, q).setPosition(d.at));
        });
        flowers.instanceMatrix.needsUpdate = true;
      };
      let t = b.found('orchard') ? 99 : -1;
      show(t);
      flowers.computeBoundingBox();
      flowers.boundingBox!.expandByScalar(1);
      flowers.visible = t > 0;
      b.add(flowers);
      let was = t;
      /** Once there are nights here they shut for them, and open again every morning, from the top down. */
      const keep = (hour: number, dt: number) => {
        const now = clock.shift <= 0 ? 8 : hour < 12 ? smooth(5.2, 8, hour) * 5 : 5 * (1 - smooth(18.2, 20.4, hour));
        const next = Math.abs(now - was) > 0.004 ? (was > 8 ? 8 : was) + Math.max(-1.6 * dt, Math.min(1.6 * dt, now - was)) : was;
        if (next !== was) show((was = next));
      };
      if (t > 0) return { update: (f) => keep(f.hour, f.dt) };
      b.orb({
        id: 'orchard', x: X, y: y + TOPH + 1.25, z: Z,
        onTouch() {
          t = 0;
          flowers.visible = true;
          b.sound('bloom', X, y + TOPH, Z);
        },
      });
      return {
        update(f) {
          if (t < 0) return;
          if (t > 8) return keep(f.hour, f.dt);
          t += f.dt;
          show((was = t));
        },
      };
    }

    // Tomorrow the trees have let go. The clipped heads drift over their stems, still in line.
    b.add(k);
    const ball = new InstancedMesh(dress(new SphereGeometry(2.75, 26, 16), LEAF), plaster, spots.length);
    const stems = b.kit();
    spots.forEach(([x, z]) => {
      stems.cyl(STEM, x, y, z, 0.26, 5.2, 0.2, 9);
      b.solid({ kind: 'cyl', x, z, r: 0.4, y0: y, y1: y + 5 });
    });
    b.add(stems);
    b.add(ball);
    const M = new Matrix4(), at = new Vector3();
    if (grown) {
      const g = b.kit();
      g.ball(LEAF, 0, 0, 0, BR, 1, 0, 52);
      flight().slice(30).forEach((q) => g.box(STEP, q.x - X, q.h - CY - 0.28, q.z - Z, WIDE, 0.28, 1.4, -q.a));
      const globe = b.add(new Mesh(g.build(), plaster));
      const t = b.kit();
      t.lathe(STEM, X, y, Z, [[2.6, 0], [1.95, 0.7], [1.62, 2.4], [1.5, 7], [1.7, STEMH], [0.001, STEMH]], 48);
      b.add(t);
      b.solid({ kind: 'cyl', x: X, z: Z, r: 1.7, y0: y, y1: y + STEMH });
      return { update: (f) => { drift(f.time); globe.position.set(X, y + CY + 9 + Math.sin(f.time * 0.25) * 1.5, Z); globe.rotation.y = f.time * 0.06; } };
    }
    return { update: (f) => drift(f.time) };

    function drift(time: number) {
      spots.forEach(([x, z], i) => {
        const p = Math.hypot(x - X, z - Z);
        at.set(x, y + 9.5 + 3.2 * Math.sin(time * 0.4 - p * 0.09), z);
        ball.setMatrixAt(i, M.makeTranslation(at.x, at.y, at.z));
      });
      ball.instanceMatrix.needsUpdate = true;
    }
  },
};
