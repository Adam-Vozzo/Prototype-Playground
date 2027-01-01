import * as T from 'three';
import type { Link } from '../layout/index.ts';

// Linear light on the brightest face, before occlusion, rain and fog.
// The fourth component selects metal, concrete, cable, a lamp or a beacon.
export type Finish = readonly [number, number, number, number];
export const stone: Finish = [.049, .057, .066, 1];
export const grout: Finish = [.025, .029, .036, 1];
export const coal: Finish = [.009, .014, .021, 0];
export const iron: Finish = [.032, .047, .061, 0];
export const zinc: Finish = [.095, .132, .158, 0];
export const pearl: Finish = [.32, .45, .53, 0];
export const sodium: Finish = [2.8, .91, .22, 3];
export const white: Finish = [1.24, 1.92, 2.22, 3];
export const red: Finish = [5.4, .17, .038, 4];
export const sides = [-1, 1] as const;
export const box = 0, bevel = 1, round = 2;
export const stride = 24;
const up = new T.Vector3(0, 1, 0);

type V = T.Vector3;
type End = { p: V; u: V; v: V; gain: number };
type Pile = { bounds: T.Box3; runs: number[][] };
export type Bundle = { centre: V; radius: number; runs: Float32Array[] };

// An end is an oriented cross section. Keep both sections independent so
// curved girders meet on a mitre and the cuts on raked columns stay level.
function bounds(b: T.Box3, { p, u, v }: End) {
  const x = Math.abs(u.x) + Math.abs(v.x);
  const y = Math.abs(u.y) + Math.abs(v.y);
  const z = Math.abs(u.z) + Math.abs(v.z);
  b.min.x = Math.min(b.min.x, p.x - x);
  b.min.y = Math.min(b.min.y, p.y - y);
  b.min.z = Math.min(b.min.z, p.z - z);
  b.max.x = Math.max(b.max.x, p.x + x);
  b.max.y = Math.max(b.max.y, p.y + y);
  b.max.z = Math.max(b.max.z, p.z + z);
}

export class Stock {
  private piles = new Map<number, Pile>();

  join(a: End, b: End, paint: Finish, shape = box, detail = 0) {
    const key = Math.floor((a.p.x + b.p.x) / 224) * 2048 + Math.floor((a.p.z + b.p.z) / 224);
    let pile = this.piles.get(key);
    if (!pile) {
      pile = { bounds: new T.Box3(), runs: [] };
      this.piles.set(key, pile);
    }
    bounds(pile.bounds, a);
    bounds(pile.bounds, b);
    const run = pile.runs[shape * 3 + detail] ??= [];
    run.push(a.p.x, a.p.y, a.p.z, a.gain, b.p.x, b.p.y, b.p.z, b.gain,
      a.u.x, a.u.y, a.u.z, b.u.x, b.u.y, b.u.z,
      a.v.x, a.v.y, a.v.z, b.v.x, b.v.y, b.v.z,
      paint[0], paint[1], paint[2], paint[3]);
  }

  // Straight chord of arbitrary section. Never sweep a stay along the road.
  beam(a: V, b: V, width: number, depth: number, paint: Finish,
       detail = 0, shape = box, gain = 1, endGain = gain, scale = 1) {
    const line = b.clone().sub(a).normalize();
    const u = new T.Vector3(-line.z, 0, line.x);
    if (u.lengthSq() < .000001) u.set(1, 0, 0);
    u.normalize().multiplyScalar(width * .5);
    const v = new T.Vector3().crossVectors(line, u).normalize().multiplyScalar(depth * .5);
    this.join({ p: a, u, v, gain },
      { p: b, u: u.clone().multiplyScalar(scale), v: v.clone().multiplyScalar(scale), gain: endGain },
      paint, shape, detail);
  }

  finish() {
    const bundles: Bundle[] = [];
    for (const [key, pile] of this.piles) {
      const sphere = pile.bounds.getBoundingSphere(new T.Sphere());
      bundles.push({ centre: sphere.center, radius: sphere.radius,
        runs: pile.runs.map(values => new Float32Array(values)) });
      this.piles.delete(key);
    }
    return bundles;
  }
}

// Longitudinal coordinates follow traffic. The y axis of an erected
// column is plumb even on the long climb out of Lantern Strait.
export class Station {
  p: V;
  r: V;
  f: V;
  half: number;

  stock: Stock;

  constructor(stock: Stock, link: Link, s: number) {
    this.stock = stock;
    const frame = link.frame(s);
    this.p = frame.p;
    this.r = frame.r;
    this.f = frame.f.setY(0).normalize();
    this.half = link.half(s);
  }

  at(x: number, y: number, z = 0) {
    const p = this.p.clone().addScaledVector(this.r, x).addScaledVector(this.f, z);
    p.y += y;
    return p;
  }

  section(x: number, y: number, width: number, height: number, gain = 1): End {
    // Cross sections advance with traffic. Right x down points forward,
    // while right x forward on a column points up. Both wind outwards.
    return { p: this.at(x, y), u: this.r.clone().multiplyScalar(width * .5),
      v: up.clone().multiplyScalar(-height * .5), gain };
  }

  course(x: number, y: number, width: number, depth: number, gain = 1, z = 0): End {
    return { p: this.at(x, y, z), u: this.r.clone().multiplyScalar(width * .5),
      v: this.f.clone().multiplyScalar(depth * .5), gain };
  }

  block(x: number, y: number, z: number, width: number, height: number, depth: number,
        paint: Finish, detail = 0, shape = box, gain = 1) {
    const a = this.course(x, y - height * .5, width, depth, gain, z);
    this.stock.join(a, { ...a, p: this.at(x, y + height * .5, z) }, paint, shape, detail);
  }
}
