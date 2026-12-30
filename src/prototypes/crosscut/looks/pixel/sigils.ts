import type { Key } from '../../fight';
import { Pix, bayer, hash, ink, noise } from './pixels';

// Original 32 by 32 drawings. Each starts as a dark scene with one bright form.
const ramps: Record<Key, string[]> = {
  q: ['#160d18', '#2d1720', '#4d2624', '#7c4126'],
  w: ['#0b0a20', '#161337', '#26235c', '#3c3b8f'],
  e: ['#04141d', '#07252e', '#0b3d44', '#11605f'],
  d: ['#0b1019', '#151d2a', '#232f3e', '#384858'],
  f: ['#170a16', '#301020', '#54182a', '#862b31'],
};
const drawings: Record<Key, (p: Pix) => void> = {
  q(p) {
    p.poly('#6b3324', 7, 6, 17, 3, 27, 6, 27, 16, 23, 24, 17, 28, 11, 24, 7, 16);
    p.poly('#d98a31', 8, 7, 17, 4, 26, 7, 26, 16, 22, 23, 17, 27, 12, 23, 8, 16);
    p.poly('#ffd966', 8, 7, 17, 4, 17, 27, 12, 23, 8, 16);
    p.poly('#6f2f28', 11, 9, 17, 7, 23, 9, 23, 15, 20, 21, 17, 23, 14, 21, 11, 15);
    p.poly('#9a4a2b', 11, 9, 17, 7, 17, 23, 14, 21, 11, 15);
    p.poly('#ffd966', 17, 8, 19, 13, 23, 15, 19, 17, 17, 22, 15, 17, 11, 15, 15, 13);
    p.poly('#fffbe0', 17, 11, 18, 14, 20, 15, 18, 16, 17, 19, 16, 16, 14, 15, 16, 14);
    p.line(ink('#fffbe0'), 9, 7, 16, 5);
  },
  w(p) {
    ['#4147a8', '#6f86ef', '#c9f4ff'].forEach((c, k) => {
      const x = 4 + k * 7;
      p.poly(c, x, 5, x + 5, 5, x + 13, 15, x + 5, 26, x, 26, x + 6, 15);
    });
    p.poly('#ffffff', 19, 6, 22, 6, 30, 15, 22, 25, 20, 25, 27, 15);
    for (let i = 0; i < 5; i++) p.line(ink(i % 2 ? '#8fb0ff' : '#5a63cc'), 1, 5 + i * 3, 4 + (i * 5) % 8, 5 + i * 3);
  },
  e(p) {
    p.poly('#138b91', 2, 27, 5, 17, 10, 9, 18, 5, 26, 7, 29, 13, 25, 11, 20, 13, 19, 18, 23, 22, 30, 23, 30, 28);
    p.poly('#2fe3cd', 2, 24, 6, 15, 11, 9, 18, 6, 25, 8, 28, 12, 23, 10, 17, 12, 16, 18, 19, 23, 24, 25, 12, 26);
    p.poly('#c9fff2', 6, 17, 11, 10, 18, 6, 25, 8, 18, 9, 13, 13, 11, 20, 13, 25, 8, 23);
    p.line(ink('#fffbe0'), 9, 12, 16, 6);
    for (const [x, y] of [[27, 14], [29, 10], [24, 14], [26, 4], [29, 6], [22, 16], [7, 6], [4, 11]]) p.set(x, y, ink('#e8fff4'));
    p.line(ink('#0a5964'), 14, 28, 29, 26);
  },
  d(p) {
    p.poly('#4c6072', 6, 16, 9, 8, 17, 4, 25, 8, 28, 17, 23, 26, 11, 26);
    p.poly('#8fa5b2', 6, 16, 9, 8, 17, 4, 21, 6, 15, 13, 14, 22, 11, 26);
    p.poly('#dbe9e4', 9, 8, 17, 4, 21, 6, 14, 12);
    p.poly('#2f3f50', 23, 26, 28, 17, 19, 21, 11, 26);
    for (let i = 0; i < 26; i++) {
      p.set(9 + Math.floor(hash(i, 1) * 16), 8 + Math.floor(hash(i, 2) * 16), ink(i % 2 ? '#64798a' : '#b8cbd0'));
    }
    p.poly('#0a0f1a', 9, 13, 26, 11, 24, 18, 11, 20);
    p.poly('#46f7df', 11, 14, 16, 16, 15, 18, 12, 18);
    p.poly('#46f7df', 19, 16, 24, 13, 23, 17, 20, 18);
    p.line(ink('#547a3c'), 13, 24, 19, 23, 2);
    p.line(ink('#8fa349'), 13, 23, 17, 23);
  },
  f(p) {
    for (let i = 0; i < 5; i++) p.line(ink(i % 2 ? '#ff7a48' : '#a5333a'), 1 + i * 3, 17 + i * 2, 11 + i * 3, 7 + i * 2);
    p.poly('#ff7a55', 12, 17, 26, 3, 30, 2, 29, 6, 16, 22);
    p.poly('#fffbe4', 12, 17, 26, 3, 30, 2, 14, 19);
    p.poly('#ffc79a', 15, 18, 29, 4, 27, 9, 16, 20);
    p.line(ink('#ffd966'), 11, 13, 20, 22, 2);
    p.line(ink('#8a3b2d'), 13, 19, 10, 22, 3);
  },
};
export function abilityIcon(key: Key): HTMLCanvasElement {
  const n = 32, art = new Pix(n, n);
  drawings[key](art);
  art.outline(ink('#05070f'));
  const back = ramps[key].map(ink);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = y * n + x;
    if (art.data[k]) continue;
    const glow = 1 - Math.hypot(x - 17, y - 14) / 21;
    const value = glow * 3 + (noise(x / 4, y / 4, key.charCodeAt(0)) - 0.5) * 1.5 + bayer(x, y) * 0.8;
    art.data[k] = back[Math.max(0, Math.min(3, Math.floor(value)))];
  }
  const canvas = art.flush();
  canvas.className = 'cc-icon';
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}
