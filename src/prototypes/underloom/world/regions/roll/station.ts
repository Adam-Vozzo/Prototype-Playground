/**
 * The picture the outermost sheet has in it: a station at dusk with a train that is late, once from the front (north) and once from behind (south). It is
 * one long picture, never the same twice over, and where its clock was there is the hole (sheet.ts). Laid over the walls the shape has built, 16 mm off
 * them, triangle for triangle, so that it bends where they bend. Below, the arches the platform stands on.
 */
import * as T from 'three';
import { blind } from '../../../game/blind';
import { worldMaterial } from '../../../look/materials';
import { known, recipe, sheet, texture, type TextureName } from '../../../look/paint';
import type { Room } from '../../types';
import { onWall } from './woven';
import { OUTER, outerCells, outerWall } from './sheet';

/** The next turn passes Snell's window. In morning light you can see the whole town in its weave.
 * The loom is still. Coming back after it has moved, the cloth has gone on by one tooth. */
export function morning(r: Room) {
  if (blind) return;
  const name = 'snellsview';
  if (!known(name)) recipe(name, () => sheet(448, 416, (c, rand) => {
    const fill = (colour: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = colour;
      c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
    };
    // The Downs in the first light, and the river coming out from under the houses.
    for (let y = 0; y < 416; y++) {
      const red = 163 + Math.min(91, y / 2.3);
      fill('rgb(' + red + ', ' + (red * 0.46 + 113) + ', ' + (232 - y * 0.24) + ')', 0, y, 448, 1);
      const h = Math.sqrt(Math.max(0, 28 ** 2 - (y - 119) ** 2));
      if (h > 0) fill('#fff9d9', 166 - h, y, h * 2, 1);
    }
    for (let j = 0; j < 4; j++) {
      for (let x = 0; x < 448; x += 2) {
        const hill = 161 + j * 28 + 24 * Math.sin(x * 0.022 + j * 1.7) + Math.cos(x * 0.048 + j) * 6;
        fill(['#c0bec3', '#a0aeba', '#82979b', '#668080'][j], x, hill, 2, 295);
      }
    }
    for (let y = 230; y < 416; y++) {
      const x = 231 + 38 * Math.sin(y * 0.042), w = 3 + (y - 230) * 0.27;
      fill('#d8cba0', x - w, y, 2 * w, 1);
      fill('#fcf2d2', x - w + rand() * w, y, rand() * w, 1);
    }
    // Windows in the valley are still lit. Some of the roofs have their chimneys on the wrong side.
    for (let j = 0; j < 6; j++) {
      for (let x = 0; x < 448; ) {
        const y = 223 + 29 * j + 14 * Math.sin(x * 0.021 + j * 0.56), w = 17 + 12 * rand() + j * 4, h = w * (0.6 + rand() * 0.48);
        if (Math.abs(x + w / 2 - 231 - 38 * Math.sin(y * 0.042)) > w / 2 + Math.max(0, y - 230) * 0.28) {
          const roof = ['#665469', '#925e50', '#485973', '#86594f'][Math.floor(rand() * 4)];
          fill(['#dda679', '#f0d7aa', '#bb8980', '#94a2aa'][Math.floor(rand() * 4)], x, y - h, w, h);
          fill(roof, x + (rand() > 0.5 ? 0.16 : 0.72) * w, y - h - w * 0.6, w * 0.12, w * 0.62);
          for (let t = 0; t < w * 0.46; t += 2) fill(roof, x + t - 2, y - h - t, w - 2 * t + 4, 2);
          for (let q = x + 3; q < x + w - 5; q += 9) {
            fill('#5c5360', q, y - h + 4, 6, 8);
            if (rand() > 0.33) fill('#fff0b0', q + 1, y - h + 5, 4, 6);
          }
        }
        x += w + rand() * 4;
      }
    }
    for (let x = 0; x < 448; x += 4) fill('rgba(255,235,190,0.15)', x, 0, 1, 416);
    woven(c, rand);
  }));
  const pos: number[] = [], uv: number[] = [], col: number[] = [], nor: number[] = [];
  const v = r.flag('#row') ? 0.12 : 0.025;
  for (const [u, t] of [[1, 0], [0, 0], [0, 1], [0, 1], [1, 1], [1, 0]]) {
    const p = r.p(10.4 * u - 5.2, 0.72 + 8.47 * t, 9.91);
    pos.push(p.x, p.y, p.z);
    uv.push(1 - u, v + t * 0.85);
    col.push(1.16, 1.08, 0.92);
    nor.push(0, 0, -1);
  }
  lay(r, name, pos, uv, col, nor);
}
/** Metres it is long and high, stitches to a metre, texels to a stitch. Its left end is at x WEST. */
const LONG = 56,
  HIGH = 18,
  S = 16,
  PX = 2,
  WEST = -24.4;
/** It is all stitches: every other row darker, and a slant in it. */
const woven = (c: CanvasRenderingContext2D, rand: () => number) => {
  const { width: w, height: h } = c.canvas,
    img = c.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4,
        k = (y % 2 ? 0.87 : 1.05) * ((x + (y >> 1) * 2) % 4 === 0 ? 0.88 : 1) * (0.92 + rand() * 0.14);
      for (let j = 0; j < 3; j++) img.data[i + j] *= k;
    }
  c.putImageData(img, 0, 0);
};
const paint = () =>
  sheet(LONG * S * PX, HIGH * S * PX, (c, rand) => {
    const line = '#232438',
      gold = '#d9b46c',
      iron = '#56627e',
      /** x as in the room, y from the platform up, all in metres. */
      b = (x: number, y: number, w: number, h: number, tone: string) => {
        c.fillStyle = tone;
        const [x0, y0] = [Math.round((x - WEST) * S), Math.round(y * S)];
        c.fillRect(x0 * PX, (HIGH * S - y0 - Math.max(1, Math.round(h * S))) * PX, Math.max(1, Math.round(w * S)) * PX, Math.max(1, Math.round(h * S)) * PX);
      },
      /** A disc, or what is between two of them, stitch by stitch. */
      disc = (x: number, y: number, R: number, tone: string, r = 0) => {
        for (let q = -R; q < R; q += 1 / S) {
          const o = Math.sqrt(R * R - q * q),
            i = Math.abs(q) < r ? Math.sqrt(r * r - q * q) : 0;
          if (i) (b(x - o, y + q, o - i, 1 / S, tone), b(x + i, y + q, o - i, 1 / S, tone));
          else b(x - o, y + q, o * 2, 1 / S, tone);
        }
      },
      sky = ['#c8b8b0', '#a9a9bc', '#8a98b8', '#6c80a8', '#526896', '#405482', '#34446e', '#2b385e'];
    // The evening, lighter towards the ground, a row of stitches of the next colour in every one.
    for (let y = 0; y < HIGH; y += 1 / S) b(WEST, y, LONG, 1 / S, sky[Math.min(7, Math.floor((y / HIGH) * 9 + (Math.round(y * S) % 3) * 0.3))]);
    for (let i = 0; i < 90; i++) {
      const [x, y] = [WEST + rand() * LONG, 12.6 + rand() * 5.2],
        big = rand() < 0.25;
      b(x, y, 0.12, 0.12, '#f4e2b0');
      if (big) (b(x - 0.18, y, 0.5, 0.06, '#f4e2b0'), b(x + 0.02, y - 0.18, 0.06, 0.5, '#f4e2b0'));
    }
    disc(-11.8, 14.85, 1.28, '#f2e6c4');
    disc(-11.25, 15.2, 1.13, sky[7]);
    // Up the line: hills, poles, and a signal nobody has pulled.
    for (let x = 22; x < 32; x += 1 / S) (b(x, 0, 1 / S, 3.4 + Math.sin(x * 0.7) * 0.9, '#5c7090'), b(x, 0, 1 / S, 1.8 + Math.sin(x * 0.5 + 2) * 0.6, '#3e5070'));
    for (const x of [24.6, 27.6, 30.4]) (b(x, 0, 0.14, 6, line), b(x - 0.6, 5.2, 1.4, 0.12, line));
    for (let x = 23; x < 32; x += 1 / S) b(x, 5.0 + Math.cos(((x - 24.6) / 3) * Math.PI * 2) * 0.16, 1 / S, 0.05, line);
    (b(26, 0, 0.2, 7.6, '#e4dcc8'), b(26.2, 6.9, 1.7, 0.4, '#e4dcc8'), b(26.7, 6.9, 0.3, 0.4, line), disc(26.1, 7.1, 0.3, '#ffe6a4'));
    // The hall: a wall of lit glass between pillars, under a roof with an edge like lace.
    const end = 22.6;
    b(WEST, 0, end - WEST, 11.4, '#46506e');
    for (let y = 0.8; y < 11.4; y += 0.5) b(WEST, y, end - WEST, 1 / S, '#3c4560');
    for (const cx of [-20.5, -12.5, -4.5, 11, 18.4]) {
      const [half, foot] = [3, 5.8];
      for (let y = 1; y < foot + half; y += 1 / S) {
        const w = (q: number) => (y < foot ? q : Math.sqrt(Math.max(0, q * q - (y - foot) ** 2)));
        b(cx - w(half + 0.3), y, 2 * w(half + 0.3), 1 / S, '#cbbfa6');
        b(cx - w(half), y, 2 * w(half), 1 / S, y < 4 ? '#f2cd92' : y < 6 ? '#e8cfae' : y < 7.4 ? '#c6c8cc' : '#a4b6cc');
        for (let q = -2; q <= 2; q++) if (Math.abs(q) < w(half)) b(cx + q - 0.05, y, 0.12, 1 / S, line);
      }
      for (const y of [4, 5.8, 7.2]) b(cx - (y > 5.8 ? 2.6 : 3), y, y > 5.8 ? 5.2 : 6, 0.12, line);
    }
    for (const x of [-24.4, -16.5, -8.5, 7, 14.7, 22.1]) {
      b(x - 0.35, 0, 0.7, 11, '#8c96ac');
      b(x - 0.35, 0, 0.16, 11, '#b4bccc');
      for (const [y, w] of [[9.2, 1.1], [9.5, 1.5], [0, 1.1], [0.5, 0.9]]) b(x - w / 2, y, w, 0.3, '#c8c4b8');
    }
    for (let x = WEST; x < end; x += 0.5) (b(x, 11.4, 0.5, 0.5, iron), disc(x + 0.25, 11.3, 0.2, iron), b(x + 0.18, 11.9, 0.14, 0.3, gold));
    b(WEST, 11.8, end - WEST, 0.14, gold);
    // What is due, and how it stands with it.
    b(-11.4, 8.2, 5.8, 2.9, '#cbbfa6');
    b(-11.2, 8.4, 5.4, 2.5, '#1e2234');
    c.font = `bold ${0.62 * S * PX}px monospace`;
    for (let i = 0; i < 3; i++) {
      for (let q = 0; q < 6 + ((i * 3) % 4); q++) b(-10.9 + q * 0.26, 8.75 + i * 0.75, 0.18, 0.26 + (q % 3) * 0.05, '#c8c4b8');
      c.fillStyle = '#ffd88a';
      c.fillText('LATE', (-7.7 - WEST) * S * PX, (HIGH - 8.68 - i * 0.75) * S * PX);
    }
    // The tower the clock was in. Its rim is left, and the hours.
    const { x: hx, y: hy, R } = OUTER.hole,
      cy = hy - OUTER.deck;
    b(hx - 3.6, 0, 7.2, 12.6, '#6c7690');
    for (let y = 0.6; y < 12.6; y += 0.6) for (let q = 0; q < 6; q++) b(hx - 3.6 + q * 1.2 + (Math.round(y / 0.6) % 2) * 0.6, y, 0.07, 0.6, '#586280');
    for (let y = 0; y < 1.6; y += 1 / S) b(hx - 4 + y * 1.4, 12.6 + y, 8 - y * 2.8, 1 / S, '#8c96ac');
    b(hx - 4, 12.4, 8, 0.3, gold);
    disc(hx, cy, R + 1.15, '#cbbfa6');
    disc(hx, cy, R + 0.95, '#ece4d0');
    disc(hx, cy, R + 0.15, gold);
    // From behind one still sees its face, with nothing on it to tell the time by.
    (disc(hx, cy, R, '#e6dcc4'), disc(hx, cy, 0.2, gold), disc(hx, cy, 0.09, line));
    for (let i = 0; i < 12; i++) {
      const [s, o] = [Math.sin((i / 12) * Math.PI * 2), Math.cos((i / 12) * Math.PI * 2)],
        w = i % 3 ? 0.18 : 0.42;
      b(hx + s * (R + 0.56) - w / 2, cy + o * (R + 0.56) - w / 2, w, w, line);
    }
    for (let y = 0; y < 5.4; y += 1 / S) {
      const w = y < 4 ? 1.7 : Math.sqrt(Math.max(0, 1.7 * 1.7 - (y - 4) ** 2 * 1.4));
      (b(hx - w - 0.2, y, 2 * w + 0.4, 1 / S, '#cbbfa6'), b(hx - w, y, 2 * w, 1 / S, '#ffcf86'));
    }
    // The train that is late, all the same: three carriages, and the engine out in front.
    for (const [x, open] of [[-23.4, 0], [-13.4, 1], [-3.4, 0]] as const) {
      const tone = '#34508a';
      b(x + 0.2, 0.2, 9.4, 0.5, line);
      for (const w of [1.2, 2.4, 7.2, 8.4]) (disc(x + w, 0.45, 0.45, line), disc(x + w, 0.45, 0.16, gold));
      b(x, 0.7, 9.6, 3.6, line);
      b(x + 0.1, 0.8, 9.4, 3.2, tone);
      b(x + 0.1, 1.86, 9.4, 0.14, gold);
      b(x + 0.1, 2, 9.4, 1.7, '#dcd2b8');
      for (let y = 0; y < 0.6; y += 1 / S) b(x + 0.1 + y * y, 4.1 + y, 9.4 - 2 * y * y, 1 / S, '#8c96ac');
      for (let i = 0; i < 5; i++) {
        const wx = x + 0.55 + i * 1.8;
        b(wx - 0.08, 2.12, 1.36, 1.4, line);
        b(wx, 2.2, 1.2, 1.24, rand() < 0.85 ? '#ffd27c' : '#58648a');
        if ((i + (open as number)) % 2) (disc(wx + 0.55, 2.75, 0.22, '#5a4450'), b(wx + 0.28, 2.2, 0.56, 0.4, '#5a4450'));
        b(wx, 2.86, 1.2, 0.06, line);
      }
      if (open) (b(x + 7.6, 0.7, 1.2, 3, line), b(x + 7.7, 0.7, 1, 2.9, '#ffdc98'), b(x + 8.8, 0.7, 0.4, 2.9, tone), b(x + 7.5, 0.3, 1.4, 0.2, gold));
    }
    // Steam, blown back over the roof and as far as the board.
    for (let i = 0; i < 26; i++) {
      const t = i / 25,
        [x, y] = [15.7 - t * 15 + Math.sin(i * 2.1) * 0.5, 5.6 + t ** 0.6 * 6.4 + Math.cos(i * 1.7) * 0.4];
      if (Math.hypot(x - hx, y - cy) > R + 1.2 + 0.5) disc(x, y, 0.4 + t * 1.1 + rand() * 0.3, ['#dfe2e8', '#c6cedc', '#aab6cc'][i % 3]);
    }
    const green = '#2f5a58';
    (b(6.6, 0.8, 2.9, 2.2, line), b(6.7, 0.9, 2.7, 1.9, green), b(6.8, 2.8, 2.5, 0.5, '#262838'));
    (b(9.8, 0.8, 2.3, 3.9, line), b(9.9, 0.9, 2.1, 3.4, green), b(10.3, 2.6, 1.2, 1.1, '#ffd27c'), b(9.5, 4.6, 3, 0.24, '#8c96ac'));
    (b(12, 1.3, 5.4, 2.3, line), b(12, 1.4, 5.3, 2.05, green), b(12, 2.9, 5.3, 0.16, '#5c8c84'));
    for (const x of [12.9, 14.4, 15.9]) b(x, 1.3, 0.14, 2.3, gold);
    (b(15.4, 3.5, 0.7, 1.4, line), b(15.2, 4.8, 1.1, 0.3, gold), disc(13.6, 3.6, 0.45, gold), b(17.3, 1.1, 0.5, 2.7, line));
    (b(9.6, 0.7, 8.6, 0.4, line), b(18, 0.7, 0.5, 0.6, '#c9c2b0'));
    for (const [x, R1] of [[7.4, 0.5], [8.6, 0.5], [11, 0.75], [13, 0.75], [15, 0.75], [16.8, 0.45]]) (disc(x, R1, R1, line), disc(x, R1, R1 - 0.12, '#a8584a'), disc(x, R1, R1 - 0.24, line), disc(x, R1, 0.14, gold));
    b(10.9, 0.7, 4.3, 0.16, '#c9c2b0');
    (disc(17.8, 3.4, 0.42, gold), disc(17.8, 3.4, 0.3, '#fff4d0'));
    (b(WEST, 0, LONG, 0.14, '#c9c2b0'), b(WEST, 0.14, LONG, 0.07, line));
    woven(c, rand);
  }, 641);

/** Under the platform: two arches of a viaduct, 16 by 13 metres, over and over. A lamp in the one, what people have left in the other. */
const WIDE = 16,
  LOW = 13;
const paintUnder = () =>
  sheet(WIDE * S * PX, LOW * S * PX, (c, rand) => {
    const b = (x: number, y: number, w: number, h: number, tone: string) => {
        c.fillStyle = tone;
        c.fillRect(Math.round(x * S) * PX, (LOW * S - Math.round(y * S) - Math.max(1, Math.round(h * S))) * PX, Math.max(1, Math.round(w * S)) * PX, Math.max(1, Math.round(h * S)) * PX);
      },
      line = '#1c1d30',
      brick = ['#5c6888', '#667294', '#546080', '#606a86'];
    b(0, 0, WIDE, LOW, '#434c68');
    for (let y = 0; y < LOW; y += 0.5) for (let x = -1 + (Math.round(y * 2) % 2) * 0.5; x < WIDE; x += 1) b(x + 1 / S, y + 1 / S, 1 - 1 / S, 0.5 - 1 / S, brick[Math.floor(rand() * 4)]);
    for (const [cx, lit] of [[4, true], [12, false]] as const) {
      for (let y = 0; y < 9.6; y += 1 / S) {
        const w = (q: number) => (y < 6.2 ? q : Math.sqrt(Math.max(0, q * q - (y - 6.2) ** 2)));
        if (w(3.3)) b(cx - w(3.3), y, 2 * w(3.3), 1 / S, Math.floor(y * 2) % 2 ? '#c4b8a4' : '#a89e94');
        if (w(2.8)) b(cx - w(2.8), y, 2 * w(2.8), 1 / S, lit ? (y < 2 ? '#a87a5c' : y < 5 ? '#d8a068' : y < 6.6 ? '#b88460' : '#7c6064') : y < 5 ? '#262a44' : '#1f2238');
      }
      if (lit) {
        (b(cx - 0.05, 6.4, 0.12, 2.6, line), b(cx - 0.6, 6, 1.2, 0.4, line), b(cx - 0.4, 5.4, 0.8, 0.6, '#fff0c0'));
        // Steps going up behind, to somewhere else.
        for (let i = 0; i < 9; i++) b(cx - 1.6 + i * 0.44, 0, 4.4 - i * 0.44, 0.5 * (i + 1), i % 2 ? '#6c5058' : '#7c5c60');
      } else {
        for (const y of [2.2, 4.2]) b(cx - 2.7, y, 5.4, 0.16, '#8c7458');
        for (const [y, n] of [[0, 4], [2.36, 5], [4.36, 4]])
          for (let i = 0; i < n; i++) {
            const [w, h] = [0.7 + rand() * 0.35, 0.7 + rand() * 0.8],
              x = cx - 2.5 + (i * 5) / n;
            (b(x, y, w, h, line), b(x + 1 / S, y + 1 / S, w - 2 / S, h - 2 / S, ['#8c5450', '#4c6c7c', '#a08458', '#6c5874'][Math.floor(rand() * 4)]), b(x, y + h * 0.5, w, 1 / S, '#d9b46c'));
          }
      }
    }
    (b(0, 10.4, WIDE, 0.4, '#a89e94'), b(0, 10.8, WIDE, 0.14, '#d9b46c'), b(0, 0, WIDE, 0.3, '#383c54'));
    woven(c, rand);
  }, 642);

type V = [x: number, y: number];
export function station(r: Room) {
  if (blind) return;
  if (!known('wovenstation')) recipe('wovenstation', paint);
  const pos: number[] = [],
    uv: number[] = [],
    col: number[] = [],
    nor: number[] = [],
    at = new T.Vector3(),
    n = new T.Vector3(),
    [tone, key, dir] = [new T.Color(), new T.Color(), new T.Vector3()];
  for (const side of ['n', 's'] as const) {
    const wall = outerWall[side],
      s = side === 'n' ? 1 : -1,
      point = ([x, y]: V) => at.set(x, y, wall(x, y)),
      vertex = (q: V, of: [T.Vector3, T.Vector3, T.Vector3], bary: [number, number, number]) => {
        // On the triangle the wall has there, not on the curve it stands for.
        at.set(0, 0, 0);
        of.forEach((v, i) => at.addScaledVector(v, bary[i]));
        const p = r.p(at.x, at.y, at.z);
        pos.push(p.x + n.x * 0.016, p.y + n.y * 0.016, p.z + n.z * 0.016);
        uv.push((q[0] - WEST) / LONG, (q[1] - OUTER.deck) / HIGH);
        nor.push(n.x, n.y, n.z);
        r.game.light.at(p.addScaledVector(n, 0.5), tone, key, dir);
        const k = Math.max(0.35, dir.dot(n)),
          // From behind one sees the wrong side of every thread.
          [g, u] = side === 'n' ? [1.48, 1.54] : [0.86, 1.03];
        col.push((tone.r + key.r * k) * g, (tone.g + key.g * k) * g, (tone.b + key.b * k) * u);
      },
      three = (a: V, b: V, c: V) => {
        const of: [T.Vector3, T.Vector3, T.Vector3] = [point(a).clone(), point(b).clone(), point(c).clone()];
        n.subVectors(of[1], of[0]).cross(at.subVectors(of[2], of[0])).normalize();
        if (n.z * s < 0) n.negate();
        const m = 2,
          put = (i: number, j: number) => {
            const w: [number, number, number] = [1 - (i + j) / m, i / m, j / m];
            vertex([a[0] * w[0] + b[0] * w[1] + c[0] * w[2], a[1] * w[0] + b[1] * w[1] + c[1] * w[2]], of, w);
          };
        for (let i = 0; i < m; i++)
          for (let j = 0; i + j < m; j++) {
            (put(i, j), put(i + 1, j), put(i, j + 1));
            if (i + j < m - 1) (put(i + 1, j), put(i + 1, j + 1), put(i, j + 1));
          }
      };
    for (const [a, b, c, d] of outerCells(side)) {
      if (Math.max(a[1], c[1]) <= OUTER.deck) continue;
      (three(a, b, c), three(a, c, d));
    }
  }
  lay(r, 'wovenstation', pos, uv, col, nor);

  // Downstairs, the two long walls of the box itself.
  if (!known('wovenunder')) recipe('wovenunder', paintUnder);
  const low = { pos: [] as number[], uv: [] as number[], col: [] as number[], nor: [] as number[] };
  for (const [side, x0, x1] of [['n', -23.4, 31.2], ['s', -23.4, 24.4]] as const) {
    const s = side === 'n' ? 1 : -1,
      face = onWall(r, 0, 9, s * -10.4, side === 'n' ? Math.PI : 0)!,
      z = face.at.z - s * 0.019,
      n = Math.round((x1 - x0) / 2.4),
      vertex = (i: number, j: number) => {
        const [x, y] = [x0 + ((x1 - x0) * i) / n, (12.6 * j) / 5],
          p = r.p(x, y, 0);
        p.z = z;
        low.pos.push(p.x, p.y, p.z);
        low.uv.push(x / WIDE, y / LOW);
        low.nor.push(0, 0, s);
        p.z += s * 0.6;
        r.game.light.at(p, tone, key, dir);
        const k = Math.max(0.35, dir.z * s);
        low.col.push((tone.r + key.r * k) * 1.35, (tone.g + key.g * k) * 1.35, (tone.b + key.b * k) * 1.35);
      };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 5; j++)
        for (const [a, b] of s > 0 ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[1, 0], [0, 0], [0, 1], [1, 0], [0, 1], [1, 1]]) vertex(i + a, j + b);
  }
  lay(r, 'wovenunder', low.pos, low.uv, low.col, low.nor);
}

function lay(r: Room, name: string, pos: number[], uv: number[], col: number[], nor: number[]) {
  const geo = new T.BufferGeometry(),
    mat = worldMaterial(texture(name as TextureName));
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  const mesh = new T.Mesh(geo, mat);
  r.m.group.add(mesh);
  r.off(() => {
    mesh.removeFromParent();
    geo.dispose();
    mat.dispose();
  });
}
