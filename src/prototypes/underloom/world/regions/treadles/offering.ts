import type { Coat, Mason } from '../../../areas/mason';

/** Painted on a slate and hung up by the door they were all waiting at: her with the lamp in her ear, and somebody small up there with a bell. */
const PICTURE = [
  '...hhhhh........',
  '..hhhhhhh....w..',
  '..hbbbhhhy..www.',
  '.bbbbbbhyyy.www.',
  '.beebbbbyy.wwwww',
  '.bbbbbbb..rr.w..',
  '.bbbbbb...rrr...',
  '..bbbbb...r.r...',
  '..bbbb.pppppp...',
  '...bb.tttttttp..',
  '..tttttttttttp..',
  '.ttttt...ttttp..',
  'bbtt......tttpp.',
  '.........ttttp..',
  '.pppppppptttt...',
  'pttttttttttt....',
  'tttttttttt......',
  'tt..............',
  'pttttt..........',
  '.ttttttttt.g.g..',
  '......ttttggg...',
  '........gggg.g..',
];
const INK: Record<string, number> = { h: 0x2f6e6c, b: 0xe6dcc2, e: 0x26343a, y: 0xffd878, w: 0xf6f0dc, r: 0xe88a3c, p: 0xff6c92, t: 0x58a096, g: 0x9ad8c8 };
/** The middle of its lower edge, facing +z. `high` in metres. */
export function offering(m: Mason, x: number, y: number, z: number, high = 2.7) {
  const s = high / PICTURE.length,
    wide = PICTURE[0].length * s,
    flat = (tint: number, glow: number): Coat => ({ tex: 'plain', tint, glow, cell: 99, solid: false }),
    wood: Coat = { tex: 'plank', tint: 0xc09a6c, cell: 99, solid: false };
  m.box(x, y - 0.1, z + 0.06, wide + 0.2, high + 0.2, 0.08, flat(0x1c3038, 0.12));
  for (const e of [-1, 1]) {
    m.box(x + e * (wide / 2 + 0.12), y - 0.2, z + 0.09, 0.14, high + 0.4, 0.18, wood);
    m.box(x, e < 0 ? y - 0.22 : y + high + 0.08, z + 0.1, wide + 0.44, 0.14, 0.2, wood);
  }
  PICTURE.forEach((row, j) => {
    // One stroke for as long as the colour lasts.
    for (let i = 0; i < row.length; ) {
      let n = i + 1;
      while (n < row.length && row[n] === row[i]) n++;
      if (row[i] !== '.') m.box(x - wide / 2 + ((i + n) / 2) * s, y + high - (j + 1) * s, z + 0.11, (n - i) * s, s, 0.03, flat(INK[row[i]], row[i] === 'y' ? 0.95 : 0.3));
      i = n;
    }
  });
}
