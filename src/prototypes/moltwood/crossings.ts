import { Brush, paint } from './ink.ts';
import type { Atlas } from './ink.ts';
import { TAU } from './world.ts';
import type { Glade } from './world.ts';

const rim = '#443048';
const pale = '#ffeab7';

function post(b: Brush, height: number) {
  b.box('#643e4a', -3, -height, 7, height);
  b.box('#9e5d45', -2, -height, 4, height);
  b.box('#d79750', -2, -height, 1, height);
  for (let i = 0; i < 3; i++) {
    b.line('#58394a', -3, -7 + i * 2, 3, -8 + i * 2, 2);
    b.line('#e6b871', -3, -7 + i * 2, 3, -8 + i * 2);
  }
  b.oval('#78534b', -4, -1, 5, 2);
  b.oval('#b57f55', -5, -2, 4, 1);
  b.oval('#9b7358', 4, -1, 3, 2);
}

function signalFish(b: Brush, wave: number) {
  post(b, 43);
  b.oval('#ca8d53', 0, -43, 4);
  b.oval('#ffdc8f', -1, -44, 2);
  for (const [i, tone, accent] of [[0, '#228b94', '#80e7bd'], [1, '#c94d58', '#ff9d71']] as const) {
    const y = -33 + i * 14;
    const t = y + wave * (i ? -1 : 1);
    b.line('#fff5ba', 2, y, 7, y - 3);
    b.line('#fff5ba', 2, y, 7, y + 3);
    b.poly(tone, 7, y - 4, 14, y - 5, 25, t - 2, 31, t - 5, 29, t, 31, t + 4, 25, t + 1, 14, y + 4, 7, y + 3);
    b.poly(accent, 7, y, 14, y + 1, 27, t, 14, y + 3, 7, y + 2);
    b.line(pale, 6, y - 4, 6, y + 3, 2);
    b.oval('#fffbd4', 11, y - 1, 3);
    b.oval(rim, 11, y - 1, 1.5);
    for (let k = 0; k < 3; k++) {
      const x = 15 + k * 3;
      b.line(accent, x, y - 3 + k % 2, x + 1, y - 1 + k % 2);
    }
  }
}

function sundial(b: Brush, swing: number) {
  b.oval('#403566', 0, -2, 15, 4);
  b.oval('#9586cf', 0, -4, 14, 3);
  b.poly('#5f538b', -10, -3, -6, -12, -4, -26, 4, -26, 7, -12, 10, -3);
  b.poly('#aeb5de', -9, -4, -6, -13, -5, -25, -2, -25, -2, -4);
  b.line('#e9b6fa', -6, -9, -2, -16);
  b.oval('#483b6d', 0, -25, 13, 4);
  b.oval('#a8b3dc', 0, -26, 12, 3);
  b.oval('#324775', 0, -26, 9, 2);
  const y = -40 + swing;
  b.poly('#3d81ab', -4, y + 7, -2, y - 8, 0, y - 13, 4, y - 3, 4, y + 5, 0, y + 12);
  b.poly('#95ffdc', -5, y, 0, y - 13, -1, y + 4, 0, y + 12);
  b.poly('#4dded4', -1, y + 3, 0, y - 13, 5, y, 0, y + 8);
  b.line(pale, -4, y, 0, y - 10);
  b.dot('#fffde4', 0, y + 5);
  for (const side of [-1,1]) {
    b.stroke('#533c72', 3, side * 9, -26, side * 15, -34, side * 15, -42, side * 11, -47);
    b.stroke('#b780ce', 2, side * 8, -26, side * 14, -34, side * 14, -42, side * 10, -47);
    b.oval('#ffdb8c', side * 10, -47, 2);
  }
}

function watchman(b: Brush, wave: number) {
  post(b, 34);
  b.stroke('#59384a', 4, -17, -24, 0, -19, 16, -24);
  b.stroke('#ba764b', 2, -16, -25, 0, -20, 15, -25);
  for (const d of [-1, 1]) {
    const x = d * 15;
    for (let i = -2; i <= 2; i++) b.line('#ffce69', x, -25, x + d * (5 - Math.abs(i)), -27 + i * 2);
    b.line('#8f363e', x - 1, -24, x, -20, 2);
  }
  b.poly('#af4641', -5, -24, 5, -24, 8, -10, 0, -13, -8, -10);
  b.poly('#e4593c', -3, -25, 0, -24, 0, -14, -6, -12);
  b.line('#ffbd58', 0, -24, -3, -14, 2);
  b.poly('#ca3336', 0, -26, 7, -29, 19, -27 + wave, 15, -25 + wave, 17, -22 + wave, 5, -26);
  b.oval('#91524a', 0, -32, 9, 8);
  b.oval('#f9c778', -1, -33, 8, 7);
  for (const x of [-4, 3]) {
    b.oval('#74414d', x, -32, 1.5, 2);
    b.dot(pale, x, -33);
  }
  b.poly('#ad473d', -2, -30, 2, -30, 0, -27);
  b.oval('#774042', 0, -38, 14, 3);
  b.oval('#c6763d', -1, -39, 13, 3);
  b.poly('#ae603c', -9, -39, -4, -47, 4, -47, 8, -39);
  b.line('#ffe197', -11, -39, -4, -39, 2);
  b.line('#faac4a', -7, -41, -4, -46);
  b.line('#fde28c', 4, -42, 10, -47, 2);
  b.dot('#fff8cd', 10, -47);
}

export function crossing(atlas: Atlas, p: Glade, t: number) {
  const wave = Math.round(Math.sin(t * 4 + p.x) * 2);
  return atlas.get('landmark:' + p.region + ':' + wave, () => {
    const b = new Brush(76, 70, 38, 63);
    if (p.region === 1) signalFish(b, wave);
    else if (p.region === 2) watchman(b, wave);
    else sundial(b, wave);
    b.outline(rim);
    return b.finish();
  });
}
export function drawCrossing(c: CanvasRenderingContext2D, atlas: Atlas, p: Glade, clock: number) {
  const x = p.x + (p.horizontal ? -16 : -43);
  const y = p.y - (p.horizontal ? 30 : 10);
  c.fillStyle = '#29173552';
  c.beginPath(); c.ellipse(x + 3, y, 16, 5, 0, 0, TAU); c.fill();
  paint(c, crossing(atlas, p, clock), x, y, 1, 7);
}
