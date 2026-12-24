import type { Forms, P } from './forms';
import { grain, paint, random } from './paint';

const masonry = 0xa89d82,
  soot = 0x312e35,
  verdigris = 0x376768,
  bronze = 0xbd8052;
const walls = [0xbe957d, 0x8ca193, 0xc1ac90, 0x996854, 0xceaf8a];
const roofs = [0x493f3c, 0x384246, 0x504448, 0x344b50];

// Painted light, plaster, mullions and flaking courses. These are on the
// four walls of each building so the streets also read at grazing angles.
function frontage(kind: number) {
  const randomPane = random(9812 + kind);
  return paint(128, 144, (c) => {
    const rect = (x: number, y: number, w: number, h: number, col: string) => {
      c.fillStyle = col;
      c.fillRect(x, y, w, h);
    };
    rect(0, 0, 128, 144, ['#a1917a', '#955947', '#6b7370'][kind]);
    for (let y = 0; y < 144; y += 4)
      for (let x = -(y % 8); x < 128; x += 10) {
        rect(x, y, 9, 3, randomPane() < 0.6 ? '#2b17241a' : '#ffdf9b27');
      }
    for (let floor = 0; floor < 3; floor++) {
      const y = floor * 48;
      rect(0, y, 128, 6, '#382c2ed9');
      rect(0, y + 6, 128, 9, '#231f264d');
      rect(0, y + 3, 128, 2, '#ffd69852');
      if (kind === 2 && floor === 2) {
        rect(3, y, 122, 48, '#332931');
        for (let i = 0; i < 12; i++) {
          rect(i * 11, y + 2, 3, 42, '#694a38');
          rect(i * 11, y + 3, 1, 40, '#bc9668');
        }
        continue;
      }
      if (kind === 0) for (let i = 0; i < 4; i++) rect(2 + i * 41, y, 4, 48, '#423436');
      for (let k = 0; k < 3; k++) {
        const x = 25 + 41 * k,
          h = floor === 2 ? 34 : 26,
          w = kind === 2 ? 14 : 10;
        const lit = randomPane() > 0.58 || (floor === 2 && k === 1);
        const arch = (rad: number, col: string) => {
          if (!kind) {
            rect(x - rad, y + 12, rad * 2, h - 2, col);
            return;
          }
          c.beginPath();
          c.arc(x, y + 20, rad, Math.PI, 2 * Math.PI);
          c.fillStyle = col;
          c.fill();
          rect(x - rad, y + 19, rad * 2, h - 9, col);
        };
        if (kind) arch(w + 3, '#b08c69');
        arch(w + 1, '#282127');
        arch(w - 2, lit ? '#ffb355' : '#373238');
        if (lit) rect(x - w + 2, y + 24, 2 * w - 4, h - 14, '#ffdb87');
        rect(x - 1, y + 10, 2, h, '#392b2c');
        for (const n of [20, 31]) rect(x - w, y + n, 2 * w, 2, '#382f34');
        rect(x - w - 4, y + h + 10, 2 * w + 8, 4, '#3c3434');
        rect(x - w - 4, y + h + 10, 2 * w + 8, 1, '#ddba79');
      }
    }
    for (let i = 0; i < 90; i++) rect(randomPane() * 128, randomPane() * 144, 3, 35 * randomPane(), '#44313015');
    grain(c, 32);
  });
}

function pennant() {
  return paint(40, 96, (c) => {
    c.fillStyle = '#752e2a';
    c.fillRect(0, 0, 40, 96);
    c.fillStyle = '#f2b769';
    for (const x of [3, 35]) c.fillRect(x, 0, 2, 96);
    for (const y of [6, 11, 72, 79]) c.fillRect(0, y, 40, 2);
    c.translate(20, 40);
    c.fillRect(-1, -21, 2, 47);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.beginPath();
      c.moveTo(-5, -7);
      c.lineTo(0, -19);
      c.lineTo(5, -7);
      c.lineTo(0, -2);
      c.fill();
    }
    c.resetTransform();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.moveTo(0, 96);
    c.lineTo(20, 83);
    c.lineTo(40, 96);
    c.fill();
    grain(c, 21);
  });
}

export function distanceCity(f: Forms) {
  const r = random(3322);
  const pick = (a: number[]) => a[Math.floor(r() * a.length)];
  const fronts = [0, 1, 2].map(frontage),
    flag = pennant();
  // Local X follows the quay, positive depth points towards the water.
  function wharf(i: number, distance: number) {
    const yaw = (i * Math.PI) / 2;
    const c = Math.round(Math.cos(yaw)),
      s = Math.round(Math.sin(yaw));
    function p(x: number, y: number, z = 0): P {
      return [x * c + (z - distance) * s, y, (z - distance) * c - x * s];
    }
    function box(x: number, y: number, z: number, w: number, h: number, d: number, col: number, map = '') {
      f.box(...p(x, y, z), w, h, d, col, map, yaw);
    }
    function tower(x: number, z: number, y: number, size: number, beacon = false) {
      f.lathe(
        ...p(x, -2, z),
        [
          [0, size * 1.28],
          [5, size * 1.1],
          [5.34, size * 1.16, masonry],
          [6, size],
          [y + 2, size * 0.89],
          [y + 2.71, size * 1.16, masonry],
          [y + 3, size * 1.18, soot],
          [y + 3.15, size * 0.94],
          [y + 5.53, size * 0.94, beacon ? 0xffc772 : 0x393038],
          [y + 5.83, size * 1.11, soot],
        ],
        beacon ? 0xb99770 : 0x995949,
        8,
        'stone',
      );
      for (let j = 0; j < 8; j++) {
        const a = ((j + 0.5) * Math.PI) / 4,
          dx = Math.cos(a),
          dz = Math.sin(a);
        f.bar(
          p(x + dx * size * 0.94, y + 1, z + dz * size * 0.94),
          p(x + dx * size * 0.94, y + 3.8, z + dz * size * 0.94),
          0.132,
          soot,
          0.12,
          4,
        );
        const px = Math.cos((j * Math.PI) / 4),
          pz = Math.sin((j * Math.PI) / 4);
        const pane = (u: number, v: number): P => {
          const d = size * 0.924 * (1 - (0.11 * (v - 4)) / (y - 4)) + 0.03;
          return p(x + px * d + pz * u, v, z + pz * d - px * u);
        };
        for (let v = 5; v < y - 2; v += 3.2) {
          f.face(
            [pane(-0.26, v), pane(0.26, v), pane(0.26, v + 1.55), pane(-0.26, v + 1.55)],
            r() > 0.75 ? 0xf0aa58 : soot,
          );
        }
      }
      const spire = beacon ? 3 : 8;
      f.lathe(
        ...p(x, y + 3.8, z),
        [
          [0, size * 1.39],
          [0.46, size * 1.15],
          [spire, size * 0.14],
          [spire + 0.56, size * 0.22, bronze],
          [spire + 2.1, 0.027, soot],
        ],
        beacon ? 0x804f39 : verdigris,
        8,
        'slate',
      );
    }
    function house(x: number, z: number, width: number, h: number, style: number) {
      const b = width / 2,
        depth = 5 + r() * 3.5,
        top = h + width * (0.32 + r() * 0.4);
      const wall = pick(walls),
        roof = pick(roofs);
      box(x, -2, z - depth / 2, width, 2.58, depth, 0x5e5151, 'stone');
      box(x, h - 0.16, z - depth / 2, width + 0.27, 0.19, depth + 0.46, soot);
      for (const k of [-1, 1]) {
        const faceZ = k === 1 ? z : z - depth;
        f.face(
          [p(x - b, 0.58, faceZ), p(x + b, 0.58, faceZ), p(x + b, h, faceZ), p(x - b, h, faceZ)],
          0xffffff,
          fronts[style],
          k === 1 ? 0.92 : 0.6,
          undefined,
          0.64,
        );
        f.face([p(x - b, h, faceZ), p(x + b, h, faceZ), p(x, top, faceZ)], wall, 'wash', 0.79);
        f.face(
          [p(x + b * k, 0.58, z), p(x + b * k, 0.58, z - depth), p(x + b * k, h, z - depth), p(x + b * k, h, z)],
          0xffffff,
          fronts[style],
          k === 1 ? 0.65 : 0.44,
        );
        const edge = x + (b + 0.31) * k;
        f.face(
          [
            p(edge, h - 0.28, z + 0.4),
            p(edge, h - 0.28, z - depth - 0.52),
            p(x, top + 0.14, z - depth - 0.52),
            p(x, top + 0.14, z + 0.4),
          ],
          roof,
          'slate',
          k === 1 ? 0.66 : 1.4,
        );
        f.bar(p(edge, h - 0.31, z + 0.41), p(x, top + 0.12, z + 0.41), 0.13, soot, 0.13, 4);
      }
      box(x, h + 0.12, z + 0.047, width * 0.93, 0.18, 0.21, soot);
      box(x, h, z + 0.082, 0.16, top - h, 0.12, soot);
      box(x, h + 0.36, z + 0.05, width * 0.18, (top - h) * 0.34, 0.16, r() > 0.82 ? 0xffbc63 : soot);
      if (style === 0) {
        for (const side of [-1, 1]) {
          f.bar(
            p(x + side * b * 0.82, h + 0.11, z + 0.12),
            p(x + side * b * 0.39, h + (top - h) * 0.42, z + 0.12),
            0.096,
            soot,
            0.096,
            4,
          );
        }
      }
      if (style === 2) {
        box(x, 2.07, z + 0.54, width, 0.18, 1.47, soot);
        for (const side of [-1, 1])
          f.bar(p(x + side * b * 0.87, 2, z + 1.02), p(x + side * b * 0.87, 0.78, z), 0.085, soot, 0.1, 4);
      }
      if (r() > 0.24) {
        const chimney = x + width * 0.25;
        box(chimney, h, z - 2, 0.72, top - h + 1, 0.95, 0x74504a, 'stone');
        box(chimney, top + 0.94, z - 2, 0.95, 0.25, 1.18, soot);
      }
    }

    // Masonry spandrels are built front, back and through the soffit.
    // The second, finer tier has two openings for each lower arch.
    function arcade(start: number, n: number, span: number, base: number, height: number, z: number) {
      const b = span / 2,
        scale = span / 13,
        depth = 1.95 * scale,
        width = span * n;
      const dark = 0x605654;
      box(
        start + width / 2,
        base + height - 0.81 * scale,
        z - depth,
        width + 0.5,
        0.88 * scale,
        2 * depth + 0.4,
        dark,
        'stone',
      );
      box(
        start + width / 2,
        base + height - 0.27 * scale,
        z - depth,
        width + 0.6,
        0.31 * scale,
        2 * depth + 0.61,
        masonry,
        'stone',
      );
      for (let k = 0; k <= n; k++) {
        const pier = start + span * k;
        box(pier, base, z - depth, 2.43 * scale, height - 0.35 * scale, 2 * depth + 0.3, dark, 'stone');
        if (base < 0) {
          box(pier, base, z - depth, 3.24, height * 0.45, 2 * depth + 0.85, dark, 'stone');
          box(pier, base + height * 0.45, z - depth, 3.44, 0.43, 2 * depth + 1.26, masonry, 'stone');
          f.face(
            [
              p(pier - 0.78, 3, z + 0.74),
              p(pier + 0.78, 3, z + 0.74),
              p(pier + 0.78, height - 3, z + 0.74),
              p(pier - 0.78, height - 3, z + 0.74),
            ],
            0xffffff,
            flag,
          );
          box(pier, height - 3, z + 0.66, 2, 0.14, 0.3, bronze);
        }
        if (k === n) break;
        const x = pier + b,
          cap = base + height - 0.77 * scale;
        const pts = [
          [-5.45, 5.45],
          [-4.66, 3.65],
          [-2.83, 1.84],
          [0, 0.52],
          [2.83, 1.84],
          [4.66, 3.65],
          [5.45, 5.45],
        ];
        for (let j = 1; j < pts.length; j++) {
          const u = x + pts[j - 1][0] * scale,
            v = x + pts[j][0] * scale,
            y = cap - pts[j - 1][1] * scale,
            h = cap - pts[j][1] * scale;
          for (const dz of [0, -2 * depth]) {
            f.face(
              [p(u, y, z + dz), p(v, h, z + dz), p(v, cap, z + dz), p(u, cap, z + dz)],
              0x96897a,
              'stone',
              1,
              undefined,
              0.71,
            );
          }
          f.face([p(u, y, z), p(v, h, z), p(v, h, z - 2 * depth), p(u, y, z - 2 * depth)], 0x463c38, 'stone');
          f.face(
            [
              p(u, y, z + 0.08),
              p(v, h, z + 0.08),
              p(v, h + 0.39 * scale, z + 0.08),
              p(u, y + 0.39 * scale, z + 0.08),
            ],
            masonry,
          );
        }
      }
    }

    function hoist(x: number, z: number, h: number) {
      box(x, 0.26, z, 2.6, 2.1, 2.68, 0x765749, 'stone');
      box(x, 2, z, 0.53, h - 1, 0.66, soot, 'board');
      f.bar(p(x - 2, h * 0.74, z), p(x + 5, h + 0.22, z), 0.27, soot, 0.14, 5);
      f.bar(p(x, h * 0.42, z), p(x + 3, h * 0.9, z), 0.21, soot, 0.14, 5);
      f.bar(p(x, h + 1, z), p(x + 5, h + 0.22, z), 0.052, soot, 0.052, 4);
      f.bar(p(x + 4.8, h, z), p(x + 4.8, h * 0.47, z), 0.045, soot, 0.045, 4);
      box(x + 4.8, h * 0.47 - 0.84, z, 0.88, 0.86, 0.88, 0x956249, 'board');
    }

    function cutter(x: number) {
      const bow = x - 4,
        stern = x + 3.5,
        z = 1.38;
      for (const k of [-1, 1]) {
        const a = z + k * 0.84;
        f.face(
          [p(bow + 0.7, -1.77, a), p(stern - 0.3, -1.77, a), p(stern, -0.32, a), p(bow, 0.12, a)],
          0x46332c,
          'board',
          0.7,
          undefined,
          0.29,
        );
        f.bar(p(bow, 0.12, a), p(stern, -0.32, a), 0.084, bronze, 0.066, 4);
        const end = k < 0 ? bow : stern,
          keel = k < 0 ? bow + 0.7 : stern - 0.3,
          deck = k < 0 ? 0.12 : -0.32;
        f.face(
          [p(keel, -1.77, z - 0.84), p(keel, -1.77, z + 0.84), p(end, deck, z + 0.84), p(end, deck, z - 0.84)],
          0x46332c,
          'board',
        );
      }
      f.face(
        [p(bow, 0.12, z - 0.84), p(stern, -0.32, z - 0.84), p(stern, -0.32, z + 0.84), p(bow, 0.12, z + 0.84)],
        soot,
      );
      f.bar(p(x, -0.36, z), p(x, 8, z), 0.12, soot, 0.06, 5);
      for (const end of [bow, stern])
        f.bar(p(x, 7.23, z), p(end, end === bow ? 0.12 : -0.32, z), 0.041, soot, 0.032, 4);
      f.bar(p(x - 2.8, 4.6, z), p(x + 2.1, 5.38, z), 0.072, soot, 0.07, 4);
      f.face([p(x - 2.7, 4.56, z), p(x - 0.2, 3.8, z), p(x + 2, 5.38, z)], 0xb78d67, 'wash');
      f.face([p(x, 7.27, z), p(x + 2, 7.65, z), p(x, 7.96, z)], 0xa14c3f);
      box(x + 1.24, -0.26, z, 1.76, 1.14, 1.29, 0x68473c, 'board');
      box(x + 1.24, 0.76, z, 1.96, 0.16, 1.53, soot);
      box(x + 1.24, 0.13, z + 0.66, 1.22, 0.39, 0.08, 0xffb752);
    }
    const length = i % 2 ? 68 : 88;
    const left = -length / 2;
    box(0, -2.3, -3.13, length, 2.67, 6.3, 0x504947, 'stone');
    box(0, 0.33, -3.11, length, 0.24, 6.48, 0xa08a70, 'stone');
    for (let u = left + 1; u < -left; u += 6) {
      box(u, -2, 0.17, 0.54, 2.98, 0.79, 0x4d3e3e, 'stone');
      box(u, 0.98, 0.17, 0.29, 1.02, 0.29, soot);
      box(u, 1.96, 0.17, 0.52, 0.63, 0.52, 0xffce78);
      box(u, 2.58, 0.17, 0.62, 0.12, 0.62, soot);
      for (let j = 0; j < 23; j++) {
        const t = r() ** 2;
        f.floor(
          ...p(u + (r() - 0.5) * (0.54 + t * 2), -1.643, 1.03 + t * 12),
          0.11 + r() * 0.92,
          0.04 + r() * 0.085,
          r() > 0.76 + t * 0.21 ? 0xffba6e : r() > 0.36 ? 0xa17866 : 0x574c4e,
        );
      }
    }

    // Irregular pitched roofs recede behind the piers. Keep the moon and
    // the viaduct spans open instead of walling off the entire horizon.
    for (let x = left; x < -left;) {
      const w = 5.4 + r() * 4.2,
        u = x + w / 2;
      const opening =
        (i === 0 && u > -15 && u < 29) || (i === 1 && u > 0 && u < 24) || (i === 2 && u > -12 && u < 22);
      if (!opening) house(u, -1.85 - r() * 3.9, w - 0.17, 6 + r() * 5.2, Math.floor(r() * 3));
      else if (i === 2) house(u, -6.2, w - 0.28, 4.68, 2);
      if (!(i === 0 && u > 2 && u < 19)) {
        const h = 8 + Math.pow(r(), 2) * 11;
        box(u, -2, -19, w + 1, h + 2, 10, 0x645853, 'stone');
        if (!(i === 0 && u > -18 && u < 30)) {
          f.face(
            [
              p(u - w * 0.5, 0.6, -13.94),
              p(u + w * 0.5, 0.6, -13.94),
              p(u + w * 0.5, h, -13.94),
              p(u - w * 0.5, h, -13.94),
            ],
            0xb2998f,
            fronts[0],
            0.55,
          );
        }
        f.lathe(
          ...p(u, h, -19),
          [
            [0, w * 0.79],
            [r() * 6 + 2, 0.05],
          ],
          0x48454d,
          4,
          'slate',
        );
      }
      x += w;
    }
    if (i === 2 || i === 3) cutter(i === 2 ? -5 : 3);
    if (i === 0 || i === 1) {
      const start = i === 0 ? -22 : -5,
        n = i === 0 ? 4 : 3;
      arcade(start, n, 13, -2.4, 15.3, -1.7);
      arcade(start, n * 2, 6.5, 12.9, 5.8, -2.36);
      tower(start, -3, 17, 2.96);
      tower(start + n * 13, -3, 15.5, 2.65);
    }
    if (i === 2 || i === 3) {
      tower(i === 2 ? -14 : 24, -2, 12, 2.52, true);
      hoist(i === 2 ? 3 : -21, 0.24, 9);
      hoist(i === 2 ? 15 : -10, 0.24, 7);
      const center = i === 3 ? 9 : -25;
      for (let j = 0; j < 3; j++) {
        const h = [22, 26, 19][j];
        if (i === 2) tower(center + j * 5, -10, h - 5, j === 1 ? 2.9 : 1.83);
        else {
          f.lathe(
            ...p(center + j * 4, -2, -10),
            [
              [0, 2.15],
              [h - 2, 1.1],
              [h, 1.05, 0xb39e7f],
              [h + 0.26, 1.24, soot],
            ],
            0x935541,
            9,
            'stone',
          );
        }
      }
    }
  }
  wharf(0, 33);
  wharf(1, 42);
  wharf(2, 33);
  wharf(3, 42);
}
