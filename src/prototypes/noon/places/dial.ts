/**
 * The Dial. Where you begin. A blade a hundred and forty metres tall, and north
 * of it a square pit with an island. At noon the blade's shadow lies straight
 * across it, for anyone who will trust it.
 */
import { InstancedMesh, Matrix4, Mesh, Quaternion, Shape, ExtrudeGeometry, Vector3, Group } from 'three';
import { boxHull, Kit } from '../kit';
import { plaster } from '../materials';
import { smooth, sunDir } from '../time';
import type { PlaceSpec } from '../types';

const X = 1200, Z = 0, W = 5, D = 1.7, H = 140, N = 14;
const PIT = { x: X, z: -60, hw: 34, hd: 30 }, ISLE = 3.6;

/** One twenty-fourth of a clock face, as a block. */
function wedge(i: number): Kit {
  const s = new Shape(), a0 = (i / 24) * Math.PI * 2 + 0.012, a1 = ((i + 1) / 24) * Math.PI * 2 - 0.012, r0 = 5.3, r1 = 27;
  for (let j = 0; j <= 6; j++) s.lineTo(Math.cos(a0 + ((a1 - a0) * j) / 6) * r1, Math.sin(a0 + ((a1 - a0) * j) / 6) * r1);
  for (let j = 6; j >= 0; j--) s.lineTo(Math.cos(a0 + ((a1 - a0) * j) / 6) * r0, Math.sin(a0 + ((a1 - a0) * j) / 6) * r0);
  const night = i >= 13 && i <= 22;
  return new Kit().geo(new ExtrudeGeometry(s, { depth: 14, bevelEnabled: false }).rotateX(Math.PI / 2), night ? (i % 2 ? '#2b3a78' : '#35478e') : i % 2 ? '#f4e4c2' : '#e0a033');
}

export const dial: PlaceSpec = {
  id: 'dial',
  name: 'The Dial',
  line: 'It is noon here. It is only ever noon here.',
  x: X, z: -30, r: 72, flat: 96, level: 2,
  pits: [{ shape: 'box', ...PIT }],
  build(b) {
    const y = b.y;
    // The blade, in fourteen blocks.
    if (b.day === 1) {
      const k = b.kit();
      for (let i = 0; i < N; i++) k.box(i % 2 ? '#f5e8cc' : '#efdcb4', X, y + i * 10, Z, W, 10, D);
      k.box('#24407e', X + W / 2 + 0.02, y, Z, 0.06, H, D * 0.98).box('#c9743a', X - W / 2 - 0.02, y, Z, 0.06, H, D * 0.98);
      k.ring('#f5e8cc', X, y + H + 6, Z, 6, 0.7, [Math.PI / 2, 0, 0]);
      b.add(k);
      b.caster(boxHull(X, y, Z, W, H, D));
      b.solid({ kind: 'box', x: X, z: Z, hw: W / 2, hd: D / 2, y0: y, y1: y + H });
    } else {
      const blocks = new InstancedMesh(new Kit().box('#f5e8cc', 0, 0, 0, W, 9.96, D).build(), plaster, N);
      b.add(blocks);
      const M = new Matrix4(), q = new Quaternion(), p = new Vector3(), one = new Vector3(1, 1, 1), up = new Vector3(0, 1, 0);
      if (b.day === 0) b.solid({ kind: 'box', x: X, z: Z, hw: W / 2, hd: D / 2, y0: y, y1: y + 40 });
      const lay = (hour: number, time: number) => {
        for (let i = 0; i < N; i++) {
          if (b.day === 0) {
            // Being built: every block has its minute to come down.
            const t = smooth(10.6 + i * 0.13, 11 + i * 0.13, hour);
            p.set(X + (1 - t) * Math.sin(i * 2.1) * 9, y + i * 10 + (1 - t) * (34 + i * 3), Z + (1 - t) * Math.cos(i * 2.1) * 9);
            q.setFromAxisAngle(up, (1 - t) * (0.8 + i * 0.3));
          } else {
            const a = i * 0.32 + (hour - 12) * 1.4 + time * 0.02;
            p.set(X + Math.sin(a) * i * 0.7, y + 4 + i * 12.6, Z + Math.cos(a) * i * 0.7);
            q.setFromAxisAngle(up, a);
          }
          blocks.setMatrixAt(i, M.compose(p, q, one));
        }
        blocks.instanceMatrix.needsUpdate = true;
      };
      lay(12, 0);
      blocks.computeBoundingBox();
      const floor = b.kit();
      floor.cyl('#efdcb4', X, y - 0.3, PIT.z, 27, 0.66, 27, 72);
      if (b.day === 2) {
        b.add(floor);
        b.solid({ kind: 'cyl', x: X, z: PIT.z, r: 27, y0: y - 1, y1: y + 0.36 });
      }
      return { reach: 900, update: (f) => lay(f.hour, f.time) };
    }

    // The pit: painted walls going down into the sky.
    const w = b.kit(), bands = ['#e0a033', '#c9743a', '#8f4a6a', '#4a4a92', '#24407e', '#16305e'];
    bands.forEach((c, i) => {
      const h = 3 + i * 1.6, top = y - [0, 3, 7.6, 13.8, 21.6, 31][i];
      for (const s of [-1, 1]) {
        w.box(c, X + s * (PIT.hw + 0.5), top - h, PIT.z, 1, h, PIT.hd * 2 + 2);
        w.box(c, X, top - h, PIT.z + s * (PIT.hd + 0.5), PIT.hw * 2 + 2, h, 1);
      }
      w.box(c, X, top - h, PIT.z, ISLE * 2 - i * 0.5, h, ISLE * 2 - i * 0.5);
    });
    w.box('#f5e8cc', X, y - 0.6, PIT.z, ISLE * 2, 0.6, ISLE * 2);
    b.add(w);
    b.solid({ kind: 'box', x: X, z: PIT.z, hw: ISLE, hd: ISLE, y0: y - 30, y1: y });

    // Hour stones on the arc the shadow sweeps. The shadow always points at the hour you are in.
    const m = b.kit(), s = new Vector3();
    for (let h = 7; h <= 17; h++) {
      sunDir(h, s);
      const l = Math.hypot(s.x, s.z), r = h === 12 ? 99 : 104, px = X - (s.x / l) * r, pz = Z - (s.z / l) * r;
      const tall = h === 12 ? 9 : h % 3 ? 2.6 : 5;
      const rot = Math.atan2(-s.x / l, -s.z / l);
      m.box(h === 12 ? '#24407e' : '#f5e8cc', px, b.ground(px, pz) - 0.5, pz, 1.1, tall + 0.5, 3, rot);
      b.solid({ kind: 'box', x: px, z: pz, hw: 0.55, hd: 1.5, rot, y0: b.ground(px, pz) - 1, y1: b.ground(px, pz) + tall });
    }
    b.add(m);

    // Found: the pit fills with the clock, an hour at a time.
    const face = new Group();
    face.position.set(X, y, PIT.z);
    const hours = Array.from({ length: 24 }, (_, i) => {
      const mesh = new Mesh(wedge(i).build(), plaster);
      face.add(mesh);
      return mesh;
    });
    b.add(face);
    let t = b.found('dial') ? 99 : -1;
    const settle = () => b.solid({ kind: 'cyl', x: X, z: PIT.z, r: 27, y0: y - 14, y1: y });
    const pose = () => hours.forEach((mesh, i) => {
      const u = smooth(0, 1, (t - 0.6 - ((i + 6) % 24) * 0.2) / 1.1);
      mesh.position.y = -46 * (1 - u) + (u > 0 && u < 1 ? Math.sin(u * Math.PI) * 0.8 : 0) - 0.02;
      mesh.visible = u > 0;
    });
    if (t > 0) settle();
    pose();
    b.orb({
      id: 'dial', x: X, y: y + 1.5, z: PIT.z,
      onTouch() {
        t = 0;
        b.sound('stone', X, y - 4, PIT.z, 1);
      },
    });
    let rung = -1;
    return {
      update(f) {
        if (t < 0 || t > 20) return;
        t += f.dt;
        const n = Math.floor((t - 0.6) / 0.2);
        if (n !== rung && n >= 0 && n < 24) {
          rung = n;
          if (n % 2 === 0) b.sound('tick', X, y, PIT.z, 0.7, 0.7 + n * 0.02);
        }
        pose();
        if (t > 6.6) {
          settle();
          t = 99;
          pose();
        }
      },
    };
  },
};
