import * as T from 'three';

export type Point = [number, number, number];
const up = new T.Vector3(0, 1, 0);
const paint = new T.Color();

// All of a section's individual facets share a vertex-colour draw call.
export class Batch {
  private positions: number[] = [];
  private colors: number[] = [];

  // Share shading across sewn rings, without welding vertices at the same
  // coordinates. A fresh loop, flat cap or a cut edge keeps its own normal.
  // This also leaves triangle order intact for projected UVs and skinning.
  private stitching?: Map<Point, number[]>;
  private readonly round: boolean;

  constructor(round = false) {
    this.round = round;
  }

  tri(a: Point, b: Point, c: Point, color: number, light = 1) {
    this.positions.push(...a, ...b, ...c);
    paint.setHex(color).multiplyScalar(light);
    for (let i = 0; i < 3; i++) this.colors.push(paint.r, paint.g, paint.b);
  }
  quad(a: Point, b: Point, c: Point, d: Point, color: number, light = 1) {
    this.tri(a, b, c, color, light);
    this.tri(a, c, d, color, light);
  }
  smoothQuad(a: Point, b: Point, c: Point, d: Point, color: number, light = 1) {
    const seams = (this.stitching ??= new Map());
    let i = this.positions.length / 3;
    for (const p of [a, b, c, a, c, d]) {
      const group = seams.get(p);
      if (group) group.push(i);
      else seams.set(p, [i]);
      i++;
    }
    this.quad(a, b, c, d, color, light);
  }
  // Rings are ordered bottom to top. Vertex zero is the front of a ring.
  join(a: Point[], b: Point[], color: number, light = 1, facets = 0) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      if (this.round && a.length >= 6) {
        this.smoothQuad(a[i], a[j], b[j], b[i], color, light);
        continue;
      }
      const tint = light * (1 + facets * Math.sin(17 * i));
      this.quad(a[i], a[j], b[j], b[i], color, tint);
    }
  }
  cap(ring: Point[], color: number, top: boolean, light = 1) {
    for (let i = 2; i < ring.length; i++) {
      this.tri(ring[0], ring[top ? i - 1 : i], ring[top ? i : i - 1], color, light);
    }
  }
  beam(a: Point, b: Point, base: number, tip: number, color: number, n = 6, light = 1) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const rot = new T.Quaternion().setFromUnitVectors(up, v);
    const circle = (p: Point, r: number) =>
      Array.from({ length: n }, (_, i) => {
        const u = (2 * Math.PI * (i + 0.5)) / n;
        const pt = new T.Vector3(Math.sin(u) * r, 0, Math.cos(u) * r).applyQuaternion(rot);
        return [p[0] + pt.x, p[1] + pt.y, p[2] + pt.z] as Point;
      });
    const lo = circle(a, base),
      hi = circle(b, tip);
    this.join(lo, hi, color, light, 0.08);
    this.cap(lo, color, false, light);
    this.cap(hi, color, true, light);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, turn = 0) {
    const ring = (end: number) =>
      [0, 1, 2, 3].map((i) => {
        const u = ((i === 0 || i === 3 ? -1 : 1) * w) / 2,
          v = ((i < 2 ? 1 : -1) * d) / 2;
        return [
          x + u * Math.cos(turn) + v * Math.sin(turn),
          y + (end * h) / 2,
          z - u * Math.sin(turn) + v * Math.cos(turn),
        ] as Point;
      });
    const lo = ring(-1),
      hi = ring(1);
    this.join(lo, hi, color);
    this.cap(lo, color, false);
    this.cap(hi, color, true);
  }
  rock(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    turn = 0,
    light = 1,
    top = color,
  ) {
    const ring = (dy: number, scale: number, offset: number) =>
      [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const a = turn + i * 0.8976;
        const r = scale * (1 + 0.14 * Math.sin(i * 7 + turn * 3));
        return [
          x + w * (r * Math.sin(a) + offset),
          y + h * (dy + 0.085 * Math.cos(i * 4 + turn)),
          z + d * (r * Math.cos(a) + 0.4 * offset),
        ] as Point;
      });
    const lo = ring(-0.45, 0.8, -0.04),
      mid = ring(0.2, 1, 0),
      hi = ring(0.8, 0.67, 0.1);
    this.join(lo, mid, color, 0.74 * light, 0.15);
    this.join(mid, hi, color, light, 0.19);
    this.cap(hi, top, true, light);
  }
  finish(unlit = false) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geo.computeVertexNormals();
    if (this.stitching) {
      const n = geo.getAttribute('normal');
      const avg = new T.Vector3(),
        source = new T.Vector3();
      for (const group of this.stitching.values()) {
        avg.set(0, 0, 0);
        for (const i of group) avg.add(source.fromBufferAttribute(n, i));
        if (avg.lengthSq() < 1e-8) continue;
        avg.normalize();
        for (const i of group) n.setXYZ(i, avg.x, avg.y, avg.z);
      }
    }
    const options = { vertexColors: true, side: T.DoubleSide };
    const mesh = new T.Mesh(geo, unlit ? new T.MeshBasicMaterial(options) : new T.MeshLambertMaterial(options));
    mesh.castShadow = mesh.receiveShadow = !unlit;
    return mesh;
  }
}

// Branching stone carvings and the diamond mark of the hearth.
export function sigil(g: Batch, x: number, y: number, z: number, size: number, color: number, variant = 0) {
  const line = (a: number, b: number, c: number, d: number) => {
    g.beam([x + a * size, y + b * size, z], [x + c * size, y + d * size, z], 0.045 * size, 0.045 * size, color, 5);
  };
  line(0, -0.58, 0, 0.52);
  for (const side of [-1, 1]) {
    if (variant !== 1) {
      line(0, 0.53, side * 0.28, 0.09);
      line(side * 0.28, 0.09, 0, -0.28);
    }
    line(0, -0.55, side * 0.42, variant === 1 ? 0.12 : -0.05);
    if (variant === 1) line(0, -0.12, side * 0.27, 0.33);
  }
}
