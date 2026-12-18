import * as T from 'three';
import type { Wall } from './world';

// Divide each connected run along its rectangle edges. Only exterior edges
// survive, so a corner, tee or crossing gets one continuous top and fascia.
function outline(parts: Wall[]) {
  const sorted = (values: number[]) => Array.from(new Set(values)).sort((a, b) => a - b);
  const xs = sorted(parts.flatMap((w) => [w.x, w.x + w.w]));
  const ys = sorted(parts.flatMap((w) => [w.y, w.y + w.h]));
  const next = new Map<number, number>();
  // Cancel shared edges before connecting them, including partial joins.
  const boundary = new Map<string, [number, number]>();
  function side(a: number, b: number) {
    if (!boundary.delete(b + ',' + a)) boundary.set(a + ',' + b, [a, b]);
  }
  const stride = xs.length;
  for (let j = 0; j < ys.length - 1; j++)
    for (let i = 0; i < xs.length - 1; i++) {
      if (
        !parts.some((w) => xs[i] >= w.x && xs[i + 1] <= w.x + w.w && ys[j] >= w.y && ys[j + 1] <= w.y + w.h)
      )
        continue;
      const p = j * stride + i;
      side(p, p + 1);
      side(p + 1, p + 1 + stride);
      side(p + 1 + stride, p + stride);
      side(p + stride, p);
    }
  for (const [a, b] of boundary.values()) next.set(a, b);
  const points: T.Vector2[] = [];
  const start = next.keys().next().value!;
  let cursor = start;
  do {
    points.push(new T.Vector2(xs[cursor % stride], -ys[Math.floor(cursor / stride)]));
    cursor = next.get(cursor)!;
  } while (cursor !== start && points.length < next.size);
  const path = new T.Shape();
  const corners: T.Vector2[] = [];
  points.forEach((p, i) => {
    const a = points[(i + points.length - 1) % points.length].clone().sub(p).normalize();
    const b = points[(i + 1) % points.length].clone().sub(p).normalize();
    if (!a.cross(b)) return;
    const radius = a.cross(b) > 0 ? 7 : 4;
    corners.push(p.clone().addScaledVector(a, radius), p.clone().addScaledVector(b, radius));
  });
  path.setFromPoints(corners);
  path.closePath();
  return path;
}

export function masonry(scene: T.Scene, materials: T.Material[]) {
  const models = new Map<string, T.Mesh[]>();
  let last: Wall[] | undefined;
  const joints = new Map<Wall, number>();
  let groups: Wall[][] = [];
  function update(walls: Wall[], x: number, y: number, h: number, warmth: (x: number, y: number) => number) {
    if (last !== walls) {
      last = walls;
      joints.clear();
      groups = [];
      const todo = new Set(walls);
      for (const first of todo) {
        const parts = [first];
        todo.delete(first);
        for (const w of parts)
          for (const b of todo) {
            if (w.x > b.x + b.w || b.x > w.x + w.w || w.y > b.y + b.h || b.y > w.y + w.h) continue;
            todo.delete(b);
            parts.push(b);
            for (const [p, q] of [
              [w, b],
              [b, w],
            ]) {
              const vertical = p.h > p.w;
              const along = vertical ? p.y + p.h / 2 - q.y - q.h / 2 : q.x + q.w / 2 - p.x - p.w / 2;
              if (Math.abs(along) >= (vertical ? p.h : p.w) / 2 - (vertical ? q.h : q.w) / 2 - 0.01)
                joints.set(p, (joints.get(p) ?? 0) | (along > 0 ? 2 : 1));
            }
          }
        groups.push(parts);
      }
    }
    const visible = new Set<string>();
    for (const parts of groups) {
      if (
        !parts.some((w) => w.x < x + 760 && w.y < y + h + 160 && w.x + w.w > x - 160 && w.y + w.h > y - 160)
      )
        continue;
      const key = parts.map((w) => [w.x, w.y, w.w, w.h].join(',')).join('/');
      visible.add(key);
      if (models.has(key)) continue;
      const shape = outline(parts);
      const layers = [
        [0, 23, 0.8, -0.8],
        [28, 6, 0.96, -2.1],
        [26.9, 1.2, 0.29, -0.65],
        [23, 4, 0.25, -2.4],
      ];
      const meshes = layers.map(([z, height, bevel, inset], i) => {
        const geo = new T.ExtrudeGeometry(shape, {
          depth: height - 2 * bevel,
          bevelThickness: bevel,
          bevelSize: bevel,
          bevelOffset: inset,
          bevelSegments: 1,
        }).translate(0, 0, z + bevel);
        if (i === 1) {
          const pos = geo.attributes.position;
          const tint = new Float32Array(pos.count);
          for (let k = 0; k < pos.count; k++) tint[k] = warmth(pos.getX(k), -pos.getY(k));
          geo.setAttribute('woodAmount', new T.BufferAttribute(tint, 1));
        }
        const mesh = new T.Mesh(geo, materials[i]);
        mesh.castShadow = i === 0;
        mesh.receiveShadow = i === 1;
        scene.add(mesh);
        return mesh;
      });
      models.set(key, meshes);
    }
    for (const [key, meshes] of models) {
      if (visible.has(key)) continue;
      for (const m of meshes) {
        scene.remove(m);
        m.geometry.dispose();
      }
      models.delete(key);
    }
  }
  return {
    update,
    joints,
    dispose() {
      for (const meshes of models.values()) for (const m of meshes) m.geometry.dispose();
    },
  };
}
