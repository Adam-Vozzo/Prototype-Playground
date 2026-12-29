/** The Tuning Room's four weights. Each has a smaller mate in the grille at the foot of the stairs. */
import type { Room } from '../../types';
import { deco, timber, turned, type Kit, type Mason, type P } from './office';
import { marks, own } from './moving';

const stair = 13.4, sill = 10.5, lift = 4.6,
  brass = deco({ tex: 'bellmetal', tint: 0xe5b36e, glow: 0.32 }),
  iron = deco({ tex: 'iron', tint: 0x796251 }),
  wire = deco({ tint: 0xffe6c3, glow: 0.8 }),
  dyes = [0xcd2926, 0xff960a, 0x2693bc, 0x6cba54],
  bar = (i: number) => i - 1.5;

export function guides(m: Mason, r: Kit) {
  // Bring the screen out past the cheek of the stair so the floor sees it rise.
  for (const s of [-1, 1]) {
    const x = stair + s * (s < 0 ? 1.97 : 2.19) - 0.01, length = sill - 8;
    turned(m, x, 0, sill, [[0, 0.26], [0.34, 0.26], [0.5, 0.17], [7.63, 0.17], [8.2, 0.25]], 10, { ...timber, cell: 1 }, { caps: 'top' });
    if (s < 0) {
      turned(m, x, 0, 8.08, [[0, 0.18], [1.07, 0.16], [1.12, 0.21], [1.24, 0.18], [1.33, 0.04]], 10, brass);
      m.lamp(x - 0.6, 1.15, 8.04, 0xffc469, 4.45, 1.86);
    }
    for (const y of [0, 3.4, 7.6]) m.box(x, y, sill, 0.5, 0.4, 0.7, brass);
    m.box(x - s * 0.22, 0.38, sill, 0.084, 7.62, 0.23, iron, 'b');
    m.box(x - s * 0.2, 0, 8 + length / 2, 0.26, 1.06, length, timber, 'b');
    m.box(x - s * 0.2, 1.06, 8 + length / 2, 0.28, 0.08, length, brass);
  }
  m.box(stair, 8, sill, 5, 0.48, 0.74, timber);
  m.box(stair, 7.92, sill, 4.82, 0.12, 0.8, brass);
  r.mark('grille', stair, 1.6, sill);
  // Bell frame, pedal, plate and bunk. The second string must miss the great string beside it.
  const leads: P[] = [[-6, 5.4, -10.6], [2.05, 1.1, 1], [-9, 0.1, -4], [9.9, 0.4, -13.6]];
  m.bar([1, 1.1, 1], leads[1], 0.08, brass, 6);
  leads.forEach(([x, y, z], i) => {
    const end = stair + bar(i), top = 22.3 + 0.24 * i;
    m.bar([x, y, z], [x, top, z], 0.049, wire, 4);
    m.bar([x, top, z], [end, top, sill], 0.049, wire, 4);
    m.bar([end, top, sill], [end, 8.4, sill], 0.049, wire, 4);
    for (const [X, Z] of [[x, z], [end, sill]]) {
      m.bar([X, top, Z], [X, 23.7, Z], 0.08, iron, 5);
      turned(m, X, top - 0.18, Z, [[0, 0.08], [0.09, 0.23], [0.27, 0.23], [0.36, 0.08]], 8, brass);
    }
    // The bunk's wire passes through a brass eye in the landing.
    if (i === 3) for (const h of [13.61, 13.99]) turned(m, x, h, z, [[0, 0.17], [0.12, 0.17]], 8, brass);
    r.mark('bob', x, [6.1, 2.45, 1.75, 1.85][i], z);
    m.lamp(x, y + 1.35, z, 0xffdfab, 8, 1.6);
  });
}

// A bright sleeve over a dark weight. When its note stops, the weight drops
// a notch and both sleeves close. The bare bronze stays on the wire.
function weight(m: Mason, x: number, y: number, s: number) {
  turned(m, x, y, 0, [[0, 0.08], [0.85 * s, 0.62 * s], [1.48 * s, 0.62 * s], [2.16 * s, 0.19 * s], [2.3 * s, 0.08]], 10, iron);
  for (const h of [0.8, 1.45]) turned(m, x, y + h * s, 0, [[0, 0.67 * s], [0.12 * s, 0.67 * s]], 10, brass);
}

export function grille(r: Room, open: boolean) {
  const { m } = r,
    foot = r.p(stair, 0, sill),
    gate = m.part(() => {
      m.clip(0, 0, 0, 4, 3.3, 0.17, 'metal');
      for (const y of [0, 2.98]) {
        m.box(0, y, 0, 4, 0.32, 0.28, iron);
        m.box(0, y + 0.11, 0, 4, 0.09, 0.32, brass);
      }
      for (let i = 0; i < 4; i++) {
        const x = bar(i);
        m.box(x, 0.3, 0, 0.12, 2.7, 0.13, brass);
        m.bar([x, 3.3, 0], [x, 8, 0], 0.042, wire, 4);
        weight(m, x, 0.94, 0.55);
        for (const s of [-1, 1]) m.bar([x, 2.55, 0], [x + s * 0.5, 3, 0], 0.047, brass, 5);
      }
    }, true);
  // As the bar comes up, light climbs each flight of the organ case.
  // Keep the brass on the treads once the gate has opened.
  const lights = Array.from({ length: 6 }, (_, j) => {
    const edge = deco({ tint: 0xffc34d, glow: 1 });
    const strip = m.part(() => {
      for (let i = j * 7; i < Math.min(39, j * 7 + 7); i++) {
        const h = 14 * (i + 1) / 39;
        m.box(0, h + 0.014, -0.46 * i - 0.17, 1.77, 0.025, 0.284, edge, 'b');
        m.box(-1.96, h + 0.41, -0.46 * i, 0.11, 0.25, 0.34, edge);
      }
      if (j === 5) for (let i = 0; i < 8; i++) m.box(-i, 14.019, -11.98, 0.78, 0.02, 1.43, edge, 'b');
    }, false);
    return m.place(strip, stair, 0, 8).node;
  });
  let release = open ? 1 : 0;
  m.place(gate, stair, lift * release, sill);
  const pairs = marks(r, 'bob').map(({ at }, i) => {
    const [x, y, z] = own(r, at),
      bob = m.place(m.part(() => weight(m, 0, 0, 1)), x, y, z).node;
    function sleeve(s: number) {
      return m.part(() => turned(m, 0, 0, 0, [[0, 0.69 * s], [0.55 * s, 0.69 * s]], 10, deco({ tint: dyes[i], glow: 0.58 })));
    }
    const large = m.place(sleeve(1), x, y + 0.91, z).node,
      small = m.place(sleeve(0.55), stair + bar(i), 1.44, sill).node;
    return { at, bob, large, small, up: open ? 0 : 1 };
  });
  return (dt: number, sounding: boolean[], done: boolean) => {
    if (done) release = Math.min(1, release + dt * 0.84);
    const travel = lift * release * release * (3 - 2 * release);
    gate.node.position.y = foot.y + travel;
    lights.forEach((node, i) => { node.visible = release > 0.11 + i * 0.15; });
    pairs.forEach((a, i) => {
      a.up += ((sounding[i] ? 1 : 0) - a.up) * (1 - Math.exp(-dt * 8));
      a.bob.position.y = a.at.y - 0.64 * (1 - a.up);
      a.large.position.y = a.bob.position.y + 0.91;
      a.small.position.y = foot.y + travel + 1.44;
      const pulse = a.up * (1 + 0.06 * Math.sin(r.game.time * 5.7));
      for (const band of [a.large, a.small]) {
        band.visible = pulse > 0.89;
        band.scale.set(pulse, 1, pulse);
      }
    });
  };
}
