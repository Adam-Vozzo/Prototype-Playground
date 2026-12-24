import * as T from 'three';
import { fabric, turn } from './paint';

export type P = [number, number, number];
type Surface = { pos: number[]; rgb: number[]; uv: number[]; index: number[] };
// A small scenery builder. All static faces sharing a texture are drawn together.
export class Forms {
  private faces = new Map<string | T.Texture, Surface>();
  private swatch = new Map<number, T.Color>();
  private surface(map: string | T.Texture) {
    let a = this.faces.get(map);
    if (!a) {
      a = { pos: [], rgb: [], uv: [], index: [] };
      this.faces.set(map, a);
    }
    return a;
  }
  face(pts: P[], col: number, map: string | T.Texture = '', shade = 1, repeat?: [number, number], ramp?: number) {
    const f = this.surface(map),
      first = f.pos.length / 3;
    let ink = this.swatch.get(col);
    if (!ink) {
      ink = new T.Color(col);
      this.swatch.set(col, ink);
    }
    const size = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    const w = repeat ? repeat[0] : typeof map === 'string' && map ? size(pts[0], pts[1]) / 2 : 1;
    const h = repeat ? repeat[1] : typeof map === 'string' && map ? size(pts[1], pts[2]) / 2 : 1;
    pts.forEach(([x, y, z], i) => {
      const l = shade * (i < 2 ? (ramp ?? 1) : 1);
      f.pos.push(x, y, z);
      f.rgb.push(ink.r * l, ink.g * l, ink.b * l);
      f.uv.push(i === 2 && pts.length === 3 ? w * 0.5 : i === 1 || i === 2 ? w : 0, i < 2 ? 0 : h);
      if (i >= 2) f.index.push(first, first + i - 1, first + i);
    });
  }
  wall(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    color: number,
    map: string | T.Texture = '',
    shade = 1,
  ) {
    this.face(
      [
        [x - w / 2, y, z],
        [x + w / 2, y, z],
        [x + w / 2, y + h, z],
        [x - w / 2, y + h, z],
      ],
      color,
      map,
      shade,
    );
  }
  floor(x: number, y: number, z: number, w: number, d: number, col: number, map: string | T.Texture = '') {
    this.face(
      [
        [x - w / 2, y, z + d / 2],
        [x + w / 2, y, z + d / 2],
        [x + w / 2, y, z - d / 2],
        [x - w / 2, y, z - d / 2],
      ],
      col,
      map,
    );
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: number, map = '', yaw = 0) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const ring = (Y: number) =>
      [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(([a, b]): P => [x + (a * w * c + b * d * s) * 0.5, Y, z + (b * d * c - a * w * s) * 0.5]);
    const lo = ring(y),
      hi = ring(y + h);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.face(
        [lo[i], lo[j], hi[j], hi[i]],
        col,
        map,
        [0.92, 0.57, 0.45, 0.7][i],
        undefined,
        h > 0.6 ? 0.69 : 0.89,
      );
    }
    this.face(hi, col, map, 1.25);
    this.face(lo, col, map, 0.38);
  }
  lathe(
    x: number,
    y: number,
    z: number,
    rows: number[][],
    color: number,
    n = 10,
    map = '',
    depth = 1,
    closed = true,
  ) {
    let ring: P[] = [];
    rows.forEach(([level, r, col = color, light = 1], k) => {
      const next = Array.from({ length: n }, (_, i): P => [
        x + r * Math.sin(((i + 0.5) * turn) / n),
        y + level,
        z + r * depth * Math.cos(((i + 0.5) * turn) / n),
      ]);
      if (!k) {
        if (closed) this.face(next, col, '', 0.4);
      } else
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          this.face(
            [ring[i], ring[j], next[j], next[i]],
            col,
            map,
            light * (0.84 + 0.26 * Math.cos(((i + 2) * turn) / n)),
            undefined,
            0.84,
          );
        }
      if (closed && k === rows.length - 1) this.face(next, col, '', 1.24);
      ring = next;
    });
  }
  bar(p: P, q: P, r: number, col: number, r2 = r, n = 6) {
    const a = new T.Vector3(...p),
      b = new T.Vector3(...q),
      v = b.clone().sub(a).normalize();
    const side = v
      .clone()
      .cross(Math.abs(v.y) > 0.91 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0))
      .normalize();
    const up = side.clone().cross(v);
    const loop = (base: T.Vector3, radius: number) =>
      Array.from(
        { length: n },
        (_, i) =>
          base
            .clone()
            .addScaledVector(side, radius * Math.cos((turn * i) / n))
            .addScaledVector(up, radius * Math.sin((turn * i) / n))
            .toArray() as P,
      );
    const start = loop(a, r),
      end = loop(b, r2);
    for (let i = 0; i < n; i++) {
      let j = (i + 1) % n;
      this.face([start[i], start[j], end[j], end[i]], col, '', 0.84 + 0.33 * Math.cos((turn * i) / n));
    }
    this.face(end, col);
  }
  finish(parent: T.Object3D) {
    for (const [map, data] of this.faces) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(data.pos, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2));
      geo.setAttribute('color', new T.Float32BufferAttribute(data.rgb, 3));
      geo.setIndex(data.index);
      const tex = typeof map === 'string' ? (map ? fabric(map) : null) : map;
      const mat = new T.MeshBasicMaterial({
        vertexColors: true,
        map: tex,
        side: T.DoubleSide,
        alphaTest: tex?.userData.soft ? 0.005 : 0.34,
        transparent: !!tex?.userData.soft,
        depthWrite: !tex?.userData.soft,
      });
      parent.add(new T.Mesh(geo, mat));
    }
    this.faces.clear();
  }
}
