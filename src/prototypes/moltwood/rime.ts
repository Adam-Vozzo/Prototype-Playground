import { Brush, ink } from './ink.ts';

const pool = '#173551';
const plum = '#303566';
const blue = '#2a719b';
const sea = '#37b8c4';
const frost = '#84eee7';
const dawn = '#fffcec';
const gilt = '#ffb747';

/** A forked, living crown. Tines travel with the neck rather than sliding over the skull. */
function antler(b: Brush, x: number, y: number, side: number, tilt: number, far: boolean) {
  const sin = Math.sin(tilt * .54), cos = Math.cos(tilt * .54);
  const trace = (weight: number, ...points: number[]) => {
    const line: number[] = [];
    for (let i = 0; i < points.length; i += 2) {
      const u = points[i], v = points[i + 1];
      line.push(x + Math.round(u * side * cos - v * sin), y + Math.round(v * cos + u * side * sin));
    }
    b.stroke(plum, weight + 1, ...line);
    b.stroke(far ? blue : sea, weight, ...line);
    b.stroke(far ? frost : dawn, Math.max(weight - 2, 1), ...line.map((v,i) => i % 2 ? v - 1 : v));
    const xx = line.at(-2)!, yy = line.at(-1)!;
    b.poly(far ? frost : dawn, xx - 1, yy, xx + 1 + Math.round(5*sin), yy - Math.round(5*cos), xx + 1, yy);
  };
  trace(5, 0, 0, 5, -9, 15, -11, 22, -17, 24, -26);
  trace(3, 6,-9, 3,-16, 4,-23);
  trace(3, 13,-11, 14,-21, 11,-27, 13,-33);
  trace(2, 14,-21, 18,-26);
  trace(3, 22,-17, 29,-20, 32,-26);
  trace(2, 25,-23, 22,-29);
  if (!far) {
    const u = x + Math.round(-18*cos + 14*sin);
    const v = y + Math.round(-14*cos - 18*sin);
    b.line('#d57348', u, v, u - tilt, v + 7);
    b.oval(gilt, u - tilt, v + 8, 2, 3);
    b.dot(dawn, u - tilt - 1, v + 7);
  }
}

function leg(b: Brush, x: number, y: number, distance: number, lift: number, rear: boolean, near: boolean) {
  const knee = x + (rear ? -4 : 3) + Math.floor(distance * .4);
  const foot = x + distance;
  b.stroke(pool, 5, x, y, knee, y + 9, foot, -4 - lift);
  b.stroke(near ? blue : plum, 3, x + 1, y, knee + 1, y + 9, foot + 1, -4 - lift);
  b.oval(near ? sea : blue, knee, y + 9, 2.5, 2);
  b.line(near ? frost : sea, foot - 2, -6 - lift, foot + 2, -6 - lift, 2);
  b.poly(plum, foot - 2, -5 - lift, foot + 2, -5 - lift, foot + 4, -lift, foot - 2, -lift);
  b.line(near ? gilt : '#ac6761', foot - 1, -1 - lift, foot + 2, -1 - lift);
}

// One raised hoof, weight over the forelegs, then four tightly spaced gallop beats.
const charge = [
  // neck pitch, lift, far rear, far front, near rear, near front, forehoof lift
  [0, 0, 0, 0, 0, 0, 0],
  [.33, 1, -1, -2, -6, 13, 5],
  [.72, 0, -4, -4, -10, 11, 2],
  [1, -1, -2, -9, -13, 7, 0],
  [1, 1, -5, -2, -15, 12, 4],
  [.93, 4, -7, 6, -17, 19, 2],
  [.89, 2, 7, -1, -2, 13, 0],
  [.77, -1, 0, -6, -8, 9, 0],
  [-.08, 1, -4, 4, -8, 0, 2],
  [-.18, 3, -5, 0, -9, 9, 8],
  [.58, 0, -4, -4, -10, 8, 0],
] as const;

export function stag(pose: number, warning: boolean, asleep: boolean, action = 0) {
  const b = new Brush(162, 124, 81, 118);
  const [pitch, lift, hindA, hoofA, hindB, hoofB, paw] = charge[action];
  const stride = action ? 0 : [0, 1, 2, 1, 0, -1, -2, -1][pose];
  const rise = Math.abs(stride) + lift;
  const lowered = action ? pitch : asleep ? .48 : warning ? .44 : 0;
  const brace = Math.max(0, lowered);
  const y = -29 - rise + (asleep ? 9 : 0);
  const hx = Math.round(13 + lowered * 12 + stride);
  const hy = y - 20 + Math.round(lowered * 29);
  const airborne = action === 5 ? 3 : 0;
  leg(b, -13, y + 4, stride * 4 + hindA, Math.max(0, stride * 2) + airborne, true, false);
  leg(b, 15, y + 4, -stride * 3 + hoofA, Math.max(0, -stride * 2) + airborne, false, false);
  // Raised flag, dappled rump and a sweeping saddle of dark winter fur.
  b.poly(blue, -18, y + 2, -34, y - 3, -39, y - 13 - rise, -23, y - 11, -14, y - 4);
  b.poly(frost, -25, y - 5, -38, y - 13 - rise, -32, y - 13, -34, y - 17, -22, y - 11);
  b.line(dawn, -37, y - 13 - rise, -30, y - 11, 2);
  b.oval(pool, -3, y, 24, 13);
  b.oval(blue, -6, y - 2, 21, 12);
  b.oval(sea, -9, y - 5, 17, 9);
  b.oval(pool, -9, y + 1, 17, 9);
  b.poly(frost, -25, y - 7, -19, y - 13, -10, y - 15, 2, y - 13, -10, y - 10, -7, y - 7, -17, y - 9);
  b.stroke(dawn, 2, -23, y - 10, -16, y - 13, -8, y - 14);
  leg(b, -19, y + 6, -stride * 4 + hindB, Math.max(0, -stride * 2) + airborne, true, true);
  leg(b, 9, y + 6, stride * 3 + hoofB, Math.max(0, stride * 2) + paw, false, true);
  b.oval(plum, -17, y + 1, 8, 9);
  b.oval(blue, -19, y + 1, 5, 8);
  for (let i = 0; i < 5; i++) b.oval(i === 1 ? dawn : frost, -21 + i * 4, y - 4 + (i % 2) * 3, 1.2, 1);
  // Swept-back white ruff and six-pointed winter heart.
  b.poly(blue, hx - 7, hy - 1, hx + 10, hy + 2, 23, y + 2, 14, y + 14, 9, y + 9, 4, y + 14,
    2, y + 5, -3, y + 8, -4, y - 2, -10, y - 1, -6, y - 11, -13, y - 13, -6, y - 18, -13, y - 19);
  b.poly(sea, hx - 2, hy, hx + 9, hy + 3, 23, y + 1, 16, y + 11, 13, y + 5, 7, y + 10, 5, y + 2,
    -1, y + 6, 0, y - 5, -7, y - 4, -3, y - 13, -10, y - 13, -5, y - 17, -10, y - 19);
  b.poly(frost, hx - 8, hy - 5, hx + 10, hy + 4, 21, y + 3, 16, y + 7, 12, y, 7, y + 6,
    7, y, 2, y + 1, 3, y - 8, -3, y - 8, -1, y - 13, -7, y - 15);
  b.poly(dawn, hx - 6, hy - 5, hx + 9, hy + 4, 17, y + 2, 10, y - 4, 6, y - 3, 7, y - 10, -1, y - 15);
  b.stroke('#8c4e55', 3, 1, y - 12, 14, y - 5, 22, y - 10);
  b.stroke(gilt, 2, 1, y - 13, 14, y - 6, 22, y - 11);
  b.poly('#b14947', 14, y - 9, 20, y - 4, 14, y + 5, 8, y - 4);
  b.poly(gilt, 14, y - 8, 19, y - 4, 14, y + 3, 9, y - 4);
  b.poly(dawn,14, y - 8, 15, y - 5, 18, y - 4, 15, y - 3, 14, y + 1, 13, y - 3, 10, y - 4, 13, y - 5);
  if (brace > .5) {
    // Join the lowered jaw to the chest and tuck the bright ruff against it.
    b.poly(blue, 2, y - 13, 18, y - 12, hx+8, hy+3, hx-3, hy+7, 13, y+10, 1, y+4);
    b.poly(sea, -5,y-12, 9,y-19, hx,hy-5, hx-4,hy+7, 17,y+7, 9,y+10, 11,y+3, 1,y+3);
    b.poly(frost, -5,y-11, 7,y-19, hx-2,hy-7, hx-5,hy+3, 9,y+2, 12,y-3, -3,y-1);
    b.poly(dawn, 2,y-13, 7,y-17, hx-4,hy-6, 11,y-7, 10,y-4);
  }
  antler(b, hx + 4, hy - 7, 1, lowered, true);
  antler(b, hx - 5, hy - 8, -1, lowered, false);
  for (const side of [-1, 1]) {
    const x = hx + side * 9, u = x + side * 12;
    b.poly(plum, x, hy - 6, u, hy - 10 + lowered * 5, u - side * 3, hy - 2, x, hy + 1);
    b.poly(sea, x, hy - 6, u - side, hy - 9 + lowered * 5, u - side * 4, hy - 3, x, hy);
    b.line('#ffb49c', x, hy - 3, u - side * 4, hy - 6 + lowered * 3, 2);
  }
  b.oval(blue, hx, hy, 13, 10);
  b.oval(pool, hx + 2, hy - 1, 11, 9);
  b.oval(dawn, hx + 8, hy + 6, 9, 5);
  b.poly(frost, hx - 10, hy - 6, hx - 5, hy - 12, hx + 5, hy - 12, hx + 10, hy - 8,
    hx + 6, hy - 6, hx + 8, hy + 5, hx + 3, hy + 1, hx, hy - 7, hx - 8, hy - 4);
  b.poly(dawn, hx - 4, hy - 10, hx, hy - 16, hx + 4, hy - 10, hx + 2, hy - 4);
  b.line(dawn, hx + 4, hy - 7, hx + 8, hy + 2, 2);
  const eye = warning ? '#ff7456' : gilt;
  b.line(ink, hx - 5, hy - 1, hx + 2, hy + 1, 4);
  if (!asleep) {
    b.oval(eye, hx, hy + 1, 3, warning ? 1.5 : 2.5);
    b.oval(ink, hx + 1, hy + 1, 1, 2);
    b.dot(dawn, hx, hy);
    if (warning) b.line('#ffcb61', hx+2,hy, hx+3,hy+1);
    b.oval(eye, hx + 11, hy, 1, 1.5);
  }
  b.line(frost, hx - 7, hy - 5 + lowered, hx + 3, hy - 2 + lowered * 2, 2);
  b.line(dawn, hx - 7, hy - 6 + lowered, hx + 3, hy - 3 + lowered * 2);
  b.oval(pool, hx + 15, hy + 5, 4, 2.5);
  b.line(blue, hx + 14, hy + 4, hx + 16, hy + 4);
  b.line(ink, hx + 10, hy + 9, hx + 15, hy + 8);
  if (action === 8 || action === 9) {
    const r = action === 9 ? 6 : 3;
    b.poly(gilt, hx, hy-16-r, hx+r,hy-16, hx,hy-16+r, hx-r,hy-16);
    b.oval(dawn, hx, hy-16, r-2, r-2);
  }
  b.outline(ink);
  return b.finish();
}
