/**
 * The Far Thing. Today there is one small square stone on a flat stretch of
 * nothing. Tomorrow something a hundred metres high is balanced on it, and you
 * can see it from the first step, but there is only land under it if you once
 * walked out there for no reason.
 *
 * It is wound up like a spring by the hours between you and it: it comes true
 * as you arrive.
 */
import { BoxGeometry, BufferGeometry, Color, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { Kit } from '../kit';
import { mat } from '../materials';
import { lerp, smooth } from '../time';
import type { PlaceSpec } from '../types';

const X = 420, Z = -300, HOUR = X / 100;
const STONE = '#e9ddc8', SIDE = 1.3;
const Y = new Vector3(0, 1, 0);

/** A square frame, one unit across, one unit high, standing on 0. The undersides give a little light. */
function frame(): BufferGeometry {
  const k = new Kit(), hole = 0.4, w = (1 - hole) / 2;
  for (const [x, z, a, b] of [[0, (1 - w) / 2, 1, w], [0, -(1 - w) / 2, 1, w], [(1 - w) / 2, 0, w, hole], [-(1 - w) / 2, 0, w, hole]]) k.geo(new BoxGeometry(a, 1, b), { color: '#ffffff', glow: 0.2 }, x, 0.5, z);
  return k.build();
}
const TINTS = ['#1c3f9a', '#2f7ab0', '#8cc6cf', '#fff1d0', '#f7b9a4', '#d9709a', '#5b3f9e'].map((c) => new Color(c));
function tint(u: number, out: Color): Color {
  const f = u * (TINTS.length - 1), i = Math.min(TINTS.length - 2, Math.floor(f));
  return out.copy(TINTS[i]).lerp(TINTS[i + 1], f - i);
}

/** Before it is anything: a stone. Yesterday, a small square island with a hole in it. */
export const nowhere: PlaceSpec = {
  id: 'nowhere',
  name: 'Nowhere in particular',
  x: X, z: Z, r: 20, flat: 52, days: [0, 1],
  build(b) {
    const y = b.y, k = b.kit();
    k.box(STONE, X, y - 0.4, Z, SIDE, 0.72, SIDE);
    b.solid({ kind: 'box', x: X, z: Z, hw: SIDE / 2, hd: SIDE / 2, y0: y - 1, y1: y + 0.32 });
    if (b.day === 1) {
      // A plumb line, out of the sky, to the middle of the stone. Something is going to be very straight.
      k.cyl({ color: '#fff1d0', glow: 0.55 }, X, y + 1.5, Z, 0.07, 210, 0.07, 6);
      k.lathe('#5b3f9e', X, y + 0.5, Z, [[0.001, 0], [0.2, 0.62], [0.2, 0.86], [0.06, 1], [0.06, 1.12], [0.001, 1.12]], 24);
    }
    if (b.day === 0) {
      // Standing on its point in the sea, no bigger than a room yet.
      const n = 26, top = 12.35;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), s = 1.3 * 1.093 ** i, h = (top - y - 0.4) / n, at = y + 0.4 + i * h, w = s * 0.3;
        const c = `#${tint(u, new Color()).getHexString()}`;
        for (const [dx, dz, a, d] of [[0, s / 2 - w / 2, s, w], [0, w / 2 - s / 2, s, w], [s / 2 - w / 2, 0, w, s - 2 * w], [w / 2 - s / 2, 0, w, s - 2 * w]]) k.box(c, X + dx, at, Z + dz, a, h * 0.72, d);
        if (i === n - 1) for (const [dx, dz, a, d] of [[0, s / 2 - w / 2, s, w], [0, w / 2 - s / 2, s, w], [s / 2 - w / 2, 0, w, s - 2 * w], [w / 2 - s / 2, 0, w, s - 2 * w]]) b.solid({ kind: 'box', x: X + dx, z: Z + dz, hw: a / 2, hd: d / 2, y0: at, y1: at + h * 0.72 });
      }
    }
    b.add(k);
  },
};

export const far: PlaceSpec = {
  id: 'far',
  name: 'The Far Thing',
  x: X, z: Z, r: 20, days: [2],
  build(b) {
    const y = b.y, done = b.found('far'), N = 66;
    const k = b.kit();
    k.box(STONE, X, y - 0.4, Z, SIDE, 0.72, SIDE);
    k.box({ color: '#fff1d0', glow: 0.5 }, X, y + 0.3, Z, SIDE * 0.8, 0.04, SIDE * 0.8);
    b.add(k);
    b.solid({ kind: 'box', x: X, z: Z, hw: SIDE / 2, hd: SIDE / 2, y0: y - 1, y1: y + 0.32 });
    const g = frame();
    const im = new InstancedMesh(g, mat({ fragment: 'emi+=alb*.10*smoothstep(.2,-.9,N.y);' }), N);
    const c = new Color(), m = new Matrix4(), p = new Vector3(), q = new Quaternion(), s = new Vector3();
    const size: number[] = [], high: number[] = [], base: number[] = [];
    let h = 0;
    for (let i = 0; i < N; i++) {
      size[i] = 1.25 * 1.068 ** i;
      high[i] = 0.36 + size[i] * 0.038;
      base[i] = h;
      h += high[i] * 1.42;
      im.setColorAt(i, tint(i / (N - 1), c));
    }
    b.add(im);
    /** wind: turn between one square and the next. open: how far they have come apart. */
    const pose = (wind: number, open: number, spin: number, time: number) => {
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1), late = smooth(u * 0.45, u * 0.45 + 0.55, open);
        const up = y + 0.32 + 1.62 + base[i] * lerp(1, 1.5, late) + late * (6 + 10 * u) + late * 0.7 * Math.sin(time * 0.5 + i * 0.32);
        const w = size[i] * lerp(1, 1.28, late);
        m.compose(p.set(X, up, Z), q.setFromAxisAngle(Y, i * wind + late * (spin * (i % 2 ? 1 : -1) + i * 0.0476)), s.set(w, high[i] * lerp(1, 0.7, late), w));
        im.setMatrixAt(i, m);
      }
      im.instanceMatrix.needsUpdate = true;
    };
    pose(-0.16, done ? 1 : 0, 0, 0);
    im.computeBoundingSphere();
    b.orb({
      id: 'far', x: X, y: y + 0.32 + 0.78, z: Z,
      onTouch() {
        t = 0;
        b.sound('stone', X, y + 20, Z, 1, 1.2);
        b.sound('bloom', X, y + 6, Z);
      },
    });
    let t = done ? 60 : -1, seen = -1;
    return {
      reach: 760,
      update(f) {
        if (t >= 0) t += f.dt;
        // Wound by the distance in hours; exactly straight when you stand beside it.
        const gap = f.hour - HOUR, wind = Math.sign(gap) * Math.min(0.2, Math.max(0, Math.abs(gap) - 0.03) * 0.052);
        if (t < 0 && Math.abs(gap - seen) < 1e-4) return;
        seen = gap;
        pose(wind, t < 0 ? 0 : smooth(0.2, 6, t), t < 0 ? 0 : t * 0.02, f.time);
      },
    };
  },
};
