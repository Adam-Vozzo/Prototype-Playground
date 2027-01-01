import { Brush, ink, paint } from './ink.ts';
import type { Atlas } from './ink.ts';
import type { Beast } from './game.ts';
import { TAU } from './world.ts';

/** The spiral spins inside a stable silhouette, with back-lit motes on a Lotus shell. */
function wheel(phase: number, magic: boolean) {
  const b = new Brush(28, 28, 14, 14);
  b.oval('#80345b',0,0,10);
  b.oval(magic ? '#ec799e' : '#de712d',0,-1,9);
  b.oval(magic ? '#ffb2c3' : '#ffbf43',0,-2,8);
  const start = phase * TAU / 12;
  for (let i = 0; i < 52; i++) {
    const a = start + i * .171, r = 7 - i * .125;
    b.oval(i < 28 ? '#ae4f44' : '#7d3d4e', Math.cos(a) * r, Math.sin(a) * r - 1, 1.05);
    b.dot(magic ? '#fff5fa' : '#ffe784', Math.cos(a) * r, Math.sin(a) * r - 2);
  }
  b.line('#fffdcd', -7, -5, -4, -8, 2);
  if (magic) for (let i = 0; i < 4; i++) {
    const angle = start + i * TAU / 4;
    b.oval('#ebffe5', Math.cos(angle) * 10, Math.sin(angle) * 10, 2);
    b.dot('#ffcc45', Math.cos(angle) * 10, Math.sin(angle) * 10);
  }
  b.outline(ink);
  return b.finish();
}

export function drawRoll(c: CanvasRenderingContext2D, b: Beast, atlas: Atlas, quiet: boolean) {
  const roll = b.roll!;
  const frame = Math.floor(roll.angle * 12 / TAU) % 12;
  const art = atlas.get('spin' + frame + Number(roll.gilded), () => wheel(frame, roll.gilded));
  const y = b.y - 9 - (quiet ? 0 : Math.abs(Math.sin(roll.angle)) * 3);
  if (!quiet) {
    c.save();
    for (let i = 3; i > 0; i--) {
      c.globalAlpha = (4 - i) * .10;
      paint(c, art, b.x - b.vx * i * .033, y - b.vy * i * .033, b.face, 14);
    }
    c.restore();
  }
  paint(c, art, b.x, y, b.face, 14);
}
