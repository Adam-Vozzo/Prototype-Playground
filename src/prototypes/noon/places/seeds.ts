/**
 * Three more things that only yesterday can start. Each is a small object on
 * the sea with a red ball in it; touch it, and today has something it did not.
 * What becomes of each of them the day after that is in tomorrow.ts.
 */
import { AdditiveBlending, ConeGeometry, Group, Mesh } from 'three';
import { dress, Kit, type Look } from '../kit';
import { mat, plaster } from '../materials';
import { SEA, smooth } from '../time';
import type { Builder, PlaceSpec } from '../types';

/** A folded paper boat, one unit long-ish; built big or small. */
function boat(k: Kit, s: number, a: Look, c: Look) {
  // Hull sides, ends and the folded peak, as thin triangles.
  const tri = (look: Look, p: [number, number, number][]) => {
    for (let i = 1; i < p.length - 1; i++) for (const q of [[p[0], p[i], p[i + 1]], [p[0], p[i + 1], p[i]]]) k.triangle(look, q.map((v) => [v[0] * s, v[1] * s, v[2] * s] as [number, number, number]));
  };
  for (const m of [-1, 1]) {
    tri(m > 0 ? a : c, [[-1.15, 0, 0], [1.15, 0, 0], [2.1, 1, 0.12 * m], [0, 0.62, 0.86 * m], [-2.1, 1, 0.12 * m]]);
    tri(m > 0 ? c : a, [[-1.05, 0.55, 0.1 * m], [1.05, 0.55, 0.1 * m], [0, 2.05, 0]]);
  }
}

const once = (b: Builder, id: string, x: number, y: number, z: number, after: () => void) =>
  b.orb({ id, x, y, z, r: 0.55, onTouch: after });

const BOAT = { x: 1330, z: 310 };
export const ship: PlaceSpec = {
  id: 'ship', name: 'The Ship', line: 'Somebody let it go.', x: BOAT.x, z: BOAT.z, r: 34, flat: 14, quiet: true,
  build(b) {
    if (b.day === 0) {
      // East of the hill it will run aground on.
      const g = new Group(), k = new Kit(), at = { x: 1330, z: 190 };
      boat(k, 1.5, '#fdfaf0', '#c9ddd8');
      g.add(new Mesh(k.build(), plaster));
      b.add(g);
      let t = b.has('boat') ? 99 : -1;
      g.visible = t < 0;
      const o = once(b, 'boat', at.x, SEA + 1.7, at.z, () => {
        t = 0;
        b.sound('splash', at.x, SEA, at.z);
      });
      o.visible = t < 0;
      return {
        update(f) {
          if (t >= 0 && t < 30) t += f.dt;
          const run = t < 0 ? 0 : smooth(0, 1, (t - 1.2) / 16);
          g.position.set(at.x + Math.sin(run * 5) * 9, SEA + 0.05 + Math.sin(f.time * 1.3) * 0.07, at.z + run * 92);
          g.rotation.set(0, 0.6 + run * 1.0, Math.sin(f.time * 1.1) * 0.06);
          g.scale.setScalar(1 + run * 1.8);
          if (t > 18) g.visible = false;
        },
      };
    }
    // Tomorrow it has gone sailing (tomorrow.ts).
    if (!b.has('boat') || b.day === 2) return;
    const k = b.kit(), h = new Kit();
    boat(h, 11, '#fdf6e6', '#d8a48c');
    const m = new Mesh(h.build(), plaster);
    m.position.set(BOAT.x, b.y - 1.2, BOAT.z);
    m.rotation.set(0.05, 0.5, 0.13);
    b.add(m);
    if (b.day === 1) {
      k.bar('#2a2f5c', [BOAT.x - 20, b.y + 9.5, BOAT.z + 9], [BOAT.x - 34, b.ground(BOAT.x - 34, BOAT.z + 16), BOAT.z + 16], 0.09);
      b.add(k);
      b.solid({ kind: 'box', x: BOAT.x, z: BOAT.z, hw: 12.5, hd: 2.2, rot: 0.5, y0: b.y - 2, y1: b.y + 6 });
    }
  },
};

const LIGHT = { x: 2060, z: -340 };
export const lighthouse: PlaceSpec = {
  id: 'light', name: 'The Lighthouse', line: 'You lit it a day ago.', x: LIGHT.x, z: LIGHT.z, r: 40, flat: 20, quiet: true,
  build(b) {
    const { x, z } = LIGHT, y = b.y;
    if (b.day === 0) {
      // A buoy with a candle's worth of light.
      const k = b.kit();
      k.lathe('#f4f0e0', x, SEA - 1.2, z + 60, [[0.2, 0], [1.7, 0.8], [1.9, 1.5], [1.2, 2.2], [0.4, 4.4], [0.32, 6]], 36).ring('#2c5a60', x, SEA + 0.3, z + 60, 1.95, 0.22);
      k.ball({ color: '#ffe2a8', glow: 0.9 }, x, SEA + 5, z + 60, 0.42, 1, 0, 16);
      b.add(k);
      b.lamp({ x: x - 5, y: SEA + 4, z: z + 60, r: 34, color: '#ffe0b0', power: 0.7 });
      const done = b.has('buoy');
      const o = once(b, 'buoy', x + 2.6, SEA + 1.5, z + 60, () => b.sound('rise', x, SEA, z + 60));
      o.visible = !done;
      return;
    }
    // Tomorrow it goes looking for people (tomorrow.ts).
    if (!b.has('buoy') || b.day === 2) return;
    const k = b.kit(), H = 44;
    for (let i = 0; i < 8; i++) k.cyl(i % 2 ? '#7c6ac0' : '#efe4d4', x, y - 0.5 + (i * H) / 8, z, 4.6 - i * 0.28, H / 8, 4.6 - (i + 1) * 0.28, 48);
    k.cyl('#1c1838', x, y + H - 0.5, z, 3.6, 0.6, 3.6, 40).cyl('#1c1838', x, y + H + 5, z, 0.3, 1.2, 0.2, 12).cone('#7c6ac0', x, y + H + 4.2, z, 3.4, 2.2, 40);
    k.ball({ color: '#fff0c8', glow: 1 }, x, y + H + 2.3, z, 1.5, 1, 0, 24);
    b.add(k);
    b.solid({ kind: 'cyl', x, z, r: 4.7, y0: y - 1, y1: y + H });
    const beam = mat({
      transparent: true, depthWrite: false, side: 2,
      fragment: 'alpha=.17*pow(1.-clamp(vL.z/170.,0.,1.),1.6);',
      after: 'float dn=1.-uSunOn;c=vec3(1.,.86,.58)*1.4;alpha*=.12+.88*dn;',
    });
    beam.blending = AdditiveBlending;
    const g = new Group();
    for (const s of [0, Math.PI]) {
      const m = new Mesh(dress(new ConeGeometry(15, 170, 40, 1, true).translate(0, -85, 0).rotateX(-Math.PI / 2), '#ffffff'), beam);
      m.rotation.y = s;
      m.userData.noShadow = true;
      m.renderOrder = 6;
      g.add(m);
    }
    g.position.set(x, y + H + 2.3, z);
    b.add(g, beam);
    // The spot it throws on the ground, following the beam.
    const l = b.lamp({ x, y: y + 20, z, r: 46, color: '#ffe2ac', power: 1 });
    return {
      reach: 900,
      update(f) {
        const a = f.time * 0.24;
        g.rotation.y = a;
        const d = Math.min(150, Math.max(30, f.near));
        // Which of the two beams is nearer the player.
        const dir = Math.cos(a) * (f.z - z) + Math.sin(a) * (f.x - x) > 0 ? 1 : -1;
        l.pos.set(x + Math.sin(a) * d * dir, y + 26, z + Math.cos(a) * d * dir);
      },
    };
  },
};

const EGG = { x: 650, z: -320 };
export const egg: PlaceSpec = {
  id: 'egg', name: 'The Egg', line: 'It was the size of your hand.', x: EGG.x, z: EGG.z, r: 34, flat: 26, quiet: true,
  build(b) {
    const { x, z } = EGG, y = b.y;
    if (b.day === 0) {
      const k = b.kit();
      k.lathe('#fdf8ec', x, SEA - 0.5, z, [[0.01, 0], [1.1, 0.1], [2.1, 0.6], [2.5, 1.3], [2.42, 1.32], [2, 0.7], [1, 0.3], [0.01, 0.24]], 44);
      b.add(k);
      const o = once(b, 'egg', x, SEA + 1.3, z, () => b.sound('creak', x, SEA, z));
      o.visible = !b.has('egg');
      return;
    }
    if (!b.has('egg')) return;
    // Hatched: a shell you can stand in, and whatever was in it has only just left.
    const shell = (look: Look, inner: Look, teeth: number, h0: number, flip: boolean) => {
      const k = new Kit(), R = 13, H = 34, seg = 64;
      const prof = (v: number): [number, number] => {
        const a = v * Math.PI;
        return [Math.sin(a) * R * (1 - 0.16 * Math.cos(a) * -1), (1 - Math.cos(a)) * 0.5 * H];
      };
      const rim = (i: number) => h0 + (((i * 7) % 5) / 5) * teeth * (i % 2 ? 1 : 0.25);
      for (let i = 0; i < seg; i++) {
        const n = 14;
        for (let j = 0; j < n; j++) {
          const v = (e: number, u: number) => (flip ? 1 - (1 - rim(e % seg)) * u : rim(e % seg) * u);
          const P = (e: number, u: number, r = 1): [number, number, number] => {
            const [q, hh] = prof(v(e, u)), a = (e / seg) * Math.PI * 2;
            return [Math.cos(a) * q * r, hh, Math.sin(a) * q * r];
          };
          const A = P(i, j / n), B = P(i + 1, j / n), C = P(i + 1, (j + 1) / n), D = P(i, (j + 1) / n);
          const N = (q: [number, number, number], m: number): [number, number, number] => {
            const v = [q[0] / (R * R), (q[1] - H / 2) / ((H * H) / 4), q[2] / (R * R)], l = Math.hypot(v[0], v[1], v[2]) || 1;
            return [(v[0] / l) * m, (v[1] / l) * m, (v[2] / l) * m];
          };
          k.triangle(look, [A, C, B], [N(A, 1), N(C, 1), N(B, 1)]).triangle(look, [A, D, C], [N(A, 1), N(D, 1), N(C, 1)]);
          const a = P(i, j / n, 0.96), c = P(i + 1, j / n, 0.96), d = P(i + 1, (j + 1) / n, 0.96), e = P(i, (j + 1) / n, 0.96);
          k.triangle(inner, [a, c, d], [N(a, -1), N(c, -1), N(d, -1)]).triangle(inner, [a, d, e], [N(a, -1), N(d, -1), N(e, -1)]);
        }
      }
      return new Mesh(k.build(), plaster);
    };
    const low = shell('#fbf2e2', '#e9a13c', 0.09, 0.3, false), cap = shell('#fbf2e2', '#e9a13c', 0.09, 0.42, true);
    low.position.set(x, y - 4.6, z);
    if (b.day === 2) {
      low.position.y = y + 3;
      cap.position.set(x, y + 14, z);
    } else {
      cap.position.set(x - 25, y - 9, z + 18);
      cap.rotation.set(0.5, 0.4, 1.35);
    }
    b.add(low);
    b.add(cap);
    // Footprints: three toes, each as long as a car, going away and up.
    const f = b.kit();
    for (let i = 0; i < 9; i++) {
      const a = -0.55, d = 22 + i * 11, px = x + Math.cos(a) * d + (i % 2 ? 2.6 : -2.6) * Math.sin(a), pz = z - Math.sin(a) * d + (i % 2 ? 2.6 : -2.6) * Math.cos(a);
      const py = b.ground(px, pz) + 0.04 + (b.day === 2 ? i * 1.4 : 0);
      for (const t of [-0.5, 0, 0.5]) f.ball('#8a5a7c', px + Math.cos(a + t) * 1.9, py, pz - Math.sin(a + t) * 1.9, 1.7, [1, 0.03, 0.26], a + t, 18);
      f.ball('#8a5a7c', px - Math.cos(a) * 0.6, py, pz + Math.sin(a) * 0.6, 0.9, [1, 0.05, 0.9], a, 18);
    }
    b.add(f);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      if (i > 3 && b.day === 1) b.solid({ kind: 'cyl', x: x + Math.cos(a) * 11.6, z: z + Math.sin(a) * 11.6, r: 1.2, y0: y - 1, y1: y + 5 });
    }
  },
};
