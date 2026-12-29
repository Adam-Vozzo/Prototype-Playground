/**
 * The Hem: where one comes into Mothwood. The last wardrobe before the wood. Coats hang from the curtain pole down into the haze, each as tall as a
 * house, and the way out goes in at the front of the first one and out at its back. Everything is one plain cloth in one family of dusk; the
 * striped lining of that first coat is the only thing that isn't. The sun stands behind the south side, and comes in where it has been eaten.
 */
import { blend, coat, drapes, eaten, gather, laid, outside, plate, steps, stitching, WOOL, type Hole } from './coats';
import { k, land, mix, mothball, outdoors, post, smooth, swell, track, type Coat, type Mason, type P, type ShapeKit } from './wood';

/** Where the pole is (world/frame.ts draws it): along the room at this height and this far south. */
const POLE = { y: 14, z: 9 };
const DUSK = 0x767ad6,
  DEEP = 0x43427e,
  PEARL = 0xf6ecdc,
  FELT = 0x7c6f98,
  WORN = 0xbcaec4,
  DAY = 0xfff2dc;
const lining: Coat = { tex: 'paper', tint: 0xf4487e, glow: 0.16 },
  quiet: Coat = { tex: WOOL, tint: 0x8d7fa6 };
/** Holes in the south side, in metres along it (west is to the right) and up. The sun comes through the first three on to the way. */
const SOUTH: Hole[] = [
  { u: 2.7, v: 7, r: 1.3 },
  { u: 9.1, v: 22.6, r: 1.7 },
  { u: 13, v: 12.6, r: 1.25 },
  { u: -3.2, v: 17.6, r: 1.1 },
  { u: -8.6, v: 20.4, r: 1.3 },
];
/** And in what is drawn over the whole room: [x, z, r]. */
const ROOF: Hole[] = [
  { u: -6.6, v: -5.4, r: 1.3 },
  { u: 5.6, v: 6.6, r: 1.2 },
  { u: -11.6, v: 5, r: 0.9 },
  { u: 7.4, v: -4, r: 0.8 },
  { u: -3.4, v: 10.8, r: 0.6 },
  { u: 11.6, v: 1.6, r: 0.55 },
  { u: 3.8, v: -10.4, r: 0.7 },
];
/** The sun behind the south side: how far along and how high it shows. */
const DISC = { u: 9, v: 14.5 };

export function coats(m: Mason, r: ShapeKit) {
  outdoors(r);
  const way = track([[16.4, 14, 0.3], [9.5, 13.9, -1], [4, 12.4, -7.6], [-3.6, 9.8, -8.8], [-7.6, 7.4, -3.6], [-3.2, 5, 0.4], [3.2, 3.2, 1.4], [6.8, 1.8, 4.8], [3.2, 0.9, 8.8], [-4, 0.35, 9], [-10, 0.1, 9.5], [-16.4, 0, 10.3]], 2.8),
    // In three pieces, so that the ground between two of its laps leans from one to the other and has no step in the middle.
    laps = [way.pts.slice(0, 27), way.pts.slice(26, 40), way.pts.slice(39)].map((p) => track(p, 2.8, false)),
    s = swell(r),
    lean = (x: number, z: number, from: number) => {
      let [sum, w] = [0, 0];
      for (const l of laps.slice(from)) {
        const q = l.at(x, z),
          k = 1 / (Math.max(0, q.off - 1.4) + 0.05) ** 2.4;
        sum += q.y * k;
        w += k;
      }
      return sum / w;
    },
    ground = (x: number, z: number) => {
      const near = Math.max(0, way.at(x, z).off - 1.4),
        off = Math.max(0, laps[0].at(x, z).off - 1.4),
        // South of the shelf one comes in on it drops away at once: from the door one is to see what hangs there, all of it.
        drop = smooth(0, 3.4, off) * smooth(-0.5, 5, x) * smooth(-8.6, -6.4, z - smooth(4, 9.5, x) * 7);
      return Math.max(0, mix(lean(x, z, 0), lean(x, z, 1), drop) + smooth(0, 3, near) * (s(x, z, 8) * 0.6 + (z < -8 ? 1.2 * smooth(-8, -11, z) : 0) + 0.35));
    };
  // Where the day comes in and lies on the ground.
  const pools: [x: number, z: number, r: number][] = ROOF.map((h) => [h.u, h.v, h.r * 1.5]),
    rays: P[] = SOUTH.slice(0, 3).map((h) => {
      let [x, y, z] = [-h.u, h.v, 13];
      for (let n = 0; n < 400 && y > ground(x, z) && z > -13; n++) (x += 0.62 * 0.1), (y -= 0.42 * 0.1), (z -= 0.66 * 0.1);
      pools.push([x, z, h.r * 1.5]);
      return [x, y, z];
    }),
    pool = (x: number, z: number) => pools.reduce((v, [X, Z, r]) => Math.max(v, smooth(r * 1.5, r * 0.45, Math.hypot(x - X, z - Z))), 0);
  // Felt underfoot, trodden pale where people go, dark in the hollows.
  land(m, r, ground, {
    step: 1,
    uv: 3.6,
    dry: true,
    coat: () => ({ tex: 'heather', solid: 'cloth', foot: 0 }),
    soft: (x, z, _y, lean) => {
      const on = smooth(3.2, 0.7, way.at(x, z).off),
        p = pool(x, z) * smooth(1.5, 0.7, lean);
      return { tint: blend(blend(blend(FELT, DEEP, 0.25 + smooth(0.3, 1.5, lean) * 0.6), WORN, on * 0.75), DAY, p * 0.7), glow: p * 0.26 };
    },
  });
  stitching(m, laid(r, ground, { step: 1 }), way.pts.filter((p) => Math.abs(p[0]) < 15.4), { side: 1.15, tint: 0xd896a6, loose: [9, 21.4, 36.5, 38.6, 47], cloth: blend(FELT, WORN, 0.55), free: (x, z) => Math.abs(z) < 13.4 && x < 14.6 });

  /* What is round it. */
  const high = (_x: number, y: number) => blend(0x3a3678, 0xc6bcec, smooth(1, 25, y) ** 1.4),
    // Thin at the top, with the day behind it: whatever stands in front of it stands dark.
    thin = (_x: number, y: number) => 0.06 + 0.4 * smooth(5, 24, y),
    cord = { tex: 'corduroy', uv: 2.2 } as const,
    back: Coat = { tex: 'plain', tint: 0x2c2c48, solid: 'cloth', cell: 9 };
  drapes(m, r, 'n', { ...cord, top: 27, tint: high, glow: thin, over: ground, behind: back, deep: 0.7, every: 0.75, nibbles: [[-6.4, 15.4, 0.34], [-5.7, 16.6, 0.2], [-7.1, 17.2, 0.16], [2.6, 19.4, 0.4], [3.5, 18.2, 0.2], [8.8, 21.4, 0.3], [0.2, 21, 0.18]] });
  drapes(m, r, 'w', { ...cord, top: 27, tint: high, glow: thin, over: ground, behind: back, deep: 0.6, every: 0.75, nibbles: [[-3, 9.4, 0.36], [-2.1, 10.6, 0.2], [-3.8, 11.4, 0.17], [-6.4, 13.6, 0.26], [1.6, 14.4, 0.3], [-9.6, 8.6, 0.2]] });
  drapes(m, r, 'e', { ...cord, top: 27, tint: high, glow: (_x, y) => 0.03 + 0.25 * smooth(5, 24, y), over: ground, behind: back, deep: 0.6, every: 0.75 });
  const through = (u: number, v: number) => {
    const d = Math.hypot((u - DISC.u) * 0.9, v - DISC.v);
    return (0.7 * Math.exp(-((d / 4) ** 2)) + 0.75 * Math.exp(-((d / 10) ** 2)) + 0.16) * smooth(-1, 8, v);
  };
  drapes(m, r, 's', {
    top: 27,
    over: ground,
    deep: 0.55,
    every: 0.95,
    rows: 1.6,
    holes: SOUTH,
    glow: (_u, v) => mix(0.3, 0.85, smooth(0, 9, v)),
    tint: (u, v) => blend(blend(0x4846a6, 0xb4a4d4, through(u, v) * 1.5), PEARL, through(u, v) * 1.15 - 0.2),
    nibbles: [[6.2, 18.8, 0.42], [6.9, 17.6, 0.24], [11.8, 17.4, 0.34], [0.6, 21.6, 0.4], [-0.2, 12.4, 0.36], [0.5, 11.2, 0.2], [-5.6, 9.4, 0.3]],
  });
  // From the bridge outside one sees under the sill of the door.
  m.quad([15.9, 6, 7], [15.9, 6, -7], [15.9, 13.7, -7], [15.9, 13.7, 7], { tex: WOOL, tint: DEEP, solid: false, cell: 3 });
  // And the day itself outside, for whoever looks out by a hole. It stops no light.
  const day = (tint: number, glow: number): Coat => ({ tex: 'plain', tint, glow, solid: false, cell: 99 });
  r.wall('s', day(PEARL, 1.5), { thick: 0.06 });
  r.ceiling(day(0xe8e4fa, 1.3), { y: 27.9 });
  // Over all of it, drawn up between the trunks.
  const trunks: [x: number, z: number, waist: number, crown: number][] = [[0.5, -4.65, 0.88, 4.3], [8.6, -10.4, 0.8, 3], [-13, 2.4, 0.85, 2.6], [10.6, 11.8, 0.7, 2.1]],
    roof = (x: number, z: number) => 26.6 - trunks.reduce((a, [X, Z, , w]) => a + 2 * Math.exp(-(((x - X) ** 2 + (z - Z) ** 2) / (w * w))), 0) + 0.45 * Math.sin(x * 0.9 + z * 0.4) * Math.sin(z * 0.7 - x * 0.2);
  eaten(
    m,
    steps(-15.7, 15.7, 1.5),
    steps(-13.7, 13.7, 1.5),
    (x, z) => [x, roof(x, z), z],
    (x, z) => outside(ROOF, x, z),
    (x, z, near) => {
      const lit = 0.16 + 0.3 * smooth(14, -8, Math.hypot(x + 9, z - 13)) + 0.3 * Math.exp(-Math.max(0, near) / 0.9);
      return { tex: WOOL, tint: blend(DUSK, 0xc8c0d8, lit), glow: lit * 0.8, solid: 'cloth', cell: 99 };
    },
  );
  for (const [x, z, waist, crown] of trunks) gather(m, x, ground(x, z) - 0.4, z, roof(x, z) + 0.3, waist, { crown, foot: 2.3, over: ground, tex: 'chalkstripe', uv: 2.6, tint: (t) => blend(0x4a4270, DUSK, smooth(0.15, 1, t)), glow: (t) => 0.3 * smooth(0.6, 1, t) });

  /* The coats. */
  // A second rail across the end of the wardrobe, high enough to clear the path under the sleeves.
  // At the door it is at eye level. From below you can see the soles of the cuffs.
  const rail = { tex: 'blackoak', tint: 0x956850, uv: 2.1, solid: 'wood' } as const;
  m.bar([-6.4, 20.8, -13.62], [-6.4, 20.8, 13.62], 0.42, rail, 14);
  for (const z of [-12.65, 11.9]) {
    m.bar([-6.4, 20.8, z - 0.28], [-6.4, 20.8, z + 0.28], 0.54, { ...rail, tint: 0x694856 }, 14);
    m.bar([-6.4, 21.24, z], [-6.4, roof(-6.4, z) + 0.1, z], 0.13, { ...rail, tex: 'twist' }, 8);
  }
  coat(m, -6.4, 9.4, 0.45, 20.8, { yaw: 1.49, size: 1.17, open: 0.32, sway: 0.2, tint: 0x5e698e, trim: 0xc1aec0, tex: 'chalkstripe', uv: 2.8, lining: quiet, pocket: 1, nibbles: 2, thin: (t) => 0.18 + 0.25 * t });
  coat(m, -6.4, 13.8, -7.35, 20.8, { yaw: 1.95, size: 0.68, open: 0.5, sway: -0.2, tint: 0x936778, trim: 0xe8aea4, tex: 'corduroy', uv: 2.3, lining: quiet, nibbles: 1 });
  m.lamp(-1.8, 16, 1.2, 0xffdcc1, 14, 4.7);
  const loud = -4;
  // The one to go through: herringbone, and that lining.
  coat(m, loud, 0.62, POLE.z, POLE.y, { yaw: Math.PI / 2, tint: 0x46467e, trim: 0x8484b8, tex: 'herringbone', uv: 2.4, lining, over: ground, vent: 1.15, belt: 0.5, sway: 0.3, thin: (t, a) => 0.3 * smooth(0.5, 1, a) * smooth(0.95, 0.5, t), nibbles: 3, drag: { s: 1, to: [loud - 0.3, ground(loud - 0.3, 5), 5] } });
  // One at the end of the pole, turned to the room, over the door.
  coat(m, -13.1, 5.8, POLE.z - 0.2, POLE.y, { yaw: Math.PI - 0.25, tint: 0x6a5470, trim: 0x8a7090, tex: 'chalkstripe', uv: 2.4, lining: quiet, open: 1.2, sway: -0.2, nibbles: 1, size: 0.85, wide: 2.3 });
  // And a child's, all buttoned up but for the button that has come off.
  // It has been let down on a cord, so that from the way one sees all of it.
  const small = [9.4, 8.7] as const;
  coat(m, small[0], ground(...small) + 0.5, small[1], POLE.y, { yaw: -Math.PI * 0.75, tint: 0x669aa0, trim: 0x88b8b4, tex: 'corduroy', uv: 1.8, lining: quiet, size: 0.62, open: 0.24, wide: 1.95, drop: 14 - 2.1 - ground(...small) - 0.5 - 5, pocket: -1, lost: 1, nibbles: 2, drag: { s: 1, to: [7.6, ground(7.6, 11), 11] } });

  /* Light. */
  // A lamp hangs in the coat where a heart would be.
  k.lanternPost(m, r, loud + 0.3, 11, POLE.z, { kind: 'hang', drop: 4.6, reach: 13, power: 2.1 });
  post(m, r, -9.6, ground(-9.6, -6.6), -6.6, { h: 2.9, reach: 15, power: 2.6 });
  // One where the way turns, for whoever comes down and doesn't see where to.
  post(m, r, 9.2, ground(9.2, 5.4), 5.4, { h: 2.9, reach: 17, power: 3 });
  post(m, r, -13.6, ground(-13.6, 7), 7, { h: 2.6, cold: true });
  // Day straight down through the roof.
  for (const [i, h] of ROOF.entries()) if (i < 2) for (const e of [-0.6, 0.6]) m.lamp(h.u + e, 66, h.v, 0xdfe2f4, 150, 3.2);
  for (const h of ROOF.slice(0, 2)) r.mark('fall', h.u, ground(h.u, h.v), h.v);
  for (const p of rays) r.mark('ray', ...p);
  // And what gets in by the doors.
  m.lamp(13.6, 18.4, 0.3, 0xe6defa, 13, 1.5);
  m.lamp(-13.8, 3.6, 11.4, 0xf2e2e6, 12, 1.5);
  r.mist(0, 0, 0, 31, 9, 27, 0xa4a4d8, 0.006);

  /* What has been left. */
  for (const [x, z, w] of [[5.4, 11.8, 0.6], [6.1, 12.1, 0.42]]) mothball(m, x, ground(x, z), z, w);
  plate(m, [7.9, ground(7.9, 6.7) + 0.03, 6.7], [-0.2, 0.96, -0.12], 0.44);

  // Whoever goes the long way round comes past these: the first of what the Tatters take for money.
  for (const [x, z] of [[-6.2, -5.9], [-5.6, -5], [-7, -4.9], [-6.1, -4.4]]) r.mark('crop', x, ground(x, z), z);
  r.mark('lure', loud, ground(loud, 9), 9);
  // Where the second lamp goes: along the seam as far as the door, and then past it.
  for (const [x, , z] of [...way.pts.slice(1, -1), [-11.4, 0, 6], [-13, 0, 0.6]] as P[]) r.mark('lead', x, ground(x, z), z);
  r.mark('den', -11.5, ground(-11.5, -2), -2);
  r.mark('crumb', 8.6, ground(8.6, 5.6), 5.6);
}
