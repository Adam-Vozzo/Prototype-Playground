/** The oiler's landing on the west sword arm. The plate is the shoe
 * of a great rocking wheel. Its throw is one stroke of the Reed. */
import { beam, c, deco, gallery, k, swordarm, tau, tube, turned, type Kit, type Mason, type P } from './comb';

const blue = { ...k.cast, tint: 0x94afce, glow: 0.51, cell: 4 };
const enamel = deco({ tex: 'reediron', tint: 0xeee9d2, glow: 0.64 });
const brass = deco({ tex: 'bellmetal', tint: 0xe8b478, glow: 0.49, double: true });
const night = deco({ tex: 'blackoak', tint: 0x635167, glow: 0.32 });
const inlay = deco({ tex: 'twist', uv: 0.46, tint: 0xe1c7a5, glow: 0.56, double: true });

function rail(m: Mason, a: P, b: P) {
  m.clip((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2, Math.abs(a[0] - b[0]) || 0.1, 0.84, Math.abs(a[2] - b[2]) || 0.1, 'metal');
  for (let i = 0; i <= 4; i++) {
    const x = a[0] + (b[0] - a[0]) * i / 4, z = a[2] + (b[2] - a[2]) * i / 4;
    m.bar([x, a[1], z], [x, a[1] + 0.84, z], 0.05, blue, 4);
  }
  for (const h of [0.36, 0.8]) m.bar([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.058, brass, 5);
}

/** Cast arches. On the south side the spare dents stand in order
 * of length on either side of the opening, waiting to be fitted. */
function gates(m: Mason, r: Kit) {
  for (const id of ['re-arm', 're-1']) {
    const d = r.doors[id], exit = id === 're-1';
    m.at(...d.at, d.yaw, () => {
      const w = d.wide / 2, h = d.high;
      m.box(0, -0.033, 0.32, d.wide + 1.55, 0.05, 0.59, blue, 'b');
      for (const s of [-1, 1]) {
        const x = s * (w + 0.38);
        m.box(x, 0, 0.37, 0.76, h + 0.66, 0.66, blue, 'b');
        m.box(x, 0.06, 0.71, 0.45, h + 0.42, 0.09, enamel);
        m.box(x, 0, 0.42, 0.85, 0.67, 0.8, night, 'b');
        m.bar([x, 0.37, 0.74], [x, 0.37, 0.89], 0.19, brass, 6);
      }
      m.box(0, h, 0.37, d.wide, 0.6, 0.66, blue);
      const bow = (j: number, rad: number): P => {
        const a = j * Math.PI / 16;
        return [Math.cos(a) * (w + 0.38) * rad, h + (w + 0.38) * Math.sin(a) * rad, 0.49];
      };
      for (let j = 0; j < 16; j++) {
        m.quad(bow(j, 1), bow(j + 1, 1), bow(j + 1, 1.17), bow(j, 1.17), { ...enamel, double: true });
        if (j % 2) m.bar(bow(j, 0), bow(j, 1), 0.086, brass, 4);
      }
      m.bar([0, h, 0.52], [0, h, 0.93], 0.47, brass, 10);
      if (exit) {
        // The rack is fastened to the west jamb and the end rail.
        for (const y of [0.38, 2.13]) m.box(7.25, y, 0.93, 10.6, 0.26, 0.41, { ...night, solid: 'metal' });
        for (let i = 0; i < 9; i++) {
          const x = 3.25 + i * 1.09, tip = 4 + 10 * (i / 8) ** 1.63;
          k.blade(m, x, 0, 1.1, tip, 'spare', i);
          m.box(x, tip - 0.62, 1.1, 0.5, 0.26, 0.72, brass);
          m.box(x, 0, 1.1, 0.69, 1.28, 0.69, blue, 'b');
        }
      }
      c.lamp(m, r, 0, h + 0.1, 0.55, { drop: 0.46, size: 1.55, reach: 9, power: 2.6, color: 0xffcc73 });
    });
  }
}

/** Where the oiler sits. Haul the awning high enough
 * to look down from the north rail without getting under it. */
function shelter(m: Mason, r: Kit) {
  // The oiler's board sticks out between the two front posts. The two
  // open corners let you see past your boots to the lamps below.
  gallery(m, -13, -7.18, -5, -2, 6.25, { coat: blue, thick: 0.25, open: 'nsew' });
  m.clip(-9, 6.25, -4.59, 8, 0.15, 5.18, 'wood');
  k.treads(m, -13, -5, 6.4, -7.18, -2, -3.495, true);
  for (const s of [-1, 1]) {
    const x = -9 + 0.63 * s;
    beam(m, [x, 5.86, -6.3], [x, 5.86, -9.14], 0.24, 0.28, night);
    beam(m, [-9 + 3.6 * s, 3.17, -8.6], [x, 5.86, -8.96], 0.19, 0.25, blue);
    rail(m, [-9 + 3.7 * s, 6.4, -7.04], [-9 + 1.12 * s, 6.4, -7.04]);
    // The post is just outside the cut-away. The brass returns to it.
    for (const h of [6.75, 7.21])
      m.bar([-9 + 3.6 * s, h, -7.04], [-9 + 3.6 * s, h, -8.6], 0.05, brass, 6);
    m.box(x, 6.399, -8.19, 0.09, 0.035, 2.04, night);
    for (const z of [-7.38, -8.91]) m.bar([x, 6.42, z], [x, 6.49, z], 0.083, brass, 6);
  }
  m.box(-9, 6, -8.19, 2.26, 0.25, 2.02, blue, 's');
  m.clip(-9, 6.25, -8.19, 2.26, 0.15, 2.02, 'wood');
  k.treads(m, -10.13, -7.87, 6.4, -9.2, -7.18, -3.495, true);
  m.box(-9, 6.23, -9.18, 2.31, 0.22, 0.18, blue);
  m.bar([-10.13, 6.45, -9.15], [-7.87, 6.45, -9.15], 0.044, brass, 8);
  for (const x of [-12.6, -5.4]) {
    for (const z of [-8.6, -2.4]) {
      const h = z < -5 ? 11.84 : 13.04;
      m.box(x, 0, z, 0.32, h, 0.32, blue);
      beam(m, [x, 3.7, z], [x, 6, z < -5 ? -6.4 : -4.6], 0.26, 0.29, night);
      m.box(x, 0.05, z, 0.56, 0.83, 0.56, night);
    }
    beam(m, [x, 11.84, -8.6], [x, 13.04, -2.4], 0.22, 0.25, night);
  }
  for (const z of [-8.6, -2.4]) {
    const h = z < -5 ? 11.84 : 13.04;
    beam(m, [-12.9, h, z], [-5.1, h, z], 0.23, 0.24, night);
  }
  const cloth = deco({ tex: 'greyfelt', tint: 0xf2ddae, glow: 0.63, double: true });
  const edge = (i: number, t: number): P => [-12.78 + i * 0.42,
    11.95 + t * 1.2 - Math.sin(t * Math.PI) * (0.68 + 0.2 * Math.sin(i * Math.PI / 3)), -8.72 + t * 6.45];
  for (let i = 0; i < 18; i++) {
    for (let j = 0; j < 4; j++) m.quad(edge(i, j / 4), edge(i + 1, j / 4), edge(i + 1, (j + 1) / 4), edge(i, (j + 1) / 4), cloth);
    const hem = (j: number): P => [-12.78 + j * 0.42, 12.85 - Math.abs(Math.sin(j * Math.PI / 3)) * 0.34, -2.16];
    m.quad(edge(i, 1), edge(i + 1, 1), hem(i + 1), hem(i), { ...cloth, tint: 0xc08b57 });
  }
  c.lamp(m, r, -7, 12.95, -2.4, { drop: 3.4, size: 1.47, reach: 10, power: 2.7 });
  k.nook(m, r, -10.6, 6.4, -6.4, 'oiler', { yaw: 0.6 });
  // The pin heads are also the stair.
  for (let i = 0; i < 4; i++) {
    const z = 9.92 - i * 3.04, h = 1.3 * (i + 1);
    turned(m, -11.6, 0, z, [[0, 0.83], [0.24, 0.83], [0.32, 0.52], [h - 0.26, 0.52], [h - 0.25, 0.71], [h, 0.71]], 8, blue, { caps: 'top' });
    turned(m, -11.6, h - 0.21, z, [[0, 0.73], [0.14, 0.73]], 8, brass, { caps: false });
  }
  // The take-up drum under the seat. Its studs catch the lantern.
  const p = (i: number, radius: number, x: number): P =>
    [x, 3.01 + radius * Math.cos(i * tau / 24), -5.5 + radius * Math.sin(i * tau / 24)];
  for (let i = 0; i < 24; i++) {
    m.quad(p(i, 2.21, -4.95), p(i + 1, 2.21, -4.95), p(i + 1, 2.68, -4.95), p(i, 2.68, -4.95), { ...enamel, double: true, solid: 'metal' });
    m.quad(p(i, 2.68, -4.95), p(i + 1, 2.68, -4.95), p(i + 1, 2.68, -5.45), p(i, 2.68, -5.45), { ...night, double: true, solid: 'metal' });
    if (i % 3 === 0) m.bar(p(i + 1, 0.34, -5.1), p(i, 2.42, -5.1), 0.179, brass, 5);
    if (i % 2 === 0) m.bar(p(i, 2.36, -5), p(i, 2.36, -4.85), 0.096, brass, 5);
  }
  for (const x of [-12.6, -5.4]) beam(m, [x, 3, -8.6], [x, 3, -2.4], 0.27, 0.49, blue);
  m.bar([-12.7, 3, -5.5], [-4.7, 3, -5.5], 0.49, blue, 10);
  m.bar([-4.8, 3, -5.5], [-4.51, 3, -5.5], 0.32, brass, 8);
  c.lamp(m, r, -5.2, 5.98, -5.5, { drop: 1.23, size: 1.24, reach: 8, power: 3.4 });
}

export function armfoot(m: Mason, r: Kit) {
  r.daylight();
  gates(m, r);
  swordarm(m, r, 0);
  r.mark('spawn.re-arm', 11.34, 0.03, -2.58, -1.17);
  r.mark('spawn.re-1', 0.3, 0.03, 13.55, 2.76);
  for (const [a, b, lo, hi] of [[8.6, 15.4, -6, 3.4], [-13, 3, -9, 15.4]]) {
    const x = (a + b) / 2, z = (lo + hi) / 2;
    m.clip(x, -0.4, z, b - a, 0.4, hi - lo, 'metal');
    m.box(x, -0.4, z, b - a, 0.25, hi - lo, deco(blue));
    k.treads(m, a, b, 0, lo, hi, -3.495, true);
  }
  k.baulk(m, [-13, 0.42, -9.36], [3, 0.42, -9.36], 0.6, { h: 0.9, bolts: 2, coat: blue });
  k.baulk(m, [2.8, -1.02, 6.4], [9.4, -1.02, 6.4], 1.2, { h: 0.6, coat: blue });
  m.lamp(-6.3, 4.6, 11.9, 0xffdcac, 12, 2.2);
  // Bolt the boards to the bearers. The straps on either side
  // of the gap end at the actual lips of the sliding iron.
  for (const [x, z, len] of [[9, -5.8, 9], [14.92, -5.8, 9], [-12.38, -8.7, 23.6], [-4.6, -8.7, 23.6], [2.46, -8.7, 23.6]]) {
    m.box(x, 0.002, z + len / 2, 0.26, 0.025, len, night, 'b');
    for (let i = 0; i < len; i += 3.2) {
      const at = z + i + 0.42;
      const cap: P = [x, 0.075, at];
      const pin = (j: number): P => [x + 0.084 * Math.cos(j * tau / 5), 0.026, at + 0.084 * Math.sin(j * tau / 5)];
      for (let j = 0; j < 5; j++) m.tri(pin(j), pin(j + 1), cap, brass);
    }
  }
  // The shoe runs on two iron ways slung between the crossheads.
  for (const x of [3.48, 8.14]) m.box(x, -1.14, 3.82, 0.39, 0.28, 12, blue);
  m.box(5.8, -1.18, -1.87, 6.4, 0.73, 0.48, blue);
  m.box(2.86, -1.18, 6.42, 0.72, 0.86, 1.1, blue);
  // A dead stop a hand beyond the full throw of the shoe. The crosshead
  // hangs off the landing and the two runners drop into its brass sockets.
  k.baulk(m, [2.1, -1.12, 10.25], [9.15, -1.12, 10.25], 1.16, { h: 0.8, coat: blue });
  for (const x of [3.48, 8.14]) {
    beam(m, [2.46, -0.37, 11.8], [x, -1.31, 10.24], 0.36, 0.46, blue);
    m.box(x, -1.17, 10.18, 0.89, 1.07, 0.85, { ...night, solid: 'wood' });
    m.box(x, -0.76, 9.96, 0.94, 0.14, 0.5, brass);
    m.bar([x, -0.15, 9.88], [x, -0.15, 10.69], 0.29, { ...brass, solid: 'metal' }, 9);
    m.bar([x, -0.15, 10.67], [x, -0.15, 10.77], 0.15, blue, 6);
    m.box(x, -1.12, 3.81, 0.14, 0.275, 11.96, brass, 'nsewb');
  }
  // The stays meet the fixed axle behind the wheel.
  tube(m, [[5.1, 14, -1], [15.6, 14, -1]], 2.4, { ...blue, cell: 4 }, { n: 18 });
  for (const [x, z, y, q] of [[-12.4, 10, 15.4, 0.6], [-12.4, -4, 14.2, -2.6], [2.4, 10, 12.8, 0.8], [2.4, -7.65, 13, -2.8], [9.08, -5.66, 13, -2.8]]) {
    m.bar([6.3, y, q], [x, 0.1, z], 0.138, { ...blue, cell: 8 }, 6);
    turned(m, x, 0, z, [[0, 0.46], [0.1, 0.46], [0.16, 0.33], [0.3, 0.29]], 12, night);
    turned(m, x, 0.29, z, [[0, 0.33], [0.09, 0.33], [0.21, 0.22]], 12, brass);
  }
  // A worn brass rim. The spokes rock with the sliding plate.
  const rim = (i: number, radius: number, x: number): P => [x, 14 + radius * Math.cos(i * tau / 32), -1 + radius * Math.sin(i * tau / 32)];
  for (let i = 0; i < 32; i++) {
    for (const [a, b, x, y, coat] of [
      [6.94, 7.12, 5.48, 5.39, brass], [7.12, 7.76, 5.39, 5.39, night],
      [7.76, 7.96, 5.39, 5.48, brass], [7.96, 7.96, 5.48, 6.47, night],
      [7.96, 6.94, 6.47, 6.47, blue], [6.94, 6.94, 6.47, 5.48, brass],
    ] as const) m.quad(rim(i, a, x), rim(i + 1, a, x), rim(i + 1, b, y), rim(i, b, y), { ...coat, solid: false, double: true });
  }
  for (const [x, radius, length, coat] of [[5.14, 1.87, 0.46, brass], [4.7, 1.44, 0.3, night], [4.42, 0.75, 0.38, brass]] as const)
    m.bar([x, 14, -1], [x - length, 14, -1], radius, coat, 12);
  shelter(m, r);
  // The inlay runs across the plate at rest and turns the corner
  // on the far side. When the shoe goes, the two ends stay cut.
  const line = (i: number, offset: number): P => {
    const a = i * Math.PI / 24;
    return [2.98 - (2.71 + offset) * Math.sin(a), 0.034, 3.11 - (2.71 + offset) * Math.cos(a)];
  };
  for (const [lo, hi] of [[-0.105, -0.052], [0.052, 0.105]]) {
    for (let i = 0; i < 12; i++) m.quad(line(i, lo), line(i, hi), line(i + 1, hi), line(i + 1, lo), inlay);
    m.quad(line(12, lo), line(12, hi), [0.27 - hi, 0.034, 15.39], [0.27 - lo, 0.034, 15.39], inlay);
    m.quad([8.62, 0.034, 0.4 - lo], [8.62, 0.034, 0.4 - hi], [15.39, 0.034, -1 - hi], [15.39, 0.034, -1 - lo], inlay);
  }
  // Two handrails beside the rising pins. The low one leads on to
  // the spare rack, the high one goes back to the oiler's near post.
  for (const [x, a, b] of [[-12.76, -2.42, 6.16], [15.14, 1.02, 3.23]]) {
    const n = Math.ceil((b - a) / 3);
    for (let i = 0; i <= n; i++) {
      if (!i && x < 0) continue; // the awning post takes this end
      const z = a + i * (b - a) / n;
      m.bar([x, 0, z], [x, 2.05, z], 0.091, blue, 7);
      turned(m, x, 0, z, [[0, 0.21], [0.23, 0.21], [0.35, 0.1]], 8, night);
      m.bar([x, 1.87, z], [x, 2.11, z], 0.143, brass, 8);
    }
    for (const h of [1.14, 1.98])
      m.bar([x, h, a], [x, h, b], 0.094, blue, 8);
  }
  rail(m, [-12.8, 0, 6], [-12.8, 0, 15]);
  r.mark('plate', 5.8, -0.05, 0.4);
  m.zone('shelter', -9, 0, -5.5, 8, 5.4, 7);
}
