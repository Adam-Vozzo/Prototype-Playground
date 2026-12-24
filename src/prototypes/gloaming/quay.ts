import { Forms, type P } from './forms';
import { grain, halo, paint, random, turn } from './paint';
import { distanceCity } from './skyline';

export const iron = 0x342536,
  brass = 0xde9f58,
  stone = 0xb39684,
  cream = 0xffe3a2;
export type Light = (x: number, y: number, z: number, size: number) => import('three').Sprite;
const oak = 0x48383a,
  lead = 0x27232b,
  sandstone = 0xd4b38d,
  copper = 0xb57a43,
  patina = 0x4a7170,
  parchment = 0xffdb89;
const { sin, cos, PI } = Math;

function plaque(name: string) {
  return paint(252, 40, (c) => {
    const r = random(99);
    c.fillStyle = '#261917';
    c.fillRect(0, 0, 252, 40);
    c.fillStyle = '#482420';
    c.fillRect(2, 2, 248, 36);
    c.strokeStyle = '#c6985c';
    c.strokeRect(4.5, 3.5, 243, 33);
    c.strokeRect(7.5, 6.5, 237, 27);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = '#16141e3c';
      c.fillRect(r() * 252, r() * 40, r() * 18, 1);
    }
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = 'bold 24px Georgia,serif';
    function gilt(text: string, x: number, width: number) {
      c.fillStyle = '#140f18';
      c.fillText(text, x + 1, 23, width);
      c.fillStyle = '#ffe099';
      c.fillText(text, x, 21, width);
    }
    if (name === 'PACKET POST') {
      // Leave a break in the inscription behind the orrery's finial.
      gilt('PACKET', 74, 92);
      gilt('POST', 178, 83);
    } else if (name === 'MOTH & INK') {
      gilt('MOTH', 62, 67);
      gilt('&', 127, 23);
      gilt('INK', 191, 66);
    } else gilt(name, 126, 191);
    for (const x of [18, 234]) {
      c.save();
      c.translate(x, 20);
      c.rotate(PI / 4);
      c.fillRect(-4, -4, 8, 8);
      c.strokeRect(-6, -6, 12, 12);
      c.restore();
    }
    grain(c, 32);
  });
}
// Enamel clock and four guild seals. The medallion signs need to read
// from the side street as well as from the fountain.
type Guild = 'letter' | 'bell' | 'moth' | 'boat';
function device(motif: 'dial' | Guild) {
  return paint(96, 96, (c) => {
    c.translate(48, 48);
    const dial = motif === 'dial';
    for (const [r, col] of [
      [48, '#1c1920'],
      [46, '#ac7642'],
      [43, '#38202a'],
      [40, '#d4994f'],
      [39, dial ? '#ebbf72' : '#233035'],
    ] as const) {
      c.beginPath();
      c.arc(0, 0, r, 0, turn);
      c.fillStyle = col;
      c.fill();
    }
    c.strokeStyle = dial ? '#583333' : '#eab36e';
    c.fillStyle = dial ? '#48282a' : '#ebc47c';
    for (let i = 0; i < 60; i++) {
      c.rotate(turn / 60);
      c.fillRect(-0.7, 35, 1.4, 2);
      if (i % 5 === 0) c.fillRect(-1.5, dial ? 27 : 32, 3, dial ? 10 : 4);
    }
    const shape = (d: string) => c.fill(new Path2D(d));
    if (dial) {
      c.beginPath();
      c.arc(0, 0, 24, 0, turn);
      c.stroke();
      c.rotate(0.93);
      shape('M-1 9 L-3 -20 L0 -33 L3 -20 L1 9 Z');
      c.rotate(-2.21);
      shape('M-2 5 L-4 -14 L0 -23 L4 -14 L2 5 Z');
      c.fillRect(-4, -4, 8, 8);
    } else if (motif === 'letter') {
      c.fillRect(-23, -14, 46, 29);
      c.fillStyle = '#3b2924';
      shape('M-23 -14 L0 0 L23 -14 L23 -10 L0 6 L-23 -10 Z');
      c.fillStyle = '#c45136';
      c.beginPath();
      c.arc(0, 4, 5, 0, turn);
      c.fill();
    } else if (motif === 'boat') {
      shape(
        'M-1 7 L-1 -27 L1 -27 L1 7 Z M-4 6 L-4 -19 L-18 6 Z M4 -21 Q19 -11 21 6 L4 4 Z M-25 9 Q0 14 25 9 L16 17 L-12 17 Z',
      );
    } else if (motif === 'bell') {
      shape(
        'M0 -24 L4 -24 L4 -18 Q15 -17 15 1 L23 10 L-23 10 L-15 1 Q-15 -17 -4 -18 L-4 -24 Z M-7 14 Q0 28 7 14 Z',
      );
      c.fillStyle = '#4d2b26';
      c.fillRect(-15, 2, 30, 2);
    } else {
      for (let i = 0; i < 2; i++) {
        c.scale(-1, 1);
        c.fillStyle = '#edc478';
        shape('M0 -15 L3 11 L0 24 L9 8 L19 21 L24 13 L18 3 Q28 1 24 -18 Q8 -15 2 -5 L8 -19 L2 -9 Z');
        c.fillStyle = '#362234';
        shape('M11 -5 L17 -13 L20 -6 L15 1 Z');
      }
    }
    grain(c, 44);
  });
}

// Silhouettes behind glass, sharp lead lines and a low, patchy light.
// Share the same glass across an entire floor for a single draw call.
function glass(lit: boolean, shop = false) {
  return paint(80, 96, (c) => {
    const r = random(shop ? 77 : 221),
      g = c.createRadialGradient(30, 63, 0, 40, 49, 62);
    const ink = lit ? '#35262a' : '#201f28';
    for (const [i, color] of (lit
      ? [
          [0, '#ffe3a2'],
          [0.48, '#f6aa57'],
          [0.78, '#a4502e'],
          [1, '#371c22'],
        ]
      : [
          [0, '#836966'],
          [0.47, '#57555d'],
          [1, '#29232e'],
        ]) as [number, string][])
      g.addColorStop(i, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 80, 96);
    if (shop) {
      for (const row of [55, 89]) {
        c.fillStyle = ink;
        c.fillRect(0, row, 80, 4);
        for (let x = 0; x < 76;) {
          const w = 4 + Math.floor(6 * r()),
            h = 8 + Math.floor(r() * 13);
          c.fillStyle = r() < 0.5 ? '#632d22' : '#351f25';
          c.fillRect(x, row - h, w, h);
          c.fillRect(x + w * 0.32, row - h - 5, w * 0.4, 6);
          c.fillStyle = '#f4b35780';
          c.fillRect(x + 1, row - h * 0.7, w - 2, h * 0.4);
          x += w + 1 + Math.round(r() * 5);
        }
      }
    } else {
      c.fillStyle = '#321c2e82';
      shape('M0 0 L38 0 Q36 19 12 58 L21 96 H0 Z M80 0 H49 Q53 29 68 51 L58 96 H80 Z');
      function shape(d: string) {
        c.fill(new Path2D(d));
      }
      c.strokeStyle = '#3924229e';
      c.lineWidth = 1.55;
      for (let i = -100; i < 86; i += 24) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i + 85, 96);
        c.moveTo(i, 96);
        c.lineTo(i + 85, 0);
        c.stroke();
      }
    }
    for (let i = 0; i < 20; i++) {
      c.fillStyle = '#ffffca17';
      c.fillRect(80 * r(), 12 * r(), 1, 80 * r());
    }
    c.fillStyle = ink;
    c.fillRect(0, 0, 80, 5);
    c.fillRect(0, 29, 80, 4);
    c.fillRect(0, 91, 80, 5);
    c.fillRect(0, 0, 4, 96);
    c.fillRect(76, 0, 4, 96);
    for (const x of [25, 52]) c.fillRect(x, 0, 3, 96);
    grain(c, 26);
  });
}

function sortingHall() {
  return paint(96, 96, (c) => {
    const r = random(222);
    c.fillStyle = '#2a1e22';
    c.fillRect(0, 0, 96, 96);
    // Individual cubbies packed with folded letters and ribbons.
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const x = 4 + i * 22,
          y = 5 + j * 22;
        c.fillStyle = ['#ffbf67', '#df8c4d', '#95472c', '#e7923f'][Math.floor(4 * r())];
        c.fillRect(x, y, 20, 20);
        c.fillStyle = '#5c2f288a';
        c.fillRect(x, y, 20, 4);
        const n = Math.floor(r() * 5);
        for (let k = 1; k <= n; k++) {
          c.fillStyle = k % 2 ? '#64362b' : '#3b2023';
          c.fillRect(x + 2 + r(), y + 20 - k * 3, 16, 3);
          c.fillStyle = '#d19354';
          c.fillRect(x + 3 + r(), y + 21 - k * 3, 13, 1);
          c.fillStyle = '#af3728';
          c.fillRect(x + 9, y + 20 - k * 3, 2, 3);
        }
      }
    c.fillStyle = '#391f24';
    c.fillRect(0, 46, 96, 4);
    c.fillRect(46, 0, 4, 96);
    c.fillStyle = '#ffffc30f';
    c.fill(new Path2D('M0 66 L64 0 L75 0 L0 77 Z M45 96 L96 38 L96 54 L59 96 Z'));
    grain(c, 36);
  });
}
function notice() {
  return paint(72, 107, (c) => {
    c.fillStyle = '#cfac7d';
    c.fillRect(0, 0, 72, 107);
    c.fillStyle = '#273236';
    c.fillRect(4, 4, 64, 74);
    c.fillStyle = '#b16a43';
    c.beginPath();
    c.arc(36, 33, 23, 0, turn);
    c.fill();
    c.fillStyle = '#ecd49a';
    c.fill(
      new Path2D(
        'M35 60 L35 9 L41 15 L34 19 L34 60 Z M34 17 Q25 37 13 57 L34 53 Z M38 20 Q58 37 58 55 L38 52 Z M6 58 Q33 65 66 58 L51 69 H20 Z',
      ),
    );
    c.fillStyle = '#2d2225';
    c.textAlign = 'center';
    c.font = 'bold 12px Georgia,serif';
    c.fillText('PASSAGE', 36, 91, 60);
    for (let i = 0; i < 5; i++) c.fillRect(7 + 12 * i, 96, 10, 2);
    grain(c, 59);
  });
}
function gutters(f: Forms, x: number, z: number, y: number) {
  const rim = 0x957254;
  f.lathe(
    x,
    0.34,
    z,
    [
      [0, 0.125],
      [0.15, 0.125, rim],
      [0.19, 0.089],
      [y - 0.94, 0.089],
      [y - 0.88, 0.153, rim],
      [y - 0.48, 0.18],
      [y - 0.4, 0.215, rim],
    ],
    0x424748,
    7,
  );
  for (const h of [1, 3.34, 5.47])
    f.lathe(
      x,
      h,
      z,
      [
        [0, 0.108],
        [0.095, 0.108],
      ],
      rim,
      7,
    );
  f.bar([x, 0.48, z], [x, 0.17, z + 0.33], 0.116, lead, 0.127, 7);
}

export function streets(f: Forms, light: Light, skyline: Forms) {
  const r = random(882),
    warm = glass(true),
    cool = glass(false),
    stock = glass(true, true),
    bay = sortingHall(),
    bill = notice(),
    shadow = halo('#190f1e', 'ed', true),
    clock = device('dial'),
    marks = { bell: device('bell'), letter: device('letter'), moth: device('moth'), boat: device('boat') };
  const sides = [-1, 1];
  const line = (a: P, b: P, w: number, color: number) => f.bar(a, b, w, color, w, 4);
  function arch(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    trim: number,
    border: number,
    blocks: number,
  ) {
    // A recessed fanlight, with individually cut voussoirs and a keystone.
    function p(i: number, thickness: number, depth: number): P {
      const a = (i * PI) / blocks;
      return [x + (rx + thickness) * cos(a), y + (ry + thickness) * sin(a), z + depth];
    }
    for (let i = 0; i < blocks; i++) {
      const snug = i === (blocks - 1) / 2,
        v = snug ? 0.09 : 0,
        t = border + v;
      const a = p(i, 0, v),
        b = p(i + 1, 0, v),
        c = p(i + 1, t, v),
        d = p(i, t, v);
      f.face([[x, y, z - 0.13], p(i, 0, -0.13), p(i + 1, 0, -0.13)], 0xcd7639, 'wash');
      f.face([a, b, c, d], snug ? brass : trim, 'wash', 0.66 + 0.34 * r());
      f.face([a, b, p(i + 1, 0, -0.14), p(i, 0, -0.14)], oak, 'wash', 0.51);
      f.face([d, c, p(i + 1, t, -0.14), p(i, t, -0.14)], trim, 'wash', 0.55);
      line(a, d, 0.017, oak);
      if (!(i % 2)) line([x, y, z - 0.1], p(i, 0, -0.09), 0.023, lead);
    }
  }
  function sash(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    lit: boolean,
    merch?: ReturnType<typeof paint>,
  ) {
    f.box(x, y - 0.08, z, w + 0.25, h + 0.22, 0.09, lead);
    f.wall(x, y, z + 0.05, w, h, 0xffffff, lit ? (merch ?? warm) : cool);
    f.box(x, y - 0.19, z + 0.07, w + 0.45, 0.13, 0.39, sandstone, 'wash');
    f.box(x, y + h + 0.05, z + 0.05, w + 0.34, 0.14, 0.22, oak, 'board');
    if (lit && merch) light(x, y + h * 0.54, z + 0.18, w * 1.17);
  }
  function pendant(x: number, z: number, kind: Guild) {
    const y = 4.99;
    line([x, y, z], [x, y, z + 1.8], 0.061, lead);
    line([x, y - 0.56, z], [x, y, z + 0.91], 0.044, lead);
    const p: P = [x, y - 0.78, z + 1.17];
    const at = (u: number, v: number, d = 0): P => [
      p[0] + u * 0.64 - d * 0.77,
      p[1] + v,
      p[2] + u * 0.77 + d * 0.64,
    ];
    for (const u of [-0.29, 0.29]) line(at(u, 0.44), at(0, 0.78, 0.0), 0.018, copper);
    f.bar(at(0, 0, -0.07), at(0, 0, 0.07), 0.59, oak, 0.59, 12);
    for (const s of sides)
      f.face(
        [
          at(-0.605, -0.605, s * 0.073),
          at(0.605, -0.605, s * 0.073),
          at(0.605, 0.605, s * 0.073),
          at(-0.605, 0.605, s * 0.073),
        ],
        0xffffff,
        marks[kind],
      );
    f.lathe(
      x,
      y - 0.18,
      z + 1.76,
      [
        [0, 0.021],
        [0.18, 0.12],
        [0.45, 0.01],
      ],
      brass,
      5,
    );
  }
  function keg(x: number, z: number, k: number) {
    f.floor(x, 0.0023, z, 1.84, 1.65, 0xffffff, shadow);
    f.lathe(
      x,
      0,
      z,
      [
        [0, 0.38],
        [0.13, 0.41, lead],
        [0.14, 0.42, copper],
        [0.48, 0.465],
        [0.52, 0.475, lead],
        [0.92, 0.42],
        [1, 0.41, lead],
        [1.05, 0.413, copper],
        [1.06, 0.34],
      ],
      0x996444,
      10,
      'board',
      k,
    );
    f.lathe(
      x,
      1.06,
      z,
      [
        [0, 0.32],
        [0.014, 0.32],
      ],
      0x614337,
      10,
      '',
      k,
    );
  }
  function bundles(x: number, z: number, n: number) {
    for (let j = 0; j < n; j++) {
      const xx = x + 0.08 * sin(j * 5),
        y = j * 0.32;
      f.box(xx, y, z, 0.78, 0.31, 0.5, j % 2 ? 0xb88d65 : 0xd4aa74, 'wash', j * 0.05);
      f.box(xx, y + 0.135, z, 0.8, 0.045, 0.52, oak, '', j * 0.05);
      f.box(xx, y, z, 0.045, 0.33, 0.54, oak, '', j * 0.05);
      f.wall(xx + 0.19, y + 0.1, z + 0.275, 0.22, 0.126, cream);
      f.wall(xx + 0.18, y + 0.16, z + 0.28, 0.14, 0.021, oak);
    }
  }

  function house(
    x: number,
    z: number,
    w: number,
    h: number,
    plaster: number,
    trim: number,
    roof: number,
    name: string,
    style: Guild,
  ) {
    const post = style === 'letter',
      b = w / 2,
      peak = h + w * (post ? 0.73 : 0.59);
    const upper = post ? 0.16 : 0.48;
    const v = z + upper;
    f.box(x, 0, z - 2.48, w, h, 4.96, plaster, 'wash');
    f.box(x, 0, z + 0.08, w - 0.04, 4.26, 0.28, trim, post ? 'stone' : 'board');
    f.box(x, 0, z + 0.2, w, 0.74, 0.25, 0x725c57, 'stone');
    f.box(x, 4.17, z, w + 0.06, h - 4.17, upper * 2, plaster, post ? 'stone' : 'wash');
    for (const y of [4.07, h - 0.22, h]) {
      f.box(x, y, z - 2.11, w + 0.38, 0.18, 4.45 + upper * 2, oak, 'board');
      f.box(x, y + 0.145, v + 0.14, w + 0.35, 0.053, 0.16, y === 4.07 ? copper : lead);
    }
    for (const i of sides) {
      const u = x + i * (b - 0.24);
      f.box(u, 0, z + 0.232, 0.38, 4.14, 0.46, lead, 'board');
      for (let j = 0; j < 10; j++) {
        const wide = j === 0 || j === 8;
        f.box(
          u,
          0.416 * j,
          z + 0.24,
          wide ? 0.61 : j % 2 ? 0.45 : 0.52,
          0.39,
          wide ? 0.61 : 0.5,
          wide ? copper : post ? sandstone : 0x967766,
          'wash',
        );
      }
      f.box(u, 4.26, v + 0.036, 0.18, h - 4.3, 0.18, oak, 'board');
      if (!post) line([u, 3.49, z + 0.42], [u, 4.19, v + 0.33], 0.118, oak);
      else f.box(u, 4.2, v + 0.07, 0.49, h - 4.31, 0.31, 0xe1c4a4, 'stone');
    }
    // A projecting timber gallery on the two shophouses.
    const floors = Math.round((h - 4.17) / 2.78);
    for (let j = 0; j < floors; j++) {
      const y = 4.28 + 2.78 * j;
      if (j) f.box(x, y - 0.11, v + 0.02, w, 0.12, 0.23, post ? sandstone : oak);
      for (const i of [-1, 0, 1]) {
        const u = x + i * w * 0.297,
          ww = w * 0.18;
        if (!post) {
          f.box(u - w * 0.146, y, v + 0.05, 0.125, 2.72, 0.16, oak, 'board');
          if (i) line([u + i * ww * 0.57, y + 0.26, v + 0.04], [u + i * ww * 0.72, y + 2.34, v + 0.04], 0.06, oak);
        }
        sash(u, y + 0.45, v + 0.13, ww, 1.48, r() > 0.52 || (!j && i === 1));
        if (post) arch(u, y + 2.05, v + 0.23, ww * 0.58, 0.33, sandstone, 0.14, 7);
        else
          for (const s of sides)
            f.box(u + s * (ww * 0.5 + 0.27), y + 0.43, v + 0.08, 0.26, 1.47, 0.12, trim, 'board');
      }
    }
    f.face(
      [
        [x - b, h, v],
        [x + b, h, v],
        [x, peak, v],
      ],
      plaster,
      post ? 'stone' : 'wash',
    );
    for (const i of sides) {
      const u = x + i * (b + 0.28),
        eave = h - 0.1;
      f.face(
        [
          [u, eave, v + 0.48],
          [u, eave, z - 5.35],
          [x, peak + 0.18, z - 5.35],
          [x, peak + 0.18, v + 0.48],
        ],
        roof,
        'slate',
        i < 0 ? 1.23 : 0.79,
      );
      line([u, eave, v + 0.5], [x, peak + 0.17, v + 0.5], 0.147, oak);
      line([u, eave + 0.085, v + 0.58], [x, peak + 0.27, v + 0.58], 0.051, post ? copper : sandstone);
      line([x + i * (b - 0.07), h, v + 0.04], [x, peak - 0.12, v + 0.04], 0.107, oak);
      for (const fraction of [0.28, 0.58])
        f.box(
          x + i * b * fraction,
          h + 0.14,
          v + 0.04,
          0.14,
          (1 - fraction) * (peak - h) - 0.31,
          0.13,
          oak,
          'board',
        );
      if (!post)
        line(
          [x + i * b * 0.26, h + 0.14, v + 0.1],
          [x + i * b * 0.63, h + (peak - h) * 0.38, v + 0.1],
          0.083,
          oak,
        );
    }
    f.box(x, h, v + 0.04, 0.18, peak - h, 0.17, oak);
    f.bar([x, peak + 0.17, v + 0.56], [x, peak + 0.17, z - 5.4], 0.128, lead);
    f.lathe(
      x,
      peak + 0.12,
      v + 0.35,
      [
        [0, 0.2],
        [0.34, 0.1],
        [0.43, 0.18],
        [0.94, 0.012],
      ],
      copper,
      6,
    );
    if (post) {
      // A gilded instrument above the sorting hall and a patinated lookout.
      f.bar([x, h + 1.66, v + 0.1], [x, h + 1.66, v + 0.43], 1.48, oak, 1.41, 16);
      f.wall(x, h + 0.21, v + 0.445, 2.9, 2.9, 0xffffff, clock);
      const tx = x + 2.46,
        tz = z - 2.32;
      f.lathe(
        tx,
        h - 0.8,
        tz,
        [
          [0, 1.42],
          [7.35, 1.42],
          [7.44, 1.66, sandstone],
          [7.66, 1.66, oak],
          [7.71, 1.24, brass],
          [9.45, 1.24, lead],
          [9.54, 1.59, brass],
          [9.8, 1.59, patina],
          [10.48, 1.18, patina],
          [11.56, 0.95, patina],
          [14.36, 0.12, patina],
          [15, 0.04, copper],
        ],
        0xb37355,
        8,
        'stone',
      );
      for (let j = 0; j < 8; j++) {
        const a = ((j + 0.5) * turn) / 8;
        f.lathe(
          tx + 1.26 * sin(a),
          h + 6.91,
          tz + 1.26 * cos(a),
          [
            [0, 0.16],
            [1.78, 0.16],
          ],
          sandstone,
          5,
        );
      }
    } else {
      sash(x, h + 0.54, v + 0.18, 1.15, 1.64, true);
      const chim = x - w * 0.26;
      f.box(chim, h, z - 3, 0.88, peak - h, 0.75, 0xa55f4c, 'stone');
      f.box(chim, peak - 0.19, z - 3, 1, 0.25, 0.89, oak);
      for (const i of sides)
        f.lathe(
          chim + i * 0.21,
          peak,
          z - 3,
          [
            [0, 0.14],
            [0.62, 0.14],
            [0.69, 0.19],
            [0.77, 0.19],
          ],
          0xb46953,
          7,
        );
    }

    // Over the tide, the houses stand on a high quay wall. The return on the
    // eastern corner is visible all the way from Lantern Park.
    f.box(x, -1.86, z - 2.48, w, 1.87, 4.96, 0x645753, 'stone');
    f.box(x, -0.39, z - 2.48, w + 0.21, 0.39, 5.22, 0x7a6660, 'stone');
    f.face(
      [
        [x - b, h, z - 4.96],
        [x + b, h, z - 4.96],
        [x, peak, z - 4.96],
      ],
      plaster,
      'wash',
      0.55,
    );
    if (style === 'moth') {
      const east = x + b;
      f.box(east, 0.02, z - 2.42, 0.17, 1, 4.96, stone, 'stone');
      for (let i = 0; i < 3; i++) {
        const u = z - 0.68 - 1.61 * i;
        for (let j = 0; j < 3; j++) {
          const y = 1.21 + j * 3.02;
          f.box(east, y - 0.14, u, 0.16, 1.89, 1.36, oak);
          const edge = east + 0.09;
          f.face(
            [
              [edge, y, u + 0.536],
              [edge, y, u - 0.536],
              [edge, y + 1.58, u - 0.536],
              [edge, y + 1.58, u + 0.536],
            ],
            0xffffff,
            !j ? bill : (i + j) % 2 ? cool : warm,
          );
          f.box(east + 0.09, y - 0.22, u, 0.3, 0.14, 1.57, stone, 'wash');
        }
        f.box(east, 0.04, u - 0.95, 0.24, h - 0.08, 0.16, oak, 'board');
      }
      gutters(f, east + 0.16, z - 0.15, h + 0.28);
      f.bar([east + 0.19, h - 0.17, z - 5.04], [east + 0.19, h - 0.17, z + 0.64], 0.135, lead, 0.135, 7);
    }
    if (post) {
      for (const i of sides) {
        gutters(f, x + i * (b - 0.074), z + 0.663, h + 0.26);
        f.bar(
          [x + i * (b - 0.074), h - 0.18, z + 0.663],
          [x + i * (b + 0.255), h - 0.18, z + 0.426],
          0.137,
          lead,
          0.137,
          7,
        );
      }
    }

    const door = post ? x : x - w * 0.305;
    // Return the door jambs into a dark reveal, then add the fan and lintel.
    f.box(door, 0.03, z + 0.326, 1.69, 2.59, 0.19, lead);
    f.wall(door, 0.15, z + 0.432, 1.4, 2.35, post ? 0x5f807a : 0x88463c, 'board');
    for (const s of sides) {
      const u = door + s * 0.89;
      f.box(u, 0, z + 0.41, 0.22, 2.58, 0.36, sandstone, 'wash');
      for (const y of [0.12, 0.4, 2.36]) f.box(u, y, z + 0.43, 0.32, 0.112, 0.436, copper);
      f.box(door + s * 0.31, 0.37, z + 0.445, 0.53, 0.84, 0.079, oak, 'board');
    }
    sash(door, 1.53, z + 0.47, 1.06, 0.69, true);
    arch(door, 2.54, z + 0.58, 0.78, 0.61, sandstone, 0.25, 11);
    f.box(door, 0.02, z + 0.585, 2.05, 0.184, 0.81, stone, 'stone');
    f.box(door + 0.51, 1.22, z + 0.518, 0.11, 0.15, 0.115, brass);
    const center = post ? x : x + w * 0.15,
      span = post ? 5.54 : w * 0.616;
    f.box(center, 3.44, z + 0.406, span + 0.27, 0.77, 0.34, lead);
    f.wall(center, 3.43, z + 0.584, span, 0.765, 0xffffff, plaque(name));
    for (const y of [3.44, 4.13]) f.box(center, y, z + 0.56, span + 0.22, 0.052, 0.126, copper);
    if (post) {
      for (const s of sides) {
        const u = x + s * 2.28;
        sash(u, 0.95, z + 0.36, 1.62, 1.52, true, bay);
        arch(u, 2.57, z + 0.55, 0.92, 0.42, sandstone, 0.17, 9);
        const lx = x + s * 1.23;
        f.box(lx, 2.04, z + 0.58, 0.08, 0.08, 0.78, lead);
        f.lathe(
          lx,
          1.72,
          z + 0.95,
          [
            [0, 0.04],
            [0.11, 0.164, lead],
            [0.6, 0.198, parchment],
            [0.62, 0.24, brass],
            [0.83, 0.052, patina],
          ],
          lead,
          6,
        );
        light(lx, 2.11, z + 1.07, 1.84);
      }
      // A curbside pillar box and tied packets by the collecting door.
      const bx = x - 2.92,
        bz = z + 1.45;
      f.lathe(
        bx,
        0,
        bz,
        [
          [0, 0.494],
          [0.22, 0.494],
          [0.29, 0.415],
          [1.67, 0.415, 0x9c3234],
          [1.72, 0.527, brass],
          [1.86, 0.52, 0x822f37],
          [2.01, 0.275, 0xaf4340],
          [2.03, 0.058, brass],
        ],
        lead,
        10,
      );
      f.floor(bx, 0.002, bz, 2, 2, 0xffffff, shadow);
      f.wall(bx, 0.683, bz + 0.402, 0.494, 0.494, 0xffffff, marks.letter);
      for (const h of [0.31, 0.423, 1.31])
        f.lathe(
          bx,
          h,
          bz,
          [
            [0, 0.43],
            [0.045, 0.43],
          ],
          copper,
          10,
        );
      f.box(door, 1.19, z + 0.511, 0.61, 0.131, 0.07, copper);
      f.wall(door, 1.22, z + 0.55, 0.527, 0.058, lead);
      f.box(bx, 1.35, bz + 0.4, 0.58, 0.154, 0.11, lead);
      f.box(bx, 1.51, bz + 0.46, 0.62, 0.057, 0.2, brass);
      bundles(x + 2.25, z + 1.06, 3);
      bundles(x + 3.07, z + 1.16, 2);
    } else if (style === 'boat') {
      // The ferry ticket office projects beyond the quay on a plank landing.
      f.box(x, -0.34, z + 1.38, w + 0.1, 0.33, 2.96, 0x85654f, 'board');
      for (let i = 0; i <= 4; i++) {
        const px = x - b + 0.26 + ((w - 0.52) * i) / 4;
        f.lathe(
          px,
          -1.77,
          z + 2.75,
          [
            [0, 0.19],
            [1.99, 0.19],
            [2.05, 0.2, copper],
          ],
          oak,
          7,
          'board',
        );
      }
      sash(center - 0.9, 0.98, z + 0.38, 1.68, 1.68, true);
      f.box(center - 0.9, 0.74, z + 0.63, 1.91, 0.13, 0.8, oak, 'board');
      f.wall(center + 1.02, 0.64, z + 0.23, 1.49, 2.24, 0xffffff, bill);
      keg(center + 1.7, z + 1.26, 0.96);
    } else if (style === 'moth') {
      // The apothecary's canted display projects beyond the plaster.
      const span = w * 0.57;
      const knots = [
        [-0.5, 0.23],
        [-0.31, 1.05],
        [0.31, 1.05],
        [0.5, 0.23],
      ] as const;
      for (let j = 0; j < 3; j++) {
        const p = (a: number, y: number, t = 1): P => [center + knots[a][0] * span * t, y, z + knots[a][1] * t];
        for (const [y, top, color, map] of [
          [0, 0.65, trim, 'board'],
          [0.65, 0.75, copper, ''],
          [0.75, 2.61, 0xffffed, stock],
          [2.61, 2.71, oak, ''],
        ] as const)
          f.face([p(j, y), p(j + 1, y), p(j + 1, top), p(j, top)], color, map, j === 1 ? 1 : 0.59);
        f.face(
          [p(j, 2.71, 1.07), p(j + 1, 2.71, 1.07), p(j + 1, 3.4, 0.41), p(j, 3.4, 0.41)],
          patina,
          'slate',
          j === 1 ? 1 : 0.73,
        );
        line(p(j, 0.71), p(j, 2.83), 0.075, oak);
        line(p(j, 2.71, 1.07), p(j, 3.4, 0.41), 0.04, copper);
      }
      light(center, 1.72, z + 1.14, 2.09);
      bundles(center + 0.94, z + 1.42, 2);
    } else {
      for (const i of sides) sash(center + i * w * 0.147, 0.78, z + 0.34, w * 0.243, 1.81, true, stock);
      const width = w * 0.606;
      for (let i = 0; i < 9; i++) {
        const a = center + width * (i / 9 - 0.5),
          b = a + width / 9;
        const color = i % 2 ? 0xd1ab72 : 0x85383c;
        f.face(
          [
            [a, 2.81, z + 1.57],
            [b, 2.81, z + 1.57],
            [b, 3.41, z + 0.3],
            [a, 3.41, z + 0.3],
          ],
          color,
          'wash',
        );
        f.wall((a + b) * 0.5, 2.61, z + 1.57, b - a, 0.21, color, 'wash');
        f.face(
          [
            [a, 2.617, z + 1.57],
            [b, 2.617, z + 1.57],
            [(a + b) / 2, 2.49, z + 1.57],
          ],
          color,
        );
      }
      for (const i of sides) {
        const u = center + i * width * 0.486;
        line([u, 2.12, z + 0.38], [u, 2.84, z + 1.49], 0.049, lead);
      }
      keg(center + 1.36, z + 0.98, 0.97);
      keg(center + 0.51, z + 1.18, 0.88);
    }
    pendant(x - b + 0.37, z + 0.22, style);
  }
  house(-19, -9.51, 7.32, 7.19, 0xaf896a, 0x3a535b, 0x5f5b62, 'THE DORY', 'boat');
  house(-11.74, -9.04, 7.1, 7.14, 0xce9c72, 0x69383e, 0x4b4c5a, 'THE SALT BELL', 'bell');
  house(-4.25, -9.44, 7.85, 9.96, 0xd9b992, 0x425f60, 0x456267, 'PACKET POST', 'letter');
  house(3.03, -8.95, 6.58, 9.94, 0xba927d, 0x38595a, 0x855647, 'MOTH & INK', 'moth');
  distanceCity(skyline);
}
