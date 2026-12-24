import { worn } from './patina';
import * as T from 'three';

export function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export const turn = Math.PI * 2;
export type Ink = CanvasRenderingContext2D;
export function paint(w: number, h: number, draw: (c: Ink) => void) {
  const sheet = document.createElement('canvas');
  sheet.width = w;
  sheet.height = h;
  draw(sheet.getContext('2d')!);
  const tex = new T.CanvasTexture(sheet);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = T.NearestFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  return tex;
}
function wash(c: Ink, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function halo(color: string, opacity: string, hard = false) {
  const spot = paint(64, 64, (c) => {
    wash(c, 32, 32, 32, color + opacity);
    if (hard) wash(c, 32, 32, 19, color + opacity);
  });
  spot.userData.soft = true;
  return spot;
}

export function grain(c: Ink, n: number) {
  const r = random(4134);
  const { width: w, height: h } = c.canvas,
    p = c.getImageData(0, 0, w, h);
  for (let i = 0; i < p.data.length; i += 4) {
    const a = (r() + r() - 1) * n;
    for (let j = 0; j < 3; j++) p.data[i + j] += a;
  }
  c.putImageData(p, 0, 0);
}

export function fabric(type: string) {
  const r = random(619);
  const tex = paint(128, 128, (c) => {
    c.fillStyle = '#e7e0cd';
    c.fillRect(0, 0, 128, 128);
    if (type === 'stone' || type === 'slate') {
      const slate = type === 'slate',
        size = slate ? 16 : 32;
      c.fillStyle = '#504842';
      c.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) {
        for (let i = 0; i < 128 / size; i++) {
          const x = i * size - ((y % 32) * size) / 32;
          const col = 'hsl(' + (25 + r() * 17) + ' 10% ' + (70 + r() * 24) + '%)',
            chip = 1 + Math.floor(r() * 3);
          for (const a of [x, x + 128]) {
            if (a >= 128) continue;
            c.fillStyle = col;
            c.beginPath();
            c.moveTo(a + 1, y + 1);
            c.lineTo(a + size - 1, y + 1);
            c.lineTo(a + size, y + (slate ? 13 : 14));
            c.lineTo(a + size - chip, y + 15);
            c.lineTo(a + chip, y + 16);
            c.lineTo(a + 1, y + 14);
            c.fill();
            c.fillStyle = slate ? '#34242ec2' : '#54413a47';
            c.fillRect(a + 1, y + 1, size - 1, slate ? 4 : 1);
            c.fillRect(a + 1, y + 1, 1, 14);
            c.fillStyle = '#fff8da9b';
            c.fillRect(a + chip, y + (slate ? 14 : 2), size - chip * 2, 1);
            c.fillRect(a + size - 2, y + 4, 1, 8);
            for (let k = 0; k < 13; k++) {
              c.fillStyle = r() < 0.36 ? '#5a40344f' : '#fff9e746';
              c.fillRect(a + 1 + r() * (size - 7), y + 2 + r() * 12, 1 + r() * 5, 1 + r());
            }
          }
        }
      }
    } else if (type === 'board') {
      for (let x = 0; x < 128; x += 16) {
        c.fillStyle = 'hsl(29 15% ' + (72 + r() * 22) + '%)';
        c.fillRect(x, 0, 16, 128);
        c.fillStyle = '#463939';
        c.fillRect(x, 0, 1, 128);
        c.fillStyle = '#fff1d8';
        c.fillRect(x + 1, 0, 1, 128);
        for (let i = 0; i < 49; i++) {
          c.fillStyle = r() < 0.52 ? '#6443334e' : '#ffebca4b';
          const a = x + 2 + ((r() * 13) | 0),
            j = (r() * 128) | 0;
          c.fillRect(a, j, 1, 1 + r() * 33);
        }
        if (r() > 0.4) {
          const y = r() * 121;
          c.fillStyle = '#54403b80';
          c.beginPath();
          c.ellipse(x + 7, y, 2.1, 5, 0.14, 0, turn);
          c.fill();
          c.fillStyle = '#fff4cf';
          c.fillRect(x + 6, y + 4, 3, 1);
        }
      }
    } else {
      for (let i = 0; i < 80; i++) {
        const x = r() * 128,
          y = r() * 128;
        c.fillStyle = r() < 0.5 ? '#92614b24' : '#fffee52f';
        c.fillRect(x, y, 1 + r() * 17, 1 + r() * 3);
        if (i % 5 === 0) c.fillRect(x, y, 1, r() * 18);
      }
      for (let i = 0; i < 5; i++) {
        let x = r() * 106 + 13,
          y = r() * 94;
        for (let j = 0; j < 16; j++) {
          c.fillStyle = '#674a384e';
          c.fillRect(x, y, 1, 1.5);
          x += r() * 3 - 1.34;
          y += r() * 1.6;
        }
      }
    }
    worn(c, type === 'wash' ? 149 : 102, 16);
    grain(c, 43);
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}
// Paint the quay at 40 texels per unit. The footpaths, pools of light and
// shadows share the same coordinates as the props and navigation graph.
export const lamps = [
  [-9, 1.9],
  [3.2, -3.55],
  [4.45, 8.5],
  [8.2, -6.7],
  [16.6, 1.3],
  [18.2, 8.25],
  [-13, -5.4],
];
export function pavement() {
  const r = random(1253);
  return paint(1760, 880, (c) => {
    c.scale(40, 40);
    c.translate(18, 10);
    c.fillStyle = '#282732';
    c.fillRect(-18, -10, 44, 22);
    function stone(x: number, z: number, w: number, h: number, park = false) {
      const lit = r();
      const shade = park ? 42 : 34;
      c.fillStyle =
        'hsl(' + (park ? 34 + r() * 7 : 208 + r() * 53) + ' ' + (park ? 14 : 9) + '% ' + (shade + lit * 12) + '%)';
      c.beginPath();
      c.roundRect(x + 0.012, z + 0.012, w - 0.024, h - 0.024, 0.03 + r() * 0.052);
      c.fill();
      c.fillStyle = '#ffdfa346';
      c.fillRect(x + 0.07, z + 0.02, w - 0.14, 0.025);
      c.fillStyle = '#3729444c';
      c.fillRect(x + 0.06, z + h - 0.05, w - 0.12, 0.032);
      c.fillRect(x + 0.02, z + 0.06, 0.03, h - 0.13);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = r() > 0.4 ? '#1c1c2929' : '#ead9b736';
        c.fillRect(
          x + 0.06 + r() * (w - 0.21),
          z + 0.03 + (h - 0.08) * r(),
          0.023 + r() * 0.11,
          0.023 + r() * 0.024,
        );
      }
      if (r() < 0.084) {
        const a = x + w * 0.25 + r() * w * 0.36;
        c.strokeStyle = '#26212caa';
        c.lineWidth = 0.018;
        c.beginPath();
        c.moveTo(a, z + h);
        c.lineTo(a + 0.04, z + h * 0.61);
        c.lineTo(a - 0.06, z + h * 0.48);
        c.lineTo(a + 0.1, z + h * 0.32);
        c.stroke();
      }
    }
    for (let j = -25; j < 30; j++) {
      let x = -18 - r() * 0.6;
      while (x < 26) {
        const w = 0.48 + r() * 0.39;
        stone(x, j * 0.4, w, 0.4, x > 4.1);
        x += w;
      }
    }
    for (const x of [-14, 3.55, 4.2, 20.5]) for (let j = -12; j < 15; j++) stone(x, j * 0.85, 0.58, 0.85, true);
    for (const z of [-6.9, 8.24]) for (let j = -22; j < 32; j++) stone(j * 0.85, z, 0.58, 0.32, true);
    // Twin stone drains feed the quay. Leave a narrow line of moss on the lip.
    for (const z of [-5.3, 5.98]) {
      c.fillStyle = '#282331bd';
      c.fillRect(-17, z, 39, 0.26);
      c.fillStyle = '#c8af82aa';
      c.fillRect(-17, z + 0.27, 39, 0.026);
      for (let j = -16; j < 21; j += 0.34) {
        c.fillStyle = r() < 0.2 ? '#747757' : '#4e4850';
        c.fillRect(j, z + 0.03, 0.32, 0.19);
      }
      for (let j = -13; j <= 20; j += 4.1) {
        c.fillStyle = '#271d23';
        c.fillRect(j, z - 0.076, 0.93, 0.4);
        c.fillStyle = '#8c7669';
        c.fillRect(j, z - 0.057, 0.89, 0.041);
        for (let k = 0; k < 10; k++) {
          c.fillStyle = '#856f5b';
          c.fillRect(j + 0.05 + k * 0.089, z, 0.044, 0.314);
        }
      }
    }
    for (const x of [3.93, -13.56]) {
      c.fillStyle = '#22233296';
      c.fillRect(x, -10, 0.26, 22);
      for (let j = -10; j < 12; j += 0.43) {
        c.fillStyle = r() < 0.7 ? '#b18961' : '#93785f';
        c.fillRect(x + 0.12, j, 0.036, 0.37);
        c.fillRect(x + 0.086, j + 0.07, 0.1, 0.04);
      }
    }
    c.save();
    c.translate(-3, -1.7);
    c.beginPath();
    c.arc(0, 0, 4.17, 0, turn);
    c.fillStyle = '#322e40';
    c.fill();
    for (let i = 0; i < 64; i++) {
      c.rotate(turn / 64);
      for (let j = 0; j < 3; j++) {
        const u = 2.5 + j * 0.554,
          v = u + 0.525;
        c.beginPath();
        c.arc(0, 0, u, 0.004, turn / 64 - 0.005);
        c.arc(0, 0, v, turn / 64 - 0.005, 0.004, true);
        c.closePath();
        c.fillStyle = 'hsl(' + (j === 1 ? 195 : 22) + ' 13% ' + (29 + r() * 13) + '%)';
        c.fill();
      }
      c.fillStyle = '#ddb9858c';
      c.fillRect(-0.013, 3.06, 0.026, 0.364);
    }
    for (const radius of [2.1, 2.5, 2.72, 3.82, 4.16]) {
      c.beginPath();
      c.arc(0, 0, radius, 0, turn);
      c.lineWidth = radius === 3.82 ? 0.23 : 0.058;
      c.strokeStyle = radius === 3.82 ? '#584e5a' : '#c1a077';
      c.stroke();
      for (let j = 0; j < 48; j++) {
        c.rotate(turn / 48);
        c.fillStyle = '#eab37c';
        c.fillRect(-0.026, radius - 0.088, 0.052, 0.176);
      }
    }
    for (let j = 0; j < 16; j++) {
      c.rotate(turn / 16);
      c.fillStyle = j % 2 ? '#d9a96caf' : '#292433c8';
      c.beginPath();
      c.moveTo(-0.36, 2.8);
      c.lineTo(0, 3.66);
      c.lineTo(0.36, 2.8);
      c.closePath();
      c.fill();
    }
    c.restore();
    for (let i = 0; i < 650; i++)
      wash(c, r() * 44 - 18, r() * 22 - 10, r() * 1.86, r() < 0.5 ? '#27283d37' : '#e5c6a021');
    function lawn(x: number, z: number, rx: number, rz: number) {
      c.save();
      c.translate(x, z);
      c.scale(rx, rz);
      c.beginPath();
      c.arc(0, 0, 1, 0, turn);
      c.strokeStyle = '#433840';
      c.lineWidth = 0.22 / rz;
      c.stroke();
      c.strokeStyle = '#d4b792';
      c.lineWidth = 0.155 / rz;
      c.stroke();
      c.fillStyle = '#536747';
      c.fill();
      c.clip();
      for (let i = 0; i < 900; i++) {
        const u = r() * 2 - 1,
          v = r() * 2 - 1;
        c.fillStyle = ['#b9bf643f', '#183f3738', '#cc8b4564', '#122f2b6f'][i % 4];
        c.fillRect(u, v, 0.02 + r() * 0.04, 0.018 + r() * 0.02);
      }
      c.restore();
    }
    lawn(12, -1.7, 3.7, 3.25);
    lawn(11.55, 11.55, 9, 4.55);
    lawn(12.7, -9.75, 10, 3);
    lawn(25, 1.7, 6, 12);
    for (let j = 0; j < 1500; j++) {
      const x = r() * 43 - 17,
        z = r() * 20 - 9;
      if (x < 4 && r() < 0.72) continue;
      c.fillStyle = ['#edac63bb', '#e98c45aa', '#743c46ad', '#ffe08869'][j % 4];
      c.fillRect(x, z, r() * 0.12 + 0.03, 0.04 + r() * 0.048);
    }
    for (const [x, z] of lamps) {
      wash(c, x, z, 3.7, '#ff994c63');
      wash(c, x, z, 1.8, '#ffeeb532');
    }
    for (const [x, z, s] of [
      [-3, -1.7, 3.7],
      [12, -1.7, 6.3],
      [19, -6, 6.8],
      [8, 10, 5],
      [-12, 7, 4],
      [-12, -6, 4],
      [-3, -7, 4],
      [1, -6, 3],
    ])
      wash(c, x, z, s, '#171525ce');
    // Warm breaks of light and broken lattice shadows from the shopfronts.
    for (const x of [-13.6, -10.7, -6.5, -4.25, -2.1, 1.3, 3.7, 5.18]) {
      c.save();
      c.translate(x, -7.74);
      c.scale(1, 2.4);
      wash(c, 0, 0, 2.49, '#ed834962');
      c.transform(1, 0, -0.32, 1, 0, 0);
      const g = c.createLinearGradient(0, 0.5, 0, 2.4);
      g.addColorStop(0, '#ffd07b60');
      g.addColorStop(1, '#faae5800');
      c.fillStyle = g;
      for (const a of [-0.62, 0.062]) for (const b of [0.5, 1.31]) c.fillRect(a, b, 0.53, 0.76);
      c.restore();
    }
    const twilight = c.createLinearGradient(0, -8, 0, 12);
    for (const [p, col] of [
      [0, '#170f239f'],
      [0.18, '#38244136'],
      [0.4, '#ff95620a'],
      [0.7, '#4e306414'],
      [1, '#251c409c'],
    ] as const)
      twilight.addColorStop(p, col);
    c.fillStyle = twilight;
    c.fillRect(-18, -10, 44, 22);
    c.resetTransform();
    // A low-res layer keeps the stone mottling separate from the joint lines.
    const dirt = paint(440, 220, (b) => {
      b.fillStyle = '#7e807c';
      b.fillRect(0, 0, 440, 220);
      worn(b, 203, 124);
    });
    c.globalCompositeOperation = 'soft-light';
    c.globalAlpha = 0.82;
    c.drawImage(dirt.image, 0, 0, 1760, 880);
    dirt.dispose();
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    grain(c, 32);
  });
}
