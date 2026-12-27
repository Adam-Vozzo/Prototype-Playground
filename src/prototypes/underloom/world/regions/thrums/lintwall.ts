/** A wall of lint: soft, packed, and in the way until somebody comes through it at speed. The lock of the running stitch. */
import * as T from 'three';
import type { Coat } from '../../../areas/mason';
import type { Mark, Room } from '../../types';

type P3 = [number, number, number];
/** What a wall is stuffed with, worked out and not yet built. */
export interface Lint {
  quads: { p: P3[]; n: P3[]; t: number[]; uv: [number, number][] }[];
  hairs: [x: number, y: number, z: number, size: number, yaw: number, tint: number][];
}
function* stuffing(r: Room, w: number, h: number, made: Lint) {
  // Stuffed: tufts of it stand out on every side, over the top and round the ends, and no two are of the same coat.
  const tuft = (x: number, y: number, z: number, way: [number, number, number], q: number, deep: number) => {
    const n = new T.Vector3(...way).normalize(),
      u = new T.Vector3(0, 1, 0).cross(n).lengthSq() < 0.01 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0).cross(n).normalize(),
      v = n.clone().cross(u),
      own = [0xead0ba, 0xdcc0ac, 0xd8b6aa, 0xf0deca, 0xcab4b0][Math.floor(r.rand() * 5)],
      tint = new T.Color(own),
      [turn, odd] = [r.rand() * 6, r.rand() * 9],
      far = (a: number) => q * (1 + 0.08 * Math.sin(a * 2 + odd) + 0.05 * Math.sin(a * 3 + odd * 2)),
      at = (i: number, j: number) => {
        const [a, up] = [(i / 13) * Math.PI * 2, (j / 4) * (Math.PI / 2)],
          [flat, high] = [Math.cos(up) * far(a), Math.sin(up)],
          // Across it and along it, as its hairs lie: they bend over with it.
          [across, along] = [Math.cos(a + turn) * flat, Math.sin(a + turn) * flat],
          p = new T.Vector3(x, y, z).addScaledVector(u, Math.cos(a) * flat * 1.15).addScaledVector(v, Math.sin(a) * flat).addScaledVector(n, high * deep - 0.06),
          // Dark where it goes in, and here and there along a parting.
          k = (0.4 + 0.6 * Math.min(1, high * 1.4)) * (0.9 + 0.1 * Math.sin(across * 7 + along * 2 + odd));
        return { p: [p.x, Math.max(0.01, p.y), p.z] as [number, number, number], n: n.clone().multiplyScalar(0.35 + high).addScaledVector(u, Math.cos(a) * Math.cos(up)).addScaledVector(v, Math.sin(a) * Math.cos(up)).normalize().toArray() as [number, number, number], t: tint.clone().multiplyScalar(k).getHex(), uv: [across * 0.55 + Math.sin(along * 2.2) * 0.12 + odd, along * 0.4 + odd] as [number, number] };
      };
    const ring = Array.from({ length: 14 }, (_, i) => Array.from({ length: 5 }, (_, j) => at(i, j)));
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 4; j++) {
        const four = [ring[i][j], ring[i + 1][j], ring[i + 1][j + 1], ring[i][j + 1]];
        made.quads.push({ p: four.map((f) => f.p), n: four.map((f) => f.n), t: four.map((f) => f.t), uv: four.map((f) => f.uv) });
      }
    return own;
  };
  // Hairs off every one of them, or it would be a wall of stones.
  const hair = (x: number, y: number, z: number, s: number, yaw: number, tint: number) => made.hairs.push([x, y, z, s, yaw, tint]);
  const [nx, ny] = [Math.round(w / 0.95), Math.round(h / 0.85)],
    some = (k: number) => (r.rand() - 0.5) * k;
  for (const s of [-1, 1])
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const [x, y, q] = [((i + 0.5 + (j % 2 ? 0.25 : -0.25)) / nx - 0.5) * w * 0.94 + some(0.24), ((j + 0.5) / ny) * h + some(0.2), 0.62 + r.rand() * 0.2];
        const own = tuft(x, y, s * 0.38, [some(0.5), some(0.4), s], q, 0.42 + r.rand() * 0.2);
        // From behind its upper rim, so that they stand up between it and the next.
        for (const k of [-0.42, 0.42]) hair(x + k * q, y + q * 0.36, s * (0.62 + r.rand() * 0.08), 0.46 + r.rand() * 0.16, some(0.7), own);
        yield;
      }
  for (const s of [-1, 1])
    for (let j = 0; j < ny; j++) {
      const y = ((j + 0.5) / ny) * h + some(0.2);
      const own = tuft(s * (w / 2 - 0.34), y, some(0.1), [s, some(0.4), some(0.3)], 0.5 + r.rand() * 0.08, 0.5 + r.rand() * 0.1);
      hair(s * (w / 2 + 0.12), y + 0.25, some(0.2), 0.45 + r.rand() * 0.15, Math.PI / 2 + some(0.6), own);
      hair(s * (w / 2 + 0.05), y - 0.05, some(0.3), 0.4 + r.rand() * 0.15, some(0.5), own);
      yield;
    }
  for (let i = 0; i < nx; i++) {
    const x = ((i + 0.5) / nx - 0.5) * w * 0.94 + some(0.2);
    const own = tuft(x, h - 0.1, some(0.16), [some(0.4), 1, some(0.4)], 0.5 + r.rand() * 0.12, 0.36 + r.rand() * 0.16);
    for (const z of [-0.3, 0.3]) hair(x + some(0.3), h + 0.12, z, 0.5 + r.rand() * 0.2, some(0.6), own);
    yield;
  }
}
/** The stuffing a few tufts at a time, for a room that is made while somebody walks next door: a wall of 5 by 3.6 at once held the game up for 20 ms. */
export async function stuffed(r: Room, w: number, h: number): Promise<Lint> {
  const made: Lint = { quads: [], hairs: [] };
  for (const _ of stuffing(r, w, h, made)) await r.breath();
  return made;
}

/** Stands with its foot at the mark, across the way the mark looks. `id`: its place in the save. `burst` runs when it goes, or at once if it has gone. `made`: from `stuffed`. */
export function lintWall(r: Room, id: string, mark: Mark, w: number, h: number, burst?: () => void, made: Lint = { quads: [], hairs: [] }) {
  if (r.get('burst:' + id)) return burst?.();
  if (!made.quads.length) for (const _ of stuffing(r, w, h, made));
  const { game: g } = r,
    o = r.p(0, 0, 0),
    at = mark.at,
    n = new T.Vector3(Math.sin(mark.yaw), 0, Math.cos(mark.yaw)),
    part = r.m.part(() => {
      const c: Coat = { tex: 'roving', tint: 0xb89080, solid: false, cell: 99 };
      r.m.clip(0, 0, 0, w, h, 0.9, 'cloth');
      r.m.box(0, 0, 0, w - 0.3, h - 0.2, 0.7, { ...c, tint: 0x8c6860 }, 'b');
      for (const { p, n, t, uv } of made.quads) r.m.quad(p[0], p[1], p[2], p[3], c, uv, { nor: n, tint: t });
      for (const [x, y, z, s, yaw, tint] of made.hairs) r.m.card(x, y, z, s * 2.4, s, yaw, { tex: 'fluff', tint, solid: false, cell: 99 });
    }, true);
  r.m.place(part, at.x - o.x, at.y - o.y, at.z - o.z, mark.yaw);
  let give = 0,
    gone = false,
    said = 0;
  r.every((dt) => {
    if (gone) return;
    const p = g.player,
      d = p.pos.clone().sub(at),
      deep = Math.abs(d.dot(n)),
      side = Math.abs(d.x * n.z - d.z * n.x);
    said -= dt;
    const close = deep < 1.75 && side < w / 2 + 0.2 && d.y > -1 && d.y < h,
      into = -p.vel.dot(n) * Math.sign(d.dot(n));
    // Before they touch: a dash that meets something solid is over in that step.
    if (close && into > 2 && (p.move === 'dash' || p.move === 'slide')) {
      gone = true;
      r.set('burst:' + id);
      if (part.mover) g.solids.removeMover(part.mover);
      part.node.removeFromParent();
      const mid = at.clone().setY(at.y + h * 0.45);
      g.fx.burst('lint', mid, { count: 60, speed: 7, dir: p.vel.clone().normalize(), color: 0xe6dfc6 });
      g.fx.burst('dust', mid, { count: 26, speed: 4 });
      g.shake(0.45);
      g.sound.play('lint.burst', mid);
      g.hitstop(0.05);
      return burst?.();
    }
    // Walked into, it gives, and gives you back.
    const lean = close && deep < 1 && into > 0.5 ? 1 : 0;
    if (lean && said < 0) {
      said = 1.2;
      g.sound.play('lint.push', at);
      g.fx.burst('lint', p.pos.clone().setY(p.pos.y + 0.8), { count: 5, color: 0xe6dfc6 });
    }
    give += (lean - give) * Math.min(1, dt * 9);
    part.node.scale.z = 1 - give * 0.16;
  });
}
