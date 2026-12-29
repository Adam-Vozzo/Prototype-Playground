import { PixelArt } from './pixel-art.ts';
import { spriggle } from './grove.ts';
import { river } from './river.ts';
import { meadow } from './meadow.ts';
import { sky } from './sky.ts';
import { idle, paint } from './poses.ts';

// All twelve forms share the same drawing scale. Leave the hatchling room
// to grow into the frame so gaining a wider wing never shrinks its face.
export function framesFor(value:number, level:number, grid:string) {
  const { eyes, poses } = idle[value];
  const body = grid.trim().split('\n');
  return [0,1,2,3].map(pose => {
    const pixels = body.map(row => [...row]);
    if (pose) paint(pixels,poses[pose-1]);
    const art = new PixelArt(pixels,eyes);
    if (level === 1) art.base();
    else if (value === 2) spriggle(level,pose,art);
    else if (value <= 8) river(value,level,pose,art);
    else if (value <= 128) meadow(value,level,pose,art);
    else sky(value,level,pose,art);
    if (!art.eyes) throw new Error(`Missing face for tile ${value}, level ${level}`);
    return {rows:art.pixels.map(row => row.join('')), eyes:art.eyes};
  });
}
