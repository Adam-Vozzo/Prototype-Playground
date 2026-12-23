/**
 * Midnight. Everyone crosses the line; hardly anyone walks along it. It leads
 * to a gate on the northern rim, standing with one foot in each day. The gate is
 * built twice, once at each end of the day, because that is what midnight is.
 */
import { InstancedMesh, Matrix4, SphereGeometry, CylinderGeometry } from 'three';
import { dress } from '../kit';
import { mat } from '../materials';
import { SEA } from '../time';
import type { PlaceSpec } from '../types';

const Z = -372;
const gate = (x0: number, id: string): PlaceSpec => ({
  id, name: 'Midnight', x: x0 ? 2394 : 6, z: Z, r: 16, flat: 22, level: 0, days: [0, 1, 2],
  build(b) {
    const y = b.day === 0 ? SEA : b.y, k = b.kit(), H = 26;
    for (const s of [-1, 1]) {
      const px = x0 + s * 5;
      k.lathe(s < 0 ? '#3a4a8c' : '#c8b8a0', px, y - 1, Z, [[1.5, 0], [1.5, 1.6], [0.7, 2.2], [0.55, H * 0.7], [0.9, H - 1], [0.9, H]], 32);
      b.solid({ kind: 'cyl', x: px, z: Z, r: 1.2, y0: y - 2, y1: y + H });
    }
    k.ring('#8f8cb0', x0, y + H, Z, 5, 0.75, [-Math.PI / 2, 0, 0], Math.PI, 60);
    k.cyl('#d8d0e0', x0, y - 0.6, Z, 2.4, 0.85, 2.2, 48);
    // One light in the arch, so that somebody at the line, looking along it, wonders.
    k.bar('#8f8cb0', [x0, y + H + 4.6, Z], [x0, y + 12, Z], 0.05).ball({ color: '#ffd9a0', glow: 1 }, x0, y + 11, Z, 1.5, 1, 0, 28);
    b.add(k);
    b.solid({ kind: 'cyl', x: x0, z: Z, r: 2.3, y0: y - 1, y1: y + 0.25 });
    b.lamp({ x: x0, y: y + 10.4, z: Z + 0.5, r: 48, color: '#ffe2b0', power: 0.9 });

    // A light for every step of the way back, once it has been found.
    const N = 48, age = { value: b.found('midnight') ? 99 : -1 };
    const m = mat({
      uniforms: { uAge: age }, head: 'uniform float uAge;',
      vertex: 'col*=1.;', fragment: `{float at=(P.z-(${Z}.))/760.*4.;float on=smoothstep(at,at+.25,uAge);emi=vec3(1.,.82,.5)*on*(P.y>${(y + 2.6).toFixed(1)}?2.2:.04);alb*=.4;}`,
      after: '',
    });
    const posts = new InstancedMesh(dress(new CylinderGeometry(0.05, 0.07, 2.8, 8).translate(0, 1.4, 0), '#8f8cb0'), m, N);
    const bulbs = new InstancedMesh(dress(new SphereGeometry(0.2, 14, 10), '#f4e8d0'), m, N);
    const M = new Matrix4();
    for (let i = 0; i < N; i++) {
      const z = Z + 14 + i * 15.4, px = x0 + (x0 ? -1.6 : 1.6);
      posts.setMatrixAt(i, M.makeTranslation(px, y, z));
      bulbs.setMatrixAt(i, M.makeTranslation(px, y + 2.95, z));
    }
    for (const q of [posts, bulbs]) {
      q.computeBoundingBox();
      q.computeBoundingSphere();
      q.userData.noShadow = true;
      q.visible = age.value > 0;
      b.add(q, m);
    }
    b.orb({
      id: 'midnight', x: x0, y: y + 2.1, z: Z,
      onTouch() {
        age.value = 0;
        posts.visible = bulbs.visible = true;
        b.sound('rise', x0, y, Z, 1);
      },
    });
    return { reach: 900, update: (f) => void (age.value >= 0 && age.value < 99 && (age.value += f.dt)) };
  },
});
export const midnight: PlaceSpec[] = [gate(0, 'midnight'), { ...gate(2400, 'midnight-b'), quiet: true }];
