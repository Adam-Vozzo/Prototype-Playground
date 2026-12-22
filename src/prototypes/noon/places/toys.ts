/**
 * Two things to play with, with nothing to win. The Level Stair is a dead level
 * floor whose height is the hour, so you walk along it and are lifted. The Harp
 * is a row of rods that ring when your shadow is drawn across them.
 */
import { Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, CylinderGeometry } from 'three';
import { dress, Kit } from '../kit';
import { mat, plaster } from '../materials';
import { clamp } from '../time';
import type { PlaceSpec } from '../types';

const LX = 1275, LZ = -300, LEN = 84, RISE = 27, TOP = Math.floor(RISE / 1.5);
export const levelStair: PlaceSpec = {
  id: 'level', name: 'The Level Stair', line: 'It does not slope.', x: LX, z: LZ, r: 46, flat: 58, level: 1,
  build(b) {
    const y = b.y, x0 = LX - LEN / 2, x1 = LX + LEN / 2, sea = b.day === 0 ? 12 - y : 0;
    const at = (hour: number) => clamp((hour * 100 - x0) / LEN, 0, 1) * RISE + sea * (1 - clamp((hour * 100 - x0) / LEN, 0, 1));
    const g = new Group(), k = new Kit();
    k.box('#f3e6cc', 0, -0.9, 0, LEN, 0.9, 5);
    for (let i = 0; i < 14; i++) k.box(i % 2 ? '#d9548a' : '#2f6fa8', -LEN / 2 + (i + 0.5) * (LEN / 14), -0.02, 0, LEN / 14, 0.06, 5.02);
    g.add(new Mesh(k.build(), plaster));
    g.position.set(LX, y, LZ);
    b.add(g);
    const deck = b.solid({ kind: 'box', x: LX, z: LZ, hw: LEN / 2, hd: 2.5, y0: y - 1, y1: y });
    // Posts it slides on, and the landing it arrives at.
    const s = b.kit(), top = y + RISE;
    for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
      const px = x0 + 4 + (i * (LEN - 8)) / 4;
      s.cyl('#e7a63c', px, y - 1, LZ + side * 3.1, 0.28, RISE + 4 + i * 0.6, 0.28, 18).ball('#e7a63c', px, y + RISE + 3.4 + i * 0.6, LZ + side * 3.1, 0.62, 1, 0, 20);
      b.solid({ kind: 'cyl', x: px, z: LZ + side * 3.1, r: 0.3, y0: y - 1, y1: y + RISE + 3 });
    }
    s.box('#d9548a', x1 + 5.4, y - 1, LZ, 10.6, RISE + 1, 11).box('#f3e6cc', x1 + 5.4, top - 0.35, LZ, 11.4, 0.4, 11.8);
    s.box('#2f6fa8', x1 + 10.4, top, LZ, 0.6, 7, 11);
    b.solid({ kind: 'box', x: x1 + 5.4, z: LZ, hw: 5.7, hd: 5.9, y0: y - 1, y1: top + 0.05 });
    b.solid({ kind: 'box', x: x1 + 10.4, z: LZ, hw: 0.3, hd: 5.5, y0: top, y1: top + 7 });
    // A window in the end wall, onto the evening.
    b.add(s);
    b.words('YOU WERE NEVER\nCLIMBING', { x: x1 + 10.05, y: top + 3.4, z: LZ, rot: -Math.PI / 2, size: 1.15, ink: '#f3e6cc' });
    let last = -1;
    return {
      update(f) {
        const h = at(f.hour);
        g.position.y = y + h;
        deck.y1 = y + h + 0.04;
        deck.y0 = y + h - 0.9;
        const step = Math.floor(h / 1.5);
        if (step !== last) {
          if (last >= 0 && f.near < 60 && f.y > y + h - 0.6) {
            // It plays the scale as it lifts you, and a chord when it is all the way up.
            b.sound(`rung:${step}`, f.x, f.y, f.z, 0.55);
            if (step === TOP && last < step) b.sound('bloom', LX + LEN / 2, y + RISE, LZ, 0.8);
          }
          last = step;
        }
      },
    };
  },
};

const HX = 1816, HZ = 12, N = 24, GAP = 2.4;
export const harp: PlaceSpec = {
  id: 'harp', name: 'The Harp', line: 'Stand to the west of it.', x: HX, z: HZ, r: 34, flat: 36,
  build(b) {
    const y = b.y, k = b.kit(), half = ((N - 1) * GAP) / 2;
    k.box('#3a2a5c', HX, y - 0.6, HZ, 1.4, 0.9, N * GAP + 1);
    for (const s of [-1, 1]) k.lathe('#f0c484', HX, y - 0.5, HZ + s * (half + 2.2), [[0.9, 0], [0.5, 1], [0.34, 6], [0.8, 11.6], [0.01, 12.4]], 30);
    b.add(k);
    b.solid({ kind: 'box', x: HX, z: HZ, hw: 0.7, hd: (N * GAP + 1) / 2, y0: y - 1, y1: y + 0.3 });
    const hit = new Float32Array(N).fill(-99), attr = new InstancedBufferAttribute(hit, 1);
    const g = dress(new CylinderGeometry(0.035, 0.05, 1, 10, 14).translate(0, 0.5, 0), '#f6dca8');
    g.setAttribute('hit', attr);
    const m = mat({
      head: '#ifdef HARP_V\nin float hit;\n#endif\n',
      vertex: 'float ag=uTime-hit;float am=exp(-ag*1.6)*step(0.,ag);p.x+=sin(uv.y*3.14159)*sin(ag*70.)*am*.9/length(M[0].xyz);col=mix(col,vec3(1.,.8,.4),am);',
    });
    m.vertexShader = `#define HARP_V\n${m.vertexShader}`;
    m.userData.head = 'in float hit;';
    const rods = new InstancedMesh(g, m, N), M = new Matrix4();
    const zs = Array.from({ length: N }, (_, i) => HZ + half - i * GAP), hs = zs.map((_, i) => 10.5 - i * 0.3);
    zs.forEach((z, i) => rods.setMatrixAt(i, M.makeScale(1, hs[i], 1).setPosition(HX, y + 0.2, z)));
    rods.computeBoundingBox();
    rods.computeBoundingSphere();
    b.add(rods, m);
    const side = new Array<number>(N).fill(0);
    /** How far through its answer the harp is, counted in rods; null when it has nothing to say. */
    let answer: number | null = null;
    const ring = (i: number, time: number, loud: number) => {
      attr.setX(i, time);
      attr.needsUpdate = true;
      b.sound(`rod:${i}`, HX, y + 5, zs[i], loud);
    };
    /** When you last rang each rod yourself. */
    const rung = new Array<number>(N).fill(-99);
    return {
      update(f) {
        // Ring them all in one go and it plays the whole thing back to you.
        if (answer !== null) {
          const was = Math.floor(answer);
          answer += f.dt * 7.5;
          for (let i = Math.max(0, was); i < Math.floor(answer) && i < N * 2 - 1; i++) ring(i < N ? N - 1 - i : i - N + 1, f.time, 0.7);
          if (answer > N * 2) answer = null;
        }
        if (f.sun.y < 0.015) return;
        // Your shadow as a line on the ground: from the feet, away from the sun.
        const len = Math.min(60, 2.3 / Math.max(0.03, f.sun.y)), l = Math.hypot(f.sun.x, f.sun.z) || 1, dx = -f.sun.x / l, dz = -f.sun.z / l;
        for (let i = 0; i < N; i++) {
          const wx = HX - f.x, wz = zs[i] - f.z, along = wx * dx + wz * dz, off = wx * dz - wz * dx;
          const now = along > 0 && along < len * Math.hypot(dx, dz) + 0.4 && Math.abs(off) < 3 ? Math.sign(off) || 1 : 0;
          if (now && side[i] && now !== side[i]) {
            if (answer === null || answer < 0) ring(i, f.time, 1);
            rung[i] = f.time;
            if (answer === null && f.time - Math.min(...rung) < 26) {
              answer = -7;
              rung.fill(-99);
            }
          }
          side[i] = now;
        }
      },
    };
  },
};
