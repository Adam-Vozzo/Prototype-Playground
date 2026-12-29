/** The tin run for the holes punched out of the cards. Draw and ride the very same bends.
 * World metres. The open joint is level for four metres on either side of the brick. */
import { CatmullRomCurve3, CircleGeometry, Color, DoubleSide, InstancedMesh, MeshBasicMaterial, Object3D, Vector3 } from 'three';
import type { Coat, Mason, P } from '../../areas/mason';
import { payLint } from '../../sim/purse';
import type { Room, Shape, ShapeKit } from '../types';

const bend = (...points: P[]) => {
  const line = new CatmullRomCurve3(points.map(p => new Vector3(...p)));
  line.arcLengthDivisions = 500;
  return line;
};

export const upper = bend(
  [67, 84, -128.7], [73, 83, -128.7], [81, 80, -129], [86, 75, -124],
  [85, 70, -118], [79, 65, -115.7], [72, 60, -117], [68, 55, -123], [70, 50, -129],
  [77, 45, -131], [84, 40, -129], [87, 35, -122], [84, 31.5, -117], [78, 29, -115.5],
  [72, 28.2, -115.5], [68, 26, -117], [66, 18, -124], [70, 9, -130],
  [76, 0, -127], [76, -11, -116], [81, -20, -111], [89, -32, -113],
  // Meet the wheel on the level, clear of the outside lane on the return.
  [96, -46, -122], [99.5, -54, -125], [103, -57, -126], [107, -57, -126], [111, -57, -126],
);
export const elbow = bend(
  [111, -57, -126], [119, -58, -126], [131, -68, -124], [140, -76, -117], [142, -77.88, -111], [142, -77.88, -107], [142, -77.88, -104],
);
export const lower = bend(
  [142, -77.88, -104], [142, -77.88, -101], [142, -77.88, -98], [143, -81, -92], [151, -96, -80], [151, -105, -70],
  [143, -116, -62], [134, -128, -56], [132, -136, -46], [133, -143, -34], [133, -143.85, -29], [133, -143.88, -25], [133, -143.94, -19],
);
// A sorting drum at the elbow. A late tray gets another turn on it.
export const drum = bend(...Array.from({ length: 24 }, (_, i): P => {
  const a = Math.PI * i / 12;
  return [111 + 9 * Math.sin(a), -57, -117 - 9 * Math.cos(a)];
}));
drum.closed = true;

// Brass buttons caught in the paper. Leave a long, clear approach to the
// green walk. The tightest line is along the far rim past the return belt.
function buttons(r: Room, dye: boolean) {
  const row = (line: CatmullRomCurve3, marks: number[][]) => marks.map(([t, lane, heap]) => {
    const at = line.getPointAt(t), dir = line.getTangentAt(t), side = new Vector3(dir.z, 0, -dir.x).normalize();
    at.addScaledVector(side, lane);
    const up = dir.clone().cross(side).normalize();
    return { at, side, up, dir, heap };
  });
  const all = dye ? row(lower, [[0.14, -1], [0.26, 0], [0.38, 1, 1], [0.56, -1], [0.69, -1.25, 1], [0.8, 0]]) : [
    ...row(upper, [[0.05, 0, 1], [0.12, 1], [0.19, 1, 1], [0.27, -1], [0.34, -1, 1],
      [0.58, -1], [0.65, 0, 1], [0.73, 1.25], [0.8, 1.25, 1], [0.91, -1]]),
    ...row(elbow, [[0.24, -1, 1], [0.67, 1]]),
  ];
  const brass = new Color(0xffab25), edge = new Color(0xfff19a), hole = new Color(0x572539), white = new Color(0xfff7df);
  const { game } = r, bit = new Object3D(), normal = new Vector3();
  let taken = r.get('buttons');
  return (mesh: InstancedMesh, n: number) => {
    const hero = game.player;
    for (let j = 0; j < all.length; j++) {
      if (taken & (1 << j)) continue;
      const { at, side, up, dir, heap } = all[j], far = at.distanceToSquared(hero.pos);
      if (far > 37 ** 2) continue;
      if (hero.chute && far < 0.81 ** 2) {
        r.set('buttons', taken |= 1 << j);
        payLint(game, 1);
        game.bus.emit('pickup', { kind: 'lint', at: at.clone(), count: 1 });
        game.sound.play('pickup-lint', at, { pitch: 0.9 + 0.08 * (j % 5), gain: 0.75 });
        game.fx.burst('lint', at, { count: heap ? 28 : 6, dir, speed: heap ? 12 : 5, color: heap ? 0xfff5d8 : 0xffbc42 });
        continue;
      }
      const disc = (radius: number, colour: Color) => {
        bit.scale.setScalar(radius);
        bit.updateMatrix();
        mesh.setMatrixAt(n, bit.matrix);
        mesh.setColorAt(n++, colour);
      };
      if (heap) for (let i = 0; i < 30; i++) {
        const u = i / 30, a = i * 2.4;
        bit.position.copy(at).addScaledVector(side, Math.cos(a) * u * 0.57).addScaledVector(dir, Math.sin(a) * u * 0.74).addScaledVector(up, 0.09 + (1 - u) * 0.39);
        bit.rotation.set(a, i, 0);
        disc(0.18, i % 4 ? white : edge);
      }
      normal.copy(up).addScaledVector(dir, -1.4).normalize();
      bit.position.copy(at).addScaledVector(up, (heap ? 0.86 : 0.62) + 0.07 * Math.sin(game.time * 5 + j));
      bit.lookAt(normal.add(bit.position));
      disc(0.36, edge);
      bit.translateZ(0.012);
      disc(0.3, brass);
      for (const a of [-0.085, 0.085]) for (const b of [-0.085, 0.085]) {
        bit.translateX(a).translateY(b).translateZ(0.012);
        disc(0.054, hole);
        bit.translateX(-a).translateY(-b).translateZ(-0.012);
      }
    }
    return n;
  };
}

/** The holes get there first. A shallow stream skims the tin, the lighter
 * ones tumble overhead. Both rooms see the same dots at the join. */
export function holes(r: Room, dye = false) {
  const mouth = 7, corner = mouth + upper.getLength(), join = corner + elbow.getLength(), end = join + lower.getLength();
  const sample = (s: number) => s < mouth ? new Vector3(60 + s, 84, -128.7)
    : s < corner ? upper.getPointAt((s - mouth) / upper.getLength())
    : s < join ? elbow.getPointAt((s - corner) / elbow.getLength())
    : lower.getPointAt(Math.min(1, (s - join) / lower.getLength()));
  // Interpolate a half-metre table. No spline searches or allocations per dot.
  const road = Array.from({ length: Math.ceil(end * 2) + 2 }, (_, i) => sample(i / 2));
  const count = 820, geo = new CircleGeometry(1, 9), mat = new MeshBasicMaterial({ side: DoubleSide }),
    finds = buttons(r, dye), dots = new InstancedMesh(geo, mat, count + 12 * 36), bit = new Object3D(), v = new Vector3(),
    paper = new Color(0xfff5d9), colours = [0xff5052, 0xffab37, 0x64dfff, 0xf94c89].map(c => new Color(c)), tint = new Color();
  dots.count = 0;
  dots.setColorAt(0, paper);
  dots.frustumCulled = false;
  r.m.group.add(dots);
  r.off(() => {
    dots.removeFromParent();
    dots.dispose();
    geo.dispose();
    mat.dispose();
  });
  r.every(() => {
    const time = r.game.time, eye = r.game.player.pos;
    let n = 0;
    for (let i = 0; i < count; i++) {
      const s = (time * (10 + (i * 17 % 15)) + i * 39.63) % end;
      if ((s >= join) !== dye) continue;
      const j = Math.floor(2 * s), a = road[j], b = road[j + 1];
      if (a.distanceToSquared(eye) > 44 * 44) continue;
      v.subVectors(b, a).setY(0).normalize();
      const phase = i * 2.37 + time * (2 + i % 4), lane = 1.28 * Math.sin(0.29 * phase + i),
        height = (i % 5 ? 0.4 : 2.1) * (0.5 + 0.5 * Math.sin(phase)) + 0.16;
      bit.position.lerpVectors(a, b, 2 * s - j);
      bit.position.x += v.z * lane;
      bit.position.y += height * Math.min(1, (end - s) / 6);
      bit.position.z -= v.x * lane;
      bit.scale.setScalar((0.052 + (i % 7) * 0.009) * Math.min(1, (end - s) / 2, s / 2, a.distanceTo(eye) / 2));
      bit.rotation.set(phase, phase * 0.7, i);
      bit.updateMatrix();
      dots.setMatrixAt(n, bit.matrix);
      dots.setColorAt(n++, tint.copy(paper).lerp(colours[i % 4], Math.max(0, Math.min(1, (s - join - 63 + i % 9) / 9))));
    }
    dots.count = finds(dots, n);
    dots.instanceMatrix.needsUpdate = true;
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
  });
}

/** The old room still stands in the same place. Its walls and sills are measured from there. */
export function chamber(m: Mason, r: ShapeKit, delta: P, size: P, draw: Shape) {
  const [x, y, z] = delta, [w, h, d] = size;
  const room: ShapeKit = Object.assign(Object.create(r), { w, h, d, doors: {} });
  for (const [id, door] of Object.entries(r.doors)) {
    if (id === 'ca-waste') {
      // In Vent Foot the tin passes a second wall below the first flight of stairs.
      if (door.face === 'n') room.doors[id] = { ...door, at: [-9, 0, -16], wide: 5.8, high: 4.6 };
      continue;
    }
    const [a, b, c] = door.at;
    room.doors[id] = { ...door, at: [a - x, b - y, c - z] };
  }
  m.at(x, y, z, 0, () => draw(m, room));
}

const tin: Coat = { tex: 'iron', tint: 0x9ebed5, glow: 0.48, solid: 'glass', cell: 3, double: true },
  rim: Coat = { ...tin, solid: false, tex: 'brass', tint: 0xffbd53, glow: 0.85, cell: 99 },
  foot: Coat = { ...tin, solid: false, tex: 'brass', tint: 0x725342, glow: 0.28, cell: 99 };

export function tray(m: Mason, r: ShapeKit, line: CatmullRomCurve3) {
  const [x, y, z] = r.plan.at!;
  const n = Math.ceil(line.getLength() / 1.05);
  const section = (i: number) => {
    const t = i / n, q = line.getPointAt(t), v = line.getTangentAt(t).setY(0).normalize();
    return (s: number, h: number): P => [q.x - x + v.z * s, q.y - y + h, q.z - z - v.x * s];
  };
  let a = section(0);
  for (let i = 1; i <= n; i++) {
    const b = section(i);
    // Lay the sheet along the run. Projecting along world axes tore it at every bend.
    const strip = (s: number, h: number, t: number, k: number, coat: Coat) => {
      const v = line.getLength() / n / 2.4, left = s / 2.4, right = (s === t ? t + h - k : t) / 2.4;
      m.quad(a(s, h), a(t, k), b(t, k), b(s, h), coat,
        [[left, (i - 1) * v], [right, (i - 1) * v], [right, i * v], [left, i * v]]);
    };
    const light = line === upper && Math.abs(b(0, 0)[0] + x - 94) < 0.8;
    strip(1.38, 0, -1.38, 0, light ? { ...tin, tint: 0xffdfa8, glow: 1.3 } : tin);
    for (const s of [-1, 1]) {
      if (s < 0) strip(-1.38, 0, -1.75, 0.34, tin);
      else strip(1.75, 0.34, 1.38, 0, tin);
      strip(s * 1.75, 0.34, s * 1.89, 0.34, rim);
      strip(s * 1.89, 0.34, s * 1.89, 0.22, foot);
    }
    if (i % (line === upper && i < 110 ? 7 : 5) === 3) {
      m.bar(b(-1.56, -0.24), b(1.56, -0.24), 0.09, foot, 6);
      for (const s of [-1, 1]) m.bar(b(s * 1.5, -0.24), b(s * 1.84, 0.26), 0.06, rim, 5);
    }
    a = b;
  }
}
