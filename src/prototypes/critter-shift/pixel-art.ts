import type { idle } from './poses.ts';

type Eyes = typeof idle[number]['eyes'];

// Draw in the hatchling's own coordinates. Five extra pixels on each side
// leave space for the full sweep of larger ears, wings and tails.
const pad = 5;
const side = 32 + pad * 2;

export class PixelArt {
  readonly pixels = Array.from({length:side}, () => Array<string>(side).fill('.'));
  private readonly source: string[][];
  private readonly blink: Eyes;
  eyes?: Eyes;

  constructor(source:string[][], blink:Eyes) {
    this.source = source;
    this.blink = blink;
  }

  dot = (x:number, y:number, ink:string) => {
    if (x < -pad || y < -pad || x >= 32+pad || y >= 32+pad) {
      if (ink !== '.') throw new RangeError(`Sprite pixel outside drawing area at ${x}, ${y}`);
      return;
    }
    this.pixels[y+pad][x+pad] = ink;
  };

  cut = (x:number, y:number, w:number, h:number) => {
    for (let j=0; j<h; j++) for (let i=0; i<w; i++) this.dot(x+i,y+j,'.');
  };

  // Dots and dashes are transparent. Keep flips relative to the stamp's
  // widest row so patterns with a ragged right edge still mirror cleanly.
  stamp = (x:number, y:number, pattern:string, flipX=false) => {
    const rows = pattern.trim().split(/\s+/);
    const width = flipX ? Math.max(...rows.map(row => row.length)) : 0;
    rows.forEach((row,j) => {
      for (let i=0; i<row.length; i++) {
        if (row[i] !== '.' && row[i] !== '-') this.dot(x+(flipX ? width-1-i : i),y+j,row[i]);
      }
    });
  };

  pair = (x:number, y:number, pattern:string) => {
    const width = Math.max(...pattern.trim().split(/\s+/).map(row => row.length));
    this.stamp(x,y,pattern);
    this.stamp(32-x-width,y,pattern,true);
  };

  // Reuse the original face, expression, moving features and blink anchor.
  // An inclusive crop lets each species replace just the parts that grow.
  base = (dx=0, dy=0, top=0, bottom=31, left=0, right=31) => {
    for (let y=top; y<=bottom; y++) {
      for (let x=left; x<=right; x++) {
        const ink = this.source[y][x];
        if (ink !== '.') this.dot(x+dx,y+dy,ink);
      }
    }
    const [l,r,t,skin] = this.blink;
    this.eyes = [l+dx+pad,r+dx+pad,t+dy+pad,skin];
  };
}
