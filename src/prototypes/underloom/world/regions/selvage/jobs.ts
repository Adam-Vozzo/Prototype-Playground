/**
 * The smaller jobs (sim/errands.ts), and what is different in town afterwards. None of it is announced: slippers on a step, beans coming up, a
 * chair that isn't out any more. Mostly on doorsteps, so that there is a reason to go round the backs.
 */
import * as T from 'three';
import { doorstep } from '../../../areas/selvage/rim';
import type { Kit } from '../../../areas/selvage/kit';
import { cell } from '../../../areas/selvage/paint';
import { hutch } from '../../../areas/selvage/streets';
import type { Coat, P } from '../../../areas/mason';
import type { Game } from '../../../game/types';
import type { Room } from '../../types';
import type { AddMend } from './mends';

const felt = (tint: number, more: Coat = {}): Coat => ({ tex: 'cloth', double: true, tint, solid: false, cell: 9, ...more });
/** What was said up there: grey, a shell, blue, or a lot of it. */
const skies = [0xa9b0b8, 0xecd2c6, 0x86b4da, 0xf2ecdc];

export function jobs(r: Room, k: Kit, mend: AddMend, dark: (at: P, color: number, size: number) => number) {
  const { m } = k,
    done = (name: string) => (g: Game) => !!g.save.flags['mend.' + name],
    paper: Coat = { tex: 'sv-town', double: true, solid: false, glow: 0.2 };
  /** On the i-th back doorstep. */
  const step = (i: number, when: (g: Game) => boolean, build: (at: ReturnType<typeof doorstep>) => void, halo?: [P, number, number, number]) => {
    const at = doorstep(i),
      place = ([x, y, z]: P): P => [at.x + Math.cos(at.yaw) * x + Math.sin(at.yaw) * z, at.y + y, at.z - Math.sin(at.yaw) * x + Math.cos(at.yaw) * z];
    mend(at.x, at.y, at.z, when, () => m.at(0, 0, 0, at.yaw, () => build(at)), false, halo && [[dark(place(halo[0]), halo[1], halo[2]), halo[3]]]);
  };
  /** A card for a thing on a doorstep. */
  const here = (i: number, id: string, x: number, y: number, z: number, title: string, sort: string, text: string) => {
    const o = doorstep(i);
    card(id, o.x + Math.cos(o.yaw) * x + Math.sin(o.yaw) * z, o.y + y, o.z - Math.sin(o.yaw) * x + Math.cos(o.yaw) * z, title, sort, text);
  };
  const sheet = (x: number, y: number, z: number, w: number, h: number, name = 'paper', tint = 0xffffff) =>
    m.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], { ...paper, tint }, cell(name));
  /** What there is to say about it. */
  const card = (id: string, x: number, y: number, z: number, title: string, sort: string, text: string) => r.read('se-job-' + id, [x, y, z], { title, sort, text }, 0.7);
  const chair = (x: number, y: number, z: number, yaw: number, c: Coat) =>
    m.at(x, y, z, yaw, () => {
      m.box(0, 0.42, 0, 0.42, 0.05, 0.42, c);
      for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(a * 0.18, 0, b * 0.18, 0.04, b < 0 ? 0.95 : 0.42, 0.04, c, 'tb');
      m.box(0, 0.72, -0.18, 0.36, 0.16, 0.03, c);
    });

  // His by hers, on the step.
  step(6, done('slippers'), ({ door }) => {
    here(6, 'slippers', door, 0.3, 0.4, 'Slippers', 'TWO PAIRS', 'Grey, large, and set exactly parallel. Beside them is a red pair that isn’t.');
    for (const [x, tint, s] of [[-0.34, 0x55584f, 1.15], [-0.18, 0x55584f, 1.15], [0.16, 0xa8483a, 0.9], [0.3, 0xa8483a, 0.9]])
      m.at(door + x, 0.14, 0.32, x < 0 ? 0.06 : -0.1, () => {
        m.box(0, 0, 0, 0.1 * s, 0.03, 0.28 * s, felt(tint));
        m.box(0, 0.03, 0.06 * s, 0.1 * s, 0.05 * s, 0.14 * s, felt(tint));
      });
  });

  // A chair on the step and a light on the chair, for somebody who went out for matches. Until he's been rung for.
  step(1, (g) => !g.save.flags['mend.brother'], ({ door }) => {
    here(1, 'chair', door + 1.05, 0.6, 0.62, 'A Light Left On', 'THIMBLE ROW', 'The candle is new tonight. The chair has been out so long that it has worn its own four marks in the step.');
    chair(door + 1.05, 0, 0.62, 0.3, felt(0x8a6a4a));
    m.lathe(door + 1.05, 0.47, 0.62, [[0, 0.1], [0.03, 0.09], [0.05, 0.03]], 7, felt(0x5a5148), false);
    m.lathe(door + 1.05, 0.5, 0.62, [[0, 0.028], [0.13, 0.024]], 6, felt(0xf4e6c0, { glow: 0.5 }));
    m.lathe(door + 1.05, 0.64, 0.62, [[0, 0.012], [0.03, 0.02], [0.09, 0]], 5, felt(0xffd890, { glow: 1 }), false);
  }, [[-0.72, 0.72, 0.62], 0xffc870, 1.5, 0.7]);

  // Mr Gusset's side says ten past. His neighbour's still says a quarter to.
  step(8, done('clock'), () => {
    here(8, 'clock', 0, 3.1, 0.95, 'Two-Faced Clock', 'STOPPED, BOTH WAYS', 'One side says ten past. The other, for the neighbour, says a quarter to. They have never been round to look at each other’s.');
    const y = 3.1,
      z = 0.95;
    m.bar([0, y + 0.56, 0], [0, y + 0.56, z + 0.1], 0.03, felt(0x3a322a), 4);
    m.bar([0, y + 0.2, 0], [0, y + 0.56, z * 0.7], 0.02, felt(0x3a322a), 4);
    m.box(0, y - 0.42, z, 0.2, 0.92, 0.84, felt(0x6e3f2e));
    for (const [s, minute, hour] of [[1, 270, 22], [-1, 60, 5]]) {
      m.bar([s * 0.09, y, z], [s * 0.125, y, z], 0.35, felt(0xf0e6cc, { glow: 0.3 }), 12);
      for (const [a, long, w] of [[minute, 0.29, 0.024], [hour, 0.18, 0.036]]) {
        const q = (a * Math.PI) / 180;
        m.bar([s * 0.135, y, z], [s * 0.135, y + Math.cos(q) * long, z - s * Math.sin(q) * long], w, felt(0x2a211a), 3);
      }
    }
  });

  // Eleven beans, and two of them have looked over the edge.
  step(2, done('beans'), ({ pane }) => {
    here(2, 'beans', pane, 0.5, 0.4, 'Eleven Beans', 'RAINED ON ONCE', 'In eleven cups. Two are up, and taller than the book allows. There’s a jug beside them, and a sieve to pour it through.');
    for (const [row, n] of [[0, 6], [1, 5]]) {
      const y = 0.5 - row * 0.34,
        z = 0.24 + row * 0.2;
      m.box(pane, y - 0.05, z, 1.5, 0.05, 0.2, felt(0xa88a60));
      for (let i = 0; i < n; i++) {
        const x = pane + (i - (n - 1) / 2) * 0.24,
          up = (i * 5 + row * 3) % 11 === 0 ? 0.42 : 0.05 + ((i * 7 + row) % 4) * 0.035;
        m.lathe(x, y, z, [[0, 0.045], [0.09, 0.055], [0.092, 0.01]], 5, felt([0xd8c8a4, 0x8fa8a0, 0xc07a5c][(i + row) % 3]), false);
        m.quad([x - 0.012, y + 0.08, z], [x + 0.012, y + 0.08, z], [x + 0.02, y + 0.09 + up, z], [x + 0.004, y + 0.09 + up, z], felt(0x6f9a4a));
        for (const s of [-1, 1]) m.tri([x + 0.01, y + 0.07 + up, z], [x + s * 0.075, y + 0.1 + up, z + 0.02], [x + s * 0.05, y + 0.14 + up, z], felt(0x86b054));
      }
    }
  });

  // Mr Lisle has moved the furniture back. It has had to go downstairs.
  step(7, done('dance'), () => {
    here(7, 'dance', -2.3, 1, 0.5, 'Mr Lisle’s Furniture', 'OUT OF THE WAY', 'A table, two chairs and the carpet. Upstairs somebody is walking about very slowly, in time to something.');
    const c = felt(0x9a7650);
    m.at(-2.3, 0, 0.5, 0.2, () => {
      m.box(0, 0.7, 0, 1.2, 0.05, 0.7, c);
      for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(a * 0.52, 0, b * 0.28, 0.05, 0.7, 0.05, c, 'tb');
      chair(-0.25, 0.75, 0, 0.1, felt(0x8a5a44));
      m.with(new T.Matrix4().makeRotationX(Math.PI).setPosition(0.12, 1.66, 0.02), () => chair(0, 0, 0, 0.5, felt(0x7a6a50)));
      m.bar([-0.7, 0.13, -0.5], [0.75, 0.13, -0.5], 0.13, felt(0x7e3a2e), 8);
    });
  });

  // The hatter's: worn to the weather and back.
  mend(0.62, 0, 22.2, done('hat'), () => {
    card('hat', 0.62, 1.4, 22.2, 'A Hat, Struck', 'PROOF AGAINST', 'Wind, wear and lightning. The top has gone black, and is still slightly warm. The card says ASK ANYONE, which means you.');
    m.lathe(0, 0, 0, [[0, 0.2], [0.03, 0.18], [0.05, 0.03], [1.15, 0.025]], 7, felt(0x5a4634), false);
    m.at(0, 1.15, 0, 0.5, () => {
      m.lathe(0, 0, 0, [[0, 0.3], [0.02, 0.31], [0.04, 0.16], [0.16, 0.14], [0.36, 0.05]], 10, felt(0x3f5a56), false);
      m.lathe(0.02, 0.35, 0, [[0, 0.055], [0.05, 0.05], [0.12, 0.03], [0.15, 0]], 7, felt(0x17120f), false);
      m.lathe(0, 0.045, 0, [[0, 0.162], [0.05, 0.158]], 10, felt(0xd8a848), false);
    });
    m.at(0.03, 0.62, 0.02, Math.PI / 2 - 0.2, () => sheet(0, 0, 0.03, 0.34, 0.24));
  });

  // Up without a roof, somebody looked, and said. She has dyed to that, and hung it where one can stand under it.
  const under: P = [19, 0, -6.2];
  mend(...under, (g) => !!g.save.flags['mend.outside'], () => {
    card('outside', under[0], 3.4, under[2], 'Miss Tuck’s Match', 'NO CHARGE FOR STANDING', 'Dyed to what you said. There are a good many footprints under it, and they all stop.');
    const sky = felt(skies[Math.max(0, Math.min(3, (r.game.save.flags['outside.colour'] ?? 1) - 1))], { glow: 0.34 }),
      n = 5,
      [w, d] = [4.4, 5],
      at = (i: number, j: number): P => {
        const [u, v] = [(i / n) * 2 - 1, (j / n) * 2 - 1];
        return [(u * w) / 2, 3.7 + (u * u + v * v) * 0.12 - (1 - u * u) * (1 - v * v) * 0.22 + Math.sin(i * 2 + j) * 0.03, (v * d) / 2];
      };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) m.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), sky);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      m.bar([a * (w / 2 + 0.1), 0, b * (d / 2 + 0.1)], [a * (w / 2 + 0.04), 4.2, b * (d / 2 + 0.04)], 0.05, felt(0x7a6248), 5);
      m.bar([a * (w / 2 + 0.04), 4.1, b * (d / 2 + 0.04)], [(a * w) / 2, 3.94, (b * d) / 2], 0.015, felt(0xcab68c), 3);
    }
  });

  // Brown, done properly, over three doors.
  for (const [x, z, yaw, y, w] of [[8.14, 15.4, -Math.PI / 2, 2.82, 1.7], [0.02, 21.3, Math.PI / 2, 2.98, 2.7], [8.14, 23.55, -Math.PI / 2, 2.72, 2.4]] as const)
    mend(x, y, z, done('awnings'), () => m.at(0, 0, 0, yaw, () => {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n - 0.5) * w, ((i + 1) / n - 0.5) * w],
          c = felt(i % 2 ? 0x6a4630 : 0x7c553a);
        m.quad([a, -0.34, 0.85], [b, -0.34, 0.85], [b, 0, 0.04], [a, 0, 0.04], c);
        m.quad([a, -0.5 - (i % 2) * 0.04, 0.86], [b, -0.5 - (i % 2) * 0.04, 0.86], [b, -0.34, 0.85], [a, -0.34, 0.85], c);
      }
    }));

  // Framed. It's a rag with a knot in it.
  mend(-9.02, 1.35, 8.35, done('reference'), () => m.at(0, 0, 0, Math.PI / 2, () => {
    card('reference', -8.9, 1.65, 8.35, 'A Character Reference', 'IN A FRAME', 'A rag with a knot in it. They tell customers that it says ‘tall’. Nobody has asked who.');
    for (const [x, y, w, h] of [[0, 0, 0.56, 0.05], [0, 0.6, 0.56, 0.05], [-0.255, 0.05, 0.05, 0.55], [0.255, 0.05, 0.05, 0.55]]) m.box(x, y, 0.06, w, h, 0.05, felt(0xb08a4a));
    m.quad([-0.23, 0.05, 0.045], [0.23, 0.05, 0.045], [0.23, 0.6, 0.045], [-0.23, 0.6, 0.045], felt(0xe8dcc0, { glow: 0.15 }));
    m.quad([-0.09, 0.14, 0.055], [0.05, 0.12, 0.055], [0.02, 0.32, 0.06], [-0.03, 0.32, 0.06], felt(0x8a4a5a));
    m.quad([-0.03, 0.34, 0.06], [0.02, 0.34, 0.06], [0.11, 0.53, 0.055], [-0.05, 0.51, 0.055], felt(0x9a5a68));
    m.lathe(0, 0.29, 0.07, [[0, 0.01], [0.04, 0.045], [0.08, 0.01]], 6, felt(0x7a3e4e));
  }));

  // Two of three. The frightened one has gone to live with a lady.
  mend(8.1, 1.2, 23.55, done('drawings'), () => m.at(0, 0, 0, -Math.PI / 2, () => {
    card('drawings', 8, 1.5, 23.55, 'Quillon’s Drawings', 'TWO OF THREE', 'One asleep, and one getting on with it. The middle pin still has a corner of the frightened one under it. SOLD, says the card, TO HERSELF.');
    sheet(-0.66, 0, 0.06, 0.46, 0.58, 'paper', 0xf6ecd4);
    sheet(0.66, 0.02, 0.06, 0.46, 0.58, 'paper', 0xeadfc4);
    for (const [x, y] of [[-0.66, 0.6], [0.66, 0.62], [0, 0.6]]) m.lathe(x, y, 0.07, [[0, 0.01], [0.02, 0.02], [0.04, 0]], 5, felt(0xb04a34));
    m.box(0, 0.36, 0.06, 0.16, 0.09, 0.008, felt(0xe8dcc0, { glow: 0.2 }));
  }));

  // There was an answer, all blue.
  mend(0.7, 0, 26.1, done('post'), () => {
    card('post', 0.7, 0.9, 26.1, 'The Post', 'COLLECTED WHEN HE GOES PAST', 'Three blue letters for tomorrow, and one that he’s having another look at.');
    m.lathe(0, 0, 0, [[0, 0.21], [0.08, 0.21], [0.1, 0.17], [1.05, 0.17], [1.08, 0.22], [1.16, 0.2], [1.24, 0.02]], 9, felt(0x9a3c2c), false);
    m.at(0, 0, 0, 0.7, () => {
      m.box(0, 0.86, 0.165, 0.2, 0.035, 0.03, felt(0x1c1512));
      m.box(0.03, 0.87, 0.24, 0.17, 0.012, 0.16, felt(0x5a88b8, { glow: 0.15 }));
    });
    for (let i = 0; i < 3; i++) m.at(0.27, i * 0.02, 0.1, i * 0.3, () => m.box(0, 0, 0, 0.22, 0.016, 0.14, felt([0x5a88b8, 0x6a98c4, 0x4a78a8][i])));
  });

  // MORE, and then, smaller, PLEASE.
  mend(16.98, 1.3, -2.6, done('dinner'), () => {
    card('dinner', 16.98, 1.4, -2.6, 'A Bowl on a String', 'FROM ABOVE', 'The note says MORE, and then, smaller, PLEASE. It comes down most evenings at about this time. It is always about this time.');
    m.bar([0, 0.34, 0], [0, 3.6, 0], 0.01, felt(0xcab68c), 3);
    for (const s of [0, 2.1, 4.2]) m.bar([Math.cos(s) * 0.19, 0.1, Math.sin(s) * 0.19], [0, 0.34, 0], 0.008, felt(0xcab68c), 3);
    m.lathe(0, 0, 0, [[0, 0.07], [0.02, 0.1], [0.1, 0.2], [0.11, 0.18], [0.04, 0.07]], 9, felt(0x7a9a94), false);
    m.at(0.02, 0.05, 0, Math.PI / 2, () => sheet(0, 0, 0.1, 0.2, 0.26));
  });

  // A bell the other way up, with a shawl in it, and two eggs in the shawl. Hob isn't to be spoken to loudly near it.
  mend(8, 0.02, -28.4, done('nest'), () => {
    card('nest', 8, 0.5, -28.4, 'Hob’s Bell', 'NOT TO BE RUNG', 'The other way up, with a shawl in it and two eggs in the shawl. They’re heavy, they’re warm, and one of them has just moved over.');
    m.lathe(0, 0, 0, [[0, 0.05], [0.05, 0.2], [0.3, 0.3], [0.52, 0.44], [0.55, 0.4], [0.4, 0.3]], 10, { tex: 'verdigris', tint: 0x9cb8a4, solid: false, cell: 9 }, false);
    m.lathe(0, 0.38, 0, [[0, 0.3], [0.12, 0.36], [0.2, 0.42], [0.22, 0.3], [0.13, 0.16], [0.11, 0]], 9, felt(0xe6dccb), false);
    for (const [x, z, a] of [[-0.09, 0.03, 0.3], [0.1, -0.02, -0.25]]) m.at(x, 0.48, z, a, () => m.lathe(0, 0, 0, [[0, 0.02], [0.05, 0.08], [0.12, 0.085], [0.19, 0.05], [0.22, 0]], 8, felt(0xc4d2c0), false));
  });

  // One Heddle, let into the paving between the pump and the bakery.
  mend(4.2, -0.02, 9.6, done('measure'), () => {
    card('measure', 4.2, 0.2, 9.6, 'One Heddle', 'LET INTO THE PAVING', 'From the pump to the bakery. You’re about a sixth of one, if you stand up straight.');
    const brass = felt(0xe0b860, { glow: 0.12 }),
      flat = (x: number, z: number, w: number, d: number) => m.quad([x - w / 2, 0, z + d / 2], [x + w / 2, 0, z + d / 2], [x + w / 2, 0, z - d / 2], [x - w / 2, 0, z - d / 2], brass);
    flat(0, 0, 0.05, 9.6);
    for (let i = 0; i <= 12; i++) flat(i % 6 ? 0.12 : 0, (i / 12 - 0.5) * 9.6, i % 6 ? 0.2 : 0.7, 0.05);
  });

  // He won't use the door. He isn't used to one.
  mend(hutch[0] + 1.25, 0, hutch[2] + 0.5, done('cousin'), () => {
    const c = felt(0xb99a70);
    for (const s of [-1, 1]) m.bar([0.5, 0, s * 0.14], [0, 1.3, s * 0.14], 0.022, c, 4);
    for (let i = 1; i < 6; i++) m.bar([0.5 - i * 0.085, i * 0.22, -0.14], [0.5 - i * 0.085, i * 0.22, 0.14], 0.016, c, 3);
  });
}
